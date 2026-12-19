import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Folder,
  Hand,
  Maximize2,
  Phone,
  Pill,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  UserCircle2,
  Users,
} from 'lucide-react';
import {
  AccessibilityProfilePreset,
  AccessibilitySettings,
  ActivityEntry,
  AdminSecurityState,
  AiEngineMode,
  AiEngineUsed,
  AntiMistakeSettings,
  AppSettings,
  AppWindow,
  AssistantActionResponse,
  AutonomyMode,
  AvatarMood,
  BiometricStatus,
  ChildControlSettings,
  ConsentRequest,
  FamilyState,
  FileFolder,
  GeneratedAsset,
  GuideAnnotation,
  MedicationReminder,
  NavTab,
  PermissionCategory,
  PermissionItem,
  ProfileType,
  QuickContact,
  SampleFile,
} from './types';
import {
  DEFAULT_ACCESSIBILITY,
  DEFAULT_ADMIN_SECURITY,
  DEFAULT_ANTI_MISTAKE,
  DEFAULT_CHILD_CONTROLS,
  DEFAULT_SETTINGS,
  INITIAL_MEDICATIONS,
  INITIAL_PERMISSIONS,
  INITIAL_QUICK_CONTACTS,
  LessonItem,
  SAMPLE_FILES,
} from './data/catalog';
import {
  listItalianVoices,
  type MouthViseme,
  speakItalian,
  stopSpeaking,
} from './utils/speech';
import { compressImageDataUrl, safeSetLocalStorage } from './utils/image';
import { runLocalAiCommand } from './utils/localAi';
import { AvatarStage } from './components/AvatarStage';
import { ConsentOverlay } from './components/ConsentOverlay';
import { BiometricSetupModal } from './components/BiometricSetupModal';
import { PermissionsScannerView } from './components/PermissionsScannerView';
import { FamilyTutorView } from './components/FamilyTutorView';
import { CustomizeView } from './components/CustomizeView';
import { LearnView } from './components/LearnView';
import { SignLanguagePanel } from './components/SignLanguagePanel';
import { type CareTab, ElderlyCarePanel } from './components/ElderlyCarePanel';
import { SosHoldButton } from './components/SosHoldButton';
import { AdminLockModal } from './components/AdminLockModal';
import { AccessibilityHubModal } from './components/AccessibilityHubModal';
import { AssistiveOverlays } from './components/AssistiveOverlays';

