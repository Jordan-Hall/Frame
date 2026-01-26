import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { MediaItem, SlideshowSettings, PhotoFitMode, MediaDisplaySettings } from '../types';
import { COLORS } from '../constants';
import { Video, ResizeMode, VideoRef } from './PlatformVideo';

interface MediaViewerProps {
  currentMedia: MediaItem | null;
  previousMedia: MediaItem | null;
  settings: SlideshowSettings;
  onTap?: () => void;
  onVideoEnd?: () => void;
  isPaused?: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Default display settings
const DEFAULT_DISPLAY_SETTINGS: MediaDisplaySettings = {
  fitMode: 'contain',
  rotation: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
  flipHorizontal: false,
  flipVertical: false,
  brightness: 1,
  contrast: 1,
};

export function MediaViewer({
  currentMedia,
  previousMedia,
  settings,
  onTap,
  onVideoEnd,
  isPaused = false,
}: MediaViewerProps) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const kenBurnsAnim = useRef(new Animated.Value(0)).current;

  const videoRef = useRef<VideoRef>(null);
  const [displayedMedia, setDisplayedMedia] = useState<MediaItem | null>(currentMedia);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  // Ken Burns effect
  useEffect(() => {
    if (settings.kenBurnsEffect && currentMedia?.type === 'photo') {
      kenBurnsAnim.setValue(0);
      Animated.timing(kenBurnsAnim, {
        toValue: 1,
        duration: settings.displayDuration,
        useNativeDriver: true,
      }).start();
    }
  }, [currentMedia?.id, settings.kenBurnsEffect, settings.displayDuration]);

  // Handle media change transitions
  useEffect(() => {
    if (currentMedia?.id !== displayedMedia?.id) {
      runTransition();
    }
  }, [currentMedia?.id]);

  // Handle video pause/play
  useEffect(() => {
    if (displayedMedia?.type === 'video' && videoRef.current) {
      if (isPaused) {
        videoRef.current.pauseAsync();
      } else if (isVideoPlaying) {
        videoRef.current.playAsync();
      }
    }
  }, [isPaused, isVideoPlaying, displayedMedia?.type]);

  const runTransition = () => {
    const { transitionType, transitionDuration } = settings;

    switch (transitionType) {
      case 'fade':
      case 'dissolve':
        Animated.sequence([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: transitionDuration / 2,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: transitionDuration / 2,
            useNativeDriver: true,
          }),
        ]).start();
        setTimeout(() => setDisplayedMedia(currentMedia), transitionDuration / 2);
        break;

