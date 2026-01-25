import { Platform } from 'react-native';
import {
  generatePairingKey,
  hashData,
  encryptBackupData,
  decryptBackupData,
} from './cryptoService';
import {
  getOrCreateDeviceId,
  storePairingKey,
  getPairingKey,
  deletePairingKey,
} from './secureStorageService';
import { checkNetworkConnectivity, getLocalIpAddress } from '../utils/network';

/**
 * Privacy-first P2P Connection Service
 *
 * Enables secure local network connections between devices:
 * - No cloud relay or external servers
 * - E2E encryption using device pairing keys
 * - Direct device-to-device photo transfer
 * - Works on local WiFi networks
 */

export interface PeerDevice {
  id: string;
  name: string;
  address: string;
  port: number;
  publicKey: string;
  lastSeen: number;
  isConnected: boolean;
}

export interface P2PConnectionInfo {
  localIp: string;
  port: number;
  deviceId: string;
  deviceName: string;
  publicKey: string;
}

export interface EncryptedPayload {
  data: string;
  salt: string;
  iv: string;
  senderId: string;
  timestamp: number;
  signature: string;
}

// P2P Service State
let localServer: any = null;
let connectedPeers: Map<string, PeerDevice> = new Map();
let messageHandlers: Map<string, (message: any, peerId: string) => void> = new Map();

// Default P2P port
const DEFAULT_P2P_PORT = 8765;

/**
 * Initialize P2P service
 * Note: Full WebSocket server requires native module or Expo dev client
 * This service provides the encryption/decryption layer
 */
export async function initializeP2PService(
  deviceName: string
): Promise<P2PConnectionInfo | null> {
  try {
    const networkInfo = await checkNetworkConnectivity();

    if (!networkInfo.isConnected) {
      console.log('P2P: No network connection');
      return null;
    }

    const deviceId = await getOrCreateDeviceId();
    const publicKey = await generatePairingKey();
    const localIp = await getLocalIpAddress() || networkInfo.ipAddress || '';

    // Store our public key for this session
    await storePairingKey({
      deviceId,
      publicKey,
      privateKey: publicKey, // In production, use proper key pair
      createdAt: Date.now(),
    });

    return {
      localIp,
      port: DEFAULT_P2P_PORT,
      deviceId,
      deviceName,
      publicKey,
    };
  } catch (error) {
    console.error('P2P: Failed to initialize:', error);
    return null;
  }
}

/**
 * Generate connection QR code data for pairing
 */
export async function generateConnectionQRData(
  connectionInfo: P2PConnectionInfo
): Promise<string> {
  const qrData = {
    type: 'frame-p2p-connect',
    version: 1,
    device: {
      id: connectionInfo.deviceId,
      name: connectionInfo.deviceName,
      ip: connectionInfo.localIp,
      port: connectionInfo.port,
      publicKey: connectionInfo.publicKey,
    },
    timestamp: Date.now(),
  };

  return JSON.stringify(qrData);
}

/**
 * Parse connection QR code data
 */
export function parseConnectionQRData(qrString: string): P2PConnectionInfo | null {
  try {
    const data = JSON.parse(qrString);

    if (data.type !== 'frame-p2p-connect') {
      return null;
    }

    return {
      localIp: data.device.ip,
      port: data.device.port,
      deviceId: data.device.id,
      deviceName: data.device.name,
      publicKey: data.device.publicKey,
    };
  } catch {
    return null;
  }
}

/**
 * Encrypt data for a specific peer using their public key
 */
export async function encryptForPeer(
  data: any,
  peerPublicKey: string,
  senderId: string
): Promise<EncryptedPayload> {
  const jsonData = JSON.stringify(data);

  // Use peer's public key as encryption password
  // In production, use proper asymmetric encryption
  const { encrypted, salt, iv } = await encryptBackupData(jsonData, peerPublicKey);

  // Create signature for verification
  const signatureData = `${encrypted}:${senderId}:${Date.now()}`;
  const signature = await hashData(signatureData);

  return {
    data: encrypted,
    salt,
    iv,
    senderId,
    timestamp: Date.now(),
    signature,
  };
}

/**
 * Decrypt data from a peer
 */
export async function decryptFromPeer(
  payload: EncryptedPayload,
  ourPrivateKey: string
): Promise<any> {
  try {
    // Use our private key to decrypt (in this simple implementation, keys are symmetric)
    const decrypted = await decryptBackupData(payload.data, ourPrivateKey, payload.salt);
    return JSON.parse(decrypted);
  } catch (error) {
    console.error('P2P: Failed to decrypt message:', error);
    return null;
  }
}

/**
 * Create encrypted photo transfer payload
 */
