import type { SlideshowSettings, FrameSettings, GestureSettings, AccessibilitySettings, Theme, ConnectionApprovalSettings } from '../types';

// Theme presets - matching the themes from FrameProfileScreen
export const THEME_PRESETS: Theme[] = [
  {
    id: 'purple',
    name: 'Purple',
    colors: {
      primary: '#6C63FF',
      primaryDark: '#5A52D5',
      primaryLight: '#8B85FF',
      background: '#1a1a2e',
      backgroundSecondary: '#16213e',
      backgroundTertiary: '#0f3460',
      surface: '#232946',
      text: '#ffffff',
      textSecondary: '#b8b8d1',
      textMuted: '#6c6c8a',
      accent: '#e94560',
      accentSecondary: '#f39c12',
      success: '#2ecc71',
      warning: '#f1c40f',
      error: '#e74c3c',
      heart: '#ff6b6b',
      border: '#3a3a5c',
      cardBackground: '#232946',
      overlay: 'rgba(0, 0, 0, 0.7)',
      overlayLight: 'rgba(0, 0, 0, 0.4)',
      avatarColors: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'],
    },
  },
  {
    id: 'blue',
    name: 'Blue',
    colors: {
      primary: '#3B82F6',
      primaryDark: '#2563EB',
      primaryLight: '#60A5FA',
      background: '#0f172a',
      backgroundSecondary: '#1e293b',
      backgroundTertiary: '#334155',
      surface: '#1e293b',
      text: '#ffffff',
      textSecondary: '#cbd5e1',
      textMuted: '#64748b',
      accent: '#06b6d4',
      accentSecondary: '#f59e0b',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      heart: '#f43f5e',
      border: '#334155',
      cardBackground: '#1e293b',
      overlay: 'rgba(0, 0, 0, 0.7)',
      overlayLight: 'rgba(0, 0, 0, 0.4)',
      avatarColors: ['#3B82F6', '#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#6366f1', '#14b8a6'],
    },
  },
  {
    id: 'green',
    name: 'Green',
    colors: {
      primary: '#10B981',
      primaryDark: '#059669',
      primaryLight: '#34D399',
      background: '#14201e',
      backgroundSecondary: '#1a2e28',
      backgroundTertiary: '#1f3d35',
      surface: '#1a2e28',
      text: '#ffffff',
      textSecondary: '#d1fae5',
      textMuted: '#6ee7b7',
      accent: '#14b8a6',
      accentSecondary: '#84cc16',
      success: '#22c55e',
      warning: '#eab308',
      error: '#ef4444',
      heart: '#f43f5e',
      border: '#2f4f43',
      cardBackground: '#1a2e28',
      overlay: 'rgba(0, 0, 0, 0.7)',
      overlayLight: 'rgba(0, 0, 0, 0.4)',
      avatarColors: ['#10B981', '#14b8a6', '#84cc16', '#22c55e', '#06b6d4', '#0ea5e9', '#6366f1', '#8b5cf6'],
    },
  },
  {
    id: 'orange',
    name: 'Orange',
    colors: {
      primary: '#F59E0B',
      primaryDark: '#D97706',
      primaryLight: '#FBB928',
      background: '#1e1a14',
      backgroundSecondary: '#2a241a',
      backgroundTertiary: '#3d3426',
      surface: '#2a241a',
      text: '#ffffff',
      textSecondary: '#fef3c7',
      textMuted: '#fbbf24',
      accent: '#f97316',
      accentSecondary: '#fb923c',
      success: '#10b981',
      warning: '#eab308',
      error: '#ef4444',
      heart: '#f43f5e',
      border: '#4d4024',
      cardBackground: '#2a241a',
      overlay: 'rgba(0, 0, 0, 0.7)',
      overlayLight: 'rgba(0, 0, 0, 0.4)',
      avatarColors: ['#F59E0B', '#f97316', '#fb923c', '#fbbf24', '#eab308', '#facc15', '#fde047', '#fef08a'],
    },
  },
  {
    id: 'pink',
    name: 'Pink',
    colors: {
      primary: '#EC4899',
      primaryDark: '#DB2777',
      primaryLight: '#F472B6',
      background: '#1e1419',
      backgroundSecondary: '#2a1a24',
      backgroundTertiary: '#3d2635',
      surface: '#2a1a24',
      text: '#ffffff',
      textSecondary: '#fce7f3',
      textMuted: '#f9a8d4',
      accent: '#a855f7',
      accentSecondary: '#d946ef',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      heart: '#f43f5e',
      border: '#4d2640',
      cardBackground: '#2a1a24',
      overlay: 'rgba(0, 0, 0, 0.7)',
      overlayLight: 'rgba(0, 0, 0, 0.4)',
      avatarColors: ['#EC4899', '#f472b6', '#a855f7', '#d946ef', '#f43f5e', '#fb7185', '#c084fc', '#e879f9'],
    },
  },
  {
    id: 'teal',
    name: 'Teal',
    colors: {
      primary: '#14B8A6',
      primaryDark: '#0D9488',
      primaryLight: '#2DD4BF',
      background: '#141e1e',
      backgroundSecondary: '#1a2a2a',
      backgroundTertiary: '#263d3d',
      surface: '#1a2a2a',
      text: '#ffffff',
      textSecondary: '#ccfbf1',
      textMuted: '#5eead4',
      accent: '#06b6d4',
      accentSecondary: '#0891b2',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      heart: '#f43f5e',
      border: '#2f4f4f',
      cardBackground: '#1a2a2a',
      overlay: 'rgba(0, 0, 0, 0.7)',
      overlayLight: 'rgba(0, 0, 0, 0.4)',
      avatarColors: ['#14B8A6', '#06b6d4', '#0891b2', '#22d3ee', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1'],
    },
  },
];

export const DEFAULT_THEME = THEME_PRESETS[0]; // Purple theme

// Legacy COLORS constant - kept for backwards compatibility during migration
export const COLORS = {
  // Primary colors
  primary: '#6C63FF',
  primaryDark: '#5A52D5',
  primaryLight: '#8B85FF',

  // Background colors
  background: '#1a1a2e',
  backgroundSecondary: '#16213e',
  backgroundTertiary: '#0f3460',
  surface: '#232946',

  // Text colors
  text: '#ffffff',
  textSecondary: '#b8b8d1',
  textMuted: '#6c6c8a',

  // Accent colors
  accent: '#e94560',
  accentSecondary: '#f39c12',
  success: '#2ecc71',
  warning: '#f1c40f',
  error: '#e74c3c',
  heart: '#ff6b6b',

  // UI colors
  border: '#3a3a5c',
  cardBackground: '#232946',
  overlay: 'rgba(0, 0, 0, 0.7)',
  overlayLight: 'rgba(0, 0, 0, 0.4)',

  // Avatar colors for connected users
  avatarColors: [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  ],
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  title: 40,
  clock: 64,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 999,
};

// Full Frameo-style slideshow settings
export const DEFAULT_SLIDESHOW_SETTINGS: SlideshowSettings = {
  // Basic settings
  transitionDuration: 1000,
  displayDuration: 10000,
  transitionType: 'fade',
  shuffle: false,
  loop: true,

  // Video settings
  videoAutoplay: true,
  videoMuted: false,
  videoLoop: false,

  // Display settings
  photoFit: 'contain',
  kenBurnsEffect: true,
  showCaptions: true,
  captionPosition: 'bottom',
  captionSize: 'medium',

  // Overlay settings (legacy)
  showClock: true,
  clockPosition: 'top-right',
  clockFormat: '12h',
  showWeather: false,
  weatherPosition: 'top-left',
  weatherUnit: 'fahrenheit',

  // Widget system
  widgets: [
    {
      id: 'default-clock',
      type: 'clock',
      enabled: true,
      x: 85,
      y: 5,
      width: 15,
      height: 10,
      settings: { clockFormat: '12h', showDate: true },
      opacity: 0.9,
    },
    {
      id: 'default-weather',
      type: 'weather',
      enabled: false,
      x: 5,
      y: 5,
      width: 20,
      height: 12,
      settings: { weatherUnit: 'fahrenheit', showForecast: true },
      opacity: 0.9,
    },
    {
      id: 'default-caption',
      type: 'caption',
      enabled: true,
      x: 5,
      y: 88,
      width: 90,
      height: 10,
      settings: { showSender: true },
      opacity: 0.8,
    },
  ],

  // Advanced
  brightness: 100,
  autoHideOverlays: true,
  overlayTimeout: 5000,
};

export const DEFAULT_FRAME_SETTINGS: FrameSettings = {
  name: 'My Frame',
  inviteCode: '',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  language: 'en',
  themeId: 'purple', // Default theme

  // Display
  orientation: 'auto',
  lockOrientation: false,
  screenTimeout: 0,

  // Schedule
  scheduleEnabled: false,
  wakeTime: '07:00',
  sleepTime: '22:00',
  scheduleDays: [0, 1, 2, 3, 4, 5, 6],

  // Notifications
  notifyOnNewPhotos: true,
  notifyOnReactions: true,
  notifySound: true,

  // Privacy
  requireApproval: true,
  hidePhotoInfo: false,

  // Storage
  autoDeleteAfterDays: 0,
  maxStorageMB: 5000,
};

export const DEFAULT_GESTURE_SETTINGS: GestureSettings = {
  swipeLeftAction: 'next',
  swipeRightAction: 'previous',
  swipeUpAction: 'toggle_info',
  swipeDownAction: 'show_menu',
  doubleTapAction: 'toggle_favorite',
  longPressAction: 'show_menu',
};

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  // Screen reader
  screenReaderEnabled: false,

  // Visual
  highContrastMode: false,
  largeText: false,
  fontScale: 1.0,
  reducedMotion: false,

  // Interaction
  hapticFeedback: true,
  soundEffects: false,

  // Display
  boldText: false,
  buttonShapes: false,
  increaseContrast: false,
};

