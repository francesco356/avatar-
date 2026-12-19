import React, { useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Trash2,
  UserCircle2,
  Wand2,
} from 'lucide-react';
import { GeneratedAsset, MediaKind, MediaStyle } from '../types';
import { compressImageDataUrl } from '../utils/image';

interface VoiceCreatorSectionProps {
  avatarName: string;
  canCreateCreative: boolean;
  isMinorLocked: boolean;
  savedAssets: GeneratedAsset[];
  onSaveAsset: (asset: GeneratedAsset) => void;
  onDeleteAsset: (id: string) => void;
  onApplyAsset: (asset: GeneratedAsset) => void;
  onSpeakText: (text: string) => void;
  onRequestAdminUnlock: (actionLabel: string) => void;
}

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const AVATAR_EXAMPLES = [
  'Un gattino astronauta sorridente con tuta azzurra e casco aperto',
  'Un cagnolino golden retriever allegro con sciarpa rossa',
  'Un saggio gufo cartoon con occhiali rotondi e gilet verde',
  'Un piccolo drago gentile verde smeraldo che saluta',
];

const BACKGROUND_EXAMPLES = [
  'Una foresta incantata con sentiero fiorito e luce del mattino',
  'Un lungomare italiano al tramonto con barche bianche e palme',
  'Una terrazza alpina soleggiata con montagne innevate sullo sfondo',
  'Una libreria accogliente in legno caldo con finestra sul giardino',
];

const STYLES: Array<{ id: MediaStyle; label: string }> = [
  { id: 'cartoon', label: 'Cartone 3D' },
  { id: 'plush', label: 'Pupazzo morbido' },
  { id: 'realistic', label: 'Realistico' },
  { id: 'watercolor', label: 'Acquerello' },
];

