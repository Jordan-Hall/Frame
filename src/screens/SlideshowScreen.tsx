import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Platform,
  BackHandler,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, GestureAction, SlideshowWidget, WidgetType } from '../types';
import { COLORS, SPACING, FONT_SIZES, DEFAULT_SLIDESHOW_SETTINGS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import {
  Button,
  CastButton,
  CastBanner,
  MediaViewer,
  ClockOverlay,
  WeatherOverlay,
  CaptionOverlay,
  PhotoInfoOverlay,
  LiveMessageOverlay,
  WidgetContainer,
  WidgetEditor,
} from '../components';
import { useSlideshow } from '../hooks/useSlideshow';
import { useTVDetection, useTVRemoteHandler, TV_EVENT_TYPES } from '../hooks/useTVDetection';
import { useChromecast } from '../hooks/useChromecast';
import { useGestures } from '../hooks/useGestures';
import { subscribeToMessages } from '../services';
import { LiveMessage } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, 'Slideshow'>;

export function SlideshowScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const route = useRoute<RouteType>();
  const { albumId } = route.params;
  const { isTV } = useTVDetection();

  const {
    albums,
    slideshowSettings,
    gestureSettings,
    frameSettings,
    deviceInfo,
    setCurrentAlbum,
    toggleFavorite,
    toggleHideMedia,
    addReaction,
    removeReaction,
    updateLastInteraction,
    updateSlideshowSettings,
  } = useAppStore();
  const album = albums.find((a) => a.id === albumId);

  const {
    currentMedia,
    currentIndex,
    totalMedia,
    isPlaying,
    isVideo,
    play,
    pause,
    next,
    previous,
    onVideoEnd,
  } = useSlideshow(albumId);

  const {
    isConnected: isCasting,
    castPhoto,
    stopCasting,
    nextPhoto: castNext,
    previousPhoto: castPrevious,
  } = useChromecast();

  const [showControls, setShowControls] = useState(true);
  const [showInfoOverlay, setShowInfoOverlay] = useState(false);
  const [previousMediaState, setPreviousMediaState] = useState(currentMedia);
  const [currentLiveMessage, setCurrentLiveMessage] = useState<LiveMessage | null>(null);
  const hasAutoPlayedRef = useRef(false);
  
  // Widget system state
  const [widgets, setWidgets] = useState<SlideshowWidget[]>(
    slideshowSettings.widgets || DEFAULT_SLIDESHOW_SETTINGS.widgets || []
  );
  const [editMode, setEditMode] = useState(false);
  const [showWidgetEditor, setShowWidgetEditor] = useState(false);
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | undefined>();
  const [longPressTimer, setLongPressTimer] = useState<NodeJS.Timeout | null>(null);

  // Handle gesture actions
  const handleGestureAction = useCallback((action: GestureAction) => {
    updateLastInteraction();

    switch (action) {
      case 'next':
        handleNext();
        break;
      case 'previous':
        handlePrevious();
        break;
      case 'play_pause':
        if (isPlaying) {
          pause();
        } else {
          play();
        }
        setShowControls(true);
        break;
      case 'toggle_info':
        setShowInfoOverlay(true);
        break;
      case 'toggle_favorite':
        if (currentMedia && album) {
          toggleFavorite(album.id, currentMedia.id);
        }
        break;
      case 'hide_photo':
        if (currentMedia && album) {
          toggleHideMedia(album.id, currentMedia.id);
          next(); // Move to next after hiding
        }
        break;
      case 'exit':
        handleExit();
        break;
      case 'show_menu':
        setShowControls(true);
        break;
    }
  }, [isPlaying, currentMedia, album, play, pause, next, previous, toggleFavorite, toggleHideMedia, updateLastInteraction]);

  // Setup gestures (only on non-TV devices when controls are hidden)
  const { panResponder } = useGestures({
    settings: gestureSettings,
    onAction: handleGestureAction,
    enabled: !isTV && !showControls && !showInfoOverlay && !editMode,
  });

  // Widget management functions
  const handleUpdateWidget = useCallback((updatedWidget: SlideshowWidget) => {
    setWidgets(prev => prev.map(w => w.id === updatedWidget.id ? updatedWidget : w));
  }, []);

  const handleDeleteWidget = useCallback((widgetId: string) => {
    setWidgets(prev => prev.filter(w => w.id !== widgetId));
    if (selectedWidgetId === widgetId) {
      setSelectedWidgetId(undefined);
    }
  }, [selectedWidgetId]);

  const handleAddWidget = useCallback((type: WidgetType) => {
    const newWidget: SlideshowWidget = {
      id: `widget-${Date.now()}`,
      type,
      enabled: true,
      x: 40,
      y: 40,
      width: 20,
      height: 15,
      settings: {},
      opacity: 0.9,
    };
    setWidgets(prev => [...prev, newWidget]);
    setSelectedWidgetId(newWidget.id);
  }, []);

  const handleSaveWidgets = useCallback(() => {
    // Persist widgets to store
    updateSlideshowSettings({ widgets });
    setEditMode(false);
    setShowWidgetEditor(false);
    setSelectedWidgetId(undefined);
    play(); // Resume slideshow
  }, [widgets, updateSlideshowSettings, play]);

  const handleLongPress = useCallback(() => {
    if (!showControls && !editMode) {
      setEditMode(true);
      pause();
    }
  }, [showControls, editMode, pause]);

  const handlePressIn = useCallback(() => {
    if (!showControls && !editMode) {
      const timer = setTimeout(handleLongPress, 800);
      setLongPressTimer(timer);
    }
  }, [showControls, editMode, handleLongPress]);

  const handlePressOut = useCallback(() => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
    }
  }, [longPressTimer]);

  // Track previous media for transitions
  useEffect(() => {
    if (currentMedia?.id !== previousMediaState?.id) {
      setPreviousMediaState(currentMedia);
    }
  }, [currentMedia?.id]);

  // Cast photo when it changes and we're casting
  useEffect(() => {
    if (isCasting && currentMedia && album) {
      castPhoto(currentMedia, album.name);
    }
  }, [currentMedia?.id, isCasting]);

  // Auto-hide controls based on settings
  useEffect(() => {
    if (isPlaying && showControls && slideshowSettings.autoHideOverlays) {
      const timer = setTimeout(() => {
        setShowControls(false);
      }, slideshowSettings.overlayTimeout);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, showControls, slideshowSettings.autoHideOverlays, slideshowSettings.overlayTimeout]);

  // Subscribe to live messages
  useEffect(() => {
    const unsubscribe = subscribeToMessages((message) => {
      setCurrentLiveMessage(message);
    });
    return () => unsubscribe();
  }, []);

  // Set current album and start playing when screen loads
  useEffect(() => {
    setCurrentAlbum(albumId);
    hasAutoPlayedRef.current = false;
    play();
    return () => {
      pause();
      if (isCasting) {
        stopCasting();
      }
    };
  }, [albumId]);

  // Ensure autoplay starts once media is available
  useEffect(() => {
    if (!hasAutoPlayedRef.current && totalMedia > 0) {
      play();
      hasAutoPlayedRef.current = true;
    }
  }, [totalMedia, play]);

  // Handle back button on Android
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (showInfoOverlay) {
          setShowInfoOverlay(false);
          return true;
        }
        if (!showControls) {
          setShowControls(true);
          return true;
        }
        pause();
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [showControls, showInfoOverlay, pause])
  );

  // Handle TV remote events
  useTVRemoteHandler((event) => {
    updateLastInteraction();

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
        setShowInfoOverlay(true);
        break;
      case TV_EVENT_TYPES.DOWN:
        setShowControls(true);
        break;
      case TV_EVENT_TYPES.BACK:
      case TV_EVENT_TYPES.MENU:
        if (showInfoOverlay) {
          setShowInfoOverlay(false);
        } else if (showControls) {
          navigation.goBack();
        } else {
          setShowControls(true);
        }
        break;
    }
  });

  const handleTap = () => {
    updateLastInteraction();
    setShowControls(!showControls);
  };

  const handleExit = () => {
    pause();
    if (isCasting) {
      stopCasting();
    }
    // Navigate to Main tabs (album picker) instead of going back
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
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

  const handleVideoEnd = () => {
    onVideoEnd();
    if (isCasting) {
      castNext();
    }
  };

  const handleToggleFavorite = () => {
    if (currentMedia && album) {
      toggleFavorite(album.id, currentMedia.id);
    }
  };

  const handleHideMedia = () => {
    if (currentMedia && album) {
      toggleHideMedia(album.id, currentMedia.id);
      setShowInfoOverlay(false);
      next();
    }
  };

  const handleAddReaction = (emoji: string) => {
    if (currentMedia && album && deviceInfo) {
      addReaction(album.id, currentMedia.id, emoji, deviceInfo.id, frameSettings.name);
    }
  };

  const handleRemoveReaction = (reactionId: string) => {
    if (currentMedia && album) {
      removeReaction(album.id, currentMedia.id, reactionId);
    }
  };

  if (!album || totalMedia === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="images-outline" size={64} color={colors.textMuted} />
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
    <View style={styles.container} {...(!isTV && !showControls ? panResponder.panHandlers : {})}>
      <StatusBar hidden={!showControls} />

      {/* Main Media Viewer */}
      <Pressable 
        style={StyleSheet.absoluteFill}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <MediaViewer
          currentMedia={currentMedia}
          previousMedia={previousMediaState}
          settings={slideshowSettings}
          onTap={editMode ? () => {} : handleTap}
          onVideoEnd={handleVideoEnd}
          isPaused={!isPlaying || editMode}
        />
      </Pressable>

      {/* Widget System - renders all widgets */}
      {(!showControls || editMode) && (
        <View style={StyleSheet.absoluteFill} pointerEvents={editMode ? 'auto' : 'none'}>
          {widgets.map((widget) => (
            <WidgetContainer
              key={widget.id}
              widget={widget}
              editMode={editMode}
              onUpdate={handleUpdateWidget}
              onDelete={handleDeleteWidget}
              onSelect={setSelectedWidgetId}
              selected={selectedWidgetId === widget.id}
              caption={currentMedia?.caption}
              senderName={currentMedia?.senderName}
            />
          ))}
        </View>
      )}

      {/* Edit Mode Controls */}
      {editMode && (
        <View style={styles.editModeBar}>
          <TouchableOpacity 
            style={styles.editModeButton}
            onPress={() => {
              setEditMode(false);
              setSelectedWidgetId(undefined);
              play();
            }}
          >
            <Ionicons name="close" size={24} color={colors.text} />
            <Text style={styles.editModeText}>Cancel</Text>
          </TouchableOpacity>
          
          <Text style={styles.editModeTitle}>Edit Widgets</Text>
          
          <TouchableOpacity 
            style={styles.editModeButton}
            onPress={() => setShowWidgetEditor(true)}
          >
            <Ionicons name="settings" size={24} color={colors.text} />
            <Text style={styles.editModeText}>Settings</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.editModeButton, { backgroundColor: colors.primary }]}
            onPress={handleSaveWidgets}
          >
            <Ionicons name="checkmark" size={24} color="#FFF" />
            <Text style={[styles.editModeText, { color: '#FFF' }]}>Done</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Edit Mode Instructions */}
      {editMode && !showWidgetEditor && (
        <View style={styles.editInstructions}>
          <Text style={styles.editInstructionsText}>
            Drag widgets to reposition • Drag corner to resize
          </Text>
        </View>
      )}

      {/* Widget Editor Modal */}
      <WidgetEditor
        visible={showWidgetEditor}
        widgets={widgets}
        selectedWidgetId={selectedWidgetId}
        onClose={() => setShowWidgetEditor(false)}
        onUpdateWidget={handleUpdateWidget}
        onAddWidget={handleAddWidget}
        onDeleteWidget={handleDeleteWidget}
        onSave={handleSaveWidgets}
      />

      {/* Cast Banner - shown when casting */}
      {isCasting && showControls && (
        <View style={styles.castBannerContainer}>
          <CastBanner />
        </View>
      )}

      {/* Top Bar - Compact overlay at top */}
      {showControls && (
        <View style={styles.topBarContainer}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={handleExit} style={styles.iconButton}>
              <Ionicons name="close" size={28} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.albumInfo}>
              <Text style={styles.albumName} numberOfLines={1}>
                {album.name}
              </Text>
              <Text style={styles.photoCounter}>
                {currentIndex + 1} / {totalMedia}
                {isVideo && ' (Video)'}
              </Text>
            </View>
            <View style={styles.topBarRight}>
              {/* Messages button */}
              <TouchableOpacity
                onPress={() => {
                  pause();
                  navigation.navigate('SendMessage');
                }}
                style={styles.iconButton}
              >
                <Ionicons name="chatbubbles-outline" size={26} color={colors.text} />
              </TouchableOpacity>
              {/* Info button */}
              <TouchableOpacity
                onPress={() => setShowInfoOverlay(true)}
                style={styles.iconButton}
              >
                <Ionicons name="information-circle-outline" size={26} color={colors.text} />
              </TouchableOpacity>
              {/* Favorite button */}
              <TouchableOpacity onPress={handleToggleFavorite} style={styles.iconButton}>
                <Ionicons
                  name={currentMedia?.isFavorite ? 'heart' : 'heart-outline'}
                  size={26}
                  color={currentMedia?.isFavorite ? colors.heart : colors.text}
                />
              </TouchableOpacity>
              {/* Cast Button - visible on mobile, hidden on TV */}
              {!isTV ? (
                <CastButton size="medium" />
              ) : null}
            </View>
          </View>
        </View>
      )}

      {/* Bottom Controls - Compact overlay at bottom */}
      {showControls && (
        <View style={styles.bottomControlsContainer}>
          {/* Progress indicator */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${((currentIndex + 1) / totalMedia) * 100}%` },
                ]}
              />
            </View>
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomBar}>
            <TouchableOpacity onPress={handlePrevious} style={styles.controlButton}>
              <Ionicons name="play-back" size={32} color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={isPlaying ? pause : play}
              style={styles.playButton}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={40}
                color={colors.text}
              />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleNext} style={styles.controlButton}>
              <Ionicons name="play-forward" size={32} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Photo Info Overlay (Bottom Sheet) */}
      <PhotoInfoOverlay
        media={currentMedia}
        visible={showInfoOverlay}
        onClose={() => setShowInfoOverlay(false)}
        onToggleFavorite={handleToggleFavorite}
        onHide={handleHideMedia}
        onAddReaction={handleAddReaction}
        onDeleteReaction={handleRemoveReaction}
        currentUserId={deviceInfo?.id}
      />

      {/* Live Message Overlay */}
      <LiveMessageOverlay
        message={currentLiveMessage}
        onExpire={() => setCurrentLiveMessage(null)}
      />

      {/* Floating Message FAB - Always visible */}
      <TouchableOpacity
        style={styles.messageFab}
        onPress={() => {
          pause();
          navigation.navigate('SendMessage');
        }}
        activeOpacity={0.8}
      >
        <Ionicons name="chatbubble-ellipses" size={28} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    color: colors.textMuted,
  },
  castBannerContainer: {
    position: 'absolute',
    top: Platform.OS === 'android' ? SPACING.xxl + SPACING.xl : SPACING.xxl,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  topBarContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingTop: Platform.OS === 'android' ? SPACING.xl : SPACING.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    paddingTop: 0,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumInfo: {
    flex: 1,
    alignItems: 'center',
  },
  albumName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
  },
  photoCounter: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomControlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingBottom: Platform.OS === 'android' ? SPACING.md : SPACING.lg,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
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
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  progressBackground: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  messageFab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 15,
  },
  editModeBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    paddingTop: Platform.OS === 'android' ? SPACING.xl : SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    zIndex: 30,
  },
  editModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    gap: 6,
  },
  editModeText: {
    color: colors.text,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  editModeTitle: {
    color: colors.text,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  editInstructions: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 25,
  },
  editInstructionsText: {
    color: colors.text,
    fontSize: FONT_SIZES.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
  },
});