export const DEFAULT_CONNECTION_APPROVAL_SETTINGS: ConnectionApprovalSettings = {
  requireApproval: true,
  approvalMethod: 'simple',
  approvalPin: undefined,
  requestExpirationHours: 24,
  autoRejectExpired: true,
  notifyOnRequest: true,
  notifySound: true,
  notifyVibration: true,
};

export const TRANSITION_OPTIONS = [
  { label: 'Fade', value: 'fade' },
  { label: 'Slide', value: 'slide' },
  { label: 'Zoom', value: 'zoom' },
  { label: 'Dissolve', value: 'dissolve' },
  { label: 'Flip', value: 'flip' },
  { label: 'None', value: 'none' },
];

export const DISPLAY_DURATION_OPTIONS = [
  { label: '3 seconds', value: 3000 },
  { label: '5 seconds', value: 5000 },
  { label: '10 seconds', value: 10000 },
  { label: '15 seconds', value: 15000 },
  { label: '30 seconds', value: 30000 },
  { label: '1 minute', value: 60000 },
  { label: '2 minutes', value: 120000 },
  { label: '5 minutes', value: 300000 },
];

export const PHOTO_FIT_OPTIONS = [
  { label: 'Fit (show entire photo)', value: 'contain' },
  { label: 'Fill (crop to fill screen)', value: 'cover' },
  { label: 'Stretch', value: 'fill' },
  { label: 'Smart (auto fit/fill)', value: 'smart' },
];

