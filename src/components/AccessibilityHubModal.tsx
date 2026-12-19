import { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Ear,
  Eye,
  Grid,
  Heart,
  Loader2,
  MousePointerClick,
  ScanEye,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
  ArrowDown,
  ArrowUp,
  Bell,
} from 'lucide-react';
import {
  AccessibilityProfilePreset,
  AccessibilitySettings,
  SceneDescriptionResult,
} from '../types';
import {
  ACCESSIBILITY_PRESET_LABELS,
  CAA_SYMBOLS,
  QUICK_TTS_PHRASES,
} from '../data/catalog';

interface AccessibilityHubModalProps {
  open: boolean;
  accessibility: AccessibilitySettings;
  screenContextSummary: string;
  onClose: () => void;
  onUpdate: (patch: Partial<AccessibilitySettings>) => void;
  onApplyPreset: (preset: AccessibilityProfilePreset) => void;
  onSpeakText: (text: string) => void;
  onRunCommand: (cmd: string) => void;
  onTriggerMacro: (macro: 'zoom_in' | 'zoom_out' | 'scroll_down' | 'scroll_up' | 'top') => void;
  onTriggerSoundAlert: (label: string) => void;
}

type HubTab = 'motor' | 'visual' | 'hearing' | 'cognitive';

export function AccessibilityHubModal({
  open,
  accessibility,
  screenContextSummary,
  onClose,
  onUpdate,
  onApplyPreset,
  onSpeakText,
  onRunCommand,
  onTriggerMacro,
  onTriggerSoundAlert,
}: AccessibilityHubModalProps) {
  const [tab, setTab] = useState<HubTab>('motor');

  // Visual Scene Descriptor state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [describing, setDescribing] = useState(false);
  const [sceneResult, setSceneResult] = useState<SceneDescriptionResult | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Instant TTS state
  const [ttsDraft, setTtsDraft] = useState('');

  // CAA sentence builder state
  const [caaWords, setCaaWords] = useState<string[]>([]);

  if (!open) return null;

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  const startSceneCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Fotocamera non disponibile su questo dispositivo/browser. Puoi comunque usare il riassunto vocale dello schermo o caricare una foto qui sotto.'
      );
    }
  };

  const describeBase64 = async (dataUrl: string, mimeType = 'image/jpeg') => {
    setDescribing(true);
    setCameraError('');
    try {
      const res = await fetch('/api/assistant/describe-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCameraError(data.error || 'Impossibile descrivere l’immagine.');
        return;
      }
      const parsed = data as SceneDescriptionResult;
      setSceneResult(parsed);
      onSpeakText(
        `${parsed.summary}${parsed.visibleText ? ` Testo letto: ${parsed.visibleText}.` : ''}`
      );
    } catch {
      setCameraError('Errore di rete durante la lettura visiva.');
    } finally {
      setDescribing(false);
    }
  };

  const captureAndDescribe = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    await describeBase64(dataUrl, 'image/jpeg');
  };

  const handleUploadImageForDescribe = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void describeBase64(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
  };

  const caaSentence = caaWords.join(' ').trim();

  const toggleRow = (
    title: string,
    description: string,
    checked: boolean,
    onToggle: () => void
  ) => (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4">
      <div className="min-w-0">
        <p className="font-semibold text-stone-900 dark:text-white text-sm sm:text-base">
          {title}
        </p>
        <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5 leading-relaxed">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
          checked ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'
        }`}
      >
        <span
          className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-7' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-hub-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1B1E23] border border-stone-200 dark:border-white/10 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#1B1E23]/95 backdrop-blur-md">
          <div>
            <h2
              id="a11y-hub-title"
              className="font-display text-xl sm:text-2xl font-semibold text-stone-900 dark:text-white"
            >
              Centro Accessibilità e Ausili
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Profilo attivo: {ACCESSIBILITY_PRESET_LABELS[accessibility.preset].label}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-white/10 text-stone-700 dark:text-stone-200"
            aria-label="Chiudi centro accessibilità"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Quick Profile Presets */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(['standard', 'motor', 'visual', 'hearing', 'cognitive'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onApplyPreset(p)}
                className={`min-h-[46px] rounded-2xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  accessibility.preset === p
                    ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                    : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-white/5'
                }`}
              >
                {ACCESSIBILITY_PRESET_LABELS[p].label}
              </button>
            ))}
          </div>

          {/* 4 Category Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'motor', label: 'Motoria', icon: <MousePointerClick className="h-4 w-4" /> },
                { id: 'visual', label: 'Visiva', icon: <Eye className="h-4 w-4" /> },
                { id: 'hearing', label: 'Udito e Parola', icon: <Ear className="h-4 w-4" /> },
                { id: 'cognitive', label: 'Cognitiva e CAA', icon: <Heart className="h-4 w-4" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopCamera();
                  setTab(item.id);
                }}
                className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-stone-200 hover:bg-stone-200/70'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: MOTOR */}
          {tab === 'motor' && (
            <div className="space-y-4">
              {toggleRow(
                'Tracciamento testa / occhi (Head Tracking)',
                'Usa la fotocamera frontale per spostare un puntatore sullo schermo muovendo la testa; sosta sul tasto o premi Spazio per cliccare.',
                accessibility.headTrackingEnabled,
                () =>
                  onUpdate({
                    headTrackingEnabled: !accessibility.headTrackingEnabled,
                    preset: 'custom',
                  })
              )}

              {toggleRow(
                'Scansione automatica (Switch Control)',
                'Evidenzia i pulsanti uno dopo l’altro. Premi il tasto Spazio oppure il grande pulsante inferiore per selezionare.',
                accessibility.switchControlEnabled,
                () =>
                  onUpdate({
                    switchControlEnabled: !accessibility.switchControlEnabled,
                    preset: 'custom',
                  })
              )}

              {accessibility.switchControlEnabled && (
                <div className="rounded-2xl border border-stone-200 dark:border-white/10 p-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="font-medium text-stone-700 dark:text-stone-200">
                      Velocità scansione Switch Control
                    </span>
                    <span className="font-mono font-semibold text-accent">
                      {(accessibility.switchScanIntervalMs / 1000).toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={900}
                    max={3500}
                    step={200}
                    value={accessibility.switchScanIntervalMs}
                    onChange={(e) =>
                      onUpdate({ switchScanIntervalMs: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-teal-600"
                  />
                </div>
              )}

              <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4 space-y-3">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Macro gestuali (1 tocco o comando vocale)
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  Sostituiscono gesti complessi come il pizzico con due dita o lo scorrimento lungo.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => onTriggerMacro('zoom_in')}
                    className="min-h-[48px] inline-flex flex-col items-center justify-center rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] p-2 text-xs font-semibold"
                  >
                    <ZoomIn className="h-4 w-4 text-accent mb-0.5" />
                    <span>Zoom +</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerMacro('zoom_out')}
                    className="min-h-[48px] inline-flex flex-col items-center justify-center rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] p-2 text-xs font-semibold"
                  >
                    <ZoomOut className="h-4 w-4 text-accent mb-0.5" />
                    <span>Zoom -</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerMacro('scroll_down')}
                    className="min-h-[48px] inline-flex flex-col items-center justify-center rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] p-2 text-xs font-semibold"
                  >
                    <ArrowDown className="h-4 w-4 text-accent mb-0.5" />
                    <span>Scorri giù</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerMacro('scroll_up')}
                    className="min-h-[48px] inline-flex flex-col items-center justify-center rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] p-2 text-xs font-semibold"
                  >
                    <ArrowUp className="h-4 w-4 text-accent mb-0.5" />
                    <span>Scorri su</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerMacro('top')}
                    className="min-h-[48px] inline-flex flex-col items-center justify-center rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] p-2 text-xs font-semibold"
                  >
                    <Sparkles className="h-4 w-4 text-accent mb-0.5" />
                    <span>Torna su</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VISUAL */}
          {tab === 'visual' && (
            <div className="space-y-4">
              {toggleRow(
                'Contrasto dinamico elevato',
                'Aumenta nettamente il contrasto e lo spessore dei bordi per ipovedenti.',
                accessibility.highContrast,
                () =>
                  onUpdate({
                    highContrast: !accessibility.highContrast,
                    preset: 'custom',
                  })
              )}

              <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4 space-y-3">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Lente di ingrandimento guidata
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 1.25, 1.5] as const).map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => onUpdate({ magnifierZoom: z, preset: 'custom' })}
                      className={`min-h-[46px] rounded-xl border text-sm font-semibold ${
                        accessibility.magnifierZoom === z
                          ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                          : 'border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      {Math.round(z * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">
                      Descrizione contestuale intelligente
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                      {screenContextSummary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakText(screenContextSummary)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Riassumi a voce</span>
                  </button>
                </div>
              </div>

              {/* Real-time Camera Scene / Medicine Descriptor */}
              <div className="rounded-2xl border border-teal-200 dark:border-teal-900/60 bg-white dark:bg-[#15181C] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                      <ScanEye className="h-4 w-4 text-accent" />
                      <span>Descrittore fotocamera (medicinali, documenti, oggetti)</span>
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Inquadra un oggetto o carica una foto: l’avatar descrive e legge il testo ad alta voce.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!cameraActive ? (
                      <button
                        type="button"
                        onClick={startSceneCamera}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold whitespace-nowrap"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Attiva fotocamera</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={captureAndDescribe}
                        disabled={describing}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                      >
                        {describing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ScanEye className="h-4 w-4" />
                        )}
                        <span>Descrivi ora</span>
                      </button>
                    )}
                    <label className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-white/20 px-3 text-xs font-semibold cursor-pointer hover:bg-stone-100 dark:hover:bg-white/10">
                      <span>Carica foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadImageForDescribe}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {cameraActive && (
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full max-h-56 rounded-2xl object-cover bg-black"
                  />
                )}
                <canvas ref={canvasRef} className="hidden" />

                {cameraError && (
                  <p className="text-xs text-amber-800 dark:text-amber-300">{cameraError}</p>
                )}

                {sceneResult && (
                  <div className="rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-3.5 space-y-1.5 text-sm">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      {sceneResult.summary}
                    </p>
                    {sceneResult.visibleText && (
                      <p className="text-xs text-stone-700 dark:text-stone-300">
                        <span className="font-semibold">Testo letto:</span> {sceneResult.visibleText}
                      </p>
                    )}
                    {sceneResult.safetyNote && (
                      <p className="text-xs text-amber-800 dark:text-amber-300">
                        {sceneResult.safetyNote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: HEARING & SPEECH */}
          {tab === 'hearing' && (
            <div className="space-y-4">
              {toggleRow(
                'Sottotitoli in tempo reale',
                'Mostra sempre in grande sullo schermo ciò che dice l’avatar e la trascrizione vocale.',
                accessibility.liveCaptions,
                () => onUpdate({ liveCaptions: !accessibility.liveCaptions, preset: 'custom' })
              )}

              {toggleRow(
                'Riconoscimento vocale adattivo (disartria / pause)',
                'Aiuta l’avatar a capire frasi frammentate, balbuzie o pronunce affaticate.',
                accessibility.adaptiveSpeech,
                () => onUpdate({ adaptiveSpeech: !accessibility.adaptiveSpeech, preset: 'custom' })
              )}

              <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                    <Bell className="h-4 w-4 text-amber-600" />
                    <span>Avvisi visivi per suoni ambientali</span>
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                    Segnala visivamente campanello, allarmi o voce forte durante l’uso.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTriggerSoundAlert('Campanello di casa rilevato')}
                  className="min-h-[42px] rounded-xl bg-amber-600 text-white px-4 text-xs font-semibold whitespace-nowrap"
                >
                  Simula campanello
                </button>
              </div>

              {/* Instant TTS Voice Board for Non-Speaking Users */}
              <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#15181C] p-4 space-y-3">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Sintesi vocale istantanea (l’avatar parla al posto tuo)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {QUICK_TTS_PHRASES.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => onSpeakText(phrase)}
                      className="min-h-[46px] flex items-center justify-between gap-2 rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 px-3.5 text-left text-sm font-medium text-stone-900 dark:text-white"
                    >
                      <span className="truncate">{phrase}</span>
                      <Volume2 className="h-4 w-4 text-accent shrink-0" />
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!ttsDraft.trim()) return;
                    onSpeakText(ttsDraft.trim());
                    setTtsDraft('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={ttsDraft}
                    onChange={(e) => setTtsDraft(e.target.value)}
                    placeholder="Scrivi una frase da far dire all’avatar..."
                    className="min-h-[46px] flex-1 min-w-0 rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!ttsDraft.trim()}
                    className="min-h-[46px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold disabled:opacity-40 whitespace-nowrap"
                  >
                    <Send className="h-4 w-4" />
                    <span>Parla</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: COGNITIVE & CAA */}
          {tab === 'cognitive' && (
            <div className="space-y-4">
              {toggleRow(
                'Modalità Zero Distrazioni',
                'Nasconde pannelli secondari lasciando solo 3 azioni enormi e chiarissime: Parla, Chiama Elena e Aiuto.',
                accessibility.zeroDistractionMode,
                () =>
                  onUpdate({
                    zeroDistractionMode: !accessibility.zeroDistractionMode,
                    preset: 'custom',
                  })
              )}

              {toggleRow(
                'Modalità Calma sensoriale',
                'Riduce luminosità e rallenta le animazioni per ridurre l’affaticamento visivo e sonoro.',
                accessibility.sensoryCalmMode,
                () =>
                  onUpdate({
                    sensoryCalmMode: !accessibility.sensoryCalmMode,
                    preset: 'custom',
                  })
              )}

              {toggleRow(
                'Rilevamento frustrazione / tocchi frenetici',
                'Se rileva molti tocchi rapidi e ripetuti sullo schermo, calma automaticamente l’interfaccia e avvisa il tutore.',
                accessibility.frustrationDetection,
                () =>
                  onUpdate({
                    frustrationDetection: !accessibility.frustrationDetection,
                    preset: 'custom',
                  })
              )}

              {/* CAA Pictogram Board */}
              <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#15181C] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                    <Grid className="h-4 w-4 text-accent" />
                    <span>Tabella CAA (Comunicazione Aumentativa e Alternativa)</span>
                  </p>
                  {caaWords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCaaWords([])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Cancella</span>
                    </button>
                  )}
                </div>

                {/* Constructed CAA sentence preview */}
                <div className="min-h-[54px] rounded-xl border-2 border-dashed border-stone-300 dark:border-white/20 bg-stone-50 dark:bg-white/5 px-4 py-2.5 flex items-center justify-between gap-3">
                  <p className="text-base font-semibold text-stone-900 dark:text-white">
                    {caaSentence || 'Tocca i simboli qui sotto per comporre una richiesta...'}
                  </p>
                  {caaSentence && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSpeakText(caaSentence)}
                        className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-accent px-3 text-xs font-semibold"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Di’</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRunCommand(caaSentence);
                          setCaaWords([]);
                          handleClose();
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-emerald-700 text-white px-3 text-xs font-semibold"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Esegui</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {CAA_SYMBOLS.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => setCaaWords((prev) => [...prev, sym.phrase])}
                      className={`min-h-[68px] rounded-2xl border-2 p-2.5 text-center font-semibold text-sm text-stone-900 dark:text-white transition-transform active:scale-95 ${sym.color}`}
                    >
                      {sym.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
