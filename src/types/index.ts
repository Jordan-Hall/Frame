// Media types
export type MediaType = 'photo' | 'video';

export interface MediaItem {
  id: string;
  uri: string;
  filename: string;
  type: MediaType;
  width?: number;
  height?: number;
  duration?: number; // Video duration in ms
  thumbnailUri?: string; // Video thumbnail
  createdAt: number;
  // Frameo features
  caption?: string;
  senderId?: string;
  senderName?: string;
  receivedAt?: number;
  isHidden: boolean;
  isFavorite: boolean;
  reactions: Reaction[];
  importSource?: ImportSource;
  // Per-image display settings
  displaySettings?: MediaDisplaySettings;
}

// Per-image display customization
export interface MediaDisplaySettings {
  fitMode: 'contain' | 'cover' | 'fill' | 'smart'; // How image fits screen
  rotation: 0 | 90 | 180 | 270; // Manual rotation override
  zoom: number; // 1.0 = normal, 1.5 = 150%
  panX: number; // Horizontal offset (-1 to 1)
  panY: number; // Vertical offset (-1 to 1)
  flipHorizontal: boolean;
  flipVertical: boolean;
  brightness: number; // 0.5 - 1.5, default 1.0
  contrast: number; // 0.5 - 1.5, default 1.0
}

// Legacy Photo type for compatibility
export interface Photo extends MediaItem {
  type: 'photo';
}

export interface Video extends MediaItem {
  type: 'video';
  duration: number;
  thumbnailUri: string;
}

export interface Reaction {
  id: string;
  emoji: string;
  userId: string;
  userName: string;
  createdAt: number;
}

export type ImportSource = 'local' | 'google_photos' | 'dropbox' | 'received';

export interface Album {
  id: string;
  name: string;
  photos: MediaItem[];
  coverPhoto?: string;
  createdAt: number;
  updatedAt: number;
  isDefault?: boolean;
  // Smart album features
  isSmartAlbum?: boolean;
  smartFilter?: SmartAlbumFilter;
  // Trash system
  isTrashed?: boolean;
  trashedAt?: number;  // When moved to trash
  deletesAt?: number;  // When it will be permanently deleted (30 days after trashedAt)
}

export interface SmartAlbumFilter {
  type: 'favorites' | 'recent' | 'hidden' | 'videos' | 'fromPerson';
  personId?: string;
  dateRange?: { start: number; end: number };
}

export interface ConnectedDevice {
  id: string;
  name: string;
  type: 'wifi' | 'bluetooth';
  address: string;
  connectedAt: number;
  approved: boolean;
  avatarColor?: string;
  lastActiveAt?: number;
  photoCount?: number;
}

export interface PendingConnection {
  id: string;
  deviceName: string;
  deviceId: string;
  type: 'wifi' | 'bluetooth';
  address: string;
  requestedAt: number;
  expiresAt?: number; // Auto-reject after this time (24 hours by default)
}

// Trusted device that will be auto-approved
export interface TrustedDevice {
  deviceId: string;
  deviceName: string;
  trustedAt: number;
  addedBy: 'manual' | 'auto'; // manual = user added, auto = from "always trust" option
}

// Blocked device that will be auto-rejected
export interface BlockedDevice {
  deviceId: string;
  deviceName: string;
  blockedAt: number;
  reason?: string;
}

// Connection history record
export interface ConnectionHistoryRecord {
  id: string;
  deviceId: string;
  deviceName: string;
  type: 'wifi' | 'bluetooth';
  action: 'approved' | 'rejected' | 'expired' | 'auto_approved' | 'auto_rejected' | 'disconnected';
  timestamp: number;
  photosReceived?: number;
  sessionDuration?: number; // in milliseconds
}

// Connection approval settings
export interface ConnectionApprovalSettings {
  requireApproval: boolean;
  approvalMethod: 'simple' | 'biometric' | 'pin';
  approvalPin?: string; // 4-6 digit PIN
  requestExpirationHours: number; // Default 24 hours
  autoRejectExpired: boolean;
  notifyOnRequest: boolean;
  notifySound: boolean;
  notifyVibration: boolean;
}

