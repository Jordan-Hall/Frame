import React from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MediaItem } from '../types';
import { COLORS, SPACING, BORDER_RADIUS } from '../constants';

interface PhotoGridProps {
  photos: MediaItem[];
  onPhotoPress?: (photo: MediaItem, index: number) => void;
  onPhotoLongPress?: (photo: MediaItem, index: number) => void;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (selectedIds: Set<string>) => void;
  numColumns?: number;
}

const { width } = Dimensions.get('window');

export function PhotoGrid({
  photos,
  onPhotoPress,
  onPhotoLongPress,
  selectable = false,
  selectedIds = new Set(),
  onSelectionChange,
  numColumns = 3,
}: PhotoGridProps) {
  const photoSize = (width - SPACING.md * 2 - SPACING.sm * (numColumns - 1)) / numColumns;

  const handlePress = (photo: MediaItem, index: number) => {
    if (selectable && onSelectionChange) {
      const newSelection = new Set(selectedIds);
      if (newSelection.has(photo.id)) {
        newSelection.delete(photo.id);
      } else {
        newSelection.add(photo.id);
      }
      onSelectionChange(newSelection);
    } else if (onPhotoPress) {
      onPhotoPress(photo, index);
    }
  };

  const renderPhoto = ({ item, index }: { item: MediaItem; index: number }) => {
    const isSelected = selectedIds.has(item.id);
    const isVideo = item.type === 'video';
    const imageUri = isVideo && item.thumbnailUri ? item.thumbnailUri : item.uri;

    return (
      <TouchableOpacity
        style={[
          styles.photoContainer,
          { width: photoSize, height: photoSize },
          isSelected && styles.selected,
        ]}
        onPress={() => handlePress(item, index)}
        onLongPress={() => onPhotoLongPress?.(item, index)}
        activeOpacity={0.7}
      >
        <Image
          source={{ uri: imageUri }}
          style={styles.photo}
          resizeMode="cover"
        />
        {isVideo && (
          <View style={styles.videoIndicator}>
            <Ionicons name="play-circle" size={24} color={COLORS.text} />
          </View>
        )}
        {selectable && (
          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
            {isSelected && (
              <Ionicons name="checkmark" size={16} color={COLORS.text} />
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={photos}
      renderItem={renderPhoto}
      keyExtractor={(item) => item.id}
      numColumns={numColumns}
      contentContainerStyle={styles.container}
      columnWrapperStyle={styles.row}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
  },
  row: {
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  photoContainer: {
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  selected: {
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  checkbox: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.text,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  videoIndicator: {
    position: 'absolute',
    bottom: SPACING.sm,
    left: SPACING.sm,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
  },
});
