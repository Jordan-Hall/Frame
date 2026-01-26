import { Platform } from 'react-native';
import { MediaItem } from '../types';

// Conditionally import CastContext only on native platforms
let CastContext: any;
if (Platform.OS !== 'web') {
  CastContext = require('react-native-google-cast').CastContext;
}

// Cast receiver app ID - using default media receiver for development
const DEFAULT_RECEIVER_APP_ID = 'CC1AD845';

export interface CastDevice {
  id: string;
  name: string;
  isConnected: boolean;
}

export interface CastStateInfo {
  isAvailable: boolean;
  isConnected: boolean;
  currentDevice: CastDevice | null;
  castState: string;
}

class ChromecastService {
  private static instance: ChromecastService;
  private initialized: boolean = false;
  private stateListeners: Set<(state: CastStateInfo) => void> = new Set();

  private constructor() {}

  static getInstance(): ChromecastService {
    if (!ChromecastService.instance) {
      ChromecastService.instance = new ChromecastService();
    }
    return ChromecastService.instance;
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // The CastContext is automatically initialized by the library plugin
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize Chromecast:', error);
    }
  }

  addStateListener(listener: (state: CastStateInfo) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  notifyStateChange(state: CastStateInfo): void {
    this.stateListeners.forEach((listener) => listener(state));
  }

  async showCastDialog(): Promise<void> {
    if (Platform.OS === 'web' || !CastContext) return;
    try {
      await CastContext.showCastDialog();
    } catch (error) {
      console.error('Failed to show cast dialog:', error);
    }
  }

  async showExpandedControls(): Promise<void> {
    if (Platform.OS === 'web' || !CastContext) return;
    try {
      await CastContext.showExpandedControls();
    } catch (error) {
      console.error('Failed to show expanded controls:', error);
    }
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}

export const chromecastService = ChromecastService.getInstance();

// Helper function to build media info for casting photos/videos
export function buildPhotoMediaInfo(media: MediaItem, albumName?: string) {
  const isVideo = media.type === 'video';
  return {
    contentUrl: media.uri,
    contentType: isVideo ? 'video/mp4' : 'image/jpeg',
    metadata: {
      type: isVideo ? ('movie' as const) : ('photo' as const),
      title: media.filename,
      images: media.thumbnailUri ? [{ url: media.thumbnailUri }] : [{ url: media.uri }],
    },
  };
}

// Helper to check if Chromecast is supported on current platform
export function isChromecastSupported(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}
