import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { MediaItem } from '../types';

// Conditionally import google-cast only on native platforms
let CastState: any;
let chromecastService: any, buildPhotoMediaInfo: any, isChromecastSupported: any;
let googleCastAvailable = false;

// Check if Google Cast native module is actually available (not just importable)
function checkGoogleCastAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    const googleCast = require('react-native-google-cast');
    // Try to access CastContext to see if the native module is actually initialized
    const CastContext = googleCast.CastContext;
    // If CastContext exists and can get state without throwing, it's available
    if (CastContext && typeof CastContext.getCastState === 'function') {
      // This will throw if native module isn't properly linked
      CastContext.getCastState();
      return true;
    }
    return false;
  } catch (e) {
    // Native module not available (e.g., running in Expo Go)
    return false;
  }
}

if (Platform.OS !== 'web') {
  try {
    const googleCast = require('react-native-google-cast');
    CastState = googleCast.CastState;

    const chromecastModule = require('../services/chromecastService');
    chromecastService = chromecastModule.chromecastService;
    buildPhotoMediaInfo = chromecastModule.buildPhotoMediaInfo;
    isChromecastSupported = chromecastModule.isChromecastSupported;
    
    // Only mark as available if native module is actually working
    googleCastAvailable = checkGoogleCastAvailable();
  } catch (e) {
    console.warn('Google Cast not available:', e);
    googleCastAvailable = false;
  }
}

interface UseChromecastReturn {
  isAvailable: boolean;
  isConnected: boolean;
  deviceName: string | null;
  castState: any;
  showCastDialog: () => Promise<void>;
  showExpandedControls: () => Promise<void>;
  castPhoto: (photo: MediaItem, albumName?: string) => Promise<void>;
  castSlideshow: (photos: MediaItem[], albumName: string, displayDuration: number) => Promise<void>;
  stopCasting: () => Promise<void>;
  endSession: () => Promise<void>;
  nextPhoto: () => Promise<void>;
  previousPhoto: () => Promise<void>;
}

// Stub return value for when Chromecast is not available
const stubReturn: UseChromecastReturn = {
  isAvailable: false,
  isConnected: false,
  deviceName: null,
  castState: null,
  showCastDialog: async () => {},
  showExpandedControls: async () => {},
  castPhoto: async () => {},
  castSlideshow: async () => {},
  stopCasting: async () => {},
  endSession: async () => {},
  nextPhoto: async () => {},
  previousPhoto: async () => {},
};

// Native implementation component that safely uses the hooks
function useNativeChromecast(): UseChromecastReturn {
  const [castState, setCastState] = useState<any>(null);
  const [castSession, setCastSession] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!googleCastAvailable) return;

    let mounted = true;
    let stateSubscription: any;
    let sessionSubscription: any;

    const init = async () => {
      try {
        const googleCast = require('react-native-google-cast');
        const CastContext = googleCast.CastContext;

        if (!CastContext) return;

        // Initialize service
        if (chromecastService?.initialize) {
          await chromecastService.initialize();
        }

        // Get initial state
        try {
          const state = await CastContext.getCastState();
          if (mounted) setCastState(state);
        } catch (e) {
          console.warn('Failed to get initial cast state:', e);
        }

        // Subscribe to state changes
        stateSubscription = CastContext.onCastStateChanged((state: any) => {
          if (mounted) setCastState(state);
        });

        // Subscribe to session changes
        sessionSubscription = googleCast.SessionManager?.onSessionStarted?.((session: any) => {
          if (mounted) {
            setCastSession(session);
            setClient(session?.client ?? null);
          }
        });

        if (mounted) setInitialized(true);
      } catch (error) {
        console.warn('Failed to initialize Chromecast:', error);
      }
    };

    init();

    return () => {
      mounted = false;
      stateSubscription?.remove?.();
      sessionSubscription?.remove?.();
    };
  }, []);

  const isConnected = castState === CastState?.CONNECTED;
  const isAvailable = isChromecastSupported?.() && castState !== CastState?.NO_DEVICES_AVAILABLE;

  const showCastDialog = useCallback(async () => {
    if (chromecastService?.showCastDialog) {
      await chromecastService.showCastDialog();
    }
  }, []);

  const showExpandedControls = useCallback(async () => {
    if (chromecastService?.showExpandedControls) {
      await chromecastService.showExpandedControls();
    }
  }, []);

  const castPhoto = useCallback(async (photo: MediaItem, albumName?: string) => {
    if (!client) {
      console.warn('No remote media client available');
      return;
    }
    try {
      const mediaInfo = buildPhotoMediaInfo(photo, albumName);
      await client.loadMedia({
        mediaInfo,
        autoplay: true,
      });
    } catch (error) {
      console.error('Failed to cast photo:', error);
    }
  }, [client]);

  const castSlideshow = useCallback(
    async (photos: MediaItem[], albumName: string, displayDuration: number) => {
      if (!client || photos.length === 0) {
        console.warn('No remote media client or empty photos');
        return;
      }
      try {
        // Load the first photo
        const mediaInfo = buildPhotoMediaInfo(photos[0], albumName);
        await client.loadMedia({
          mediaInfo,
          autoplay: true,
        });
      } catch (error) {
        console.error('Failed to cast slideshow:', error);
      }
    },
    [client]
  );

  const stopCasting = useCallback(async () => {
    if (!client) return;
    try {
      await client.stop();
    } catch (error) {
      console.error('Failed to stop casting:', error);
    }
  }, [client]);

  const endSession = useCallback(async () => {
    try {
      if (castSession) {
        await (castSession as any)?.end?.();
      }
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  }, [castSession]);

  const nextPhoto = useCallback(async () => {
    if (!client) return;
    try {
      await client.queueNext();
    } catch (error) {
      console.error('Failed to skip to next photo:', error);
    }
  }, [client]);

  const previousPhoto = useCallback(async () => {
    if (!client) return;
    try {
      await client.queuePrev();
    } catch (error) {
      console.error('Failed to go to previous photo:', error);
    }
  }, [client]);

  const deviceName = castSession
    ? (castSession as unknown as { device?: { friendlyName?: string } }).device?.friendlyName ?? 'Cast Device'
    : null;

  return {
    isAvailable,
    isConnected,
    deviceName,
    castState: castState ?? null,
    showCastDialog,
    showExpandedControls,
    castPhoto,
    castSlideshow,
    stopCasting,
    endSession,
    nextPhoto,
    previousPhoto,
  };
}

export function useChromecast(): UseChromecastReturn {
  // Always call hooks unconditionally to respect React's rules of hooks
  const nativeResult = useNativeChromecast();

  // Return stub if not on a supported platform or if native module isn't available
  if (Platform.OS === 'web' || !googleCastAvailable) {
    return stubReturn;
  }

  return nativeResult;
}
