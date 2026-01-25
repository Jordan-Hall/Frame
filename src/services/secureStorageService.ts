import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { generateEncryptionKey, generateSecureInviteCode, generateDeviceId } from './cryptoService';

/**
 * Secure storage service for privacy-sensitive data
 * Uses expo-secure-store for encrypted local storage
 * No data is ever sent to external servers
 */

// Storage keys
const KEYS = {
  DEVICE_ID: 'frame_device_id',
  ENCRYPTION_KEY: 'frame_encryption_key',
  INVITE_CODE: 'frame_invite_code',
  PAIRING_KEYS: 'frame_pairing_keys',
  APP_LOCK_PIN: 'frame_app_lock_pin',
  APP_LOCK_ENABLED: 'frame_app_lock_enabled',
  BIOMETRIC_ENABLED: 'frame_biometric_enabled',
  BACKUP_PASSWORD_HASH: 'frame_backup_password_hash',
  BACKUP_SALT: 'frame_backup_salt',
  PRIVATE_ALBUM_KEY: 'frame_private_album_key',
} as const;

type StorageKey = (typeof KEYS)[keyof typeof KEYS];

// Check if secure storage is available
export async function isSecureStorageAvailable(): Promise<boolean> {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

// Generic secure store operations
async function secureGet(key: StorageKey): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      // Fallback for web - use localStorage (less secure)
      return localStorage.getItem(key);
    }
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.error(`Error reading secure store key ${key}:`, error);
    return null;
  }
}

async function secureSet(key: StorageKey, value: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return true;
    }
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED,
    });
    return true;
  } catch (error) {
    console.error(`Error writing secure store key ${key}:`, error);
    return false;
  }
}

async function secureDelete(key: StorageKey): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return true;
    }
    await SecureStore.deleteItemAsync(key);
    return true;
  } catch (error) {
    console.error(`Error deleting secure store key ${key}:`, error);
    return false;
  }
}

// Device ID management
export async function getOrCreateDeviceId(): Promise<string> {
  let deviceId = await secureGet(KEYS.DEVICE_ID);

  if (!deviceId) {
    deviceId = await generateDeviceId();
    await secureSet(KEYS.DEVICE_ID, deviceId);
  }

  return deviceId;
}

// Encryption key management
export async function getOrCreateEncryptionKey(): Promise<string> {
  let key = await secureGet(KEYS.ENCRYPTION_KEY);

  if (!key) {
    key = await generateEncryptionKey();
    await secureSet(KEYS.ENCRYPTION_KEY, key);
  }

  return key;
}

// Invite code management
export async function getOrCreateInviteCode(): Promise<string> {
  let code = await secureGet(KEYS.INVITE_CODE);

  if (!code) {
    code = await generateSecureInviteCode();
    await secureSet(KEYS.INVITE_CODE, code);
  }

  return code;
}

export async function regenerateInviteCode(): Promise<string> {
  const code = await generateSecureInviteCode();
  await secureSet(KEYS.INVITE_CODE, code);
  return code;
}

// Pairing keys for connected devices
interface PairingKey {
  deviceId: string;
  publicKey: string;
  privateKey: string;
  createdAt: number;
}

export async function storePairingKey(pairingKey: PairingKey): Promise<boolean> {
  const existing = await getPairingKeys();
  existing[pairingKey.deviceId] = pairingKey;
  return secureSet(KEYS.PAIRING_KEYS, JSON.stringify(existing));
}

export async function getPairingKeys(): Promise<Record<string, PairingKey>> {
  const data = await secureGet(KEYS.PAIRING_KEYS);
  return data ? JSON.parse(data) : {};
}

export async function getPairingKey(deviceId: string): Promise<PairingKey | null> {
  const keys = await getPairingKeys();
  return keys[deviceId] || null;
}

export async function deletePairingKey(deviceId: string): Promise<boolean> {
  const keys = await getPairingKeys();
  delete keys[deviceId];
  return secureSet(KEYS.PAIRING_KEYS, JSON.stringify(keys));
}

// App lock PIN management
export async function setAppLockPin(pin: string): Promise<boolean> {
  // Store hashed PIN, never plain text
  const { hashData, generateSalt, deriveKey } = await import('./cryptoService');
  const salt = await generateSalt();
  const derivedKey = await deriveKey(pin, salt);
  const hash = await hashData(derivedKey);

  await secureSet(KEYS.BACKUP_SALT, salt);
  return secureSet(KEYS.APP_LOCK_PIN, hash);
}

export async function verifyAppLockPin(pin: string): Promise<boolean> {
  const { verifyPassword } = await import('./cryptoService');
  const storedHash = await secureGet(KEYS.APP_LOCK_PIN);
  const salt = await secureGet(KEYS.BACKUP_SALT);

  if (!storedHash || !salt) return false;

  return verifyPassword(pin, salt, storedHash);
}

export async function isAppLockEnabled(): Promise<boolean> {
  const value = await secureGet(KEYS.APP_LOCK_ENABLED);
  return value === 'true';
}

export async function setAppLockEnabled(enabled: boolean): Promise<boolean> {
  return secureSet(KEYS.APP_LOCK_ENABLED, enabled ? 'true' : 'false');
}

export async function isBiometricEnabled(): Promise<boolean> {
  const value = await secureGet(KEYS.BIOMETRIC_ENABLED);
  return value === 'true';
}

export async function setBiometricEnabled(enabled: boolean): Promise<boolean> {
  return secureSet(KEYS.BIOMETRIC_ENABLED, enabled ? 'true' : 'false');
}

// Private album encryption key
export async function getOrCreatePrivateAlbumKey(): Promise<string> {
  let key = await secureGet(KEYS.PRIVATE_ALBUM_KEY);

  if (!key) {
    key = await generateEncryptionKey();
    await secureSet(KEYS.PRIVATE_ALBUM_KEY, key);
  }

  return key;
}

// Clear all secure data (for account deletion)
export async function clearAllSecureData(): Promise<boolean> {
  const results = await Promise.all([
    secureDelete(KEYS.DEVICE_ID),
    secureDelete(KEYS.ENCRYPTION_KEY),
    secureDelete(KEYS.INVITE_CODE),
    secureDelete(KEYS.PAIRING_KEYS),
    secureDelete(KEYS.APP_LOCK_PIN),
    secureDelete(KEYS.APP_LOCK_ENABLED),
    secureDelete(KEYS.BIOMETRIC_ENABLED),
    secureDelete(KEYS.BACKUP_PASSWORD_HASH),
    secureDelete(KEYS.BACKUP_SALT),
    secureDelete(KEYS.PRIVATE_ALBUM_KEY),
  ]);

  return results.every((r) => r);
}
