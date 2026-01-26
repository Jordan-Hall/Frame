import { useEffect, useRef, useCallback } from 'react';
import { Alert, Platform, Vibration } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { useAppStore } from '../store/useAppStore';
import { PendingConnection } from '../types';

/**
 * Hook to monitor pending connections and show approval notifications
 * This should be used in the main app component or root navigator
 * 
 * Features:
 * - Auto-cleanup of expired connections (24 hours default)
 * - Trusted device auto-approval
 * - Blocked device auto-rejection
 * - Biometric/PIN approval support
 * - Haptic feedback and sound notifications
 */
export function useConnectionNotifications() {
  const {
    pendingConnections,
    approveConnection,
    rejectConnection,
    appMode,
    connectionApprovalSettings,
    cleanupExpiredConnections,
  } = useAppStore();
  
  const previousCountRef = useRef(pendingConnections.length);
  const notifiedConnectionsRef = useRef(new Set<string>());
  const cleanupIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup expired connections periodically
  useEffect(() => {
    // Run cleanup immediately
    cleanupExpiredConnections();

    // Set up periodic cleanup (every 5 minutes)
    cleanupIntervalRef.current = setInterval(() => {
      cleanupExpiredConnections();
    }, 5 * 60 * 1000);

    return () => {
      if (cleanupIntervalRef.current) {
        clearInterval(cleanupIntervalRef.current);
      }
    };
  }, [cleanupExpiredConnections]);

  // Handle biometric authentication
  const authenticateWithBiometric = useCallback(async (): Promise<boolean> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        // Fall back to simple approval if biometrics not available
        return true;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to approve connection',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      return result.success;
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return false;
    }
  }, []);

  // Handle PIN verification
  const verifyPin = useCallback((enteredPin: string): boolean => {
    const { approvalPin } = connectionApprovalSettings;
    return approvalPin === enteredPin;
  }, [connectionApprovalSettings]);

  // Show PIN entry alert (simplified for cross-platform)
  const showPinEntryAlert = useCallback((
    connection: PendingConnection,
    onSuccess: () => void,
    onCancel: () => void
  ) => {
    // Note: Alert.prompt is iOS only. For Android, we'd need a custom modal.
    // For now, we show a simple message on Android
    if (Platform.OS === 'ios') {
      Alert.prompt(
        'Enter PIN',
        `Enter your PIN to approve connection from "${connection.deviceName}"`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: onCancel,
          },
          {
            text: 'Verify',
            onPress: (pin) => {
              if (pin && verifyPin(pin)) {
                onSuccess();
              } else {
                Alert.alert('Invalid PIN', 'The PIN you entered is incorrect.');
              }
            },
          },
        ],
        'secure-text'
      );
    } else {
      // On Android, fall back to simple approval with a confirmation
      Alert.alert(
        'PIN Required',
        'PIN verification is only available with the full settings screen on Android. Approve this connection?',
        [
          { text: 'Cancel', style: 'cancel', onPress: onCancel },
          { text: 'Approve', onPress: onSuccess },
        ]
      );
    }
  }, [verifyPin]);

  // Handle connection approval with authentication
  const handleApprove = useCallback(async (
    connection: PendingConnection,
    trustDevice: boolean = false
  ) => {
    const { approvalMethod } = connectionApprovalSettings;

    if (approvalMethod === 'biometric') {
      const authenticated = await authenticateWithBiometric();
      if (authenticated) {
        approveConnection(connection.id, trustDevice);
        Alert.alert(
          'Approved',
          `"${connection.deviceName}" can now send photos to your frame.${trustDevice ? ' This device has been added to your trusted devices.' : ''}`
        );
      } else {
        Alert.alert('Authentication Failed', 'Connection was not approved.');
      }
    } else if (approvalMethod === 'pin') {
      showPinEntryAlert(
        connection,
        () => {
          approveConnection(connection.id, trustDevice);
          Alert.alert(
            'Approved',
            `"${connection.deviceName}" can now send photos to your frame.${trustDevice ? ' This device has been added to your trusted devices.' : ''}`
          );
        },
        () => {
          // User cancelled - do nothing
        }
      );
    } else {
      // Simple approval
      approveConnection(connection.id, trustDevice);
      Alert.alert(
        'Approved',
        `"${connection.deviceName}" can now send photos to your frame.${trustDevice ? ' This device has been added to your trusted devices.' : ''}`
      );
    }
  }, [connectionApprovalSettings, authenticateWithBiometric, showPinEntryAlert, approveConnection]);

  // Handle connection rejection
  const handleReject = useCallback((
    connection: PendingConnection,
    blockDevice: boolean = false
  ) => {
    rejectConnection(connection.id, blockDevice);
    Alert.alert(
      'Rejected',
      `Connection from "${connection.deviceName}" was rejected.${blockDevice ? ' This device has been blocked.' : ''}`
    );
  }, [rejectConnection]);

  // Calculate time remaining until expiration
  const getTimeRemaining = useCallback((connection: PendingConnection): string => {
    if (!connection.expiresAt) return '';
    
    const remaining = connection.expiresAt - Date.now();
    if (remaining <= 0) return 'Expired';
    
    const hours = Math.floor(remaining / (60 * 60 * 1000));
    const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
    
    if (hours > 0) {
      return `Expires in ${hours}h ${minutes}m`;
    }
    return `Expires in ${minutes}m`;
  }, []);

  // Show approval dialog
  const showConnectionApprovalAlert = useCallback((connection: PendingConnection) => {
    const deviceType = connection.type === 'wifi' ? 'via WiFi' : 'via Bluetooth';
    const expirationInfo = getTimeRemaining(connection);

    // Provide haptic feedback
    if (connectionApprovalSettings.notifyVibration && Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch (e) {
        // Haptics not available
      }
    }

    // Build alert buttons based on settings
    const buttons: any[] = [
      {
        text: 'Reject',
        style: 'destructive',
        onPress: () => handleReject(connection, false),
      },
      {
        text: 'Approve',
        onPress: () => handleApprove(connection, false),
      },
    ];

    // Add "Always Trust" option
    buttons.splice(1, 0, {
      text: 'Always Trust',
      onPress: () => handleApprove(connection, true),
    });

    // Add "Block" option
    buttons.unshift({
      text: 'Block',
      style: 'destructive',
      onPress: () => {
        Alert.alert(
          'Block Device?',
          `Are you sure you want to block "${connection.deviceName}"? This device will be automatically rejected in the future.`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Block',
              style: 'destructive',
              onPress: () => handleReject(connection, true),
            },
          ]
        );
      },
    });

    Alert.alert(
      'Connection Request',
      `"${connection.deviceName}" wants to connect to your frame ${deviceType}.\n\n${expirationInfo}\n\nDo you want to allow this connection?`,
      buttons,
      { cancelable: false }
    );
  }, [connectionApprovalSettings, getTimeRemaining, handleApprove, handleReject]);

  // Monitor pending connections
  useEffect(() => {
    // Only show notifications in frame mode
    if (appMode !== 'frame') {
      return;
    }

    // Skip if notifications are disabled
    if (!connectionApprovalSettings.notifyOnRequest) {
      return;
    }

    // Check for new pending connections
    const newConnections = pendingConnections.filter(
      (conn) => !notifiedConnectionsRef.current.has(conn.id)
    );

    if (newConnections.length > 0) {
      // Show notification for each new connection
      newConnections.forEach((connection) => {
        notifiedConnectionsRef.current.add(connection.id);
        showConnectionApprovalAlert(connection);
      });
    }

    // Clean up notified connections that are no longer pending
    const currentConnectionIds = new Set(pendingConnections.map((c) => c.id));
    const staleIds = Array.from(notifiedConnectionsRef.current).filter(
      (id) => !currentConnectionIds.has(id)
    );
    staleIds.forEach((id) => notifiedConnectionsRef.current.delete(id));

    previousCountRef.current = pendingConnections.length;
  }, [pendingConnections, appMode, connectionApprovalSettings, showConnectionApprovalAlert]);
}

