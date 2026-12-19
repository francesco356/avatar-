import { useEffect, useState } from 'react';
import { Delete, Lock, Send, ShieldAlert, X } from 'lucide-react';

interface AdminLockModalProps {
  open: boolean;
  actionLabel: string;
  primaryAdminName: string;
  expectedPin: string;
  isMinorDetected: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  onRequestParentApproval: (actionLabel: string) => void;
}

export function AdminLockModal({
  open,
  actionLabel,
  primaryAdminName,
  expectedPin,
  isMinorDetected,
  onClose,
  onUnlocked,
  onRequestParentApproval,
}: AdminLockModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPin('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const pushDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 4) {
      if (next === expectedPin) {
        window.setTimeout(() => {
          onUnlocked();
        }, 120);
      } else {
        setError('PIN amministratore errato. Riprova oppure chiedi al tutore.');
        window.setTimeout(() => setPin(''), 350);
      }
    }
  };

  const popDigit = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-lock-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] text-stone-900 dark:text-stone-100 shadow-2xl p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                isMinorDetected
                  ? 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                  : 'bg-accent-soft text-accent'
              }`}
            >
              {isMinorDetected ? (
                <ShieldAlert className="h-6 w-6" />
              ) : (
                <Lock className="h-6 w-6" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-accent">
                Protezione amministratore principale
              </p>
              <h2
                id="admin-lock-title"
                className="font-display text-xl font-semibold tracking-tight"
              >
                {isMinorDetected
                  ? 'Modifica riservata all’amministratore'
                  : 'Sblocca modifiche di sistema'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-white/10"
            aria-label="Chiudi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          {isMinorDetected
            ? `Il riconoscimento facciale o vocale ha rilevato un profilo minorenne. Non è consentito modificare "${actionLabel}". Solo ${primaryAdminName} può sbloccare questa modifica.`
            : `Inserisci il PIN a 4 cifre di ${primaryAdminName} per autorizzare "${actionLabel}".`}
        </p>

        {/* PIN dots */}
        <div className="mt-5 flex items-center justify-center gap-4" aria-label="PIN inserito">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`h-4 w-4 rounded-full border-2 transition-colors ${
                idx < pin.length
                  ? 'bg-teal-600 border-teal-600'
                  : 'border-stone-300 dark:border-white/25 bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="mt-3 text-center text-xs font-semibold text-red-700 dark:text-red-300">
            {error}
          </p>
        )}

        {/* Touchscreen-friendly Numeric Keypad */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pushDigit(digit)}
              className="min-h-[52px] rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 font-mono text-xl font-semibold tabular-nums transition-colors"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="min-h-[52px] rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 font-mono text-xl font-semibold tabular-nums transition-colors"
          >
            0
          </button>
          <button
            type="button"
            onClick={popDigit}
            className="min-h-[52px] inline-flex items-center justify-center rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 text-stone-700 dark:text-stone-200 transition-colors"
            aria-label="Cancella cifra"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-center text-xs text-stone-500 dark:text-stone-400">
          PIN iniziale predefinito di prova: <span className="font-mono font-semibold">{expectedPin}</span> (modificabile dal setup amministratore)
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onRequestParentApproval(actionLabel);
              onClose();
            }}
            className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 text-sm font-semibold"
          >
            <Send className="h-4 w-4" />
            <span>Chiedi autorizzazione al genitore / tutore</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-2xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-700 dark:text-stone-200"
          >
            Chiudi e torna indietro
          </button>
        </div>
      </div>
    </div>
  );
}
