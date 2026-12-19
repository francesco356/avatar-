export type AvatarId = 'bunny' | 'teddy' | 'robot' | 'custom';
export type StageBackground = 'beach' | 'park' | 'livingroom' | 'minimal' | 'custom';
export type AvatarSize = 'small' | 'medium' | 'large';
export type AccentColor = 'teal' | 'indigo' | 'emerald' | 'amber';
export type FontScale = 'normal' | 'large' | 'xlarge';
export type ProfileType = 'senior' | 'minor' | 'adult';
export type NavTab = 'avatar' | 'permessi' | 'impara' | 'famiglia' | 'modifiche';
export type AiEngineMode = 'local' | 'hybrid' | 'cloud';
export type AiEngineUsed = 'local' | 'cloud';
export type AutonomyMode = 'guide' | 'confirm' | 'auto';

export type PermissionCategory =
  | 'browser'
  | 'apps'
  | 'settings'
  | 'files'
  | 'mail'
  | 'calendar';

export type AppWindow =
  | 'none'
  | 'files'
  | 'mail'
  | 'calendar'
  | 'settings'
  | 'browser'
  | 'apps'
  | 'whatsapp'
  | 'youtube'
  | 'vault';

export type FileFolder = 'root' | 'download';

export type AvatarMood = 'idle' | 'speaking' | 'walking' | 'pointing' | 'warning' | 'listening';

export interface PermissionItem {
  id: PermissionCategory;
  label: string;
  description: string;
  allowed: boolean;
  scanned: boolean;
}

export interface SampleFile {
  id: string;
  name: string;
  folder: FileFolder;
  type: 'image' | 'pdf';
  category: 'auto' | 'documento' | 'famiglia';
  size: string;
  date: string;
  imageUrl?: string;
  previewText?: string;
  lockedReadOnly?: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  fontScale: FontScale;
  avatarId: AvatarId;
  customAvatarDataUrl: string | null;
  backgroundId: StageBackground;
  customBackgroundDataUrl: string | null;
  avatarName: string;
  avatarSize: AvatarSize;
  accentColor: AccentColor;
  speechRate: number;
  voiceURI: string;
  simplifiedMode: boolean;
  userName: string;
  profileType: ProfileType;
  aiEngineMode: AiEngineMode;
  autonomyMode: AutonomyMode;
  screenReadingEnabled: boolean;
  privacyShieldEnabled: boolean;
  continuousVoiceMode: boolean;
}

export interface BiometricStatus {
  completed: boolean;
  cameraEnabled: boolean;
  faceVerified: boolean;
  microphoneEnabled: boolean;
  fingerprintVerified: boolean;
  ownerVerifiedAt: string | null;
}

export interface ConsentRequest {
  id: string;
  title: string;
  description: string;
  previousStepLabel?: string;
  onProceed: () => void;
  onGoBack?: () => void;
  onCancel?: () => void;
}

export interface ActivityEntry {
  id: string;
  time: string;
  message: string;
  type: 'info' | 'consent' | 'blocked' | 'tutor' | 'lesson';
}

export interface RemoteRequest {
  id: string;
  userName: string;
  profileType: ProfileType;
  actionLabel: string;
  details: string;
  status: 'pending' | 'approved' | 'denied';
  createdAt: string;
  resolvedBy?: string;
}

export interface TutorMessage {
  id: string;
  sender: 'tutor' | 'user';
  text: string;
  createdAt: string;
}

export interface FamilyState {
  pairingCode: string;
  tutorConnected: boolean;
  tutorName: string;
  requests: RemoteRequest[];
  messages: TutorMessage[];
  liveHelpActive: boolean;
  lastUpdated: string;
  sosAlerts?: SosAlert[];
  delegates?: AuthorizedDelegate[];
  remotePointer?: RemotePointer | null;
}

