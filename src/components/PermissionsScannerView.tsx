import { useState } from 'react';
import {
  Check,
  Lock,
  ScanLine,
  ShieldBan,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PermissionCategory, PermissionItem } from '../types';

interface PermissionsScannerViewProps {
  avatarName: string;
  permissions: PermissionItem[];
  hasScanned: boolean;
  canModifySystem: boolean;
  isMinorLocked: boolean;
  primaryAdminName: string;
  onRequestAdminUnlock: (actionLabel: string) => void;
  onRunScanComplete: () => void;
  onTogglePermission: (id: PermissionCategory, nextAllowed: boolean) => void;
  onDeclineScan: () => void;
}

export function PermissionsScannerView({
  avatarName,
  permissions,
  hasScanned,
  canModifySystem,
  isMinorLocked,
  primaryAdminName,
  onRequestAdminUnlock,
  onRunScanComplete,
  onTogglePermission,
  onDeclineScan,
}: PermissionsScannerViewProps) {
  const [scanState, setScanState] = useState<'prompt' | 'scanning' | 'done'>(
    hasScanned ? 'done' : 'prompt'
  );
  const [scanProgress, setScanProgress] = useState(hasScanned ? 100 : 0);
  const [scanLabel, setScanLabel] = useState('In attesa della tua autorizzazione');

  const startScan = () => {
    if (!canModifySystem) {
      onRequestAdminUnlock('Avviare scanner e modifica permessi del telefono');
      return;
    }
    setScanState('scanning');
    setScanProgress(12);
    const steps = [
      { pct: 25, label: 'Verifica Browser Internet e cronologia…' },
      { pct: 45, label: 'Controllo Applicazioni installate…' },
      { pct: 62, label: 'Lettura Impostazioni di accessibilità…' },
      { pct: 78, label: 'Analisi Cartelle e File (esclusi dati bancari)…' },
      { pct: 92, label: 'Controllo Posta e Calendario…' },
      { pct: 100, label: 'Scansione completata in sicurezza.' },
    ];
    steps.forEach((step, idx) => {
      window.setTimeout(() => {
        setScanProgress(step.pct);
        setScanLabel(step.label);
        if (idx === steps.length - 1) {
          setScanState('done');
          onRunScanComplete();
        }
      }, (idx + 1) * 480);
    });
  };

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-accent">Controllo esplicito del telefono</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-white text-balance">
          Scanner e permessi uno a uno
        </h1>
        <p className="mt-3 text-base text-stone-600 dark:text-stone-300 leading-relaxed">
          {avatarName} non accede a nulla senza il tuo permesso. Avvia la scansione solo se lo desideri e poi scegli singolarmente cosa consentire.
        </p>
      </div>

      {/* Admin Lock Notice when Minor or Locked */}
      {!canModifySystem && (
        <div className="rounded-3xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 text-amber-800 dark:text-amber-300 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-amber-950 dark:text-amber-100">
                {isMinorLocked
                  ? 'Profilo minorenne riconosciuto — Permessi bloccati'
                  : 'Permessi protetti dall’amministratore principale'}
              </p>
              <p className="text-sm text-amber-900/90 dark:text-amber-200/90 mt-0.5">
                Solo {primaryAdminName} può modificare i permessi di sistema o avviare lo scanner.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRequestAdminUnlock('Modificare i permessi del telefono')}
            className="min-h-[44px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-5 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Sblocca con PIN
          </button>
        </div>
      )}

      {/* Explicit Yes / No Scanner Authorization Card */}
      <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 sm:p-8">
        {scanState === 'prompt' ? (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-xl">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <ScanLine className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                  Autorizzi {avatarName} a fare uno scanner del telefono?
                </h2>
                <p className="mt-1.5 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
                  Lo scanner elenca Browser, App, Impostazioni, Cartelle, Posta e Calendario per farti decidere uno a uno quali concedere.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={startScan}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-base font-semibold whitespace-nowrap"
              >
                <Check className="h-5 w-5" />
                <span>Sì, avvia scanner</span>
              </button>
              <button
                type="button"
                onClick={onDeclineScan}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-white/20 px-5 text-base font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/10 whitespace-nowrap"
              >
                <X className="h-5 w-5" />
                <span>No, grazie</span>
              </button>
            </div>
          </div>
        ) : scanState === 'scanning' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                Scansione del telefono in corso…
              </span>
              <span className="font-mono text-base font-semibold text-accent tabular-nums">
                {scanProgress}%
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-teal-600 transition-all duration-300"
                style={{ width: `${scanProgress}%` }}
              />
            </div>
            <p className="text-sm text-stone-600 dark:text-stone-300">{scanLabel}</p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-stone-900 dark:text-white">
                  Elenco autorizzazioni pronto
                </p>
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  Scegli sotto una voce alla volta. Ogni modifica delicata chiederà sempre Procedo, Torna indietro, Annulla.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={startScan}
              className="min-h-[44px] rounded-xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10 whitespace-nowrap"
            >
              Ripeti scanner
            </button>
          </div>
        )}
      </div>

      {/* One-by-one Permission Toggle List */}
      <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] divide-y divide-stone-200 dark:divide-white/10 overflow-hidden">
        {permissions.map((perm) => (
          <div
            key={perm.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:px-7"
          >
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-stone-900 dark:text-white">
                {perm.label}
              </p>
              <p className="mt-0.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {perm.description}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  perm.allowed
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {perm.allowed ? 'Consentito' : 'Negato'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={perm.allowed}
                aria-label={`Permesso ${perm.label}`}
                onClick={() => {
                  if (!canModifySystem) {
                    onRequestAdminUnlock(`Cambiare permesso "${perm.label}"`);
                    return;
                  }
                  onTogglePermission(perm.id, !perm.allowed);
                }}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  perm.allowed ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'
                } ${!canModifySystem ? 'opacity-60' : ''}`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    perm.allowed ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        ))}

        {/* Permanently Blocked Financial Permissions Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:px-7 bg-red-50/60 dark:bg-red-950/20">
          <div className="flex items-start gap-3">
            <ShieldBan className="h-5 w-5 text-red-700 dark:text-red-300 mt-0.5 shrink-0" />
            <div>
              <p className="text-base font-semibold text-red-900 dark:text-red-200">
                Pagamenti, banca e movimenti di denaro
              </p>
              <p className="mt-0.5 text-sm text-red-800/80 dark:text-red-300/80">
                Esclusi per progettazione. L’avatar non può mai autorizzare acquisti, bonifici o transazioni.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800 dark:text-red-300 whitespace-nowrap shrink-0">
            <Lock className="h-4 w-4" />
            <span>Sempre bloccato</span>
          </div>
        </div>
      </div>
    </div>
  );
}
