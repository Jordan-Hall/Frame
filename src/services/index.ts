export {
  connectionManager,
  generateConnectionUrl,
  generateQRData,
  parseQRData,
  type ConnectionMessage,
  type PhotoUploadMessage,
  type ConnectionResponse,
} from './connectionService';

export {
  chromecastService,
  buildPhotoMediaInfo,
  isChromecastSupported,
  type CastDevice,
  type CastStateInfo,
} from './chromecastService';

export { weatherService } from './weatherService';

// Media Storage
export {
  initializeMediaStorage,
  copyMediaToStorage,
  copyThumbnailToStorage,
  deleteMediaFile,
  deleteMedia,
  getStorageUsed,
  clearAllMedia,
  isPermanentUri,
} from './mediaStorageService';

// Privacy & Security Services
export {
  generateSalt,
  generateIV,
  deriveKey,
  generateEncryptionKey,
  generateDeviceId,
  generateSecureInviteCode,
  generatePairingKey,
  hashData,
  verifyPassword,
  encryptBackupData,
  decryptBackupData,
} from './cryptoService';

export {
  isSecureStorageAvailable,
  getOrCreateDeviceId,
  getOrCreateEncryptionKey,
  getOrCreateInviteCode,
  regenerateInviteCode,
  storePairingKey,
  getPairingKeys,
  getPairingKey,
  deletePairingKey,
  setAppLockPin,
  verifyAppLockPin,
  isAppLockEnabled,
  setAppLockEnabled,
  isBiometricEnabled,
  setBiometricEnabled,
  getOrCreatePrivateAlbumKey,
  clearAllSecureData,
} from './secureStorageService';

export {
  createBackup,
  restoreBackup,
  listBackups,
  deleteBackup,
  exportBackup,
  importBackup,
} from './backupService';

export {
  checkAuthenticationCapabilities,
  getBiometricTypeName,
  authenticateWithBiometrics,
  authenticateWithPin,
  getAuthStatus,
  setupAppLock,
  toggleBiometric,
  disableAppLock,
  authenticate,
  type AuthStatus,
} from './authService';

export {
  analyzePhotoMetadata,
  createPrivacySafeCopy,
  secureDelete,
  secureBatchDelete,
  clearAllAppData,
  getStorageUsage,
  formatBytes,
  type PhotoMetadata,
  type PrivacyOptions,
} from './privacyService';

// P2P Connectivity
export {
  initializeP2PService,
  generateConnectionQRData,
  parseConnectionQRData,
  encryptForPeer,
  decryptFromPeer,
  createPhotoTransferPayload,
  receivePhotoTransfer,
  registerPeer,
  removePeer,
  getConnectedPeers,
  getPeer,
  updatePeerLastSeen,
  isPeerOnline,
  createConnectionRequest,
  parseConnectionRequest,
  createConnectionAcceptance,
  cleanupP2PService,
  type PeerDevice,
  type P2PConnectionInfo,
  type EncryptedPayload,
} from './p2pService';

// Web Upload Server (100% local, no cloud)
export {
  startWebServer,
  stopWebServer,
  isServerRunning,
  getServerUrl,
  generateWebUploadQR,
} from './webServerService';

// Live Messages
export {
  sendLiveMessage,
  subscribeToMessages,
  isSpeechAvailable,
  stopSpeaking,
  getActiveMessages,
  clearAllMessages,
  generateMessageQRData,
  parseMessageQRData,
  generateMessageWebInterface,
  initializeLiveMessaging,
  stopLiveMessaging,
  isLiveMessagingActive,
  getLiveMessagingUrl,
} from './liveMessageService';

// Deep Linking
export {
  parseDeepLink,
  createDeepLink,
  createUniversalLink,
  openDeepLink,
  getInitialDeepLink,
  type DeepLinkAction,
} from './deepLinkService';

