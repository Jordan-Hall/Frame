import { Image } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

// Cache directories
const CACHE_DIR = `${FileSystem.cacheDirectory}images/`;
const THUMBNAIL_CACHE_DIR = `${FileSystem.cacheDirectory}thumbnails/`;

// Cache settings
const MAX_CACHE_SIZE_MB = 100;
const MAX_CACHE_AGE_DAYS = 7;
const THUMBNAIL_SIZE = { width: 200, height: 200 };

// In-memory cache for faster access
const memoryCache = new Map<string, string>();
const thumbnailMemoryCache = new Map<string, string>();

// Cache statistics
interface CacheStats {
  totalSize: number;
  itemCount: number;
  thumbnailCount: number;
  memoryHits: number;
  diskHits: number;
  misses: number;
}

let cacheStats: CacheStats = {
  totalSize: 0,
  itemCount: 0,
  thumbnailCount: 0,
  memoryHits: 0,
  diskHits: 0,
  misses: 0,
};

/**
 * Initialize image cache directories
 */
export async function initializeImageCache() {
  try {
    // Create cache directories
    await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
    await FileSystem.makeDirectoryAsync(THUMBNAIL_CACHE_DIR, { intermediates: true });

    // Clean up old cache on init
    await cleanupOldCache();
  } catch (error) {
    console.error('Failed to initialize image cache:', error);
  }
}

/**
 * Get cached image URI or download and cache it
 */
export async function getCachedImage(uri: string): Promise<string> {
  // Check memory cache first
  if (memoryCache.has(uri)) {
    cacheStats.memoryHits++;
    return memoryCache.get(uri)!;
  }

  // Generate cache key
  const cacheKey = generateCacheKey(uri);
  const cachedPath = `${CACHE_DIR}${cacheKey}`;

  try {
    // Check if file exists in disk cache
    const fileInfo = await FileSystem.getInfoAsync(cachedPath);

    if (fileInfo.exists) {
      // Update memory cache
      memoryCache.set(uri, cachedPath);
      cacheStats.diskHits++;
      return cachedPath;
    }

    // File not in cache, download it
    cacheStats.misses++;
    const downloadedPath = await downloadAndCache(uri, cachedPath);
    memoryCache.set(uri, downloadedPath);
    return downloadedPath;
  } catch (error) {
    console.error('Failed to get cached image:', error);
    // Return original URI as fallback
    return uri;
  }
}

/**
 * Get cached thumbnail or generate it
 */
export async function getCachedThumbnail(uri: string): Promise<string> {
  // Check memory cache first
  if (thumbnailMemoryCache.has(uri)) {
    cacheStats.memoryHits++;
    return thumbnailMemoryCache.get(uri)!;
  }

  // Generate cache key
  const cacheKey = generateCacheKey(uri) + '_thumb';
  const cachedPath = `${THUMBNAIL_CACHE_DIR}${cacheKey}`;

  try {
    // Check if thumbnail exists in disk cache
    const fileInfo = await FileSystem.getInfoAsync(cachedPath);

    if (fileInfo.exists) {
      // Update memory cache
      thumbnailMemoryCache.set(uri, cachedPath);
      cacheStats.diskHits++;
      return cachedPath;
    }

    // Thumbnail not in cache, generate it
    cacheStats.misses++;
    const thumbnailPath = await generateThumbnail(uri, cachedPath);
    thumbnailMemoryCache.set(uri, thumbnailPath);
    return thumbnailPath;
  } catch (error) {
    console.error('Failed to get cached thumbnail:', error);
    // Return original URI as fallback
    return uri;
  }
}

/**
 * Preload images into cache
 */
export async function preloadImages(uris: string[]): Promise<void> {
  try {
    await Promise.all(
      uris.map((uri) => Image.prefetch(uri).catch((err) => console.debug('Prefetch failed:', err)))
    );
  } catch (error) {
    console.error('Failed to preload images:', error);
  }
}

/**
 * Preload thumbnails for a list of images
 */
export async function preloadThumbnails(uris: string[]): Promise<void> {
  try {
    await Promise.all(
      uris.slice(0, 10).map((uri) => getCachedThumbnail(uri).catch((err) => console.debug('Thumbnail preload failed:', err)))
    );
  } catch (error) {
    console.error('Failed to preload thumbnails:', error);
  }
}

/**
 * Clear all image caches
 */
export async function clearImageCache(): Promise<void> {
  try {
    // Clear memory caches
    memoryCache.clear();
    thumbnailMemoryCache.clear();

    // Clear disk caches
    await FileSystem.deleteAsync(CACHE_DIR, { idempotent: true });
    await FileSystem.deleteAsync(THUMBNAIL_CACHE_DIR, { idempotent: true });

    // Recreate directories
    await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
    await FileSystem.makeDirectoryAsync(THUMBNAIL_CACHE_DIR, { intermediates: true });

    // Reset stats
    cacheStats = {
      totalSize: 0,
      itemCount: 0,
      thumbnailCount: 0,
      memoryHits: 0,
      diskHits: 0,
      misses: 0,
    };
  } catch (error) {
    console.error('Failed to clear image cache:', error);
  }
}

/**
 * Get cache statistics
 */
