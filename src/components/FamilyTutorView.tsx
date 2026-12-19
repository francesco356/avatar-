import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Crosshair,
  LifeBuoy,
  RefreshCw,
  Send,
  Shield,
  Smartphone,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  AccessibilityProfilePreset,
  AutonomyMode,
  ChildControlSettings,
  FamilyState,
  ProfileType,
} from '../types';
import { ACCESSIBILITY_PRESET_LABELS, ANDROID_NATIVE_CHECKLIST } from '../data/catalog';

interface FamilyTutorViewProps {
  familyState: FamilyState;
  userName: string;
  profileType: ProfileType;
  avatarName: string;
  childControls: ChildControlSettings;
  onUpdateChildControls: (patch: Partial<ChildControlSettings>) => void;
  onChangeProfileType: (type: ProfileType) => void;
  onRequestRemoteApproval: (actionLabel: string, details: string) => void;
  onResolveRequest: (id: string, status: 'approved' | 'denied') => void;
  onResolveSos: (id: string) => void;
  onToggleLiveHelp: (active: boolean, note?: string) => void;
  onSendMessage: (sender: 'tutor' | 'user', text: string) => void;
  onRegenerateCode: () => void;
  onSpeakMessage: (text: string) => void;
  onSetRemotePointer: (x: number, y: number, label: string) => void;
  onClearRemotePointer: () => void;
  onAddDelegate: (
    name: string,
    relation: string,
    accessLevel: 'completo' | 'solo_aiuto' | 'solo_promemoria',
    expiresLabel: string
  ) => void;
  onToggleDelegate: (id: string, active: boolean) => void;
  canModifySystem: boolean;
  isMinorLocked: boolean;
  primaryAdminName: string;
  onRequestAdminUnlock: (actionLabel: string) => void;
  autonomyMode: AutonomyMode;
  onChangeAutonomyMode: (mode: AutonomyMode) => void;
  privacyShieldEnabled: boolean;
  onTogglePrivacyShield: () => void;
  accessibilityPreset: AccessibilityProfilePreset;
  onApplyAccessibilityPreset: (preset: AccessibilityProfilePreset) => void;
  screenContextSummary: string;
  onSendRemoteAvatarCommand: (cmd: string) => void;
}

