import { ArrowLeft, Check, ShieldAlert, X } from 'lucide-react';
import { ConsentRequest } from '../types';

interface ConsentOverlayProps {
  consent: ConsentRequest | null;
  onProceed: () => void;
  onGoBack: () => void;
  onCancel: () => void;
}

export function ConsentOverlay({
  consent,
  onProceed,
  onGoBack,
  onCancel,
}: ConsentOverlayProps) {
  if (!consent) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-dialog-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1B1E23] text-[#16181A] dark:text-[#F0F2F4] border border-stone-200 dark:border-white/10 shadow-2xl p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
              Conferma esplicita richiesta
            </p>
            <h2
              id="consent-dialog-title"
              className="mt-1 font-display text-2xl font-semibold tracking-tight leading-tight text-balance"
            >
              {consent.title}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-base leading-relaxed text-stone-600 dark:text-stone-300">
          {consent.description}
        </p>

        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={onProceed}
            className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-5 py-3 text-base font-semibold whitespace-nowrap transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-600"
          >
            <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Procedo</span>
          </button>

          <button
            type="button"
            onClick={onGoBack}
            className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-white/20 bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 px-4 py-3 text-base font-medium text-stone-800 dark:text-stone-100 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-stone-400"
          >
            <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Torna indietro</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 px-4 py-3 text-base font-medium text-red-800 dark:text-red-300 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500"
          >
            <X className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Annulla</span>
          </button>
        </div>
      </div>
    </div>
  );
}
