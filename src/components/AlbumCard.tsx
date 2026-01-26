import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Album } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';

interface AlbumCardProps {
  album: Album;
  onPress: () => void;
  onPlayPress?: () => void;
  onMenuPress?: () => void;
  isSelected?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const { width } = Dimensions.get('window');

export function AlbumCard({
  album,
  onPress,
  onPlayPress,
  onMenuPress,
  isSelected = false,
  size = 'medium',
}: AlbumCardProps) {
  const cardSize = size === 'small' ? 120 : size === 'medium' ? 160 : 200;

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { width: cardSize },
        isSelected && styles.selected,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.imageContainer, { height: cardSize }]}>
        {album.coverPhoto ? (
          <Image
            source={{ uri: album.coverPhoto }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="images-outline" size={40} color={COLORS.textMuted} />
          </View>
        )}
        {onPlayPress && (
          <TouchableOpacity
            style={styles.playButton}
            onPress={(e) => {
              e.stopPropagation?.();
              onPlayPress();
            }}
          >
            <Ionicons name="play" size={24} color={COLORS.text} />
          </TouchableOpacity>
        )}
        {onMenuPress && (
          <TouchableOpacity
            style={styles.menuButton}
            onPress={(e) => {
              e.stopPropagation?.();
              onMenuPress();
            }}
          >
            <Ionicons name="ellipsis-vertical" size={20} color={COLORS.text} />
          </TouchableOpacity>
        )}
        <View style={styles.photoCount}>
          <Ionicons name="image" size={12} color={COLORS.text} />
          <Text style={styles.photoCountText}>{album.photos.length}</Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {album.name}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.cardBackground,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selected: {
    borderColor: COLORS.primary,
  },
  imageContainer: {
    width: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuButton: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCount: {
    position: 'absolute',
    bottom: SPACING.sm,
    right: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.overlay,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  photoCountText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  info: {
    padding: SPACING.sm,
  },
  name: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
});
