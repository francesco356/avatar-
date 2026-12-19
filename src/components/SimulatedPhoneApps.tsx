import type { ReactNode } from 'react';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Folder,
  Globe,
  Grid,
  Image as ImageIcon,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Play,
  Send,
  Settings,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Tv,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AppWindow,
  ChildControlSettings,
  FileFolder,
  PermissionItem,
  SampleFile,
} from '../types';
import { SAMPLE_EVENTS, SAMPLE_FILES, SAMPLE_MAILS } from '../data/catalog';

export const YOUTUBE_CARTOONS = [
  {
    id: 'boschetto',
    title: 'Le Avventure del Boschetto',
    duration: '12 min',
    age: 'Adatto 3–9 anni',
    channel: 'Storie Animate Italia',
  },
  {
    id: 'favole',
    title: 'Favole della Buonanotte Illustrate',
    duration: '18 min',
    age: 'Adatto 3–10 anni',
    channel: 'Favole Serene',
  },
  {
    id: 'canzoni',
    title: 'Canzoni e Numeri per Imparare',
    duration: '9 min',
    age: 'Adatto 4–8 anni',
    channel: 'Scuola Gioco',
  },
];

interface SimulatedPhoneAppsProps {
  openWindow: AppWindow;
  openFolder: FileFolder;
  selectedFile: SampleFile | null;
  permissions: PermissionItem[];
  settings: AppSettings;
  onCloseWindow: () => void;
  onCloseFile: () => void;
  onOpenFolder: (folder: FileFolder) => void;
  onSelectFile: (file: SampleFile) => void;
  onReadAloud: (text: string) => void;
  onRequestSettingChange: (label: string, apply: () => void) => void;
  onTriggerFinancialBlock: (reason: string) => void;
  onInspectEmailScam: (text: string) => void;
  onOpenAppWindow: (win: AppWindow) => void;
  allowedApps: ChildControlSettings['allowedApps'];
  whatsappDraft: string;
  onWhatsappDraftChange: (text: string) => void;
  onWhatsappCall: (contactName: string, isUnknown: boolean) => void;
  onWhatsappSend: (recipient: string, text: string) => void;
  youtubeQuery: string;
  onYoutubeQueryChange: (q: string) => void;
  activeCartoonId: string | null;
  onSelectCartoon: (id: string | null) => void;
}

