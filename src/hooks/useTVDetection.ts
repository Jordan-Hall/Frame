import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';

interface TVDetectionResult {
  isTV: boolean;
  hasTVEventHandler: boolean;
}

export function useTVDetection(): TVDetectionResult {
  const [isTV, setIsTV] = useState(false);

  useEffect(() => {
    const checkIfTV = async () => {
      // Check device type
      const deviceType = Device.deviceType;
      const isTVDevice = deviceType === Device.DeviceType.TV;

      // Also check platform-specific indicators
      const isAndroidTV =
        Platform.OS === 'android' && (Platform.isTV || isTVDevice);

      setIsTV(isAndroidTV || isTVDevice);
    };

    checkIfTV();
  }, []);

  return {
    isTV,
    hasTVEventHandler: Platform.isTV ?? false,
  };
}

interface TVEvent {
  eventType: string;
}

type TVEventCallback = (event: TVEvent) => void;

// TV Remote event handler - this is a no-op on non-TV platforms
// On Android TV, the focus-based navigation handles most interactions automatically
// For custom TV remote handling, you would need to use react-native-tvos or similar
export function useTVRemoteHandler(callback: TVEventCallback): void {
  // On TV platforms, we rely on React Native's built-in focus system
  // and touchable components which automatically handle D-pad navigation
  // This hook is provided for future extension if needed

  useEffect(() => {
    // TV event handling is built into React Native's Touchable components
    // when Platform.isTV is true. The focusable prop and onFocus/onBlur
    // callbacks work automatically with the TV remote.

    // For custom key handling beyond the built-in focus system,
    // you would need platform-specific native modules
  }, [callback]);
}

export const TV_EVENT_TYPES = {
  SELECT: 'select',
  LONG_SELECT: 'longSelect',
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
  PLAY_PAUSE: 'playPause',
  MENU: 'menu',
  BACK: 'back',
} as const;
