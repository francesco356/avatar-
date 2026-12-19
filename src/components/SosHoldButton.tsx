import { useEffect, useRef, useState } from 'react';
import { PhoneCall } from 'lucide-react';

interface SosHoldButtonProps {
  compact?: boolean;
  onTriggerSos: (coordsLabel: string) => void;
}

export function SosHoldButton({ compact = false, onTriggerSos }: SosHoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const clearTimer = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const fireSos = () => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    clearTimer();
    setHolding(false);
    setProgress(0);

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(4);
          const lng = pos.coords.longitude.toFixed(4);
          onTriggerSos(`GPS ${lat}, ${lng}`);
        },
        () => {
          onTriggerSos('Posizione GPS non autorizzata dal browser');
        },
        { timeout: 3500 }
      );
    } else {
      onTriggerSos('GPS non disponibile su questo dispositivo');
    }
  };

  const startHold = () => {
    triggeredRef.current = false;
    setHolding(true);
    setProgress(8);
    clearTimer();
    intervalRef.current = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + 8;
        if (next >= 100) {
          fireSos();
          return 0;
        }
        return next;
      });
    }, 90);
  };

  const cancelHold = () => {
    clearTimer();
    setHolding(false);
    setProgress(0);
  };

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.repeat) startHold();
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter') cancelHold();
      }}
      className={`relative overflow-hidden select-none touch-none rounded-2xl bg-red-700 hover:bg-red-800 text-white font-semibold shadow-sm transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-600 ${
        compact
          ? 'min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap'
          : 'min-h-[58px] w-full px-5 flex flex-col items-center justify-center'
      }`}
      aria-label="Tieni premuto per inviare SOS con posizione al tutore"
    >
      {/* Progress sweep */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-red-950/55 transition-all duration-75"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {holding
            ? 'Continua a tenere premuto…'
            : compact
            ? 'SOS (tieni premuto)'
            : 'SOS — Tieni premuto 1 sec'}
        </span>
      </span>
      {!compact && (
        <span className="relative z-10 text-[11px] font-normal text-red-100 mt-0.5">
          Invia chiamata e posizione GPS al tutore
        </span>
      )}
    </button>
  );
}