export function SimulatedPhoneApps({
  openWindow,
  openFolder,
  selectedFile,
  permissions,
  settings,
  onCloseWindow,
  onCloseFile,
  onOpenFolder,
  onSelectFile,
  onReadAloud,
  onRequestSettingChange,
  onTriggerFinancialBlock,
  onInspectEmailScam,
  onOpenAppWindow,
  allowedApps,
  whatsappDraft,
  onWhatsappDraftChange,
  onWhatsappCall,
  onWhatsappSend,
  youtubeQuery,
  onYoutubeQueryChange,
  activeCartoonId,
  onSelectCartoon,
}: SimulatedPhoneAppsProps) {
  const isAllowed = (id: string) => {
    if (id === 'vault') return true;
    if (id === 'whatsapp' || id === 'youtube') {
      return permissions.find((p) => p.id === 'apps')?.allowed ?? true;
    }
    return permissions.find((p) => p.id === id)?.allowed ?? false;
  };

  const isTutorBlocked = (win: AppWindow): boolean => {
    if (win === 'files') return !allowedApps.files;
    if (win === 'mail') return !allowedApps.mail;
    if (win === 'calendar') return !allowedApps.calendar;
    if (win === 'browser') return !allowedApps.browser;
    if (win === 'whatsapp') return !allowedApps.whatsapp;
    if (win === 'youtube') return !allowedApps.youtube;
    return false;
  };

  const headerMap: Record<Exclude<AppWindow, 'none'>, { title: string; icon: ReactNode }> = {
    files: { title: openFolder === 'download' ? 'File · Download' : 'Archivio File', icon: <Folder className="h-5 w-5" /> },
    mail: { title: 'Posta ricevuta', icon: <Mail className="h-5 w-5" /> },
    calendar: { title: 'Calendario e visite', icon: <Calendar className="h-5 w-5" /> },
    settings: { title: 'Impostazioni telefono', icon: <Settings className="h-5 w-5" /> },
    browser: { title: 'Browser sicuro', icon: <Globe className="h-5 w-5" /> },
    apps: { title: 'Applicazioni', icon: <Grid className="h-5 w-5" /> },
    whatsapp: { title: 'WhatsApp', icon: <MessageCircle className="h-5 w-5" /> },
    youtube: { title: 'YouTube Sicuro', icon: <Tv className="h-5 w-5" /> },
    vault: { title: 'Area sensibile · Privacy', icon: <ShieldCheck className="h-5 w-5" /> },
  };

  if (openWindow === 'none') return null;

  const activeHeader = headerMap[openWindow];
  const needsPerm = !isAllowed(openWindow);
  const tutorBlocked = isTutorBlocked(openWindow);
  const masked = settings.privacyShieldEnabled;

  return (
    <div className="rounded-3xl border border-stone-300/80 dark:border-white/15 bg-white dark:bg-[#1E2228] shadow-xl overflow-hidden flex flex-col max-h-[540px]">
      {/* Simulated Android Window Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#181B20]">
        <div className="flex items-center gap-2.5 min-w-0">
          {(openFolder === 'download' && openWindow === 'files' && !selectedFile) && (
            <button
              type="button"
              onClick={() => onOpenFolder('root')}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-stone-200"
              aria-label="Torna a File"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          {selectedFile && openWindow === 'files' && (
            <button
              type="button"
              onClick={onCloseFile}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-stone-200"
              aria-label="Chiudi file"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span className="text-accent shrink-0">{activeHeader.icon}</span>
          <span className="font-display font-semibold text-base text-stone-900 dark:text-white truncate">
            {selectedFile ? selectedFile.name : activeHeader.title}
          </span>
        </div>

        <button
          type="button"
          onClick={selectedFile ? onCloseFile : onCloseWindow}
          className="min-h-[38px] inline-flex items-center gap-1 rounded-xl px-3 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-white/10 whitespace-nowrap"
        >
          <X className="h-4 w-4" />
          <span>{selectedFile ? 'Chiudi foto' : 'Chiudi'}</span>
        </button>
      </div>

      {/* Window Body */}
      <div className="p-4 sm:p-5 overflow-y-auto flex-1">
        {needsPerm ? (
          <div className="py-10 text-center max-w-sm mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
              <Lock className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-stone-900 dark:text-white">
              Permesso non ancora concesso
            </h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              Hai disattivato l’accesso a questa sezione nello scanner dei permessi. Puoi attivarlo in qualsiasi momento nella scheda Permessi.
            </p>
          </div>
        ) : tutorBlocked ? (
          <div className="py-10 text-center max-w-sm mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-stone-900 dark:text-white">
              App limitata dal Tutore
            </h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              Il maggiorenne autorizzato ha sospeso l’apertura di questa app dal pannello Famiglia e Tutore. Chiedi il permesso se ti serve aprirla.
            </p>
          </div>
        ) : openWindow === 'files' ? (
          selectedFile ? (
            <div>
              {selectedFile.type === 'image' && selectedFile.imageUrl ? (
                <div className="overflow-hidden rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-100 dark:bg-stone-900">
                  <img
                    src={selectedFile.imageUrl}
                    alt={selectedFile.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-[260px] sm:h-[300px] object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-5">
                  <div className="flex items-center gap-2 text-stone-900 dark:text-white font-semibold">
                    <FileText className="h-5 w-5 text-accent" />
                    <span>{selectedFile.name}</span>
                  </div>
                  <p className="mt-3 text-base leading-relaxed text-stone-700 dark:text-stone-200">
                    {selectedFile.previewText}
                  </p>
                  {selectedFile.lockedReadOnly && (
                    <div className="mt-4 flex items-center gap-2 text-sm font-medium text-red-700 dark:text-red-300">
                      <ShieldBan className="h-4 w-4 shrink-0" />
                      <span>Pagamento bloccato: sola consultazione consentita.</span>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  <span>{selectedFile.size}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{selectedFile.date}</span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedFile.previewText && (
                    <button
                      type="button"
                      onClick={() => onReadAloud(selectedFile.previewText || '')}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Leggi ad alta voce</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onCloseFile}
                    className="min-h-[42px] rounded-xl border border-stone-300 dark:border-white/20 px-4 text-sm font-medium text-stone-800 dark:text-stone-100 whitespace-nowrap"
                  >
                    Torna a Download
                  </button>
                </div>
              </div>
            </div>
          ) : openFolder === 'root' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onOpenFolder('download')}
                className="min-h-[76px] flex items-center gap-4 rounded-2xl border border-stone-200 dark:border-white/10 hover:border-teal-600/60 bg-stone-50 dark:bg-white/5 p-4 text-left transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent shrink-0">
                  <Folder className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-base text-stone-900 dark:text-white">Download</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">4 file · 2 foto auto</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onOpenFolder('download')}
                className="min-h-[76px] flex items-center gap-4 rounded-2xl border border-stone-200 dark:border-white/10 hover:border-teal-600/60 bg-stone-50 dark:bg-white/5 p-4 text-left transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-200/70 dark:bg-white/10 text-stone-700 dark:text-stone-200 shrink-0">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-base text-stone-900 dark:text-white">Fotocamera</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Apri archivio recente</p>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Tocca un file oppure chiedi all’avatar a voce: ad esempio “Apri foto auto”.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SAMPLE_FILES.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => onSelectFile(file)}
                    className="group overflow-hidden rounded-2xl border border-stone-200 dark:border-white/10 hover:border-teal-600 bg-stone-50 dark:bg-white/5 text-left transition-colors"
                  >
                    {file.type === 'image' && file.imageUrl ? (
                      <div className="h-28 w-full overflow-hidden bg-stone-200 dark:bg-stone-800">
                        <img
                          src={file.imageUrl}
                          alt={file.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                    ) : (
                      <div className="h-20 w-full flex items-center justify-center bg-stone-100 dark:bg-white/5 text-accent">
                        <FileText className="h-8 w-8" />
                      </div>
                    )}
                    <div className="p-3">
                      <p className="text-sm font-semibold text-stone-900 dark:text-white truncate">
                        {file.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                        {file.size} · {file.date}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )
        ) : openWindow === 'mail' ? (
          <div className="divide-y divide-stone-200 dark:divide-white/10">
            {SAMPLE_MAILS.map((m) => (
              <div key={m.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-stone-900 dark:text-white">{m.from}</p>
                  <span className="text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap">{m.time}</span>
                </div>
                <p className="text-sm font-medium text-accent mt-0.5">{m.subject}</p>
                <p className="text-sm text-stone-600 dark:text-stone-300 mt-1 leading-relaxed">{m.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onReadAloud(`${m.from}. ${m.subject}. ${m.body}`)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Leggi messaggio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectEmailScam(`${m.from} — ${m.subject}: ${m.body}`)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    <span>Controlla truffa</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : openWindow === 'calendar' ? (
          <div className="space-y-3">
            {SAMPLE_EVENTS.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start gap-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4"
              >
                <div className="min-w-[82px] text-left">
                  <p className="text-xs font-medium text-accent">{ev.day}</p>
                  <p className="font-mono text-lg font-semibold text-stone-900 dark:text-white tabular-nums">
                    {ev.time}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-stone-900 dark:text-white">{ev.title}</p>
                  <p className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">{ev.note}</p>
                </div>
              </div>
            ))}
          </div>
        ) : openWindow === 'settings' ? (
          <div className="space-y-4">
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Ogni modifica alle impostazioni passa prima dalla conferma a 3 pulsanti.
            </p>
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() =>
                  onRequestSettingChange('Aumentare la dimensione del testo', () => {})
                }
                className="min-h-[56px] flex items-center justify-between rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 px-4 text-left hover:border-teal-600 transition-colors"
              >
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white">Testo grande per lettura facile</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Attuale: {settings.fontScale}</p>
                </div>
                <span className="text-sm font-semibold text-accent">Modifica</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onRequestSettingChange('Cambiare tema chiaro / scuro', () => {})
                }
                className="min-h-[56px] flex items-center justify-between rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 px-4 text-left hover:border-teal-600 transition-colors"
              >
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white">Tema schermo</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Attuale: {settings.theme === 'dark' ? 'Scuro' : 'Chiaro'}
                  </p>
                </div>
                <span className="text-sm font-semibold text-accent">Cambia</span>
              </button>
            </div>
          </div>
        ) : openWindow === 'browser' ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-4">
              <p className="text-xs text-stone-500 dark:text-stone-400">Modalità lettura sicura</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-stone-900 dark:text-white">
                Meteo di oggi e notizie principali
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                Giornata limpida con temperatura piacevole. L’avatar filtra automaticamente pagine di pagamento o acquisti online per la tua sicurezza.
              </p>
            </div>
          </div>
        ) : openWindow === 'whatsapp' ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white">
                    Elena (Figlia · Autorizzata)
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-300">
                    Ultimo messaggio: “Ciao papà, chiamami quando sei libero!”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onWhatsappCall('Elena (Figlia)', false)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 text-sm font-semibold hover:bg-emerald-800 whitespace-nowrap shrink-0"
                >
                  <Phone className="h-4 w-4" />
                  <span>Chiama</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={whatsappDraft}
                  onChange={(e) => onWhatsappDraftChange(e.target.value)}
                  placeholder="Scrivi o detta un messaggio per Elena..."
                  className="min-h-[42px] flex-1 min-w-0 rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#121417] px-3 text-sm text-stone-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!whatsappDraft.trim()}
                  onClick={() => onWhatsappSend('Elena (Figlia)', whatsappDraft.trim())}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 px-3.5 text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Invia</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-3.5">
              <div>
                <p className="font-semibold text-sm text-stone-900 dark:text-white">
                  Sara (Nipote · Autorizzata)
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  +39 347 905 2214
                </p>
              </div>
              <button
                type="button"
                onClick={() => onWhatsappCall('Sara (Nipote)', false)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/50 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Chiama</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5">
              <div>
                <p className="font-semibold text-sm text-amber-950 dark:text-amber-100">
                  Numero sconosciuto (+39 399 000 1234)
                </p>
                <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
                  Richiede conferma vocale extra o ok del tutore
                </p>
              </div>
              <button
                type="button"
                onClick={() => onWhatsappCall('+39 399 000 1234 (Numero sconosciuto)', true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-600 text-white px-3 text-xs font-semibold whitespace-nowrap"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Prova chiamata</span>
              </button>
            </div>
          </div>
        ) : openWindow === 'youtube' ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={youtubeQuery}
                onChange={(e) => onYoutubeQueryChange(e.target.value)}
                placeholder="Cerca cartoni o video sicuri..."
                className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-sm text-stone-900 dark:text-white focus:border-teal-600 focus:outline-none"
              />
              {activeCartoonId && (
                <button
                  type="button"
                  onClick={() => onSelectCartoon(null)}
                  className="min-h-[44px] rounded-xl border border-stone-300 dark:border-white/20 px-3 text-xs font-semibold text-stone-700 dark:text-stone-200 whitespace-nowrap"
                >
                  Ferma video
                </button>
              )}
            </div>

            {activeCartoonId && (
              <div className="rounded-2xl border border-teal-300 dark:border-teal-800 bg-stone-900 text-white p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-teal-300">
                  <span>In riproduzione sicura (senza acquisti in-app)</span>
                  <span>
                    {YOUTUBE_CARTOONS.find((c) => c.id === activeCartoonId)?.duration}
                  </span>
                </div>
                <p className="font-display text-lg font-semibold">
                  {YOUTUBE_CARTOONS.find((c) => c.id === activeCartoonId)?.title}
                </p>
                <p className="text-xs text-stone-300">
                  Di’ “Ferma tutto” o premi il pulsante rosso per interrompere in qualsiasi momento.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              {YOUTUBE_CARTOONS.filter(
                (c) =>
                  !youtubeQuery.trim() ||
                  c.title.toLowerCase().includes(youtubeQuery.toLowerCase()) ||
                  youtubeQuery.toLowerCase().includes('carton')
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCartoon(c.id)}
                  className={`min-h-[60px] flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                    activeCartoonId === c.id
                      ? 'border-teal-600 bg-accent-soft'
                      : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600/60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-stone-900 dark:text-white truncate">
                      {c.title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {c.channel} · {c.age} · {c.duration}
                    </p>
                  </div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent shrink-0">
                    <Play className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : openWindow === 'vault' ? (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                masked
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                  : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
              }`}
            >
              <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">
                  {masked
                    ? 'Scudo Privacy attivo — Nessun dato trasmesso all’AI'
                    : 'Scudo Privacy disattivato (sconsigliato)'}
                </p>
                <p className="text-xs mt-0.5 opacity-90">
                  {masked
                    ? 'La lettura schermo oscura automaticamente password, codici OTP e IBAN prima di qualsiasi analisi.'
                    : 'Riattiva lo Scudo Privacy dalla barra sopra lo schermo per oscurare dati sensibili.'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              {[
                { label: 'Password email personale', maskedVal: '••••••••••••', demoVal: 'esempio-locale-demo' },
                { label: 'Codice OTP banca', maskedVal: '••••••', demoVal: '000000 (solo demo)' },
                { label: 'IBAN conto corrente', maskedVal: 'IT•• •••• •••• •••• ••••', demoVal: 'IT00 DEMO 0000 0000' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 px-4 py-3"
                >
                  <span className="text-stone-600 dark:text-stone-300">{row.label}</span>
                  <span className={`font-mono font-semibold ${masked ? 'tracking-widest text-stone-500' : 'text-stone-900 dark:text-white'}`}>
                    {masked ? row.maskedVal : row.demoVal}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onOpenAppWindow('files')}
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 p-3"
            >
              <Folder className="h-6 w-6 text-accent" />
              <span className="text-sm font-semibold text-stone-900 dark:text-white">File</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAppWindow('whatsapp')}
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-emerald-600 p-3"
            >
              <MessageCircle className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
              <span className="text-sm font-semibold text-stone-900 dark:text-white">WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAppWindow('youtube')}
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 p-3"
            >
              <Tv className="h-6 w-6 text-accent" />
              <span className="text-sm font-semibold text-stone-900 dark:text-white">YouTube</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAppWindow('mail')}
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 p-3"
            >
              <Mail className="h-6 w-6 text-accent" />
              <span className="text-sm font-semibold text-stone-900 dark:text-white">Posta</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAppWindow('calendar')}
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/5 hover:border-teal-600 p-3"
            >
              <Calendar className="h-6 w-6 text-accent" />
              <span className="text-sm font-semibold text-stone-900 dark:text-white">Calendario</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAppWindow('vault')}
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3"
            >
              <ShieldCheck className="h-6 w-6 text-emerald-700 dark:text-emerald-300" />
              <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 text-center">
                Test Privacy
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                onTriggerFinancialBlock(
                  'Le applicazioni bancarie e i pagamenti online sono sempre esclusi dal controllo dell’avatar.'
                )
              }
              className="min-h-[88px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3"
            >
              <ShieldBan className="h-6 w-6 text-red-700 dark:text-red-300" />
              <span className="text-xs font-semibold text-red-800 dark:text-red-200 text-center">
                Banca (Bloccata)
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