export const CAPTION_SIZE_OPTIONS = [
  { label: 'Small', value: 'small' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
];

export const CLOCK_FORMAT_OPTIONS = [
  { label: '12-hour (1:30 PM)', value: '12h' },
  { label: '24-hour (13:30)', value: '24h' },
];

export const POSITION_OPTIONS = [
  { label: 'Top Left', value: 'top-left' },
  { label: 'Top Right', value: 'top-right' },
  { label: 'Bottom Left', value: 'bottom-left' },
  { label: 'Bottom Right', value: 'bottom-right' },
];

export const REACTION_EMOJIS = ['❤️', '😍', '😂', '👍', '🎉', '😮'];

export const SERVER_PORT = 8765;

export const STORAGE_KEYS = {
  ALBUMS: '@frame/albums',
  SLIDESHOW_SETTINGS: '@frame/slideshow_settings',
  FRAME_SETTINGS: '@frame/frame_settings',
  GESTURE_SETTINGS: '@frame/gesture_settings',
  ACCESSIBILITY_SETTINGS: '@frame/accessibility_settings',
  DEVICE_INFO: '@frame/device_info',
  CONNECTED_DEVICES: '@frame/connected_devices',
  APP_MODE: '@frame/app_mode',
  FRAME_STATE: '@frame/frame_state',
  WEATHER_DATA: '@frame/weather_data',
  WEATHER_LOCATION: '@frame/weather_location',
  CLOUD_ACCOUNTS: '@frame/cloud_accounts',
  NOTIFICATIONS: '@frame/notifications',
  // Connection approval system
  TRUSTED_DEVICES: '@frame/trusted_devices',
  BLOCKED_DEVICES: '@frame/blocked_devices',
  CONNECTION_HISTORY: '@frame/connection_history',
  CONNECTION_APPROVAL_SETTINGS: '@frame/connection_approval_settings',
  // Legacy key for backwards compatibility
  SETTINGS: '@frame/settings',
};

export const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

// Generate a random invite code
export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// Format invite code for display (XXXX-XXXX)
export function formatInviteCode(code: string): string {
  if (code.length !== 8) return code;
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

// Parse and validate invite code
export function parseInviteCode(code: string): {
  valid: boolean;
  deviceId?: string;
  deviceName?: string;
} | null {
  // Remove hyphens and convert to uppercase
  const cleaned = code.toUpperCase().replace(/-/g, '');

  if (cleaned.length !== 8) {
    return null;
  }

  // Validate characters
  const validChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (const char of cleaned) {
    if (!validChars.includes(char)) {
      return null;
    }
  }

  // TODO: In production, this would validate against a database or lookup service
  // For now, we return basic validation
  return {
    valid: true,
    deviceId: cleaned,  // Use code as device ID for now
    deviceName: 'Frame Device',  // Would be fetched from server/P2P
  };
}
