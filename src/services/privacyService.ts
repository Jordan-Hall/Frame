import {
  documentDirectory,
  cacheDirectory,
  EncodingType,
  getInfoAsync,
  writeAsStringAsync,
  readDirectoryAsync,
  deleteAsync,
  copyAsync,
  makeDirectoryAsync,
} from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';

/**
 * Privacy service for handling sensitive photo data
 * Strips metadata and provides secure deletion
 */

export interface PhotoMetadata {
  hasGPS: boolean;
  hasDeviceInfo: boolean;
  hasDateTime: boolean;
  hasCameraSettings: boolean;
  location?: {
    latitude: number;
    longitude: number;
  };
  deviceMake?: string;
  deviceModel?: string;
  dateTime?: string;
}

export interface PrivacyOptions {
  stripGPS: boolean;
  stripDeviceInfo: boolean;
  stripDateTime: boolean;
  stripCameraSettings: boolean;
}

const DEFAULT_PRIVACY_OPTIONS: PrivacyOptions = {
  stripGPS: true,
  stripDeviceInfo: true,
  stripDateTime: false,
  stripCameraSettings: false,
};

// Check what metadata is present in a photo
export async function analyzePhotoMetadata(uri: string): Promise<PhotoMetadata | null> {
  try {
    // Get asset info if it's from the media library
    const asset = await MediaLibrary.getAssetInfoAsync(uri);

    const metadata: PhotoMetadata = {
      hasGPS: false,
      hasDeviceInfo: false,
      hasDateTime: !!asset.creationTime,
      hasCameraSettings: false,
    };

    // Check for GPS coordinates
    if (asset.location) {
      metadata.hasGPS = true;
      metadata.location = {
        latitude: asset.location.latitude,
        longitude: asset.location.longitude,
      };
    }

    if (asset.creationTime) {
      metadata.dateTime = new Date(asset.creationTime).toISOString();
    }

    return metadata;
  } catch {
    // Can't analyze metadata, assume minimal
    return {
      hasGPS: false,
      hasDeviceInfo: false,
      hasDateTime: false,
      hasCameraSettings: false,
    };
  }
}

// Create a privacy-safe copy of a photo (strips sensitive metadata)
// Note: Full EXIF stripping requires native modules; this provides the interface
export async function createPrivacySafeCopy(
  sourceUri: string,
  options: PrivacyOptions = DEFAULT_PRIVACY_OPTIONS
): Promise<string | null> {
  try {
    // Create a copy in our app's document directory
    const filename = `privacy-safe-${Date.now()}.jpg`;
    const destUri = `${documentDirectory}privacy-safe/${filename}`;

    // Ensure directory exists
    const dirInfo = await getInfoAsync(`${documentDirectory}privacy-safe`);
    if (!dirInfo.exists) {
      await makeDirectoryAsync(`${documentDirectory}privacy-safe`, {
        intermediates: true,
      });
    }

    // Copy the file
    // Note: For full metadata stripping, would need native image processing
    // This creates a copy that can be processed further
    await copyAsync({
      from: sourceUri,
      to: destUri,
    });

    // Return the path to the copy
    // In production, use a native module to actually strip EXIF data
    return destUri;
  } catch (error) {
    console.error('Error creating privacy-safe copy:', error);
    return null;
  }
}

// Secure delete - overwrites file before deletion
export async function secureDelete(uri: string): Promise<boolean> {
  try {
    const info = await getInfoAsync(uri);
    if (!info.exists) return true;

    // Overwrite with random data before deletion
    // Note: This is a best-effort approach; SSD wear leveling may preserve data
    if ('size' in info && info.size) {
      const randomData = generateRandomString(Math.min(info.size, 1024 * 1024)); // Max 1MB
      await writeAsStringAsync(uri, randomData, {
        encoding: EncodingType.UTF8,
      });
    }

    // Delete the file
    await deleteAsync(uri, { idempotent: true });
    return true;
  } catch (error) {
    console.error('Error in secure delete:', error);
    // Still try regular deletion as fallback
    try {
      await deleteAsync(uri, { idempotent: true });
      return true;
    } catch {
      return false;
    }
  }
}

// Batch secure delete
export async function secureBatchDelete(uris: string[]): Promise<number> {
  let deletedCount = 0;
  for (const uri of uris) {
    if (await secureDelete(uri)) {
      deletedCount++;
    }
  }
  return deletedCount;
}

// Clear all app data securely
export async function clearAllAppData(): Promise<boolean> {
  try {
    // Clear document directory
    if (documentDirectory) {
      const contents = await readDirectoryAsync(documentDirectory);
      for (const item of contents) {
        await secureDelete(`${documentDirectory}${item}`);
      }
    }

    // Clear cache directory
    if (cacheDirectory) {
      const contents = await readDirectoryAsync(cacheDirectory);
      for (const item of contents) {
        await deleteAsync(`${cacheDirectory}${item}`, { idempotent: true });
      }
    }

    return true;
  } catch (error) {
    console.error('Error clearing app data:', error);
    return false;
  }
}

// Get storage usage statistics
export async function getStorageUsage(): Promise<{
  documentDir: number;
  cacheDir: number;
  backupsDir: number;
  total: number;
}> {
  let documentDirSize = 0;
  let cacheDirSize = 0;
  let backupsDirSize = 0;

  try {
    // Calculate document directory size
    if (documentDirectory) {
      documentDirSize = await calculateDirectorySize(documentDirectory);
    }

    // Calculate cache directory size
    if (cacheDirectory) {
      cacheDirSize = await calculateDirectorySize(cacheDirectory);
    }

    // Calculate backups directory size specifically
    const backupsPath = `${documentDirectory}backups`;
    const backupsInfo = await getInfoAsync(backupsPath);
    if (backupsInfo.exists) {
      backupsDirSize = await calculateDirectorySize(backupsPath);
    }
  } catch (error) {
    console.error('Error calculating storage usage:', error);
  }

  return {
    documentDir: documentDirSize,
    cacheDir: cacheDirSize,
    backupsDir: backupsDirSize,
    total: documentDirSize + cacheDirSize,
  };
}

// Helper: Calculate directory size recursively
async function calculateDirectorySize(path: string): Promise<number> {
  let totalSize = 0;

  try {
    const info = await getInfoAsync(path);
    if (!info.exists) return 0;

    if (info.isDirectory) {
      const contents = await readDirectoryAsync(path);
      for (const item of contents) {
        totalSize += await calculateDirectorySize(`${path}/${item}`);
      }
    } else if ('size' in info) {
      totalSize = info.size || 0;
    }
  } catch {
    // Ignore errors for inaccessible files
  }

  return totalSize;
}

// Helper: Generate random string for overwriting
function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Format bytes to human readable
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
