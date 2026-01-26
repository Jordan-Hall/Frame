import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, MediaItem } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Button, EmptyState } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const ITEM_SPACING = SPACING.xs;
const ITEM_SIZE = (width - SPACING.md * 2 - ITEM_SPACING * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

export function HiddenPhotosScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { albums, toggleHideMedia } = useAppStore();
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [isSelecting, setIsSelecting] = useState(false);

  // Get all hidden photos from all albums
  const hiddenPhotosWithAlbum = useMemo(() => {
    const result: Array<{ photo: MediaItem; albumId: string; albumName: string }> = [];

    albums.forEach((album) => {
      album.photos.forEach((photo) => {
        if (photo.isHidden) {
          result.push({
            photo,
            albumId: album.id,
            albumName: album.name,
          });
        }
      });
    });

    return result;
  }, [albums]);

  const handlePhotoPress = (photoId: string) => {
    if (isSelecting) {
      const newSelected = new Set(selectedPhotos);
      if (newSelected.has(photoId)) {
        newSelected.delete(photoId);
      } else {
        newSelected.add(photoId);
      }
      setSelectedPhotos(newSelected);
    }
  };

  const handleLongPress = (photoId: string) => {
    if (!isSelecting) {
      setIsSelecting(true);
      setSelectedPhotos(new Set([photoId]));
    }
  };

  const handleUnhideSelected = () => {
    if (selectedPhotos.size === 0) return;

    Alert.alert(
      'Unhide Photos',
      `Unhide ${selectedPhotos.size} photo(s)? They will be visible in their albums again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unhide',
          onPress: () => {
            // Group photos by album for efficient unhiding
            const photosByAlbum = new Map<string, string[]>();

            hiddenPhotosWithAlbum.forEach(({ photo, albumId }) => {
              if (selectedPhotos.has(photo.id)) {
                if (!photosByAlbum.has(albumId)) {
                  photosByAlbum.set(albumId, []);
                }
                photosByAlbum.get(albumId)?.push(photo.id);
              }
            });

            // Unhide all selected photos
            photosByAlbum.forEach((photoIds, albumId) => {
              photoIds.forEach((photoId) => {
                toggleHideMedia(albumId, photoId);
              });
            });

            setSelectedPhotos(new Set());
            setIsSelecting(false);
            Alert.alert('Success', `${selectedPhotos.size} photo(s) unhidden.`);
          },
        },
      ]
    );
  };

  const handleSelectAll = () => {
    const allPhotoIds = hiddenPhotosWithAlbum.map((item) => item.photo.id);
    setSelectedPhotos(new Set(allPhotoIds));
  };

  const handleDeselectAll = () => {
    setSelectedPhotos(new Set());
    setIsSelecting(false);
  };

  const handleUnhideAll = () => {
    Alert.alert(
      'Unhide All Photos',
      `Unhide all ${hiddenPhotosWithAlbum.length} hidden photo(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unhide All',
          onPress: () => {
            hiddenPhotosWithAlbum.forEach(({ photo, albumId }) => {
              toggleHideMedia(albumId, photo.id);
            });
            Alert.alert('Success', 'All photos have been unhidden.');
          },
        },
      ]
    );
  };

  if (hiddenPhotosWithAlbum.length === 0) {
    return (
      <View style={styles.container}>
        <Header title="Hidden Photos" onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="eye-off-outline"
          title="No Hidden Photos"
          message="Photos you hide from slideshows will appear here. You can unhide them anytime."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Hidden Photos" onBackPress={() => navigation.goBack()} />

      {/* Selection Bar */}
      {isSelecting && (
        <View style={styles.selectionBar}>
          <View style={styles.selectionInfo}>
            <Text style={styles.selectionText}>
              {selectedPhotos.size} selected
            </Text>
          </View>
          <View style={styles.selectionActions}>
            {selectedPhotos.size === hiddenPhotosWithAlbum.length ? (
              <TouchableOpacity onPress={handleDeselectAll} style={styles.selectionButton}>
                <Text style={styles.selectionButtonText}>Deselect All</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleSelectAll} style={styles.selectionButton}>
                <Text style={styles.selectionButtonText}>Select All</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleDeselectAll} style={styles.selectionButton}>
              <Text style={styles.selectionButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="eye-off" size={20} color={colors.textSecondary} />
          <Text style={styles.infoText}>
            Hidden photos won't appear in slideshows but remain in their albums.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionBar}>
          {isSelecting ? (
            <Button
              title={`Unhide Selected (${selectedPhotos.size})`}
              onPress={handleUnhideSelected}
              variant="primary"
              disabled={selectedPhotos.size === 0}
              icon={<Ionicons name="eye" size={20} color={COLORS.text} />}
            />
          ) : (
            <>
              <Button
                title="Select Photos"
                onPress={() => setIsSelecting(true)}
                variant="secondary"
                icon={<Ionicons name="checkmark-circle-outline" size={20} color={colors.text} />}
                style={styles.actionButton}
              />
              <Button
                title="Unhide All"
                onPress={handleUnhideAll}
                variant="outline"
                icon={<Ionicons name="eye" size={20} color={colors.text} />}
                style={styles.actionButton}
              />
            </>
          )}
        </View>

        {/* Photo Grid */}
        <View style={styles.photoGrid}>
          {hiddenPhotosWithAlbum.map(({ photo, albumId, albumName }) => {
            const isSelected = selectedPhotos.has(photo.id);

            return (
              <TouchableOpacity
                key={photo.id}
                style={styles.photoItem}
                onPress={() => handlePhotoPress(photo.id)}
                onLongPress={() => handleLongPress(photo.id)}
                activeOpacity={0.8}
              >
                <Image
                  source={{ uri: photo.thumbnailUri || photo.uri }}
                  style={styles.photoImage}
                  resizeMode="cover"
                />

                {/* Selection Overlay */}
                {isSelecting && (
                  <View style={styles.selectionOverlay}>
                    <View
                      style={[
                        styles.checkbox,
                        isSelected && { backgroundColor: colors.primary },
                      ]}
                    >
                      {isSelected && (
                        <Ionicons name="checkmark" size={16} color={COLORS.background} />
                      )}
                    </View>
                  </View>
                )}

                {/* Album Badge */}
                <View style={styles.albumBadge}>
                  <Ionicons name="albums" size={12} color={COLORS.background} />
                  <Text style={styles.albumBadgeText} numberOfLines={1}>
                    {albumName}
                  </Text>
                </View>

                {/* Video Badge */}
                {photo.type === 'video' && (
                  <View style={styles.videoBadge}>
                    <Ionicons name="play-circle" size={32} color={COLORS.background} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  selectionInfo: {
    flex: 1,
  },
  selectionText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.background,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  selectionButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  selectionButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.background,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actionBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  actionButton: {
    flex: 1,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ITEM_SPACING,
  },
  photoItem: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  selectionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: SPACING.xs,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.background,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumBadge: {
    position: 'absolute',
    bottom: SPACING.xs,
    left: SPACING.xs,
    right: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    gap: 4,
  },
  albumBadgeText: {
    flex: 1,
    fontSize: FONT_SIZES.xs,
    color: COLORS.background,
    fontWeight: '600',
  },
  videoBadge: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -16 }, { translateY: -16 }],
  },
});
