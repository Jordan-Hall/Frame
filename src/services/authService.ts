import * as LocalAuthentication from 'expo-local-authentication';
import {
  isAppLockEnabled,
  setAppLockEnabled,
  isBiometricEnabled,
  setBiometricEnabled,
  setAppLockPin,
  verifyAppLockPin,
} from './secureStorageService';

/**
 * Authentication service for app lock functionality
 * Supports biometric (fingerprint/face) and PIN authentication
 */

export interface AuthStatus {
  isLocked: boolean;
  lockEnabled: boolean;
  biometricEnabled: boolean;
  biometricAvailable: boolean;
  biometricType: LocalAuthentication.AuthenticationType[];
}

// Check what authentication methods are available
export async function checkAuthenticationCapabilities(): Promise<{
  biometricAvailable: boolean;
  biometricTypes: LocalAuthentication.AuthenticationType[];
  biometricEnrolled: boolean;
}> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

  return {
    biometricAvailable: hasHardware,
    biometricTypes: supportedTypes,
    biometricEnrolled: isEnrolled,
  };
}

// Get human-readable biometric type name
export function getBiometricTypeName(
  types: LocalAuthentication.AuthenticationType[]
): string {
  if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
    return 'Face ID';
  }
  if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
    return 'Fingerprint';
  }
  if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
    return 'Iris';
  }
  return 'Biometric';
}

// Authenticate with biometrics
export async function authenticateWithBiometrics(
  promptMessage: string = 'Authenticate to access Frame'
): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use PIN',
      disableDeviceFallback: true, // We handle PIN ourselves
      fallbackLabel: 'Use PIN',
    });

    return {
      success: result.success,
      error: !result.success ? (result as { success: false; error: string }).error : undefined,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Authentication failed',
    };
  }
}

// Authenticate with PIN
export async function authenticateWithPin(pin: string): Promise<boolean> {
  return verifyAppLockPin(pin);
}

// Get current authentication status
export async function getAuthStatus(): Promise<AuthStatus> {
  const [lockEnabled, biometricEnabled, capabilities] = await Promise.all([
    isAppLockEnabled(),
    isBiometricEnabled(),
    checkAuthenticationCapabilities(),
  ]);

  return {
    isLocked: lockEnabled, // App starts locked if lock is enabled
    lockEnabled,
    biometricEnabled: biometricEnabled && capabilities.biometricEnrolled,
    biometricAvailable: capabilities.biometricAvailable && capabilities.biometricEnrolled,
    biometricType: capabilities.biometricTypes,
  };
}

// Setup app lock with PIN
export async function setupAppLock(pin: string): Promise<boolean> {
  const success = await setAppLockPin(pin);
  if (success) {
    await setAppLockEnabled(true);
  }
  return success;
}

// Enable or disable biometric authentication
export async function toggleBiometric(enabled: boolean): Promise<boolean> {
  if (enabled) {
    // Verify biometrics are available and enrolled
    const capabilities = await checkAuthenticationCapabilities();
    if (!capabilities.biometricAvailable || !capabilities.biometricEnrolled) {
      return false;
    }
  }
  return setBiometricEnabled(enabled);
}

// Disable app lock entirely
export async function disableAppLock(): Promise<boolean> {
  await setBiometricEnabled(false);
  return setAppLockEnabled(false);
}

// Perform full authentication (tries biometric first, then falls back to PIN prompt)
export async function authenticate(): Promise<{
  success: boolean;
  method: 'biometric' | 'pin' | 'none';
  needsPinFallback: boolean;
}> {
  const status = await getAuthStatus();

  if (!status.lockEnabled) {
    return { success: true, method: 'none', needsPinFallback: false };
  }

  // Try biometric first if enabled
  if (status.biometricEnabled && status.biometricAvailable) {
    const result = await authenticateWithBiometrics();
    if (result.success) {
      return { success: true, method: 'biometric', needsPinFallback: false };
    }
    // Biometric failed, need PIN fallback
    return { success: false, method: 'biometric', needsPinFallback: true };
  }

  // No biometric, need PIN
  return { success: false, method: 'pin', needsPinFallback: true };
}
