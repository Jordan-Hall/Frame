import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  StatusBar,
  Platform,
  Alert,
  ScrollView,
  Share,
  Animated,
  TextInput,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  GestureHandlerRootView,
  PinchGestureHandler,
  PanGestureHandler,
  TapGestureHandler,
  State,
} from 'react-native-gesture-handler';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, MediaItem, MediaDisplaySettings } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTVDetection } from '../hooks/useTVDetection';
import { TVFocusable, DisplaySettingsEditor } from '../components';
import { Video, ResizeMode, VideoRef } from '../components/PlatformVideo';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type MediaDetailRouteProp = RouteProp<RootStackParamList, 'MediaDetail'>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const REACTION_EMOJIS = ['❤️', '😍', '😂', '😮', '👍', '🎉'];

export function MediaDetailScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<MediaDetailRouteProp>();
  const { mediaId, albumId } = route.params;
  const { isTV } = useTVDetection();

  const {
    albums,
    toggleFavorite,
    toggleHideMedia,
    addReaction,
    removeReaction,
    updateCaption,
    removeMediaFromAlbum,
    moveToPrivateAlbum,
    updatePhotoInAlbum,
    deviceInfo,
  } = useAppStore();

  const album = albums.find((a) => a.id === albumId);
  const mediaIndex = album?.photos.findIndex((p) => p.id === mediaId) ?? -1;
  const media = album?.photos[mediaIndex];
  const visiblePhotos = album?.photos.filter((p) => !p.isHidden) ?? [];

  const [showControls, setShowControls] = useState(true);
  const [showReactions, setShowReactions] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showDisplaySettings, setShowDisplaySettings] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(
    visiblePhotos.findIndex((p) => p.id === mediaId) ?? 0
  );
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [captionText, setCaptionText] = useState('');

  const videoRef = useRef<VideoRef>(null);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const hideControlsTimer = useRef<NodeJS.Timeout | null>(null);

  const currentMedia = visiblePhotos[currentIndex];

  useEffect(() => {
    StatusBar.setHidden(true);
    return () => {
      StatusBar.setHidden(false);
    };
  }, []);

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    setCaptionText(currentMedia?.caption || '');
  }, [currentMedia]);

  const handleSaveCaption = useCallback(() => {
    if (currentMedia) {
      updateCaption(albumId, currentMedia.id, captionText);
      setIsEditingCaption(false);
    }
  }, [albumId, currentMedia, captionText, updateCaption]);

  const handleCancelCaption = useCallback(() => {
    setCaptionText(currentMedia?.caption || '');
    setIsEditingCaption(false);
  }, [currentMedia]);

  const resetHideTimer = useCallback(() => {
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    setShowControls(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    hideControlsTimer.current = setTimeout(() => {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setShowControls(false));
    }, 3000);
  }, [controlsOpacity]);

  const handleTap = useCallback(() => {
    if (showControls) {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setShowControls(false));
    } else {
      resetHideTimer();
    }
  }, [showControls, controlsOpacity, resetHideTimer]);

  const handleDoubleTap = useCallback(() => {
    // Double tap to zoom in/out
    const newScale = lastScale.current > 1 ? 1 : 2;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: newScale,
        useNativeDriver: true,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
      }),
    ]).start();
    lastScale.current = newScale;
    lastTranslateX.current = 0;
    lastTranslateY.current = 0;
  }, [scale, translateX, translateY]);

  const baseScale = useRef(1);
  const pinchScale = useRef(1);
  const lastScale = useRef(1);
  const focalX = useRef(0);
  const focalY = useRef(0);

  const onPinchGestureEvent = useCallback((event: any) => {
    const { scale: eventScale, focalX: eventFocalX, focalY: eventFocalY } = event.nativeEvent;

    if (eventScale) {
      pinchScale.current = eventScale;
      const newScale = lastScale.current * eventScale;

      // Clamp scale between 1 and 4
      const clampedScale = Math.max(1, Math.min(4, newScale));
      scale.setValue(clampedScale);

      // Store focal point for panning
      focalX.current = eventFocalX;
      focalY.current = eventFocalY;
    }
  }, [scale]);

  const onPinchHandlerStateChange = useCallback((event: any) => {
    if (event.nativeEvent.state === State.END) {
      lastScale.current *= pinchScale.current;
      pinchScale.current = 1;

      // Reset to 1x if scale is close to 1
      if (lastScale.current < 1.1) {
        Animated.parallel([
          Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
          }),
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }),
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }),
        ]).start();
        lastScale.current = 1;
      }
    }
  }, [scale, translateX, translateY]);

  const lastTranslateX = useRef(0);
  const lastTranslateY = useRef(0);

  const onPanGestureEvent = useCallback((event: any) => {
    const { translationX, translationY } = event.nativeEvent;
    const currentScale = lastScale.current;

    if (currentScale > 1) {
      // Calculate max translation based on zoom level
      const maxTranslateX = (SCREEN_WIDTH * (currentScale - 1)) / 2;
      const maxTranslateY = (SCREEN_HEIGHT * (currentScale - 1)) / 2;

      const newTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, lastTranslateX.current + translationX));
      const newTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, lastTranslateY.current + translationY));

      translateX.setValue(newTranslateX);
      translateY.setValue(newTranslateY);
    }
  }, [translateX, translateY]);

  const onPanHandlerStateChange = useCallback((event: any) => {
    if (event.nativeEvent.state === State.END) {
      const currentScale = lastScale.current;
      if (currentScale > 1) {
        // Store the final translation values
        lastTranslateX.current += event.nativeEvent.translationX;
        lastTranslateY.current += event.nativeEvent.translationY;

        // Clamp the values
        const maxTranslateX = (SCREEN_WIDTH * (currentScale - 1)) / 2;
        const maxTranslateY = (SCREEN_HEIGHT * (currentScale - 1)) / 2;
        lastTranslateX.current = Math.max(-maxTranslateX, Math.min(maxTranslateX, lastTranslateX.current));
        lastTranslateY.current = Math.max(-maxTranslateY, Math.min(maxTranslateY, lastTranslateY.current));
      }
    }
  }, []);

  // Reset zoom when changing photos
  useEffect(() => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    lastScale.current = 1;
    lastTranslateX.current = 0;
    lastTranslateY.current = 0;
  }, [currentIndex, scale, translateX, translateY]);

  const goToNext = useCallback(() => {
    if (currentIndex < visiblePhotos.length - 1) {
      setCurrentIndex(currentIndex + 1);
      resetHideTimer();
    }
  }, [currentIndex, visiblePhotos.length, resetHideTimer]);

  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      resetHideTimer();
    }
  }, [currentIndex, resetHideTimer]);

  const handleShare = useCallback(async () => {
    if (!currentMedia) return;
    try {
      const shareMessage = currentMedia.caption
        ? `${currentMedia.caption}\n\nShared from Frame`
        : 'Shared from Frame';
      await Share.share({
        url: currentMedia.uri,
        message: shareMessage,
        title: 'Photo',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  }, [currentMedia]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Photo',
      'Are you sure you want to delete this photo from the album?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (currentMedia) {
              removeMediaFromAlbum(albumId, currentMedia.id);
              if (visiblePhotos.length <= 1) {
                navigation.goBack();
              } else if (currentIndex >= visiblePhotos.length - 1) {
                setCurrentIndex(currentIndex - 1);
              }
            }
          },
        },
      ]
    );
  }, [albumId, currentMedia, currentIndex, visiblePhotos.length, removeMediaFromAlbum, navigation]);

  const handleMoveToPrivate = useCallback(() => {
    Alert.alert(
      'Move to Private',
      'Move this photo to your private album?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Move',
          onPress: () => {
            if (currentMedia) {
              moveToPrivateAlbum(albumId, currentMedia.id);
              if (visiblePhotos.length <= 1) {
                navigation.goBack();
              } else if (currentIndex >= visiblePhotos.length - 1) {
                setCurrentIndex(currentIndex - 1);
              }
            }
          },
        },
      ]
    );
  }, [albumId, currentMedia, currentIndex, visiblePhotos.length, moveToPrivateAlbum, navigation]);

  const handleAddReaction = useCallback((emoji: string) => {
    if (currentMedia && deviceInfo) {
      addReaction(albumId, currentMedia.id, emoji, deviceInfo.id, deviceInfo.name);
      setShowReactions(false);
    }
  }, [albumId, currentMedia, deviceInfo, addReaction]);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!currentMedia) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Media not found</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backLink}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.mediaContainer}>
        {currentMedia.type === 'video' ? (
          <Video
            ref={videoRef}
            source={{ uri: currentMedia.uri }}
            style={styles.media}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={isVideoPlaying}
            isLooping
            onPlaybackStatusUpdate={(status) => {
              if (status.isLoaded) {
                setIsVideoPlaying(status.isPlaying);
              }
            }}
          />
        ) : (
          <PinchGestureHandler
            onGestureEvent={onPinchGestureEvent}
            onHandlerStateChange={onPinchHandlerStateChange}
          >
            <PanGestureHandler
              onGestureEvent={onPanGestureEvent}
              onHandlerStateChange={onPanHandlerStateChange}
              minPointers={1}
              maxPointers={2}
              avgTouches
            >
              <TapGestureHandler
                onHandlerStateChange={({ nativeEvent }) => {
                  if (nativeEvent.state === State.ACTIVE) {
                    handleTap();
                  }
                }}
                numberOfTaps={1}
              >
                <TapGestureHandler
                  onHandlerStateChange={({ nativeEvent }) => {
                    if (nativeEvent.state === State.ACTIVE) {
                      handleDoubleTap();
                    }
                  }}
                  numberOfTaps={2}
                >
                  <Animated.View
                    style={[
                      styles.imageContainer,
                      {
                        transform: [
                          { scale },
                          { translateX },
                          { translateY },
                        ],
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: currentMedia.uri }}
                      style={styles.media}
                      resizeMode="contain"
                    />
                  </Animated.View>
                </TapGestureHandler>
              </TapGestureHandler>
            </PanGestureHandler>
          </PinchGestureHandler>
        )}

        {/* Favorite indicator */}
        {currentMedia.isFavorite && (
          <View style={styles.favoriteIndicator}>
            <Ionicons name="heart" size={24} color={COLORS.error} />
          </View>
        )}

        {/* Reactions display */}
        {currentMedia.reactions.length > 0 && (
          <View style={styles.reactionsDisplay}>
            {currentMedia.reactions.slice(0, 5).map((reaction, index) => (
              <Text key={reaction.id} style={styles.reactionEmoji}>
                {reaction.emoji}
              </Text>
            ))}
            {currentMedia.reactions.length > 5 && (
              <Text style={styles.reactionCount}>
                +{currentMedia.reactions.length - 5}
              </Text>
            )}
          </View>
        )}

        {/* Caption */}
        {(currentMedia.caption || isEditingCaption) && (
          <View style={styles.captionContainer}>
            {isEditingCaption ? (
              <View style={styles.captionEditContainer}>
                <TextInput
                  style={styles.captionInput}
                  value={captionText}
                  onChangeText={setCaptionText}
                  placeholder="Add a caption..."
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  autoFocus
                />
                <View style={styles.captionEditButtons}>
                  <TouchableOpacity onPress={handleCancelCaption} style={styles.captionButton}>
                    <Text style={styles.captionButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleSaveCaption} style={[styles.captionButton, styles.captionButtonPrimary]}>
                    <Text style={[styles.captionButtonText, styles.captionButtonTextPrimary]}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.captionHeader}>
                  <Text style={styles.captionText}>{currentMedia.caption}</Text>
                  <TouchableOpacity onPress={() => setIsEditingCaption(true)} style={styles.captionEditIcon}>
                    <Ionicons name="create-outline" size={20} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
                {currentMedia.senderName && (
                  <Text style={styles.senderText}>From {currentMedia.senderName}</Text>
                )}
              </>
            )}
          </View>
        )}

        {/* Add Caption button when no caption exists */}
        {!currentMedia.caption && !isEditingCaption && (
          <TouchableOpacity
            style={styles.addCaptionButton}
            onPress={() => setIsEditingCaption(true)}
          >
            <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.addCaptionText}>Add Caption</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Controls overlay */}
      {showControls && (
        <Animated.View style={[styles.controlsOverlay, { opacity: controlsOpacity }]}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <TVFocusable onPress={() => navigation.goBack()} style={styles.iconButton}>
              <Ionicons name="close" size={28} color={COLORS.text} />
            </TVFocusable>

            <Text style={styles.counter}>
              {currentIndex + 1} / {visiblePhotos.length}
            </Text>

            <TVFocusable onPress={() => setShowInfo(true)} style={styles.iconButton}>
              <Ionicons name="information-circle-outline" size={28} color={COLORS.text} />
            </TVFocusable>
          </View>

          {/* Navigation arrows */}
          {!isTV && (
            <>
              {currentIndex > 0 && (
                <TouchableOpacity
                  style={[styles.navArrow, styles.navArrowLeft]}
                  onPress={goToPrevious}
                >
                  <Ionicons name="chevron-back" size={40} color={COLORS.text} />
                </TouchableOpacity>
              )}
              {currentIndex < visiblePhotos.length - 1 && (
                <TouchableOpacity
                  style={[styles.navArrow, styles.navArrowRight]}
                  onPress={goToNext}
                >
                  <Ionicons name="chevron-forward" size={40} color={COLORS.text} />
                </TouchableOpacity>
              )}
            </>
          )}

          {/* Bottom bar */}
          <View style={styles.bottomBar}>
            <TVFocusable
              onPress={() => toggleFavorite(albumId, currentMedia.id)}
              style={styles.actionButton}
            >
              <Ionicons
                name={currentMedia.isFavorite ? 'heart' : 'heart-outline'}
                size={24}
                color={currentMedia.isFavorite ? COLORS.error : COLORS.text}
              />
              <Text style={styles.actionText}>Favorite</Text>
            </TVFocusable>

            {currentMedia.type === 'photo' && (
              <TVFocusable
                onPress={() => navigation.navigate('PhotoEdit', { mediaId: currentMedia.id, albumId })}
                style={styles.actionButton}
              >
                <Ionicons name="create-outline" size={24} color={COLORS.text} />
                <Text style={styles.actionText}>Edit</Text>
              </TVFocusable>
            )}

            {/* Display Settings - zoom, rotation, fit mode per image */}
            <TVFocusable
              onPress={() => setShowDisplaySettings(true)}
              style={styles.actionButton}
            >
              <Ionicons name="settings-outline" size={24} color={COLORS.text} />
              <Text style={styles.actionText}>Display</Text>
            </TVFocusable>

            <TVFocusable
              onPress={() => navigation.navigate('EditMetadata', { mediaId: currentMedia.id, albumId })}
              style={styles.actionButton}
            >
              <Ionicons name="information-circle-outline" size={24} color={COLORS.text} />
              <Text style={styles.actionText}>Info</Text>
            </TVFocusable>

            <TVFocusable
              onPress={() => setShowReactions(true)}
              style={styles.actionButton}
            >
              <Ionicons name="happy-outline" size={24} color={COLORS.text} />
              <Text style={styles.actionText}>React</Text>
            </TVFocusable>

            <TVFocusable onPress={handleShare} style={styles.actionButton}>
              <Ionicons name="share-outline" size={24} color={COLORS.text} />
              <Text style={styles.actionText}>Share</Text>
            </TVFocusable>

            <TVFocusable onPress={handleMoveToPrivate} style={styles.actionButton}>
              <Ionicons name="eye-off-outline" size={24} color={COLORS.text} />
              <Text style={styles.actionText}>Private</Text>
            </TVFocusable>

            <TVFocusable onPress={handleDelete} style={styles.actionButton}>
              <Ionicons name="trash-outline" size={24} color={COLORS.error} />
              <Text style={[styles.actionText, { color: COLORS.error }]}>Delete</Text>
            </TVFocusable>
          </View>

          {/* Video controls */}
          {currentMedia.type === 'video' && (
            <View style={styles.videoControls}>
              <TVFocusable
                onPress={() => {
                  if (isVideoPlaying) {
                    videoRef.current?.pauseAsync();
                  } else {
                    videoRef.current?.playAsync();
                  }
                }}
                style={styles.playButton}
              >
                <Ionicons
                  name={isVideoPlaying ? 'pause' : 'play'}
                  size={48}
                  color={COLORS.text}
                />
              </TVFocusable>
            </View>
          )}
        </Animated.View>
      )}

      {/* Reactions picker */}
      {showReactions && (
        <View style={styles.reactionsPickerOverlay}>
          <TouchableOpacity
            style={styles.reactionsPickerBackdrop}
            onPress={() => setShowReactions(false)}
          />
          <View style={styles.reactionsPicker}>
            <Text style={styles.reactionsTitle}>Add Reaction</Text>
            <View style={styles.reactionsGrid}>
              {REACTION_EMOJIS.map((emoji) => (
                <TVFocusable
                  key={emoji}
                  onPress={() => handleAddReaction(emoji)}
                  style={styles.reactionButton}
                >
                  <Text style={styles.reactionButtonEmoji}>{emoji}</Text>
                </TVFocusable>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Info panel */}
      {showInfo && (
        <View style={styles.infoPanelOverlay}>
          <TouchableOpacity
            style={styles.infoPanelBackdrop}
            onPress={() => setShowInfo(false)}
          />
          <View style={styles.infoPanel}>
            <View style={styles.infoPanelHeader}>
              <Text style={styles.infoPanelTitle}>Photo Info</Text>
              <TouchableOpacity onPress={() => setShowInfo(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.infoPanelContent}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Filename</Text>
                <Text style={styles.infoValue}>{currentMedia.filename}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Type</Text>
                <Text style={styles.infoValue}>{currentMedia.type}</Text>
              </View>
              {currentMedia.width && currentMedia.height && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Dimensions</Text>
                  <Text style={styles.infoValue}>
                    {currentMedia.width} x {currentMedia.height}
                  </Text>
                </View>
              )}
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Created</Text>
                <Text style={styles.infoValue}>{formatDate(currentMedia.createdAt)}</Text>
              </View>
              {currentMedia.senderName && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Sent by</Text>
                  <Text style={styles.infoValue}>{currentMedia.senderName}</Text>
                </View>
              )}
              {currentMedia.receivedAt && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Received</Text>
                  <Text style={styles.infoValue}>{formatDate(currentMedia.receivedAt)}</Text>
                </View>
              )}
              {currentMedia.reactions.length > 0 && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoSectionTitle}>Reactions</Text>
                  {currentMedia.reactions.map((reaction) => (
                    <View key={reaction.id} style={styles.reactionItem}>
                      <Text style={styles.reactionItemEmoji}>{reaction.emoji}</Text>
                      <Text style={styles.reactionItemName}>{reaction.userName}</Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      )}

      {/* Display Settings Editor */}
      {currentMedia && (
        <DisplaySettingsEditor
          visible={showDisplaySettings}
          media={currentMedia}
          onClose={() => setShowDisplaySettings(false)}
          onSave={(settings: MediaDisplaySettings) => {
            updatePhotoInAlbum(albumId, currentMedia.id, { displaySettings: settings });
          }}
        />
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  mediaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  errorText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.lg,
    textAlign: 'center',
    marginTop: 100,
  },
  backLink: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.md,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  favoriteIndicator: {
    position: 'absolute',
    top: 80,
    right: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: SPACING.sm,
  },
  reactionsDisplay: {
    position: 'absolute',
    bottom: 120,
    left: SPACING.md,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: SPACING.sm,
  },
  reactionEmoji: {
    fontSize: 20,
    marginHorizontal: 2,
  },
  reactionCount: {
    color: COLORS.text,
    fontSize: FONT_SIZES.sm,
    marginLeft: SPACING.xs,
  },
  captionContainer: {
    position: 'absolute',
    bottom: 120,
    left: SPACING.md,
    right: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  captionText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
  },
  senderText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.sm,
    marginTop: SPACING.xs,
  },
  captionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  captionEditIcon: {
    padding: SPACING.xs,
    marginLeft: SPACING.sm,
  },
  captionEditContainer: {
    width: '100%',
  },
  captionInput: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    minHeight: 80,
    marginBottom: SPACING.sm,
    textAlignVertical: 'top',
  },
  captionEditButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
  },
  captionButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  captionButtonPrimary: {
    backgroundColor: COLORS.primary,
  },
  captionButtonText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  captionButtonTextPrimary: {
    color: '#FFFFFF',
  },
  addCaptionButton: {
    position: 'absolute',
    bottom: 120,
    left: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    gap: SPACING.xs,
  },
  addCaptionText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingHorizontal: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  iconButton: {
    padding: SPACING.sm,
  },
  counter: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  navArrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -30,
    padding: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 30,
  },
  navArrowLeft: {
    left: SPACING.md,
  },
  navArrowRight: {
    right: SPACING.md,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingBottom: Platform.OS === 'ios' ? 40 : SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  actionButton: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  actionText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.xs,
    marginTop: SPACING.xs,
  },
  videoControls: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -40,
    marginTop: -40,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reactionsPickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reactionsPickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  reactionsPicker: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    width: 280,
  },
  reactionsTitle: {
    color: COLORS.text,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  reactionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  reactionButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reactionButtonEmoji: {
    fontSize: 28,
  },
  infoPanelOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  infoPanelBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  infoPanel: {
    backgroundColor: COLORS.cardBackground,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: SCREEN_HEIGHT * 0.6,
  },
  infoPanelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoPanelTitle: {
    color: COLORS.text,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
  },
  infoPanelContent: {
    padding: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.sm,
  },
  infoValue: {
    color: COLORS.text,
    fontSize: FONT_SIZES.sm,
    flex: 1,
    textAlign: 'right',
    marginLeft: SPACING.md,
  },
  infoSection: {
    marginTop: SPACING.md,
  },
  infoSectionTitle: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  reactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  reactionItemEmoji: {
    fontSize: 20,
    marginRight: SPACING.sm,
  },
  reactionItemName: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.sm,
  },
});
