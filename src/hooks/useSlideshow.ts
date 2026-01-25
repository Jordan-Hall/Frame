import { useEffect, useRef, useCallback, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Photo } from '../types';
import { shufflePhotos } from '../utils/photos';

interface UseSlideshowReturn {
  currentPhoto: Photo | null;
  currentIndex: number;
  totalPhotos: number;
  isPlaying: boolean;
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  goToIndex: (index: number) => void;
}

export function useSlideshow(albumId: string | null): UseSlideshowReturn {
  const {
    albums,
    frameState,
    slideshowSettings,
    setIsPlaying,
    setCurrentPhotoIndex,
    nextPhoto,
    previousPhoto,
  } = useAppStore();

  const [shuffledPhotos, setShuffledPhotos] = useState<Photo[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const album = albums.find((a) => a.id === albumId);
  const photos = slideshowSettings.shuffle ? shuffledPhotos : (album?.photos || []);
  const currentPhoto = photos[frameState.currentPhotoIndex] || null;

  // Shuffle photos when album changes or shuffle setting changes
  useEffect(() => {
    if (album && slideshowSettings.shuffle) {
      setShuffledPhotos(shufflePhotos(album.photos));
    }
  }, [album?.id, album?.photos.length, slideshowSettings.shuffle]);

  // Handle auto-advance
  useEffect(() => {
    if (frameState.isPlaying && photos.length > 0) {
      intervalRef.current = setInterval(() => {
        nextPhoto();
      }, slideshowSettings.displayDuration);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [
    frameState.isPlaying,
    photos.length,
    slideshowSettings.displayDuration,
    nextPhoto,
  ]);

  const play = useCallback(() => {
    if (photos.length > 0) {
      setIsPlaying(true);
    }
  }, [photos.length, setIsPlaying]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, [setIsPlaying]);

  const next = useCallback(() => {
    nextPhoto();
  }, [nextPhoto]);

  const previous = useCallback(() => {
    previousPhoto();
  }, [previousPhoto]);

  const goToIndex = useCallback(
    (index: number) => {
      if (index >= 0 && index < photos.length) {
        setCurrentPhotoIndex(index);
      }
    },
    [photos.length, setCurrentPhotoIndex]
  );

  return {
    currentPhoto,
    currentIndex: frameState.currentPhotoIndex,
    totalPhotos: photos.length,
    isPlaying: frameState.isPlaying,
    play,
    pause,
    next,
    previous,
    goToIndex,
  };
}
