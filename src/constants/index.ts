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

  // UI colors
  border: '#3a3a5c',
  cardBackground: '#232946',
  overlay: 'rgba(0, 0, 0, 0.7)',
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
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 999,
};

export const DEFAULT_SLIDESHOW_SETTINGS = {
  transitionDuration: 1000,
  displayDuration: 5000,
  transitionType: 'fade' as const,
  shuffle: false,
  loop: true,
};

export const TRANSITION_OPTIONS = [
  { label: 'Fade', value: 'fade' },
  { label: 'Slide', value: 'slide' },
  { label: 'Zoom', value: 'zoom' },
  { label: 'None', value: 'none' },
];

export const DISPLAY_DURATION_OPTIONS = [
  { label: '3 seconds', value: 3000 },
  { label: '5 seconds', value: 5000 },
  { label: '10 seconds', value: 10000 },
  { label: '15 seconds', value: 15000 },
  { label: '30 seconds', value: 30000 },
  { label: '1 minute', value: 60000 },
];

export const SERVER_PORT = 8765;

export const STORAGE_KEYS = {
  ALBUMS: '@frame/albums',
  SETTINGS: '@frame/settings',
  DEVICE_INFO: '@frame/device_info',
  CONNECTED_DEVICES: '@frame/connected_devices',
  APP_MODE: '@frame/app_mode',
  FRAME_STATE: '@frame/frame_state',
};
