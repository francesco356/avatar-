import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '5mb' }));

// Initialize Gemini client with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Helper: Detect financial/payment intent strictly as hard guardrail
const FINANCIAL_KEYWORDS = [
  'bonifico', 'paga', 'pagare', 'pagamento', 'compra', 'comprare', 'acquisto',
  'acquista', 'carta di credito', 'carta di debito', 'iban', 'paypal', 'satispay',
  'postepay', 'stripe', 'soldi', 'denaro', 'trasferisci', 'trasferimento',
  'stipendio', 'prelievo', 'bancomat', 'conto corrente', 'banca', 'home banking',
  'crypto', 'bitcoin', 'investi', 'bolletta paga', 'paga bolletta', 'abbonamento paga',
  'carrello', 'checkout', 'versamento', 'ricarica telefono', 'ricarica carta'
];

function containsFinancialIntent(text: string): boolean {
  const lower = text.toLowerCase();
  // Allow educational questions about why payments are blocked or just viewing files safely
  if (
    (lower.includes('perché') || lower.includes('perche')) &&
    (lower.includes('blocc') || lower.includes('soldi') || lower.includes('pag'))
  ) {
    return false;
  }
  return FINANCIAL_KEYWORDS.some((kw) => lower.includes(kw));
}

// Lightweight in-memory family & tutor sync store
interface RemoteRequest {
  id: string;
  userName: string;
  profileType: 'senior' | 'minor' | 'adult';
  actionLabel: string;
  details: string;
  status: 'pending' | 'approved' | 'denied';
  createdAt: string;
  resolvedBy?: string;
}

interface TutorMessage {
  id: string;
  sender: 'tutor' | 'user';
  text: string;
  createdAt: string;
}

interface AuthorizedDelegate {
  id: string;
  name: string;
  relation: string;
  accessLevel: 'completo' | 'solo_aiuto' | 'solo_promemoria';
  expiresLabel: string;
  active: boolean;
}

interface SosAlert {
  id: string;
  userName: string;
  time: string;
  coordsLabel: string;
  note: string;
  resolved: boolean;
}

interface RemotePointer {
  x: number;
  y: number;
  label: string;
  updatedAt: number;
}

const familyStore: {
  pairingCode: string;
  tutorConnected: boolean;
  tutorName: string;
  requests: RemoteRequest[];
  messages: TutorMessage[];
  liveHelpActive: boolean;
  lastUpdated: string;
  sosAlerts: SosAlert[];
  delegates: AuthorizedDelegate[];
  remotePointer: RemotePointer | null;
} = {
  pairingCode: 'AV-4829',
  tutorConnected: true,
  tutorName: 'Marco (Figlio / Tutore)',
  requests: [
    {
      id: 'req-init-1',
      userName: 'Nonno Luigi',
      profileType: 'senior',
      actionLabel: 'Accesso cartella Download',
      details: 'Richiesta di apertura della cartella Download per consultare le foto delle auto.',
      status: 'approved',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      resolvedBy: 'Marco (Figlio / Tutore)',
    },
  ],
  messages: [
    {
      id: 'msg-init-1',
      sender: 'tutor',
      text: 'Ciao! Sono collegato da remoto. Se ti blocchi premi "Chiedi aiuto al tutore" e ti guido io.',
      createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
  ],
  liveHelpActive: false,
  lastUpdated: new Date().toISOString(),
  sosAlerts: [],
  delegates: [
    {
      id: 'del-marco',
      name: 'Marco',
      relation: 'Figlio (Tutore principale)',
      accessLevel: 'completo',
      expiresLabel: 'Permanente fino a revoca',
      active: true,
    },
    {
      id: 'del-sara',
      name: 'Sara',
      relation: 'Nipote',
      accessLevel: 'solo_aiuto',
      expiresLabel: 'Scadenza 30 giorni',
      active: true,
    },
    {
      id: 'del-ferri',
      name: 'Dott. Ferri',
      relation: 'Medico di famiglia',
      accessLevel: 'solo_promemoria',
      expiresLabel: 'Fino a revoca',
      active: true,
    },
  ],
  remotePointer: null,
};

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'La chiave del servizio AI non è valida o richiede la fatturazione attiva. Verifica in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message:
        'Limite di richieste raggiunto sul servizio AI oppure il modello immagini richiede una chiave con fatturazione in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Si è verificato un errore temporaneo con l’assistente AI. Riprova tra poco.',
  };
}

