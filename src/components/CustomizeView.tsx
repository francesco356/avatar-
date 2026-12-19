import React, { useRef, useState } from 'react';
import { Check, Cloud, Cpu, Loader2, Lock, Unlock, Upload, Volume2 } from 'lucide-react';
import {
  AccentColor,
  AiEngineMode,
  AppSettings,
  AvatarId,
  AvatarSize,
  FontScale,
  GeneratedAsset,
  StageBackground,
} from '../types';
import { AVATAR_CATALOG, BACKGROUND_CATALOG } from '../data/catalog';
import { detectDeviceLocalAi } from '../utils/localAi';
import { VoiceCreatorSection } from './VoiceCreatorSection';

interface CustomizeViewProps {
  settings: AppSettings;
  italianVoices: SpeechSynthesisVoice[];
  isProcessingAi: boolean;
  aiError: string;
  canModifySystem: boolean;
  canCreateCreative: boolean;
  isMinorLocked: boolean;
  primaryAdminName: string;
  adminUnlocked: boolean;
  savedAssets: GeneratedAsset[];
  onSaveAsset: (asset: GeneratedAsset) => void;
  onDeleteAsset: (id: string) => void;
  onApplyAsset: (asset: GeneratedAsset) => void;
  onSpeakText: (text: string) => void;
  onRequestAdminUnlock: (actionLabel: string) => void;
  onLockAdminNow: () => void;
  onUpdateDirect: (partial: Partial<AppSettings>, consentLabel?: string) => void;
  onUploadCustomPhoto: (dataUrl: string) => void;
  onUploadCustomBackground: (dataUrl: string) => void;
  onSubmitAiModification: (prompt: string) => void;
  onPreviewVoice: () => void;
}

const EXAMPLE_REQUESTS = [
  'Rendi il testo molto grande e rallenta la voce',
  'Passa al tema scuro e usa l’orsetto pupazzo',
  'Metti l’avatar più grande e chiamalo Fido',
  'Usa il colore ambra e torna al tema chiaro',
];

