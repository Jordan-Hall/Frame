import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import {
  Album,
  MediaItem,
  Photo,
  Reaction,
  ConnectedDevice,
  PendingConnection,
  SlideshowSettings,
  FrameSettings,
  GestureSettings,
  AccessibilitySettings,
  DeviceInfo,
  AppMode,
  FrameState,
  FrameNotification,
  CloudAccount,
  WeatherData,
  TrustedDevice,
  BlockedDevice,
  ConnectionHistoryRecord,
  ConnectionApprovalSettings,
} from '../types';
import {
  DEFAULT_SLIDESHOW_SETTINGS,
  DEFAULT_FRAME_SETTINGS,
  DEFAULT_GESTURE_SETTINGS,
  DEFAULT_ACCESSIBILITY_SETTINGS,
  DEFAULT_CONNECTION_APPROVAL_SETTINGS,
  STORAGE_KEYS,
  generateInviteCode,
} from '../constants';

interface AppState {
  // Albums
  albums: Album[];
  addAlbum: (name: string) => Album;
  updateAlbum: (id: string, updates: Partial<Album>) => void;
  deleteAlbum: (id: string) => void;
  moveAlbumToTrash: (id: string) => void;
  restoreAlbumFromTrash: (id: string) => void;
  permanentlyDeleteAlbum: (id: string) => void;
  cleanupExpiredTrash: () => void;
  addPhotosToAlbum: (albumId: string, photos: MediaItem[]) => void;
  addMediaToAlbum: (albumId: string, media: MediaItem[]) => void;
  removePhotoFromAlbum: (albumId: string, photoId: string) => void;
  removeMediaFromAlbum: (albumId: string, mediaId: string) => void;

  // Media actions (favorites, hide, reactions)
  toggleFavorite: (albumId: string, mediaId: string) => void;
  toggleHideMedia: (albumId: string, mediaId: string) => void;
  addReaction: (albumId: string, mediaId: string, emoji: string, userId: string, userName: string) => void;
  removeReaction: (albumId: string, mediaId: string, reactionId: string) => void;
  updateCaption: (albumId: string, mediaId: string, caption: string) => void;
  updatePhotoInAlbum: (albumId: string, mediaId: string, updates: Partial<MediaItem>) => void;

  // Connections
  connectedDevices: ConnectedDevice[];
  pendingConnections: PendingConnection[];
  addPendingConnection: (connection: Omit<PendingConnection, 'id' | 'requestedAt' | 'expiresAt'>) => void;
  approveConnection: (connectionId: string, trustDevice?: boolean) => void;
  rejectConnection: (connectionId: string, blockDevice?: boolean) => void;
  removeConnectedDevice: (deviceId: string) => void;
  updateDeviceActivity: (deviceId: string) => void;
  cleanupExpiredConnections: () => void;

  // Trusted & Blocked Devices
  trustedDevices: TrustedDevice[];
  blockedDevices: BlockedDevice[];
  addTrustedDevice: (deviceId: string, deviceName: string) => void;
  removeTrustedDevice: (deviceId: string) => void;
  addBlockedDevice: (deviceId: string, deviceName: string, reason?: string) => void;
  removeBlockedDevice: (deviceId: string) => void;
  isDeviceTrusted: (deviceId: string) => boolean;
  isDeviceBlocked: (deviceId: string) => boolean;

  // Connection History
  connectionHistory: ConnectionHistoryRecord[];
  addConnectionHistoryRecord: (record: Omit<ConnectionHistoryRecord, 'id' | 'timestamp'>) => void;
  clearConnectionHistory: () => void;

  // Connection Approval Settings
  connectionApprovalSettings: ConnectionApprovalSettings;
  updateConnectionApprovalSettings: (settings: Partial<ConnectionApprovalSettings>) => void;

  // Settings
  slideshowSettings: SlideshowSettings;
  updateSlideshowSettings: (settings: Partial<SlideshowSettings>) => void;

  frameSettings: FrameSettings;
  updateFrameSettings: (settings: Partial<FrameSettings>) => void;

  gestureSettings: GestureSettings;
  updateGestureSettings: (settings: Partial<GestureSettings>) => void;

  accessibilitySettings: AccessibilitySettings;
  updateAccessibilitySettings: (settings: Partial<AccessibilitySettings>) => void;

  // Device Info
  deviceInfo: DeviceInfo | null;
  setDeviceInfo: (info: DeviceInfo) => void;

