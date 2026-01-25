export interface Photo {
  id: string;
  uri: string;
  filename: string;
  width?: number;
  height?: number;
  createdAt: number;
}

export interface Album {
  id: string;
  name: string;
  photos: Photo[];
  coverPhoto?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConnectedDevice {
  id: string;
  name: string;
  type: 'wifi' | 'bluetooth';
  address: string;
  connectedAt: number;
  approved: boolean;
}

export interface PendingConnection {
  id: string;
  deviceName: string;
  deviceId: string;
  type: 'wifi' | 'bluetooth';
  address: string;
  requestedAt: number;
}

export interface SlideshowSettings {
  transitionDuration: number; // milliseconds for transition animation
  displayDuration: number; // milliseconds to show each photo
  transitionType: TransitionType;
  shuffle: boolean;
  loop: boolean;
}

export type TransitionType = 'fade' | 'slide' | 'zoom' | 'none';

export interface DeviceInfo {
  id: string;
  name: string;
  isTV: boolean;
  ipAddress: string | null;
  port: number;
}

export type AppMode = 'frame' | 'controller';

export interface FrameState {
  currentAlbumId: string | null;
  isPlaying: boolean;
  currentPhotoIndex: number;
}

export type RootStackParamList = {
  Main: undefined;
  Slideshow: { albumId: string };
  AlbumDetail: { albumId: string };
  CreateAlbum: undefined;
  EditAlbum: { albumId: string };
  Settings: undefined;
  ConnectionRequests: undefined;
  ConnectToFrame: undefined;
  DeviceSetup: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Albums: undefined;
  Connect: undefined;
  Settings: undefined;
};