// Slideshow settings with all Frameo features
export interface SlideshowSettings {
  // Basic settings
  transitionDuration: number;
  displayDuration: number;
  transitionType: TransitionType;
  shuffle: boolean;
  loop: boolean;

  // Video settings
  videoAutoplay: boolean;
  videoMuted: boolean;
  videoLoop: boolean;

  // Display settings
  photoFit: PhotoFitMode;
  kenBurnsEffect: boolean;
  showCaptions: boolean;
  captionPosition: CaptionPosition;
  captionSize: 'small' | 'medium' | 'large';

  // Overlay settings (legacy - kept for compatibility)
  showClock: boolean;
  clockPosition: OverlayPosition;
  clockFormat: '12h' | '24h';
  showWeather: boolean;
  weatherPosition: OverlayPosition;
  weatherUnit: 'celsius' | 'fahrenheit';

  // Widget system (new)
  widgets: SlideshowWidget[];

  // Advanced
  brightness: number; // 0-100
  autoHideOverlays: boolean;
  overlayTimeout: number;
}

// Widget types available for slideshow
export type WidgetType = 'clock' | 'weather' | 'caption' | 'date' | 'battery' | 'message' | 'custom-text';

// Slideshow widget configuration
export interface SlideshowWidget {
  id: string;
  type: WidgetType;
  enabled: boolean;
  // Position as percentage of screen (0-100)
  x: number;
  y: number;
  // Size as percentage of screen (5-100)
  width: number;
  height: number;
  // Widget-specific settings
  settings: WidgetSettings;
  // Styling
  opacity: number; // 0-1
  backgroundColor?: string;
  textColor?: string;
  fontSize?: 'small' | 'medium' | 'large';
}

// Widget-specific settings
export interface WidgetSettings {
  // Clock widget
  clockFormat?: '12h' | '24h';
  showSeconds?: boolean;
  showDate?: boolean;
  // Weather widget
  weatherUnit?: 'celsius' | 'fahrenheit';
  showForecast?: boolean;
  // Caption widget
  showSender?: boolean;
  // Custom text widget
  customText?: string;
  // Message widget
  messageText?: string;
  // Date widget
  dateFormat?: 'short' | 'long' | 'full';
}

export type TransitionType = 'fade' | 'slide' | 'zoom' | 'none' | 'dissolve' | 'flip';
export type PhotoFitMode = 'contain' | 'cover' | 'fill' | 'smart';
export type CaptionPosition = 'top' | 'bottom' | 'hidden';
export type OverlayPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

// Theme
export interface ThemeColors {
  // Primary colors
  primary: string;
  primaryDark: string;
  primaryLight: string;

  // Background colors
  background: string;
  backgroundSecondary: string;
  backgroundTertiary: string;
  surface: string;

  // Text colors
  text: string;
  textSecondary: string;
  textMuted: string;

  // Accent colors
  accent: string;
  accentSecondary: string;
  success: string;
  warning: string;
  error: string;
  heart: string;

  // UI colors
  border: string;
  cardBackground: string;
  overlay: string;
  overlayLight: string;

  // Avatar colors
  avatarColors: string[];
}

export interface Theme {
  id: string;
  name: string;
  colors: ThemeColors;
}

// Frame settings
export interface FrameSettings {
  name: string;
  inviteCode: string;
  timezone: string;
  language: string;
  themeId: string; // ID of selected theme preset

  // Display
  orientation: 'auto' | 'portrait' | 'landscape' | 'reverse-portrait' | 'reverse-landscape';
  screenTimeout: number; // minutes, 0 = never
  lockOrientation: boolean; // Lock to current detected orientation

  // Schedule
  scheduleEnabled: boolean;
  wakeTime: string; // HH:mm format
  sleepTime: string; // HH:mm format
  scheduleDays: number[]; // 0-6 for Sun-Sat

  // Notifications
  notifyOnNewPhotos: boolean;
  notifyOnReactions: boolean;
  notifySound: boolean;

  // Privacy
  requireApproval: boolean;
  hidePhotoInfo: boolean;

  // Storage
  autoDeleteAfterDays: number; // 0 = never
  maxStorageMB: number;
}

