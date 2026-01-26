import { File, Directory, Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library';

// External storage configuration
interface StorageLocation {
  id: string;
  path: string;
  name: string;
  available: boolean;
  freeSpace: number;
  totalSpace: number;
}

let currentStorageLocation: StorageLocation | null = null;

/**
 * Check if external storage is available (Android only)
 */
export async function isExternalStorageAvailable(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }

  try {
    // Check if we have permission using accessPrivileges for images only
    const { status, accessPrivileges } = await MediaLibrary.getPermissionsAsync(false);
    if (status !== 'granted' && accessPrivileges !== 'limited') {
      return false;
    }

    // Check if document directory exists using new API
    const docDir = new Directory(Paths.document);
    return docDir.exists;
  } catch (error) {
    console.error('Failed to check external storage:', error);
    return false;
  }
}

/**
 * Get all available storage locations
 */
export async function getStorageLocations(): Promise<StorageLocation[]> {
  const locations: StorageLocation[] = [];

  try {
    // Add internal storage using new API
    const docDir = new Directory(Paths.document);
    if (docDir.exists) {
      const freeSpace = await getAvailableSpace(Paths.document.uri);
      locations.push({
        id: 'internal',
        path: Paths.document.uri + '/',
        name: 'Internal Storage',
        available: true,
        freeSpace,
        totalSpace: 0, // Would need native module to get total space
      });
    }

    // On Android, check for external storage/SD card
    if (Platform.OS === 'android') {
      // Note: Expo doesn't provide direct access to SD card paths
      // This is a placeholder for future native module implementation
      // In production, you would use a native module to enumerate storage volumes

      // For now, we can only access the default document directory
      // which may or may not be on SD card depending on user's storage settings
    }

    return locations;
  } catch (error) {
    console.error('Failed to get storage locations:', error);
    return locations;
  }
}

/**
 * Get the current storage location
 */
export function getCurrentStorageLocation(): StorageLocation | null {
  return currentStorageLocation;
}

/**
 * Set the storage location for media files
 */
export async function setStorageLocation(locationId: string): Promise<boolean> {
  try {
    const locations = await getStorageLocations();
    const location = locations.find((l) => l.id === locationId);

    if (!location || !location.available) {
      return false;
    }

    // Verify we can write to this location
    const testFile = `${location.path}test_write.txt`;
    try {
      await FileSystem.writeAsStringAsync(testFile, 'test');
      await FileSystem.deleteAsync(testFile, { idempotent: true });
    } catch (error) {
      console.error('Cannot write to storage location:', error);
      return false;
    }

    currentStorageLocation = location;
    return true;
  } catch (error) {
    console.error('Failed to set storage location:', error);
    return false;
  }
}

/**
 * Get available space in bytes for a given path
 */
export async function getAvailableSpace(path: string): Promise<number> {
  try {
    // Note: Expo doesn't provide a direct way to get free space
    // This is a placeholder that returns 0
    // In production, you would use a native module like react-native-fs

    // For now, return a reasonable default (1GB)
    return 1024 * 1024 * 1024;
  } catch (error) {
    console.error('Failed to get available space:', error);
    return 0;
  }
}

/**
 * Move media files to external storage
 */
export async function moveToExternalStorage(
  sourceUri: string,
  filename: string
): Promise<string | null> {
  if (!currentStorageLocation) {
    console.error('No external storage location set');
    return null;
  }

  try {
    const destPath = `${currentStorageLocation.path}${filename}`;

    // Copy file to external storage
    await FileSystem.copyAsync({
      from: sourceUri,
      to: destPath,
    });

    // Verify copy was successful
    const destInfo = await FileSystem.getInfoAsync(destPath);
    if (!destInfo.exists) {
      throw new Error('File copy verification failed');
    }

    // Delete original file
    await FileSystem.deleteAsync(sourceUri, { idempotent: true });

    return destPath;
  } catch (error) {
    console.error('Failed to move to external storage:', error);
    return null;
  }
}

/**
 * Request permissions for external storage access
 */
export async function requestExternalStoragePermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true; // iOS doesn't need this
  }

  try {
    // Request only media permissions without audio
    const { status, accessPrivileges } = await MediaLibrary.requestPermissionsAsync(false);
    return status === 'granted' || accessPrivileges === 'limited';
  } catch (error) {
    console.error('Failed to request storage permissions:', error);
    return false;
  }
}

/**
 * Get storage usage statistics
 */
export async function getStorageUsageStats(): Promise<{
  used: number;
  available: number;
  total: number;
  percentage: number;
}> {
  try {
    const location = currentStorageLocation || {
      path: Paths.document.uri + '/',
      freeSpace: 0,
      totalSpace: 0,
    };

    const available = await getAvailableSpace(location.path);
    const total = location.totalSpace || available + 1024 * 1024 * 1024; // Estimate if unknown
    const used = total - available;
    const percentage = total > 0 ? (used / total) * 100 : 0;

    return {
      used,
      available,
      total,
      percentage,
    };
  } catch (error) {
    console.error('Failed to get storage usage stats:', error);
    return {
      used: 0,
      available: 0,
      total: 0,
      percentage: 0,
    };
  }
}

/**
 * Check if there's enough space for a file
 */
export async function hasEnoughSpace(requiredBytes: number): Promise<boolean> {
  try {
    const stats = await getStorageUsageStats();
    return stats.available >= requiredBytes;
  } catch (error) {
    console.error('Failed to check available space:', error);
    return false;
  }
}

/**
 * Format bytes to human-readable string
 */
export function formatStorageSize(bytes: number): string {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Migrate all media to external storage
 */
export async function migrateToExternalStorage(
  files: Array<{ uri: string; filename: string }>,
  onProgress?: (current: number, total: number) => void
): Promise<{ success: number; failed: number }> {
  if (!currentStorageLocation) {
    console.error('No external storage location set');
    return { success: 0, failed: files.length };
  }

  let success = 0;
  let failed = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    try {
      const result = await moveToExternalStorage(file.uri, file.filename);
      if (result) {
        success++;
      } else {
        failed++;
      }
    } catch (error) {
      console.error(`Failed to migrate file ${file.filename}:`, error);
      failed++;
    }

    if (onProgress) {
      onProgress(i + 1, files.length);
    }
  }

  return { success, failed };
}

/**
 * Initialize external storage on app start
 */
export async function initializeExternalStorage(): Promise<void> {
  try {
    // Check if external storage is available
    const available = await isExternalStorageAvailable();

    if (available) {
      // Get available locations
      const locations = await getStorageLocations();

      // Default to internal storage
      if (locations.length > 0) {
        await setStorageLocation(locations[0].id);
      }
    }
  } catch (error) {
    console.error('Failed to initialize external storage:', error);
  }
}