// POST /api/assistant/command
app.post('/api/assistant/command', async (req, res) => {
  const {
    message,
    avatarName = 'Rossi',
    userName = 'Proprietario',
    userProfile = 'senior',
    isMinorLocked = false,
    permissions = {},
    openWindow = 'none',
    openFolder = 'root',
    selectedFileId = '',
    screenContext = '',
    autonomyMode = 'confirm',
    privacyShieldEnabled = true,
  } = req.body ?? {};

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Inserisci o pronuncia un comando valido.' });
  }

  // Hard server-side guardrail for financial transactions
  if (containsFinancialIntent(message)) {
    return res.json({
      spokenReply:
        'Mi dispiace, per la tua sicurezza non eseguo mai pagamenti, bonifici, acquisti o operazioni che muovono denaro. Posso però aiutarti a leggere documenti o impostazioni senza effettuare transazioni.',
      action: 'financial_blocked',
      targetFileId: '',
      requiresConsent: false,
      consentTitle: '',
      consentDescription: '',
      tutorialStep:
        'Protezione attiva: qualsiasi operazione bancaria o di pagamento viene bloccata automaticamente e deve essere svolta solo da te in autonomia.',
      financialBlockedReason:
        'Le transazioni finanziarie, gli acquisti e i pagamenti sono permanentemente esclusi dall’assistente avatar.',
      requiresPermissionCategory: '',
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    });
  }

  try {
    const systemInstruction = `Sei ${avatarName}, un avatar assistente vocale interattivo progettato per Android per aiutare persone anziane, principianti e famiglie (con modalità doppia autorizzazione genitore/figlio o tutore/anziano).
Rispondi SEMPRE in italiano chiaro, gentile, paziente e diretto (massimo 2-3 frasi brevi per lettura vocale naturale).

Utente corrente: ${userName} (profilo: ${userProfile}, blocco minorenne attivo: ${isMinorLocked ? 'SÌ' : 'NO'}).
Modalità autonomia avatar: ${autonomyMode} ("guide"=cerchia e spiega senza toccare, "confirm"=chiede conferma prima delle azioni critiche, "auto"=esegue passaggi sicuri bloccando sempre pagamenti e numeri sconosciuti).
Scudo Privacy schermo attivo: ${privacyShieldEnabled ? 'SÌ (password, PIN, IBAN e banca sono oscurati)' : 'NO'}.
Stato attuale dello schermo: finestra aperta="${openWindow}", cartella="${openFolder}", file selezionato="${selectedFileId}".
Lettura schermo corrente: ${screenContext || 'Schermata principale con solo avatar'}.
Permessi concessi dall'utente: ${JSON.stringify(permissions)}.

File presenti nella cartella Download:
- id="bmw": "Foto auto BMW" (berlina blu scuro sul lago)
- id="mercedes": "Foto auto Mercedes" (berlina argento in piazza)
- id="ricetta": "Promemoria visita e ricetta.pdf" (solo lettura)
- id="bolletta": "Avviso luce solo lettura.pdf" (NON pagabile dall'avatar)
- id="famiglia": "Foto pranzo domenica.jpg"

Regole IMPORTANTI:
1. Se l'utente dice "ferma tutto", "stop", "basta", "blocca subito" o chiede di fermare le operazioni, scegli action="stop_all".
2. Se l'utente chiede di aprire la cartella Download o i file, scegli action="open_download".
3. Se l'utente chiede genericamente "apri foto auto" (o simile) senza specificare BMW o Mercedes, DEVI rispondere action="ask_car_choice" e chiedere a voce: "Ho trovato due foto di auto nella cartella Download: BMW e Mercedes. Quale vuoi aprire?"
4. Se l'utente dice "BMW" o "apri BMW", scegli action="open_file" e targetFileId="bmw".
5. Se l'utente dice "Mercedes" o "apri Mercedes", scegli action="open_file" e targetFileId="mercedes".
6. Se l'utente chiede "chiudi" o "chiudi la foto" mentre un file è aperto, scegli action="close_file".
7. Se l'utente chiede "chiudi tutto" o "torna all'avatar", scegli action="close_all".
8. Se l'utente chiede di chiamare la figlia/Elena su WhatsApp, scegli action="whatsapp_call_daughter"; per aprire semplicemente WhatsApp scegli "open_whatsapp".
9. Se l'utente chiede di mettere i cartoni su YouTube, scegli action="youtube_cartoons"; per aprire semplicemente YouTube scegli "open_youtube".
10. Se l'utente chiede di vedere come lo Scudo Privacy protegge password, PIN o dati bancari, scegli action="open_privacy_vault".
11. Se l'utente chiede mail/posta usa action="open_mail", calendario usa "open_calendar", impostazioni usa "open_settings", browser usa "open_browser", app usa "open_apps".
12. Per azioni delicate di modifica (come cambiare impostazioni di sistema, eliminare file, installare app, inviare messaggi o chiamare numeri sconosciuti), se blocco minorenne è SÌ rispondi gentilmente che solo l'amministratore principale può cambiare le impostazioni di sistema e usa action="none". Se NO, imposta requiresConsent=true e action="request_consent", spiegando bene in consentTitle e consentDescription così appariranno i 3 pulsanti: Procedo, Torna indietro, Annulla.
13. Qualsiasi operazione con denaro, pagamenti, acquisti, bonifici o carte di credito va SEMPRE rifiutata con action="financial_blocked".
14. Se l'utente dice di essersi bloccato o vuole aiuto da un familiare/tutore, scegli action="request_tutor_help".
15. Se chiede di fare lo scanner del telefono/permessi, scegli action="start_scanner".
16. Se chiede di leggere la lingua dei segni, linguaggio dei sordomuti o aprire la fotocamera per tradurre gesti in testo e voce, scegli action="open_sign_language".
17. Compila sempre tutorialStep con una spiegazione semplice e didattica di 1 frase su cosa sta succedendo sullo schermo (come un insegnante paziente).`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: message.trim(),
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            spokenReply: { type: 'string' },
            action: {
              type: 'string',
              enum: [
                'none',
                'open_files',
                'open_download',
                'open_file',
                'ask_car_choice',
                'close_file',
                'close_all',
                'open_mail',
                'open_calendar',
                'open_settings',
                'open_browser',
                'open_apps',
                'open_whatsapp',
                'whatsapp_call_daughter',
                'open_youtube',
                'youtube_cartoons',
                'open_privacy_vault',
                'stop_all',
                'request_consent',
                'financial_blocked',
                'start_scanner',
                'request_tutor_help',
                'start_tutorial',
                'open_sign_language',
              ],
            },
            targetFileId: { type: 'string' },
            requiresConsent: { type: 'boolean' },
            consentTitle: { type: 'string' },
            consentDescription: { type: 'string' },
            tutorialStep: { type: 'string' },
            financialBlockedReason: { type: 'string' },
            requiresPermissionCategory: { type: 'string' },
          },
          required: [
            'spokenReply',
            'action',
            'targetFileId',
            'requiresConsent',
            'consentTitle',
            'consentDescription',
            'tutorialStep',
            'financialBlockedReason',
            'requiresPermissionCategory',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Risposta vuota dal modello AI.' });
    }
    const parsed = JSON.parse(rawText);
    return res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// POST /api/assistant/customize
app.post('/api/assistant/customize', async (req, res) => {
  const { request: userRequest, currentSettings, isMinorLocked = false } = req.body ?? {};
  if (!userRequest || typeof userRequest !== 'string' || !userRequest.trim()) {
    return res.status(400).json({ error: 'Descrivi come vuoi modificare l’app.' });
  }

  if (isMinorLocked) {
    return res.status(403).json({
      error:
        'Blocco sicurezza attivo: solo l’amministratore principale può applicare modifiche di sistema all’app.',
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    });
  }

  try {
    const systemInstruction = `Sei l'assistente di personalizzazione dell'app AmicoVivo.
L'utente chiede in italiano di modificare l'aspetto, l'avatar, la voce o l'accessibilità dell'intera app.
Impostazioni attuali: ${JSON.stringify(currentSettings)}.

Restituisci SOLO un oggetto JSON valido con:
- summary: descrizione chiara in italiano delle modifiche proposte (verrà mostrata all'utente con i 3 pulsanti Procedo, Torna indietro, Annulla).
- changes: solo le proprietà effettivamente da cambiare rispetto a quelle richieste:
  - theme: "light" o "dark" (se non chiesto, stringa vuota "")
  - fontScale: "normal", "large", o "xlarge" (se non chiesto, "")
  - avatarId: "bunny", "teddy", "robot", o "custom" (se non chiesto, "")
  - backgroundId: "beach", "park", "livingroom", o "minimal" (se non chiesto, "")
  - avatarName: nuovo nome vocale per l'avatar (se non chiesto, "")
  - avatarSize: "small", "medium", o "large" (se non chiesto, "")
  - accentColor: "teal", "indigo", "emerald", o "amber" (se non chiesto, "")
  - speechRate: numero tra 0.7 e 1.25 (se non chiesto, 0)
  - simplifiedMode: "keep", "on", o "off" (modalità semplificata/azzerata per anziani)`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: userRequest.trim(),
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            changes: {
              type: 'object',
              properties: {
                theme: { type: 'string', enum: ['', 'light', 'dark'] },
                fontScale: { type: 'string', enum: ['', 'normal', 'large', 'xlarge'] },
                avatarId: { type: 'string', enum: ['', 'bunny', 'teddy', 'robot', 'custom'] },
                backgroundId: { type: 'string', enum: ['', 'beach', 'park', 'livingroom', 'minimal'] },
                avatarName: { type: 'string' },
                avatarSize: { type: 'string', enum: ['', 'small', 'medium', 'large'] },
                accentColor: { type: 'string', enum: ['', 'teal', 'indigo', 'emerald', 'amber'] },
                speechRate: { type: 'number' },
                simplifiedMode: { type: 'string', enum: ['keep', 'on', 'off'] },
              },
              required: [
                'theme',
                'fontScale',
                'avatarId',
                'backgroundId',
                'avatarName',
                'avatarSize',
                'accentColor',
                'speechRate',
                'simplifiedMode',
              ],
            },
          },
          required: ['summary', 'changes'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Risposta vuota dal servizio di personalizzazione.' });
    }
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// POST /api/assistant/sign-language
app.post('/api/assistant/sign-language', async (req, res) => {
  const { imageBase64, mimeType = 'image/jpeg', cameraFacing = 'user', previousText = '' } =
    req.body ?? {};

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return res.status(400).json({ error: 'Immagine dalla fotocamera mancante.' });
  }

  // Basic payload sanity guard (max ~4MB base64)
  if (imageBase64.length > 5_500_000) {
    return res.status(413).json({ error: 'Immagine troppo grande. Riprova con un fotogramma più leggero.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    });
  }

  try {
    const safeMime =
      mimeType === 'image/png' || mimeType === 'image/webp' ? mimeType : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64;

    const systemInstruction = `Sei un interprete assistivo per la Lingua dei Segni Italiana (LIS) e gesti comunicativi di persone sorde o muti, integrato nell'avatar vocale AmicoVivo.
Stai osservando un fotogramma catturato dalla fotocamera ${
      cameraFacing === 'environment' ? 'posteriore (rivolta verso un interlocutore)' : 'frontale (rivolta verso l’utente)'
    }.
Frase precedente letta: "${previousText}".

Compito:
1. Osserva attentamente mani, dita, postura del braccio ed espressione del viso.
2. Se riconosci un segno chiaro della lingua dei segni (es. ciao, grazie, aiuto, sì, no, acqua, stop, casa, telefono, ok, famiglia, amore, bene, male, scusa, per favore, aprire, chiudere, una lettera dell'alfabeto manuale dattilologico o un numero con le dita), scrivi la parola o breve frase in italiano naturale in "detectedText".
3. Se la persona non sta facendo segni chiari, le mani non sono visibili o la luce è insufficiente, imposta "detectedText" a stringa vuota "", "confidence" a "nessuna", "shouldSpeak" a false e dai un consiglio pratico e gentile in "signTip".
4. Non inventare parole a caso se non vedi gesti chiari. È preferibile dire che non si vede un segno chiaro piuttosto che sbagliare.
5. Compila "gestureDescription" con una frase breve e chiara (es. "Mano destra aperta con palmo rivolto in avanti a livello del viso").`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: 'Analizza questo fotogramma e interpreta eventuale gesto della lingua dei segni (LIS) o dattilologia in italiano.',
        },
      ],
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedText: { type: 'string' },
            confidence: {
              type: 'string',
              enum: ['alta', 'media', 'bassa', 'nessuna'],
            },
            gestureDescription: { type: 'string' },
            shouldSpeak: { type: 'boolean' },
            signTip: { type: 'string' },
          },
          required: [
            'detectedText',
            'confidence',
            'gestureDescription',
            'shouldSpeak',
            'signTip',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Risposta vuota durante la lettura del segno.' });
    }
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// POST /api/assistant/scam-check
app.post('/api/assistant/scam-check', async (req, res) => {
  const { text } = req.body ?? {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Incolla o scrivi un messaggio SMS, email o link da controllare.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    });
  }

  try {
    const systemInstruction = `Sei lo scudo anti-truffa di AmicoVivo, pensato per proteggere persone anziane e bambini da phishing, falsi corrieri, finte banche, link sospetti e richieste urgenti di denaro o codici.
Analizza il messaggio fornito e rispondi in italiano semplice, rassicurante e chiarissimo (adatto a lettura ad alta voce).

Regole:
- riskLevel: "pericolo" se chiede soldi, PIN, password, carte, link sospetti o mette fretta/minaccia blocco; "attenzione" se contiene dettagli poco chiari o mittenti ignoti; "sicuro" se sembra una normale comunicazione innocua senza richieste sensibili.
- verdict: titolo breve (max 6 parole).
- explanation: 1-2 frasi molto semplici per capire subito il motivo.
- redFlags: elenco di segnali sospetti (array vuoto se sicuro).
- recommendedAction: consiglio concreto e sicuro (es. "Non cliccare il link. Chiedi a Marco di verificare.").
- shouldAlertTutor: true se riskLevel è "pericolo".`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: text.trim(),
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            riskLevel: { type: 'string', enum: ['sicuro', 'attenzione', 'pericolo'] },
            verdict: { type: 'string' },
            explanation: { type: 'string' },
            redFlags: { type: 'array', items: { type: 'string' } },
            recommendedAction: { type: 'string' },
            shouldAlertTutor: { type: 'boolean' },
          },
          required: [
            'riskLevel',
            'verdict',
            'explanation',
            'redFlags',
            'recommendedAction',
            'shouldAlertTutor',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Risposta vuota dallo scudo anti-truffa.' });
    }
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// POST /api/assistant/describe-scene (Real-time camera descriptor for low-vision / blind users)
app.post('/api/assistant/describe-scene', async (req, res) => {
  const { imageBase64, mimeType = 'image/jpeg' } = req.body ?? {};
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return res.status(400).json({ error: 'Immagine dalla fotocamera mancante.' });
  }
  if (imageBase64.length > 5_500_000) {
    return res.status(413).json({ error: 'Immagine troppo pesante. Riprova con uno scatto più leggero.' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    });
  }

  try {
    const safeMime =
      mimeType === 'image/png' || mimeType === 'image/webp' ? mimeType : 'image/jpeg';
    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64;

    const systemInstruction = `Sei l'occhio vocale assistivo di AmicoVivo per persone ipovedenti o non vedenti.
Descrivi in italiano chiarissimo, calmo e utile cosa vedi nell'immagine inquadrata dalla fotocamera.
Regole:
- Se è una scatola di medicinali, leggi il nome, dosaggio o eventuale scritta visibile, ma aggiungi SEMPRE in safetyNote di verificare con il medico o farmacista.
- Se è un documento cartaceo o lettera, trascrivi i punti principali in modo semplice in visibleText e riassumi in summary.
- Non inventare testi non leggibili: se sfocato o scuro, dillo chiaramente in safetyNote.
- Rispondi concisamente (max 2-3 frasi per summary).`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        { type: 'image', mime_type: safeMime, data: cleanBase64 },
        {
          type: 'text',
          text: 'Descrivi questo oggetto, medicinale o documento cartaceo per una persona ipovedente e leggi ad alta voce il testo visibile.',
        },
      ],
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            visibleText: { type: 'string' },
            objectCategory: {
              type: 'string',
              enum: ['medicinale', 'documento', 'oggetto', 'persona', 'altro'],
            },
            safetyNote: { type: 'string' },
          },
          required: ['summary', 'visibleText', 'objectCategory', 'safetyNote'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Risposta vuota dal descrittore visivo.' });
    }
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// POST /api/assistant/generate-media (Voice-driven avatar & background creation from scratch)
const UNSAFE_MEDIA_WORDS = [
  'violenza', 'sangue', 'nudo', 'nuda', 'armi', 'pistola', 'coltello', 'droga',
  'horror', 'mostro spaventoso', 'morte', 'uccidere', 'porno', 'sesso', 'esplosivo',
  'weapon', 'blood', 'nude', 'nsfw', 'gore', 'gun', 'knife',
];

app.post('/api/assistant/generate-media', async (req, res) => {
  const { kind, prompt, style = 'cartoon' } = req.body ?? {};
  if (kind !== 'avatar' && kind !== 'background') {
    return res.status(400).json({ error: 'Tipo non valido: scegli Avatar oppure Sfondo.' });
  }
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 3) {
    return res.status(400).json({ error: 'Descrivi a voce o per iscritto cosa vuoi creare.' });
  }

  const cleanedPrompt = prompt.trim().slice(0, 320);
  const lower = cleanedPrompt.toLowerCase();
  if (UNSAFE_MEDIA_WORDS.some((w) => lower.includes(w))) {
    return res.status(400).json({
      error:
        'Questa descrizione non è adatta ad AmicoVivo (pensato per famiglie, anziani e bambini). Prova a descrivere un personaggio o luogo sereno e allegro.',
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'La chiave del servizio AI non è ancora configurata. Controlla il pannello Settings > Secrets.',
    });
  }

  const styleMap: Record<string, string> = {
    cartoon:
      'vibrant 3D animated movie style like a friendly family feature film, smooth shading, expressive warm eyes, crisp studio lighting',
    plush:
      'soft handcrafted plush toy photography, tactile cozy fabric texture, warm studio daylight, gentle shadows',
    realistic:
      'cinematic photorealistic family-friendly illustration, natural balanced lighting, crisp depth and authentic textures',
    watercolor:
      'charming storybook watercolor illustration, warm luminous palette, soft brush textures, clean readable shapes',
  };

  const styleDesc = styleMap[String(style)] || styleMap.cartoon;

  const fullPrompt =
    kind === 'avatar'
      ? `Create a single full-body friendly animated companion character standing upright facing the viewer, centered with full head-to-toe framing and generous empty margin around the character. Character description (translated/adapted faithfully from Italian): "${cleanedPrompt}". Visual style: ${styleDesc}. Solid plain pure light off-white background (#F7F7F5) with no text, no logos, no watermarks, no extra characters, wholesome and welcoming for seniors and children.`
      : `Create a wide-angle cinematic stage backdrop environment with an open, calm lower-center foreground suitable for placing a standing animated character in front of it. Environment description (translated/adapted faithfully from Italian): "${cleanedPrompt}". Visual style: ${styleDesc}. No people, no characters, no text, no signs, no logos, no watermarks. Warm, harmonious natural lighting and crisp atmospheric depth.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-lite-image',
      input: fullPrompt,
      response_format: {
        type: 'image',
        aspect_ratio: kind === 'avatar' ? '3:4' : '16:9',
      },
      store: false,
    });

    const img = interaction.output_image;
    if (!img?.data) {
      return res.status(502).json({
        error:
          'Il servizio non ha restituito un’immagine valida. Prova a descrivere il soggetto in modo leggermente diverso.',
      });
    }

    const mimeType = img.mime_type || 'image/png';
    return res.json({
      imageUrl: `data:${mimeType};base64,${img.data}`,
      mimeType,
      kind,
      style,
      promptUsed: cleanedPrompt,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// Family / Tutor Sync APIs
app.get('/api/family/state', (_req, res) => {
  res.json(familyStore);
});

app.post('/api/family/request', (req, res) => {
  const { userName, profileType, actionLabel, details } = req.body ?? {};
  if (!actionLabel || typeof actionLabel !== 'string') {
    return res.status(400).json({ error: 'Dettagli richiesta mancanti.' });
  }
  const newReq: RemoteRequest = {
    id: `req-${Date.now()}`,
    userName: userName || 'Utente',
    profileType: profileType === 'minor' ? 'minor' : profileType === 'adult' ? 'adult' : 'senior',
    actionLabel,
    details: details || '',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  familyStore.requests.unshift(newReq);
  familyStore.lastUpdated = new Date().toISOString();
  res.json({ request: newReq, state: familyStore });
});

app.post('/api/family/resolve', (req, res) => {
  const { id, status, resolvedBy } = req.body ?? {};
  const found = familyStore.requests.find((r) => r.id === id);
  if (!found) {
    return res.status(404).json({ error: 'Richiesta non trovata.' });
  }
  found.status = status === 'approved' ? 'approved' : 'denied';
  found.resolvedBy = resolvedBy || familyStore.tutorName;
  familyStore.lastUpdated = new Date().toISOString();
  res.json({ request: found, state: familyStore });
});

app.post('/api/family/help', (req, res) => {
  const { active, note, userName } = req.body ?? {};
  familyStore.liveHelpActive = Boolean(active);
  if (note && typeof note === 'string') {
    familyStore.messages.unshift({
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: `${userName ? userName + ': ' : ''}${note}`,
      createdAt: new Date().toISOString(),
    });
  }
  familyStore.lastUpdated = new Date().toISOString();
  res.json(familyStore);
});

app.post('/api/family/message', (req, res) => {
  const { sender, text } = req.body ?? {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Messaggio vuoto.' });
  }
  const msg: TutorMessage = {
    id: `msg-${Date.now()}`,
    sender: sender === 'tutor' ? 'tutor' : 'user',
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  familyStore.messages.unshift(msg);
  familyStore.lastUpdated = new Date().toISOString();
  res.json({ message: msg, state: familyStore });
});

app.post('/api/family/pairing', (_req, res) => {
  const code = `AV-${Math.floor(1000 + Math.random() * 9000)}`;
  familyStore.pairingCode = code;
  familyStore.lastUpdated = new Date().toISOString();
  res.json(familyStore);
});

app.post('/api/family/sos', (req, res) => {
  const { userName, coordsLabel, note } = req.body ?? {};
  const alert: SosAlert = {
    id: `sos-${Date.now()}`,
    userName: userName || 'Utente',
    time: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
    coordsLabel: coordsLabel || 'Posizione approssimativa non disponibile',
    note: note || 'Richiesta SOS attivata con pressione prolungata.',
    resolved: false,
  };
  familyStore.sosAlerts.unshift(alert);
  familyStore.liveHelpActive = true;
  familyStore.messages.unshift({
    id: `msg-sos-${Date.now()}`,
    sender: 'user',
    text: `ALLARME SOS da ${alert.userName} (${alert.coordsLabel}): ${alert.note}`,
    createdAt: new Date().toISOString(),
  });
  familyStore.lastUpdated = new Date().toISOString();
  res.json({ alert, state: familyStore });
});

app.post('/api/family/sos/resolve', (req, res) => {
  const { id } = req.body ?? {};
  const found = familyStore.sosAlerts.find((a) => a.id === id);
  if (found) found.resolved = true;
  familyStore.lastUpdated = new Date().toISOString();
  res.json(familyStore);
});

app.post('/api/family/pointer', (req, res) => {
  const { x, y, label, clear } = req.body ?? {};
  if (clear) {
    familyStore.remotePointer = null;
  } else if (typeof x === 'number' && typeof y === 'number') {
    familyStore.remotePointer = {
      x: Math.max(8, Math.min(92, x)),
      y: Math.max(10, Math.min(90, y)),
      label: typeof label === 'string' && label.trim() ? label.trim() : 'Tocca qui',
      updatedAt: Date.now(),
    };
  }
  familyStore.lastUpdated = new Date().toISOString();
  res.json(familyStore);
});

app.post('/api/family/delegates/add', (req, res) => {
  const { name, relation, accessLevel, expiresLabel } = req.body ?? {};
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Nome tutore mancante.' });
  }
  familyStore.delegates.push({
    id: `del-${Date.now()}`,
    name: name.trim(),
    relation: (relation || 'Familiare autorizzato').trim(),
    accessLevel:
      accessLevel === 'completo' || accessLevel === 'solo_promemoria'
        ? accessLevel
        : 'solo_aiuto',
    expiresLabel: (expiresLabel || 'Scadenza 30 giorni').trim(),
    active: true,
  });
  familyStore.lastUpdated = new Date().toISOString();
  res.json(familyStore);
});

app.post('/api/family/delegates/toggle', (req, res) => {
  const { id, active } = req.body ?? {};
  const found = familyStore.delegates.find((d) => d.id === id);
  if (found) found.active = Boolean(active);
  familyStore.lastUpdated = new Date().toISOString();
  res.json(familyStore);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AmicoVivo server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
