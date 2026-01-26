import * as FileSystem from 'expo-file-system/legacy';
import { MediaItem, Album } from '../types';
import { deleteMediaFile } from './mediaStorageService';

/**
 * Storage Cleanup Service
 *
 * Automatically manages storage by cleaning up old, unused, or trashed media.
 * Helps keep the app's storage footprint manageable.
 */

export interface CleanupOptions {
  /**
   * Delete trashed items older than X days (default: 30)
   */
  trashRetentionDays?: number;

  /**
   * Delete hidden photos older than X days (0 = never, default: 0)
   */
  hiddenRetentionDays?: number;

  /**
   * Maximum storage in MB (0 = unlimited, default: 0)
   * When exceeded, oldest non-favorited photos are removed
   */
  maxStorageMB?: number;

  /**
   * Compress photos older than X days (0 = never, default: 0)
   * Not implemented yet - placeholder for future feature
   */
  compressAfterDays?: number;

  /**
   * Delete photos without albums (orphaned) older than X days
   */
  orphanRetentionDays?: number;
}

export interface CleanupResult {
  deletedCount: number;
  freedSpaceMB: number;
  errors: string[];
}

const DEFAULT_OPTIONS: CleanupOptions = {
  trashRetentionDays: 30,
  hiddenRetentionDays: 0,
  maxStorageMB: 0,
  compressAfterDays: 0,
  orphanRetentionDays: 7,
};

/**
 * Run automatic cleanup based on options
 */
