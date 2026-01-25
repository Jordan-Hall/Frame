import { useState, useEffect } from 'react';
import { Platform, TVEventHandler, useTVEventHandler } from 'react-native';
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
    hasTVEventHandler: Platform.isTV,
  };
}

type TVEventCallback = (event: { eventType: string }) => void;

export function useTVRemoteHandler(callback: TVEventCallback): void {
  // Use React Native's built-in TV event handler if available
  if (Platform.isTV) {
    useTVEventHandler((event) => {
      callback({ eventType: event.eventType });
    });
  }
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
