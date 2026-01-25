import { useCallback, useEffect } from 'react';
import {
  useCastState,
  useCastSession,
  useRemoteMediaClient,
  CastState,
  CastSession,
} from 'react-native-google-cast';
import { MediaItem } from '../types';
import { chromecastService, buildPhotoMediaInfo, isChromecastSupported } from '../services/chromecastService';

interface UseChromecastReturn {
  isAvailable: boolean;
  isConnected: boolean;
  deviceName: string | null;
  castState: CastState | null;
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
  // Use the library's built-in hooks
  const castState = useCastState();
  const castSession = useCastSession();
  const client = useRemoteMediaClient();

  const isConnected = castState === CastState.CONNECTED;
  const isAvailable = isChromecastSupported() && castState !== CastState.NO_DEVICES_AVAILABLE;

  useEffect(() => {
    chromecastService.initialize();
  }, []);

  const showCastDialog = useCallback(async () => {
    await chromecastService.showCastDialog();
  }, []);

  const showExpandedControls = useCallback(async () => {
    await chromecastService.showExpandedControls();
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
        await (castSession as CastSession & { end?: () => Promise<void> }).end?.();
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
