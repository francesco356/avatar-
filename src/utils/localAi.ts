import { AssistantActionResponse, FileFolder } from '../types';

export interface LocalAiResult {
  handled: boolean;
  needsExternalAi: boolean;
  complexityReason?: string;
  response?: AssistantActionResponse;
}

export interface DeviceAiCapabilities {
  hasBrowserOnDeviceAi: boolean;
  engineLabel: string;
  detail: string;
}

const LOCAL_FINANCIAL_KEYWORDS = [
  'bonifico', 'paga', 'pagare', 'pagamento', 'compra', 'comprare', 'acquisto',
  'acquista', 'carta di credito', 'carta di debito', 'iban', 'paypal', 'satispay',
  'postepay', 'stripe', 'soldi', 'denaro', 'trasferisci', 'trasferimento',
  'prelievo', 'bancomat', 'conto corrente', 'banca', 'home banking',
  'ricarica carta', 'ricarica telefono',
];

/**
 * Checks whether the current browser/Android WebView exposes built-in
 * on-device AI APIs (e.g., Chrome/Android Gemini Nano Prompt API).
 */
export function detectDeviceLocalAi(): DeviceAiCapabilities {
  if (typeof window === 'undefined') {
    return {
      hasBrowserOnDeviceAi: false,
      engineLabel: 'Motore locale offline integrato',
      detail: 'Attivo localmente per comandi rapidi, apertura app e sicurezza.',
    };
  }

  const w = window as unknown as {
    ai?: { languageModel?: unknown };
    LanguageModel?: unknown;
  };

  if (w.LanguageModel || w.ai?.languageModel) {
    return {
      hasBrowserOnDeviceAi: true,
      engineLabel: 'AI nativa sul dispositivo rilevata',
      detail:
        'Questo dispositivo dispone di un modello locale integrato, affiancato dal motore offline di AmicoVivo.',
    };
  }

  return {
    hasBrowserOnDeviceAi: false,
    engineLabel: 'Motore locale offline integrato',
    detail:
      'Nessuna AI di sistema esposta dal browser: AmicoVivo usa il suo motore locale veloce sul dispositivo per i comandi base e propone l’AI esterna solo quando serve.',
  };
}

/**
 * Normalizes fragmented, stuttered, or dysarthria-affected Italian voice input
 * (e.g. "apri... down... load", "chiam-chiam e-lena", "ferm... stop")
 * so the local engine still executes the intended command reliably.
 */
export function normalizeAdaptiveItalianSpeech(raw: string): string {
  let cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[.,;:!?…\-_]+/g, ' ')
    .replace(/\s+/g, ' ');

  // Collapse repeated adjacent letters beyond natural Italian doubles (e.g. "aaaprii" -> "aaprii")
  cleaned = cleaned.replace(/(.)\1{2,}/g, '$1$1');

  // Remove immediate duplicate short words/syllables (stutters like "apri apri", "chi chi chiama")
  cleaned = cleaned.replace(/\b(\w+)\s+\1\b/g, '$1');

  // Rejoin common split Italian keywords spoken with pauses
  const joins: Array<[RegExp, string]> = [
    [/\bdown\s+load\b/g, 'download'],
    [/\bwhats\s+app\b/g, 'whatsapp'],
    [/\byou\s+tube\b/g, 'youtube'],
    [/\bcar\s+toni\b/g, 'cartoni'],
    [/\be\s+lena\b/g, 'elena'],
    [/\bchiam\w*\b/g, 'chiama'],
    [/\bferm\w*\b/g, 'ferma'],
    [/\bap\s*ri\b/g, 'apri'],
    [/\bchiu\s*di\b/g, 'chiudi'],
    [/\bpo\s*sta\b/g, 'posta'],
    [/\bcalen\s*dario\b/g, 'calendario'],
    [/\bfo\s*to\b/g, 'foto'],
    [/\baiu\s*to\b/g, 'aiuto'],
  ];

  for (const [pattern, replacement] of joins) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  return cleaned.trim();
}

/**
 * Fast, private, offline Italian command engine running 100% locally.
 * Handles core device navigation, disambiguation, and safety blocks immediately.
 * Flags complex requests so the app can escalate to external cloud AI.
 */
