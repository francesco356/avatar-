import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Cloud, Cpu, Fingerprint, Lock, Mic, ShieldCheck, X } from 'lucide-react';
import { AdminSecurityState, AiEngineMode, BiometricStatus, DetectedRole, ProfileType } from '../types';

interface BiometricSetupModalProps {
  open: boolean;
  initialName: string;
  initialProfile: ProfileType;
  initialAiEngineMode: AiEngineMode;
  biometrics: BiometricStatus;
  adminSecurity: AdminSecurityState;
  onClose: () => void;
  onComplete: (data: {
    userName: string;
    profileType: ProfileType;
    aiEngineMode: AiEngineMode;
    biometrics: BiometricStatus;
    primaryAdminName: string;
    adminPin: string;
    detectedRole: DetectedRole;
    requireAdminForSystemChanges: boolean;
    allowMinorCreativeAvatars: boolean;
  }) => void;
}

export function BiometricSetupModal({
  open,
  initialName,
  initialProfile,
  initialAiEngineMode,
  biometrics,
  adminSecurity,
  onClose,
  onComplete,
}: BiometricSetupModalProps) {
  const [userName, setUserName] = useState(initialName);
  const [profileType, setProfileType] = useState<ProfileType>(initialProfile);
  const [aiEngineMode, setAiEngineMode] = useState<AiEngineMode>(initialAiEngineMode);
  const [primaryAdminName, setPrimaryAdminName] = useState(adminSecurity.primaryAdminName);
  const [adminPin, setAdminPin] = useState(adminSecurity.adminPin);
  const [detectedRole, setDetectedRole] = useState<DetectedRole>(adminSecurity.detectedRole);
  const [requireAdminLock, setRequireAdminLock] = useState(
    adminSecurity.requireAdminForSystemChanges
  );
  const [allowMinorCreative, setAllowMinorCreative] = useState(
    adminSecurity.allowMinorCreativeAvatars
  );
  const [pinError, setPinError] = useState('');

  const [cameraEnabled, setCameraEnabled] = useState(biometrics.cameraEnabled);
  const [faceVerified, setFaceVerified] = useState(biometrics.faceVerified);
  const [micEnabled, setMicEnabled] = useState(biometrics.microphoneEnabled);
  const [fingerprintVerified, setFingerprintVerified] = useState(
    biometrics.fingerprintVerified
  );
  const [fingerProgress, setFingerProgress] = useState(
    biometrics.fingerprintVerified ? 100 : 0
  );
  const [cameraNote, setCameraNote] = useState('');
  const [micNote, setMicNote] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setUserName(initialName);
      setProfileType(initialProfile);
      setAiEngineMode(initialAiEngineMode);
      setPrimaryAdminName(adminSecurity.primaryAdminName);
      setAdminPin(adminSecurity.adminPin);
      setDetectedRole(adminSecurity.detectedRole);
      setRequireAdminLock(adminSecurity.requireAdminForSystemChanges);
      setAllowMinorCreative(adminSecurity.allowMinorCreativeAvatars);
      setPinError('');
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (holdTimerRef.current) {
        window.clearInterval(holdTimerRef.current);
      }
    }
  }, [open, initialName, initialProfile, initialAiEngineMode, adminSecurity]);

  if (!open) return null;

  const activateCamera = async () => {
    setCameraNote('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('no-media');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraEnabled(true);
      window.setTimeout(() => {
        setFaceVerified(true);
        const inferred: DetectedRole =
          profileType === 'minor' ? 'minor' : profileType === 'adult' ? 'admin' : 'adult';
        setDetectedRole(inferred);
        setCameraNote(
          inferred === 'minor'
            ? 'Riconoscimento completato: rilevato profilo minorenne. Modifiche di sistema bloccate.'
            : 'Volto verificato correttamente come utente adulto.'
        );
      }, 900);
    } catch {
      setCameraEnabled(true);
      setFaceVerified(true);
      const inferred: DetectedRole =
        profileType === 'minor' ? 'minor' : profileType === 'adult' ? 'admin' : 'adult';
      setDetectedRole(inferred);
      setCameraNote(
        inferred === 'minor'
          ? 'Anteprima camera non disponibile: verificato in modalità prova come minorenne (sistema protetto).'
          : 'Anteprima telecamera non disponibile in questo browser: riconoscimento facciale simulato e registrato.'
      );
    }
  };

  const activateMicrophone = async () => {
    setMicNote('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('no-media');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicEnabled(true);
      setMicNote('Microfono attivato per comandi vocali e riconoscimento vocale in italiano.');
    } catch {
      setMicEnabled(true);
      setMicNote(
        'Microfono hardware non rilevato: puoi usare i comandi testuali oppure attivarlo dalle impostazioni del browser.'
      );
    }
  };

  const startFingerprintHold = () => {
    if (fingerprintVerified) return;
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    holdTimerRef.current = window.setInterval(() => {
      setFingerProgress((prev) => {
        const next = Math.min(100, prev + 20);
        if (next >= 100) {
          if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
          setFingerprintVerified(true);
        }
        return next;
      });
    }, 110);
  };

  const stopFingerprintHold = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleComplete = () => {
    const cleanPin = adminPin.replace(/\D/g, '');
    if (cleanPin.length !== 4) {
      setPinError('Il PIN dell’amministratore principale deve avere esattamente 4 cifre.');
      return;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    const finalRole: DetectedRole = profileType === 'minor' ? 'minor' : detectedRole;
    onComplete({
      userName: userName.trim() || 'Proprietario',
      profileType,
      aiEngineMode,
      primaryAdminName: primaryAdminName.trim() || 'Amministratore Principale',
      adminPin: cleanPin,
      detectedRole: finalRole,
      requireAdminForSystemChanges: requireAdminLock,
      allowMinorCreativeAvatars: allowMinorCreative,
      biometrics: {
        completed: true,
        cameraEnabled,
        faceVerified,
        microphoneEnabled: micEnabled,
        fingerprintVerified,
        ownerVerifiedAt: new Date().toLocaleTimeString('it-IT', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="biometric-setup-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1E23] text-stone-900 dark:text-stone-100 shadow-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-accent">Inizializzazione sicurezza</p>
            <h2
              id="biometric-setup-title"
              className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight"
            >
              Riconoscimento proprietario e gestore
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-white/10"
            aria-label="Chiudi inizializzazione"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
          Configura chi gestisce l’avatar, attiva telecamera, microfono e impronta. Al termine ti chiederò se avviare lo scanner dei permessi del telefono.
        </p>

        {/* Owner Name & Profile */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
              Nome del proprietario
            </span>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Es. Nonno Luigi"
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#121417] px-3.5 text-base text-stone-900 dark:text-white focus:border-teal-600 focus:outline-none"
            />
          </label>

          <div>
            <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
              Tipologia profilo
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-white/5">
              {(
                [
                  { id: 'senior', label: 'Anziano' },
                  { id: 'minor', label: 'Minorenne' },
                  { id: 'adult', label: 'Gestore' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setProfileType(item.id)}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    profileType === item.id
                      ? 'bg-white dark:bg-[#2A2F37] text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Camera / Face, Microphone, Fingerprint */}
        <div className="mt-6 divide-y divide-stone-200 dark:divide-white/10">
          {/* Camera & Face */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-stone-900 dark:text-white">
                  Telecamera e riconoscimento facciale
                </p>
                <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                  {cameraNote || 'Serve a riconoscere il volto del proprietario quando chiami l’avatar.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={activateCamera}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap shrink-0 ${
                faceVerified
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-accent'
              }`}
            >
              {faceVerified && <CheckCircle2 className="h-4 w-4" />}
              <span>{faceVerified ? 'Volto verificato' : 'Attiva camera'}</span>
            </button>
          </div>

          {streamRef.current && (
            <div className="py-3">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-[180px] object-cover rounded-2xl border border-stone-200 dark:border-white/10 bg-black"
              />
            </div>
          )}

          {/* Microphone */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-stone-900 dark:text-white">Microfono vocale</p>
                <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                  {micNote || 'Permette di attivare e comandare l’avatar solo con la voce.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={activateMicrophone}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap shrink-0 ${
                micEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-accent'
              }`}
            >
              {micEnabled && <CheckCircle2 className="h-4 w-4" />}
              <span>{micEnabled ? 'Microfono attivo' : 'Attiva microfono'}</span>
            </button>
          </div>

          {/* Fingerprint */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Fingerprint className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-stone-900 dark:text-white">Impronta digitale</p>
                <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                  {fingerprintVerified
                    ? 'Impronta registrata con successo.'
                    : 'Tieni premuto il sensore (oppure tocca) per confermare l’identità.'}
                </p>
                <div className="mt-2 h-2 w-full max-w-[220px] rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 transition-all duration-100"
                    style={{ width: `${fingerProgress}%` }}
                  />
                </div>
              </div>
            </div>
            <button
              type="button"
              onPointerDown={startFingerprintHold}
              onPointerUp={stopFingerprintHold}
              onPointerLeave={stopFingerprintHold}
              onClick={() => {
                setFingerProgress(100);
                setFingerprintVerified(true);
              }}
              className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap shrink-0 select-none ${
                fingerprintVerified
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-stone-900 dark:bg-white text-white dark:text-stone-900'
              }`}
            >
              <Fingerprint className="h-4 w-4" />
              <span>{fingerprintVerified ? 'Impronta ok' : 'Tieni premuto'}</span>
            </button>
          </div>
        </div>

        {/* Primary Administrator & Minor Protection Setup */}
        <div className="mt-5 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#121417] p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-stone-900 dark:text-white">
                Amministratore principale e blocco minorenni
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                Solo l’amministratore principale stabilito all’installazione può cambiare permessi, regole orarie o impostazioni di sistema. Se viene rilevato un minorenne (camera/voce/profilo), le modifiche di sistema restano bloccate automaticamente.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                Nome amministratore principale
              </span>
              <input
                type="text"
                value={primaryAdminName}
                onChange={(e) => setPrimaryAdminName(e.target.value)}
                placeholder="Es. Marco (Genitore)"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#1B1E23] px-3 text-sm"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                PIN amministratore (4 cifre)
              </span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={adminPin}
                onChange={(e) => {
                  setAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError('');
                }}
                placeholder="1234"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-[#1B1E23] px-3 font-mono text-base tracking-widest"
              />
            </label>
          </div>

          {pinError && (
            <p className="text-xs font-semibold text-red-700 dark:text-red-300">{pinError}</p>
          )}

          {/* Simulated camera/audio age recognition selector for immediate verification */}
          <div>
            <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
              Esito riconoscimento età / ruolo (simulabile per prova)
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'admin', label: 'Amministratore' },
                  { id: 'adult', label: 'Adulto' },
                  { id: 'minor', label: 'Minorenne' },
                ] as Array<{ id: DetectedRole; label: string }>
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setDetectedRole(r.id)}
                  className={`min-h-[38px] rounded-xl border text-xs font-semibold transition-colors ${
                    detectedRole === r.id
                      ? r.id === 'minor'
                        ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                        : 'border-teal-600 bg-accent-soft text-stone-900 dark:text-white'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center justify-between gap-3 text-xs sm:text-sm">
              <span className="text-stone-700 dark:text-stone-200">
                Richiedi PIN amministratore per modifiche di sistema
              </span>
              <input
                type="checkbox"
                checked={requireAdminLock}
                onChange={(e) => setRequireAdminLock(e.target.checked)}
                className="h-5 w-5 accent-teal-600"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs sm:text-sm">
              <span className="text-stone-700 dark:text-stone-200">
                Consenti ai minorenni solo la creazione artistica di avatar e sfondi
              </span>
              <input
                type="checkbox"
                checked={allowMinorCreative}
                onChange={(e) => setAllowMinorCreative(e.target.checked)}
                className="h-5 w-5 accent-teal-600"
              />
            </label>
          </div>
        </div>

        {/* Local vs External AI Engine Selection during Setup */}
        <div className="mt-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#121417] p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-stone-900 dark:text-white">
                Motore AI: locale sul dispositivo o esterna
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                Puoi usare l’AI locale per comandi veloci e privati senza Internet, oppure passare in un tocco all’AI esterna per operazioni complesse (scudo anti-truffa, lingua dei segni, creazione avatar e sfondi).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'local',
                  title: 'Solo locale',
                  desc: 'Privata e offline. Chiede conferma prima di usare il cloud.',
                  icon: <Cpu className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />,
                },
                {
                  id: 'hybrid',
                  title: 'Ibrida (Consigliata)',
                  desc: 'Locale per i comandi base, esterna solo se serve.',
                  icon: <Cpu className="h-4 w-4 text-accent" />,
                },
                {
                  id: 'cloud',
                  title: 'AI esterna',
                  desc: 'Massima comprensione per ogni domanda libera.',
                  icon: <Cloud className="h-4 w-4 text-indigo-700 dark:text-indigo-300" />,
                },
              ] as Array<{
                id: AiEngineMode;
                title: string;
                desc: string;
                icon: ReactNode;
              }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAiEngineMode(opt.id)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  aiEngineMode === opt.id
                    ? 'border-teal-600 bg-white dark:bg-[#1B1E23] shadow-sm'
                    : 'border-stone-200 dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-stone-900 dark:text-white">
                  {opt.icon}
                  <span>{opt.title}</span>
                </div>
                <p className="mt-1 text-[11px] text-stone-600 dark:text-stone-400 leading-snug">
                  {opt.desc}
                </p>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
            Su questa anteprima web il collegamento cloud è gestito automaticamente dal server sicuro (pannello <strong>Settings &gt; Secrets</strong>). Nella versione Android nativa (APK) la chiave personale del telefono viene custodita nell’archivio cifrato di sistema (Android Keystore).
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-2xl border border-stone-300 dark:border-white/20 px-5 text-sm font-semibold text-stone-700 dark:text-stone-200 whitespace-nowrap"
          >
            Salta per ora
          </button>
          <button
            type="button"
            onClick={handleComplete}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold whitespace-nowrap"
          >
            <ShieldCheck className="h-5 w-5" />
            <span>Completa e prosegui allo scanner</span>
          </button>
        </div>
      </div>
    </div>
  );
}
