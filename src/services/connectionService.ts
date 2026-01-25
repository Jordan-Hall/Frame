import { v4 as uuidv4 } from 'uuid';
import { MediaItem, ConnectedDevice, PendingConnection } from '../types';
import { SERVER_PORT } from '../constants';

// Types for communication protocol
export interface ConnectionMessage {
  type: 'connect' | 'disconnect' | 'send_photos' | 'request_albums' | 'heartbeat';
  deviceId: string;
  deviceName: string;
  payload?: unknown;
}

export interface PhotoUploadMessage {
  type: 'send_photos';
  deviceId: string;
  albumId?: string;
  photos: Array<{
    uri: string;
    filename: string;
    base64?: string;
  }>;
}

export interface ConnectionResponse {
  success: boolean;
  message: string;
  data?: unknown;
}

// Connection state manager
class ConnectionManager {
  private static instance: ConnectionManager;
  private connectedDevices: Map<string, ConnectedDevice> = new Map();
  private pendingConnections: Map<string, PendingConnection> = new Map();
  private onConnectionRequest?: (connection: PendingConnection) => void;
  private onPhotosReceived?: (photos: MediaItem[], albumId?: string) => void;

  private constructor() {}

  static getInstance(): ConnectionManager {
    if (!ConnectionManager.instance) {
      ConnectionManager.instance = new ConnectionManager();
    }
    return ConnectionManager.instance;
  }

  setOnConnectionRequest(callback: (connection: PendingConnection) => void) {
    this.onConnectionRequest = callback;
  }

  setOnPhotosReceived(callback: (photos: MediaItem[], albumId?: string) => void) {
    this.onPhotosReceived = callback;
  }

  handleIncomingConnection(message: ConnectionMessage): ConnectionResponse {
    switch (message.type) {
      case 'connect':
        return this.handleConnectRequest(message);
      case 'disconnect':
        return this.handleDisconnect(message.deviceId);
      case 'heartbeat':
        return this.handleHeartbeat(message.deviceId);
      default:
        return { success: false, message: 'Unknown message type' };
    }
  }

  private handleConnectRequest(message: ConnectionMessage): ConnectionResponse {
    // Check if device is already connected
    if (this.connectedDevices.has(message.deviceId)) {
      return { success: true, message: 'Already connected' };
    }

    // Create pending connection
    const pending: PendingConnection = {
      id: uuidv4(),
      deviceId: message.deviceId,
      deviceName: message.deviceName,
      type: 'wifi',
      address: '', // Would be filled from actual connection
      requestedAt: Date.now(),
    };

    this.pendingConnections.set(pending.id, pending);
    this.onConnectionRequest?.(pending);

    return {
      success: true,
      message: 'Connection request pending approval',
      data: { requestId: pending.id },
    };
  }

  approveConnection(requestId: string): ConnectedDevice | null {
    const pending = this.pendingConnections.get(requestId);
    if (!pending) return null;

    const device: ConnectedDevice = {
      id: pending.deviceId,
      name: pending.deviceName,
      type: pending.type,
      address: pending.address,
      connectedAt: Date.now(),
      approved: true,
    };

    this.connectedDevices.set(device.id, device);
    this.pendingConnections.delete(requestId);

    return device;
  }

  rejectConnection(requestId: string): boolean {
    return this.pendingConnections.delete(requestId);
  }

  private handleDisconnect(deviceId: string): ConnectionResponse {
    if (this.connectedDevices.delete(deviceId)) {
      return { success: true, message: 'Disconnected successfully' };
    }
    return { success: false, message: 'Device not found' };
  }

  private handleHeartbeat(deviceId: string): ConnectionResponse {
    const device = this.connectedDevices.get(deviceId);
    if (device) {
      return { success: true, message: 'Alive' };
    }
    return { success: false, message: 'Not connected' };
  }

  handlePhotoUpload(message: PhotoUploadMessage): ConnectionResponse {
    // Verify device is connected
    if (!this.connectedDevices.has(message.deviceId)) {
      return { success: false, message: 'Device not connected' };
    }

    // Convert to MediaItem objects
    const photos: MediaItem[] = message.photos.map((p) => ({
      id: uuidv4(),
      uri: p.uri,
      filename: p.filename,
      type: 'photo' as const,
      createdAt: Date.now(),
      isHidden: false,
      isFavorite: false,
      reactions: [],
      senderId: message.deviceId,
      receivedAt: Date.now(),
      importSource: 'received' as const,
    }));

    this.onPhotosReceived?.(photos, message.albumId);

    return {
      success: true,
      message: `Received ${photos.length} photos`,
      data: { count: photos.length },
    };
  }

  getConnectedDevices(): ConnectedDevice[] {
    return Array.from(this.connectedDevices.values());
  }

  getPendingConnections(): PendingConnection[] {
    return Array.from(this.pendingConnections.values());
  }

  isDeviceConnected(deviceId: string): boolean {
    return this.connectedDevices.has(deviceId);
  }

  disconnectDevice(deviceId: string): boolean {
    return this.connectedDevices.delete(deviceId);
  }
}

export const connectionManager = ConnectionManager.getInstance();

// Helper function to generate connection URL
export function generateConnectionUrl(ipAddress: string): string {
  return `http://${ipAddress}:${SERVER_PORT}`;
}

// Helper function to generate connection QR data
export function generateQRData(deviceInfo: {
  id: string;
  name: string;
  ipAddress: string;
  port: number;
}): string {
  return JSON.stringify({
    type: 'frame-connect',
    version: '1.0',
    deviceId: deviceInfo.id,
    deviceName: deviceInfo.name,
    url: `http://${deviceInfo.ipAddress}:${deviceInfo.port}`,
    timestamp: Date.now(),
  });
}

// Parse QR code data
export function parseQRData(data: string): {
  deviceId: string;
  deviceName: string;
  url: string;
} | null {
  try {
    const parsed = JSON.parse(data);
    if (parsed.type === 'frame-connect') {
      return {
        deviceId: parsed.deviceId,
        deviceName: parsed.deviceName,
        url: parsed.url,
      };
    }
    return null;
  } catch {
    return null;
  }
}
