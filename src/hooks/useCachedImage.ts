import { useState, useEffect } from 'react';
import { getCachedImage, getCachedThumbnail } from '../services/imageCacheService';

/**
 * Hook to load and cache an image with lazy loading support
 *
 * @param uri - Image URI to load
 * @param thumbnail - Whether to load as thumbnail (lower resolution)
 * @param enabled - Whether to load the image (for lazy loading)
 * @returns Object with cachedUri, isLoading, and error state
 */
export function useCachedImage(
  uri: string | undefined,
  thumbnail: boolean = false,
  enabled: boolean = true
) {
  const [cachedUri, setCachedUri] = useState<string | undefined>(uri);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!uri || !enabled) {
      setCachedUri(uri);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    const loadImage = async () => {
      try {
        const cached = thumbnail
          ? await getCachedThumbnail(uri)
          : await getCachedImage(uri);

        if (isMounted) {
          setCachedUri(cached);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err as Error);
          setIsLoading(false);
          // Fallback to original URI
          setCachedUri(uri);
        }
      }
    };

    loadImage();

    return () => {
      isMounted = false;
    };
  }, [uri, thumbnail, enabled]);

  return { cachedUri, isLoading, error };
}

/**
 * Hook for lazy loading images with intersection observer logic
 *
 * @param uri - Image URI to load
 * @param isVisible - Whether the image is visible in viewport
 * @param thumbnail - Whether to load as thumbnail
 * @returns Object with cachedUri, isLoading, and error state
 */
export function useLazyImage(
  uri: string | undefined,
  isVisible: boolean,
  thumbnail: boolean = false
) {
  return useCachedImage(uri, thumbnail, isVisible);
}
