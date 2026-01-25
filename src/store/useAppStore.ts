import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import {
  Album,
  Photo,
  ConnectedDevice,
  PendingConnection,
  SlideshowSettings,
  DeviceInfo,
  AppMode,
  FrameState,
} from '../types';
import { DEFAULT_SLIDESHOW_SETTINGS, STORAGE_KEYS } from '../constants';

interface AppState {
  // Albums
  albums: Album[];
  addAlbum: (name: string) => Album;
  updateAlbum: (id: string, updates: Partial<Album>) => void;
  deleteAlbum: (id: string) => void;
  addPhotosToAlbum: (albumId: string, photos: Photo[]) => void;
  removePhotoFromAlbum: (albumId: string, photoId: string) => void;

  // Connections
  connectedDevices: ConnectedDevice[];
  pendingConnections: PendingConnection[];
  addPendingConnection: (connection: Omit<PendingConnection, 'id' | 'requestedAt'>) => void;
  approveConnection: (connectionId: string) => void;
  rejectConnection: (connectionId: string) => void;
  removeConnectedDevice: (deviceId: string) => void;

  // Settings
  slideshowSettings: SlideshowSettings;
  updateSlideshowSettings: (settings: Partial<SlideshowSettings>) => void;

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
  nextPhoto: () => void;
  previousPhoto: () => void;

  // Persistence
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;

  // Initialization
  isInitialized: boolean;
  setInitialized: (value: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  albums: [],
  connectedDevices: [],
  pendingConnections: [],
  slideshowSettings: DEFAULT_SLIDESHOW_SETTINGS,
  deviceInfo: null,
  appMode: 'frame',
  frameState: {
    currentAlbumId: null,
    isPlaying: false,
    currentPhotoIndex: 0,
  },
  isInitialized: false,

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
    set((state) => {
      const newState = { albums: state.albums.filter((album) => album.id !== id) };
      get().saveToStorage();
      return newState;
    });
  },

  addPhotosToAlbum: (albumId: string, photos: Photo[]) => {
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          const existingIds = new Set(album.photos.map((p) => p.id));
          const newPhotos = photos.filter((p) => !existingIds.has(p.id));
          return {
            ...album,
            photos: [...album.photos, ...newPhotos],
            coverPhoto: album.coverPhoto || newPhotos[0]?.uri,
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
    set((state) => {
      const newAlbums = state.albums.map((album) => {
        if (album.id === albumId) {
          const newPhotos = album.photos.filter((p) => p.id !== photoId);
          return {
            ...album,
            photos: newPhotos,
            coverPhoto: album.coverPhoto === photoId ? newPhotos[0]?.uri : album.coverPhoto,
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

  nextPhoto: () => {
    const state = get();
    const album = state.albums.find((a) => a.id === state.frameState.currentAlbumId);
    if (!album) return;

    const nextIndex = (state.frameState.currentPhotoIndex + 1) % album.photos.length;
    set((state) => ({
      frameState: { ...state.frameState, currentPhotoIndex: nextIndex },
    }));
  },

  previousPhoto: () => {
    const state = get();
    const album = state.albums.find((a) => a.id === state.frameState.currentAlbumId);
    if (!album) return;

    const prevIndex =
      state.frameState.currentPhotoIndex === 0
        ? album.photos.length - 1
        : state.frameState.currentPhotoIndex - 1;
    set((state) => ({
      frameState: { ...state.frameState, currentPhotoIndex: prevIndex },
    }));
  },

  // Persistence
  loadFromStorage: async () => {
    try {
      const [albumsData, settingsData, deviceData, devicesData, modeData, frameData] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.ALBUMS),
          AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
          AsyncStorage.getItem(STORAGE_KEYS.DEVICE_INFO),
          AsyncStorage.getItem(STORAGE_KEYS.CONNECTED_DEVICES),
          AsyncStorage.getItem(STORAGE_KEYS.APP_MODE),
          AsyncStorage.getItem(STORAGE_KEYS.FRAME_STATE),
        ]);

      set({
        albums: albumsData ? JSON.parse(albumsData) : [],
        slideshowSettings: settingsData
          ? JSON.parse(settingsData)
          : DEFAULT_SLIDESHOW_SETTINGS,
        deviceInfo: deviceData ? JSON.parse(deviceData) : null,
        connectedDevices: devicesData ? JSON.parse(devicesData) : [],
        appMode: modeData ? (JSON.parse(modeData) as AppMode) : 'frame',
        frameState: frameData
          ? JSON.parse(frameData)
          : { currentAlbumId: null, isPlaying: false, currentPhotoIndex: 0 },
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
        AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.slideshowSettings)),
        AsyncStorage.setItem(
          STORAGE_KEYS.DEVICE_INFO,
          JSON.stringify(state.deviceInfo)
        ),
        AsyncStorage.setItem(
          STORAGE_KEYS.CONNECTED_DEVICES,
          JSON.stringify(state.connectedDevices)
        ),
        AsyncStorage.setItem(STORAGE_KEYS.APP_MODE, JSON.stringify(state.appMode)),
        AsyncStorage.setItem(STORAGE_KEYS.FRAME_STATE, JSON.stringify(state.frameState)),
      ]);
    } catch (error) {
      console.error('Failed to save to storage:', error);
    }
  },

  setInitialized: (value: boolean) => {
    set({ isInitialized: value });
  },
}));
