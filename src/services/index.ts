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

// Web Upload Server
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
