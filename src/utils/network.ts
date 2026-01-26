import { Platform } from 'react-native';
import * as Network from 'expo-network';
import * as Device from 'expo-device';
import { v4 as uuidv4 } from 'uuid';
import { DeviceInfo } from '../types';
import { SERVER_PORT } from '../constants';

export async function getDeviceInfo(): Promise<DeviceInfo> {
  const ipAddress = await Network.getIpAddressAsync();
  const deviceName = Device.deviceName || Device.modelName || 'Unknown Device';
  const isTV = Device.deviceType === Device.DeviceType.TV;

  // Generate or retrieve a persistent device ID
  const deviceId = uuidv4();

  return {
    id: deviceId,
    name: deviceName,
    isTV,
    ipAddress,
    port: SERVER_PORT,
  };
}

export function getConnectionUrl(ipAddress: string, port: number): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.origin;
  }
  return `http://${ipAddress}:${port}`;
}

export async function checkNetworkConnectivity(): Promise<{
  isConnected: boolean;
  isWifi: boolean;
  ipAddress: string | null;
}> {
  try {
    const networkState = await Network.getNetworkStateAsync();
    const ipAddress = await Network.getIpAddressAsync().catch(() => null);

    return {
      isConnected: networkState.isConnected ?? false,
      isWifi: networkState.type === Network.NetworkStateType.WIFI,
      ipAddress,
    };
  } catch (error) {
    console.error('Failed to check network connectivity:', error);
    return {
      isConnected: false,
      isWifi: false,
      ipAddress: null,
    };
  }
}

export function formatIpAddress(ip: string | null, port: number): string {
  if (!ip) return 'Not available';
  return `${ip}:${port}`;
}

export async function getLocalIpAddress(): Promise<string | null> {
  try {
    return await Network.getIpAddressAsync();
  } catch (error) {
    console.error('Failed to get local IP address:', error);
    return null;
  }
}
