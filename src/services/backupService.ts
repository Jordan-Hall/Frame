import {
  documentDirectory,
  EncodingType,
  getInfoAsync,
  writeAsStringAsync,
  readAsStringAsync,
  readDirectoryAsync,
  deleteAsync,
  copyAsync,
  makeDirectoryAsync,
} from 'expo-file-system/legacy';
import { encryptBackupData, decryptBackupData, hashData } from './cryptoService';
import { getOrCreateDeviceId } from './secureStorageService';

/**
 * Privacy-first backup service
 * All backups are encrypted locally before export
 * No third-party services can read backup data
 */

interface BackupMetadata {
  version: string;
  createdAt: number;
  deviceId: string;
  appVersion: string;
  checksum: string;
}

interface BackupData {
  metadata: BackupMetadata;
  albums: any[];
  settings: {
    slideshow: any;
    frame: any;
    gesture: any;
  };
  connectedDevices: any[];
}

interface EncryptedBackup {
  format: 'frame-backup-v1';
  encrypted: string;
  salt: string;
  iv: string;
  metadata: {
    createdAt: number;
    deviceId: string;
  };
}

const BACKUP_VERSION = '1.0.0';
const APP_VERSION = '1.0.0';

// Create a backup of all app data
export async function createBackup(
  albums: any[],
  slideshowSettings: any,
  frameSettings: any,
  gestureSettings: any,
  connectedDevices: any[],
  password: string
): Promise<{ success: boolean; filePath?: string; error?: string }> {
  try {
    const deviceId = await getOrCreateDeviceId();

    // Prepare backup data (excluding media files - just metadata)
    const backupData: BackupData = {
      metadata: {
        version: BACKUP_VERSION,
        createdAt: Date.now(),
        deviceId,
        appVersion: APP_VERSION,
        checksum: '', // Will be set after serialization
      },
      albums: albums.map((album) => ({
        ...album,
        // Only include photo metadata, not the actual files
        photos: album.photos.map((photo: any) => ({
          id: photo.id,
          filename: photo.filename,
          type: photo.type,
          width: photo.width,
          height: photo.height,
          duration: photo.duration,
          createdAt: photo.createdAt,
          caption: photo.caption,
          isHidden: photo.isHidden,
          isFavorite: photo.isFavorite,
          reactions: photo.reactions,
          // Exclude uri and thumbnailUri as they're device-specific
        })),
      })),
      settings: {
        slideshow: slideshowSettings,
        frame: {
          ...frameSettings,
          // Exclude sensitive invite code
          inviteCode: undefined,
        },
        gesture: gestureSettings,
      },
      connectedDevices: connectedDevices.map((device) => ({
        id: device.id,
        name: device.name,
        type: device.type,
        connectedAt: device.connectedAt,
        // Exclude address and other connection-specific details
      })),
    };

    // Calculate checksum
    const dataString = JSON.stringify(backupData);
    backupData.metadata.checksum = await hashData(dataString);

    // Encrypt the backup data
    const { encrypted, salt, iv } = await encryptBackupData(
      JSON.stringify(backupData),
      password
    );

    // Create encrypted backup package
    const encryptedBackup: EncryptedBackup = {
      format: 'frame-backup-v1',
      encrypted,
      salt,
      iv,
      metadata: {
        createdAt: Date.now(),
        deviceId,
      },
    };

    // Save to file
    const filename = `frame-backup-${Date.now()}.json`;
    const filePath = `${documentDirectory}backups/${filename}`;

    // Ensure backups directory exists
    const backupDir = `${documentDirectory}backups`;
    const dirInfo = await getInfoAsync(backupDir);
    if (!dirInfo.exists) {
      await makeDirectoryAsync(backupDir, { intermediates: true });
    }

    await writeAsStringAsync(
      filePath,
      JSON.stringify(encryptedBackup),
      { encoding: EncodingType.UTF8 }
    );

    return { success: true, filePath };
  } catch (error) {
    console.error('Backup creation failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Restore from an encrypted backup
export async function restoreBackup(
  filePath: string,
  password: string
): Promise<{ success: boolean; data?: BackupData; error?: string }> {
  try {
    // Read backup file
    const fileContent = await readAsStringAsync(filePath, {
      encoding: EncodingType.UTF8,
    });

    const encryptedBackup: EncryptedBackup = JSON.parse(fileContent);

    // Validate format
    if (encryptedBackup.format !== 'frame-backup-v1') {
      return { success: false, error: 'Invalid backup format' };
    }

    // Decrypt
    const decrypted = await decryptBackupData(
      encryptedBackup.encrypted,
      password,
      encryptedBackup.salt
    );

    const backupData: BackupData = JSON.parse(decrypted);

    // Verify checksum
    const dataForChecksum = { ...backupData, metadata: { ...backupData.metadata, checksum: '' } };
    const calculatedChecksum = await hashData(JSON.stringify(dataForChecksum));

    if (calculatedChecksum !== backupData.metadata.checksum) {
      return { success: false, error: 'Backup integrity check failed' };
    }

    return { success: true, data: backupData };
  } catch (error) {
    console.error('Backup restoration failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Decryption failed - wrong password?',
    };
  }
}

// List available local backups
export async function listBackups(): Promise<
  { filename: string; createdAt: number; size: number }[]
> {
  try {
    const backupDir = `${documentDirectory}backups`;
    const dirInfo = await getInfoAsync(backupDir);

    if (!dirInfo.exists) {
      return [];
    }

    const files = await readDirectoryAsync(backupDir);
    const backups = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = `${backupDir}/${file}`;
        const info = await getInfoAsync(filePath);

        if (info.exists && 'size' in info) {
          // Try to read metadata without decrypting
          try {
            const content = await readAsStringAsync(filePath);
            const backup: EncryptedBackup = JSON.parse(content);
            backups.push({
              filename: file,
              createdAt: backup.metadata.createdAt,
              size: info.size || 0,
            });
          } catch {
            backups.push({
              filename: file,
              createdAt: 0,
              size: info.size || 0,
            });
          }
        }
      }
    }

    return backups.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error('Error listing backups:', error);
    return [];
  }
}

// Delete a backup file
export async function deleteBackup(filename: string): Promise<boolean> {
  try {
    const filePath = `${documentDirectory}backups/${filename}`;
    await deleteAsync(filePath, { idempotent: true });
    return true;
  } catch (error) {
    console.error('Error deleting backup:', error);
    return false;
  }
}

// Export backup to external storage (for sharing)
export async function exportBackup(filename: string): Promise<string | null> {
  try {
    const sourcePath = `${documentDirectory}backups/${filename}`;
    const info = await getInfoAsync(sourcePath);

    if (!info.exists) {
      return null;
    }

    // Return the path for sharing
    return sourcePath;
  } catch (error) {
    console.error('Error exporting backup:', error);
    return null;
  }
}

// Import backup from external source
export async function importBackup(uri: string): Promise<string | null> {
  try {
    const filename = `imported-backup-${Date.now()}.json`;
    const destPath = `${documentDirectory}backups/${filename}`;

    // Ensure backups directory exists
    const backupDir = `${documentDirectory}backups`;
    const dirInfo = await getInfoAsync(backupDir);
    if (!dirInfo.exists) {
      await makeDirectoryAsync(backupDir, { intermediates: true });
    }

    await copyAsync({ from: uri, to: destPath });
    return destPath;
  } catch (error) {
    console.error('Error importing backup:', error);
    return null;
  }
}