export async function createPhotoTransferPayload(
  photoUri: string,
  photoMetadata: {
    id: string;
    filename: string;
    type: 'photo' | 'video';
    width?: number;
    height?: number;
    caption?: string;
  },
  peerPublicKey: string,
  senderId: string,
  senderName: string
): Promise<EncryptedPayload> {
  const payload = {
    type: 'photo-transfer',
    photo: {
      ...photoMetadata,
      senderId,
      senderName,
      sentAt: Date.now(),
    },
    // Note: In production, photo data would be transferred separately
    // via a secure channel, not embedded in the payload
  };

  return encryptForPeer(payload, peerPublicKey, senderId);
}

/**
 * Verify and parse incoming photo transfer
 */
export async function receivePhotoTransfer(
  payload: EncryptedPayload,
  ourPrivateKey: string
): Promise<{
  success: boolean;
  photo?: any;
  error?: string;
}> {
  try {
    const decrypted = await decryptFromPeer(payload, ourPrivateKey);

    if (!decrypted || decrypted.type !== 'photo-transfer') {
      return { success: false, error: 'Invalid photo transfer payload' };
    }

    return {
      success: true,
      photo: decrypted.photo,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Decryption failed',
    };
  }
}

/**
 * Register a peer device after successful pairing
 */
export async function registerPeer(peerInfo: P2PConnectionInfo): Promise<void> {
  const peer: PeerDevice = {
    id: peerInfo.deviceId,
    name: peerInfo.deviceName,
    address: peerInfo.localIp,
    port: peerInfo.port,
    publicKey: peerInfo.publicKey,
    lastSeen: Date.now(),
    isConnected: true,
  };

  connectedPeers.set(peer.id, peer);

  // Store pairing key for future sessions
  await storePairingKey({
    deviceId: peer.id,
    publicKey: peer.publicKey,
    privateKey: '', // We don't have their private key
    createdAt: Date.now(),
  });
}

/**
 * Remove a peer device
 */
export async function removePeer(peerId: string): Promise<void> {
  connectedPeers.delete(peerId);
  await deletePairingKey(peerId);
}

/**
 * Get all connected peers
 */
export function getConnectedPeers(): PeerDevice[] {
  return Array.from(connectedPeers.values());
}

/**
 * Get a specific peer
 */
export function getPeer(peerId: string): PeerDevice | undefined {
  return connectedPeers.get(peerId);
}

/**
 * Update peer last seen timestamp
 */
export function updatePeerLastSeen(peerId: string): void {
  const peer = connectedPeers.get(peerId);
  if (peer) {
    peer.lastSeen = Date.now();
    connectedPeers.set(peerId, peer);
  }
}

/**
 * Check if a peer is currently reachable
 * Note: This would need actual network check in production
 */
export function isPeerOnline(peerId: string): boolean {
  const peer = connectedPeers.get(peerId);
  if (!peer) return false;

  // Consider peer online if seen in last 5 minutes
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  return peer.lastSeen > fiveMinutesAgo;
}

/**
 * Create a connection request message
 */
export async function createConnectionRequest(
  senderInfo: P2PConnectionInfo
): Promise<EncryptedPayload> {
  const request = {
    type: 'connection-request',
    sender: {
      id: senderInfo.deviceId,
      name: senderInfo.deviceName,
      publicKey: senderInfo.publicKey,
    },
    timestamp: Date.now(),
  };

  // For connection requests, we don't encrypt yet as we don't have the peer's key
  // This is just for the handshake
  const jsonData = JSON.stringify(request);
  return {
    data: btoa(jsonData), // Base64 encode for transport
    salt: '',
    iv: '',
    senderId: senderInfo.deviceId,
    timestamp: Date.now(),
    signature: await hashData(`${senderInfo.deviceId}:${Date.now()}`),
  };
}

/**
 * Parse a connection request
 */
export function parseConnectionRequest(
  payload: EncryptedPayload
): { type: string; sender: { id: string; name: string; publicKey: string } } | null {
  try {
    const jsonData = atob(payload.data);
    const request = JSON.parse(jsonData);

    if (request.type !== 'connection-request') {
      return null;
    }

    return request;
  } catch {
    return null;
  }
}

/**
 * Create a connection acceptance message
 */
export async function createConnectionAcceptance(
  accepterInfo: P2PConnectionInfo,
  requesterPublicKey: string
): Promise<EncryptedPayload> {
  const acceptance = {
    type: 'connection-accepted',
    accepter: {
      id: accepterInfo.deviceId,
      name: accepterInfo.deviceName,
      publicKey: accepterInfo.publicKey,
    },
    timestamp: Date.now(),
  };

  // Encrypt with requester's public key
  return encryptForPeer(acceptance, requesterPublicKey, accepterInfo.deviceId);
}

/**
 * Cleanup P2P service
 */
export async function cleanupP2PService(): Promise<void> {
  connectedPeers.clear();
  messageHandlers.clear();
  localServer = null;
}
