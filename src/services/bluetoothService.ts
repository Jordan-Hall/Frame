import { Platform, PermissionsAndroid } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

export interface BluetoothDeviceInfo {
  id: string;
  name: string;
  rssi?: number | null;
}

const SERVICE_UUID = '7f1a9d0e-8b7c-4a51-9e6c-2a4e9a6c9a10';
const MESSAGE_CHAR_UUID = '7f1a9d0e-8b7c-4a51-9e6c-2a4e9a6c9a11';
const PHOTO_CHAR_UUID = '7f1a9d0e-8b7c-4a51-9e6c-2a4e9a6c9a12';

let bleManager: any = null;
let connectedDevice: any = null;

function getBleManager(): any {
  if (Platform.OS === 'web') {
    return null;
  }
  if (!bleManager) {
    // Lazy-load to avoid web bundling issues
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { BleManager } = require('react-native-ble-plx');
    bleManager = new BleManager();
  }
  return bleManager;
}

function toBase64(text: string): string {
  if (typeof globalThis.btoa === 'function') {
    return globalThis.btoa(text);
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Buffer } = require('buffer');
  return Buffer.from(text, 'utf8').toString('base64');
}

export async function isBluetoothSupported(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return typeof navigator !== 'undefined' && !!(navigator as any).bluetooth;
  }
  return true;
}

export async function requestBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const scan = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN
  );
  const connect = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
  );
  const fineLocation = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
  );

  return (
    scan === PermissionsAndroid.RESULTS.GRANTED &&
    connect === PermissionsAndroid.RESULTS.GRANTED &&
    fineLocation === PermissionsAndroid.RESULTS.GRANTED
  );
}

export async function startBluetoothScan(
  onDeviceFound: (device: BluetoothDeviceInfo) => void
): Promise<() => void> {
  if (Platform.OS === 'web') {
    throw new Error('Bluetooth scanning is not supported on web.');
  }

  const manager = getBleManager();
  if (!manager) {
    throw new Error('Bluetooth manager not available.');
  }

  const seen = new Set<string>();

  manager.startDeviceScan([SERVICE_UUID], null, (error: any, device: any) => {
    if (error) {
      console.error('Bluetooth scan error:', error);
      return;
    }
    if (!device || !device.id || seen.has(device.id)) {
      return;
    }

    seen.add(device.id);
    onDeviceFound({
      id: device.id,
      name: device.name || device.localName || 'Unknown Device',
      rssi: device.rssi,
    });
  });

  return () => {
    manager.stopDeviceScan();
  };
}

export async function connectToBluetoothDevice(deviceId: string): Promise<BluetoothDeviceInfo> {
  const manager = getBleManager();
  if (!manager) {
    throw new Error('Bluetooth manager not available.');
  }

  const device = await manager.connectToDevice(deviceId);
  await device.discoverAllServicesAndCharacteristics();
  connectedDevice = device;

  return {
    id: device.id,
    name: device.name || device.localName || 'Unknown Device',
    rssi: device.rssi,
  };
}

export async function disconnectBluetoothDevice(): Promise<void> {
  if (connectedDevice) {
    try {
      await connectedDevice.cancelConnection();
    } finally {
      connectedDevice = null;
    }
  }
}

export async function sendBluetoothMessage(deviceId: string, message: string): Promise<void> {
  if (!connectedDevice || connectedDevice.id !== deviceId) {
    throw new Error('Device not connected');
  }

  const payload = toBase64(message);
  await connectedDevice.writeCharacteristicWithResponseForService(
    SERVICE_UUID,
    MESSAGE_CHAR_UUID,
    payload
  );
}

export async function sendBluetoothPhoto(
  deviceId: string,
  photo: { uri: string; filename: string }
): Promise<void> {
  if (!connectedDevice || connectedDevice.id !== deviceId) {
    throw new Error('Device not connected');
  }

  const base64 = await FileSystem.readAsStringAsync(photo.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (base64.length > 18000) {
    throw new Error('Photo is too large for Bluetooth transfer.');
  }

  const payload = toBase64(JSON.stringify({
    filename: photo.filename,
    data: base64,
  }));

  await connectedDevice.writeCharacteristicWithResponseForService(
    SERVICE_UUID,
    PHOTO_CHAR_UUID,
    payload
  );
}
