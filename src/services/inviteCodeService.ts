import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, generateInviteCode, parseInviteCode } from '../constants';

/**
 * Invite Code Service
 *
 * Manages invite code validation and frame registration for P2P connections.
 * Invite codes are 8-character alphanumeric codes that identify frames on the network.
 */

export interface RegisteredFrame {
  deviceId: string;
  deviceName: string;
  inviteCode: string;
  ipAddress: string;
  port: number;
  lastSeen: number;
  publicKey?: string;
}

// In-memory cache of discovered frames
let discoveredFrames: Map<string, RegisteredFrame> = new Map();

// Storage key for persisted discovered frames
const DISCOVERED_FRAMES_KEY = '@frame/discovered_frames';

/**
 * Load discovered frames from storage
 */
export async function loadDiscoveredFrames(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(DISCOVERED_FRAMES_KEY);
    if (stored) {
      const frames: RegisteredFrame[] = JSON.parse(stored);
      discoveredFrames.clear();
      frames.forEach((frame) => {
        discoveredFrames.set(frame.inviteCode, frame);
      });
    }
  } catch (error) {
    console.error('Failed to load discovered frames:', error);
  }
}

/**
 * Save discovered frames to storage
 */
async function saveDiscoveredFrames(): Promise<void> {
  try {
    const frames = Array.from(discoveredFrames.values());
    await AsyncStorage.setItem(DISCOVERED_FRAMES_KEY, JSON.stringify(frames));
  } catch (error) {
    console.error('Failed to save discovered frames:', error);
  }
}

/**
 * Register a frame that was discovered via network or manual entry
 */
export async function registerDiscoveredFrame(frame: RegisteredFrame): Promise<void> {
  discoveredFrames.set(frame.inviteCode, {
    ...frame,
    lastSeen: Date.now(),
  });
  await saveDiscoveredFrames();
}

/**
 * Update frame's last seen timestamp
 */
export function updateFrameLastSeen(inviteCode: string): void {
  const frame = discoveredFrames.get(inviteCode);
  if (frame) {
    frame.lastSeen = Date.now();
    discoveredFrames.set(inviteCode, frame);
    saveDiscoveredFrames();
  }
}

/**
 * Remove a frame from discovered list
 */
export async function removeDiscoveredFrame(inviteCode: string): Promise<void> {
  discoveredFrames.delete(inviteCode);
  await saveDiscoveredFrames();
}

/**
 * Get a frame by its invite code
 */
export function getFrameByInviteCode(inviteCode: string): RegisteredFrame | null {
  // Clean the invite code (remove hyphens, uppercase)
  const cleaned = inviteCode.toUpperCase().replace(/-/g, '');
  return discoveredFrames.get(cleaned) || null;
}

/**
 * Validate an invite code format
 */
export function isValidInviteCodeFormat(code: string): boolean {
  const parsed = parseInviteCode(code);
  return parsed !== null && parsed.valid;
}

/**
 * Validate an invite code against known frames
 * Returns the frame info if found, null otherwise
 */
export async function validateInviteCode(
  inviteCode: string,
  expectedFrameSettings?: { inviteCode: string; name: string; deviceId: string }
): Promise<{
  valid: boolean;
  frame?: RegisteredFrame;
  error?: string;
}> {
  // Ensure frames are loaded
  if (discoveredFrames.size === 0) {
    await loadDiscoveredFrames();
  }

  // Clean the invite code
  const cleaned = inviteCode.toUpperCase().replace(/-/g, '');

  // Validate format first
  if (!isValidInviteCodeFormat(cleaned)) {
    return {
      valid: false,
      error: 'Invalid invite code format. Must be 8 alphanumeric characters.',
    };
  }

  // Check if we're validating against a specific frame's settings (self-validation)
  if (expectedFrameSettings && expectedFrameSettings.inviteCode) {
    const expectedCleaned = expectedFrameSettings.inviteCode.toUpperCase().replace(/-/g, '');
    if (cleaned === expectedCleaned) {
      return {
        valid: true,
        frame: {
          deviceId: expectedFrameSettings.deviceId,
          deviceName: expectedFrameSettings.name,
          inviteCode: cleaned,
          ipAddress: '',
          port: 8765,
          lastSeen: Date.now(),
        },
      };
    }
  }

  // Look up in discovered frames
  const frame = getFrameByInviteCode(cleaned);
  if (frame) {
    // Check if frame was seen recently (within last 24 hours)
    const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
    if (frame.lastSeen < twentyFourHoursAgo) {
      return {
        valid: false,
        error: 'This frame has not been seen recently. Please ensure it is online.',
      };
    }

    return {
      valid: true,
      frame,
    };
  }

  return {
    valid: false,
    error: 'Unknown invite code. Please ensure the frame is online and on the same network.',
  };
}

/**
 * Register this device as a frame with an invite code
 */
export async function registerSelfAsFrame(
  deviceId: string,
  deviceName: string,
  inviteCode: string,
  ipAddress: string,
  port: number,
  publicKey?: string
): Promise<void> {
  const cleanedCode = inviteCode.toUpperCase().replace(/-/g, '');
  await registerDiscoveredFrame({
    deviceId,
    deviceName,
    inviteCode: cleanedCode,
    ipAddress,
    port,
    lastSeen: Date.now(),
    publicKey,
  });
}

/**
 * Get all discovered frames
 */
export function getAllDiscoveredFrames(): RegisteredFrame[] {
  return Array.from(discoveredFrames.values());
}

/**
 * Clear all discovered frames (for testing/reset)
 */
export async function clearDiscoveredFrames(): Promise<void> {
  discoveredFrames.clear();
  await AsyncStorage.removeItem(DISCOVERED_FRAMES_KEY);
}

/**
 * Broadcast our frame's presence on the network
 * In production, this would use mDNS/Bonjour or a similar discovery protocol
 */
export function broadcastFramePresence(frame: RegisteredFrame): void {
  // Register ourselves in the discovered frames
  // This allows other instances on the same device to find us
  discoveredFrames.set(frame.inviteCode, {
    ...frame,
    lastSeen: Date.now(),
  });

  // Log for debugging
  console.log(`Broadcasting frame presence: ${frame.deviceName} (${frame.inviteCode})`);

  // In a full implementation, this would:
  // 1. Set up an mDNS service advertisement
  // 2. Respond to discovery queries
  // 3. Send periodic heartbeats
}

// Initialize on module load
loadDiscoveredFrames();
