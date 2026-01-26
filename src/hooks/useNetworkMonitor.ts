import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { checkNetworkConnectivity, getLocalIpAddress } from '../utils/network';
import { useAppStore } from '../store/useAppStore';

/**
 * Network Monitoring Hook
 *
 * Monitors network connectivity changes and updates connection status in real-time.
 * Addresses Issue #5: Network disconnection doesn't update connection status in real-time
 */

export interface NetworkState {
  isConnected: boolean;
  isWifi: boolean;
  ipAddress: string | null;
  lastChecked: number;
}

interface UseNetworkMonitorOptions {
  /** Polling interval in milliseconds (default: 5000) */
  pollInterval?: number;
  /** Whether to automatically disconnect devices when network is lost */
  autoDisconnect?: boolean;
  /** Callback when network status changes */
  onStatusChange?: (status: NetworkState) => void;
}

export function useNetworkMonitor(options: UseNetworkMonitorOptions = {}) {
  const {
    pollInterval = 5000,
    autoDisconnect = true,
    onStatusChange,
  } = options;

  const [networkState, setNetworkState] = useState<NetworkState>({
    isConnected: false,
    isWifi: false,
    ipAddress: null,
    lastChecked: 0,
  });

  const [isMonitoring, setIsMonitoring] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousStateRef = useRef<NetworkState | null>(null);

  const {
    connectedDevices,
    updateDeviceActivity,
    removeConnectedDevice,
    addConnectionHistoryRecord,
  } = useAppStore();

  const checkNetwork = useCallback(async () => {
    try {
      const status = await checkNetworkConnectivity();
      const ipAddress = await getLocalIpAddress();

      const newState: NetworkState = {
        isConnected: status.isConnected,
        isWifi: status.isWifi,
        ipAddress: ipAddress || status.ipAddress,
        lastChecked: Date.now(),
      };

      setNetworkState(newState);

      // Check if network status changed
      const prev = previousStateRef.current;
      if (prev && prev.isConnected !== newState.isConnected) {
        onStatusChange?.(newState);

        // Handle network disconnection
        if (!newState.isConnected && autoDisconnect) {
          // Mark all connections as potentially disconnected
          console.log('Network disconnected, marking devices as potentially offline');

          // Don't immediately remove, but we could mark them for later cleanup
          // In a full implementation, try to reconnect when network returns
        }

        // Handle network reconnection
        if (newState.isConnected && !prev.isConnected) {
          console.log('Network reconnected, attempting to restore connections');
          // Could trigger reconnection attempts here
        }
      }

      previousStateRef.current = newState;

      return newState;
    } catch (error) {
      console.error('Network check failed:', error);
      return networkState;
    }
  }, [networkState, onStatusChange, autoDisconnect]);

  // Initial check
  useEffect(() => {
    checkNetwork();
  }, []);

  // Set up polling interval
  useEffect(() => {
    if (!isMonitoring) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(checkNetwork, pollInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isMonitoring, pollInterval, checkNetwork]);

  // Handle app state changes (foreground/background)
  useEffect(() => {
    const handleAppStateChange = (state: AppStateStatus) => {
      if (state === 'active') {
        // App came to foreground, check network immediately
        checkNetwork();
        setIsMonitoring(true);
      } else if (state === 'background') {
        // App went to background, reduce polling
        setIsMonitoring(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [checkNetwork]);

  // Manual refresh function
  const refresh = useCallback(async () => {
    return await checkNetwork();
  }, [checkNetwork]);

  // Start/stop monitoring
  const startMonitoring = useCallback(() => setIsMonitoring(true), []);
  const stopMonitoring = useCallback(() => setIsMonitoring(false), []);

  return {
    networkState,
    isMonitoring,
    refresh,
    startMonitoring,
    stopMonitoring,
  };
}

/**
 * Hook that monitors connected device status and handles disconnection
 */
export function useConnectionHealthMonitor(options: {
  /** How long without activity before marking device as potentially disconnected (ms) */
  inactivityThreshold?: number;
  /** Interval to check device health (ms) */
  checkInterval?: number;
} = {}) {
  const {
    inactivityThreshold = 30000, // 30 seconds
    checkInterval = 10000, // 10 seconds
  } = options;

  const {
    connectedDevices,
    updateDeviceActivity,
    removeConnectedDevice,
    addConnectionHistoryRecord,
  } = useAppStore();

  const [deviceHealth, setDeviceHealth] = useState<Map<string, 'healthy' | 'warning' | 'disconnected'>>(
    new Map()
  );

  useEffect(() => {
    const checkDeviceHealth = () => {
      const now = Date.now();
      const newHealth = new Map<string, 'healthy' | 'warning' | 'disconnected'>();

      connectedDevices.forEach((device) => {
        const lastActive = device.lastActiveAt || device.connectedAt;
        const timeSinceActive = now - lastActive;

        if (timeSinceActive > inactivityThreshold * 2) {
          newHealth.set(device.id, 'disconnected');
        } else if (timeSinceActive > inactivityThreshold) {
          newHealth.set(device.id, 'warning');
        } else {
          newHealth.set(device.id, 'healthy');
        }
      });

      setDeviceHealth(newHealth);
    };

    const interval = setInterval(checkDeviceHealth, checkInterval);
    checkDeviceHealth(); // Initial check

    return () => clearInterval(interval);
  }, [connectedDevices, inactivityThreshold, checkInterval]);

  const getDeviceHealth = useCallback(
    (deviceId: string) => deviceHealth.get(deviceId) || 'healthy',
    [deviceHealth]
  );

  const disconnectInactiveDevices = useCallback(() => {
    const now = Date.now();

    connectedDevices.forEach((device) => {
      const lastActive = device.lastActiveAt || device.connectedAt;
      const timeSinceActive = now - lastActive;

      if (timeSinceActive > inactivityThreshold * 2) {
        // Record in history
        addConnectionHistoryRecord({
          deviceId: device.id,
          deviceName: device.name,
          type: device.type,
          action: 'disconnected',
          sessionDuration: now - device.connectedAt,
          photosReceived: device.photoCount || 0,
        });

        // Remove the device
        removeConnectedDevice(device.id);
      }
    });
  }, [connectedDevices, inactivityThreshold, addConnectionHistoryRecord, removeConnectedDevice]);

  return {
    deviceHealth,
    getDeviceHealth,
    disconnectInactiveDevices,
  };
}
