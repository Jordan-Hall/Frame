import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Platform,
  BackHandler,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES } from '../constants';
import { SlideshowViewer, Button, CastButton, CastBanner } from '../components';
import { useSlideshow } from '../hooks/useSlideshow';
import { useTVDetection, useTVRemoteHandler, TV_EVENT_TYPES } from '../hooks/useTVDetection';
import { useChromecast } from '../hooks/useChromecast';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, 'Slideshow'>;

export function SlideshowScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { albumId } = route.params;
  const { isTV } = useTVDetection();

  const { albums, slideshowSettings, setCurrentAlbum, setIsPlaying } = useAppStore();
  const album = albums.find((a) => a.id === albumId);

  const {
    currentPhoto,
    currentIndex,
    totalPhotos,
    isPlaying,
    play,
    pause,
    next,
    previous,
  } = useSlideshow(albumId);

  const {
    isConnected: isCasting,
    deviceName: castDeviceName,
    castPhoto,
    castSlideshow,
    stopCasting,
    nextPhoto: castNext,
    previousPhoto: castPrevious,
  } = useChromecast();

  const [showControls, setShowControls] = useState(true);
  const [previousPhotoState, setPreviousPhotoState] = useState(currentPhoto);

  // Track previous photo for transitions
  useEffect(() => {
    if (currentPhoto?.id !== previousPhotoState?.id) {
      setPreviousPhotoState(currentPhoto);
    }
  }, [currentPhoto?.id]);

  // Cast photo when it changes and we're casting
  useEffect(() => {
    if (isCasting && currentPhoto && album) {
      castPhoto(currentPhoto, album.name);
    }
  }, [currentPhoto?.id, isCasting]);

  // Auto-hide controls after 3 seconds of inactivity
  useEffect(() => {
    if (isPlaying && showControls) {
      const timer = setTimeout(() => {
        setShowControls(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, showControls]);

  // Set current album and start playing when screen loads
  useEffect(() => {
    setCurrentAlbum(albumId);
    play();
    return () => {
      pause();
      if (isCasting) {
        stopCasting();
      }
    };
  }, [albumId]);

  // Handle back button on Android
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (!showControls) {
          setShowControls(true);
          return true;
        }
        pause();
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [showControls, pause])
  );

  // Handle TV remote events
  useTVRemoteHandler((event) => {
    switch (event.eventType) {
      case TV_EVENT_TYPES.SELECT:
      case TV_EVENT_TYPES.PLAY_PAUSE:
        if (isPlaying) {
          pause();
        } else {
          play();
        }
        setShowControls(true);
        break;
      case TV_EVENT_TYPES.LEFT:
        handlePrevious();
        setShowControls(true);
        break;
      case TV_EVENT_TYPES.RIGHT:
        handleNext();
        setShowControls(true);
        break;
      case TV_EVENT_TYPES.UP:
      case TV_EVENT_TYPES.DOWN:
        setShowControls(true);
        break;
      case TV_EVENT_TYPES.BACK:
      case TV_EVENT_TYPES.MENU:
        if (showControls) {
          navigation.goBack();
        } else {
          setShowControls(true);
        }
        break;
    }
  });

  const handleTap = () => {
    setShowControls(!showControls);
  };

  const handleExit = () => {
    pause();
    if (isCasting) {
      stopCasting();
    }
    navigation.goBack();
  };

  const handleNext = () => {
    next();
    if (isCasting) {
      castNext();
    }
  };

  const handlePrevious = () => {
    previous();
    if (isCasting) {
      castPrevious();
    }
  };

  const handleStartCastSlideshow = async () => {
    if (album && album.photos.length > 0) {
      await castSlideshow(album.photos, album.name, slideshowSettings.displayDuration);
    }
  };

  if (!album || album.photos.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="images-outline" size={64} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No photos in this album</Text>
          <Button
            title="Go Back"
            onPress={() => navigation.goBack()}
            variant="primary"
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden={!showControls} />

      <SlideshowViewer
        currentPhoto={currentPhoto}
        previousPhoto={previousPhotoState}
        settings={slideshowSettings}
        onTap={handleTap}
      />

      {/* Cast Banner - shown when casting */}
      {isCasting && showControls && (
        <View style={styles.castBannerContainer}>
          <CastBanner />
        </View>
      )}

      {/* Controls Overlay */}
      {showControls && (
        <View style={styles.controlsOverlay}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={handleExit} style={styles.iconButton}>
              <Ionicons name="close" size={28} color={COLORS.text} />
            </TouchableOpacity>
            <View style={styles.albumInfo}>
              <Text style={styles.albumName} numberOfLines={1}>
                {album.name}
              </Text>
              <Text style={styles.photoCounter}>
                {currentIndex + 1} / {totalPhotos}
              </Text>
            </View>
            {/* Cast Button - visible on mobile, hidden on TV (TV doesn't cast to itself) */}
            {!isTV ? (
              <CastButton size="medium" />
            ) : (
              <View style={styles.iconButton} />
            )}
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomBar}>
            <TouchableOpacity onPress={handlePrevious} style={styles.controlButton}>
              <Ionicons name="play-back" size={32} color={COLORS.text} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={isPlaying ? pause : play}
              style={styles.playButton}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={40}
                color={COLORS.text}
              />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleNext} style={styles.controlButton}>
              <Ionicons name="play-forward" size={32} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {/* Progress indicator */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${((currentIndex + 1) / totalPhotos) * 100}%` },
                ]}
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textMuted,
  },
  castBannerContainer: {
    position: 'absolute',
    top: Platform.OS === 'android' ? SPACING.xxl + SPACING.xl : SPACING.xxl,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    paddingTop: Platform.OS === 'android' ? SPACING.xl : SPACING.md,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumInfo: {
    alignItems: 'center',
  },
  albumName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  photoCounter: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    gap: SPACING.xl,
  },
  controlButton: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  progressBackground: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
});