export function CustomizeView({
  settings,
  italianVoices,
  isProcessingAi,
  aiError,
  canModifySystem,
  canCreateCreative,
  isMinorLocked,
  primaryAdminName,
  adminUnlocked,
  savedAssets,
  onSaveAsset,
  onDeleteAsset,
  onApplyAsset,
  onSpeakText,
  onRequestAdminUnlock,
  onLockAdminNow,
  onUpdateDirect,
  onUploadCustomPhoto,
  onUploadCustomBackground,
  onSubmitAiModification,
  onPreviewVoice,
}: CustomizeViewProps) {
  const [aiPrompt, setAiPrompt] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const guardSystem = (actionLabel: string, fn: () => void) => {
    if (!canModifySystem) {
      onRequestAdminUnlock(actionLabel);
      return;
    }
    fn();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || isProcessingAi) return;
    if (!canModifySystem) {
      onRequestAdminUnlock('Modifica di sistema richiesta all’avatar');
      return;
    }
    onSubmitAiModification(aiPrompt.trim());
    setAiPrompt('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomBackground(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="text-sm font-medium text-accent">Personalizzazione personale</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-white text-balance">
            Sezione modifiche su misura
          </h1>
          <p className="mt-3 text-base text-stone-600 dark:text-stone-300 leading-relaxed">
            Crea nuovi avatar e sfondi a voce da zero. Le modifiche di sistema dell’app sono riservate esclusivamente all’amministratore principale.
          </p>
        </div>

        {/* Primary Admin Lock Status Control */}
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] px-4 py-3 self-start shrink-0">
          {canModifySystem ? (
            <Unlock className="h-5 w-5 text-emerald-700 dark:text-emerald-300 shrink-0" />
          ) : (
            <Lock className="h-5 w-5 text-amber-700 dark:text-amber-300 shrink-0" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-stone-900 dark:text-white">
              {isMinorLocked
                ? 'Blocco minorenne attivo'
                : canModifySystem
                ? 'Amministratore sbloccato'
                : 'Sistema protetto'}
            </p>
            <p className="text-stone-500 dark:text-stone-400">{primaryAdminName}</p>
          </div>
          {adminUnlocked && !isMinorLocked ? (
            <button
              type="button"
              onClick={onLockAdminNow}
              className="min-h-[36px] rounded-xl border border-stone-300 dark:border-white/20 px-3 text-xs font-semibold text-stone-700 dark:text-stone-200 whitespace-nowrap"
            >
              Blocca ora
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRequestAdminUnlock('Modifiche di sistema dell’app')}
              className="min-h-[36px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-3 text-xs font-semibold whitespace-nowrap"
            >
              Sblocca PIN
            </button>
          )}
        </div>
      </div>

      {/* Hybrid AI Engine Card: Local on-device vs External Cloud */}
      <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">
              Motore intelligente del dispositivo
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-stone-900 dark:text-white">
              AI locale sul telefono e passaggio all’AI esterna
            </h2>
            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
              {detectDeviceLocalAi().engineLabel}: {detectDeviceLocalAi().detail}
            </p>
          </div>
          {!canModifySystem && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 shrink-0">
              <Lock className="h-4 w-4" />
              <span>Solo amministratore</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'local',
                title: 'AI Locale (sul telefono)',
                desc: 'Esegue subito comandi rapidi (File, Download, Posta, Calendario, BMW/Mercedes, blocco pagamenti) senza rete. Se una richiesta è complessa mostra il tasto per passare all’AI esterna.',
                icon: <Cpu className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />,
              },
              {
                id: 'hybrid',
                title: 'Ibrida Automatica',
                desc: 'Usa prima l’AI locale per la massima velocità e privacy, poi attiva automaticamente l’AI esterna solo per analisi difficili, lingua dei segni, anti-truffa o creazione immagini.',
                icon: <Cpu className="h-5 w-5 text-accent" />,
              },
              {
                id: 'cloud',
                title: 'AI Esterna (Cloud)',
                desc: 'Usa sempre l’AI esterna per rispondere in modo conversazionale anche a domande molto articolate o comandi espressi liberamente.',
                icon: <Cloud className="h-5 w-5 text-indigo-700 dark:text-indigo-300" />,
              },
            ] as Array<{
              id: AiEngineMode;
              title: string;
              desc: string;
              icon: React.ReactNode;
            }>
          ).map((mode) => {
            const active = settings.aiEngineMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() =>
                  guardSystem('Cambiare il motore AI predefinito', () =>
                    onUpdateDirect({ aiEngineMode: mode.id })
                  )
                }
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-teal-600 ring-2 ring-teal-600/20 bg-accent-soft/40'
                    : 'border-stone-200 dark:border-white/10 hover:border-stone-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-stone-900 dark:text-white">
                    {mode.icon}
                    <span>{mode.title}</span>
                  </span>
                  {active && <Check className="h-4 w-4 text-accent shrink-0" />}
                </div>
                <p className="mt-2 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  {mode.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-stone-50 dark:bg-[#121417] border border-stone-200 dark:border-white/10 p-4 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
          <p className="font-semibold text-stone-900 dark:text-white">
            Come funziona il collegamento sul telefono reale (APK Android) e qui nell’anteprima
          </p>
          <p className="mt-1">
            Nell’app Android nativa installata sullo smartphone, il proprietario configura una sola volta il collegamento sicuro nel portachiavi cifrato di Android (Keystore) e l’app usa prima l’AI locale di bordo quando presente. In questa anteprima web, l’AI esterna è collegata in modo protetto tramite il server di AmicoVivo (pannello <strong>Settings &gt; Secrets</strong>).
          </p>
        </div>
      </div>

      {/* Voice-Driven AI Avatar & Background Creator */}
      <VoiceCreatorSection
        avatarName={settings.avatarName}
        canCreateCreative={canCreateCreative}
        isMinorLocked={isMinorLocked}
        savedAssets={savedAssets}
        onSaveAsset={onSaveAsset}
        onDeleteAsset={onDeleteAsset}
        onApplyAsset={onApplyAsset}
        onSpeakText={onSpeakText}
        onRequestAdminUnlock={onRequestAdminUnlock}
      />

      {/* Ask Avatar to Modify System / App via Gemini (Admin only) */}
      <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
              Chiedi all’avatar di modificare il sistema dell’app
            </h2>
            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">
              Esempio: “Rendi le scritte più grandi, scegli il robot e metti la voce più lenta”.
            </p>
          </div>
          {!canModifySystem && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Lock className="h-4 w-4" />
              <span>Solo amministratore principale</span>
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder={
              canModifySystem
                ? 'Scrivi cosa vuoi cambiare in questa app...'
                : 'Bloccato: serve lo sblocco dell’amministratore principale...'
            }
            className="min-h-[50px] flex-1 rounded-2xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-4 text-base text-stone-900 dark:text-white placeholder:text-stone-500 focus:border-teal-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isProcessingAi || (canModifySystem && !aiPrompt.trim())}
            className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
          >
            {isProcessingAi ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : !canModifySystem ? (
              <Lock className="h-4 w-4" />
            ) : null}
            <span>
              {isProcessingAi
                ? 'Elaboro…'
                : !canModifySystem
                ? 'Richiedi PIN'
                : 'Proponi modifica'}
            </span>
          </button>
        </form>

        {aiError && (
          <p className="mt-3 text-sm font-medium text-red-700 dark:text-red-300">
            {aiError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLE_REQUESTS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() =>
                guardSystem('Modifica rapida di sistema', () =>
                  onSubmitAiModification(example)
                )
              }
              disabled={isProcessingAi}
              className="min-h-[38px] rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 px-3.5 text-xs font-medium text-stone-700 dark:text-stone-200 transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      {/* Avatar Picker (including personal photo upload) */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
          Scegli il tuo avatar
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AVATAR_CATALOG.map((item) => {
            const active = settings.avatarId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onUpdateDirect(
                    { avatarId: item.id as AvatarId },
                    `Cambiare avatar in ${item.label}`
                  )
                }
                className={`group overflow-hidden rounded-3xl border text-left transition-all ${
                  active
                    ? 'border-teal-600 ring-2 ring-teal-600/20 bg-white dark:bg-[#1B1E23]'
                    : 'border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] hover:border-stone-400'
                }`}
              >
                <div className="h-52 w-full bg-[#F7F7F5] dark:bg-[#F3F3F0] p-3 flex items-center justify-center">
                  <img
                    src={item.imageUrl}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain mix-blend-multiply"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-semibold text-stone-900 dark:text-white">
                      {item.label}
                    </span>
                    {active && <Check className="h-5 w-5 text-accent shrink-0" />}
                  </div>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}

          {/* Upload custom user photo */}
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className={`flex flex-col justify-between overflow-hidden rounded-3xl border text-left transition-all ${
              settings.avatarId === 'custom'
                ? 'border-teal-600 ring-2 ring-teal-600/20 bg-white dark:bg-[#1B1E23]'
                : 'border-dashed border-stone-300 dark:border-white/25 bg-white dark:bg-[#1B1E23] hover:border-teal-600'
            }`}
          >
            <div className="h-52 w-full bg-stone-100 dark:bg-white/5 flex flex-col items-center justify-center p-4">
              {settings.customAvatarDataUrl ? (
                <img
                  src={settings.customAvatarDataUrl}
                  alt="La tua foto avatar"
                  className="h-full w-full object-cover rounded-2xl"
                />
              ) : (
                <>
                  <Upload className="h-9 w-9 text-stone-500 dark:text-stone-300" />
                  <span className="mt-3 text-sm font-semibold text-stone-800 dark:text-stone-100">
                    Carica una foto
                  </span>
                </>
              )}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-semibold text-stone-900 dark:text-white">
                  La tua foto
                </span>
                {settings.avatarId === 'custom' && (
                  <Check className="h-5 w-5 text-accent shrink-0" />
                )}
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                Usa una foto personale o un disegno dal tuo dispositivo.
              </p>
            </div>
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
            aria-label="Carica foto avatar"
          />
        </div>
      </div>

      {/* Scene Background Picker */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white">
            Sfondo dello schermo
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
            Scegli l’ambientazione dietro l’avatar — spiaggia, parco, salotto, sfondo pulito oppure una foto tua.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {BACKGROUND_CATALOG.map((bg) => {
            const active = settings.backgroundId === bg.id;
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() =>
                  onUpdateDirect({ backgroundId: bg.id as StageBackground })
                }
                className={`overflow-hidden rounded-2xl border text-left transition-all ${
                  active
                    ? 'border-teal-600 ring-2 ring-teal-600/20 bg-white dark:bg-[#1B1E23]'
                    : 'border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] hover:border-stone-400'
                }`}
              >
                <div className="h-24 w-full bg-stone-100 dark:bg-stone-800 overflow-hidden flex items-center justify-center">
                  {bg.imageUrl ? (
                    <img
                      src={bg.imageUrl}
                      alt={bg.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-medium text-stone-500 dark:text-stone-300">
                      Tinta unita
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-900 dark:text-white truncate">
                      {bg.label}
                    </span>
                    {active && <Check className="h-4 w-4 text-accent shrink-0" />}
                  </div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => bgInputRef.current?.click()}
            className={`overflow-hidden rounded-2xl border text-left transition-all ${
              settings.backgroundId === 'custom'
                ? 'border-teal-600 ring-2 ring-teal-600/20 bg-white dark:bg-[#1B1E23]'
                : 'border-dashed border-stone-300 dark:border-white/25 bg-white dark:bg-[#1B1E23] hover:border-teal-600'
            }`}
          >
            <div className="h-24 w-full bg-stone-100 dark:bg-white/5 flex flex-col items-center justify-center overflow-hidden">
              {settings.customBackgroundDataUrl ? (
                <img
                  src={settings.customBackgroundDataUrl}
                  alt="Sfondo personalizzato"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <Upload className="h-5 w-5 text-stone-500 dark:text-stone-300" />
                  <span className="mt-1 text-xs font-medium text-stone-700 dark:text-stone-200">
                    Carica foto
                  </span>
                </>
              )}
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-stone-900 dark:text-white truncate">
                  Foto personale
                </span>
                {settings.backgroundId === 'custom' && (
                  <Check className="h-4 w-4 text-accent shrink-0" />
                )}
              </div>
            </div>
          </button>
          <input
            ref={bgInputRef}
            type="file"
            accept="image/*"
            onChange={handleBgUpload}
            className="hidden"
            aria-label="Carica foto sfondo"
          />
        </div>
      </div>

      {/* Name, Voice, Theme, Size, Font Scale */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-5">
          <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-white">
            Nome vocale e voce
          </h3>

          <label className="block">
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Nome di attivazione dell’avatar
            </span>
            <input
              type="text"
              value={settings.avatarName}
              onChange={(e) => onUpdateDirect({ avatarName: e.target.value })}
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-base text-stone-900 dark:text-white focus:border-teal-600 focus:outline-none"
            />
          </label>

          {italianVoices.length > 0 && (
            <label className="block">
              <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Voce parlata (italiano)
              </span>
              <select
                value={settings.voiceURI}
                onChange={(e) => onUpdateDirect({ voiceURI: e.target.value })}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-sm text-stone-900 dark:text-white focus:border-teal-600 focus:outline-none"
              >
                <option value="">Voce italiana predefinita</option>
                {italianVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-medium text-stone-700 dark:text-stone-300">
                Velocità della voce
              </span>
              <span className="font-mono text-stone-900 dark:text-white tabular-nums">
                {settings.speechRate.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.25}
              step={0.05}
              value={settings.speechRate}
              onChange={(e) =>
                onUpdateDirect({ speechRate: parseFloat(e.target.value) })
              }
              className="w-full accent-teal-600"
            />
          </div>

          <button
            type="button"
            onClick={onPreviewVoice}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-white/20 px-4 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/10"
          >
            <Volume2 className="h-4 w-4" />
            <span>Prova la voce</span>
          </button>
        </div>

        <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 space-y-5">
          <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-white">
            Aspetto e leggibilità
          </h3>

          {/* Theme */}
          <div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Tema schermo
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateDirect({ theme: mode })}
                  className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                    settings.theme === mode
                      ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {mode === 'light' ? 'Chiaro' : 'Scuro'}
                </button>
              ))}
            </div>
          </div>

          {/* Font scale */}
          <div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Grandezza del testo
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'normal', label: 'Normale' },
                  { id: 'large', label: 'Grande' },
                  { id: 'xlarge', label: 'Molto grande' },
                ] as Array<{ id: FontScale; label: string }>
              ).map((fs) => (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => onUpdateDirect({ fontScale: fs.id })}
                  className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap ${
                    settings.fontScale === fs.id
                      ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {fs.label}
                </button>
              ))}
            </div>
          </div>

          {/* Avatar Height */}
          <div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Altezza dell’avatar sullo schermo
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'small', label: 'Compatto' },
                  { id: 'medium', label: 'Mezzo schermo' },
                  { id: 'large', label: 'Alto' },
                ] as Array<{ id: AvatarSize; label: string }>
              ).map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => onUpdateDirect({ avatarSize: sz.id })}
                  className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap ${
                    settings.avatarSize === sz.id
                      ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accent color */}
          <div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Colore principale
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'teal', label: 'Ottanio', dot: 'bg-[#0D6E6E]' },
                  { id: 'indigo', label: 'Blu', dot: 'bg-[#3B49B8]' },
                  { id: 'emerald', label: 'Verde', dot: 'bg-[#0F6E4F]' },
                  { id: 'amber', label: 'Ambra', dot: 'bg-[#A15C07]' },
                ] as Array<{ id: AccentColor; label: string; dot: string }>
              ).map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onUpdateDirect({ accentColor: col.id })}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                    settings.accentColor === col.id
                      ? 'border-stone-900 dark:border-white bg-stone-100 dark:bg-white/10 text-stone-900 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <span className={`h-3 w-3 rounded-full ${col.dot}`} />
                  <span>{col.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
