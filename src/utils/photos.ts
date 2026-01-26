import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { v4 as uuidv4 } from 'uuid';
import { MediaItem, Photo, MediaType } from '../types';
import { copyMediaToStorage, copyThumbnailToStorage, isPermanentUri } from '../services/mediaStorageService';

export async function requestMediaPermissions(): Promise<boolean> {
  try {
    // Pass false to avoid requesting AUDIO permission on Android
    const { status, accessPrivileges } = await MediaLibrary.requestPermissionsAsync(false);
    return status === 'granted' || accessPrivileges === 'limited';
  } catch (error) {
    console.warn('Media library permissions not available:', error);
    // This can happen in Expo Go on Android due to permission restrictions
    return false;
  }
}

export async function pickMedia(): Promise<MediaItem[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images', 'videos'],
    allowsMultipleSelection: true,
    quality: 1,
    exif: false,
  });

  if (result.canceled) {
    return [];
  }

  const mediaItems: MediaItem[] = await Promise.all(
    result.assets.map(async (asset) => {
      const isVideo = asset.type === 'video';
      const mediaId = uuidv4();
      let thumbnailUri: string | undefined;
      let permanentUri: string;
      let permanentThumbnailUri: string | undefined;

      try {
        // Copy media file to permanent storage
        permanentUri = await copyMediaToStorage(asset.uri, mediaId);

        // Generate and copy thumbnail for videos
        if (isVideo) {
          try {
            const thumbnail = await VideoThumbnails.getThumbnailAsync(asset.uri, {
              time: 1000, // 1 second into the video
            });
            thumbnailUri = thumbnail.uri;
            // Copy thumbnail to permanent storage
            permanentThumbnailUri = await copyThumbnailToStorage(thumbnailUri, mediaId);
          } catch (e) {
            console.error('Failed to generate video thumbnail:', e);
          }
        }
      } catch (error) {
        console.error('Failed to copy media to permanent storage:', error);
        // Fallback to original URI if copy fails
        permanentUri = asset.uri;
        permanentThumbnailUri = thumbnailUri;
      }

      return {
        id: mediaId,
        uri: permanentUri,
        filename: asset.fileName || `media_${Date.now()}`,
        type: (isVideo ? 'video' : 'photo') as MediaType,
        width: asset.width,
        height: asset.height,
        duration: asset.duration ? asset.duration * 1000 : undefined, // Convert to ms
        thumbnailUri: permanentThumbnailUri,
        createdAt: Date.now(),
        isHidden: false,
        isFavorite: false,
        reactions: [],
      };
    })
  );

  return mediaItems;
}

// Legacy function for backwards compatibility
export async function pickImages(): Promise<Photo[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    quality: 1,
    exif: false,
  });

  if (result.canceled) {
    return [];
  }

  return result.assets.map((asset) => ({
    id: uuidv4(),
    uri: asset.uri,
    filename: asset.fileName || `photo_${Date.now()}`,
    type: 'photo' as const,
    width: asset.width,
    height: asset.height,
    createdAt: Date.now(),
    isHidden: false,
    isFavorite: false,
    reactions: [],
  }));
}

export async function getMediaFromLibrary(limit: number = 50): Promise<MediaItem[]> {
  const hasPermission = await requestMediaPermissions();
  if (!hasPermission) {
    const errorMessage = 'Media library access not available. ' +
      'If using Expo Go on Android, create a development build to access full media library functionality. ' +
      'See: https://docs.expo.dev/develop/development-builds/create-a-build';
    throw new Error(errorMessage);
  }

  const { assets } = await MediaLibrary.getAssetsAsync({
    mediaType: [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video],
    first: limit,
    sortBy: [MediaLibrary.SortBy.creationTime],
  });

  const mediaItems: MediaItem[] = await Promise.all(
    assets.map(async (asset) => {
      const isVideo = asset.mediaType === MediaLibrary.MediaType.video;
      let thumbnailUri: string | undefined;

      // Generate thumbnail for videos
      if (isVideo) {
        try {
          const thumbnail = await VideoThumbnails.getThumbnailAsync(asset.uri, {
            time: 1000,
          });
          thumbnailUri = thumbnail.uri;
        } catch (e) {
          console.error('Failed to generate video thumbnail:', e);
        }
      }

      return {
        id: asset.id,
        uri: asset.uri,
        filename: asset.filename,
        type: (isVideo ? 'video' : 'photo') as MediaType,
        width: asset.width,
        height: asset.height,
        duration: asset.duration ? asset.duration * 1000 : undefined,
        thumbnailUri,
        createdAt: asset.creationTime,
        isHidden: false,
        isFavorite: false,
        reactions: [],
      };
    })
  );

  return mediaItems;
}

// Legacy function for backwards compatibility
export async function getPhotosFromLibrary(limit: number = 50): Promise<Photo[]> {
  const hasPermission = await requestMediaPermissions();
  if (!hasPermission) {
    const errorMessage = 'Media library access not available. ' +
      'If using Expo Go on Android, create a development build to access full media library functionality. ' +
      'See: https://docs.expo.dev/develop/development-builds/create-a-build';
    throw new Error(errorMessage);
  }

  const { assets } = await MediaLibrary.getAssetsAsync({
    mediaType: MediaLibrary.MediaType.photo,
    first: limit,
    sortBy: [MediaLibrary.SortBy.creationTime],
  });

  return assets.map((asset) => ({
    id: asset.id,
    uri: asset.uri,
    filename: asset.filename,
    type: 'photo' as const,
    width: asset.width,
    height: asset.height,
    createdAt: asset.creationTime,
    isHidden: false,
    isFavorite: false,
    reactions: [],
  }));
}

export function shuffleMedia<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Alias for backwards compatibility
export const shufflePhotos = shuffleMedia;

// Get media display duration (for videos, use actual duration)
export function getMediaDisplayDuration(media: MediaItem, defaultDuration: number): number {
  if (media.type === 'video' && media.duration) {
    return media.duration;
  }
  return defaultDuration;
}

// Format duration for display
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
