import { useEffect, useRef, useCallback, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { MediaItem } from '../types';
import { shuffleMedia, getMediaDisplayDuration } from '../utils/photos';

interface UseSlideshowReturn {
  currentMedia: MediaItem | null;
  currentIndex: number;
  totalMedia: number;
  isPlaying: boolean;
  isVideo: boolean;
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  goToIndex: (index: number) => void;
  onVideoEnd: () => void;
  // Legacy aliases
  currentPhoto: MediaItem | null;
  totalPhotos: number;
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

  const [shuffledMedia, setShuffledMedia] = useState<MediaItem[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoPlayingRef = useRef(false);

  const album = albums.find((a) => a.id === albumId);

  // Filter out hidden media
  const visibleMedia = (album?.photos || []).filter((m) => !m.isHidden);
  const media = slideshowSettings.shuffle ? shuffledMedia.filter((m) => !m.isHidden) : visibleMedia;
  const currentMedia = media[frameState.currentPhotoIndex] || null;
  const isVideo = currentMedia?.type === 'video';

  // Shuffle media when album changes or shuffle setting changes
  useEffect(() => {
    if (album && slideshowSettings.shuffle) {
      setShuffledMedia(shuffleMedia(album.photos));
    }
  }, [album?.id, album?.photos.length, slideshowSettings.shuffle]);

  // Handle auto-advance for photos (videos advance on end)
  useEffect(() => {
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Don't auto-advance if paused, no media, or current is a video (videos advance on end)
    if (!frameState.isPlaying || media.length === 0) {
      return;
    }

    // If current media is a video and autoplay is on, let it play to completion
    if (isVideo && slideshowSettings.videoAutoplay) {
      videoPlayingRef.current = true;
      return;
    }

    // For photos, use display duration
    const duration = currentMedia
      ? getMediaDisplayDuration(currentMedia, slideshowSettings.displayDuration)
      : slideshowSettings.displayDuration;

    intervalRef.current = setInterval(() => {
      nextPhoto();
    }, duration);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [
    frameState.isPlaying,
    frameState.currentPhotoIndex,
    media.length,
    slideshowSettings.displayDuration,
    isVideo,
    slideshowSettings.videoAutoplay,
    nextPhoto,
  ]);

  const play = useCallback(() => {
    if (media.length > 0) {
      setIsPlaying(true);
    }
  }, [media.length, setIsPlaying]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, [setIsPlaying]);

  const next = useCallback(() => {
    videoPlayingRef.current = false;
    nextPhoto();
  }, [nextPhoto]);

  const previous = useCallback(() => {
    videoPlayingRef.current = false;
    previousPhoto();
  }, [previousPhoto]);

  const goToIndex = useCallback(
    (index: number) => {
      if (index >= 0 && index < media.length) {
        videoPlayingRef.current = false;
        setCurrentPhotoIndex(index);
      }
    },
    [media.length, setCurrentPhotoIndex]
  );

  // Called when video finishes playing
  const onVideoEnd = useCallback(() => {
    videoPlayingRef.current = false;
    if (frameState.isPlaying) {
      // Auto-advance to next
      if (slideshowSettings.loop || frameState.currentPhotoIndex < media.length - 1) {
        nextPhoto();
      } else {
        // End of slideshow
        setIsPlaying(false);
      }
    }
  }, [frameState.isPlaying, frameState.currentPhotoIndex, media.length, slideshowSettings.loop, nextPhoto, setIsPlaying]);

  return {
    currentMedia,
    currentIndex: frameState.currentPhotoIndex,
    totalMedia: media.length,
    isPlaying: frameState.isPlaying,
    isVideo,
    play,
    pause,
    next,
    previous,
    goToIndex,
    onVideoEnd,
    // Legacy aliases
    currentPhoto: currentMedia,
    totalPhotos: media.length,
  };
}