/**
 * Hook to manage connection approval PIN
 */
export function useConnectionApprovalPin() {
  const { connectionApprovalSettings, updateConnectionApprovalSettings } = useAppStore();

  const setPin = useCallback((pin: string) => {
    if (pin.length < 4 || pin.length > 6) {
      throw new Error('PIN must be 4-6 digits');
    }
    if (!/^\d+$/.test(pin)) {
      throw new Error('PIN must contain only numbers');
    }
    updateConnectionApprovalSettings({ approvalPin: pin, approvalMethod: 'pin' });
  }, [updateConnectionApprovalSettings]);

  const clearPin = useCallback(() => {
    updateConnectionApprovalSettings({ approvalPin: undefined, approvalMethod: 'simple' });
  }, [updateConnectionApprovalSettings]);

  const hasPin = !!connectionApprovalSettings.approvalPin;

  return { setPin, clearPin, hasPin };
}

/**
 * Hook to check biometric availability
 */
export function useBiometricAvailability() {
  const checkBiometric = useCallback(async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

      return {
        available: hasHardware && isEnrolled,
        hasHardware,
        isEnrolled,
        supportedTypes,
        hasFaceId: supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION),
        hasFingerprint: supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT),
      };
    } catch (error) {
      console.error('Error checking biometric availability:', error);
      return {
        available: false,
        hasHardware: false,
        isEnrolled: false,
        supportedTypes: [],
        hasFaceId: false,
        hasFingerprint: false,
      };
    }
  }, []);

  return { checkBiometric };
}
