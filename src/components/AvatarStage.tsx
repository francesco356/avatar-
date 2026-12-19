import React, { useRef, useState } from 'react';
import {
  Accessibility,
  Camera,
  Cloud,
  Cpu,
  Crosshair,
  Eye,
  Hand,
  Image as ImageIcon,
  Lock,
  Mic,
  MicOff,
  Minimize2,
  MousePointerClick,
  OctagonX,
  Send,
  ShieldBan,
  ShieldCheck,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  AiEngineMode,
  AiEngineUsed,
  AppSettings,
  AppWindow,
  AutonomyMode,
  AvatarMood,
  ChildControlSettings,
  FileFolder,
  GuideAnnotation,
  PermissionItem,
  RemotePointer,
  SampleFile,
} from '../types';
import { AVATAR_CATALOG, BACKGROUND_CATALOG } from '../data/catalog';
import { SimulatedPhoneApps } from './SimulatedPhoneApps';
import { AnimatedBunny } from './AnimatedBunny';
import { MouthViseme } from '../utils/speech';
import { SosHoldButton } from './SosHoldButton';

interface AvatarStageProps {
  settings: AppSettings;
  mood: AvatarMood;
  viseme: MouthViseme;
  isSpeaking: boolean;
  spokenMessage: string;
  tutorialNote: string;
  financialBlockMessage: string;
  isListening: boolean;
  isBusy: boolean;
  voiceMuted: boolean;
  onToggleMute: () => void;
  onToggleListening: () => void;
  onSendCommand: (text: string) => void;
  openWindow: AppWindow;
  openFolder: FileFolder;
  selectedFile: SampleFile | null;
  pointerTarget: { x: number; y: number; label: string } | null;
  permissions: PermissionItem[];
  onCloseWindow: () => void;
  onCloseFile: () => void;
  onOpenFolder: (folder: FileFolder) => void;
  onSelectFile: (file: SampleFile) => void;
  onReadAloud: (text: string) => void;
  onRequestSettingChange: (label: string, apply: () => void) => void;
  onTriggerFinancialBlock: (reason: string) => void;
  onInspectEmailScam: (text: string) => void;
  onUploadCustomPhoto: (dataUrl: string) => void;
  zeroScreenMode: boolean;
  onExitZeroScreen: () => void;
  onStartFaceVerify: () => void;
  onOpenSignLanguage: () => void;
  onOpenVoiceCreator: () => void;
  isMinorLocked: boolean;
  onCycleBackground: () => void;
  onOpenAppWindow: (win: AppWindow) => void;
  onCarChoice: (carId: 'bmw' | 'mercedes') => void;
  showCarChoiceButtons: boolean;
  remotePointer: RemotePointer | null;
  onTriggerSos: (coordsLabel: string) => void;
  aiEngineMode: AiEngineMode;
  lastEngineUsed: AiEngineUsed;
  onCycleAiEngineMode: () => void;
  pendingEscalationCommand: string | null;
  onEscalateToExternalAi: () => void;
  onDismissEscalation: () => void;
  onStopAll: () => void;
  isSequenceActive: boolean;
  onCycleAutonomyMode: () => void;
  onTogglePrivacyShield: () => void;
  onToggleContinuousVoice: () => void;
  screenContextSummary: string;
  guideAnnotation: GuideAnnotation | null;
  onDismissGuideAnnotation: () => void;
  allowedApps: ChildControlSettings['allowedApps'];
  whatsappDraft: string;
  onWhatsappDraftChange: (text: string) => void;
  onWhatsappCall: (contactName: string, isUnknown: boolean) => void;
  onWhatsappSend: (recipient: string, text: string) => void;
  youtubeQuery: string;
  onYoutubeQueryChange: (q: string) => void;
  activeCartoonId: string | null;
  onSelectCartoon: (id: string | null) => void;
  onOpenAccessibilityHub: () => void;
}