export async function getCacheStats(): Promise<CacheStats> {
  try {
    // Calculate actual cache size
    const cacheFiles = await FileSystem.readDirectoryAsync(CACHE_DIR);
    const thumbnailFiles = await FileSystem.readDirectoryAsync(THUMBNAIL_CACHE_DIR);

    let totalSize = 0;

    for (const file of [...cacheFiles, ...thumbnailFiles]) {
      const filePath = cacheFiles.includes(file) ? `${CACHE_DIR}${file}` : `${THUMBNAIL_CACHE_DIR}${file}`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      if (fileInfo.exists && 'size' in fileInfo) {
        totalSize += fileInfo.size;
      }
    }

    cacheStats.totalSize = totalSize;
    cacheStats.itemCount = cacheFiles.length;
    cacheStats.thumbnailCount = thumbnailFiles.length;

    return cacheStats;
  } catch (error) {
    console.error('Failed to get cache stats:', error);
    return cacheStats;
  }
}

/**
 * Clean up old cache files
 */
async function cleanupOldCache(): Promise<void> {
  try {
    const now = Date.now();
    const maxAge = MAX_CACHE_AGE_DAYS * 24 * 60 * 60 * 1000;

    // Clean main cache
    const cacheFiles = await FileSystem.readDirectoryAsync(CACHE_DIR);
    for (const file of cacheFiles) {
      const filePath = `${CACHE_DIR}${file}`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);

      if (fileInfo.exists && fileInfo.modificationTime) {
        const fileAge = now - fileInfo.modificationTime * 1000;
        if (fileAge > maxAge) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
        }
      }
    }

    // Clean thumbnail cache
    const thumbnailFiles = await FileSystem.readDirectoryAsync(THUMBNAIL_CACHE_DIR);
    for (const file of thumbnailFiles) {
      const filePath = `${THUMBNAIL_CACHE_DIR}${file}`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);

      if (fileInfo.exists && fileInfo.modificationTime) {
        const fileAge = now - fileInfo.modificationTime * 1000;
        if (fileAge > maxAge) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
        }
      }
    }

    // Check total cache size and remove oldest files if needed
    const stats = await getCacheStats();
    if (stats.totalSize > MAX_CACHE_SIZE_MB * 1024 * 1024) {
      await trimCacheToSize(MAX_CACHE_SIZE_MB * 1024 * 1024 * 0.8); // Trim to 80% of max
    }
  } catch (error) {
    console.error('Failed to cleanup old cache:', error);
  }
}

/**
 * Trim cache to specified size by removing oldest files
 */
async function trimCacheToSize(targetSize: number): Promise<void> {
  try {
    const files: Array<{ path: string; modificationTime: number; size: number }> = [];

    // Collect all files with metadata
    const cacheFiles = await FileSystem.readDirectoryAsync(CACHE_DIR);
    for (const file of cacheFiles) {
      const filePath = `${CACHE_DIR}${file}`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);

      if (fileInfo.exists && 'size' in fileInfo && fileInfo.modificationTime) {
        files.push({
          path: filePath,
          modificationTime: fileInfo.modificationTime,
          size: fileInfo.size,
        });
      }
    }

    const thumbnailFiles = await FileSystem.readDirectoryAsync(THUMBNAIL_CACHE_DIR);
    for (const file of thumbnailFiles) {
      const filePath = `${THUMBNAIL_CACHE_DIR}${file}`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);

      if (fileInfo.exists && 'size' in fileInfo && fileInfo.modificationTime) {
        files.push({
          path: filePath,
          modificationTime: fileInfo.modificationTime,
          size: fileInfo.size,
        });
      }
    }

    // Sort by modification time (oldest first)
    files.sort((a, b) => a.modificationTime - b.modificationTime);

    // Delete oldest files until we reach target size
    let currentSize = files.reduce((sum, f) => sum + f.size, 0);

    for (const file of files) {
      if (currentSize <= targetSize) break;

      await FileSystem.deleteAsync(file.path, { idempotent: true });
      currentSize -= file.size;
    }
  } catch (error) {
    console.error('Failed to trim cache:', error);
  }
}

/**
 * Download and cache an image
 */
async function downloadAndCache(uri: string, cachedPath: string): Promise<string> {
  try {
    // If it's already a local file, just return it
    if (uri.startsWith('file://')) {
      return uri;
    }

    // If it's a remote URL, download it
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      const downloadResult = await FileSystem.downloadAsync(uri, cachedPath);
      return downloadResult.uri;
    }

    // Otherwise, copy to cache
    await FileSystem.copyAsync({ from: uri, to: cachedPath });
    return cachedPath;
  } catch (error) {
    console.error('Failed to download and cache image:', error);
    return uri;
  }
}

/**
 * Generate a thumbnail for an image
 */
async function generateThumbnail(uri: string, cachedPath: string): Promise<string> {
  try {
    const manipulatedImage = await manipulateAsync(
      uri,
      [{ resize: THUMBNAIL_SIZE }],
      { compress: 0.7, format: SaveFormat.JPEG }
    );

    // Move to cache location
    await FileSystem.moveAsync({
      from: manipulatedImage.uri,
      to: cachedPath,
    });

    return cachedPath;
  } catch (error) {
    console.error('Failed to generate thumbnail:', error);
    return uri;
  }
}

/**
 * Generate a cache key from URI
 */
function generateCacheKey(uri: string): string {
  // Simple hash function for cache keys
  let hash = 0;
  for (let i = 0; i < uri.length; i++) {
    const char = uri.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  // Use absolute value and convert to base36
  return Math.abs(hash).toString(36) + '.jpg';
}