      case 'slide':
        slideAnim.setValue(SCREEN_WIDTH);
        setDisplayedMedia(currentMedia);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: transitionDuration,
          useNativeDriver: true,
        }).start();
        break;

      case 'zoom':
        scaleAnim.setValue(0.8);
        fadeAnim.setValue(0);
        setDisplayedMedia(currentMedia);
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: transitionDuration,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: transitionDuration,
            useNativeDriver: true,
          }),
        ]).start();
        break;

      case 'flip':
        // Simplified flip - just fade
        fadeAnim.setValue(0);
        setDisplayedMedia(currentMedia);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: transitionDuration,
          useNativeDriver: true,
        }).start();
        break;

      case 'none':
      default:
        setDisplayedMedia(currentMedia);
        break;
    }
  };

  const getAnimatedStyle = () => {
    const baseStyle: Animated.AnimatedProps<any> = {};

    switch (settings.transitionType) {
      case 'fade':
      case 'dissolve':
        return { opacity: fadeAnim };
      case 'slide':
        return { transform: [{ translateX: slideAnim }] };
      case 'zoom':
        return {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        };
      case 'flip':
        return { opacity: fadeAnim };
      default:
        return {};
    }
  };

  const getKenBurnsStyle = () => {
    if (!settings.kenBurnsEffect || displayedMedia?.type !== 'photo') {
      return {};
    }

    const scale = kenBurnsAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.1],
    });

    const translateX = kenBurnsAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 20],
    });

    return {
      transform: [{ scale }, { translateX }],
    };
  };

  const getResizeMode = (): any => {
    // Use per-image settings if available, otherwise fall back to slideshow settings
    const displaySettings = displayedMedia?.displaySettings;
    const fitMode = displaySettings?.fitMode || settings.photoFit;
    
    switch (fitMode) {
      case 'cover':
        return ResizeMode.COVER;
      case 'fill':
        return ResizeMode.STRETCH;
      case 'contain':
      case 'smart':
      default:
        return ResizeMode.CONTAIN;
    }
  };

  // Get per-image display transform styles
  const getDisplayTransformStyle = () => {
    const ds = displayedMedia?.displaySettings || DEFAULT_DISPLAY_SETTINGS;
    const transforms: any[] = [];
    
    // Rotation
    if (ds.rotation !== 0) {
      transforms.push({ rotate: `${ds.rotation}deg` });
    }
    
    // Zoom/Scale
    if (ds.zoom !== 1) {
      transforms.push({ scale: ds.zoom });
    }
    
    // Pan/Offset
    if (ds.panX !== 0) {
      transforms.push({ translateX: ds.panX * SCREEN_WIDTH * 0.3 });
    }
    if (ds.panY !== 0) {
      transforms.push({ translateY: ds.panY * SCREEN_HEIGHT * 0.3 });
    }
    
    // Flip
    if (ds.flipHorizontal) {
      transforms.push({ scaleX: -1 });
    }
    if (ds.flipVertical) {
      transforms.push({ scaleY: -1 });
    }
    
    return transforms.length > 0 ? { transform: transforms } : {};
  };

  // Get image filter styles (brightness/contrast via opacity workaround on RN)
  const getFilterStyle = () => {
    const ds = displayedMedia?.displaySettings || DEFAULT_DISPLAY_SETTINGS;
    // Note: React Native doesn't support CSS filters natively
    // Using opacity as a simple brightness approximation
    const brightness = ds.brightness || 1;
    return brightness !== 1 ? { opacity: Math.min(1, brightness) } : {};
  };

  const handleVideoStatus = (status: any) => {
    if (status.isLoaded) {
      setIsVideoPlaying(status.isPlaying);
      if (status.didJustFinish && !settings.videoLoop) {
        onVideoEnd?.();
      }
    }
  };

  if (!displayedMedia) {
    return (
      <TouchableWithoutFeedback onPress={onTap}>
        <View style={styles.container}>
          <View style={styles.placeholder} />
        </View>
      </TouchableWithoutFeedback>
    );
  }

  return (
    <TouchableWithoutFeedback onPress={onTap}>
      <View style={styles.container}>
        <Animated.View style={[styles.mediaContainer, getAnimatedStyle()]}>
          {displayedMedia.type === 'video' ? (
            <Video
              ref={videoRef}
              source={{ uri: displayedMedia.uri }}
              style={styles.media}
              resizeMode={getResizeMode()}
              shouldPlay={settings.videoAutoplay && !isPaused}
              isLooping={settings.videoLoop}
              isMuted={settings.videoMuted}
              onPlaybackStatusUpdate={handleVideoStatus}
            />
          ) : (
            <Animated.Image
              source={{ uri: displayedMedia.uri }}
              style={[
                styles.media, 
                getKenBurnsStyle(), 
                getDisplayTransformStyle(),
                getFilterStyle(),
              ]}
              resizeMode={
                (displayedMedia.displaySettings?.fitMode || settings.photoFit) === 'fill' 
                  ? 'stretch' 
                  : (displayedMedia.displaySettings?.fitMode || settings.photoFit) === 'cover' 
                    ? 'cover' 
                    : 'contain'
              }
            />
          )}
        </Animated.View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
});