export async function runAutoCleanup(
  albums: Album[],
  options: Partial<CleanupOptions> = {}
): Promise<CleanupResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const result: CleanupResult = {
    deletedCount: 0,
    freedSpaceMB: 0,
    errors: [],
  };

  try {
    // 1. Clean up old trashed items
    if (opts.trashRetentionDays && opts.trashRetentionDays > 0) {
      const trashedResult = await cleanupTrashedItems(albums, opts.trashRetentionDays);
      result.deletedCount += trashedResult.deletedCount;
      result.freedSpaceMB += trashedResult.freedSpaceMB;
      result.errors.push(...trashedResult.errors);
    }

    // 2. Clean up old hidden photos (if enabled)
    if (opts.hiddenRetentionDays && opts.hiddenRetentionDays > 0) {
      const hiddenResult = await cleanupHiddenPhotos(albums, opts.hiddenRetentionDays);
      result.deletedCount += hiddenResult.deletedCount;
      result.freedSpaceMB += hiddenResult.freedSpaceMB;
      result.errors.push(...hiddenResult.errors);
    }

    // 3. Check storage limit and remove oldest if needed
    if (opts.maxStorageMB && opts.maxStorageMB > 0) {
      const storageResult = await enforceStorageLimit(albums, opts.maxStorageMB);
      result.deletedCount += storageResult.deletedCount;
      result.freedSpaceMB += storageResult.freedSpaceMB;
      result.errors.push(...storageResult.errors);
    }

    // 4. Clean up orphaned media (no album)
    if (opts.orphanRetentionDays && opts.orphanRetentionDays > 0) {
      // This would require tracking orphaned files separately
      // Placeholder for future implementation
    }
  } catch (error) {
    result.errors.push(`Cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return result;
}

/**
 * Clean up trashed items older than retention period
 */
async function cleanupTrashedItems(albums: Album[], retentionDays: number): Promise<CleanupResult> {
  const result: CleanupResult = { deletedCount: 0, freedSpaceMB: 0, errors: [] };
  const cutoffDate = Date.now() - retentionDays * 24 * 60 * 60 * 1000;

  const trashedAlbums = albums.filter(
    (album) => album.isTrashed && album.trashedAt && album.trashedAt < cutoffDate
  );

  for (const album of trashedAlbums) {
    for (const photo of album.photos) {
      try {
        const fileInfo = await FileSystem.getInfoAsync(photo.uri);
        if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
          result.freedSpaceMB += fileInfo.size / (1024 * 1024);
        }

        await deleteMediaFile(photo.uri);
        if (photo.thumbnailUri) {
          await deleteMediaFile(photo.thumbnailUri);
        }

        result.deletedCount++;
      } catch (error) {
        result.errors.push(`Failed to delete ${photo.filename}: ${error}`);
      }
    }
  }

  return result;
}

/**
 * Clean up hidden photos older than retention period
 */
async function cleanupHiddenPhotos(albums: Album[], retentionDays: number): Promise<CleanupResult> {
  const result: CleanupResult = { deletedCount: 0, freedSpaceMB: 0, errors: [] };
  const cutoffDate = Date.now() - retentionDays * 24 * 60 * 60 * 1000;

  for (const album of albums) {
    if (album.isTrashed) continue;

    const oldHiddenPhotos = album.photos.filter(
      (photo) => photo.isHidden && photo.createdAt < cutoffDate
    );

    for (const photo of oldHiddenPhotos) {
      try {
        const fileInfo = await FileSystem.getInfoAsync(photo.uri);
        if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
          result.freedSpaceMB += fileInfo.size / (1024 * 1024);
        }

        await deleteMediaFile(photo.uri);
        if (photo.thumbnailUri) {
          await deleteMediaFile(photo.thumbnailUri);
        }

        result.deletedCount++;
      } catch (error) {
        result.errors.push(`Failed to delete hidden photo ${photo.filename}: ${error}`);
      }
    }
  }

  return result;
}

/**
 * Enforce storage limit by removing oldest non-favorited photos
 */
async function enforceStorageLimit(albums: Album[], maxStorageMB: number): Promise<CleanupResult> {
  const result: CleanupResult = { deletedCount: 0, freedSpaceMB: 0, errors: [] };

  try {
    // Calculate current storage usage
    let currentStorageMB = 0;
    const allPhotos: Array<{ photo: MediaItem; album: Album }> = [];

    for (const album of albums) {
      if (album.isTrashed) continue;

      for (const photo of album.photos) {
        if (photo.isHidden) continue;

        try {
          const fileInfo = await FileSystem.getInfoAsync(photo.uri);
          if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
            const sizeMB = fileInfo.size / (1024 * 1024);
            currentStorageMB += sizeMB;
            allPhotos.push({ photo, album });
          }
        } catch (error) {
          result.errors.push(`Failed to get file info for ${photo.filename}`);
        }
      }
    }

    // If under limit, no action needed
    if (currentStorageMB <= maxStorageMB) {
      return result;
    }

    // Sort by: favorites last, then by creation date (oldest first)
    allPhotos.sort((a, b) => {
      if (a.photo.isFavorite && !b.photo.isFavorite) return 1;
      if (!a.photo.isFavorite && b.photo.isFavorite) return -1;
      return a.photo.createdAt - b.photo.createdAt;
    });

    // Delete oldest non-favorited photos until under limit
    const targetDeleteMB = currentStorageMB - maxStorageMB;
    let deletedMB = 0;

    for (const { photo } of allPhotos) {
      if (deletedMB >= targetDeleteMB) break;
      if (photo.isFavorite) continue; // Never delete favorites

      try {
        const fileInfo = await FileSystem.getInfoAsync(photo.uri);
        if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
          const sizeMB = fileInfo.size / (1024 * 1024);
          deletedMB += sizeMB;
          result.freedSpaceMB += sizeMB;
        }

        await deleteMediaFile(photo.uri);
        if (photo.thumbnailUri) {
          await deleteMediaFile(photo.thumbnailUri);
        }

        result.deletedCount++;
      } catch (error) {
        result.errors.push(`Failed to delete ${photo.filename}: ${error}`);
      }
    }
  } catch (error) {
    result.errors.push(`Storage enforcement failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return result;
}

/**
 * Get cleanup recommendations based on current storage state
 */
export async function getCleanupRecommendations(
  albums: Album[],
  currentStorageMB: number
): Promise<{
  trashedItems: number;
  oldHiddenPhotos: number;
  potentialSavingsMB: number;
  recommendations: string[];
}> {
  const recommendations: string[] = [];
  let trashedItems = 0;
  let oldHiddenPhotos = 0;
  let potentialSavingsMB = 0;

  const now = Date.now();
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  const ninetyDaysAgo = now - 90 * 24 * 60 * 60 * 1000;

  // Check trashed items
  for (const album of albums) {
    if (album.isTrashed && album.trashedAt && album.trashedAt < thirtyDaysAgo) {
      trashedItems += album.photos.length;

      for (const photo of album.photos) {
        try {
          const fileInfo = await FileSystem.getInfoAsync(photo.uri);
          if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
            potentialSavingsMB += fileInfo.size / (1024 * 1024);
          }
        } catch {}
      }
    }
  }

  if (trashedItems > 0) {
    recommendations.push(
      `Empty trash to recover ${potentialSavingsMB.toFixed(1)} MB (${trashedItems} items)`
    );
  }

  // Check old hidden photos
  for (const album of albums) {
    if (album.isTrashed) continue;

    const oldHidden = album.photos.filter(
      (p) => p.isHidden && p.createdAt < ninetyDaysAgo
    );

    oldHiddenPhotos += oldHidden.length;
  }

  if (oldHiddenPhotos > 0) {
    recommendations.push(
      `Review ${oldHiddenPhotos} hidden photos older than 90 days`
    );
  }

  // Check storage usage
  if (currentStorageMB > 500) {
    recommendations.push(
      `Consider enabling automatic cleanup to manage ${currentStorageMB.toFixed(0)} MB of storage`
    );
  }

  return {
    trashedItems,
    oldHiddenPhotos,
    potentialSavingsMB,
    recommendations,
  };
}

