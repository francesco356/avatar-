import { useEffect, useRef, useState } from 'react';
import { Bell, MousePointerClick, Subtitles, X } from 'lucide-react';

interface AssistiveOverlaysProps {
  switchControlEnabled: boolean;
  switchScanIntervalMs: number;
  headTrackingEnabled: boolean;
  liveCaptions: boolean;
  captionText: string;
  soundAlertLabel: string | null;
  onDismissSoundAlert: () => void;
  onDisableSwitchControl: () => void;
  onDisableHeadTracking: () => void;
}

export function AssistiveOverlays({
  switchControlEnabled,
  switchScanIntervalMs,
  headTrackingEnabled,
  liveCaptions,
  captionText,
  soundAlertLabel,
  onDismissSoundAlert,
  onDisableSwitchControl,
  onDisableHeadTracking,
}: AssistiveOverlaysProps) {
  const [scanLabel, setScanLabel] = useState('');
  const activeElRef = useRef<HTMLElement | null>(null);
  const scanIdxRef = useRef(0);

  // Head Tracking pointer state
  const [cursor, setCursor] = useState({ x: 50, y: 50 });
  const [headNote, setHeadNote] = useState('Avvio fotocamera frontale...');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);

  // Switch Control sequential highlighter
  useEffect(() => {
    if (!switchControlEnabled) {
      activeElRef.current?.classList.remove('switch-scan-active');
      activeElRef.current = null;
      return;
    }

    const step = () => {
      activeElRef.current?.classList.remove('switch-scan-active');
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>('button:not([disabled]):not([data-switch-ignore="true"])')
      ).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 12 && rect.height > 12 && rect.top >= 0 && rect.bottom <= window.innerHeight + 60;
      });
      if (candidates.length === 0) return;
      const el = candidates[scanIdxRef.current % candidates.length];
      scanIdxRef.current = (scanIdxRef.current + 1) % candidates.length;
      el.classList.add('switch-scan-active');
      activeElRef.current = el;
      setScanLabel(el.innerText.trim().slice(0, 32) || el.getAttribute('aria-label') || 'Pulsante');
    };

    step();
    const timer = window.setInterval(step, switchScanIntervalMs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        activeElRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
      activeElRef.current?.classList.remove('switch-scan-active');
      activeElRef.current = null;
    };
  }, [switchControlEnabled, switchScanIntervalMs]);

  // Head/Eye Motion Tracking via front webcam (graceful fallback with pointer control note)
  useEffect(() => {
    if (!headTrackingEnabled) return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 160, height: 120 },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setHeadNote('Muovi la testa per spostare il puntatore · Premi Spazio per cliccare');

        const loop = () => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState >= 2) {
            const w = 64;
            const h = 48;
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, w, h);
              const img = ctx.getImageData(0, 0, w, h).data;
              const prev = prevFrameRef.current;
              if (prev) {
                let sumX = 0;
                let sumY = 0;
                let weight = 0;
                for (let y = 0; y < h; y++) {
                  for (let x = 0; x < w; x++) {
                    const idx = (y * w + x) * 4;
                    const diff =
                      Math.abs(img[idx] - prev[idx]) +
                      Math.abs(img[idx + 1] - prev[idx + 1]) +
                      Math.abs(img[idx + 2] - prev[idx + 2]);
                    if (diff > 52) {
                      sumX += (w - x) * diff; // mirrored X for natural head direction
                      sumY += y * diff;
                      weight += diff;
                    }
                  }
                }
                if (weight > 8000) {
                  const nx = (sumX / weight / w) * 100;
                  const ny = (sumY / weight / h) * 100;
                  setCursor((curr) => ({
                    x: Math.max(4, Math.min(96, curr.x * 0.72 + nx * 0.28)),
                    y: Math.max(6, Math.min(92, curr.y * 0.72 + ny * 0.28)),
                  }));
                }
              }
              prevFrameRef.current = new Uint8ClampedArray(img);
            }
          }
          rafId = window.requestAnimationFrame(loop);
        };
        rafId = window.requestAnimationFrame(loop);
      } catch {
        setHeadNote('Fotocamera non attiva: sposta il mouse o usa le frecce + Spazio per simulare.');
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (e.code === 'ArrowLeft') setCursor((c) => ({ ...c, x: Math.max(4, c.x - 4) }));
      if (e.code === 'ArrowRight') setCursor((c) => ({ ...c, x: Math.min(96, c.x + 4) }));
      if (e.code === 'ArrowUp') setCursor((c) => ({ ...c, y: Math.max(6, c.y - 4) }));
      if (e.code === 'ArrowDown') setCursor((c) => ({ ...c, y: Math.min(92, c.y + 4) }));
      if (e.code === 'Space') {
        e.preventDefault();
        const px = (cursor.x / 100) * window.innerWidth;
        const py = (cursor.y / 100) * window.innerHeight;
        const target = document.elementFromPoint(px, py) as HTMLElement | null;
        target?.click();
      }
    };

    window.addEventListener('keydown', onKey);
    void start();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      stream?.getTracks().forEach((t) => t.stop());
      prevFrameRef.current = null;
    };
  }, [headTrackingEnabled, cursor.x, cursor.y]);

  return (
    <>
      {/* Environmental Sound Alert Flash Banner */}
      {soundAlertLabel && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-2xl border-2 border-amber-500 bg-amber-100 dark:bg-amber-950 text-amber-950 dark:text-amber-100 px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="h-5 w-5 text-amber-700 dark:text-amber-300 animate-bounce shrink-0" />
            <span className="font-bold text-sm truncate">{soundAlertLabel}</span>
          </div>
          <button
            type="button"
            data-switch-ignore="true"
            onClick={onDismissSoundAlert}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl hover:bg-amber-200/70"
            aria-label="Chiudi avviso sonoro"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Switch Control Single-Button Trigger Bar */}
      {switchControlEnabled && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl border-2 border-amber-500 bg-stone-900 text-white px-4 py-2.5 shadow-2xl max-w-[95vw]">
          <button
            type="button"
            data-switch-ignore="true"
            onClick={() => activeElRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-amber-500 text-stone-950 px-4 text-sm font-bold whitespace-nowrap"
          >
            <MousePointerClick className="h-4 w-4" />
            <span>Seleziona: {scanLabel || '…'}</span>
          </button>
          <button
            type="button"
            data-switch-ignore="true"
            onClick={onDisableSwitchControl}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:bg-white/15"
            aria-label="Disattiva Switch Control"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Head/Eye Tracking Floating Pointer + Tiny Monitor */}
      {headTrackingEnabled && (
        <>
          <div
            className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-1/2 h-9 w-9 rounded-full border-4 border-teal-500 bg-teal-400/20 shadow-lg"
            style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
          />
          <div className="fixed top-20 right-4 z-50 w-52 rounded-2xl border border-stone-300 dark:border-white/20 bg-white/95 dark:bg-[#1B1E23]/95 backdrop-blur-md p-2.5 shadow-xl space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-stone-800 dark:text-stone-100">
              <span>Head Tracking attivo</span>
              <button
                type="button"
                data-switch-ignore="true"
                onClick={onDisableHeadTracking}
                className="text-red-600 dark:text-red-400"
              >
                Chiudi
              </button>
            </div>
            <video ref={videoRef} playsInline muted className="hidden" />
            <canvas ref={canvasRef} className="hidden" />
            <p className="text-[10px] leading-snug text-stone-600 dark:text-stone-300">
              {headNote}
            </p>
          </div>
        </>
      )}

      {/* Live High-Legibility Subtitles Strip */}
      {liveCaptions && captionText && (
        <div className="pointer-events-none fixed bottom-20 md:bottom-4 right-4 left-4 md:left-auto md:max-w-lg z-40">
          <div className="rounded-2xl bg-stone-950/90 text-white border border-white/15 px-4 py-2.5 shadow-xl flex items-start gap-2.5">
            <Subtitles className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm leading-snug line-clamp-2">{captionText}</p>
          </div>
        </div>
      )}
    </>
  );
}
