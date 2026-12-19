import React, { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Phone,
  Pill,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  AntiMistakeSettings,
  MedicationReminder,
  QuickContact,
  ScamCheckResult,
} from '../types';
import { SCAM_SAMPLE_MESSAGES } from '../data/catalog';

export type CareTab = 'scam' | 'meds' | 'contacts' | 'locks';

interface ElderlyCarePanelProps {
  open: boolean;
  initialTab: CareTab;
  initialScamText?: string;
  avatarName: string;
  medications: MedicationReminder[];
  contacts: QuickContact[];
  antiMistake: AntiMistakeSettings;
  onClose: () => void;
  onSpeakText: (text: string) => void;
  onAlertTutor: (label: string, details: string) => void;
  onToggleMedicationTaken: (id: string) => void;
  onAddMedication: (med: Omit<MedicationReminder, 'id' | 'takenToday' | 'enabled'>) => void;
  onDeleteMedication: (id: string) => void;
  onSimulateMedicationAlarm: (med: MedicationReminder) => void;
  onCallContact: (contact: QuickContact) => void;
  onAddContact: (name: string, role: string, phone: string) => void;
  onDeleteContact: (id: string) => void;
  onToggleAntiMistake: (key: keyof AntiMistakeSettings, nextVal: boolean) => void;
  canModifySystem: boolean;
  onRequestAdminUnlock: (actionLabel: string) => void;
}