/**
 * Dry run - show what would be deleted without actually deleting
 */
export async function previewCleanup(
  albums: Album[],
  options: Partial<CleanupOptions> = {}
): Promise<{
  itemsToDelete: number;
  spaceToBeFree: number;
  breakdown: {
    trashedItems: number;
    hiddenPhotos: number;
    oldestPhotos: number;
  };
}> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let itemsToDelete = 0;
  let spaceToBeFree = 0;
  const breakdown = {
    trashedItems: 0,
    hiddenPhotos: 0,
    oldestPhotos: 0,
  };

  // Count trashed items
  if (opts.trashRetentionDays && opts.trashRetentionDays > 0) {
    const cutoffDate = Date.now() - opts.trashRetentionDays * 24 * 60 * 60 * 1000;
    const trashedAlbums = albums.filter(
      (a) => a.isTrashed && a.trashedAt && a.trashedAt < cutoffDate
    );

    for (const album of trashedAlbums) {
      breakdown.trashedItems += album.photos.length;
      itemsToDelete += album.photos.length;

      for (const photo of album.photos) {
        try {
          const fileInfo = await FileSystem.getInfoAsync(photo.uri);
          if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
            spaceToBeFree += fileInfo.size / (1024 * 1024);
          }
        } catch {}
      }
    }
  }

  // Count hidden photos
  if (opts.hiddenRetentionDays && opts.hiddenRetentionDays > 0) {
    const cutoffDate = Date.now() - opts.hiddenRetentionDays * 24 * 60 * 60 * 1000;

    for (const album of albums) {
      if (album.isTrashed) continue;

      const oldHidden = album.photos.filter(
        (p) => p.isHidden && p.createdAt < cutoffDate
      );

      breakdown.hiddenPhotos += oldHidden.length;
      itemsToDelete += oldHidden.length;

      for (const photo of oldHidden) {
        try {
          const fileInfo = await FileSystem.getInfoAsync(photo.uri);
          if (fileInfo.exists && 'size' in fileInfo && fileInfo.size) {
            spaceToBeFree += fileInfo.size / (1024 * 1024);
          }
        } catch {}
      }
    }
  }

  return {
    itemsToDelete,
    spaceToBeFree,
    breakdown,
  };
}
