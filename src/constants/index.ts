import type { SlideshowSettings, FrameSettings, GestureSettings } from '../types';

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

  // Overlay settings
  showClock: true,
  clockPosition: 'top-right',
  clockFormat: '12h',
  showWeather: false,
  weatherPosition: 'top-left',
  weatherUnit: 'fahrenheit',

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

  // Display
  orientation: 'auto',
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
  DEVICE_INFO: '@frame/device_info',
  CONNECTED_DEVICES: '@frame/connected_devices',
  APP_MODE: '@frame/app_mode',
  FRAME_STATE: '@frame/frame_state',
  WEATHER_DATA: '@frame/weather_data',
  WEATHER_LOCATION: '@frame/weather_location',
  CLOUD_ACCOUNTS: '@frame/cloud_accounts',
  NOTIFICATIONS: '@frame/notifications',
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
