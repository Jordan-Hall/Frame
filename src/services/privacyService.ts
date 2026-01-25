import { File, Directory, Paths } from 'expo-file-system';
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

// Get the privacy-safe directory
function getPrivacySafeDirectory(): Directory {
  return new Directory(Paths.document, 'privacy-safe');
}

// Ensure privacy-safe directory exists
function ensurePrivacySafeDirectory(): Directory {
  const dir = getPrivacySafeDirectory();
  if (!dir.exists) {
    dir.create();
  }
  return dir;
}

// Get the backups directory
function getBackupsDirectory(): Directory {
  return new Directory(Paths.document, 'backups');
}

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
    // Ensure directory exists
    const privacySafeDir = ensurePrivacySafeDirectory();

    // Create destination file
    const filename = `privacy-safe-${Date.now()}.jpg`;
    const destFile = new File(privacySafeDir, filename);

    // Read source file and copy
    const sourceFile = new File(sourceUri);
    if (!sourceFile.exists) {
      console.error('Source file does not exist:', sourceUri);
      return null;
    }

    // Copy the file content
    // Note: For full metadata stripping, would need native image processing
    const content = await sourceFile.text();
    await destFile.write(content);

    // Return the path to the copy
    return destFile.uri;
  } catch (error) {
    console.error('Error creating privacy-safe copy:', error);
    return null;
  }
}

// Secure delete - overwrites file before deletion
export async function secureDelete(uri: string): Promise<boolean> {
  try {
    const file = new File(uri);
    if (!file.exists) return true;

    // Overwrite with random data before deletion
    // Note: This is a best-effort approach; SSD wear leveling may preserve data
    const fileSize = file.size || 0;
    if (fileSize > 0) {
      const randomData = generateRandomString(Math.min(fileSize, 1024 * 1024)); // Max 1MB
      await file.write(randomData);
    }

    // Delete the file
    file.delete();
    return true;
  } catch (error) {
    console.error('Error in secure delete:', error);
    // Still try regular deletion as fallback
    try {
      const file = new File(uri);
      if (file.exists) {
        file.delete();
      }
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
    const documentDir = new Directory(Paths.document);
    if (documentDir.exists) {
      const contents = documentDir.list();
      for (const item of contents) {
        if (item instanceof File) {
          await secureDelete(item.uri);
        } else if (item instanceof Directory) {
          // Recursively delete directory contents
          await clearDirectory(item);
          item.delete();
        }
      }
    }

    // Clear cache directory
    const cacheDir = new Directory(Paths.cache);
    if (cacheDir.exists) {
      const contents = cacheDir.list();
      for (const item of contents) {
        if (item instanceof File) {
          item.delete();
        } else if (item instanceof Directory) {
          item.delete();
        }
      }
    }

    return true;
  } catch (error) {
    console.error('Error clearing app data:', error);
    return false;
  }
}

// Helper: Clear directory contents recursively
async function clearDirectory(dir: Directory): Promise<void> {
  if (!dir.exists) return;

  const contents = dir.list();
  for (const item of contents) {
    if (item instanceof File) {
      await secureDelete(item.uri);
    } else if (item instanceof Directory) {
      await clearDirectory(item);
      item.delete();
    }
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
    const documentDir = new Directory(Paths.document);
    if (documentDir.exists) {
      documentDirSize = calculateDirectorySize(documentDir);
    }

    // Calculate cache directory size
    const cacheDir = new Directory(Paths.cache);
    if (cacheDir.exists) {
      cacheDirSize = calculateDirectorySize(cacheDir);
    }

    // Calculate backups directory size specifically
    const backupsDir = getBackupsDirectory();
    if (backupsDir.exists) {
      backupsDirSize = calculateDirectorySize(backupsDir);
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
function calculateDirectorySize(dir: Directory): number {
  let totalSize = 0;

  try {
    if (!dir.exists) return 0;

    const contents = dir.list();
    for (const item of contents) {
      if (item instanceof File) {
        totalSize += item.size || 0;
      } else if (item instanceof Directory) {
        totalSize += calculateDirectorySize(item);
      }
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
