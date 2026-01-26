import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import { MediaItem } from '../types';

// Conditionally import google-cast only on native platforms
let useCastState: any, useCastSession: any, useRemoteMediaClient: any, CastState: any, CastSession: any;
let chromecastService: any, buildPhotoMediaInfo: any, isChromecastSupported: any;

if (Platform.OS !== 'web') {
  const googleCast = require('react-native-google-cast');
  useCastState = googleCast.useCastState;
  useCastSession = googleCast.useCastSession;
  useRemoteMediaClient = googleCast.useRemoteMediaClient;
  CastState = googleCast.CastState;
  CastSession = googleCast.CastSession;

  const chromecastModule = require('../services/chromecastService');
  chromecastService = chromecastModule.chromecastService;
  buildPhotoMediaInfo = chromecastModule.buildPhotoMediaInfo;
  isChromecastSupported = chromecastModule.isChromecastSupported;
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

export function useChromecast(): UseChromecastReturn {
  // On web, return stub values since Chromecast is not supported
  if (Platform.OS === 'web') {
    return {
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
  }

  // Use the library's built-in hooks with null safety
  const castState = useCastState?.() ?? null;
  const castSession = useCastSession?.() ?? null;
  const client = useRemoteMediaClient?.() ?? null;

  const isConnected = castState === CastState?.CONNECTED;
  const isAvailable = isChromecastSupported?.() && castState !== CastState?.NO_DEVICES_AVAILABLE;

  useEffect(() => {
    if (chromecastService?.initialize) {
      chromecastService.initialize();
    }
  }, []);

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
      // Use the cast session's end method if available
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

  // Get device name from session if available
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
