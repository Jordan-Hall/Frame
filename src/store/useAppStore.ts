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
} from '../types';
import {
  DEFAULT_SLIDESHOW_SETTINGS,
  DEFAULT_FRAME_SETTINGS,
  DEFAULT_GESTURE_SETTINGS,
  DEFAULT_ACCESSIBILITY_SETTINGS,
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
  addPendingConnection: (connection: Omit<PendingConnection, 'id' | 'requestedAt'>) => void;
  approveConnection: (connectionId: string) => void;
  rejectConnection: (connectionId: string) => void;
  removeConnectedDevice: (deviceId: string) => void;
  updateDeviceActivity: (deviceId: string) => void;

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
    const newConnection: PendingConnection = {
      ...connection,
      id: uuidv4(),
      requestedAt: Date.now(),
    };
    set((state) => ({
      pendingConnections: [...state.pendingConnections, newConnection],
    }));
  },

  approveConnection: (connectionId: string) => {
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

      const newState = {
        connectedDevices: [...state.connectedDevices, newDevice],
        pendingConnections: state.pendingConnections.filter((c) => c.id !== connectionId),
      };
      get().saveToStorage();
      return newState;
    });
  },

  rejectConnection: (connectionId: string) => {
    set((state) => ({
      pendingConnections: state.pendingConnections.filter((c) => c.id !== connectionId),
    }));
  },

  removeConnectedDevice: (deviceId: string) => {
    set((state) => {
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