export interface WeatherForecastItem {
  time: Date;
  temperature: number;
  condition: WeatherCondition;
  icon: string;
}

export interface WeatherData {
  location: string;
  temperature: number;
  condition: WeatherCondition;
  humidity: number;
  icon: string;
  updatedAt: number;
  forecast?: WeatherForecastItem[];
  nextChange?: {
    time: Date;
    condition: WeatherCondition;
    icon: string;
    description: string;
  };
}

export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'stormy' | 'foggy' | 'windy' | 'partly-cloudy';

export interface DeviceInfo {
  id: string;
  name: string;
  isTV: boolean;
  ipAddress: string | null;
  port: number;
  inviteCode?: string;
}

export type AppMode = 'frame' | 'controller';

export interface FrameState {
  currentAlbumId: string | null;
  isPlaying: boolean;
  currentPhotoIndex: number;
  isSleeping: boolean;
  lastInteractionAt: number;
}

// Gesture types
export type GestureAction =
  | 'next'
  | 'previous'
  | 'play_pause'
  | 'toggle_info'
  | 'toggle_favorite'
  | 'hide_photo'
  | 'exit'
  | 'show_menu';

export interface GestureSettings {
  swipeLeftAction: GestureAction;
  swipeRightAction: GestureAction;
  swipeUpAction: GestureAction;
  swipeDownAction: GestureAction;
  doubleTapAction: GestureAction;
  longPressAction: GestureAction;
}

// Accessibility settings
export interface AccessibilitySettings {
  // Screen reader
  screenReaderEnabled: boolean;

  // Visual
  highContrastMode: boolean;
  largeText: boolean;
  fontScale: number; // 0.8 - 2.0
  reducedMotion: boolean;

  // Interaction
  hapticFeedback: boolean;
  soundEffects: boolean;

  // Display
  boldText: boolean;
  buttonShapes: boolean;
  increaseContrast: boolean;
}

// Navigation
export type RootStackParamList = {
  Onboarding: undefined;
  Main: undefined;
  Slideshow: { albumId: string };
  AlbumDetail: { albumId: string };
  CreateAlbum: undefined;
  EditAlbum: { albumId: string };
  MediaDetail: { mediaId: string; albumId: string };
  PhotoEdit: { mediaId: string; albumId: string };
  Settings: undefined;
  FrameSettings: undefined;
  DisplaySettings: undefined;
  ScheduleSettings: undefined;
  GestureSettings: undefined;
  ConnectionRequests: undefined;
  ConnectToFrame: undefined;
  DeviceSetup: undefined;
  CloudImport: undefined;
  InviteCode: undefined;
  EnterInviteCode: undefined;
  PrivacySettings: undefined;
  PrivateAlbum: undefined;
  About: undefined;
  Friends: undefined;
  FrameProfile: undefined;
  WebUpload: undefined;
  SendMessage: undefined;
  Trash: undefined;
  HiddenPhotos: undefined;
  Search: undefined;
  SmartAlbums: undefined;
  BatchOperations: { albumId: string; selectedPhotoIds: string[] };
  Statistics: undefined;
  ConnectionHistory: undefined;
  Storage: undefined;
  Memories: undefined;
  Notifications: undefined;
  ActivityFeed: undefined;
  ThemeCustomization: undefined;
  EditMetadata: { mediaId: string; albumId: string };
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
  FAQ: undefined;
  UserGuide: undefined;
  AccessibilitySettings: undefined;
  ConnectionApprovalSettings: undefined;
  BluetoothPairing: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Albums: undefined;
  Connect: undefined;
  Settings: undefined;
};

// Cloud integration
export interface CloudAccount {
  id: string;
  provider: 'google_photos' | 'dropbox';
  email: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  connectedAt: number;
}

// Notification types
export interface FrameNotification {
  id: string;
  type: 'new_photo' | 'new_connection' | 'reaction' | 'system' | 'live_message';
  title: string;
  message: string;
  mediaId?: string;
  createdAt: number;
  read: boolean;
}

export interface LiveMessage {
  id: string;
  senderName: string;
  senderDeviceId?: string;
  message: string;
  timestamp: number;
  expiresAt: number;
  readAloud?: boolean;
  emoji?: string;
}
