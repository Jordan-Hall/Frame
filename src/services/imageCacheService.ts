import { Image, Platform } from 'react-native';
import { File, Directory, Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

// Cache directories
const CACHE_DIR_NAME = 'images';
const THUMBNAIL_CACHE_DIR_NAME = 'thumbnails';
let cacheDir: Directory | null = null;
let thumbnailCacheDir: Directory | null = null;
let cacheDirPath: string | null = null;
let thumbnailCacheDirPath: string | null = null;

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

function canUseDiskCache(): boolean {
  return Platform.OS !== 'web' && !!Paths?.cache?.uri;
}

async function ensureCacheDirs(): Promise<boolean> {
  if (!canUseDiskCache()) {
    return false;
  }

  if (!cacheDir || !thumbnailCacheDir || !cacheDirPath || !thumbnailCacheDirPath) {
    cacheDir = new Directory(Paths.cache, CACHE_DIR_NAME);
    thumbnailCacheDir = new Directory(Paths.cache, THUMBNAIL_CACHE_DIR_NAME);
    cacheDirPath = `${Paths.cache.uri}/${CACHE_DIR_NAME}/`;
    thumbnailCacheDirPath = `${Paths.cache.uri}/${THUMBNAIL_CACHE_DIR_NAME}/`;
  }

  if (!cacheDir.exists) {
    await cacheDir.create();
  }
  if (!thumbnailCacheDir.exists) {
    await thumbnailCacheDir.create();
  }

  return true;
}

/**
 * Initialize image cache directories
 */
export async function initializeImageCache() {
  try {
    const diskCacheReady = await ensureCacheDirs();
    if (!diskCacheReady) {
      return;
    }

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
  const diskCacheReady = await ensureCacheDirs();
  if (!diskCacheReady || !cacheDir || !cacheDirPath) {
    cacheStats.misses++;
    memoryCache.set(uri, uri);
    return uri;
  }

  const cachedFile = new File(cacheDir, cacheKey);
  const cachedPath = `${cacheDirPath}${cacheKey}`;

  try {
    // Check if file exists in disk cache
    if (cachedFile.exists) {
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
  const diskCacheReady = await ensureCacheDirs();
  if (!diskCacheReady || !thumbnailCacheDir || !thumbnailCacheDirPath) {
    cacheStats.misses++;
    thumbnailMemoryCache.set(uri, uri);
    return uri;
  }

  const cachedFile = new File(thumbnailCacheDir, cacheKey);
  const cachedPath = `${thumbnailCacheDirPath}${cacheKey}`;

  try {
    // Check if thumbnail exists in disk cache
    if (cachedFile.exists) {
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

    const diskCacheReady = await ensureCacheDirs();
    if (diskCacheReady && cacheDir && thumbnailCacheDir) {
      // Clear disk caches
      if (cacheDir.exists) {
        await cacheDir.delete();
      }
      if (thumbnailCacheDir.exists) {
        await thumbnailCacheDir.delete();
      }

      // Recreate directories
      await cacheDir.create();
      await thumbnailCacheDir.create();
    }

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
    const diskCacheReady = await ensureCacheDirs();
    if (!diskCacheReady || !cacheDir || !thumbnailCacheDir) {
      return cacheStats;
    }

    // Calculate actual cache size
    let totalSize = 0;
    let itemCount = 0;
    let thumbnailCount = 0;

    // Get cache directory files
    if (cacheDir.exists) {
      const cacheContents = await cacheDir.list();
      for (const item of cacheContents) {
        if (item instanceof File && item.size) {
          totalSize += item.size;
          itemCount++;
        }
      }
    }

    // Get thumbnail directory files
    if (thumbnailCacheDir.exists) {
      const thumbContents = await thumbnailCacheDir.list();
      for (const item of thumbContents) {
        if (item instanceof File && item.size) {
          totalSize += item.size;
          thumbnailCount++;
        }
      }
    }

    cacheStats.totalSize = totalSize;
    cacheStats.itemCount = itemCount;
    cacheStats.thumbnailCount = thumbnailCount;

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
    const diskCacheReady = await ensureCacheDirs();
    if (!diskCacheReady || !cacheDir || !thumbnailCacheDir) {
      return;
    }

    const now = Date.now();
    const maxAge = MAX_CACHE_AGE_DAYS * 24 * 60 * 60 * 1000;

    // Clean main cache
    if (cacheDir.exists) {
      const cacheContents = await cacheDir.list();
      for (const item of cacheContents) {
        if (item instanceof File && item.md5Hash) {
          // Note: The new API doesn't provide modificationTime directly
          // We use the legacy API for time-based cleanup
          const fileInfo = await FileSystem.getInfoAsync(item.uri);
          if (fileInfo.exists && fileInfo.modificationTime) {
            const fileAge = now - fileInfo.modificationTime * 1000;
            if (fileAge > maxAge) {
              await item.delete();
            }
          }
        }
      }
    }

    // Clean thumbnail cache
    if (thumbnailCacheDir.exists) {
      const thumbContents = await thumbnailCacheDir.list();
      for (const item of thumbContents) {
        if (item instanceof File) {
          const fileInfo = await FileSystem.getInfoAsync(item.uri);
          if (fileInfo.exists && fileInfo.modificationTime) {
            const fileAge = now - fileInfo.modificationTime * 1000;
            if (fileAge > maxAge) {
              await item.delete();
            }
          }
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
    const files: Array<{ file: File; modificationTime: number; size: number }> = [];

    const diskCacheReady = await ensureCacheDirs();
    if (!diskCacheReady || !cacheDir || !thumbnailCacheDir) {
      return;
    }

    // Collect all files with metadata
    if (cacheDir.exists) {
      const cacheContents = await cacheDir.list();
      for (const item of cacheContents) {
        if (item instanceof File) {
          const fileInfo = await FileSystem.getInfoAsync(item.uri);
          if (fileInfo.exists && 'size' in fileInfo && fileInfo.modificationTime) {
            files.push({
              file: item,
              modificationTime: fileInfo.modificationTime,
              size: fileInfo.size,
            });
          }
        }
      }
    }

    if (thumbnailCacheDir.exists) {
      const thumbContents = await thumbnailCacheDir.list();
      for (const item of thumbContents) {
        if (item instanceof File) {
          const fileInfo = await FileSystem.getInfoAsync(item.uri);
          if (fileInfo.exists && 'size' in fileInfo && fileInfo.modificationTime) {
            files.push({
              file: item,
              modificationTime: fileInfo.modificationTime,
              size: fileInfo.size,
            });
          }
        }
      }
    }

    // Sort by modification time (oldest first)
    files.sort((a, b) => a.modificationTime - b.modificationTime);

    // Delete oldest files until we reach target size
    let currentSize = files.reduce((sum, f) => sum + f.size, 0);

    for (const fileData of files) {
      if (currentSize <= targetSize) break;

      await fileData.file.delete();
      currentSize -= fileData.size;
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
