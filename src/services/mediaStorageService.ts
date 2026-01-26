import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

const MEDIA_DIRECTORY = `${FileSystem.documentDirectory}media/`;
const THUMBNAILS_DIRECTORY = `${FileSystem.documentDirectory}thumbnails/`;

/**
 * Initialize media storage directories
 */
export async function initializeMediaStorage(): Promise<void> {
  // Skip file system initialization on web platform
  if (Platform.OS === 'web') {
    console.log('Web platform: Using browser storage instead of file system');
    return;
  }

  try {
    // Create media directory if it doesn't exist
    const mediaInfo = await FileSystem.getInfoAsync(MEDIA_DIRECTORY);
    if (!mediaInfo.exists) {
      await FileSystem.makeDirectoryAsync(MEDIA_DIRECTORY, { intermediates: true });
    }

    // Create thumbnails directory if it doesn't exist
    const thumbInfo = await FileSystem.getInfoAsync(THUMBNAILS_DIRECTORY);
    if (!thumbInfo.exists) {
      await FileSystem.makeDirectoryAsync(THUMBNAILS_DIRECTORY, { intermediates: true });
    }
  } catch (error) {
    console.error('Failed to initialize media storage:', error);
    throw error;
  }
}

/**
 * Copy a media file to permanent storage
 * @param sourceUri - Temporary URI from image picker
 * @param mediaId - Unique ID for the media file
 * @returns Permanent URI in app's document directory
 */
export async function copyMediaToStorage(sourceUri: string, mediaId: string): Promise<string> {
  // On web, just return the source URI (blob URLs or data URLs work directly)
  if (Platform.OS === 'web') {
    return sourceUri;
  }

  try {
    // Extract file extension from source URI
    const extension = sourceUri.split('.').pop()?.split('?')[0] || 'jpg';
    const filename = `${mediaId}.${extension}`;
    const destinationUri = `${MEDIA_DIRECTORY}${filename}`;

    // Check if destination already exists
    const destInfo = await FileSystem.getInfoAsync(destinationUri);
    if (destInfo.exists) {
      // File already exists, return existing URI
      return destinationUri;
    }

    // Copy file to permanent storage
    await FileSystem.copyAsync({
      from: sourceUri,
      to: destinationUri,
    });

    return destinationUri;
  } catch (error) {
    console.error(`Failed to copy media file ${sourceUri}:`, error);
    throw error;
  }
}

/**
 * Copy a thumbnail to permanent storage
 * @param sourceUri - Temporary thumbnail URI
 * @param mediaId - Unique ID for the media file
 * @returns Permanent thumbnail URI
 */
export async function copyThumbnailToStorage(sourceUri: string, mediaId: string): Promise<string> {
  // On web, just return the source URI
  if (Platform.OS === 'web') {
    return sourceUri;
  }

  try {
    const extension = sourceUri.split('.').pop()?.split('?')[0] || 'jpg';
    const filename = `${mediaId}_thumb.${extension}`;
    const destinationUri = `${THUMBNAILS_DIRECTORY}${filename}`;

    // Check if destination already exists
    const destInfo = await FileSystem.getInfoAsync(destinationUri);
    if (destInfo.exists) {
      return destinationUri;
    }

    // Copy thumbnail to permanent storage
    await FileSystem.copyAsync({
      from: sourceUri,
      to: destinationUri,
    });

    return destinationUri;
  } catch (error) {
    console.error(`Failed to copy thumbnail ${sourceUri}:`, error);
    // Return original URI if copy fails
    return sourceUri;
  }
}

/**
 * Delete a media file from permanent storage
 * @param uri - URI of the file to delete
 */
export async function deleteMediaFile(uri: string): Promise<void> {
  // On web, blob URLs don't need deletion (garbage collected)
  if (Platform.OS === 'web') {
    if (uri.startsWith('blob:')) {
      URL.revokeObjectURL(uri);
    }
    return;
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch (error) {
    console.error(`Failed to delete media file ${uri}:`, error);
  }
}

/**
 * Delete a media file and its thumbnail
 * @param mediaId - ID of the media to delete
 */
export async function deleteMedia(mediaId: string): Promise<void> {
  try {
    // Delete all possible file extensions
    const extensions = ['jpg', 'jpeg', 'png', 'gif', 'mp4', 'mov', 'avi'];

    for (const ext of extensions) {
      const mediaUri = `${MEDIA_DIRECTORY}${mediaId}.${ext}`;
      const thumbUri = `${THUMBNAILS_DIRECTORY}${mediaId}_thumb.${ext}`;

      await deleteMediaFile(mediaUri);
      await deleteMediaFile(thumbUri);
    }
  } catch (error) {
    console.error(`Failed to delete media ${mediaId}:`, error);
  }
}

/**
 * Get total storage used by media files
 * @returns Size in bytes
 */
export async function getStorageUsed(): Promise<number> {
  // On web, storage calculation is not applicable (uses browser storage)
  if (Platform.OS === 'web') {
    return 0;
  }

  try {
    let totalSize = 0;

    // Get media directory size
    const mediaFiles = await FileSystem.readDirectoryAsync(MEDIA_DIRECTORY);
    for (const file of mediaFiles) {
      const info = await FileSystem.getInfoAsync(`${MEDIA_DIRECTORY}${file}`);
      if (info.exists && 'size' in info) {
        totalSize += info.size;
      }
    }

    // Get thumbnails directory size
    const thumbFiles = await FileSystem.readDirectoryAsync(THUMBNAILS_DIRECTORY);
    for (const file of thumbFiles) {
      const info = await FileSystem.getInfoAsync(`${THUMBNAILS_DIRECTORY}${file}`);
      if (info.exists && 'size' in info) {
        totalSize += info.size;
      }
    }

    return totalSize;
  } catch (error) {
    console.error('Failed to calculate storage used:', error);
    return 0;
  }
}

/**
 * Clear all media files (for testing or reset)
 */
export async function clearAllMedia(): Promise<void> {
  // On web, there's no file system to clear
  if (Platform.OS === 'web') {
    console.log('Web platform: No file system to clear');
    return;
  }

  try {
    await FileSystem.deleteAsync(MEDIA_DIRECTORY, { idempotent: true });
    await FileSystem.deleteAsync(THUMBNAILS_DIRECTORY, { idempotent: true });
    await initializeMediaStorage();
  } catch (error) {
    console.error('Failed to clear all media:', error);
    throw error;
  }
}

/**
 * Check if a URI is already in permanent storage
 * @param uri - URI to check
 * @returns true if URI points to app's document directory
 */
export function isPermanentUri(uri: string): boolean {
  // On web, all URIs are considered permanent (blob URLs or data URLs)
  if (Platform.OS === 'web') {
    return true;
  }

  return uri.startsWith(FileSystem.documentDirectory || '');
}