export interface AssistantActionResponse {
  spokenReply: string;
  action:
    | 'none'
    | 'open_files'
    | 'open_download'
    | 'open_file'
    | 'ask_car_choice'
    | 'close_file'
    | 'close_all'
    | 'open_mail'
    | 'open_calendar'
    | 'open_settings'
    | 'open_browser'
    | 'open_apps'
    | 'open_whatsapp'
    | 'whatsapp_call_daughter'
    | 'open_youtube'
    | 'youtube_cartoons'
    | 'open_privacy_vault'
    | 'stop_all'
    | 'request_consent'
    | 'financial_blocked'
    | 'start_scanner'
    | 'request_tutor_help'
    | 'start_tutorial'
    | 'open_sign_language';
  targetFileId: string;
  requiresConsent: boolean;
  consentTitle: string;
  consentDescription: string;
  tutorialStep: string;
  financialBlockedReason: string;
  requiresPermissionCategory: string;
}

export interface SignLanguageResult {
  detectedText: string;
  confidence: 'alta' | 'media' | 'bassa' | 'nessuna';
  gestureDescription: string;
  shouldSpeak: boolean;
  signTip: string;
}

export interface ScamCheckResult {
  riskLevel: 'sicuro' | 'attenzione' | 'pericolo';
  verdict: string;
  explanation: string;
  redFlags: string[];
  recommendedAction: string;
  shouldAlertTutor: boolean;
}

export interface MedicationReminder {
  id: string;
  name: string;
  time: string;
  dosage: string;
  note: string;
  takenToday: boolean;
  enabled: boolean;
}

export interface QuickContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  color: string;
}

export interface ChildControlSettings {
  enabled: boolean;
  studyMode: boolean;
  allowedStart: string;
  allowedEnd: string;
  ageTier: '6-9' | '10-13' | '14-17';
  blockInAppPurchases: boolean;
  dailyLimitMinutes: number;
  allowedApps: {
    files: boolean;
    mail: boolean;
    calendar: boolean;
    browser: boolean;
    whatsapp: boolean;
    youtube: boolean;
  };
}

export interface AntiMistakeSettings {
  lockUninstall: boolean;
  lockWifiToggle: boolean;
  lockVolumeMute: boolean;
  autoReadNotifications: boolean;
}

export interface AuthorizedDelegate {
  id: string;
  name: string;
  relation: string;
  accessLevel: 'completo' | 'solo_aiuto' | 'solo_promemoria';
  expiresLabel: string;
  active: boolean;
}

export interface SosAlert {
  id: string;
  userName: string;
  time: string;
  coordsLabel: string;
  note: string;
  resolved: boolean;
}

export interface RemotePointer {
  x: number;
  y: number;
  label: string;
  updatedAt: number;
}

export interface GuideAnnotation {
  x: number;
  y: number;
  label: string;
  stepText: string;
  variant: 'guide' | 'acting' | 'blocked';
}

export type DetectedRole = 'admin' | 'adult' | 'minor' | 'unknown';
export type MediaKind = 'avatar' | 'background';
export type MediaStyle = 'cartoon' | 'plush' | 'realistic' | 'watercolor';

export interface AdminSecurityState {
  primaryAdminName: string;
  adminPin: string;
  requireAdminForSystemChanges: boolean;
  allowMinorCreativeAvatars: boolean;
  detectedRole: DetectedRole;
  minorBlockedAttempts: number;
  setupAt: string | null;
}

export interface GeneratedAsset {
  id: string;
  kind: MediaKind;
  label: string;
  prompt: string;
  style: MediaStyle;
  dataUrl: string;
  createdAt: string;
}

export type AccessibilityProfilePreset =
  | 'standard'
  | 'motor'
  | 'visual'
  | 'hearing'
  | 'cognitive'
  | 'custom';

export interface AccessibilitySettings {
  preset: AccessibilityProfilePreset;
  // Motor
  headTrackingEnabled: boolean;
  switchControlEnabled: boolean;
  switchScanIntervalMs: number;
  // Visual
  highContrast: boolean;
  magnifierZoom: 1 | 1.25 | 1.5;
  contextualDescription: boolean;
  // Hearing & Speech
  liveCaptions: boolean;
  soundAlerts: boolean;
  adaptiveSpeech: boolean;
  // Cognitive & Neurodivergent
  zeroDistractionMode: boolean;
  sensoryCalmMode: boolean;
  frustrationDetection: boolean;
}

export interface SceneDescriptionResult {
  summary: string;
  visibleText: string;
  objectCategory: 'medicinale' | 'documento' | 'oggetto' | 'persona' | 'altro';
  safetyNote: string;
}