  // App Mode
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;

  // Frame State (for when running as a frame)
  frameState: FrameState;
  setCurrentAlbum: (albumId: string | null) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setCurrentPhotoIndex: (index: number) => void;
  setIsSleeping: (isSleeping: boolean) => void;
  updateLastInteraction: () => void;
  nextPhoto: () => void;
  previousPhoto: () => void;

  // Weather
  weatherData: WeatherData | null;
  setWeatherData: (data: WeatherData | null) => void;

  // Notifications
  notifications: FrameNotification[];
  addNotification: (notification: Omit<FrameNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // Cloud Accounts
  cloudAccounts: CloudAccount[];
  addCloudAccount: (account: Omit<CloudAccount, 'id' | 'connectedAt'>) => void;
  removeCloudAccount: (id: string) => void;

  // Private Album
  privateAlbumUnlocked: boolean;
  setPrivateAlbumUnlocked: (unlocked: boolean) => void;
  moveToPrivateAlbum: (albumId: string, mediaId: string) => void;
  moveFromPrivateAlbum: (mediaId: string, targetAlbumId: string) => void;
  addToPrivateAlbum: (media: MediaItem[]) => void;
  getPrivatePhotos: () => MediaItem[];
  getPrivateAlbum: () => Album | undefined;

  // Persistence
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;

  // Initialization
  isInitialized: boolean;
  setInitialized: (value: boolean) => void;

  // Onboarding
  hasCompletedOnboarding: boolean;
  completeOnboarding: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  albums: [],
  connectedDevices: [],
  pendingConnections: [],
  trustedDevices: [],
  blockedDevices: [],
  connectionHistory: [],
  connectionApprovalSettings: DEFAULT_CONNECTION_APPROVAL_SETTINGS,
  slideshowSettings: DEFAULT_SLIDESHOW_SETTINGS,
  frameSettings: DEFAULT_FRAME_SETTINGS,
  gestureSettings: DEFAULT_GESTURE_SETTINGS,
  accessibilitySettings: DEFAULT_ACCESSIBILITY_SETTINGS,
  deviceInfo: null,
  appMode: 'frame',
  frameState: {
    currentAlbumId: null,
    isPlaying: false,
    currentPhotoIndex: 0,
    isSleeping: false,
    lastInteractionAt: Date.now(),
  },
  weatherData: null,
  notifications: [],
  cloudAccounts: [],
  privateAlbumUnlocked: false,
  isInitialized: false,
  hasCompletedOnboarding: false,

  // Album actions
  addAlbum: (name: string) => {
    const newAlbum: Album = {
      id: uuidv4(),
      name,
      photos: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    set((state) => {
      const newState = { albums: [...state.albums, newAlbum] };
      get().saveToStorage();
      return newState;
    });
    return newAlbum;
  },

  updateAlbum: (id: string, updates: Partial<Album>) => {
    set((state) => {
      const newAlbums = state.albums.map((album) =>
        album.id === id ? { ...album, ...updates, updatedAt: Date.now() } : album
      );
      const newState = { albums: newAlbums };
      get().saveToStorage();
      return newState;
    });
  },

  deleteAlbum: (id: string) => {
    // Move to trash instead of immediate deletion
    get().moveAlbumToTrash(id);
  },

  moveAlbumToTrash: (id: string) => {
    const thirtyDaysFromNow = Date.now() + (30 * 24 * 60 * 60 * 1000);
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === id) {
          return {
            ...album,
            isTrashed: true,
            trashedAt: Date.now(),
            deletesAt: thirtyDaysFromNow,
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  restoreAlbumFromTrash: (id: string) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === id) {
          return {
            ...album,
            isTrashed: false,
            trashedAt: undefined,
            deletesAt: undefined,
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  permanentlyDeleteAlbum: (id: string) => {
    set((state) => {
      const newState = { albums: state.albums.filter((album) => album.id !== id) };
      get().saveToStorage();
      return newState;
    });
  },

  cleanupExpiredTrash: () => {
    const now = Date.now();
    set((state) => {
      const newAlbums = state.albums.filter((album) => {
        // Remove albums that have been in trash for more than 30 days
        if (album.isTrashed && album.deletesAt && album.deletesAt < now) {
          return false;
        }
        return true;
      });
      if (newAlbums.length !== state.albums.length) {
        get().saveToStorage();
      }
      return { albums: newAlbums };
    });
  },

  // Legacy method for backwards compatibility
  addPhotosToAlbum: (albumId: string, photos: MediaItem[]) => {
    get().addMediaToAlbum(albumId, photos);
  },

  addMediaToAlbum: (albumId: string, media: MediaItem[]) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          const existingIds = new Set(album.photos.map((p) => p.id));
          const newMedia = media.filter((m) => !existingIds.has(m.id));
          return {
            ...album,
            photos: [...album.photos, ...newMedia],
            coverPhoto: album.coverPhoto || newMedia[0]?.uri,
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  removePhotoFromAlbum: (albumId: string, photoId: string) => {
    get().removeMediaFromAlbum(albumId, photoId);
  },

  removeMediaFromAlbum: (albumId: string, mediaId: string) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          const newPhotos = album.photos.filter((p) => p.id !== mediaId);
          return {
            ...album,
            photos: newPhotos,
            coverPhoto: album.coverPhoto === mediaId ? newPhotos[0]?.uri : album.coverPhoto,
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  // Media actions
  toggleFavorite: (albumId: string, mediaId: string) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.map((photo) =>
              photo.id === mediaId
                ? { ...photo, isFavorite: !photo.isFavorite }
                : photo
            ),
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  toggleHideMedia: (albumId: string, mediaId: string) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.map((photo) =>
              photo.id === mediaId
                ? { ...photo, isHidden: !photo.isHidden }
                : photo
            ),
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  addReaction: (albumId: string, mediaId: string, emoji: string, userId: string, userName: string) => {
    const reaction: Reaction = {
      id: uuidv4(),
      emoji,
      userId,
      userName,
      createdAt: Date.now(),
    };
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.map((photo) =>
              photo.id === mediaId
                ? { ...photo, reactions: [...photo.reactions, reaction] }
                : photo
            ),
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  removeReaction: (albumId: string, mediaId: string, reactionId: string) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.map((photo) =>
              photo.id === mediaId
                ? { ...photo, reactions: photo.reactions.filter((r) => r.id !== reactionId) }
                : photo
            ),
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  updateCaption: (albumId: string, mediaId: string, caption: string) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.map((photo) =>
              photo.id === mediaId
                ? { ...photo, caption }
                : photo
            ),
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  updatePhotoInAlbum: (albumId: string, mediaId: string, updates: Partial<MediaItem>) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.map((photo) =>
              photo.id === mediaId
                ? { ...photo, ...updates }
                : photo
            ),
            updatedAt: Date.now(),
          };
        }
        return album;
      });
      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  // Connection actions
  addPendingConnection: (connection) => {
    const state = get();

    // Check if device is blocked
    if (state.blockedDevices.some((d) => d.deviceId === connection.deviceId)) {
      // Auto-reject blocked devices
      get().addConnectionHistoryRecord({
        deviceId: connection.deviceId,
        deviceName: connection.deviceName,
        type: connection.type,
        action: 'auto_rejected',
      });
      return;
    }

    // Check if device is trusted
    if (state.trustedDevices.some((d) => d.deviceId === connection.deviceId)) {
      // Auto-approve trusted devices
      const newDevice: ConnectedDevice = {
        id: connection.deviceId,
        name: connection.deviceName,
        type: connection.type,
        address: connection.address,
        connectedAt: Date.now(),
        approved: true,
        lastActiveAt: Date.now(),
        photoCount: 0,
      };

      set((state) => ({
        connectedDevices: [...state.connectedDevices, newDevice],
      }));

      get().addConnectionHistoryRecord({
        deviceId: connection.deviceId,
        deviceName: connection.deviceName,
        type: connection.type,
        action: 'auto_approved',
      });
      get().saveToStorage();
      return;
    }

    // Add to pending connections with expiration
    const expirationHours = state.connectionApprovalSettings.requestExpirationHours;
    const newConnection: PendingConnection = {
      ...connection,
      id: uuidv4(),
      requestedAt: Date.now(),
      expiresAt: Date.now() + expirationHours * 60 * 60 * 1000,
    };
    set((state) => ({
      pendingConnections: [...state.pendingConnections, newConnection],
    }));
  },

  approveConnection: (connectionId: string, trustDevice?: boolean) => {
    set((state) => {
      const pending = state.pendingConnections.find((c) => c.id === connectionId);
      if (!pending) return state;

      const newDevice: ConnectedDevice = {
        id: pending.deviceId,
        name: pending.deviceName,
        type: pending.type,
        address: pending.address,
        connectedAt: Date.now(),
        approved: true,
        lastActiveAt: Date.now(),
        photoCount: 0,
      };

      // Add to trusted devices if requested
      let newTrustedDevices = state.trustedDevices;
      if (trustDevice) {
        const alreadyTrusted = state.trustedDevices.some((d) => d.deviceId === pending.deviceId);
        if (!alreadyTrusted) {
          newTrustedDevices = [
            ...state.trustedDevices,
            {
              deviceId: pending.deviceId,
              deviceName: pending.deviceName,
              trustedAt: Date.now(),
              addedBy: 'auto',
            },
          ];
        }
      }

      // Add to history
      get().addConnectionHistoryRecord({
        deviceId: pending.deviceId,
        deviceName: pending.deviceName,
        type: pending.type,
        action: 'approved',
      });

      const newState = {
        connectedDevices: [...state.connectedDevices, newDevice],
        pendingConnections: state.pendingConnections.filter((c) => c.id !== connectionId),
        trustedDevices: newTrustedDevices,
      };
      get().saveToStorage();
      return newState;
    });
  },

  rejectConnection: (connectionId: string, blockDevice?: boolean) => {
    set((state) => {
      const pending = state.pendingConnections.find((c) => c.id === connectionId);
      if (!pending) {
        return { pendingConnections: state.pendingConnections.filter((c) => c.id !== connectionId) };
      }

      // Add to blocked devices if requested
      let newBlockedDevices = state.blockedDevices;
      if (blockDevice) {
        const alreadyBlocked = state.blockedDevices.some((d) => d.deviceId === pending.deviceId);
        if (!alreadyBlocked) {
          newBlockedDevices = [
            ...state.blockedDevices,
            {
              deviceId: pending.deviceId,
              deviceName: pending.deviceName,
              blockedAt: Date.now(),
              reason: 'Rejected by user',
            },
          ];
        }
      }

      // Add to history
      get().addConnectionHistoryRecord({
        deviceId: pending.deviceId,
        deviceName: pending.deviceName,
        type: pending.type,
        action: 'rejected',
      });

      get().saveToStorage();
      return {
        pendingConnections: state.pendingConnections.filter((c) => c.id !== connectionId),
        blockedDevices: newBlockedDevices,
      };
    });
  },

  removeConnectedDevice: (deviceId: string) => {
    set((state) => {
      const device = state.connectedDevices.find((d) => d.id === deviceId);
      if (device) {
        // Calculate session duration
        const sessionDuration = Date.now() - device.connectedAt;
        get().addConnectionHistoryRecord({
          deviceId: device.id,
          deviceName: device.name,
          type: device.type,
          action: 'disconnected',
          photosReceived: device.photoCount,
          sessionDuration,
        });
      }

      const newState = {
        connectedDevices: state.connectedDevices.filter((d) => d.id !== deviceId),
      };
      get().saveToStorage();
      return newState;
    });
  },

  updateDeviceActivity: (deviceId: string) => {
    set((state) => ({
      connectedDevices: state.connectedDevices.map((d) =>
        d.id === deviceId ? { ...d, lastActiveAt: Date.now() } : d
      ),
    }));
  },

  cleanupExpiredConnections: () => {
    const state = get();
    if (!state.connectionApprovalSettings.autoRejectExpired) return;

    const now = Date.now();
    const expired = state.pendingConnections.filter((c) => c.expiresAt && c.expiresAt < now);

    if (expired.length > 0) {
      // Add expired connections to history
      expired.forEach((c) => {
        get().addConnectionHistoryRecord({
          deviceId: c.deviceId,
          deviceName: c.deviceName,
          type: c.type,
          action: 'expired',
        });
      });

      set((state) => ({
        pendingConnections: state.pendingConnections.filter((c) => !c.expiresAt || c.expiresAt >= now),
      }));
    }
  },

  // Trusted & Blocked Devices
  addTrustedDevice: (deviceId: string, deviceName: string) => {
    set((state) => {
      const alreadyTrusted = state.trustedDevices.some((d) => d.deviceId === deviceId);
      if (alreadyTrusted) return state;

      const newState = {
        trustedDevices: [
          ...state.trustedDevices,
          {
            deviceId,
            deviceName,
            trustedAt: Date.now(),
            addedBy: 'manual' as const,
          },
        ],
        // Also remove from blocked if present
        blockedDevices: state.blockedDevices.filter((d) => d.deviceId !== deviceId),
      };
      get().saveToStorage();
      return newState;
    });
  },

  removeTrustedDevice: (deviceId: string) => {
    set((state) => {
      const newState = {
        trustedDevices: state.trustedDevices.filter((d) => d.deviceId !== deviceId),
      };
      get().saveToStorage();
      return newState;
    });
  },

  addBlockedDevice: (deviceId: string, deviceName: string, reason?: string) => {
    set((state) => {
      const alreadyBlocked = state.blockedDevices.some((d) => d.deviceId === deviceId);
      if (alreadyBlocked) return state;

      const newState = {
        blockedDevices: [
          ...state.blockedDevices,
          {
            deviceId,
            deviceName,
            blockedAt: Date.now(),
            reason,
          },
        ],
        // Also remove from trusted if present
        trustedDevices: state.trustedDevices.filter((d) => d.deviceId !== deviceId),
        // Remove any pending connections from this device
        pendingConnections: state.pendingConnections.filter((c) => c.deviceId !== deviceId),
        // Disconnect if currently connected
        connectedDevices: state.connectedDevices.filter((d) => d.id !== deviceId),
      };
      get().saveToStorage();
      return newState;
    });
  },

  removeBlockedDevice: (deviceId: string) => {
    set((state) => {
      const newState = {
        blockedDevices: state.blockedDevices.filter((d) => d.deviceId !== deviceId),
      };
      get().saveToStorage();
      return newState;
    });
  },

  isDeviceTrusted: (deviceId: string) => {
    return get().trustedDevices.some((d) => d.deviceId === deviceId);
  },

  isDeviceBlocked: (deviceId: string) => {
    return get().blockedDevices.some((d) => d.deviceId === deviceId);
  },

  // Connection History
  addConnectionHistoryRecord: (record) => {
    const newRecord: ConnectionHistoryRecord = {
      ...record,
      id: uuidv4(),
      timestamp: Date.now(),
    };
    set((state) => ({
      connectionHistory: [newRecord, ...state.connectionHistory].slice(0, 500), // Keep last 500
    }));
  },

  clearConnectionHistory: () => {
    set({ connectionHistory: [] });
    get().saveToStorage();
  },

  // Connection Approval Settings
  updateConnectionApprovalSettings: (settings: Partial<ConnectionApprovalSettings>) => {
    set((state) => {
      const newState = {
        connectionApprovalSettings: { ...state.connectionApprovalSettings, ...settings },
      };
      get().saveToStorage();
      return newState;
    });
  },

  // Settings actions
  updateSlideshowSettings: (settings: Partial<SlideshowSettings>) => {
    set((state) => {
      const newState = {
        slideshowSettings: { ...state.slideshowSettings, ...settings },
      };
      get().saveToStorage();
      return newState;
    });
  },

  updateFrameSettings: (settings: Partial<FrameSettings>) => {
    set((state) => {
      const newState = {
        frameSettings: { ...state.frameSettings, ...settings },
      };
      get().saveToStorage();
      return newState;
    });
  },

  updateGestureSettings: (settings: Partial<GestureSettings>) => {
    set((state) => {
      const newState = {
        gestureSettings: { ...state.gestureSettings, ...settings },
      };
      get().saveToStorage();
      return newState;
    });
  },

  updateAccessibilitySettings: (settings: Partial<AccessibilitySettings>) => {
    set((state) => {
      const newState = {
        accessibilitySettings: { ...state.accessibilitySettings, ...settings },
      };
      get().saveToStorage();
      return newState;
    });
  },

  // Device info actions
  setDeviceInfo: (info: DeviceInfo) => {
    set({ deviceInfo: info });
    get().saveToStorage();
  },

  // App mode actions
  setAppMode: (mode: AppMode) => {
    set({ appMode: mode });
    get().saveToStorage();
  },

  // Frame state actions
  setCurrentAlbum: (albumId: string | null) => {
    set((state) => ({
      frameState: { ...state.frameState, currentAlbumId: albumId, currentPhotoIndex: 0 },
    }));
    get().saveToStorage();
  },

  setIsPlaying: (isPlaying: boolean) => {
    set((state) => ({
      frameState: { ...state.frameState, isPlaying },
    }));
  },

  setCurrentPhotoIndex: (index: number) => {
    set((state) => ({
      frameState: { ...state.frameState, currentPhotoIndex: index },
    }));
  },

  setIsSleeping: (isSleeping: boolean) => {
    set((state) => ({
      frameState: { ...state.frameState, isSleeping },
    }));
  },

  updateLastInteraction: () => {
    set((state) => ({
      frameState: { ...state.frameState, lastInteractionAt: Date.now() },
    }));
  },

  nextPhoto: () => {
    const state = get();
    const album = state.albums.find((a) => a.id === state.frameState.currentAlbumId);
    if (!album) return;

    // Filter out hidden photos
    const visiblePhotos = album.photos.filter((p) => !p.isHidden);
    if (visiblePhotos.length === 0) return;

    const currentIndex = state.frameState.currentPhotoIndex;
    const nextIndex = (currentIndex + 1) % visiblePhotos.length;
    set((state) => ({
      frameState: { ...state.frameState, currentPhotoIndex: nextIndex },
    }));
  },

  previousPhoto: () => {
    const state = get();
    const album = state.albums.find((a) => a.id === state.frameState.currentAlbumId);
    if (!album) return;

    // Filter out hidden photos
    const visiblePhotos = album.photos.filter((p) => !p.isHidden);
    if (visiblePhotos.length === 0) return;

    const currentIndex = state.frameState.currentPhotoIndex;
    const prevIndex = currentIndex === 0 ? visiblePhotos.length - 1 : currentIndex - 1;
    set((state) => ({
      frameState: { ...state.frameState, currentPhotoIndex: prevIndex },
    }));
  },

  // Weather
  setWeatherData: (data: WeatherData | null) => {
    set({ weatherData: data });
  },

  // Notifications
  addNotification: (notification) => {
    const newNotification: FrameNotification = {
      ...notification,
      id: uuidv4(),
      createdAt: Date.now(),
      read: false,
    };
    set((state) => ({
      notifications: [newNotification, ...state.notifications].slice(0, 100), // Keep last 100
    }));
  },

  markNotificationRead: (id: string) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  },

  clearNotifications: () => {
    set({ notifications: [] });
  },

  // Cloud Accounts
  addCloudAccount: (account) => {
    const newAccount: CloudAccount = {
      ...account,
      id: uuidv4(),
      connectedAt: Date.now(),
    };
    set((state) => ({
      cloudAccounts: [...state.cloudAccounts, newAccount],
    }));
    get().saveToStorage();
  },

  removeCloudAccount: (id: string) => {
    set((state) => ({
      cloudAccounts: state.cloudAccounts.filter((a) => a.id !== id),
    }));
    get().saveToStorage();
  },

  // Private Album
  setPrivateAlbumUnlocked: (unlocked: boolean) => {
    set({ privateAlbumUnlocked: unlocked });
    // Auto-lock after 5 minutes of inactivity
    if (unlocked) {
      setTimeout(() => {
        set({ privateAlbumUnlocked: false });
      }, 5 * 60 * 1000);
    }
  },

  moveToPrivateAlbum: (albumId: string, mediaId: string) => {
    set((state) => {
      // Ensure private album exists
      let privateAlbum = state.albums.find((a) => a.id === 'private-album');
      const sourceAlbum = state.albums.find((a) => a.id === albumId);

      if (!sourceAlbum) return state;

      const mediaToMove = sourceAlbum.photos.find((p) => p.id === mediaId);
      if (!mediaToMove) return state;

      let newAlbums = state.albums;

      if (!privateAlbum) {
        // Create private album
        privateAlbum = {
          id: 'private-album',
          name: 'Private',
          photos: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        };
        newAlbums = [...newAlbums, privateAlbum];
      }

      // Move the media
      newAlbums = newAlbums.map((album) => {
        if (album.id === albumId) {
          return {
            ...album,
            photos: album.photos.filter((p) => p.id !== mediaId),
            updatedAt: Date.now(),
          };
        }
        if (album.id === 'private-album') {
          return {
            ...album,
            photos: [...album.photos, { ...mediaToMove, isHidden: true }],
            updatedAt: Date.now(),
          };
        }
        return album;
      });

      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  moveFromPrivateAlbum: (mediaId: string, targetAlbumId: string) => {
    set((state) => {
      const privateAlbum = state.albums.find((a) => a.id === 'private-album');
      const targetAlbum = state.albums.find((a) => a.id === targetAlbumId);

      if (!privateAlbum || !targetAlbum) return state;

      const mediaToMove = privateAlbum.photos.find((p) => p.id === mediaId);
      if (!mediaToMove) return state;

      const newAlbums = state.albums.map((album) => {
        if (album.id === 'private-album') {
          return {
            ...album,
            photos: album.photos.filter((p) => p.id !== mediaId),
            updatedAt: Date.now(),
          };
        }
        if (album.id === targetAlbumId) {
          return {
            ...album,
            photos: [...album.photos, { ...mediaToMove, isHidden: false }],
            updatedAt: Date.now(),
          };
        }
        return album;
      });

      get().saveToStorage();
      return { albums: newAlbums };
    });
  },

  addToPrivateAlbum: (media: MediaItem[]) => {
    set((state) => {
      let privateAlbum = state.albums.find((a) => a.id === 'private-album');
      let newAlbums = state.albums;

      // Mark all media as hidden
      const hiddenMedia = media.map((m) => ({ ...m, isHidden: true }));

      if (!privateAlbum) {
        // Create private album with media
        privateAlbum = {
          id: 'private-album',
          name: 'Private',
          photos: hiddenMedia,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        };
        newAlbums = [...newAlbums, privateAlbum];
      } else {
        // Add to existing private album
        newAlbums = newAlbums.map((album) => {
          if (album.id === 'private-album') {
            return {
              ...album,
              photos: [...album.photos, ...hiddenMedia],
              updatedAt: Date.now(),
            };
          }
          return album;
        });
      }

      return { albums: newAlbums };
    });
    get().saveToStorage();
  },

  getPrivatePhotos: () => {
    const state = get();
    const privateAlbum = state.albums.find((a) => a.id === 'private-album');
    return privateAlbum?.photos || [];
  },

  getPrivateAlbum: () => {
    const state = get();
    return state.albums.find((a) => a.id === 'private-album');
  },

  // Persistence
  loadFromStorage: async () => {
    try {
      const [
        albumsData,
        slideshowSettingsData,
        frameSettingsData,
        gestureSettingsData,
        accessibilitySettingsData,
        deviceData,
        devicesData,
        modeData,
        frameData,
        cloudData,
        trustedDevicesData,
        blockedDevicesData,
        connectionHistoryData,
        connectionApprovalSettingsData,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.ALBUMS),
        AsyncStorage.getItem(STORAGE_KEYS.SLIDESHOW_SETTINGS),
        AsyncStorage.getItem(STORAGE_KEYS.FRAME_SETTINGS),
        AsyncStorage.getItem(STORAGE_KEYS.GESTURE_SETTINGS),
        AsyncStorage.getItem(STORAGE_KEYS.ACCESSIBILITY_SETTINGS),
        AsyncStorage.getItem(STORAGE_KEYS.DEVICE_INFO),
        AsyncStorage.getItem(STORAGE_KEYS.CONNECTED_DEVICES),
        AsyncStorage.getItem(STORAGE_KEYS.APP_MODE),
        AsyncStorage.getItem(STORAGE_KEYS.FRAME_STATE),
        AsyncStorage.getItem(STORAGE_KEYS.CLOUD_ACCOUNTS),
        AsyncStorage.getItem(STORAGE_KEYS.TRUSTED_DEVICES),
        AsyncStorage.getItem(STORAGE_KEYS.BLOCKED_DEVICES),
        AsyncStorage.getItem(STORAGE_KEYS.CONNECTION_HISTORY),
        AsyncStorage.getItem(STORAGE_KEYS.CONNECTION_APPROVAL_SETTINGS),
      ]);

      // Handle legacy settings migration
      let slideshowSettings = DEFAULT_SLIDESHOW_SETTINGS;
      if (slideshowSettingsData) {
        slideshowSettings = { ...DEFAULT_SLIDESHOW_SETTINGS, ...JSON.parse(slideshowSettingsData) };
      } else {
        // Try loading from legacy key
        const legacySettings = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
        if (legacySettings) {
          slideshowSettings = { ...DEFAULT_SLIDESHOW_SETTINGS, ...JSON.parse(legacySettings) };
        }
      }

      // Initialize frame settings with invite code if not present
      let frameSettings = DEFAULT_FRAME_SETTINGS;
      if (frameSettingsData) {
        frameSettings = { ...DEFAULT_FRAME_SETTINGS, ...JSON.parse(frameSettingsData) };
      }
      if (!frameSettings.inviteCode) {
        frameSettings.inviteCode = generateInviteCode();
      }

      // Migrate albums to include new MediaItem fields
      let albums: Album[] = [];
      if (albumsData) {
        const parsed = JSON.parse(albumsData);
        albums = parsed.map((album: Album) => ({
          ...album,
          photos: album.photos.map((photo: any) => ({
            ...photo,
            type: photo.type || 'photo',
            isHidden: photo.isHidden ?? false,
            isFavorite: photo.isFavorite ?? false,
            reactions: photo.reactions ?? [],
          })),
        }));
      }

      set({
        albums,
        slideshowSettings,
        frameSettings,
        gestureSettings: gestureSettingsData
          ? { ...DEFAULT_GESTURE_SETTINGS, ...JSON.parse(gestureSettingsData) }
          : DEFAULT_GESTURE_SETTINGS,
        accessibilitySettings: accessibilitySettingsData
          ? { ...DEFAULT_ACCESSIBILITY_SETTINGS, ...JSON.parse(accessibilitySettingsData) }
          : DEFAULT_ACCESSIBILITY_SETTINGS,
        deviceInfo: deviceData ? JSON.parse(deviceData) : null,
        connectedDevices: devicesData ? JSON.parse(devicesData) : [],
        appMode: modeData ? (JSON.parse(modeData) as AppMode) : 'frame',
        frameState: frameData
          ? { ...JSON.parse(frameData), isSleeping: false, lastInteractionAt: Date.now() }
          : { currentAlbumId: null, isPlaying: false, currentPhotoIndex: 0, isSleeping: false, lastInteractionAt: Date.now() },
        cloudAccounts: cloudData ? JSON.parse(cloudData) : [],
        trustedDevices: trustedDevicesData ? JSON.parse(trustedDevicesData) : [],
        blockedDevices: blockedDevicesData ? JSON.parse(blockedDevicesData) : [],
        connectionHistory: connectionHistoryData ? JSON.parse(connectionHistoryData) : [],
        connectionApprovalSettings: connectionApprovalSettingsData
          ? { ...DEFAULT_CONNECTION_APPROVAL_SETTINGS, ...JSON.parse(connectionApprovalSettingsData) }
          : DEFAULT_CONNECTION_APPROVAL_SETTINGS,
        isInitialized: true,
      });
    } catch (error) {
      console.error('Failed to load from storage:', error);
      set({ isInitialized: true });
    }
  },

  saveToStorage: async () => {
    const state = get();
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.ALBUMS, JSON.stringify(state.albums)),
        AsyncStorage.setItem(STORAGE_KEYS.SLIDESHOW_SETTINGS, JSON.stringify(state.slideshowSettings)),
        AsyncStorage.setItem(STORAGE_KEYS.FRAME_SETTINGS, JSON.stringify(state.frameSettings)),
        AsyncStorage.setItem(STORAGE_KEYS.GESTURE_SETTINGS, JSON.stringify(state.gestureSettings)),
        AsyncStorage.setItem(STORAGE_KEYS.ACCESSIBILITY_SETTINGS, JSON.stringify(state.accessibilitySettings)),
        AsyncStorage.setItem(STORAGE_KEYS.DEVICE_INFO, JSON.stringify(state.deviceInfo)),
        AsyncStorage.setItem(STORAGE_KEYS.CONNECTED_DEVICES, JSON.stringify(state.connectedDevices)),
        AsyncStorage.setItem(STORAGE_KEYS.APP_MODE, JSON.stringify(state.appMode)),
        AsyncStorage.setItem(STORAGE_KEYS.FRAME_STATE, JSON.stringify(state.frameState)),
        AsyncStorage.setItem(STORAGE_KEYS.CLOUD_ACCOUNTS, JSON.stringify(state.cloudAccounts)),
        AsyncStorage.setItem(STORAGE_KEYS.TRUSTED_DEVICES, JSON.stringify(state.trustedDevices)),
        AsyncStorage.setItem(STORAGE_KEYS.BLOCKED_DEVICES, JSON.stringify(state.blockedDevices)),
        AsyncStorage.setItem(STORAGE_KEYS.CONNECTION_HISTORY, JSON.stringify(state.connectionHistory)),
        AsyncStorage.setItem(STORAGE_KEYS.CONNECTION_APPROVAL_SETTINGS, JSON.stringify(state.connectionApprovalSettings)),
      ]);
    } catch (error) {
      console.error('Failed to save to storage:', error);
    }
  },

  setInitialized: (value: boolean) => {
    set({ isInitialized: value });
  },

  // Onboarding
  completeOnboarding: () => {
    set({ hasCompletedOnboarding: true });
    get().saveToStorage();
  },
}));