// Haptic Feedback
export {
  initializeHaptics,
  setHapticsEnabled,
  areHapticsEnabled,
  triggerLight,
  triggerMedium,
  triggerHeavy,
  triggerSuccess,
  triggerWarning,
  triggerError,
  triggerSelection,
  trigger,
  HapticPatterns,
  HapticFeedbackType,
} from './hapticsService';

// Storage Cleanup
export {
  runAutoCleanup,
  getCleanupRecommendations,
  previewCleanup,
  type CleanupOptions,
  type CleanupResult,
} from './storageCleanupService';

// Sound Effects
export {
  initializeSoundEffects,
  setSoundEffectsEnabled,
  areSoundEffectsEnabled,
  setVolume,
  getVolume,
  playSoundEffect,
  preloadSoundEffects,
  unloadSoundEffects,
  SoundPatterns,
  SoundEffect,
} from './soundEffectsService';

// Image Cache
export {
  initializeImageCache,
  getCachedImage,
  getCachedThumbnail,
  preloadImages,
  preloadThumbnails,
  clearImageCache,
  getCacheStats,
} from './imageCacheService';

// External Storage
export {
  isExternalStorageAvailable,
  getStorageLocations,
  getCurrentStorageLocation,
  setStorageLocation,
  getAvailableSpace,
  moveToExternalStorage,
  requestExternalStoragePermissions,
  getStorageUsageStats,
  hasEnoughSpace,
  formatStorageSize,
  migrateToExternalStorage,
  initializeExternalStorage,
} from './externalStorageService';

// Invite Code Service
export {
  loadDiscoveredFrames,
  registerDiscoveredFrame,
  updateFrameLastSeen,
  removeDiscoveredFrame,
  getFrameByInviteCode,
  isValidInviteCodeFormat,
  validateInviteCode,
  registerSelfAsFrame,
  getAllDiscoveredFrames,
  clearDiscoveredFrames,
  broadcastFramePresence,
  type RegisteredFrame,
} from './inviteCodeService';

// Local P2P Server (100% local, no cloud)
export {
  startLocalServer,
  stopLocalServer,
  isLocalServerRunning,
  getLocalServerUrl,
  broadcastMessage,
  getConnectedClients,
  generateServerQRData,
  type ServerConfig,
  type ReceivedPhoto,
  type LiveMessage as P2PMessage,
  type ConnectionRequest as P2PConnectionRequest,
} from './localP2PServer';

// Bluetooth (local-only)
export {
  isBluetoothSupported,
  requestBluetoothPermissions,
  startBluetoothScan,
  connectToBluetoothDevice,
  disconnectBluetoothDevice,
  sendBluetoothMessage,
  sendBluetoothPhoto,
  type BluetoothDeviceInfo,
} from './bluetoothService';

// P2P Network (cross-network, uses peer IDs - for future libp2p integration)
// Temporarily stubbed
export const initializePeerIdentity = async () => null;
export const getPeerIdentity = () => null;
export const generateConnectionString = () => null;
export const parseConnectionString = () => null;
export const startP2PNetwork = async () => false;
export const stopP2PNetwork = async () => {};
export const isP2PNetworkRunning = () => false;
export const connectToPeer = async () => false;
export const approveP2PConnection = async () => false;
export const rejectP2PConnection = async () => false;
export const disconnectFromPeer = async () => false;
export const sendP2PMessage = async () => false;
export const sendP2PPhoto = async () => false;
export const getKnownPeers = () => [];
export const getP2PConnectedPeers = () => [];
export const registerP2PPeer = async () => {};
export const removeP2PPeer = async () => {};
export const generateInviteCode = () => 'XXXX-XXXX';
export const validateInviteCodeFormat = () => false;
export const formatInviteCode = (code: string) => code;

// Types for compatibility
export interface PeerIdentity { id: string; displayName: string; }
export interface KnownPeer { peerId: string; displayName: string; }
export interface PeerMessage { type: string; peerId: string; }
export interface P2PConfig { displayName: string; }
export interface PhotoPayload { id: string; }
export interface ConnectionRequestPayload { peerId: string; }
