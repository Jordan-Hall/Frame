import { File, Directory, Paths } from 'expo-file-system';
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

// Get or create the backups directory
function getBackupsDirectory(): Directory {
  return new Directory(Paths.document, 'backups');
}

// Ensure backups directory exists
async function ensureBackupsDirectory(): Promise<Directory> {
  const backupsDir = getBackupsDirectory();
  if (!backupsDir.exists) {
    backupsDir.create();
  }
  return backupsDir;
}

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

    // Ensure backups directory exists
    const backupsDir = await ensureBackupsDirectory();

    // Save to file
    const filename = `frame-backup-${Date.now()}.json`;
    const backupFile = new File(backupsDir, filename);
    await backupFile.write(JSON.stringify(encryptedBackup));

    return { success: true, filePath: backupFile.uri };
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
    const backupFile = new File(filePath);
    if (!backupFile.exists) {
      return { success: false, error: 'Backup file not found' };
    }

    const fileContent = await backupFile.text();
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
    const backupsDir = getBackupsDirectory();

    if (!backupsDir.exists) {
      return [];
    }

    const contents = backupsDir.list();
    const backups: { filename: string; createdAt: number; size: number }[] = [];

    for (const item of contents) {
      if (item instanceof File && item.name.endsWith('.json')) {
        try {
          const content = await item.text();
          const backup: EncryptedBackup = JSON.parse(content);
          backups.push({
            filename: item.name,
            createdAt: backup.metadata.createdAt,
            size: item.size || 0,
          });
        } catch {
          backups.push({
            filename: item.name,
            createdAt: 0,
            size: item.size || 0,
          });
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
    const backupsDir = getBackupsDirectory();
    const backupFile = new File(backupsDir, filename);

    if (backupFile.exists) {
      backupFile.delete();
    }
    return true;
  } catch (error) {
    console.error('Error deleting backup:', error);
    return false;
  }
}

// Export backup to external storage (for sharing)
export async function exportBackup(filename: string): Promise<string | null> {
  try {
    const backupsDir = getBackupsDirectory();
    const backupFile = new File(backupsDir, filename);

    if (!backupFile.exists) {
      return null;
    }

    // Return the path for sharing
    return backupFile.uri;
  } catch (error) {
    console.error('Error exporting backup:', error);
    return null;
  }
}

// Import backup from external source
export async function importBackup(uri: string): Promise<string | null> {
  try {
    const sourceFile = new File(uri);
    if (!sourceFile.exists) {
      return null;
    }

    // Ensure backups directory exists
    const backupsDir = await ensureBackupsDirectory();

    // Create destination file
    const filename = `imported-backup-${Date.now()}.json`;
    const destFile = new File(backupsDir, filename);

    // Copy content
    const content = await sourceFile.text();
    await destFile.write(content);

    return destFile.uri;
  } catch (error) {
    console.error('Error importing backup:', error);
    return null;
  }
}