export function AvatarStage({
  settings,
  mood,
  viseme,
  isSpeaking,
  spokenMessage,
  tutorialNote,
  financialBlockMessage,
  isListening,
  isBusy,
  voiceMuted,
  onToggleMute,
  onToggleListening,
  onSendCommand,
  openWindow,
  openFolder,
  selectedFile,
  pointerTarget,
  permissions,
  onCloseWindow,
  onCloseFile,
  onOpenFolder,
  onSelectFile,
  onReadAloud,
  onRequestSettingChange,
  onTriggerFinancialBlock,
  onInspectEmailScam,
  onUploadCustomPhoto,
  zeroScreenMode,
  onExitZeroScreen,
  onStartFaceVerify,
  onOpenSignLanguage,
  onOpenVoiceCreator,
  isMinorLocked,
  onCycleBackground,
  onOpenAppWindow,
  onCarChoice,
  showCarChoiceButtons,
  remotePointer,
  onTriggerSos,
  aiEngineMode,
  lastEngineUsed,
  onCycleAiEngineMode,
  pendingEscalationCommand,
  onEscalateToExternalAi,
  onDismissEscalation,
  onStopAll,
  isSequenceActive,
  onCycleAutonomyMode,
  onTogglePrivacyShield,
  onToggleContinuousVoice,
  screenContextSummary,
  guideAnnotation,
  onDismissGuideAnnotation,
  allowedApps,
  whatsappDraft,
  onWhatsappDraftChange,
  onWhatsappCall,
  onWhatsappSend,
  youtubeQuery,
  onYoutubeQueryChange,
  activeCartoonId,
  onSelectCartoon,
  onOpenAccessibilityHub,
}: AvatarStageProps) {
  const [commandText, setCommandText] = useState('');
  const [avatarImgError, setAvatarImgError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const catalogItem =
    AVATAR_CATALOG.find((a) => a.id === settings.avatarId) || AVATAR_CATALOG[0];

  const activeBgItem = BACKGROUND_CATALOG.find((b) => b.id === settings.backgroundId);
  const activeBgUrl =
    settings.backgroundId === 'custom' && settings.customBackgroundDataUrl
      ? settings.customBackgroundDataUrl
      : activeBgItem?.imageUrl ?? null;
  const hasScenicBg = Boolean(activeBgUrl);

  const activeAvatarSrc =
    settings.avatarId === 'custom' && settings.customAvatarDataUrl
      ? settings.customAvatarDataUrl
      : catalogItem.imageUrl;

  const sizeClass =
    settings.avatarSize === 'large'
      ? 'h-[360px] sm:h-[440px]'
      : settings.avatarSize === 'small'
      ? 'h-[240px] sm:h-[280px]'
      : 'h-[300px] sm:h-[370px]';

  const motionClass =
    mood === 'walking'
      ? 'avatar-walking'
      : mood === 'speaking' || mood === 'pointing'
      ? 'avatar-waving'
      : 'avatar-idle';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = commandText.trim();
    if (!cleaned || isBusy) return;
    onSendCommand(cleaned);
    setCommandText('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarImgError(false);
        onUploadCustomPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border border-stone-200 dark:border-white/10 bg-[#F7F7F5] dark:bg-[#171A1F] transition-colors ${
        zeroScreenMode ? 'min-h-[84vh]' : 'min-h-[590px] sm:min-h-[650px]'
      }`}
    >
      {/* Full-bleed customizable cinematic backdrop */}
      {hasScenicBg && activeBgUrl && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src={activeBgUrl}
            alt={`Sfondo ${activeBgItem?.label ?? 'personalizzato'}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          {/* Subtle natural atmospheric scrim keeping character vivid & text crisp */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/25" />
        </div>
      )}

      {/* Top quiet stage bar */}
      <div
        className={`relative z-10 flex items-center justify-between gap-4 px-5 pt-3.5 pb-2.5 border-b transition-colors ${
          hasScenicBg
            ? 'border-white/25 bg-white/85 dark:bg-[#171A1F]/80 backdrop-blur-md'
            : 'border-stone-200/70 dark:border-white/10'
        }`}
      >
        <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300 min-w-0">
          <span className="font-display font-semibold text-stone-900 dark:text-white whitespace-nowrap">
            {settings.avatarName}
          </span>
          <span aria-hidden="true" className="text-stone-400">·</span>
          <span className="truncate">
            {isListening
              ? 'In ascolto continuo…'
              : isSequenceActive
              ? 'Sto agendo sullo schermo…'
              : isBusy
              ? 'Sto pensando…'
              : isSpeaking
              ? 'Ti sto spiegando…'
              : openWindow === 'none'
              ? 'Pronto a guidarti'
              : 'Finestra aperta sullo schermo'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
          <button
            type="button"
            onClick={onStopAll}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
              isListening || isSpeaking || isBusy || isSequenceActive
                ? 'bg-red-600 text-white shadow-md hover:bg-red-700'
                : 'border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 hover:bg-red-100'
            }`}
            title='Ferma subito ogni azione, voce o comando ("Ferma tutto")'
          >
            <OctagonX className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ferma tutto</span>
          </button>

          <button
            type="button"
            onClick={onCycleAutonomyMode}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-white/15 bg-stone-100 dark:bg-white/10 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-stone-800 dark:text-stone-100 transition-colors whitespace-nowrap"
            title="Cambia autonomia: Solo guida visiva / Conferma e agisci / Automatica guidata"
          >
            <MousePointerClick className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
            <span>
              {
                (
                  {
                    guide: 'Guida visiva',
                    confirm: 'Conferma',
                    auto: 'Automatica',
                  } as Record<AutonomyMode, string>
                )[settings.autonomyMode]
              }
            </span>
          </button>

          <button
            type="button"
            onClick={onTogglePrivacyShield}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              settings.privacyShieldEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800'
            }`}
            title="Oscura automaticamente password, OTP e IBAN durante la lettura schermo"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">
              {settings.privacyShieldEnabled ? 'Privacy OK' : 'Privacy OFF'}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenAccessibilityHub}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
            title="Apri Ausili e Accessibilità (Motoria, Visiva, Udito, CAA)"
          >
            <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Accessibilità</span>
          </button>

          <button
            type="button"
            onClick={onCycleAiEngineMode}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              aiEngineMode === 'local'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : aiEngineMode === 'cloud'
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800'
                : 'bg-stone-100 dark:bg-white/10 text-stone-800 dark:text-stone-100 border border-stone-200 dark:border-white/15'
            }`}
            title="Cambia motore AI: Locale (sul telefono) / Ibrida / Esterna (Cloud)"
          >
            {aiEngineMode === 'cloud' ? (
              <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {aiEngineMode === 'local'
                ? 'AI Locale'
                : aiEngineMode === 'cloud'
                ? 'AI Esterna'
                : 'AI Ibrida'}
            </span>
          </button>

          <button
            type="button"
            onClick={onCycleBackground}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            title="Cambia sfondo (Spiaggia, Parco, Salotto, Pulito)"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">
              {settings.backgroundId === 'custom'
                ? 'Sfondo foto'
                : activeBgItem?.label.split(' ')[0] ?? 'Sfondo'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenVoiceCreator}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            title="Crea nuovo avatar o sfondo con la voce"
          >
            <Wand2 className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="hidden lg:inline">Crea con voce</span>
          </button>

          <button
            type="button"
            onClick={onOpenSignLanguage}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-semibold text-stone-900 dark:text-white hover:opacity-90 transition-opacity whitespace-nowrap"
            title="Apri lettura lingua dei segni (LIS)"
          >
            <Hand className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="hidden sm:inline">Lingua segni</span>
          </button>

          {isMinorLocked && (
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap"
              title="Modifiche di sistema bloccate per profilo minorenne"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Protetto</span>
            </span>
          )}

          <button
            type="button"
            onClick={onStartFaceVerify}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            title="Apri verifica telecamera e impronta"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Riconoscimento</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            title="Usa una tua foto come avatar"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Foto personale</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
            aria-label="Carica foto personale per avatar"
          />

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors"
            aria-label={voiceMuted ? 'Attiva voce' : 'Silenzia voce'}
            title={voiceMuted ? 'Attiva voce' : 'Silenzia voce'}
          >
            {voiceMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {zeroScreenMode && (
            <>
              <SosHoldButton compact onTriggerSos={onTriggerSos} />
              <button
                type="button"
                onClick={onExitZeroScreen}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
              >
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>Esci</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Screen Reading & Privacy status ribbon */}
      {settings.screenReadingEnabled && (
        <div
          className={`relative z-10 flex items-center justify-between gap-3 px-5 py-2 text-xs border-b ${
            openWindow === 'vault' && settings.privacyShieldEnabled
              ? 'bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 border-emerald-200 dark:border-emerald-900/60'
              : 'bg-white/75 dark:bg-[#171A1F]/70 text-stone-700 dark:text-stone-200 border-stone-200/70 dark:border-white/10'
          } backdrop-blur-sm`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">{screenContextSummary}</span>
          </div>
          <span className="hidden sm:inline text-[11px] opacity-80 whitespace-nowrap shrink-0">
            {settings.privacyShieldEnabled
              ? 'Dati sensibili oscurati in locale'
              : 'Scudo Privacy spento'}
          </span>
        </div>
      )}

      {/* Main Living Stage: Avatar + Overlapping Simulated Android Window */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row items-center justify-center gap-6 px-4 sm:px-8 py-6">
        {/* Live Remote Tutor Glowing Circle / Arrow Guide */}
        {remotePointer && (
          <div
            className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${remotePointer.x}%`, top: `${remotePointer.y}%` }}
          >
            <div className="relative flex flex-col items-center">
              <span className="h-14 w-14 rounded-full border-4 border-amber-400 bg-amber-300/25 shadow-xl" />
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-500 text-stone-950 px-3 py-1 text-xs font-bold shadow-lg whitespace-nowrap">
                <Crosshair className="h-3.5 w-3.5" />
                <span>Tutore: {remotePointer.label}</span>
              </span>
            </div>
          </div>
        )}
        {/* Full-body animated Avatar */}
        <div
          className={`relative flex flex-col items-center justify-end transition-all duration-300 ${
            openWindow !== 'none' ? 'lg:w-[36%] w-full' : 'w-full'
          }`}
        >
          {/* Speech bubble */}
          <div className="w-full max-w-md mb-4 rounded-2xl bg-white dark:bg-[#21252B] border border-stone-200 dark:border-white/10 px-4 py-3.5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm sm:text-base leading-relaxed text-stone-800 dark:text-stone-100 flex-1">
                {spokenMessage}
              </p>
              <button
                type="button"
                onClick={() => onReadAloud(spokenMessage)}
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl text-accent hover:bg-stone-100 dark:hover:bg-white/10 shrink-0"
                title={`Riascolta con la voce di ${settings.avatarName}`}
                aria-label="Riascolta messaggio"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            {/* Escalation offer when Local AI cannot handle a complex request */}
            {pendingEscalationCommand && (
              <div className="mt-3 pt-3 border-t border-stone-200 dark:border-white/10 space-y-2">
                <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  Richiesta in attesa: “{pendingEscalationCommand}”
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onEscalateToExternalAi}
                    disabled={isBusy}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap disabled:opacity-50"
                  >
                    <Cloud className="h-4 w-4 shrink-0" />
                    <span>Passa ad AI esterna</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDismissEscalation}
                    className="min-h-[44px] rounded-xl border border-stone-300 dark:border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap"
                  >
                    Resta in locale
                  </button>
                </div>
              </div>
            )}

            {/* Disambiguation buttons when 2 car photos found */}
            {showCarChoiceButtons && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onCarChoice('bmw')}
                  className="min-h-[44px] flex-1 rounded-xl bg-accent px-4 py-2 text-sm font-semibold whitespace-nowrap transition-transform active:scale-[0.98]"
                >
                  Apri BMW
                </button>
                <button
                  type="button"
                  onClick={() => onCarChoice('mercedes')}
                  className="min-h-[44px] flex-1 rounded-xl border border-stone-300 dark:border-white/20 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 px-4 py-2 text-sm font-semibold text-stone-900 dark:text-white whitespace-nowrap transition-colors"
                >
                  Apri Mercedes
                </button>
              </div>
            )}

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
              <span>
                {lastEngineUsed === 'local'
                  ? 'Eseguito in locale sul dispositivo'
                  : 'Risposta dall’AI esterna (Cloud)'}
              </span>
              <span>
                {aiEngineMode === 'local'
                  ? 'Modalità: Locale'
                  : aiEngineMode === 'cloud'
                  ? 'Modalità: Esterna'
                  : 'Modalità: Ibrida'}
              </span>
            </div>
          </div>

          {/* Financial block warning notice */}
          {financialBlockMessage && (
            <div className="w-full max-w-md mb-4 flex items-start gap-3 rounded-2xl border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-red-900 dark:text-red-200">
              <ShieldBan className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm leading-snug">
                <p className="font-semibold">Operazione finanziaria esclusa</p>
                <p className="mt-0.5">{financialBlockMessage}</p>
              </div>
            </div>
          )}

          {/* Avatar figure */}
          <div className={`relative flex items-end justify-center ${sizeClass} w-full max-w-[340px]`}>
            {settings.avatarId === 'bunny' ? (
              <AnimatedBunny
                mood={mood}
                viseme={viseme}
                isSpeaking={isSpeaking}
                isListening={isListening}
                avatarName={settings.avatarName}
                warmLighting={hasScenicBg}
              />
            ) : !avatarImgError ? (
              <div
                className={`relative h-full w-full flex items-end justify-center ${motionClass} ${
                  settings.avatarId === 'custom'
                    ? 'rounded-3xl overflow-hidden border-2 border-white/60 dark:border-white/15 bg-white dark:bg-stone-800 shadow-xl'
                    : hasScenicBg
                    ? 'rounded-3xl overflow-hidden bg-white/85 backdrop-blur-sm border border-white/60 shadow-xl p-2'
                    : ''
                }`}
              >
                <img
                  src={activeAvatarSrc}
                  alt={`Avatar ${settings.avatarName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarImgError(true)}
                  className={`h-full w-full ${
                    settings.avatarId === 'custom'
                      ? 'object-cover'
                      : 'object-contain mix-blend-multiply'
                  }`}
                />
              </div>
            ) : (
              <div
                className={`h-full w-full rounded-3xl bg-gradient-to-br ${catalogItem.fallbackColor} flex flex-col items-center justify-center border border-stone-200 dark:border-white/10 ${motionClass}`}
              >
                <span className="font-display text-3xl font-bold text-stone-800">
                  {settings.avatarName.slice(0, 1).toUpperCase()}
                </span>
                <span className="mt-2 text-sm font-medium text-stone-700">
                  {settings.avatarName}
                </span>
              </div>
            )}

            {/* Animated stage shadow under feet */}
            {settings.avatarId !== 'custom' && settings.avatarId !== 'bunny' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 h-4 w-44 rounded-full bg-stone-900/10 dark:bg-black/40 blur-sm"
              />
            )}
          </div>

          {/* Interactive tutorial caption */}
          {tutorialNote && (
            <div className="mt-3 w-full max-w-md rounded-xl border border-stone-200 dark:border-white/10 bg-white/80 dark:bg-[#21252B]/80 px-3.5 py-2.5 text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              <span className="font-semibold text-stone-900 dark:text-white">Guida: </span>
              {tutorialNote}
            </div>
          )}
        </div>

        {/* Overlapping Simulated Android App Window */}
        {openWindow !== 'none' && (
          <div className="relative w-full lg:w-[64%] z-20">
            <SimulatedPhoneApps
              openWindow={openWindow}
              openFolder={openFolder}
              selectedFile={selectedFile}
              permissions={permissions}
              settings={settings}
              onCloseWindow={onCloseWindow}
              onCloseFile={onCloseFile}
              onOpenFolder={onOpenFolder}
              onSelectFile={onSelectFile}
              onReadAloud={onReadAloud}
              onRequestSettingChange={onRequestSettingChange}
              onTriggerFinancialBlock={onTriggerFinancialBlock}
              onInspectEmailScam={onInspectEmailScam}
              onOpenAppWindow={onOpenAppWindow}
              allowedApps={allowedApps}
              whatsappDraft={whatsappDraft}
              onWhatsappDraftChange={onWhatsappDraftChange}
              onWhatsappCall={onWhatsappCall}
              onWhatsappSend={onWhatsappSend}
              youtubeQuery={youtubeQuery}
              onYoutubeQueryChange={onYoutubeQueryChange}
              activeCartoonId={activeCartoonId}
              onSelectCartoon={onSelectCartoon}
            />

            {/* Visual Guide Overlay: Circle & Highlight exact button to teach step by step */}
            {guideAnnotation && (
              <div
                className="pointer-events-auto absolute z-40 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${guideAnnotation.x}%`, top: `${guideAnnotation.y}%` }}
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`h-16 w-16 rounded-full border-4 border-dashed animate-pulse ${
                      guideAnnotation.variant === 'blocked'
                        ? 'border-red-500 bg-red-400/15'
                        : guideAnnotation.variant === 'acting'
                        ? 'border-emerald-500 bg-emerald-400/15'
                        : 'border-amber-400 bg-amber-300/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={onDismissGuideAnnotation}
                    className={`mt-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xl whitespace-nowrap ${
                      guideAnnotation.variant === 'blocked'
                        ? 'bg-red-600 text-white'
                        : guideAnnotation.variant === 'acting'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-amber-400 text-stone-950'
                    }`}
                    title={guideAnnotation.stepText}
                  >
                    {guideAnnotation.label}
                  </button>
                </div>
              </div>
            )}

            {/* Animated guiding virtual finger / hand cursor */}
            {pointerTarget && (
              <div
                className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${pointerTarget.x}%`, top: `${pointerTarget.y}%` }}
              >
                <span className="tap-ripple-anim absolute -left-5 -top-5 h-10 w-10 rounded-full border-2 border-teal-500 bg-teal-400/20" />
                <div className="hand-pointer-anim flex items-center gap-1.5 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-3 py-1.5 shadow-xl">
                  <Hand className="h-4 w-4" aria-hidden="true" />
                  <span className="text-xs font-semibold whitespace-nowrap">
                    {pointerTarget.label}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Voice & Text Command Bar */}
      <div className="relative z-10 border-t border-stone-200/80 dark:border-white/10 bg-white/92 dark:bg-[#1B1E23]/92 backdrop-blur-md px-4 sm:px-6 py-3.5">
        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleListening}
            className={`min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-2xl transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-600 ${
              isListening
                ? 'bg-red-600 text-white shadow-md'
                : 'bg-accent hover:opacity-95'
            }`}
            aria-label={isListening ? 'Ferma microfono' : 'Parla con l’avatar'}
            title={isListening ? 'Ferma microfono' : `Parla con ${settings.avatarName}`}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleContinuousVoice}
            className={`hidden sm:inline-flex min-h-[48px] items-center justify-center rounded-2xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              settings.continuousVoiceMode
                ? 'border-teal-600/50 bg-accent-soft text-stone-900 dark:text-white'
                : 'border-stone-300 dark:border-white/15 bg-stone-100 dark:bg-white/5 text-stone-600 dark:text-stone-300'
            }`}
            title="Conversazione vocale continua bidirezionale (puoi interrompere dicendo Ferma tutto)"
          >
            {settings.continuousVoiceMode ? 'Voce continua' : 'Singolo comando'}
          </button>

          <input
            type="text"
            value={commandText}
            onChange={(e) => setCommandText(e.target.value)}
            placeholder={`Voce o testo: "${settings.avatarName}, chiama mia figlia su WhatsApp"...`}
            className="min-h-[48px] flex-1 min-w-0 rounded-2xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-4 text-sm sm:text-base text-stone-900 dark:text-white placeholder:text-stone-500 focus:border-teal-600 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!commandText.trim()}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-4 sm:px-5 text-sm font-semibold disabled:opacity-40 whitespace-nowrap transition-opacity shrink-0"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Invia</span>
          </button>
        </form>
      </div>
    </div>
  );
}