export function ElderlyCarePanel({
  open,
  initialTab,
  initialScamText = '',
  avatarName,
  medications,
  contacts,
  antiMistake,
  onClose,
  onSpeakText,
  onAlertTutor,
  onToggleMedicationTaken,
  onAddMedication,
  onDeleteMedication,
  onSimulateMedicationAlarm,
  onCallContact,
  onAddContact,
  onDeleteContact,
  onToggleAntiMistake,
  canModifySystem,
  onRequestAdminUnlock,
}: ElderlyCarePanelProps) {
  const [tab, setTab] = useState<CareTab>(initialTab);
  const [scamInput, setScamInput] = useState(initialScamText);
  const [scamLoading, setScamLoading] = useState(false);
  const [scamError, setScamError] = useState('');
  const [scamResult, setScamResult] = useState<ScamCheckResult | null>(null);

  // Add med form
  const [medName, setMedName] = useState('');
  const [medTime, setMedTime] = useState('12:00');
  const [medDose, setMedDose] = useState('');

  // Add contact form
  const [ctName, setCtName] = useState('');
  const [ctRole, setCtRole] = useState('');
  const [ctPhone, setCtPhone] = useState('');

  // Sync incoming initial tab/text when modal opens
  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      if (initialScamText) {
        setScamInput(initialScamText);
        setScamResult(null);
      }
    }
  }, [open, initialTab, initialScamText]);

  if (!open) return null;

  const runScamCheck = async (overrideText?: string) => {
    const text = (overrideText ?? scamInput).trim();
    if (!text) return;
    if (overrideText) setScamInput(overrideText);
    setScamLoading(true);
    setScamError('');
    setScamResult(null);
    try {
      const res = await fetch('/api/assistant/scam-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScamError(data.error || 'Impossibile controllare il messaggio.');
        return;
      }
      const parsed = data as ScamCheckResult;
      setScamResult(parsed);
      onSpeakText(`${parsed.verdict}. ${parsed.explanation} ${parsed.recommendedAction}`);
    } catch {
      setScamError('Errore di rete durante il controllo anti-truffa.');
    } finally {
      setScamLoading(false);
    }
  };

  const handleAddMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    onAddMedication({
      name: medName.trim(),
      time: medTime || '12:00',
      dosage: medDose.trim() || '1 dose',
      note: 'Promemoria giornaliero',
    });
    setMedName('');
    setMedDose('');
  };

  const handleAddCt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctName.trim() || !ctPhone.trim()) return;
    onAddContact(ctName.trim(), ctRole.trim() || 'Familiare', ctPhone.trim());
    setCtName('');
    setCtRole('');
    setCtPhone('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="care-panel-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-white/10 bg-[#F7F7F5] dark:bg-[#171A1F] text-stone-900 dark:text-stone-100 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 py-4 border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23]">
          <div>
            <p className="text-xs font-medium text-accent">
              Sicurezza quotidiana e cura per anziani
            </p>
            <h2
              id="care-panel-title"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight"
            >
              Centro Sicurezza e Aiuto Rapido
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-white/10"
            aria-label="Chiudi centro sicurezza"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 sm:px-7 pt-4 bg-white dark:bg-[#1B1E23] border-b border-stone-200 dark:border-white/10">
          <div className="flex flex-wrap gap-2 pb-3">
            {(
              [
                { id: 'scam', label: 'Scudo anti-truffa', icon: <ShieldAlert className="h-4 w-4" /> },
                { id: 'meds', label: 'Farmaci e visite', icon: <Pill className="h-4 w-4" /> },
                { id: 'contacts', label: 'Chiamate con foto', icon: <Phone className="h-4 w-4" /> },
                { id: 'locks', label: 'Blocco errori', icon: <Lock className="h-4 w-4" /> },
              ] as Array<{ id: CareTab; label: string; icon: React.ReactNode }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-accent'
                    : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-7 space-y-6">
          {tab === 'scam' && (
            <div className="space-y-5">
              <div>
                <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
                  Incolla un SMS, un’email o un link sospetto: {avatarName} lo legge con attenzione e ti dice subito a voce se è sicuro oppure un tentativo di truffa.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {SCAM_SAMPLE_MESSAGES.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => runScamCheck(sample.text)}
                      disabled={scamLoading}
                      className="min-h-[38px] rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#1B1E23] px-3.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-teal-600"
                    >
                      Prova: {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={4}
                value={scamInput}
                onChange={(e) => setScamInput(e.target.value)}
                placeholder="Incolla qui il testo dell'SMS o dell'email ricevuta..."
                className="w-full rounded-2xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#1B1E23] p-4 text-base text-stone-900 dark:text-white placeholder:text-stone-500 focus:border-teal-600 focus:outline-none"
              />

              <button
                type="button"
                onClick={() => runScamCheck()}
                disabled={scamLoading || !scamInput.trim()}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold disabled:opacity-50"
              >
                {scamLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                <span>{scamLoading ? 'Analizzo il messaggio…' : 'Controlla se è una truffa'}</span>
              </button>

              {scamError && (
                <p className="text-sm font-medium text-red-700 dark:text-red-300">{scamError}</p>
              )}

              {scamResult && (
                <div
                  className={`rounded-3xl border p-5 sm:p-6 ${
                    scamResult.riskLevel === 'pericolo'
                      ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-100'
                      : scamResult.riskLevel === 'attenzione'
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                      : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {scamResult.riskLevel === 'pericolo' ? (
                      <AlertTriangle className="h-6 w-6 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
                    ) : scamResult.riskLevel === 'attenzione' ? (
                      <ShieldAlert className="h-6 w-6 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
                    ) : (
                      <CheckCircle2 className="h-6 w-6 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-300" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                        Livello di rischio: {scamResult.riskLevel}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold">
                        {scamResult.verdict}
                      </h3>
                      <p className="mt-1.5 text-base leading-relaxed">{scamResult.explanation}</p>

                      {scamResult.redFlags.length > 0 && (
                        <ul className="mt-3 list-disc list-inside text-sm space-y-1">
                          {scamResult.redFlags.map((flag, idx) => (
                            <li key={idx}>{flag}</li>
                          ))}
                        </ul>
                      )}

                      <p className="mt-3 text-sm font-semibold">
                        Cosa fare: {scamResult.recommendedAction}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onSpeakText(
                              `${scamResult.verdict}. ${scamResult.explanation} ${scamResult.recommendedAction}`
                            )
                          }
                          className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#1B1E23] text-stone-900 dark:text-white border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>Riascolta</span>
                        </button>
                        {scamResult.shouldAlertTutor && (
                          <button
                            type="button"
                            onClick={() => {
                              onAlertTutor(
                                'Segnalazione messaggio sospetto',
                                `Lo scudo anti-truffa ha rilevato un rischio: "${scamInput.slice(0, 140)}"`
                              );
                            }}
                            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-red-700 text-white px-4 text-sm font-semibold hover:bg-red-800"
                          >
                            <span>Avvisa il tutore</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'meds' && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] divide-y divide-stone-200 dark:divide-white/10">
                {medications.map((med) => (
                  <div
                    key={med.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <span className="font-mono text-xl font-bold text-accent tabular-nums min-w-[66px]">
                        {med.time}
                      </span>
                      <div>
                        <p className={`text-base font-semibold ${med.takenToday ? 'line-through text-stone-400' : 'text-stone-900 dark:text-white'}`}>
                          {med.name}
                        </p>
                        <p className="text-sm text-stone-600 dark:text-stone-300">
                          {med.dosage} · {med.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSimulateMedicationAlarm(med)}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-white/20 px-3 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10"
                      >
                        <BellRing className="h-4 w-4 text-accent" />
                        <span>Suona ora</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleMedicationTaken(med.id)}
                        className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap ${
                          med.takenToday
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-accent'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        <span>{med.takenToday ? 'Presa oggi' : 'Segna presa'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteMedication(med.id)}
                        className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                        aria-label={`Elimina ${med.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddMed}
                className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <label className="sm:col-span-5 block">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">Nome farmaco o visita</span>
                  <input
                    type="text"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="Es. Gocce occhi"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
                  />
                </label>
                <label className="sm:col-span-2 block">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">Ora</span>
                  <input
                    type="time"
                    value={medTime}
                    onChange={(e) => setMedTime(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-2.5 text-sm font-mono"
                  />
                </label>
                <label className="sm:col-span-3 block">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">Dose</span>
                  <input
                    type="text"
                    value={medDose}
                    onChange={(e) => setMedDose(e.target.value)}
                    placeholder="Es. 1 compressa"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  <span>Aggiungi</span>
                </button>
              </form>
            </div>
          )}

          {tab === 'contacts' && (
            <div className="space-y-5">
              <p className="text-sm text-stone-600 dark:text-stone-300">
                Tocca un volto per avviare subito la chiamata guidata oppure dì a voce: “{avatarName}, chiama Marco”.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {contacts.map((ct) => (
                  <div
                    key={ct.id}
                    className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white font-display text-2xl font-bold ${ct.color}`}>
                        {ct.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold text-stone-900 dark:text-white truncate">
                          {ct.name}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400 truncate">{ct.role}</p>
                        <p className="font-mono text-xs text-stone-600 dark:text-stone-300 mt-0.5 tabular-nums">
                          {ct.phone}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCallContact(ct)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold whitespace-nowrap"
                      >
                        <Phone className="h-4 w-4" />
                        <span>Chiama</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteContact(ct.id)}
                        className="text-xs text-stone-400 hover:text-red-700"
                      >
                        Rimuovi
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddCt}
                className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <label className="sm:col-span-3 block">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">Nome</span>
                  <input
                    type="text"
                    value={ctName}
                    onChange={(e) => setCtName(e.target.value)}
                    placeholder="Es. Laura"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
                  />
                </label>
                <label className="sm:col-span-4 block">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">Ruolo</span>
                  <input
                    type="text"
                    value={ctRole}
                    onChange={(e) => setCtRole(e.target.value)}
                    placeholder="Es. Vicina di casa"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
                  />
                </label>
                <label className="sm:col-span-3 block">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">Telefono</span>
                  <input
                    type="tel"
                    value={ctPhone}
                    onChange={(e) => setCtPhone(e.target.value)}
                    placeholder="+39 ..."
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[44px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-sm font-semibold"
                >
                  Salva
                </button>
              </form>
            </div>
          )}

          {tab === 'locks' && (
            <div className="space-y-4">
              {!canModifySystem && (
                <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm text-amber-950 dark:text-amber-100">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>Blocco errori protetto dall’amministratore principale.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRequestAdminUnlock('Modificare i blocchi anti-errore')}
                    className="min-h-[38px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-3.5 text-xs font-semibold whitespace-nowrap"
                  >
                    Sblocca PIN
                  </button>
                </div>
              )}
              <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] divide-y divide-stone-200 dark:divide-white/10">
                {(
                  [
                    {
                      key: 'lockUninstall',
                      title: 'Impedisci disinstallazione accidentale delle app',
                      desc: 'Protegge app importanti come AmicoVivo, Telefono e Posta da tocchi involontari.',
                    },
                    {
                      key: 'lockWifiToggle',
                      title: 'Impedisci spegnimento Wi-Fi e dati mobili',
                      desc: 'Mantiene sempre attivo il collegamento con il familiare o tutore autorizzato.',
                    },
                    {
                      key: 'lockVolumeMute',
                      title: 'Proteggi volume suoneria e voce',
                      desc: 'Evita che il telefono finisca silenzioso per sbaglio.',
                    },
                    {
                      key: 'autoReadNotifications',
                      title: 'Lettura automatica delle notifiche importanti',
                      desc: `${avatarName} legge ad alta voce messaggi dai familiari, promemoria medici e avvisi urgenti.`,
                    },
                  ] as Array<{ key: keyof AntiMistakeSettings; title: string; desc: string }>
                ).map((item) => {
                  const enabled = antiMistake[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-base font-semibold text-stone-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => {
                          if (!canModifySystem) {
                            onRequestAdminUnlock(`Cambiare "${item.title}"`);
                            return;
                          }
                          onToggleAntiMistake(item.key, !enabled);
                        }}
                        className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                          enabled ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'
                        } ${!canModifySystem ? 'opacity-60' : ''}`}
                      >
                        <span
                          className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                            enabled ? 'translate-x-7' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
