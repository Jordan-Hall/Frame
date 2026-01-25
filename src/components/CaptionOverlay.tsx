import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { CaptionPosition, MediaItem } from '../types';
import { COLORS, FONT_SIZES, SPACING } from '../constants';

interface CaptionOverlayProps {
  media: MediaItem | null;
  position: CaptionPosition;
  size: 'small' | 'medium' | 'large';
  showSender?: boolean;
}

export function CaptionOverlay({ media, position, size, showSender = true }: CaptionOverlayProps) {
  if (!media || position === 'hidden') {
    return null;
  }

  const hasCaption = media.caption && media.caption.trim().length > 0;
  const hasSender = showSender && media.senderName;

  if (!hasCaption && !hasSender) {
    return null;
  }

  const positionStyle = position === 'top' ? styles.top : styles.bottom;
  const fontSize = getFontSize(size);

  return (
    <View style={[styles.container, positionStyle]}>
      <View style={styles.contentWrapper}>
        {hasCaption && (
          <Text style={[styles.caption, { fontSize }]} numberOfLines={3}>
            {media.caption}
          </Text>
        )}
        {hasSender && (
          <View style={styles.senderRow}>
            <View style={[styles.senderDot, { backgroundColor: getAvatarColor(media.senderId) }]} />
            <Text style={styles.senderName}>
              From {media.senderName}
              {media.receivedAt && ` • ${formatRelativeTime(media.receivedAt)}`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function getFontSize(size: 'small' | 'medium' | 'large'): number {
  switch (size) {
    case 'small':
      return FONT_SIZES.md;
    case 'medium':
      return FONT_SIZES.lg;
    case 'large':
      return FONT_SIZES.xl;
  }
}

function getAvatarColor(senderId?: string): string {
  if (!senderId) return COLORS.primary;
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  ];
  const index = senderId.charCodeAt(0) % colors.length;
  return colors[index];
}

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  top: {
    top: 0,
    paddingTop: SPACING.xxl,
  },
  bottom: {
    bottom: 0,
    paddingBottom: SPACING.xxl,
  },
  contentWrapper: {
    backgroundColor: COLORS.overlayLight,
    padding: SPACING.md,
    borderRadius: SPACING.md,
  },
  caption: {
    color: COLORS.text,
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  senderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  senderName: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});