export function VoiceCreatorSection({
  avatarName,
  canCreateCreative,
  isMinorLocked,
  savedAssets,
  onSaveAsset,
  onDeleteAsset,
  onApplyAsset,
  onSpeakText,
  onRequestAdminUnlock,
}: VoiceCreatorSectionProps) {
  const [kind, setKind] = useState<MediaKind>('avatar');
  const [style, setStyle] = useState<MediaStyle>('cartoon');
  const [prompt, setPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [previewAsset, setPreviewAsset] = useState<GeneratedAsset | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);

  const toggleVoiceInput = () => {
    if (isListening) {
      recRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        'Il microfono vocale automatico non è disponibile in questo browser. Puoi scrivere la descrizione qui sotto.'
      );
      return;
    }

    setError('');
    const rec = new SpeechRec();
    rec.lang = 'it-IT';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setPrompt(transcript.trim());
        onSpeakText(`Ho capito! Vuoi creare: ${transcript.trim()}. Premi Crea ora per generarlo.`);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleGenerate = async (overridePrompt?: string) => {
    if (!canCreateCreative) {
      onRequestAdminUnlock('Creare nuovi avatar e sfondi con l’AI');
      return;
    }

    const finalPrompt = (overridePrompt ?? prompt).trim();
    if (!finalPrompt) {
      setError('Premi il microfono e descrivi a voce cosa vuoi creare, oppure scrivilo.');
      return;
    }
    if (overridePrompt) setPrompt(overridePrompt);

    setError('');
    setIsGenerating(true);
    setPreviewAsset(null);
    onSpeakText(
      `Sto creando ${kind === 'avatar' ? 'il tuo nuovo avatar' : 'il tuo nuovo sfondo'} da zero. Attendi qualche secondo!`
    );

    try {
      const res = await fetch('/api/assistant/generate-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, prompt: finalPrompt, style }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Impossibile generare l’immagine in questo momento.');
        return;
      }

      // Resize/compress cleanly so saved creations fit inside localStorage quota
      const compactUrl = await compressImageDataUrl(
        data.imageUrl,
        kind === 'avatar' ? 540 : 960,
        kind === 'avatar' ? 720 : 540,
        0.82
      );

      const created: GeneratedAsset = {
        id: `gen-${Date.now()}`,
        kind,
        label: finalPrompt.length > 34 ? `${finalPrompt.slice(0, 34)}…` : finalPrompt,
        prompt: finalPrompt,
        style,
        dataUrl: compactUrl,
        createdAt: new Date().toLocaleTimeString('it-IT', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setPreviewAsset(created);
      onSaveAsset(created);
      onSpeakText(
        `Ecco pronta la tua creazione! Premi "Usa subito" per metterla sullo schermo di ${avatarName}.`
      );
    } catch {
      setError('Errore di connessione al server durante la creazione dell’immagine.');
    } finally {
      setIsGenerating(false);
    }
  };

  const examples = kind === 'avatar' ? AVATAR_EXAMPLES : BACKGROUND_EXAMPLES;

  return (
    <div className="rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Creazione vocale da zero
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900 dark:text-white">
            Crea il tuo Avatar o Sfondo con la voce
          </h2>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
            Racconta a voce qualsiasi personaggio o paesaggio: {avatarName} lo disegna da zero su misura per te.
            {isMinorLocked && canCreateCreative && (
              <span className="font-medium text-emerald-700 dark:text-emerald-300">
                {' '}Puoi creare liberamente personaggi e sfondi artistici, mentre le modifiche di sistema restano protette dall’amministratore.
              </span>
            )}
          </p>
        </div>

        {/* Avatar vs Background switcher */}
        <div className="inline-flex p-1 rounded-2xl bg-stone-100 dark:bg-white/5 shrink-0 self-start">
          <button
            type="button"
            onClick={() => {
              setKind('avatar');
              setPreviewAsset(null);
            }}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
              kind === 'avatar'
                ? 'bg-white dark:bg-[#2A2F37] text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <UserCircle2 className="h-4 w-4" />
            <span>Avatar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setKind('background');
              setPreviewAsset(null);
            }}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
              kind === 'background'
                ? 'bg-white dark:bg-[#2A2F37] text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Sfondo</span>
          </button>
        </div>
      </div>

      {!canCreateCreative ? (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 text-amber-800 dark:text-amber-300 mt-0.5 shrink-0" />
            <p className="text-sm text-amber-950 dark:text-amber-100">
              L’amministratore principale ha disattivato la creazione di nuovi avatar e sfondi per questo profilo minorenne.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRequestAdminUnlock('Abilitare creazione avatar e sfondi')}
            className="min-h-[42px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Sblocca con PIN
          </button>
        </div>
      ) : (
        <>
          {/* Style Picker */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 mr-1">
              Stile:
            </span>
            {STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStyle(st.id)}
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  style === st.id
                    ? 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                    : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300 hover:border-stone-400'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Big Voice Mic + Description Input */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`min-h-[54px] sm:min-w-[164px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold whitespace-nowrap transition-all ${
                isListening
                  ? 'bg-red-600 text-white shadow-md'
                  : 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-90'
              }`}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              <span>{isListening ? 'Ascolto… stop' : 'Descrivi a voce'}</span>
            </button>

            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                kind === 'avatar'
                  ? 'Es. Un gattino astronauta colorato che sorride...'
                  : 'Es. Una foresta incantata con lucciole al tramonto...'
              }
              className="min-h-[54px] flex-1 rounded-2xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-4 text-base text-stone-900 dark:text-white placeholder:text-stone-500 focus:border-teal-600 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={isGenerating || !prompt.trim()}
              className="min-h-[54px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              {isGenerating ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Wand2 className="h-5 w-5" />
              )}
              <span>{isGenerating ? 'Creo…' : 'Crea ora'}</span>
            </button>
          </div>

          {error && (
            <p className="text-sm font-medium text-red-700 dark:text-red-300 leading-relaxed">
              {error}
            </p>
          )}

          {/* 1-tap Examples */}
          <div className="flex flex-wrap gap-2">
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => handleGenerate(ex)}
                disabled={isGenerating}
                className="min-h-[38px] rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 px-3.5 text-xs font-medium text-stone-700 dark:text-stone-200 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Newly Generated Preview */}
      {previewAsset && (
        <div className="rounded-3xl border-2 border-teal-600/60 bg-stone-50 dark:bg-[#121417] p-5 flex flex-col sm:flex-row items-center gap-6">
          <div
            className={`overflow-hidden rounded-2xl border border-stone-200 dark:border-white/10 bg-white shrink-0 ${
              previewAsset.kind === 'avatar' ? 'w-44 h-56' : 'w-full sm:w-72 h-44'
            }`}
          >
            <img
              src={previewAsset.dataUrl}
              alt={previewAsset.prompt}
              className={`h-full w-full ${
                previewAsset.kind === 'avatar' ? 'object-contain' : 'object-cover'
              }`}
            />
          </div>
          <div className="flex-1 space-y-3 text-center sm:text-left">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">
              Pronto! ({previewAsset.kind === 'avatar' ? 'Nuovo Avatar' : 'Nuovo Sfondo'})
            </p>
            <p className="text-base font-medium text-stone-900 dark:text-white leading-relaxed">
              “{previewAsset.prompt}”
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2.5">
              <button
                type="button"
                onClick={() => onApplyAsset(previewAsset)}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold"
              >
                <Check className="h-4 w-4" />
                <span>
                  Usa subito come {previewAsset.kind === 'avatar' ? 'Avatar' : 'Sfondo'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Gallery of Voice-Created Assets */}
      {savedAssets.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-white/10">
          <h3 className="font-display text-base font-semibold text-stone-900 dark:text-white">
            Le tue creazioni salvate ({savedAssets.length})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {savedAssets.map((asset) => (
              <div
                key={asset.id}
                className="group overflow-hidden rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#121417] flex flex-col"
              >
                <div className="h-28 w-full bg-white dark:bg-stone-900 overflow-hidden">
                  <img
                    src={asset.dataUrl}
                    alt={asset.label}
                    className={`h-full w-full ${
                      asset.kind === 'avatar' ? 'object-contain' : 'object-cover'
                    }`}
                  />
                </div>
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-accent">
                      {asset.kind === 'avatar' ? 'Avatar' : 'Sfondo'} · {asset.createdAt}
                    </p>
                    <p className="text-xs text-stone-800 dark:text-stone-200 line-clamp-2 mt-0.5">
                      {asset.label}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApplyAsset(asset)}
                      className="min-h-[34px] flex-1 rounded-xl bg-accent text-xs font-semibold"
                    >
                      Usa
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAsset(asset.id)}
                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                      aria-label={`Elimina ${asset.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
