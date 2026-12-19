import { AppSettings, AvatarId, PermissionItem, SampleFile, StageBackground } from '../types';

export const BACKGROUND_CATALOG: Array<{
  id: Exclude<StageBackground, 'custom'>;
  label: string;
  subtitle: string;
  imageUrl: string | null;
}> = [
  {
    id: 'beach',
    label: 'Spiaggia al sole',
    subtitle: 'Sabbia dorata, mare calmo e luce calda mediterranea',
    imageUrl: '/src/assets/images/bg_beach_sunny_1797648457346.jpg',
  },
  {
    id: 'park',
    label: 'Parco verde',
    subtitle: 'Prato luminoso tra alberi e cielo limpido',
    imageUrl: '/src/assets/images/bg_park_green_1797648458390.jpg',
  },
  {
    id: 'livingroom',
    label: 'Salotto di casa',
    subtitle: 'Ambiente luminoso, accogliente e familiare',
    imageUrl: '/src/assets/images/bg_livingroom_warm_1797648458362.jpg',
  },
  {
    id: 'minimal',
    label: 'Sfondo pulito',
    subtitle: 'Tinta unita riposante per la massima leggibilità',
    imageUrl: null,
  },
];

export const AVATAR_CATALOG: Array<{
  id: Exclude<AvatarId, 'custom'>;
  label: string;
  subtitle: string;
  imageUrl: string;
  fallbackColor: string;
}> = [
  {
    id: 'bunny',
    label: 'Coniglio Rossi',
    subtitle: 'Simpatico, colorato e animato come un film mentre parla e cammina',
    imageUrl: '/src/assets/images/avatar_bunny_colored_1797647845462.jpg',
    fallbackColor: 'from-blue-100 to-teal-100',
  },
  {
    id: 'teddy',
    label: 'Orsetto Pupazzo',
    subtitle: 'Voce calda e presenza rassicurante per anziani e bambini',
    imageUrl: '/src/assets/images/avatar_teddy_full_1797647440327.jpg',
    fallbackColor: 'from-amber-100 to-stone-200',
  },
  {
    id: 'robot',
    label: 'Robot Amico',
    subtitle: 'Compagno chiaro e ordinato per imparare le app del telefono',
    imageUrl: '/src/assets/images/avatar_robot_full_1797647440894.jpg',
    fallbackColor: 'from-cyan-100 to-slate-200',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  fontScale: 'normal',
  avatarId: 'bunny',
  customAvatarDataUrl: null,
  backgroundId: 'beach',
  customBackgroundDataUrl: null,
  avatarName: 'Rossi',
  avatarSize: 'medium',
  accentColor: 'teal',
  speechRate: 0.95,
  voiceURI: '',
  simplifiedMode: false,
  userName: 'Nonno Luigi',
  profileType: 'senior',
  aiEngineMode: 'hybrid',
  autonomyMode: 'confirm',
  screenReadingEnabled: true,
  privacyShieldEnabled: true,
  continuousVoiceMode: true,
};

export const INITIAL_PERMISSIONS: PermissionItem[] = [
  {
    id: 'files',
    label: 'Cartelle e File',
    description: 'Permette all’avatar di aprire cartelle come Download e mostrare foto o PDF.',
    allowed: true,
    scanned: false,
  },
  {
    id: 'mail',
    label: 'Posta (Email)',
    description: 'Permette di leggere ad alta voce i messaggi ricevuti e spiegare come rispondere.',
    allowed: true,
    scanned: false,
  },
  {
    id: 'calendar',
    label: 'Calendario',
    description: 'Permette di consultare appuntamenti medici, visite e promemoria giornalieri.',
    allowed: true,
    scanned: false,
  },
  {
    id: 'settings',
    label: 'Impostazioni',
    description: 'Permette di guidarti tra testo grande, luminosità e volume con consenso esplicito.',
    allowed: false,
    scanned: false,
  },
  {
    id: 'browser',
    label: 'Browser Internet',
    description: 'Permette di cercare informazioni utili e leggere articoli ad alta voce.',
    allowed: false,
    scanned: false,
  },
  {
    id: 'apps',
    label: 'Applicazioni',
    description: 'Permette di aprire e spiegare le app installate sul telefono.',
    allowed: true,
    scanned: false,
  },
];

export const SAMPLE_FILES: SampleFile[] = [
  {
    id: 'bmw',
    name: 'Foto auto BMW.jpg',
    folder: 'download',
    type: 'image',
    category: 'auto',
    size: '2,4 MB',
    date: '16 dic 2026',
    imageUrl: '/src/assets/images/photo_car_bmw_1797647441603.jpg',
  },
  {
    id: 'mercedes',
    name: 'Foto auto Mercedes.jpg',
    folder: 'download',
    type: 'image',
    category: 'auto',
    size: '2,8 MB',
    date: '17 dic 2026',
    imageUrl: '/src/assets/images/photo_car_mercedes_1797647442217.jpg',
  },
  {
    id: 'ricetta',
    name: 'Promemoria visita e ricetta.pdf',
    folder: 'download',
    type: 'pdf',
    category: 'documento',
    size: '340 KB',
    date: '15 dic 2026',
    previewText:
      'Studio Medico Dott. Ferri — Controllo annuale fissato per martedì 22 dicembre alle ore 10:30. Portare tessera sanitaria ed esami recenti.',
  },
  {
    id: 'bolletta',
    name: 'Avviso luce (solo lettura).pdf',
    folder: 'download',
    type: 'pdf',
    category: 'documento',
    size: '512 KB',
    date: '12 dic 2026',
    lockedReadOnly: true,
    previewText:
      'Documento in sola lettura: puoi chiedere all’avatar di leggere la data di scadenza, ma i pagamenti bancari sono permanentemente disabilitati per sicurezza.',
  },
];

export const SAMPLE_MAILS = [
  {
    id: 'm1',
    from: 'Farmacia Centrale',
    subject: 'Ritiro prenotazione disponibile',
    time: '09:40',
    body: 'Buongiorno, i prodotti prenotati ieri sono pronti al banco 2 fino alle 19:30.',
  },
  {
    id: 'm2',
    from: 'Marco (Tutore)',
    subject: 'Foto della gita sul lago',
    time: 'Ieri',
    body: 'Ciao! Ti ho salvato le due foto delle auto in cartella Download: la BMW e la Mercedes. Chiedi pure a Rossi di aprirle.',
  },
  {
    id: 'm3',
    from: 'Studio Dott. Ferri',
    subject: 'Conferma appuntamento martedì',
    time: '15 dic',
    body: 'Gentile paziente, confermiamo la visita del 22 dicembre alle ore 10:30.',
  },
];

export const SAMPLE_EVENTS = [
  {
    id: 'e1',
    day: 'Oggi',
    time: '16:00',
    title: 'Telefonata con Marco e nipoti',
    note: 'Videochiamata di famiglia',
  },
  {
    id: 'e2',
    day: 'Mar 22 dic',
    time: '10:30',
    title: 'Visita di controllo Dott. Ferri',
    note: 'Portare il promemoria dalla cartella Download',
  },
  {
    id: 'e3',
    day: 'Gio 24 dic',
    time: '19:30',
    title: 'Cena della vigilia in famiglia',
    note: 'A casa di Marco',
  },
];

export interface LessonItem {
  id: string;
  title: string;
  duration: string;
  difficulty: string;
  description: string;
  steps: string[];
  demoAction: 'car_demo' | 'mail_demo' | 'calendar_demo' | 'security_demo';
}

export const LESSONS: LessonItem[] = [
  {
    id: 'lesson-cars',
    title: 'Aprire cartelle e scegliere tra due foto',
    duration: '2 min',
    difficulty: 'Base',
    description:
      'Guarda come l’avatar apre la cartella File, clicca su Download e ti chiede se aprire la foto della BMW o della Mercedes.',
    steps: [
      'Chiama l’avatar con il suo nome e chiedi di aprire la cartella Download.',
      'Osserva il dito virtuale che indica e clicca la cartella corretta.',
      'Chiedi "Apri foto auto": l’avatar nota 2 file e ti chiede quale preferisci.',
      'Rispondi "BMW" oppure "Mercedes", poi prova a dire "Chiudi tutto".',
    ],
    demoAction: 'car_demo',
  },
  {
    id: 'lesson-mail',
    title: 'Leggere la posta senza errori',
    duration: '1 min',
    difficulty: 'Base',
    description:
      'L’avatar apre i messaggi ricevuti e te li legge con voce chiara e ritmo lento, evitando link sospetti.',
    steps: [
      'Verifica che il permesso "Posta" sia attivo nello scanner.',
      'Chiedi "Apri la posta" per visualizzare l’elenco a caratteri grandi.',
      'Tocca un messaggio o chiedi all’avatar di leggerlo ad alta voce.',
    ],
    demoAction: 'mail_demo',
  },
  {
    id: 'lesson-calendar',
    title: 'Controllare visite e appuntamenti',
    duration: '1 min',
    difficulty: 'Base',
    description:
      'Scopri come ricordare date importanti e visite mediche con una singola domanda vocale.',
    steps: [
      'Chiedi "Apri il calendario" per vedere i prossimi impegni.',
      'Ogni appuntamento mostra data, ora e promemoria in caratteri leggibili.',
    ],
    demoAction: 'calendar_demo',
  },
  {
    id: 'lesson-safety',
    title: 'Consenso a 3 pulsanti e blocco pagamenti',
    duration: '2 min',
    difficulty: 'Sicurezza',
    description:
      'Prova cosa succede quando chiedi un’operazione delicata oppure un pagamento: il denaro è sempre protetto.',
    steps: [
      'Le operazioni importanti mostrano sempre: Procedo, Torna indietro, Annulla.',
      'Bonifici, acquisti e carte di credito sono bloccati in modo permanente.',
      'In caso di dubbio puoi premere "Chiedi aiuto al tutore".',
    ],
    demoAction: 'security_demo',
  },
];

export const INITIAL_MEDICATIONS = [
  {
    id: 'med-1',
    name: 'Compressa pressione',
    time: '08:30',
    dosage: '1 compressa con acqua',
    note: 'Dopo colazione',
    takenToday: true,
    enabled: true,
  },
  {
    id: 'med-2',
    name: 'Vitamina D',
    time: '13:00',
    dosage: '10 gocce',
    note: 'Durante il pranzo',
    takenToday: false,
    enabled: true,
  },
  {
    id: 'med-3',
    name: 'Compresse serali',
    time: '20:30',
    dosage: '1 compressa',
    note: 'Prima di dormire',
    takenToday: false,
    enabled: true,
  },
];

export const INITIAL_QUICK_CONTACTS = [
  {
    id: 'ct-marco',
    name: 'Marco',
    role: 'Figlio · Tutore principale',
    phone: '+39 333 412 8890',
    color: 'bg-teal-700',
  },
  {
    id: 'ct-sara',
    name: 'Sara',
    role: 'Nipote',
    phone: '+39 347 905 2214',
    color: 'bg-indigo-700',
  },
  {
    id: 'ct-ferri',
    name: 'Dott. Ferri',
    role: 'Medico di famiglia',
    phone: '+39 02 458 1120',
    color: 'bg-emerald-700',
  },
  {
    id: 'ct-farmacia',
    name: 'Farmacia',
    role: 'Farmacia Centrale',
    phone: '+39 02 458 3399',
    color: 'bg-amber-700',
  },
];

export const SCAM_SAMPLE_MESSAGES = [
  {
    label: 'Finto corriere SMS',
    text: 'BRT Avviso: il tuo pacco è bloccato in dogana. Clicca subito http://brt-verifica-pacco.info e paga 2,99€ con carta entro 2 ore.',
  },
  {
    label: 'Falsa banca SMS',
    text: 'Allerta Sicurezza: accesso anomalo rilevato sul tuo conto. Inserisci codice PIN e password su sicurezza-conto-verifica.net per non essere bloccato.',
  },
  {
    label: 'Messaggio vero farmacia',
    text: 'Buongiorno, la sua prenotazione presso Farmacia Centrale è pronta per il ritiro al banco 2 fino alle ore 19:30.',
  },
];

export const DEFAULT_CHILD_CONTROLS = {
  enabled: false,
  studyMode: false,
  allowedStart: '08:00',
  allowedEnd: '20:30',
  ageTier: '10-13' as const,
  blockInAppPurchases: true,
  dailyLimitMinutes: 90,
  allowedApps: {
    files: true,
    mail: true,
    calendar: true,
    browser: false,
    whatsapp: true,
    youtube: true,
  },
};

export const DEFAULT_ANTI_MISTAKE = {
  lockUninstall: true,
  lockWifiToggle: true,
  lockVolumeMute: true,
  autoReadNotifications: true,
};

export const DEFAULT_ADMIN_SECURITY = {
  primaryAdminName: 'Marco (Amministratore)',
  adminPin: '1234',
  requireAdminForSystemChanges: true,
  allowMinorCreativeAvatars: true,
  detectedRole: 'admin' as const,
  minorBlockedAttempts: 0,
  setupAt: null as string | null,
};

export const ANDROID_NATIVE_CHECKLIST = [
  {
    title: 'Servizio di Accessibilità (AccessibilityService)',
    detail: 'Consente all’avatar di leggere la schermata e premere i pulsanti al posto dell’utente nelle app reali (WhatsApp, Galleria, Impostazioni).',
  },
  {
    title: 'Finestra sovrapposta (SYSTEM_ALERT_WINDOW)',
    detail: 'Mantiene Rossi visibile sopra ogni app Android anche quando si esce dalla schermata principale.',
  },
  {
    title: 'Launcher semplificato opzionale',
    detail: 'Permette davvero di azzerare la schermata iniziale del telefono lasciando solo l’avatar, le foto dei contatti e il tasto SOS.',
  },
  {
    title: 'Parola di risveglio locale (Wake Word offline)',
    detail: 'Ascolta solo il nome scelto (es. "Rossi") direttamente sul dispositivo senza inviare audio continuo su Internet.',
  },
  {
    title: 'Sincronizzazione cloud cifrata tra dispositivi',
    detail: 'Collega in tempo reale telefono dell’anziano/bambino e telefono del maggiorenne autorizzato con avvisi push prioritari.',
  },
];

export const DEFAULT_ACCESSIBILITY = {
  preset: 'standard' as const,
  headTrackingEnabled: false,
  switchControlEnabled: false,
  switchScanIntervalMs: 1800,
  highContrast: false,
  magnifierZoom: 1 as 1 | 1.25 | 1.5,
  contextualDescription: true,
  liveCaptions: true,
  soundAlerts: true,
  adaptiveSpeech: true,
  zeroDistractionMode: false,
  sensoryCalmMode: false,
  frustrationDetection: true,
};

export const ACCESSIBILITY_PRESET_LABELS = {
  standard: {
    label: 'Standard',
    description: 'Tutte le funzioni di AmicoVivo attive in equilibrio.',
  },
  motor: {
    label: 'Motorio',
    description: 'Scansione automatica (Switch Control), Macro gestuali e supporto Head Tracking.',
  },
  visual: {
    label: 'Visivo',
    description: 'Alto contrasto, lente 125%, riassunti vocali e lettore fotocamera.',
  },
  hearing: {
    label: 'Uditivo / Parola',
    description: 'Sottotitoli grandi, avvisi sonori visivi, voce adattiva e frasi TTS rapide.',
  },
  cognitive: {
    label: 'Cognitivo / CAA',
    description: 'Modalità Zero Distrazioni, tabella simboli CAA e gestione sovraccarico sensoriale.',
  },
  custom: {
    label: 'Personalizzato',
    description: 'Combinazione su misura scelta dal tutore.',
  },
};

export const QUICK_TTS_PHRASES = [
  'Ho bisogno di aiuto, per favore.',
  'Sì, va bene.',
  'No, grazie.',
  'Un attimo di pazienza.',
  'Chiama mia figlia Elena.',
  'Dove sono le mie medicine?',
  'Ho fame o sete.',
  'Sento dolore, avvisa il tutore.',
];

export const CAA_SYMBOLS = [
  { id: 'voglio', label: 'Voglio', phrase: 'Voglio', group: 'azione', color: 'bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700' },
  { id: 'aiuta', label: 'Aiuto', phrase: 'Ho bisogno di aiuto', group: 'urgenza', color: 'bg-red-100 dark:bg-red-950/50 border-red-300 dark:border-red-700' },
  { id: 'chiama', label: 'Chiama', phrase: 'Chiama', group: 'azione', color: 'bg-emerald-100 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700' },
  { id: 'apri', label: 'Apri', phrase: 'Apri', group: 'azione', color: 'bg-teal-100 dark:bg-teal-950/50 border-teal-300 dark:border-teal-700' },
  { id: 'acqua', label: 'Acqua', phrase: 'acqua', group: 'bisogno', color: 'bg-sky-100 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700' },
  { id: 'famiglia', label: 'Famiglia', phrase: 'mia figlia Elena', group: 'persona', color: 'bg-indigo-100 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700' },
  { id: 'medicine', label: 'Medicine', phrase: 'le medicine', group: 'bisogno', color: 'bg-rose-100 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700' },
  { id: 'cartoni', label: 'Cartoni', phrase: 'i cartoni su YouTube', group: 'attivita', color: 'bg-purple-100 dark:bg-purple-950/50 border-purple-300 dark:border-purple-700' },
  { id: 'foto', label: 'Foto', phrase: 'la cartella Download', group: 'attivita', color: 'bg-cyan-100 dark:bg-cyan-950/50 border-cyan-300 dark:border-cyan-700' },
  { id: 'pausa', label: 'Pausa / Calma', phrase: 'Ferma tutto, voglio una pausa', group: 'urgenza', color: 'bg-stone-200 dark:bg-stone-800 border-stone-400 dark:border-stone-600' },
  { id: 'si', label: 'Sì', phrase: 'Sì', group: 'risposta', color: 'bg-emerald-100 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-700' },
  { id: 'no', label: 'No', phrase: 'No', group: 'risposta', color: 'bg-red-100 dark:bg-red-950/50 border-red-400 dark:border-red-700' },
];
