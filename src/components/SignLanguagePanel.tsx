import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Copy,
  Hand,
  Loader2,
  MessageSquarePlus,
  Pause,
  Play,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { SignLanguageResult } from '../types';

interface SignLanguagePanelProps {
  open: boolean;
  avatarName: string;
  onClose: () => void;
  onSpeakText: (text: string) => void;
  onSendAsCommand: (text: string) => void;
  onLogEntry: (msg: string) => void;
}

interface TranscriptEntry {
  id: string;
  time: string;
  text: string;
  confidence: SignLanguageResult['confidence'];
  description: string;
  facing: 'user' | 'environment';
}

export function SignLanguagePanel({
  open,
  avatarName,
  onClose,
  onSpeakText,
  onSendAsCommand,
  onLogEntry,
}: SignLanguagePanelProps) {
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [continuousMode, setContinuousMode] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState('');
  const [latestResult, setLatestResult] = useState<SignLanguageResult | null>(null);
  const [history, setHistory] = useState<TranscriptEntry[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const lastSpokenRef = useRef<string>('');
  const continuousTimerRef = useRef<number | null>(null);
  const analyzingRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (continuousTimerRef.current) {
      window.clearInterval(continuousTimerRef.current);
      continuousTimerRef.current = null;
    }
    setContinuousMode(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [open, stopCamera]);

  const startCamera = useCallback(
    async (targetFacing: 'user' | 'environment') => {
      setCameraError('');
      setApiError('');
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Questo browser non espone l’accesso diretto alla fotocamera. Puoi comunque caricare una foto qui sotto per testare la traduzione.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 960 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setFacingMode(targetFacing);
        setCameraActive(true);
        onLogEntry(
          `Fotocamera ${
            targetFacing === 'user' ? 'frontale' : 'posteriore'
          } attivata per lettura lingua dei segni.`
        );
      } catch {
        setCameraActive(false);
        setCameraError(
          'Impossibile accedere alla fotocamera (permesso negato o dispositivo assente). Puoi caricare una foto di un segno per provarlo subito.'
        );
      }
    },
    [onLogEntry]
  );

  const analyzeImageBase64 = useCallback(
    async (dataUrl: string, mimeType: string) => {
      if (analyzingRef.current) return;
      analyzingRef.current = true;
      setIsAnalyzing(true);
      setApiError('');

      try {
        const res = await fetch('/api/assistant/sign-language', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType,
            cameraFacing: facingMode,
            previousText: lastSpokenRef.current,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setApiError(data.error || 'Errore nella traduzione del segno.');
          return;
        }

        const result = data as SignLanguageResult;
        setLatestResult(result);

        const cleanedText = result.detectedText?.trim() || '';
        if (cleanedText && result.confidence !== 'nessuna') {
          const isNewPhrase =
            cleanedText.toLowerCase() !== lastSpokenRef.current.toLowerCase();

          if (isNewPhrase || !continuousMode) {
            const entry: TranscriptEntry = {
              id: `lis-${Date.now()}`,
              time: new Date().toLocaleTimeString('it-IT', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
              text: cleanedText,
              confidence: result.confidence,
              description: result.gestureDescription,
              facing: facingMode,
            };
            setHistory((prev) => [entry, ...prev.slice(0, 19)]);
            onLogEntry(`Segno letto (${facingMode === 'user' ? 'frontale' : 'retro'}): "${cleanedText}"`);

            if (autoSpeak && (isNewPhrase || !continuousMode)) {
              onSpeakText(cleanedText);
            }
            lastSpokenRef.current = cleanedText;
          }
        }
      } catch {
        setApiError('Errore di rete durante l’analisi dell’immagine.');
      } finally {
        analyzingRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [autoSpeak, continuousMode, facingMode, onLogEntry, onSpeakText]
  );

  const captureAndAnalyze = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraActive || video.videoWidth === 0) return;

    const maxW = 768;
    const scale = Math.min(1, maxW / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    analyzeImageBase64(dataUrl, 'image/jpeg');
  }, [analyzeImageBase64, cameraActive]);

  // Continuous frame reading loop (every 3.5s)
  useEffect(() => {
    if (continuousMode && cameraActive) {
      captureAndAnalyze();
      continuousTimerRef.current = window.setInterval(() => {
        captureAndAnalyze();
      }, 3500);
    } else if (continuousTimerRef.current) {
      window.clearInterval(continuousTimerRef.current);
      continuousTimerRef.current = null;
    }
    return () => {
      if (continuousTimerRef.current) {
        window.clearInterval(continuousTimerRef.current);
        continuousTimerRef.current = null;
      }
    };
  }, [cameraActive, captureAndAnalyze, continuousMode]);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        analyzeImageBase64(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard restriction
    }
  };

  if (!open) return null;

  const fullSentence = history
    .slice(0, 8)
    .reverse()
    .map((h) => h.text)
    .join(' ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-language-title"
    >
      <div className="w-full max-w-5xl max-h-[94vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-white/10 bg-[#F7F7F5] dark:bg-[#171A1F] text-stone-900 dark:text-stone-100 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 py-4 border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23]">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Hand className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-accent">
                Interprete assistivo con fotocamera frontale e posteriore
              </p>
              <h2
                id="sign-language-title"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight"
              >
                Lettura lingua dei segni (LIS)
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-white/10 text-stone-700 dark:text-stone-200"
            aria-label="Chiudi interprete lingua dei segni"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Camera Preview & Controls */}
          <div className="lg:col-span-7 space-y-4">
            {/* Camera Facing Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-stone-200/80 dark:bg-white/10">
                <button
                  type="button"
                  onClick={() => {
                    if (cameraActive) startCamera('user');
                    else setFacingMode('user');
                  }}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    facingMode === 'user'
                      ? 'bg-white dark:bg-[#262B33] text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Camera frontale
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (cameraActive) startCamera('environment');
                    else setFacingMode('environment');
                  }}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    facingMode === 'environment'
                      ? 'bg-white dark:bg-[#262B33] text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Camera posteriore
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                  className="h-4 w-4 accent-teal-600 rounded"
                />
                <span>Leggi ad alta voce con {avatarName}</span>
              </label>
            </div>

            {/* Live Video Box */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-stone-300 dark:border-white/15 bg-stone-900 flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${
                  cameraActive ? 'block' : 'hidden'
                } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {!cameraActive && (
                <div className="px-6 text-center max-w-sm">
                  <Camera className="h-10 w-10 text-stone-400 mx-auto" />
                  <p className="mt-3 text-base font-semibold text-white">
                    {facingMode === 'user'
                      ? 'Fotocamera frontale pronta'
                      : 'Fotocamera posteriore pronta'}
                  </p>
                  <p className="mt-1.5 text-sm text-stone-300 leading-relaxed">
                    {facingMode === 'user'
                      ? 'Inquadra le tue mani e il viso per scrivere e far pronunciare i tuoi segni.'
                      : 'Inquadra la persona davanti a te che comunica con la lingua dei segni.'}
                  </p>
                </div>
              )}

              {isAnalyzing && (
                <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-xl bg-black/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Lettura del segno in corso…</span>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl px-4 py-3">
                {cameraError}
              </p>
            )}

            {apiError && (
              <p className="text-sm text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 rounded-2xl px-4 py-3">
                {apiError}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold whitespace-nowrap"
                >
                  <Camera className="h-4 w-4" />
                  <span>Attiva fotocamera</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={captureAndAnalyze}
                    disabled={isAnalyzing}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
                  >
                    <Hand className="h-4 w-4" />
                    <span>Traduci segno ora</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setContinuousMode((c) => !c)}
                    className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold whitespace-nowrap border ${
                      continuousMode
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'border-stone-300 dark:border-white/20 text-stone-800 dark:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-white/10'
                    }`}
                  >
                    {continuousMode ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{continuousMode ? 'Ferma lettura continua' : 'Lettura continua'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startCamera(facingMode === 'user' ? 'environment' : 'user')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-200/70 dark:hover:bg-white/10 whitespace-nowrap"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Inverti</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 text-sm font-semibold text-red-800 dark:text-red-300 whitespace-nowrap"
                  >
                    <CameraOff className="h-4 w-4" />
                    <span>Spegni</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                disabled={isAnalyzing}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-white/20 bg-white dark:bg-[#1B1E23] px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10 whitespace-nowrap"
              >
                <Upload className="h-4 w-4" />
                <span>Carica foto segno</span>
              </button>
              <input
                ref={uploadRef}
                type="file"
                accept="image/*"
                onChange={handleUploadImage}
                className="hidden"
                aria-label="Carica foto di un segno"
              />
            </div>

            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              Nota: la traduzione AI da fotogrammi supporta gesti comuni, lettere e frasi brevi con buona illuminazione; per contesti medici o legali si raccomanda sempre un interprete LIS certificato.
            </p>
          </div>

          {/* Right: Large Readable Text Output & History */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 sm:p-6">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Ultimo testo tradotto
              </p>

              {latestResult?.detectedText ? (
                <>
                  <p className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-white leading-tight break-words">
                    “{latestResult.detectedText}”
                  </p>
                  <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                    Confidenza: {latestResult.confidence} · {latestResult.gestureDescription}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSpeakText(latestResult.detectedText)}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Ripeti a voce</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cmd = latestResult.detectedText;
                        stopCamera();
                        onClose();
                        onSendAsCommand(cmd);
                      }}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10 whitespace-nowrap"
                    >
                      <MessageSquarePlus className="h-4 w-4" />
                      <span>Usa come comando</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="mt-2 space-y-1.5">
                  <p className="text-lg font-medium text-stone-600 dark:text-stone-300">
                    Nessun segno tradotto ancora
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400 leading-relaxed">
                    {latestResult?.signTip ||
                      'Attiva la fotocamera frontale o posteriore, mostra un segno ben illuminato e premi "Traduci segno ora".'}
                  </p>
                </div>
              )}
            </div>

            {/* Combined Sentence Box */}
            {fullSentence && (
              <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                    Frase composta dai segni
                  </p>
                  <button
                    type="button"
                    onClick={() => onSpeakText(fullSentence)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Leggi tutto</span>
                  </button>
                </div>
                <p className="mt-2 text-base font-medium text-stone-900 dark:text-white leading-relaxed">
                  {fullSentence}
                </p>
              </div>
            )}

            {/* Transcript History */}
            <div className="flex-1 rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-base font-semibold text-stone-900 dark:text-white">
                  Cronologia segni
                </h3>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      setLatestResult(null);
                      lastSpokenRef.current = '';
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Svuota</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Qui appariranno tutte le parole riconosciute dalla fotocamera con ora e camera utilizzata.
                </p>
              ) : (
                <ul className="divide-y divide-stone-200/80 dark:divide-white/10 max-h-[220px] overflow-y-auto">
                  {history.map((item) => (
                    <li key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-stone-900 dark:text-white">
                          {item.text}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {item.time} · {item.facing === 'user' ? 'Frontale' : 'Posteriore'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSpeakText(item.text)}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-white/10 text-accent"
                          aria-label={`Ascolta ${item.text}`}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, item.text)}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-white/10 text-stone-600 dark:text-stone-300"
                          aria-label={`Copia ${item.text}`}
                          title={copiedId === item.id ? 'Copiato!' : 'Copia testo'}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
