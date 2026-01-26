import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { CaptionPosition, MediaItem } from '../types';
import { COLORS, FONT_SIZES, SPACING } from '../constants';

interface CaptionOverlayProps {
  // Standard mode (with MediaItem)
  media?: MediaItem | null;
  position?: CaptionPosition;
  size?: 'small' | 'medium' | 'large';
  showSender?: boolean;
  // Widget mode props (direct values)
  caption?: string;
  senderName?: string;
  textColor?: string;
  fontSize?: number;
}

export function CaptionOverlay({ 
  media, 
  position, 
  size = 'medium', 
  showSender = true,
  // Widget mode props
  caption: directCaption,
  senderName: directSenderName,
  textColor,
  fontSize: directFontSize,
}: CaptionOverlayProps) {
  // Determine if we're in widget mode (no position means widget mode)
  const isWidgetMode = !position;
  
  // Get caption and sender from either media object or direct props
  const caption = directCaption || media?.caption;
  const senderName = directSenderName || media?.senderName;
  const senderId = media?.senderId;
  const receivedAt = media?.receivedAt;

  if (!isWidgetMode && position === 'hidden') {
    return null;
  }

  const hasCaption = caption && caption.trim().length > 0;
  const hasSender = showSender && senderName;

  if (!hasCaption && !hasSender) {
    return null;
  }

  const positionStyle = position === 'top' ? styles.top : styles.bottom;
  const fontSize = directFontSize || getFontSize(size);

  const captionStyle = [
    styles.caption, 
    { fontSize },
    textColor && { color: textColor },
  ];

  if (isWidgetMode) {
    return (
      <View style={styles.widgetContainer}>
        {hasCaption && (
          <Text style={captionStyle} numberOfLines={3}>
            {caption}
          </Text>
        )}
        {hasSender && (
          <View style={styles.senderRow}>
            <View style={[styles.senderDot, { backgroundColor: getAvatarColor(senderId) }]} />
            <Text style={[styles.senderName, textColor && { color: textColor }]}>
              From {senderName}
            </Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, positionStyle]}>
      <View style={styles.contentWrapper}>
        {hasCaption && (
          <Text style={captionStyle} numberOfLines={3}>
            {caption}
          </Text>
        )}
        {hasSender && (
          <View style={styles.senderRow}>
            <View style={[styles.senderDot, { backgroundColor: getAvatarColor(senderId) }]} />
            <Text style={styles.senderName}>
              From {senderName}
              {receivedAt && ` • ${formatRelativeTime(receivedAt)}`}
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
  widgetContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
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
    textAlign: 'center',
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
    justifyContent: 'center',
  },
  senderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  senderName: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
});