export function FamilyTutorView({
  familyState,
  userName,
  profileType,
  avatarName,
  childControls,
  onUpdateChildControls,
  onChangeProfileType,
  onRequestRemoteApproval,
  onResolveRequest,
  onResolveSos,
  onToggleLiveHelp,
  onSendMessage,
  onRegenerateCode,
  onSpeakMessage,
  onSetRemotePointer,
  onClearRemotePointer,
  onAddDelegate,
  onToggleDelegate,
  canModifySystem,
  isMinorLocked,
  primaryAdminName,
  onRequestAdminUnlock,
  autonomyMode,
  onChangeAutonomyMode,
  privacyShieldEnabled,
  onTogglePrivacyShield,
  accessibilityPreset,
  onApplyAccessibilityPreset,
  screenContextSummary,
  onSendRemoteAvatarCommand,
}: FamilyTutorViewProps) {
  const [subTab, setSubTab] = useState<'tutor' | 'kids' | 'roles'>('tutor');
  const [roleView, setRoleView] = useState<'user' | 'tutor'>('user');
  const [chatText, setChatText] = useState('');
  const [demoActionText, setDemoActionText] = useState(
    'Aprire impostazioni luminosità e volume'
  );
  const [pointerLabel, setPointerLabel] = useState('Tocca qui');

  // Add delegate form
  const [delName, setDelName] = useState('');
  const [delRel, setDelRel] = useState('');
  const [delAccess, setDelAccess] = useState<'completo' | 'solo_aiuto' | 'solo_promemoria'>(
    'solo_aiuto'
  );
  const [delExpiry, setDelExpiry] = useState('Scadenza 30 giorni');

  const activeSos = (familyState.sosAlerts ?? []).filter((a) => !a.resolved);
  const delegates = familyState.delegates ?? [];

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendMessage(roleView, chatText.trim());
    setChatText('');
  };

  const handleMirrorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onSetRemotePointer(x, y, pointerLabel.trim() || 'Tocca qui');
  };

  const handleDelegateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifySystem) {
      onRequestAdminUnlock('Aggiungere un familiare o tutore autorizzato');
      return;
    }
    if (!delName.trim()) return;
    onAddDelegate(
      delName.trim(),
      delRel.trim() || 'Familiare autorizzato',
      delAccess,
      delExpiry
    );
    setDelName('');
    setDelRel('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-accent">
            Doppia autenticazione, tutela bambini e aiuto a distanza
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-white text-balance">
            Controllo famiglia e tutore in tempo reale
          </h1>
          <p className="mt-3 text-base text-stone-600 dark:text-stone-300 leading-relaxed">
            Gestisci emergenze SOS, fasce orarie per minorenni, guida visiva remota sullo schermo e permessi con scadenza per i familiari autorizzati.
          </p>
        </div>

        {/* Clean sub-navigation */}
        <div className="inline-flex p-1 rounded-2xl bg-stone-200/80 dark:bg-white/10 shrink-0 self-start">
          {(
            [
              { id: 'tutor', label: 'Tutore e SOS' },
              { id: 'kids', label: 'Bambini e orari' },
              { id: 'roles', label: 'Ruoli e Android' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                subTab === item.id
                  ? 'bg-white dark:bg-[#23272F] text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Lock Notice when Minor or Locked */}
      {!canModifySystem && (
        <div className="rounded-3xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-amber-950 dark:text-amber-100">
              {isMinorLocked
                ? 'Profilo minorenne — Controlli parentali e ruoli protetti'
                : 'Controlli parentali protetti dall’amministratore principale'}
            </p>
            <p className="text-sm text-amber-900/90 dark:text-amber-200/90 mt-0.5">
              Solo {primaryAdminName} può cambiare orari, profili, codici di abbinamento o tutori autorizzati.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRequestAdminUnlock('Modificare controlli famiglia e ruoli')}
            className="min-h-[42px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Sblocca con PIN
          </button>
        </div>
      )}

      {/* Urgent SOS Alerts Banner */}
      {activeSos.length > 0 && (
        <div className="space-y-3">
          {activeSos.map((alert) => (
            <div
              key={alert.id}
              className="rounded-3xl border border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 text-red-700 dark:text-red-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-lg font-semibold text-red-950 dark:text-red-100">
                    Allarme SOS attivo — {alert.userName} ({alert.time})
                  </p>
                  <p className="text-sm text-red-900 dark:text-red-200 mt-0.5">
                    {alert.coordsLabel} · {alert.note}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onResolveSos(alert.id)}
                className="min-h-[44px] rounded-xl bg-red-700 hover:bg-red-800 text-white px-5 text-sm font-semibold whitespace-nowrap shrink-0"
              >
                Preso in carico
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'tutor' && (
        <>
          {/* Interactive Role Switcher */}
          <div className="inline-flex p-1 rounded-2xl bg-stone-200/80 dark:bg-white/10">
            <button
              type="button"
              onClick={() => setRoleView('user')}
              className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                roleView === 'user'
                  ? 'bg-white dark:bg-[#23272F] text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Telefono di {userName.split(' ')[0]}
            </button>
            <button
              type="button"
              onClick={() => setRoleView('tutor')}
              className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                roleView === 'tutor'
                  ? 'bg-white dark:bg-[#23272F] text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Pannello Genitore / Tutore
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6">
              <div className="flex items-center gap-2.5 text-stone-900 dark:text-white font-semibold">
                <Users className="h-5 w-5 text-accent" />
                <span>Modalità di protezione</span>
              </div>
              <div className="mt-4 space-y-2">
                {(
                  [
                    {
                      id: 'senior',
                      title: 'Anziano con tutore',
                      desc: 'Aiuto remoto rapido se ti blocchi',
                    },
                    {
                      id: 'minor',
                      title: 'Minorenne con genitore',
                      desc: 'Doppia autorizzazione online',
                    },
                    {
                      id: 'adult',
                      title: 'Gestore autonomo',
                      desc: 'Nessun controllo esterno obbligatorio',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeProfileType(opt.id)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                      profileType === opt.id
                        ? 'border-teal-600 bg-accent-soft'
                        : 'border-stone-200 dark:border-white/10 hover:bg-stone-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <p className="text-sm font-semibold text-stone-900 dark:text-white">
                      {opt.title}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-stone-900 dark:text-white font-semibold">
                  <Shield className="h-5 w-5 text-accent" />
                  <span>Codice abbinamento</span>
                </div>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
                  Collega il telefono del genitore o tutore in tempo reale.
                </p>
                <div className="mt-5 rounded-2xl bg-stone-100 dark:bg-[#121417] border border-stone-200 dark:border-white/10 py-4 px-5 text-center">
                  <p className="font-mono text-3xl font-bold tracking-widest text-stone-900 dark:text-white tabular-nums">
                    {familyState.pairingCode}
                  </p>
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    {familyState.tutorName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRegenerateCode}
                className="mt-4 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Nuovo codice</span>
              </button>
            </div>

            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-stone-900 dark:text-white font-semibold">
                  <LifeBuoy className="h-5 w-5 text-accent" />
                  <span>Aiuto dal vivo</span>
                </div>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {familyState.liveHelpActive
                    ? 'Sessione attiva: il tutore può indicare dove toccare e inviare istruzioni vocali.'
                    : 'Avvisa subito la persona autorizzata se ti blocchi su una schermata.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onToggleLiveHelp(
                    !familyState.liveHelpActive,
                    !familyState.liveHelpActive
                      ? 'Mi sono bloccato su una schermata, puoi guidarmi?'
                      : 'Grazie, ora riesco a proseguire!'
                  )
                }
                className={`mt-5 min-h-[50px] w-full rounded-2xl px-4 text-sm font-semibold transition-colors ${
                  familyState.liveHelpActive
                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                    : 'bg-accent'
                }`}
              >
                {familyState.liveHelpActive
                  ? 'Termina aiuto dal vivo'
                  : 'Chiedi aiuto al tutore'}
              </button>
            </div>
          </div>

          {/* Guided Screen Sharing Pointer (Tutor draws circle/arrow on user screen!) */}
          {roleView === 'tutor' && (
            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                    <Crosshair className="h-5 w-5 text-accent" />
                    <span>Guida visiva remota sullo schermo</span>
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">
                    Tocca un punto del riquadro qui sotto: apparirà un cerchio luminoso “{pointerLabel || 'Tocca qui'}” direttamente sullo schermo dell’avatar di {userName}.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={pointerLabel}
                    onChange={(e) => setPointerLabel(e.target.value)}
                    placeholder="Testo indicatore"
                    className="min-h-[40px] w-36 rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-xs"
                  />
                  {familyState.remotePointer && (
                    <button
                      type="button"
                      onClick={onClearRemotePointer}
                      className="min-h-[40px] rounded-xl border border-stone-300 dark:border-white/20 px-3 text-xs font-semibold"
                    >
                      Rimuovi
                    </button>
                  )}
                </div>
              </div>

              <div
                onClick={handleMirrorClick}
                className="relative h-48 w-full max-w-2xl cursor-crosshair rounded-2xl border-2 border-dashed border-stone-300 dark:border-white/20 bg-stone-100 dark:bg-[#121417] overflow-hidden flex items-center justify-center text-sm text-stone-500 dark:text-stone-400 select-none"
              >
                <span>Clicca dove vuoi guidare {userName} (es. centro per l’avatar, destra per le app)</span>
                {familyState.remotePointer && (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full bg-amber-500 text-stone-950 px-3 py-1 text-xs font-bold shadow-lg"
                    style={{
                      left: `${familyState.remotePointer.x}%`,
                      top: `${familyState.remotePointer.y}%`,
                    }}
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>{familyState.remotePointer.label}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Approval Queue & Guidance Messages */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6">
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                {roleView === 'user'
                  ? 'Invia richiesta al genitore / tutore'
                  : 'Richieste in attesa di approvazione'}
              </h2>

              {roleView === 'user' && (
                <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={demoActionText}
                    onChange={(e) => setDemoActionText(e.target.value)}
                    className="min-h-[46px] flex-1 rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-sm text-stone-900 dark:text-white focus:border-teal-600 focus:outline-none"
                    placeholder="Descrivi l’azione da autorizzare..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!demoActionText.trim()) return;
                      onRequestRemoteApproval(
                        demoActionText.trim(),
                        `Richiesta inviata dal profilo ${profileType === 'minor' ? 'minorenne' : 'anziano'}.`
                      );
                    }}
                    className="min-h-[46px] rounded-xl bg-accent px-4 text-sm font-semibold whitespace-nowrap"
                  >
                    Invia richiesta
                  </button>
                </div>
              )}

              <div className="mt-5 divide-y divide-stone-200 dark:divide-white/10">
                {familyState.requests.map((req) => (
                  <div key={req.id} className="py-4 first:pt-0 last:pb-0">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      {req.actionLabel}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      {req.userName} ·{' '}
                      {req.status === 'pending'
                        ? 'In attesa'
                        : req.status === 'approved'
                        ? 'Approvata'
                        : 'Rifiutata'}
                    </p>
                    {req.details && (
                      <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
                        {req.details}
                      </p>
                    )}

                    {roleView === 'tutor' && req.status === 'pending' && (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onResolveRequest(req.id, 'approved')}
                          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 text-sm font-semibold hover:bg-emerald-800"
                        >
                          <Check className="h-4 w-4" />
                          <span>Autorizza</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onResolveRequest(req.id, 'denied')}
                          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 px-4 text-sm font-semibold"
                        >
                          <X className="h-4 w-4" />
                          <span>Nega</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 flex flex-col">
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                Messaggi guida tra dispositivi
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                I messaggi del tutore vengono letti ad alta voce da {avatarName}.
              </p>

              <div className="mt-4 flex-1 space-y-3 max-h-[280px] overflow-y-auto pr-1">
                {familyState.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-3.5 text-sm ${
                      msg.sender === 'tutor'
                        ? 'bg-accent-soft text-stone-900 dark:text-white'
                        : 'bg-stone-100 dark:bg-white/5 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold">
                        {msg.sender === 'tutor' ? familyState.tutorName : userName}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSpeakMessage(msg.text)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Ascolta</span>
                      </button>
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={
                    roleView === 'tutor'
                      ? `Invia istruzioni vocali a ${userName}…`
                      : 'Scrivi un messaggio al tuo tutore…'
                  }
                  className="min-h-[46px] flex-1 min-w-0 rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-sm text-stone-900 dark:text-white focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatText.trim()}
                  className="min-h-[46px] inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-4 text-sm font-semibold disabled:opacity-40 whitespace-nowrap"
                >
                  <Send className="h-4 w-4" />
                  <span>Invia</span>
                </button>
              </form>
            </div>
          </div>

          {/* Tutor Remote Tele-Assistance & Accessibility Profile Selector */}
          <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                  Tele-assistenza sicura e Profili di accessibilità
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Stato schermo (filtrato dallo Scudo Privacy): {screenContextSummary}
                </p>
              </div>
              <span className="text-xs font-semibold text-accent shrink-0">
                Profilo: {ACCESSIBILITY_PRESET_LABELS[accessibilityPreset].label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['standard', 'motor', 'visual', 'hearing', 'cognitive'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onApplyAccessibilityPreset(preset)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    accessibilityPreset === preset
                      ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {ACCESSIBILITY_PRESET_LABELS[preset].label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => onSendRemoteAvatarCommand('Chiudi tutto')}
                className="min-h-[42px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-3.5 text-xs font-semibold"
              >
                Invia: Chiudi tutto e calma
              </button>
              <button
                type="button"
                onClick={() => onSendRemoteAvatarCommand('Chiama mia figlia su WhatsApp')}
                className="min-h-[42px] rounded-xl bg-emerald-700 text-white px-3.5 text-xs font-semibold"
              >
                Invia: Apri WhatsApp Elena
              </button>
              <button
                type="button"
                onClick={() => onSendRemoteAvatarCommand('__READ_SCREEN__')}
                className="min-h-[42px] rounded-xl border border-stone-300 dark:border-white/20 px-3.5 text-xs font-semibold text-stone-800 dark:text-stone-100"
              >
                Invia: Riassumi schermo a voce
              </button>
            </div>
          </div>
        </>
      )}

      {subTab === 'kids' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                  Fasce orarie e modalità Studio
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">
                  Regola quando e come il bambino può usare il telefono con l’avatar.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={childControls.enabled}
                onClick={() => onUpdateChildControls({ enabled: !childControls.enabled })}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  childControls.enabled ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    childControls.enabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  Inizio utilizzo
                </span>
                <input
                  type="time"
                  value={childControls.allowedStart}
                  onChange={(e) => onUpdateChildControls({ allowedStart: e.target.value })}
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 font-mono text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  Spegnimento serale
                </span>
                <input
                  type="time"
                  value={childControls.allowedEnd}
                  onChange={(e) => onUpdateChildControls({ allowedEnd: e.target.value })}
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 font-mono text-sm"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="font-medium text-stone-700 dark:text-stone-300">
                  Tempo massimo giornaliero
                </span>
                <span className="font-mono font-semibold text-accent tabular-nums">
                  {childControls.dailyLimitMinutes} min
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={240}
                step={15}
                value={childControls.dailyLimitMinutes}
                onChange={(e) =>
                  onUpdateChildControls({ dailyLimitMinutes: parseInt(e.target.value, 10) })
                }
                className="w-full accent-teal-600"
              />
            </div>

            <div className="pt-2 border-t border-stone-200 dark:border-white/10 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-stone-900 dark:text-white">
                  Modalità Studio attiva
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Consente solo app scolastiche, lettura e aiuto compiti.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={childControls.studyMode}
                onClick={() => onUpdateChildControls({ studyMode: !childControls.studyMode })}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  childControls.studyMode ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    childControls.studyMode ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                  Filtro contenuti per età
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(['6-9', '10-13', '14-17'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onUpdateChildControls({ ageTier: tier })}
                      className={`min-h-[44px] rounded-xl border text-sm font-semibold ${
                        childControls.ageTier === tier
                          ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                          : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {tier} anni
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-stone-200 dark:border-white/10 pt-4">
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white">
                    Blocco acquisti in-app e pubblicità
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Sempre protetto insieme al blocco permanente dei pagamenti.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={childControls.blockInAppPurchases}
                  onClick={() =>
                    onUpdateChildControls({
                      blockInAppPurchases: !childControls.blockInAppPurchases,
                    })
                  }
                  className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    childControls.blockInAppPurchases
                      ? 'bg-teal-600'
                      : 'bg-stone-300 dark:bg-stone-700'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      childControls.blockInAppPurchases ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="border-t border-stone-200 dark:border-white/10 pt-4 space-y-2.5">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Autonomia dell’avatar sullo schermo
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'guide', label: 'Solo guida visiva' },
                      { id: 'confirm', label: 'Conferma e agisci' },
                      { id: 'auto', label: 'Auto guidata' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeAutonomyMode(opt.id)}
                      className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold transition-colors ${
                        autonomyMode === opt.id
                          ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                          : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-stone-200 dark:border-white/10 pt-4">
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white">
                    Scudo Privacy lettura schermo
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Oscura password, codici OTP e IBAN prima di ogni lettura AI.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={privacyShieldEnabled}
                  onClick={onTogglePrivacyShield}
                  className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    privacyShieldEnabled ? 'bg-teal-600' : 'bg-stone-300 dark:bg-stone-700'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      privacyShieldEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onRequestRemoteApproval(
                  'Richiesta 15 minuti extra di utilizzo',
                  `Fascia attuale ${childControls.allowedStart}–${childControls.allowedEnd}, limite ${childControls.dailyLimitMinutes} min.`
                );
                setSubTab('tutor');
              }}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold"
            >
              <Clock className="h-4 w-4" />
              <span>Chiedi 15 minuti extra al genitore</span>
            </button>
          </div>

          <div className="lg:col-span-2 rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
                App che l’avatar può aprire da remoto
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">
                Decidi quali applicazioni sono consentite al profilo attuale. Le app bancarie e i pagamenti restano sempre bloccati.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {(
                [
                  { id: 'files', label: 'File' },
                  { id: 'mail', label: 'Posta' },
                  { id: 'calendar', label: 'Calendario' },
                  { id: 'browser', label: 'Browser' },
                  { id: 'whatsapp', label: 'WhatsApp' },
                  { id: 'youtube', label: 'YouTube' },
                ] as const
              ).map((app) => {
                const enabled = childControls.allowedApps?.[app.id] ?? true;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() =>
                      onUpdateChildControls({
                        allowedApps: {
                          ...childControls.allowedApps,
                          [app.id]: !enabled,
                        },
                      })
                    }
                    className={`min-h-[52px] rounded-2xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      enabled
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                        : 'border-stone-200 dark:border-white/10 bg-stone-100 dark:bg-white/5 text-stone-500 dark:text-stone-400 line-through'
                    }`}
                  >
                    {app.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Authorized Delegates with Expiry */}
          <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-accent" />
                <span>Familiari e tutori autorizzati</span>
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
                Assegna livelli di permesso diversi con scadenza e revoca in un tocco.
              </p>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-white/10">
              {delegates.map((del) => (
                <div
                  key={del.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">
                      {del.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {del.relation} ·{' '}
                      {del.accessLevel === 'completo'
                        ? 'Accesso completo'
                        : del.accessLevel === 'solo_aiuto'
                        ? 'Solo aiuto remoto'
                        : 'Solo promemoria'}{' '}
                      · {del.expiresLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleDelegate(del.id, !del.active)}
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap ${
                      del.active
                        ? 'border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300'
                        : 'bg-accent'
                    }`}
                  >
                    {del.active ? 'Revoca' : 'Riattiva'}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleDelegateSubmit}
              className="pt-4 border-t border-stone-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <input
                type="text"
                value={delName}
                onChange={(e) => setDelName(e.target.value)}
                placeholder="Nome (es. Giulia)"
                className="min-h-[42px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
              />
              <input
                type="text"
                value={delRel}
                onChange={(e) => setDelRel(e.target.value)}
                placeholder="Relazione (es. Badante)"
                className="min-h-[42px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
              />
              <select
                value={delAccess}
                onChange={(e) =>
                  setDelAccess(e.target.value as 'completo' | 'solo_aiuto' | 'solo_promemoria')
                }
                className="min-h-[42px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
              >
                <option value="completo">Accesso completo</option>
                <option value="solo_aiuto">Solo aiuto remoto</option>
                <option value="solo_promemoria">Solo promemoria</option>
              </select>
              <select
                value={delExpiry}
                onChange={(e) => setDelExpiry(e.target.value)}
                className="min-h-[42px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3 text-sm"
              >
                <option value="Scadenza 7 giorni">Scadenza 7 giorni</option>
                <option value="Scadenza 30 giorni">Scadenza 30 giorni</option>
                <option value="Permanente fino a revoca">Permanente fino a revoca</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-sm font-semibold"
              >
                Aggiungi familiare autorizzato
              </button>
            </form>
          </div>

          {/* Native Android Architecture Roadmap */}
          <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-accent" />
                <span>Pronto per l’app Android nativa</span>
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 mt-1">
                Riepilogo dei moduli nativi previsti per portare AmicoVivo direttamente sopra tutto il sistema Android.
              </p>
            </div>
            <ul className="divide-y divide-stone-200 dark:divide-white/10">
              {ANDROID_NATIVE_CHECKLIST.map((item) => (
                <li key={item.title} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 mt-0.5 leading-relaxed">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
