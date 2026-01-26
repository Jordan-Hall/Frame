import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MediaItem, Reaction } from '../types';
import { COLORS, FONT_SIZES, SPACING, BORDER_RADIUS, REACTION_EMOJIS } from '../constants';

interface PhotoInfoOverlayProps {
  media: MediaItem | null;
  visible: boolean;
  onClose: () => void;
  onToggleFavorite: () => void;
  onHide: () => void;
  onAddReaction: (emoji: string) => void;
  onDeleteReaction: (reactionId: string) => void;
  onEditMetadata?: () => void;
  currentUserId?: string;
}

export function PhotoInfoOverlay({
  media,
  visible,
  onClose,
  onToggleFavorite,
  onHide,
  onAddReaction,
  onDeleteReaction,
  onEditMetadata,
  currentUserId,
}: PhotoInfoOverlayProps) {
  if (!visible || !media) {
    return null;
  }

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const getImportSourceLabel = (source?: string): string => {
    switch (source) {
      case 'google_photos':
        return 'Google Photos';
      case 'dropbox':
        return 'Dropbox';
      case 'received':
        return 'Received';
      default:
        return 'Local';
    }
  };

  const userReaction = media.reactions.find(r => r.userId === currentUserId);

  return (
    <View style={styles.overlay}>
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />

      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Photo Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Caption */}
          {media.caption && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Caption</Text>
              <Text style={styles.caption}>{media.caption}</Text>
            </View>
          )}

          {/* Sender info */}
          {media.senderName && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>From</Text>
              <View style={styles.senderRow}>
                <View style={[styles.avatar, { backgroundColor: getAvatarColor(media.senderId) }]}>
                  <Text style={styles.avatarText}>{media.senderName.charAt(0).toUpperCase()}</Text>
                </View>
                <View>
                  <Text style={styles.senderName}>{media.senderName}</Text>
                  {media.receivedAt && (
                    <Text style={styles.receivedDate}>{formatDate(media.receivedAt)}</Text>
                  )}
                </View>
              </View>
            </View>
          )}

          {/* Reactions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reactions</Text>
            <View style={styles.reactionsContainer}>
              {REACTION_EMOJIS.map((emoji) => {
                const count = media.reactions.filter(r => r.emoji === emoji).length;
                const isSelected = userReaction?.emoji === emoji;
                return (
                  <TouchableOpacity
                    key={emoji}
                    style={[styles.reactionButton, isSelected && styles.reactionSelected]}
                    onPress={() => {
                      if (isSelected && userReaction) {
                        onDeleteReaction(userReaction.id);
                      } else {
                        onAddReaction(emoji);
                      }
                    }}
                  >
                    <Text style={styles.reactionEmoji}>{emoji}</Text>
                    {count > 0 && <Text style={styles.reactionCount}>{count}</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
            {media.reactions.length > 0 && (
              <View style={styles.reactionsList}>
                {media.reactions.map((reaction) => (
                  <Text key={reaction.id} style={styles.reactionItem}>
                    {reaction.emoji} {reaction.userName}
                  </Text>
                ))}
              </View>
            )}
          </View>

          {/* Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Details</Text>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Type</Text>
              <Text style={styles.detailValue}>
                {media.type === 'video' ? 'Video' : 'Photo'}
              </Text>
            </View>
            {media.width && media.height && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Size</Text>
                <Text style={styles.detailValue}>{media.width} × {media.height}</Text>
              </View>
            )}
            {media.type === 'video' && media.duration && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Duration</Text>
                <Text style={styles.detailValue}>{formatDuration(media.duration)}</Text>
              </View>
            )}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Added</Text>
              <Text style={styles.detailValue}>{formatDate(media.createdAt)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Source</Text>
              <Text style={styles.detailValue}>{getImportSourceLabel(media.importSource)}</Text>
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionButton} onPress={onToggleFavorite}>
              <Ionicons
                name={media.isFavorite ? 'heart' : 'heart-outline'}
                size={24}
                color={media.isFavorite ? COLORS.heart : COLORS.text}
              />
              <Text style={styles.actionText}>
                {media.isFavorite ? 'Unfavorite' : 'Favorite'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={onHide}>
              <Ionicons
                name={media.isHidden ? 'eye' : 'eye-off'}
                size={24}
                color={COLORS.text}
              />
              <Text style={styles.actionText}>
                {media.isHidden ? 'Unhide' : 'Hide'}
              </Text>
            </TouchableOpacity>

            {onEditMetadata && (
              <TouchableOpacity style={styles.actionButton} onPress={onEditMetadata}>
                <Ionicons
                  name="create-outline"
                  size={24}
                  color={COLORS.text}
                />
                <Text style={styles.actionText}>Edit Info</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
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

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 100,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    backgroundColor: COLORS.cardBackground,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  closeButton: {
    padding: SPACING.sm,
  },
  content: {
    padding: SPACING.md,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  caption: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    lineHeight: 22,
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  senderName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  receivedDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  reactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.round,
    gap: SPACING.xs,
  },
  reactionSelected: {
    backgroundColor: COLORS.primary,
  },
  reactionEmoji: {
    fontSize: FONT_SIZES.xl,
  },
  reactionCount: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '600',
  },
  reactionsList: {
    marginTop: SPACING.sm,
  },
  reactionItem: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionButton: {
    alignItems: 'center',
    gap: SPACING.xs,
  },
  actionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
});