const STORAGE_KEYS = {
  settings: 'amicovivo_settings_v1',
  permissions: 'amicovivo_permissions_v1',
  biometrics: 'amicovivo_biometrics_v1',
  medications: 'amicovivo_meds_v1',
  contacts: 'amicovivo_contacts_v1',
  childControls: 'amicovivo_child_v1',
  antiMistake: 'amicovivo_locks_v1',
  adminSecurity: 'amicovivo_admin_v1',
  generatedAssets: 'amicovivo_generated_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function loadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function nowTime(): string {
  return new Date().toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const DEFAULT_FAMILY_STATE: FamilyState = {
  pairingCode: 'AV-4829',
  tutorConnected: true,
  tutorName: 'Marco (Figlio / Tutore)',
  requests: [],
  messages: [],
  liveHelpActive: false,
  lastUpdated: new Date().toISOString(),
};

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadJson<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    return {
      ...DEFAULT_SETTINGS,
      ...loaded,
      backgroundId: loaded.backgroundId || 'beach',
      aiEngineMode: loaded.aiEngineMode || 'hybrid',
      autonomyMode: loaded.autonomyMode || 'confirm',
      screenReadingEnabled:
        typeof loaded.screenReadingEnabled === 'boolean' ? loaded.screenReadingEnabled : true,
      privacyShieldEnabled:
        typeof loaded.privacyShieldEnabled === 'boolean' ? loaded.privacyShieldEnabled : true,
      continuousVoiceMode:
        typeof loaded.continuousVoiceMode === 'boolean' ? loaded.continuousVoiceMode : true,
    };
  });
  const [permissions, setPermissions] = useState<PermissionItem[]>(() =>
    loadArray<PermissionItem>(STORAGE_KEYS.permissions, INITIAL_PERMISSIONS)
  );
  const [biometrics, setBiometrics] = useState<BiometricStatus>(() =>
    loadJson<BiometricStatus>(STORAGE_KEYS.biometrics, {
      completed: false,
      cameraEnabled: false,
      faceVerified: false,
      microphoneEnabled: false,
      fingerprintVerified: false,
      ownerVerifiedAt: null,
    })
  );

  const [activeTab, setActiveTab] = useState<NavTab>('avatar');
  const [zeroScreenMode, setZeroScreenMode] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [showSignLanguage, setShowSignLanguage] = useState(false);

  const [medications, setMedications] = useState<MedicationReminder[]>(() =>
    loadArray<MedicationReminder>(STORAGE_KEYS.medications, INITIAL_MEDICATIONS)
  );
  const [contacts, setContacts] = useState<QuickContact[]>(() =>
    loadArray<QuickContact>(STORAGE_KEYS.contacts, INITIAL_QUICK_CONTACTS)
  );
  const [childControls, setChildControls] = useState<ChildControlSettings>(() => {
    const loaded = loadJson<ChildControlSettings>(
      STORAGE_KEYS.childControls,
      DEFAULT_CHILD_CONTROLS
    );
    return {
      ...DEFAULT_CHILD_CONTROLS,
      ...loaded,
      allowedApps: {
        ...DEFAULT_CHILD_CONTROLS.allowedApps,
        ...(loaded.allowedApps || {}),
      },
    };
  });
  const [antiMistake, setAntiMistake] = useState<AntiMistakeSettings>(() =>
    loadJson<AntiMistakeSettings>(STORAGE_KEYS.antiMistake, DEFAULT_ANTI_MISTAKE)
  );
  const [adminSecurity, setAdminSecurity] = useState<AdminSecurityState>(() =>
    loadJson<AdminSecurityState>(STORAGE_KEYS.adminSecurity, DEFAULT_ADMIN_SECURITY)
  );
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedAsset[]>(() =>
    loadArray<GeneratedAsset>(STORAGE_KEYS.generatedAssets, [])
  );
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminLockModal, setAdminLockModal] = useState<{
    open: boolean;
    actionLabel: string;
  }>({ open: false, actionLabel: '' });
  const [carePanelOpen, setCarePanelOpen] = useState(false);
  const [carePanelTab, setCarePanelTab] = useState<CareTab>('scam');
  const [scamDraftText, setScamDraftText] = useState('');
  const [activeMedAlarm, setActiveMedAlarm] = useState<MedicationReminder | null>(null);

  const [mood, setMood] = useState<AvatarMood>('idle');
  const [viseme, setViseme] = useState<MouthViseme>('closed');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenMessage, setSpokenMessage] = useState(
    () =>
      `Ciao! Sono ${settings.avatarName}, il tuo assistente. Chiamami a voce o tocca una prova qui sotto per imparare insieme.`
  );
  const [tutorialNote, setTutorialNote] = useState(
    'Ogni operazione delicata chiede sempre conferma con 3 pulsanti: Procedo, Torna indietro, Annulla.'
  );
  const [financialBlockMessage, setFinancialBlockMessage] = useState('');
  const [showCarChoiceButtons, setShowCarChoiceButtons] = useState(false);

  const [openWindow, setOpenWindow] = useState<AppWindow>('none');
  const [openFolder, setOpenFolder] = useState<FileFolder>('root');
  const [selectedFile, setSelectedFile] = useState<SampleFile | null>(null);
  const [pointerTarget, setPointerTarget] = useState<{
    x: number;
    y: number;
    label: string;
  } | null>(null);

  const [consent, setConsent] = useState<ConsentRequest | null>(null);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [aiCustomizeError, setAiCustomizeError] = useState('');
  const [lastEngineUsed, setLastEngineUsed] = useState<AiEngineUsed>('local');
  const [pendingEscalationCommand, setPendingEscalationCommand] = useState<string | null>(
    null
  );
  const [isSequenceActive, setIsSequenceActive] = useState(false);
  const [guideAnnotation, setGuideAnnotation] = useState<GuideAnnotation | null>(null);
  const [whatsappDraft, setWhatsappDraft] = useState('');
  const [youtubeQuery, setYoutubeQuery] = useState('');
  const [activeCartoonId, setActiveCartoonId] = useState<string | null>(null);
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(() =>
    loadJson<AccessibilitySettings>('amicovivo_a11y_v1', DEFAULT_ACCESSIBILITY)
  );
  const [showAccessibilityHub, setShowAccessibilityHub] = useState(false);
  const [soundAlertLabel, setSoundAlertLabel] = useState<string | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [italianVoices, setItalianVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [familyState, setFamilyState] = useState<FamilyState>(DEFAULT_FAMILY_STATE);

  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([
    {
      id: 'act-1',
      time: nowTime(),
      message: 'Protezione pagamenti attiva: transazioni sempre bloccate.',
      type: 'blocked',
    },
    {
      id: 'act-2',
      time: nowTime(),
      message: 'Avvia la verifica iniziale per attivare camera, microfono e impronta.',
      type: 'info',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const activeTimersRef = useRef<number[]>([]);

  const addLog = useCallback((message: string, type: ActivityEntry['type'] = 'info') => {
    setActivityLog((prev) => [
      { id: `act-${Date.now()}-${Math.random()}`, time: nowTime(), message, type },
      ...prev.slice(0, 12),
    ]);
  }, []);

  // Sync theme, font scale, accent attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', settings.accentColor);
    root.setAttribute('data-font-scale', settings.fontScale);
    safeSetLocalStorage(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-high-contrast', String(accessibility.highContrast));
    root.setAttribute('data-calm-mode', String(accessibility.sensoryCalmMode));
    safeSetLocalStorage('amicovivo_a11y_v1', JSON.stringify(accessibility));
  }, [accessibility]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.permissions, JSON.stringify(permissions));
  }, [permissions]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.biometrics, JSON.stringify(biometrics));
  }, [biometrics]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.medications, JSON.stringify(medications));
  }, [medications]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.contacts, JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.childControls, JSON.stringify(childControls));
  }, [childControls]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.antiMistake, JSON.stringify(antiMistake));
  }, [antiMistake]);

  useEffect(() => {
    safeSetLocalStorage(STORAGE_KEYS.adminSecurity, JSON.stringify(adminSecurity));
  }, [adminSecurity]);

  useEffect(() => {
    // Keep up to 8 recent voice-created assets safely within localStorage quota
    safeSetLocalStorage(
      STORAGE_KEYS.generatedAssets,
      JSON.stringify(generatedAssets.slice(0, 8))
    );
  }, [generatedAssets]);

  // Load Italian TTS voices
  useEffect(() => {
    const loadVoices = () => setItalianVoices(listItalianVoices());
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Fetch and sync Family / Tutor state
  const fetchFamilyState = useCallback(async () => {
    try {
      const res = await fetch('/api/family/state');
      if (res.ok) {
        const data = await res.json();
        setFamilyState(data);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    fetchFamilyState();
    const timer = window.setInterval(fetchFamilyState, 6000);
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('amicovivo_family');
      bc.onmessage = (event) => {
        if (event.data && event.data.pairingCode) {
          setFamilyState(event.data);
        }
      };
      broadcastRef.current = bc;
    }
    return () => {
      window.clearInterval(timer);
      broadcastRef.current?.close();
    };
  }, [fetchFamilyState]);

  const broadcastFamily = (next: FamilyState) => {
    setFamilyState(next);
    broadcastRef.current?.postMessage(next);
  };

  const say = useCallback(
    (text: string, nextMood: AvatarMood = 'speaking') => {
      setSpokenMessage(text);
      setMood(nextMood);
      setIsSpeaking(true);
      speakItalian(text, {
        rate: settings.speechRate,
        voiceURI: settings.voiceURI,
        muted: voiceMuted,
        onViseme: (v) => setViseme(v),
        onEnd: () => {
          setViseme('closed');
          setIsSpeaking(false);
          setMood('idle');
        },
      });
    },
    [settings.speechRate, settings.voiceURI, voiceMuted]
  );

  const clearAllSequences = useCallback(() => {
    activeTimersRef.current.forEach((id) => window.clearTimeout(id));
    activeTimersRef.current = [];
    setIsSequenceActive(false);
  }, []);

  const scheduleStep = useCallback((fn: () => void, delayMs: number) => {
    setIsSequenceActive(true);
    const id = window.setTimeout(() => {
      activeTimersRef.current = activeTimersRef.current.filter((x) => x !== id);
      if (activeTimersRef.current.length === 0) {
        setIsSequenceActive(false);
      }
      fn();
    }, delayMs);
    activeTimersRef.current.push(id);
  }, []);

  const showPointerBriefly = useCallback(
    (x: number, y: number, label: string) => {
      setPointerTarget({ x, y, label });
      scheduleStep(() => {
        setPointerTarget(null);
      }, 1500);
    },
    [scheduleStep]
  );

  const handleStopAll = useCallback(
    (reason = 'Fermato tutto subito. Non sto più eseguendo alcuna azione.') => {
      clearAllSequences();
      stopSpeaking();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore if already stopped
      }
      setIsListening(false);
      setIsSpeaking(false);
      setViseme('closed');
      setIsBusy(false);
      setPointerTarget(null);
      setGuideAnnotation(null);
      setPendingEscalationCommand(null);
      setConsent(null);
      setMood('idle');
      setSpokenMessage(reason);
      setTutorialNote('Stop immediato attivato: operazioni, voce e comandi interrotti.');
      addLog('Stop immediato (“Ferma tutto”) attivato.', 'blocked');
    },
    [addLog, clearAllSequences]
  );

  // Live Screen Reading context summary (respects Privacy Shield redaction)
  const screenContextSummary = (() => {
    if (!settings.screenReadingEnabled) return 'Lettura schermo disattivata.';
    if (openWindow === 'vault') {
      return settings.privacyShieldEnabled
        ? 'Schermo oscurato dallo Scudo Privacy — nessun dato trasmesso all’AI.'
        : 'Schermo letto: Area sensibile (attiva lo Scudo Privacy!).';
    }
    if (openWindow === 'whatsapp') {
      return 'Schermo letto: WhatsApp — Chat Elena (Figlia), Sara, Numero sconosciuto.';
    }
    if (openWindow === 'youtube') {
      return activeCartoonId
        ? 'Schermo letto: YouTube Sicuro — Cartone in riproduzione.'
        : `Schermo letto: YouTube Sicuro${youtubeQuery ? ` — ricerca "${youtubeQuery}"` : ' — catalogo bambini'}.`;
    }
    if (openWindow === 'files') {
      return selectedFile
        ? `Schermo letto: File aperto "${selectedFile.name}".`
        : openFolder === 'download'
        ? 'Schermo letto: Cartella Download (2 foto auto: BMW e Mercedes).'
        : 'Schermo letto: Archivio File.';
    }
    if (openWindow === 'mail') return 'Schermo letto: Posta ricevuta (con controllo anti-truffa).';
    if (openWindow === 'calendar') return 'Schermo letto: Calendario visite e promemoria.';
    if (openWindow === 'settings') return 'Schermo letto: Impostazioni telefono.';
    if (openWindow === 'browser') return 'Schermo letto: Browser sicuro.';
    if (openWindow === 'apps') return 'Schermo letto: Elenco applicazioni.';
    return `Schermo letto: Solo avatar (${settings.avatarName}) su sfondo ${settings.backgroundId}.`;
  })();

  const hasPermission = useCallback(
    (cat: PermissionCategory) =>
      permissions.find((p) => p.id === cat)?.allowed ?? false,
    [permissions]
  );

  const openConsentDialog = useCallback(
    (title: string, description: string, onProceed: () => void, previousStepLabel?: string) => {
      setConsent({
        id: `c-${Date.now()}`,
        title,
        description,
        previousStepLabel,
        onProceed: () => {
          setConsent(null);
          onProceed();
          addLog(`Confermato: ${title}`, 'consent');
        },
        onGoBack: () => {
          setConsent(null);
          say('Va bene, siamo tornati al passaggio precedente.');
          addLog(`Tornato indietro da: ${title}`, 'info');
        },
        onCancel: () => {
          setConsent(null);
          say('Operazione annullata. Non ho modificato nulla.');
          addLog(`Annullato: ${title}`, 'info');
        },
      });
    },
    [addLog, say]
  );

  const triggerFinancialBlock = useCallback(
    (reason: string) => {
      setFinancialBlockMessage(reason);
      setShowCarChoiceButtons(false);
      say(
        'Non eseguo mai pagamenti, bonifici o operazioni con denaro. Sono stato progettato per proteggere il tuo conto.',
        'warning'
      );
      setTutorialNote('Protezione attiva: le operazioni bancarie e di spesa restano sempre bloccate.');
      addLog('Bloccato tentativo di operazione finanziaria.', 'blocked');
    },
    [addLog, say]
  );

  // Full animated demo: Open Files -> Download -> BMW / Mercedes question
  const runDownloadAndCarDemo = useCallback(() => {
    setActiveTab('avatar');
    setFinancialBlockMessage('');
    setShowCarChoiceButtons(false);
    setSelectedFile(null);
    if (!hasPermission('files')) {
      setOpenWindow('files');
      say('Il permesso Cartelle e File è disattivato. Puoi abilitarlo nella scheda Permessi.');
      return;
    }

    setMood('walking');
    setOpenWindow('files');
    setOpenFolder('root');
    say(`Certo! Apro la cartella File e tocco Download con il dito per mostrarti come fare.`, 'walking');
    setTutorialNote('Passo 1 di 2: osserva il dito dell’avatar che seleziona la cartella Download.');
    addLog('Avviata guida interattiva: Download e Foto Auto.', 'lesson');

    window.setTimeout(() => {
      setMood('pointing');
      showPointerBriefly(28, 36, 'Tocca Download');
    }, 600);

    window.setTimeout(() => {
      setOpenFolder('download');
      setShowCarChoiceButtons(true);
      say(
        'Ecco la cartella Download aperta! Ho trovato due foto di auto: BMW e Mercedes. Quale vuoi aprire?',
        'speaking'
      );
      setTutorialNote(
        'Passo 2 di 2: di’ oppure premi "BMW" o "Mercedes". Poi potrai dire "Chiudi tutto".'
      );
    }, 2000);
  }, [addLog, hasPermission, say, showPointerBriefly]);

  const handleCarChoice = useCallback(
    (carId: 'bmw' | 'mercedes') => {
      const target = SAMPLE_FILES.find((f) => f.id === carId);
      if (!target) return;
      setShowCarChoiceButtons(false);
      setOpenWindow('files');
      setOpenFolder('download');
      setMood('pointing');
      showPointerBriefly(carId === 'bmw' ? 30 : 72, 42, `Apro ${carId.toUpperCase()}`);
      window.setTimeout(() => {
        setSelectedFile(target);
        say(
          `Apro subito la foto della ${carId === 'bmw' ? 'BMW' : 'Mercedes'}. Quando vuoi tornare indietro dimmi "Chiudi".`
        );
        setTutorialNote('Per chiudere solo la foto dì "Chiudi". Per tornare solo all’avatar dì "Chiudi tutto".');
        addLog(`Aperta foto: ${target.name}`, 'info');
      }, 450);
    },
    [addLog, say, showPointerBriefly]
  );

  const applyAssistantReply = useCallback(
    (reply: AssistantActionResponse, engineUsed: AiEngineUsed) => {
      setLastEngineUsed(engineUsed);
      if (reply.tutorialStep) setTutorialNote(reply.tutorialStep);

      switch (reply.action) {
        case 'financial_blocked':
          triggerFinancialBlock(
            reply.financialBlockedReason ||
              'Le transazioni finanziarie e i pagamenti sono esclusi.'
          );
          break;

        case 'open_download':
          setOpenWindow('files');
          setOpenFolder('download');
          setSelectedFile(null);
          setShowCarChoiceButtons(true);
          showPointerBriefly(28, 36, 'Download');
          say(reply.spokenReply);
          addLog('Aperta cartella Download su comando.', 'info');
          break;

        case 'open_files':
          setOpenWindow('files');
          setOpenFolder('root');
          setSelectedFile(null);
          showPointerBriefly(30, 35, 'File');
          say(reply.spokenReply);
          break;

        case 'ask_car_choice':
          setOpenWindow('files');
          setOpenFolder('download');
          setSelectedFile(null);
          setShowCarChoiceButtons(true);
          say(reply.spokenReply);
          addLog('Richiesta scelta tra foto auto BMW e Mercedes.', 'info');
          break;

        case 'open_file': {
          const found = SAMPLE_FILES.find((f) => f.id === reply.targetFileId);
          if (found) {
            setOpenWindow('files');
            setOpenFolder('download');
            setShowCarChoiceButtons(false);
            setSelectedFile(found);
            addLog(`Aperto file: ${found.name}`, 'info');
          }
          say(reply.spokenReply);
          break;
        }

        case 'close_file':
          setSelectedFile(null);
          say(reply.spokenReply);
          addLog('Chiuso file aperto.', 'info');
          break;

        case 'close_all':
          setSelectedFile(null);
          setOpenWindow('none');
          setOpenFolder('root');
          setShowCarChoiceButtons(false);
          setFinancialBlockMessage('');
          say(reply.spokenReply);
          addLog('Chiuso tutto: schermata solo avatar.', 'info');
          break;

        case 'open_mail':
          setOpenWindow('mail');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          say(reply.spokenReply);
          break;

        case 'open_calendar':
          setOpenWindow('calendar');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          say(reply.spokenReply);
          break;

        case 'open_settings':
          setOpenWindow('settings');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          say(reply.spokenReply);
          break;

        case 'open_browser':
          setOpenWindow('browser');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          say(reply.spokenReply);
          break;

        case 'open_apps':
          setOpenWindow('apps');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          say(reply.spokenReply);
          break;

        case 'open_whatsapp':
          setOpenWindow('whatsapp');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          setGuideAnnotation({
            x: 82,
            y: 26,
            label: '1. Pulsante Chiama Elena',
            stepText: 'Premi qui per chiamare tua figlia su WhatsApp.',
            variant: 'guide',
          });
          say(reply.spokenReply);
          addLog('Aperto WhatsApp (lettura schermo attiva).', 'info');
          break;

        case 'whatsapp_call_daughter':
          setOpenWindow('whatsapp');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          if (!childControls.allowedApps.whatsapp) {
            say('WhatsApp è stato limitato dal tutore nel pannello Famiglia.', 'warning');
            break;
          }
          if (settings.autonomyMode === 'guide') {
            setGuideAnnotation({
              x: 82,
              y: 26,
              label: 'Tocca Chiama Elena',
              stepText: 'Modalità Guida visiva: tocca il cerchio per avviare la chiamata.',
              variant: 'guide',
            });
            setTutorialNote('Modalità Guida visiva: ho cerchiato il tasto Chiama Elena così puoi premerlo tu.');
            say('Ho aperto WhatsApp e cerchiato il pulsante verde Chiama accanto a Elena.');
          } else {
            setGuideAnnotation({
              x: 82,
              y: 26,
              label: 'In attesa di conferma',
              stepText: 'Conferma prima di avviare la chiamata vocale.',
              variant: 'acting',
            });
            say(reply.spokenReply);
            openConsentDialog(
              'Chiamare Elena (Figlia) su WhatsApp?',
              'Elena è nei contatti autorizzati. Vuoi avviare la chiamata ora?',
              () => {
                setGuideAnnotation(null);
                say('Sto avviando la chiamata WhatsApp verso Elena!');
                addLog('Chiamata WhatsApp avviata a Elena (Figlia).', 'consent');
              }
            );
          }
          break;

        case 'open_youtube':
          setOpenWindow('youtube');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          setGuideAnnotation(null);
          say(reply.spokenReply);
          addLog('Aperto YouTube Sicuro.', 'info');
          break;

        case 'youtube_cartoons':
          setOpenWindow('youtube');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          if (!childControls.allowedApps.youtube) {
            say('YouTube è stato sospeso dal tutore nel pannello Famiglia.', 'warning');
            break;
          }
          setYoutubeQuery('cartoni');
          if (settings.autonomyMode === 'guide') {
            setGuideAnnotation({
              x: 86,
              y: 38,
              label: 'Premi Play',
              stepText: 'Tocca il primo cartone per farlo partire.',
              variant: 'guide',
            });
            setTutorialNote('Modalità Guida visiva: ho scritto "cartoni" e cerchiato il pulsante Play.');
            say('Ho cercato i cartoni animati su YouTube Sicuro. Tocca il pulsante Play cerchiato!');
          } else {
            say('Apro YouTube Sicuro, scrivo "cartoni" e faccio partire Le Avventure del Boschetto!', 'walking');
            showPointerBriefly(84, 38, 'Tocca Play');
            scheduleStep(() => {
              setActiveCartoonId('boschetto');
              setGuideAnnotation(null);
              addLog('Avviato cartone sicuro su YouTube su comando.', 'info');
            }, 900);
          }
          break;

        case 'open_privacy_vault':
          setOpenWindow('vault');
          setSelectedFile(null);
          setShowCarChoiceButtons(false);
          setGuideAnnotation(null);
          say(reply.spokenReply);
          addLog('Aperta area dimostrativa Scudo Privacy.', 'info');
          break;

        case 'stop_all':
          handleStopAll(reply.spokenReply);
          break;

        case 'start_scanner':
          setActiveTab('permessi');
          say(reply.spokenReply);
          break;

        case 'request_tutor_help':
          setActiveTab('famiglia');
          say(reply.spokenReply);
          break;

        case 'start_tutorial':
          runDownloadAndCarDemo();
          break;

        case 'open_sign_language':
          setShowSignLanguage(true);
          say(reply.spokenReply);
          addLog('Aperta lettura lingua dei segni (LIS).', 'info');
          break;

        case 'request_consent':
          say(reply.spokenReply);
          openConsentDialog(
            reply.consentTitle || 'Conferma operazione richiesta',
            reply.consentDescription ||
              'Vuoi procedere con questa operazione sul telefono?',
            () => {
              say('Operazione completata con il tuo consenso.');
            }
          );
          break;

        default:
          say(reply.spokenReply);
          break;
      }
    },
    [
      addLog,
      childControls.allowedApps.whatsapp,
      childControls.allowedApps.youtube,
      handleStopAll,
      openConsentDialog,
      runDownloadAndCarDemo,
      say,
      scheduleStep,
      settings.autonomyMode,
      showPointerBriefly,
      triggerFinancialBlock,
    ]
  );

  // Send voice/text command: local on-device engine first, external AI on demand or in hybrid/cloud mode
  const handleSendCommand = useCallback(
    async (rawText: string, options?: { forceExternal?: boolean }) => {
      const text = rawText.trim();
      if (!text) return;
      // Interrupt any previous speech/steps smoothly when the user speaks or types a new command
      clearAllSequences();
      stopSpeaking();
      setIsSpeaking(false);
      setGuideAnnotation(null);
      setFinancialBlockMessage('');
      setPendingEscalationCommand(null);
      setIsBusy(true);
      setMood('walking');

      // Quick local natural-language shortcuts for car choice & quick calling
      const lower = text.toLowerCase();
      if (lower.includes('chiama ')) {
        const matchedContact = contacts.find((c) =>
          lower.includes(c.name.toLowerCase())
        );
        if (matchedContact) {
          setLastEngineUsed('local');
          setIsBusy(false);
          openConsentDialog(
            `Chiamare ${matchedContact.name}?`,
            `Vuoi avviare una chiamata verso ${matchedContact.name} (${matchedContact.phone})?`,
            () => {
              say(`Sto avviando la chiamata verso ${matchedContact.name}.`);
              addLog(`Chiamata avviata a ${matchedContact.name}.`, 'info');
            }
          );
          return;
        }
      }
      if (lower === 'bmw' || (showCarChoiceButtons && lower.includes('bmw'))) {
        setLastEngineUsed('local');
        setIsBusy(false);
        handleCarChoice('bmw');
        return;
      }
      if (lower === 'mercedes' || (showCarChoiceButtons && lower.includes('mercedes'))) {
        setLastEngineUsed('local');
        setIsBusy(false);
        handleCarChoice('mercedes');
        return;
      }

      const isMinorLockedNow =
        (settings.profileType === 'minor' || adminSecurity.detectedRole === 'minor') &&
        !adminUnlocked;

      if (!options?.forceExternal && settings.aiEngineMode !== 'cloud') {
        const local = runLocalAiCommand(text, {
          avatarName: settings.avatarName,
          openFolder,
          hasOpenFile: Boolean(selectedFile),
          isMinorLocked: isMinorLockedNow,
          adaptiveSpeech: accessibility.adaptiveSpeech,
        });

        if (local.handled && local.response) {
          applyAssistantReply(local.response, 'local');
          setIsBusy(false);
          return;
        }

        if (local.needsExternalAi && settings.aiEngineMode === 'local') {
          setLastEngineUsed('local');
          setPendingEscalationCommand(text);
          setTutorialNote(
            'Questa richiesta è complessa per l’AI locale: premi "Passa ad AI esterna" qui sopra per farla gestire dal cloud.'
          );
          say(
            `${local.complexityReason || 'Questa richiesta è troppo complessa per il motore locale.'} Vuoi che passi all’AI esterna?`
          );
          setIsBusy(false);
          return;
        }
      }

      try {
        const permMap = permissions.reduce<Record<string, boolean>>((acc, p) => {
          acc[p.id] = p.allowed;
          return acc;
        }, {});

        const res = await fetch('/api/assistant/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            avatarName: settings.avatarName,
            userName: settings.userName,
            userProfile: settings.profileType,
            isMinorLocked: isMinorLockedNow,
            permissions: permMap,
            openWindow,
            openFolder,
            selectedFileId: selectedFile?.id ?? '',
            screenContext: settings.privacyShieldEnabled && openWindow === 'vault'
              ? 'Schermo oscurato dallo Scudo Privacy'
              : screenContextSummary,
            autonomyMode: settings.autonomyMode,
            privacyShieldEnabled: settings.privacyShieldEnabled,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          const msg = data.error || 'Errore nella comunicazione con il servizio AI esterno.';
          say(msg, 'warning');
          addLog(msg, 'info');
          setIsBusy(false);
          return;
        }

        applyAssistantReply(data as AssistantActionResponse, 'cloud');
        if (options?.forceExternal) {
          addLog('Richiesta complessa passata all’AI esterna su scelta utente.', 'info');
        }
      } catch {
        say(
          'Non riesco a contattare l’AI esterna in questo momento. I comandi base locali restano comunque disponibili.',
          'warning'
        );
      } finally {
        setIsBusy(false);
      }
    },
    [
      addLog,
      adminSecurity.detectedRole,
      adminUnlocked,
      applyAssistantReply,
      clearAllSequences,
      contacts,
      handleCarChoice,
      openConsentDialog,
      openFolder,
      openWindow,
      permissions,
      say,
      screenContextSummary,
      selectedFile,
      settings.aiEngineMode,
      settings.autonomyMode,
      settings.avatarName,
      settings.privacyShieldEnabled,
      settings.profileType,
      settings.userName,
      showCarChoiceButtons,
    ]
  );

  // Web Speech API Microphone Listening
  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setMood('idle');
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      say(
        'Il riconoscimento vocale automatico non è supportato in questo browser. Puoi scrivere i comandi nella barra qui sotto.'
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'it-IT';
    rec.continuous = settings.continuousVoiceMode;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const idx = event.results.length - 1;
      const transcript = event.results[idx]?.[0]?.transcript || '';
      if (transcript.trim()) {
        handleSendCommand(transcript);
      }
    };
    rec.onerror = () => {
      setIsListening(false);
      setMood('idle');
    };
    rec.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = rec;
    setIsListening(true);
    setMood('listening');
    rec.start();
  };

  // Handle Gemini-powered live app customization
  const handleAiCustomization = async (prompt: string) => {
    const isMinorLockedNow =
      (settings.profileType === 'minor' || adminSecurity.detectedRole === 'minor') &&
      !adminUnlocked;
    const canEditNow =
      adminUnlocked || (!isMinorLockedNow && !adminSecurity.requireAdminForSystemChanges);

    if (!canEditNow) {
      setAdminLockModal({
        open: true,
        actionLabel: 'Modifica di sistema richiesta all’avatar',
      });
      say(
        'Questa è una modifica di sistema: solo l’amministratore principale può cambiare questa impostazione.'
      );
      return;
    }

    setAiCustomizeError('');
    setIsCustomizing(true);
    try {
      const res = await fetch('/api/assistant/customize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: prompt,
          isMinorLocked: isMinorLockedNow,
          currentSettings: {
            theme: settings.theme,
            fontScale: settings.fontScale,
            avatarId: settings.avatarId,
            avatarName: settings.avatarName,
            avatarSize: settings.avatarSize,
            accentColor: settings.accentColor,
            speechRate: settings.speechRate,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiCustomizeError(data.error || 'Impossibile elaborare la modifica richiesta.');
        return;
      }

      const patch: Partial<AppSettings> = {};
      const c = data.changes || {};
      if (c.theme === 'light' || c.theme === 'dark') patch.theme = c.theme;
      if (c.fontScale === 'normal' || c.fontScale === 'large' || c.fontScale === 'xlarge') {
        patch.fontScale = c.fontScale;
      }
      if (
        c.avatarId === 'bunny' ||
        c.avatarId === 'teddy' ||
        c.avatarId === 'robot' ||
        c.avatarId === 'custom'
      ) {
        patch.avatarId = c.avatarId;
      }
      if (
        c.backgroundId === 'beach' ||
        c.backgroundId === 'park' ||
        c.backgroundId === 'livingroom' ||
        c.backgroundId === 'minimal'
      ) {
        patch.backgroundId = c.backgroundId;
      }
      if (typeof c.avatarName === 'string' && c.avatarName.trim()) {
        patch.avatarName = c.avatarName.trim();
      }
      if (c.avatarSize === 'small' || c.avatarSize === 'medium' || c.avatarSize === 'large') {
        patch.avatarSize = c.avatarSize;
      }
      if (
        c.accentColor === 'teal' ||
        c.accentColor === 'indigo' ||
        c.accentColor === 'emerald' ||
        c.accentColor === 'amber'
      ) {
        patch.accentColor = c.accentColor;
      }
      if (typeof c.speechRate === 'number' && c.speechRate >= 0.7 && c.speechRate <= 1.25) {
        patch.speechRate = c.speechRate;
      }

      openConsentDialog(
        'Applicare le modifiche all’app?',
        data.summary || 'Vuoi applicare queste personalizzazioni su tutta l’interfaccia?',
        () => {
          setSettings((prev) => ({ ...prev, ...patch }));
          say('Perfetto! Ho applicato tutte le modifiche che mi hai chiesto.');
        }
      );
    } catch {
      setAiCustomizeError('Errore di rete durante la personalizzazione.');
    } finally {
      setIsCustomizing(false);
    }
  };

  // Family API actions
  const handleRequestRemoteApproval = async (actionLabel: string, details: string) => {
    const res = await fetch('/api/family/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName: settings.userName,
        profileType: settings.profileType,
        actionLabel,
        details,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data.state);
      addLog(`Inviata richiesta al tutore: ${actionLabel}`, 'tutor');
      say('Ho inviato la richiesta al pannello genitore o tutore. Attendi la conferma.');
    }
  };

  const handleResolveRequest = async (id: string, status: 'approved' | 'denied') => {
    const res = await fetch('/api/family/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data.state);
      addLog(
        `Richiesta ${status === 'approved' ? 'autorizzata' : 'negata'} dal tutore.`,
        'tutor'
      );
    }
  };

  const handleToggleLiveHelp = async (active: boolean, note?: string) => {
    const res = await fetch('/api/family/help', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active, note, userName: settings.userName }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data);
      addLog(active ? 'Richiesto aiuto dal vivo al tutore.' : 'Sessione di aiuto terminata.', 'tutor');
      if (active) {
        say('Ho avvisato il tuo tutore. Resta qui, ti guiderà passo dopo passo.');
      }
    }
  };

  const handleSendFamilyMessage = async (sender: 'tutor' | 'user', text: string) => {
    const res = await fetch('/api/family/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender, text }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data.state);
      if (sender === 'tutor') {
        say(`Messaggio dal tutore: ${text}`);
      }
    }
  };

  const handleRegenerateCode = async () => {
    const res = await fetch('/api/family/pairing', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data);
    }
  };

  const handleTriggerSos = async (coordsLabel: string) => {
    const res = await fetch('/api/family/sos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName: settings.userName,
        coordsLabel,
        note: 'Tasto SOS attivato con pressione prolungata.',
      }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data.state);
    }
    addLog(`SOS inviato (${coordsLabel}).`, 'blocked');
    say(
      `Allarme SOS inviato al tuo tutore autorizzato con la posizione ${coordsLabel}. Resta tranquillo, ti stanno contattando.`
    );
  };

  const handleResolveSos = async (id: string) => {
    const res = await fetch('/api/family/sos/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data);
      addLog('Allarme SOS preso in carico dal tutore.', 'tutor');
    }
  };

  const handleSetRemotePointer = async (x: number, y: number, label: string) => {
    const res = await fetch('/api/family/pointer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ x, y, label }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data);
      say(`Il tutore ti indica: ${label}`);
    }
  };

  const handleClearRemotePointer = async () => {
    const res = await fetch('/api/family/pointer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear: true }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data);
    }
  };

  const handleAddDelegate = async (
    name: string,
    relation: string,
    accessLevel: 'completo' | 'solo_aiuto' | 'solo_promemoria',
    expiresLabel: string
  ) => {
    const res = await fetch('/api/family/delegates/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, relation, accessLevel, expiresLabel }),
    });
    if (res.ok) {
      const data = await res.json();
      broadcastFamily(data);
      addLog(`Aggiunto familiare autorizzato: ${name}.`, 'tutor');
    }
  };

  const handleToggleDelegate = (id: string, active: boolean) => {
    const target = (familyState.delegates ?? []).find((d) => d.id === id);
    openConsentDialog(
      `${active ? 'Riattivare' : 'Revocare'} accesso di ${target?.name ?? 'tutore'}?`,
      `Questa modifica cambia immediatamente i permessi di controllo remoto.`,
      async () => {
        const res = await fetch('/api/family/delegates/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, active }),
        });
        if (res.ok) {
          const data = await res.json();
          broadcastFamily(data);
          addLog(
            `Accesso ${active ? 'riattivato' : 'revocato'} per ${target?.name ?? 'tutore'}.`,
            'tutor'
          );
        }
      }
    );
  };

  // Start lesson demo from Learn tab
  const handleStartLessonDemo = (action: LessonItem['demoAction']) => {
    setActiveTab('avatar');
    if (action === 'car_demo') {
      runDownloadAndCarDemo();
    } else if (action === 'mail_demo') {
      setOpenWindow('mail');
      setSelectedFile(null);
      say('Ho aperto la tua Posta. Puoi toccare "Leggi messaggio" per ascoltarlo con calma.');
      setTutorialNote('I messaggi arrivano in caratteri grandi senza pulsanti pericolosi.');
    } else if (action === 'calendar_demo') {
      setOpenWindow('calendar');
      setSelectedFile(null);
      say('Ecco i tuoi prossimi appuntamenti e visite mediche nel Calendario.');
      setTutorialNote('Ogni impegno mostra giorno, orario e promemoria in modo chiaro.');
    } else {
      triggerFinancialBlock(
        'Esempio pratico: se qualcuno chiede all’avatar di pagare o inviare soldi, la richiesta viene fermata subito.'
      );
    }
  };

  const navItems: Array<{ id: NavTab; label: string; icon: ReactNode }> = [
    { id: 'avatar', label: 'Avatar', icon: <UserCircle2 className="h-5 w-5" /> },
    { id: 'permessi', label: 'Permessi', icon: <Shield className="h-5 w-5" /> },
    { id: 'impara', label: 'Impara', icon: <BookOpen className="h-5 w-5" /> },
    { id: 'famiglia', label: 'Famiglia', icon: <Users className="h-5 w-5" /> },
    { id: 'modifiche', label: 'Modifiche', icon: <SlidersHorizontal className="h-5 w-5" /> },
  ];

  const hasScanned = permissions.some((p) => p.scanned);
  const isMinorDetected =
    settings.profileType === 'minor' || adminSecurity.detectedRole === 'minor';
  const isMinorLocked = isMinorDetected && !adminUnlocked;
  const canModifySystem =
    adminUnlocked || (!isMinorDetected && !adminSecurity.requireAdminForSystemChanges);
  const canCreateCreative =
    canModifySystem || adminSecurity.allowMinorCreativeAvatars;

  const requestAdminUnlock = (actionLabel: string) => {
    if (isMinorDetected) {
      setAdminSecurity((prev) => ({
        ...prev,
        minorBlockedAttempts: prev.minorBlockedAttempts + 1,
      }));
      say(
        `Modifica bloccata. Solo l’amministratore principale ${adminSecurity.primaryAdminName} può autorizzare questa operazione.`
      );
      addLog(`Bloccato tentativo su "${actionLabel}" (profilo minorenne).`, 'blocked');
    }
    setAdminLockModal({ open: true, actionLabel });
  };

  const applyAccessibilityPreset = useCallback(
    (preset: AccessibilityProfilePreset) => {
      if (preset === 'standard') {
        setAccessibility({ ...DEFAULT_ACCESSIBILITY, preset: 'standard' });
        say('Profilo accessibilità Standard attivato.');
      } else if (preset === 'motor') {
        setAccessibility({
          ...DEFAULT_ACCESSIBILITY,
          preset: 'motor',
          switchControlEnabled: true,
        });
        say('Profilo Motorio attivo: scansione automatica dei pulsanti pronta.');
      } else if (preset === 'visual') {
        setAccessibility({
          ...DEFAULT_ACCESSIBILITY,
          preset: 'visual',
          highContrast: true,
          magnifierZoom: 1.25,
          contextualDescription: true,
        });
        say('Profilo Visivo attivo: alto contrasto e ingrandimento 125% impostati.');
      } else if (preset === 'hearing') {
        setAccessibility({
          ...DEFAULT_ACCESSIBILITY,
          preset: 'hearing',
          liveCaptions: true,
          soundAlerts: true,
          adaptiveSpeech: true,
        });
        say('Profilo Uditivo attivo: sottotitoli in grande e voce adattiva.');
      } else if (preset === 'cognitive') {
        setAccessibility({
          ...DEFAULT_ACCESSIBILITY,
          preset: 'cognitive',
          zeroDistractionMode: true,
          sensoryCalmMode: true,
          frustrationDetection: true,
        });
        setActiveTab('avatar');
        say('Profilo Cognitivo attivo: modalità Zero Distrazioni e calma sensoriale.');
      }
      addLog(`Profilo accessibilità applicato: ${preset}.`, 'info');
    },
    [addLog, say]
  );

  const handleGestureMacro = useCallback(
    (macro: 'zoom_in' | 'zoom_out' | 'scroll_down' | 'scroll_up' | 'top') => {
      if (macro === 'zoom_in') {
        setAccessibility((prev) => ({
          ...prev,
          magnifierZoom: prev.magnifierZoom === 1 ? 1.25 : 1.5,
        }));
      } else if (macro === 'zoom_out') {
        setAccessibility((prev) => ({
          ...prev,
          magnifierZoom: prev.magnifierZoom === 1.5 ? 1.25 : 1,
        }));
      } else if (macro === 'scroll_down') {
        window.scrollBy({ top: 360, behavior: 'smooth' });
      } else if (macro === 'scroll_up') {
        window.scrollBy({ top: -360, behavior: 'smooth' });
      } else if (macro === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleGlobalPointerDown = () => {
    if (!accessibility.frustrationDetection || accessibility.sensoryCalmMode) return;
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    tapTimestampsRef.current = recent;
    if (recent.length >= 6) {
      tapTimestampsRef.current = [];
      setAccessibility((prev) => ({ ...prev, sensoryCalmMode: true }));
      setMood('idle');
      say(
        'Fai un respiro calmo, sono qui con te. Ho abbassato la luminosità dello schermo. Se vuoi avviso il tutore.',
        'idle'
      );
      addLog('Rilevati tocchi rapidi: attivata Modalità Calma sensoriale.', 'blocked');
    }
  };

  return (
    <div
      onPointerDown={handleGlobalPointerDown}
      className="min-h-screen bg-[#F7F7F5] dark:bg-[#121417] text-[#16181A] dark:text-[#F0F2F4] transition-colors flex flex-col"
    >
      {/* Strict 3-Zone Top Navigation Bar */}
      {!zeroScreenMode && (
        <header className="sticky top-0 z-30 h-16 border-b border-stone-200 dark:border-white/10 bg-[#F7F7F5]/95 dark:bg-[#121417]/95 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('avatar')}
              className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-white whitespace-nowrap shrink-0"
            >
              AmicoVivo
            </button>

            {/* Zone 2: 5 clean single-line text links */}
            <nav
              className="hidden md:flex items-center gap-7 text-sm font-medium"
              aria-label="Navigazione principale"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                    activeTab === item.id
                      ? 'border-accent text-stone-900 dark:text-white font-semibold'
                      : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: 1 Primary action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('avatar');
                  setZeroScreenMode(true);
                }}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-accent px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
              >
                <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Solo Avatar</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Container */}
      <main
        style={
          accessibility.magnifierZoom > 1
            ? ({ zoom: accessibility.magnifierZoom } as CSSProperties)
            : undefined
        }
        className={`flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${
          zeroScreenMode ? 'py-4' : 'py-6 sm:py-8 pb-24 md:pb-10'
        }`}
      >
        {activeTab === 'avatar' && accessibility.zeroDistractionMode && (
          <div className="max-w-2xl mx-auto py-8 space-y-6 text-center">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-white">
              Modalità Zero Distrazioni
            </h1>
            <p className="text-base text-stone-600 dark:text-stone-300">
              {spokenMessage}
            </p>
            <div className="grid grid-cols-1 gap-4">
              <button
                type="button"
                onClick={toggleListening}
                className="min-h-[84px] rounded-3xl bg-accent text-xl font-bold shadow-lg"
              >
                {isListening ? 'Sto ascoltando… Tocca per fermare' : `Parla con ${settings.avatarName}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessibility((prev) => ({ ...prev, zeroDistractionMode: false }));
                  void handleSendCommand('Chiama mia figlia su WhatsApp');
                }}
                className="min-h-[84px] rounded-3xl bg-emerald-700 text-white text-xl font-bold shadow-lg"
              >
                Chiama Elena (Figlia)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessibility((prev) => ({ ...prev, zeroDistractionMode: false }));
                  handleTriggerSos('Richiesta aiuto da modalità Zero Distrazioni');
                }}
                className="min-h-[84px] rounded-3xl bg-red-600 text-white text-xl font-bold shadow-lg"
              >
                Chiedi aiuto subito (SOS)
              </button>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAccessibilityHub(true)}
                className="min-h-[44px] rounded-2xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold"
              >
                Apri Tabella CAA
              </button>
              <button
                type="button"
                onClick={() =>
                  setAccessibility((prev) => ({ ...prev, zeroDistractionMode: false }))
                }
                className="min-h-[44px] rounded-2xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold"
              >
                Torna alla schermata completa
              </button>
            </div>
          </div>
        )}

        {activeTab === 'avatar' && !accessibility.zeroDistractionMode && (
          <div
            className={
              zeroScreenMode
                ? 'w-full'
                : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
            }
          >
            {/* Primary Interactive Avatar Stage */}
            <div className={zeroScreenMode ? 'w-full' : 'lg:col-span-8'}>
              <AvatarStage
                settings={settings}
                mood={mood}
                viseme={viseme}
                isSpeaking={isSpeaking}
                spokenMessage={spokenMessage}
                tutorialNote={tutorialNote}
                financialBlockMessage={financialBlockMessage}
                isListening={isListening}
                isBusy={isBusy}
                voiceMuted={voiceMuted}
                onToggleMute={() => {
                  if (!voiceMuted) {
                    stopSpeaking();
                    setViseme('closed');
                    setIsSpeaking(false);
                  }
                  setVoiceMuted((m) => !m);
                }}
                onToggleListening={toggleListening}
                onSendCommand={handleSendCommand}
                openWindow={openWindow}
                openFolder={openFolder}
                selectedFile={selectedFile}
                pointerTarget={pointerTarget}
                permissions={permissions}
                onCloseWindow={() => {
                  setOpenWindow('none');
                  setSelectedFile(null);
                  setShowCarChoiceButtons(false);
                }}
                onCloseFile={() => setSelectedFile(null)}
                onOpenFolder={(folder) => setOpenFolder(folder)}
                onSelectFile={(file) => {
                  setSelectedFile(file);
                  say(`Ho aperto ${file.name}.`);
                }}
                onReadAloud={(txt) => say(txt)}
                onRequestSettingChange={(label) => {
                  if (!canModifySystem) {
                    requestAdminUnlock(label);
                    return;
                  }
                  openConsentDialog(
                    label,
                    `Vuoi confermare questa modifica nelle impostazioni del telefono?`,
                    () => {
                      if (label.toLowerCase().includes('tema')) {
                        setSettings((prev) => ({
                          ...prev,
                          theme: prev.theme === 'dark' ? 'light' : 'dark',
                        }));
                      } else {
                        setSettings((prev) => ({
                          ...prev,
                          fontScale:
                            prev.fontScale === 'normal'
                              ? 'large'
                              : prev.fontScale === 'large'
                              ? 'xlarge'
                              : 'normal',
                        }));
                      }
                      say('Modifica eseguita con la tua autorizzazione.');
                    }
                  );
                }}
                onTriggerFinancialBlock={triggerFinancialBlock}
                onInspectEmailScam={(text) => {
                  setScamDraftText(text);
                  setCarePanelTab('scam');
                  setCarePanelOpen(true);
                }}
                onUploadCustomPhoto={async (dataUrl) => {
                  const compact = await compressImageDataUrl(dataUrl, 600, 800, 0.82);
                  setSettings((prev) => ({
                    ...prev,
                    avatarId: 'custom',
                    customAvatarDataUrl: compact,
                  }));
                  say('Che bella foto! Ora appaio sul tuo schermo con questa immagine.');
                  addLog('Impostata foto personale come avatar.', 'info');
                }}
                zeroScreenMode={zeroScreenMode}
                onExitZeroScreen={() => setZeroScreenMode(false)}
                onStartFaceVerify={() => setShowBiometricModal(true)}
                onOpenSignLanguage={() => setShowSignLanguage(true)}
                onOpenVoiceCreator={() => {
                  setZeroScreenMode(false);
                  setActiveTab('modifiche');
                }}
                isMinorLocked={isMinorLocked}
                onCycleBackground={() => {
                  const order: AppSettings['backgroundId'][] = [
                    'beach',
                    'park',
                    'livingroom',
                    'minimal',
                  ];
                  const idx = order.indexOf(settings.backgroundId);
                  const next = order[(idx + 1) % order.length];
                  setSettings((prev) => ({ ...prev, backgroundId: next }));
                  const labels: Record<AppSettings['backgroundId'], string> = {
                    beach: 'spiaggia al sole',
                    park: 'parco verde',
                    livingroom: 'salotto di casa',
                    minimal: 'sfondo pulito',
                    custom: 'tua foto',
                  };
                  addLog(`Sfondo cambiato in: ${labels[next]}.`, 'info');
                }}
                onOpenAppWindow={(win) => {
                  setOpenWindow(win);
                  setSelectedFile(null);
                }}
                onCarChoice={handleCarChoice}
                showCarChoiceButtons={showCarChoiceButtons}
                remotePointer={familyState.remotePointer ?? null}
                onTriggerSos={handleTriggerSos}
                aiEngineMode={settings.aiEngineMode}
                lastEngineUsed={lastEngineUsed}
                onCycleAiEngineMode={() => {
                  const order: AiEngineMode[] = ['local', 'hybrid', 'cloud'];
                  const next = order[(order.indexOf(settings.aiEngineMode) + 1) % order.length];
                  setPendingEscalationCommand(null);
                  setSettings((prev) => ({ ...prev, aiEngineMode: next }));
                  const labels: Record<AiEngineMode, string> = {
                    local: 'Modalità solo AI locale sul dispositivo attiva.',
                    hybrid: 'Modalità AI ibrida attiva: locale per i comandi rapidi, esterna quando serve.',
                    cloud: 'Modalità AI esterna attiva per tutte le richieste.',
                  };
                  say(labels[next]);
                  addLog(`Motore AI cambiato: ${labels[next]}`, 'info');
                }}
                pendingEscalationCommand={pendingEscalationCommand}
                onEscalateToExternalAi={() => {
                  if (!pendingEscalationCommand) return;
                  const cmd = pendingEscalationCommand;
                  void handleSendCommand(cmd, { forceExternal: true });
                }}
                onDismissEscalation={() => {
                  setPendingEscalationCommand(null);
                  say('Perfetto, resto in modalità locale sul dispositivo.');
                }}
                onStopAll={() => handleStopAll()}
                isSequenceActive={isSequenceActive}
                onCycleAutonomyMode={() => {
                  const order: AutonomyMode[] = ['guide', 'confirm', 'auto'];
                  const next = order[(order.indexOf(settings.autonomyMode) + 1) % order.length];
                  setSettings((prev) => ({ ...prev, autonomyMode: next }));
                  const msg: Record<AutonomyMode, string> = {
                    guide: 'Modalità Solo guida visiva: cerchio i tasti sullo schermo senza premerli io.',
                    confirm: 'Modalità Conferma attiva: ti chiedo conferma prima di chiamate, invii e modifiche.',
                    auto: 'Modalità Automatica guidata: eseguo i passaggi sicuri lasciando sempre bloccati pagamenti e numeri sconosciuti.',
                  };
                  say(msg[next]);
                  addLog(`Autonomia avatar cambiata: ${next}.`, 'info');
                }}
                onTogglePrivacyShield={() => {
                  setSettings((prev) => {
                    const next = !prev.privacyShieldEnabled;
                    say(
                      next
                        ? 'Scudo Privacy attivato: password, codici OTP e IBAN restano oscurati.'
                        : 'Attenzione: Scudo Privacy disattivato.'
                    );
                    return { ...prev, privacyShieldEnabled: next };
                  });
                }}
                onToggleContinuousVoice={() => {
                  setSettings((prev) => ({
                    ...prev,
                    continuousVoiceMode: !prev.continuousVoiceMode,
                  }));
                }}
                screenContextSummary={screenContextSummary}
                guideAnnotation={guideAnnotation}
                onDismissGuideAnnotation={() => setGuideAnnotation(null)}
                allowedApps={childControls.allowedApps}
                whatsappDraft={whatsappDraft}
                onWhatsappDraftChange={setWhatsappDraft}
                onWhatsappCall={(contactName, isUnknown) => {
                  if (isUnknown) {
                    handleRequestRemoteApproval(
                      `Tentativo chiamata a numero sconosciuto: ${contactName}`,
                      'Richiesta verifica vocale extra o ok del tutore prima di rispondere o chiamare.'
                    );
                  }
                  openConsentDialog(
                    isUnknown
                      ? `Attenzione: chiamare ${contactName}?`
                      : `Chiamare ${contactName} su WhatsApp?`,
                    isUnknown
                      ? 'Questo numero non è tra i contatti autorizzati dal tutore. Confermi solo se sei sicuro?'
                      : 'Vuoi avviare una chiamata vocale sicura con questo contatto autorizzato?',
                    () => {
                      setGuideAnnotation(null);
                      say(`Chiamata WhatsApp avviata verso ${contactName}.`);
                      addLog(`Chiamata WhatsApp a ${contactName}.`, 'consent');
                    }
                  );
                }}
                onWhatsappSend={(recipient, message) => {
                  openConsentDialog(
                    `Inviare messaggio WhatsApp a ${recipient}?`,
                    `Testo pronto: “${message}”. Confermi l’invio?`,
                    () => {
                      setWhatsappDraft('');
                      say(`Messaggio inviato a ${recipient} con la tua conferma.`);
                      addLog(`Messaggio WhatsApp inviato a ${recipient}.`, 'consent');
                    }
                  );
                }}
                youtubeQuery={youtubeQuery}
                onYoutubeQueryChange={setYoutubeQuery}
                activeCartoonId={activeCartoonId}
                onSelectCartoon={(id) => {
                  setActiveCartoonId(id);
                  setGuideAnnotation(null);
                  if (id) say('Buona visione! Per fermare di’ "Ferma tutto".');
                }}
                onOpenAccessibilityHub={() => setShowAccessibilityHub(true)}
              />
            </div>

            {/* Right Interactive Quick Controls Rail */}
            {!zeroScreenMode && (
              <aside className="lg:col-span-4 space-y-5">
                {/* Hold-to-SOS Emergency Protection */}
                <div className="rounded-3xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#1B1E23] p-4 sm:p-5 space-y-3">
                  <SosHoldButton onTriggerSos={handleTriggerSos} />
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCarePanelTab('scam');
                        setCarePanelOpen(true);
                      }}
                      className="min-h-[46px] flex flex-col items-center justify-center rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200/70 dark:hover:bg-white/10 p-2 text-[11px] font-semibold text-stone-800 dark:text-stone-100"
                    >
                      <ShieldAlert className="h-4 w-4 text-amber-700 dark:text-amber-300 mb-0.5" />
                      <span className="truncate">Anti-truffa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCarePanelTab('meds');
                        setCarePanelOpen(true);
                      }}
                      className="min-h-[46px] flex flex-col items-center justify-center rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200/70 dark:hover:bg-white/10 p-2 text-[11px] font-semibold text-stone-800 dark:text-stone-100"
                    >
                      <Pill className="h-4 w-4 text-accent mb-0.5" />
                      <span className="truncate">Farmaci</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCarePanelTab('contacts');
                        setCarePanelOpen(true);
                      }}
                      className="min-h-[46px] flex flex-col items-center justify-center rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200/70 dark:hover:bg-white/10 p-2 text-[11px] font-semibold text-stone-800 dark:text-stone-100"
                    >
                      <Phone className="h-4 w-4 text-emerald-700 dark:text-emerald-300 mb-0.5" />
                      <span className="truncate">Chiama</span>
                    </button>
                  </div>
                </div>
                {/* Onboarding / Owner Check Card */}
                <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 sm:p-6">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-white">
                      Stato proprietario
                    </h2>
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {biometrics.completed ? 'Verificato' : 'Da avviare'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">
                    {settings.userName} ·{' '}
                    {settings.profileType === 'senior'
                      ? 'Anziano con tutore'
                      : settings.profileType === 'minor'
                      ? 'Minorenne con genitore'
                      : 'Gestore autonomo'}
                  </p>
                  <div className="mt-4 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowBiometricModal(true)}
                      className="min-h-[46px] w-full rounded-2xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-4 text-sm font-semibold hover:opacity-90 transition-opacity"
                    >
                      {biometrics.completed
                        ? 'Ripeti verifica iniziale'
                        : 'Avvia riconoscimento iniziale'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('permessi')}
                      className="min-h-[44px] w-full rounded-2xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
                    >
                      Apri scanner permessi
                    </button>
                  </div>
                </div>

                {/* One-tap Interactive Voice Scenarios */}
                <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 sm:p-6">
                  <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-white">
                    Prove rapide da dire o toccare
                  </h2>
                  <div className="mt-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowSignLanguage(true)}
                      className="min-h-[48px] w-full flex items-center justify-between gap-3 rounded-2xl bg-accent px-4 text-left text-sm font-semibold hover:opacity-95 transition-opacity"
                    >
                      <span className="flex items-center gap-2.5">
                        <Hand className="h-4 w-4 shrink-0" />
                        <span>Lettura lingua dei segni (LIS)</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={runDownloadAndCarDemo}
                      className="min-h-[48px] w-full flex items-center justify-between gap-3 rounded-2xl bg-accent-soft px-4 text-left text-sm font-semibold text-stone-900 dark:text-white hover:opacity-90 transition-opacity"
                    >
                      <span className="flex items-center gap-2.5">
                        <Folder className="h-4 w-4 text-accent shrink-0" />
                        <span>Apri Download e scegli foto auto</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendCommand('Chiama mia figlia su WhatsApp')}
                      className="min-h-[44px] w-full rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 text-left text-sm font-medium text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/40 transition-colors"
                    >
                      “Chiama mia figlia su WhatsApp”
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendCommand('Metti i cartoni su YouTube')}
                      className="min-h-[44px] w-full rounded-2xl border border-stone-200 dark:border-white/10 px-4 text-left text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors"
                    >
                      “Metti i cartoni su YouTube”
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendCommand('Mostra Scudo Privacy password')}
                      className="min-h-[44px] w-full rounded-2xl border border-stone-200 dark:border-white/10 px-4 text-left text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors"
                    >
                      Test Scudo Privacy (oscura password)
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendCommand('Apri la posta')}
                      className="min-h-[44px] w-full rounded-2xl border border-stone-200 dark:border-white/10 px-4 text-left text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors"
                    >
                      “Apri la posta”
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendCommand('Chiudi tutto')}
                      className="min-h-[44px] w-full rounded-2xl border border-stone-200 dark:border-white/10 px-4 text-left text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors"
                    >
                      “Chiudi tutto” (torna all’avatar)
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleSendCommand('Fai un bonifico per pagare la bolletta')
                      }
                      className="min-h-[44px] w-full rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 px-4 text-left text-sm font-medium text-red-800 dark:text-red-300 hover:bg-red-100/60 dark:hover:bg-red-950/40 transition-colors"
                    >
                      Test blocco: “Paga la bolletta”
                    </button>
                  </div>
                </div>

                {/* Recent Activity Log */}
                <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 sm:p-6">
                  <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-white">
                    Cronologia azioni
                  </h2>
                  <ul className="mt-3 divide-y divide-stone-200/80 dark:divide-white/10 text-xs sm:text-sm">
                    {activityLog.slice(0, 5).map((entry) => (
                      <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                        <span className="font-mono text-xs text-stone-500 dark:text-stone-400 mr-2 tabular-nums">
                          {entry.time}
                        </span>
                        <span className="text-stone-700 dark:text-stone-200">
                          {entry.message}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            )}
          </div>
        )}

        {activeTab === 'permessi' && (
          <PermissionsScannerView
            avatarName={settings.avatarName}
            permissions={permissions}
            hasScanned={hasScanned}
            canModifySystem={canModifySystem}
            isMinorLocked={isMinorLocked}
            primaryAdminName={adminSecurity.primaryAdminName}
            onRequestAdminUnlock={requestAdminUnlock}
            onRunScanComplete={() => {
              setPermissions((prev) => prev.map((p) => ({ ...p, scanned: true })));
              say('Scansione completata. Ora puoi scegliere uno a uno quali permessi concedermi.');
              addLog('Completato scanner dei permessi del telefono.', 'info');
            }}
            onDeclineScan={() => {
              setActiveTab('avatar');
              say('Nessun problema, non ho eseguito alcuno scanner. Decidi sempre tu.');
              addLog('Scanner del telefono rifiutato dal proprietario.', 'info');
            }}
            onTogglePermission={(id, nextAllowed) => {
              const target = permissions.find((p) => p.id === id);
              if (!target) return;
              if (!canModifySystem) {
                requestAdminUnlock(`Cambiare permesso "${target.label}"`);
                return;
              }
              openConsentDialog(
                `${nextAllowed ? 'Concedere' : 'Negare'} permesso ${target.label}?`,
                `Stai cambiando l’autorizzazione dell’avatar per la sezione "${target.label}".`,
                () => {
                  setPermissions((prev) =>
                    prev.map((p) => (p.id === id ? { ...p, allowed: nextAllowed } : p))
                  );
                }
              );
            }}
          />
        )}

        {activeTab === 'impara' && (
          <LearnView
            avatarName={settings.avatarName}
            onStartDemo={handleStartLessonDemo}
            onReadSteps={(lesson) =>
              say(`${lesson.title}. ${lesson.description} ${lesson.steps.join(' ')}`)
            }
          />
        )}

        {activeTab === 'famiglia' && (
          <FamilyTutorView
            familyState={familyState}
            userName={settings.userName}
            profileType={settings.profileType}
            avatarName={settings.avatarName}
            childControls={childControls}
            canModifySystem={canModifySystem}
            isMinorLocked={isMinorLocked}
            primaryAdminName={adminSecurity.primaryAdminName}
            onRequestAdminUnlock={requestAdminUnlock}
            onUpdateChildControls={(patch) => {
              if (!canModifySystem) {
                requestAdminUnlock('Modificare orari o regole bambini');
                return;
              }
              setChildControls((prev) => ({ ...prev, ...patch }));
              addLog('Aggiornate regole orarie o filtro bambini.', 'info');
            }}
            onChangeProfileType={(t: ProfileType) => {
              if (!canModifySystem) {
                requestAdminUnlock('Cambiare tipologia profilo');
                return;
              }
              setSettings((prev) => ({ ...prev, profileType: t }));
              setAdminSecurity((prev) => ({
                ...prev,
                detectedRole: t === 'minor' ? 'minor' : t === 'adult' ? 'admin' : 'adult',
              }));
              addLog(`Profilo cambiato in: ${t}`, 'info');
            }}
            onRequestRemoteApproval={handleRequestRemoteApproval}
            onResolveRequest={(id, status) => {
              if (!canModifySystem) {
                requestAdminUnlock('Approvare o negare richieste del tutore');
                return;
              }
              handleResolveRequest(id, status);
            }}
            onResolveSos={handleResolveSos}
            onToggleLiveHelp={handleToggleLiveHelp}
            onSendMessage={handleSendFamilyMessage}
            onRegenerateCode={() => {
              if (!canModifySystem) {
                requestAdminUnlock('Rigenerare il codice di abbinamento');
                return;
              }
              handleRegenerateCode();
            }}
            onSpeakMessage={(text) => say(text)}
            onSetRemotePointer={handleSetRemotePointer}
            onClearRemotePointer={handleClearRemotePointer}
            onAddDelegate={(name, relation, accessLevel, expiresLabel) => {
              if (!canModifySystem) {
                requestAdminUnlock('Aggiungere un familiare autorizzato');
                return;
              }
              handleAddDelegate(name, relation, accessLevel, expiresLabel);
            }}
            onToggleDelegate={(id, active) => {
              if (!canModifySystem) {
                requestAdminUnlock('Revocare o riattivare un tutore');
                return;
              }
              handleToggleDelegate(id, active);
            }}
            autonomyMode={settings.autonomyMode}
            onChangeAutonomyMode={(mode) => {
              if (!canModifySystem) {
                requestAdminUnlock('Cambiare modalità autonomia avatar');
                return;
              }
              setSettings((prev) => ({ ...prev, autonomyMode: mode }));
              addLog(`Autonomia predefinita impostata dal tutore: ${mode}.`, 'info');
            }}
            privacyShieldEnabled={settings.privacyShieldEnabled}
            onTogglePrivacyShield={() => {
              if (!canModifySystem) {
                requestAdminUnlock('Modificare Scudo Privacy schermo');
                return;
              }
              setSettings((prev) => ({
                ...prev,
                privacyShieldEnabled: !prev.privacyShieldEnabled,
              }));
            }}
            accessibilityPreset={accessibility.preset}
            onApplyAccessibilityPreset={(preset) => {
              if (!canModifySystem) {
                requestAdminUnlock('Cambiare profilo di accessibilità');
                return;
              }
              applyAccessibilityPreset(preset);
            }}
            screenContextSummary={screenContextSummary}
            onSendRemoteAvatarCommand={(cmd) => {
              setActiveTab('avatar');
              if (cmd === '__READ_SCREEN__') {
                say(screenContextSummary);
              } else {
                void handleSendCommand(cmd);
              }
            }}
          />
        )}

        {activeTab === 'modifiche' && (
          <CustomizeView
            settings={settings}
            italianVoices={italianVoices}
            isProcessingAi={isCustomizing}
            aiError={aiCustomizeError}
            canModifySystem={canModifySystem}
            canCreateCreative={canCreateCreative}
            isMinorLocked={isMinorLocked}
            primaryAdminName={adminSecurity.primaryAdminName}
            adminUnlocked={adminUnlocked}
            savedAssets={generatedAssets}
            onSaveAsset={(asset) => setGeneratedAssets((prev) => [asset, ...prev].slice(0, 8))}
            onDeleteAsset={(id) =>
              setGeneratedAssets((prev) => prev.filter((a) => a.id !== id))
            }
            onApplyAsset={(asset) => {
              openConsentDialog(
                `Usare questo nuovo ${asset.kind === 'avatar' ? 'avatar' : 'sfondo'}?`,
                `Stai applicando la tua creazione vocale "${asset.prompt}".`,
                () => {
                  if (asset.kind === 'avatar') {
                    setSettings((prev) => ({
                      ...prev,
                      avatarId: 'custom',
                      customAvatarDataUrl: asset.dataUrl,
                    }));
                    addLog(`Applicato nuovo avatar creato a voce: ${asset.label}.`, 'consent');
                  } else {
                    setSettings((prev) => ({
                      ...prev,
                      backgroundId: 'custom',
                      customBackgroundDataUrl: asset.dataUrl,
                    }));
                    addLog(`Applicato nuovo sfondo creato a voce: ${asset.label}.`, 'consent');
                  }
                  setActiveTab('avatar');
                  say(
                    asset.kind === 'avatar'
                      ? 'Fantastico! Ora sono il tuo nuovo avatar personalizzato!'
                      : 'Che bello! Ho messo il tuo nuovo sfondo dietro di me.'
                  );
                }
              );
            }}
            onSpeakText={(txt) => say(txt)}
            onRequestAdminUnlock={requestAdminUnlock}
            onLockAdminNow={() => {
              setAdminUnlocked(false);
              say('Modalità amministratore bloccata. Il sistema è di nuovo protetto.');
              addLog('Sessione amministratore ribloccata.', 'info');
            }}
            onUpdateDirect={(partial, consentLabel) => {
              const touchesSystem =
                'theme' in partial ||
                'fontScale' in partial ||
                'speechRate' in partial ||
                'voiceURI' in partial ||
                'accentColor' in partial ||
                'simplifiedMode' in partial ||
                'avatarName' in partial ||
                'aiEngineMode' in partial;
              if (touchesSystem && !canModifySystem) {
                requestAdminUnlock('Modificare impostazioni di sistema o aspetto');
                return;
              }
              if (consentLabel) {
                openConsentDialog(
                  consentLabel,
                  'Vuoi confermare questa modifica personale?',
                  () => setSettings((prev) => ({ ...prev, ...partial }))
                );
              } else {
                setSettings((prev) => ({ ...prev, ...partial }));
              }
            }}
            onUploadCustomPhoto={async (dataUrl) => {
              const compact = await compressImageDataUrl(dataUrl, 600, 800, 0.82);
              openConsentDialog(
                'Impostare la tua foto come avatar?',
                'L’immagine verrà mostrata al posto dell’avatar attuale.',
                () => {
                  setSettings((prev) => ({
                    ...prev,
                    avatarId: 'custom',
                    customAvatarDataUrl: compact,
                  }));
                  say('Ho aggiornato l’avatar con la tua foto personale.');
                }
              );
            }}
            onUploadCustomBackground={async (dataUrl) => {
              const compact = await compressImageDataUrl(dataUrl, 960, 540, 0.82);
              setSettings((prev) => ({
                ...prev,
                backgroundId: 'custom',
                customBackgroundDataUrl: compact,
              }));
              say('Ho cambiato lo sfondo con la tua foto personale.');
              addLog('Impostata foto personale come sfondo.', 'info');
            }}
            onSubmitAiModification={handleAiCustomization}
            onPreviewVoice={() =>
              say(
                `Ciao, sono ${settings.avatarName}. Questa è la velocità di lettura attuale della mia voce.`
              )
            }
          />
        )}
      </main>

      {!zeroScreenMode && !accessibility.zeroDistractionMode && (
        <footer className="pb-20 md:pb-6 pt-2 px-4 text-center text-xs text-stone-500 dark:text-stone-400">
          AmicoVivo · Ideato da <span className="font-semibold text-stone-700 dark:text-stone-200">Giunta Francesco Santo</span> · Progetto gratuito di accessibilità e aiuto digitale
        </footer>
      )}

      {/* Compact Mobile Bottom Tab Bar (under 15% sticky height cap) */}
      {!zeroScreenMode && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#171A1F]/95 backdrop-blur-md grid grid-cols-5 items-center"
          aria-label="Navigazione mobile"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors ${
                activeTab === item.id
                  ? 'text-accent font-semibold'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              {item.icon}
              <span className="mt-0.5 truncate">{item.label}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Biometric Owner Onboarding & Primary Admin Setup Modal */}
      <BiometricSetupModal
        open={showBiometricModal}
        initialName={settings.userName}
        initialProfile={settings.profileType}
        initialAiEngineMode={settings.aiEngineMode}
        biometrics={biometrics}
        adminSecurity={adminSecurity}
        onClose={() => setShowBiometricModal(false)}
        onComplete={({
          userName,
          profileType,
          aiEngineMode,
          biometrics: nextBio,
          primaryAdminName,
          adminPin,
          detectedRole,
          requireAdminForSystemChanges,
          allowMinorCreativeAvatars,
        }) => {
          setSettings((prev) => ({ ...prev, userName, profileType, aiEngineMode }));
          setBiometrics(nextBio);
          setAdminSecurity((prev) => ({
            ...prev,
            primaryAdminName,
            adminPin,
            detectedRole,
            requireAdminForSystemChanges,
            allowMinorCreativeAvatars,
            setupAt: nowTime(),
          }));
          setAdminUnlocked(detectedRole === 'admin' && profileType === 'adult');
          setShowBiometricModal(false);
          addLog(
            `Proprietario verificato: ${userName}. Amministratore principale: ${primaryAdminName}.`,
            'consent'
          );
          if (profileType === 'minor' || detectedRole === 'minor') {
            setActiveTab('avatar');
            say(
              `Ciao ${userName}! Profilo minorenne riconosciuto. Le modifiche di sistema restano bloccate e protette da ${primaryAdminName}.`
            );
          } else {
            // Immediately ask explicit Yes/No for phone scanner as requested
            setActiveTab('permessi');
            say(
              `Benvenuto ${userName}! Riconoscimento completato. Ora dimmi: mi autorizzi a fare uno scanner del telefono per farti scegliere i permessi uno a uno?`
            );
          }
        }}
      />

      {/* Primary Administrator PIN Unlock Modal */}
      <AdminLockModal
        open={adminLockModal.open}
        actionLabel={adminLockModal.actionLabel}
        primaryAdminName={adminSecurity.primaryAdminName}
        expectedPin={adminSecurity.adminPin}
        isMinorDetected={isMinorDetected}
        onClose={() => setAdminLockModal({ open: false, actionLabel: '' })}
        onUnlocked={() => {
          setAdminUnlocked(true);
          setAdminLockModal({ open: false, actionLabel: '' });
          say(`Sblocco amministratore confermato per ${adminSecurity.primaryAdminName}.`);
          addLog('Modifiche di sistema sbloccate con PIN amministratore.', 'consent');
        }}
        onRequestParentApproval={(actionLabel) => {
          handleRequestRemoteApproval(
            `Richiesta modifica di sistema: ${actionLabel}`,
            `Richiesta inviata da ${settings.userName} (blocco amministratore attivo).`
          );
          setActiveTab('famiglia');
        }}
      />

      {/* Explicit 3-Button Consent Overlay (Procedo / Torna indietro / Annulla) */}
      <ConsentOverlay
        consent={consent}
        onProceed={() => consent?.onProceed()}
        onGoBack={() => consent?.onGoBack?.()}
        onCancel={() => consent?.onCancel?.()}
      />

      {/* Sign Language (LIS) Front & Rear Camera Reader */}
      <SignLanguagePanel
        open={showSignLanguage}
        avatarName={settings.avatarName}
        onClose={() => setShowSignLanguage(false)}
        onSpeakText={(text) => say(text)}
        onSendAsCommand={(text) => handleSendCommand(text)}
        onLogEntry={(msg) => addLog(msg, 'lesson')}
      />

      {/* Elderly Care Panel: Anti-scam shield, Medications, Quick Photo Calls, Anti-mistake locks */}
      <ElderlyCarePanel
        open={carePanelOpen}
        initialTab={carePanelTab}
        initialScamText={scamDraftText}
        avatarName={settings.avatarName}
        medications={medications}
        contacts={contacts}
        antiMistake={antiMistake}
        canModifySystem={canModifySystem}
        onRequestAdminUnlock={requestAdminUnlock}
        onClose={() => setCarePanelOpen(false)}
        onSpeakText={(text) => say(text)}
        onAlertTutor={(label, details) => {
          handleRequestRemoteApproval(label, details);
          setCarePanelOpen(false);
          setActiveTab('famiglia');
        }}
        onToggleMedicationTaken={(id) => {
          setMedications((prev) =>
            prev.map((m) => (m.id === id ? { ...m, takenToday: !m.takenToday } : m))
          );
        }}
        onAddMedication={(med) => {
          setMedications((prev) => [
            ...prev,
            { ...med, id: `med-${Date.now()}`, takenToday: false, enabled: true },
          ]);
          addLog(`Aggiunto promemoria farmaco: ${med.name}.`, 'info');
        }}
        onDeleteMedication={(id) => {
          setMedications((prev) => prev.filter((m) => m.id !== id));
        }}
        onSimulateMedicationAlarm={(med) => {
          setCarePanelOpen(false);
          setActiveMedAlarm(med);
          say(
            `Promemoria delle ${med.time}: è il momento di prendere ${med.name}, ${med.dosage}. Premi "Ho preso" per confermare.`
          );
        }}
        onCallContact={(contact) => {
          openConsentDialog(
            `Chiamare ${contact.name}?`,
            `Vuoi avviare una chiamata guidata verso ${contact.name} (${contact.phone})?`,
            () => {
              say(`Sto avviando la chiamata verso ${contact.name}.`);
              addLog(`Chiamata avviata a ${contact.name}.`, 'info');
            }
          );
        }}
        onAddContact={(name, role, phone) => {
          const palette = ['bg-teal-700', 'bg-indigo-700', 'bg-emerald-700', 'bg-amber-700'];
          setContacts((prev) => [
            ...prev,
            {
              id: `ct-${Date.now()}`,
              name,
              role,
              phone,
              color: palette[prev.length % palette.length],
            },
          ]);
          addLog(`Salvato contatto rapido: ${name}.`, 'info');
        }}
        onDeleteContact={(id) => {
          setContacts((prev) => prev.filter((c) => c.id !== id));
        }}
        onToggleAntiMistake={(key, nextVal) => {
          if (!nextVal) {
            openConsentDialog(
              'Disattivare questa protezione?',
              'Disattivando questo blocco potrebbero verificarsi tocchi accidentali.',
              () => {
                setAntiMistake((prev) => ({ ...prev, [key]: false }));
              }
            );
          } else {
            setAntiMistake((prev) => ({ ...prev, [key]: true }));
          }
        }}
      />

      {/* Spoken Medication Alarm Confirmation Overlay */}
      {activeMedAlarm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 sm:p-7 shadow-2xl text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Pill className="h-7 w-7" />
            </div>
            <p className="mt-3 font-mono text-lg font-bold text-accent tabular-nums">
              Ore {activeMedAlarm.time}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900 dark:text-white">
              {activeMedAlarm.name}
            </h2>
            <p className="mt-1.5 text-base text-stone-600 dark:text-stone-300">
              {activeMedAlarm.dosage} · {activeMedAlarm.note}
            </p>
            <div className="mt-6 grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMedications((prev) =>
                    prev.map((m) =>
                      m.id === activeMedAlarm.id ? { ...m, takenToday: true } : m
                    )
                  );
                  addLog(`Confermato farmaco preso: ${activeMedAlarm.name}.`, 'consent');
                  setActiveMedAlarm(null);
                  say('Ottimo! Ho segnato che hai preso la medicina.');
                }}
                className="min-h-[50px] rounded-2xl bg-accent text-base font-semibold"
              >
                Ho preso la medicina
              </button>
              <button
                type="button"
                onClick={() => {
                  addLog(`Rimandato farmaco di 10 min: ${activeMedAlarm.name}.`, 'info');
                  setActiveMedAlarm(null);
                  say('Va bene, te lo ricordo di nuovo tra 10 minuti.');
                }}
                className="min-h-[48px] rounded-2xl border border-stone-300 dark:border-white/20 text-base font-medium text-stone-800 dark:text-stone-100"
              >
                Rimanda 10 minuti
              </button>
              <button
                type="button"
                onClick={() => {
                  handleRequestRemoteApproval(
                    `Promemoria farmaco non confermato: ${activeMedAlarm.name}`,
                    `L'utente ha chiesto aiuto al tutore alle ore ${nowTime()}.`
                  );
                  setActiveMedAlarm(null);
                }}
                className="min-h-[46px] rounded-2xl text-sm font-semibold text-amber-800 dark:text-amber-300"
              >
                Avvisa il tutore per aiuto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modular Accessibility Hub (Motor / Visual / Hearing & Speech / Cognitive & CAA) */}
      <AccessibilityHubModal
        open={showAccessibilityHub}
        accessibility={accessibility}
        screenContextSummary={screenContextSummary}
        onClose={() => setShowAccessibilityHub(false)}
        onUpdate={(patch) => setAccessibility((prev) => ({ ...prev, ...patch }))}
        onApplyPreset={applyAccessibilityPreset}
        onSpeakText={(txt) => say(txt)}
        onRunCommand={(cmd) => {
          setActiveTab('avatar');
          void handleSendCommand(cmd);
        }}
        onTriggerMacro={handleGestureMacro}
        onTriggerSoundAlert={(label) => {
          setSoundAlertLabel(label);
          addLog(`Avviso sonoro ambientale: ${label}.`, 'info');
        }}
      />

      {/* Global Assistive Overlays: Switch Control, Head Tracking, Sound Alerts, Live Subtitles */}
      <AssistiveOverlays
        switchControlEnabled={accessibility.switchControlEnabled}
        switchScanIntervalMs={accessibility.switchScanIntervalMs}
        headTrackingEnabled={accessibility.headTrackingEnabled}
        liveCaptions={accessibility.liveCaptions}
        captionText={spokenMessage}
        soundAlertLabel={soundAlertLabel}
        onDismissSoundAlert={() => setSoundAlertLabel(null)}
        onDisableSwitchControl={() =>
          setAccessibility((prev) => ({ ...prev, switchControlEnabled: false }))
        }
        onDisableHeadTracking={() =>
          setAccessibility((prev) => ({ ...prev, headTrackingEnabled: false }))
        }
      />
    </div>
  );
}