export function runLocalAiCommand(
  rawText: string,
  context: {
    avatarName: string;
    openFolder: FileFolder;
    hasOpenFile: boolean;
    isMinorLocked: boolean;
    adaptiveSpeech?: boolean;
  }
): LocalAiResult {
  const lower = context.adaptiveSpeech
    ? normalizeAdaptiveItalianSpeech(rawText)
    : rawText.trim().toLowerCase();

  // 1. Always enforce financial protection locally (works even offline!)
  const isEducationalWhy =
    (lower.includes('perché') || lower.includes('perche')) &&
    (lower.includes('blocc') || lower.includes('soldi') || lower.includes('pag'));

  if (!isEducationalWhy && LOCAL_FINANCIAL_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply:
          'Blocco di sicurezza locale: non eseguo mai pagamenti, bonifici o acquisti con denaro, nemmeno offline.',
        action: 'financial_blocked',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep:
          'Protezione locale attiva: qualsiasi operazione bancaria o di pagamento resta sempre esclusa.',
        financialBlockedReason:
          'Le transazioni finanziarie sono permanentemente disabilitate anche in modalità locale.',
        requiresPermissionCategory: '',
      },
    };
  }

  // 1b. Immediate emergency voice stop ("Ferma tutto", "Stop", "Basta")
  if (
    lower.includes('ferma tutto') ||
    lower.includes('blocca tutto') ||
    lower === 'stop' ||
    lower === 'ferma' ||
    lower === 'fermati' ||
    lower === 'basta'
  ) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Fermato tutto subito. Non sto più eseguendo alcuna azione.',
        action: 'stop_all',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Stop immediato attivato: tutte le operazioni in corso sono state annullate.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  // 2. Close all / return to avatar
  if (
    lower.includes('chiudi tutto') ||
    lower.includes('torna all’avatar') ||
    lower.includes("torna all'avatar") ||
    lower.includes('solo avatar') ||
    lower.includes('azzera schermo')
  ) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: `Fatto in locale! Ho chiuso tutto e sono tornato da solo sullo schermo.`,
        action: 'close_all',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Modalità Solo Avatar ripristinata subito sul dispositivo senza rete.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  // 3. Close single file/photo
  if (lower === 'chiudi' || lower.includes('chiudi foto') || lower.includes('chiudi il file')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: context.hasOpenFile
          ? 'Ho chiuso la foto e ti ho riportato nella cartella Download.'
          : 'Ho chiuso la finestra aperta.',
        action: context.hasOpenFile ? 'close_file' : 'close_all',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Comando rapido eseguito dall’AI locale sul dispositivo.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  // 4. Car photo choices
  if (lower.includes('foto auto') || lower.includes('foto delle auto') || lower.includes('foto macchina')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply:
          'Ho trovato due foto di auto nella cartella Download: BMW e Mercedes. Quale vuoi aprire?',
        action: 'ask_car_choice',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'L’AI locale ha trovato due file corrispondenti e ti chiede quale scegliere.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'files',
      },
    };
  }

  if (lower.includes('bmw')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro subito la foto della BMW dalla cartella Download.',
        action: 'open_file',
        targetFileId: 'bmw',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Per chiudere la foto di’ semplicemente "Chiudi".',
        financialBlockedReason: '',
        requiresPermissionCategory: 'files',
      },
    };
  }

  if (lower.includes('mercedes')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro subito la foto della Mercedes dalla cartella Download.',
        action: 'open_file',
        targetFileId: 'mercedes',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Per chiudere la foto di’ semplicemente "Chiudi".',
        financialBlockedReason: '',
        requiresPermissionCategory: 'files',
      },
    };
  }

  // 5. Folders & Core Apps
  if (lower.includes('download')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Certo! Apro la cartella Download direttamente in locale.',
        action: 'open_download',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Cartella Download aperta sul telefono senza usare Internet.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'files',
      },
    };
  }

  if (lower.includes('apri file') || lower.includes('cartella file') || lower.includes('cartelle')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Ecco i tuoi File e cartelle sul telefono.',
        action: 'open_files',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Tocca Download per vedere foto e documenti salvati.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'files',
      },
    };
  }

  if (lower.includes('posta') || lower.includes('mail') || lower.includes('email')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro la Posta ricevuta. Tocca un messaggio per farmelo leggere ad alta voce.',
        action: 'open_mail',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Per controllare se una mail è una truffa premi "Controlla truffa" (usa l’AI esterna).',
        financialBlockedReason: '',
        requiresPermissionCategory: 'mail',
      },
    };
  }

  if (lower.includes('calendario') || lower.includes('visite') || lower.includes('appuntament')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Ecco il tuo Calendario con gli appuntamenti e le visite mediche.',
        action: 'open_calendar',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Calendario aperto istantaneamente dall’AI locale.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'calendar',
      },
    };
  }

  if (lower.includes('impostazioni')) {
    if (context.isMinorLocked) {
      return {
        handled: true,
        needsExternalAi: false,
        response: {
          spokenReply:
            'Profilo minorenne riconosciuto: solo l’amministratore principale può cambiare le impostazioni di sistema.',
          action: 'none',
          targetFileId: '',
          requiresConsent: false,
          consentTitle: '',
          consentDescription: '',
          tutorialStep: 'Protezione amministratore attiva anche in modalità locale.',
          financialBlockedReason: '',
          requiresPermissionCategory: '',
        },
      };
    }
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro le Impostazioni. Ogni modifica ti chiederà sempre conferma con i 3 pulsanti.',
        action: 'open_settings',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Per modificare testo o tema occorre premere Procedo.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'settings',
      },
    };
  }

  if (lower.includes('browser') || lower.includes('internet')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro il browser in modalità lettura sicura.',
        action: 'open_browser',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Navigazione sicura senza pagine di pagamento.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'browser',
      },
    };
  }

  // 5b. WhatsApp UI Control ("Chiama mia figlia su WhatsApp")
  if (lower.includes('whatsapp') || lower.includes('mia figlia') || lower.includes('chiama elena')) {
    const wantsCallDaughter =
      lower.includes('chiama') || lower.includes('figlia') || lower.includes('elena');
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: wantsCallDaughter
          ? 'Apro WhatsApp sulla chat di Elena. Prima di avviare la chiamata ti chiedo conferma oppure cerchio il pulsante verde.'
          : 'Apro WhatsApp. Per la tua sicurezza ti chiederò sempre conferma prima di inviare messaggi o chiamare numeri nuovi.',
        action: wantsCallDaughter ? 'whatsapp_call_daughter' : 'open_whatsapp',
        targetFileId: '',
        requiresConsent: wantsCallDaughter,
        consentTitle: 'Chiamata WhatsApp a Elena (Figlia)',
        consentDescription:
          'Elena è un contatto autorizzato. Vuoi confermare la chiamata su WhatsApp?',
        tutorialStep: 'Guida visiva pronta sul pulsante Chiama dentro WhatsApp.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'apps',
      },
    };
  }

  // 5c. YouTube UI Control ("Metti i cartoni su YouTube")
  if (lower.includes('youtube') || lower.includes('cartoni') || lower.includes('video')) {
    const wantsCartoons = lower.includes('carton');
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: wantsCartoons
          ? 'Certo! Apro YouTube in modalità sicura per bambini e cerco subito i cartoni animati.'
          : 'Apro YouTube sicuro per vedere video adatti alla tua famiglia.',
        action: wantsCartoons ? 'youtube_cartoons' : 'open_youtube',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Controllo schermo: ricerca sicura cartoni su YouTube senza pubblicità di acquisto.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'apps',
      },
    };
  }

  // 5d. Screen Privacy Shield demonstration (Passwords / Banking / OTP)
  if (
    lower.includes('password') ||
    lower.includes('privacy') ||
    lower.includes('oscura') ||
    lower.includes('scudo') ||
    lower.includes('dati sensibili')
  ) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply:
          'Apro l’area di prova protetta: qui puoi vedere come lo Scudo Privacy oscura password e codici affinché nessuna AI possa leggerli o inviarli.',
        action: 'open_privacy_vault',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Scudo Privacy attivo: password, codici OTP e dati bancari restano oscurati sul dispositivo.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  if (lower.includes('le app') || lower.includes('applicazioni') || lower === 'app') {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Ecco le applicazioni disponibili sul telefono.',
        action: 'open_apps',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Le app bancarie restano sempre bloccate per sicurezza.',
        financialBlockedReason: '',
        requiresPermissionCategory: 'apps',
      },
    };
  }

  if (lower.includes('scanner') || lower.includes('permessi')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro lo scanner dei permessi così puoi controllare ogni autorizzazione una a una.',
        action: 'start_scanner',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Solo l’amministratore può cambiare gli interruttori dei permessi.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  if (lower.includes('tutore') || lower.includes('bloccato') || lower.includes('aiuto')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: 'Apro subito il pannello Famiglia e Tutore per chiedere aiuto dal vivo.',
        action: 'request_tutor_help',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Puoi inviare un messaggio o attivare la guida visiva remota.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  if (lower.includes('segni') || lower.includes('sordomut') || lower.includes('lis')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply:
          'Apro la fotocamera per la lingua dei segni. Per riconoscere i gesti userò l’AI esterna multimodale.',
        action: 'open_sign_language',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'La lettura visiva LIS viene gestita dall’AI esterna.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  if (lower === 'ciao' || lower.startsWith('ciao ') || lower.includes('buongiorno') || lower.includes('buonasera')) {
    return {
      handled: true,
      needsExternalAi: false,
      response: {
        spokenReply: `Ciao! Sono ${context.avatarName} e sto funzionando in modalità locale sul tuo dispositivo. Dimmi pure cosa vuoi aprire!`,
        action: 'none',
        targetFileId: '',
        requiresConsent: false,
        consentTitle: '',
        consentDescription: '',
        tutorialStep: 'Per domande complesse puoi passare in qualsiasi momento all’AI esterna.',
        financialBlockedReason: '',
        requiresPermissionCategory: '',
      },
    };
  }

  // 6. Anything complex / free-form / creative -> escalate cleanly to External AI
  return {
    handled: false,
    needsExternalAi: true,
    complexityReason:
      'Questa richiesta richiede ragionamento avanzato, analisi testuale o linguaggio libero che l’AI locale sul telefono non riesce a gestire da sola.',
  };
}
