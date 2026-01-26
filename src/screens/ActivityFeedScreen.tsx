import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, MediaItem } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, EmptyState } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ActivityItem {
  id: string;
  type: 'photo_added' | 'album_created' | 'photo_received' | 'reaction_added' | 'photo_favorited';
  timestamp: number;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  photo?: MediaItem;
  albumId?: string;
}

export function ActivityFeedScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { albums } = useAppStore();

  const activities = useMemo(() => {
    const items: ActivityItem[] = [];

    // Get all albums (excluding trashed)
    const activeAlbums = albums.filter((a) => !a.isTrashed);

    // Album created events
    activeAlbums.forEach((album) => {
      items.push({
        id: `album-${album.id}`,
        type: 'album_created',
        timestamp: album.createdAt,
        title: 'Album Created',
        description: `Created "${album.name}"`,
        icon: 'albums',
        iconColor: '#6C63FF',
        albumId: album.id,
      });
    });

    // Photo events
    activeAlbums.forEach((album) => {
      album.photos.forEach((photo) => {
        if (photo.isHidden) return;

        // Photo added
        items.push({
          id: `photo-added-${photo.id}`,
          type: 'photo_added',
          timestamp: photo.createdAt,
          title: 'Photo Added',
          description: `Added to "${album.name}"`,
          icon: 'image',
          iconColor: '#FF6B9D',
          photo,
          albumId: album.id,
        });

        // Photo received from others
        if (photo.senderName) {
          items.push({
            id: `photo-received-${photo.id}`,
            type: 'photo_received',
            timestamp: photo.receivedAt || photo.createdAt,
            title: 'Photo Received',
            description: `From ${photo.senderName}`,
            icon: 'download',
            iconColor: '#4ECDC4',
            photo,
            albumId: album.id,
          });
        }

        // Favorites
        if (photo.isFavorite) {
          items.push({
            id: `favorite-${photo.id}`,
            type: 'photo_favorited',
            timestamp: photo.createdAt,
            title: 'Photo Favorited',
            description: `In "${album.name}"`,
            icon: 'heart',
            iconColor: '#E74C3C',
            photo,
            albumId: album.id,
          });
        }

        // Reactions
        photo.reactions.forEach((reaction) => {
          items.push({
            id: `reaction-${reaction.id}`,
            type: 'reaction_added',
            timestamp: reaction.createdAt,
            title: 'Reaction Added',
            description: `${reaction.userName} reacted ${reaction.emoji}`,
            icon: 'happy',
            iconColor: '#F39C12',
            photo,
            albumId: album.id,
          });
        });
      });
    });

    // Sort by timestamp (most recent first)
    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 100); // Limit to 100 items
  }, [albums]);

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;

    // Less than 1 minute
    if (diff < 60 * 1000) {
      return 'Just now';
    }

    // Less than 1 hour
    if (diff < 60 * 60 * 1000) {
      const minutes = Math.floor(diff / (60 * 1000));
      return `${minutes}m ago`;
    }

    // Less than 1 day
    if (diff < 24 * 60 * 60 * 1000) {
      const hours = Math.floor(diff / (60 * 60 * 1000));
      return `${hours}h ago`;
    }

    // Less than 7 days
    if (diff < 7 * 24 * 60 * 60 * 1000) {
      const days = Math.floor(diff / (24 * 60 * 60 * 1000));
      return `${days}d ago`;
    }

    // Older - show date
    return new Date(timestamp).toLocaleDateString();
  };

  const handleActivityPress = (activity: ActivityItem) => {
    if (activity.photo && activity.albumId) {
      navigation.navigate('MediaDetail', {
        albumId: activity.albumId,
        mediaId: activity.photo.id,
      });
    } else if (activity.albumId) {
      navigation.navigate('AlbumDetail', { albumId: activity.albumId });
    }
  };

  const renderActivity = (activity: ActivityItem) => (
    <TouchableOpacity
      key={activity.id}
      style={styles.activityCard}
      onPress={() => handleActivityPress(activity)}
    >
      <View style={[styles.activityIcon, { backgroundColor: activity.iconColor + '20' }]}>
        <Ionicons name={activity.icon} size={24} color={activity.iconColor} />
      </View>

      <View style={styles.activityContent}>
        <Text style={styles.activityTitle}>{activity.title}</Text>
        <Text style={styles.activityDescription}>{activity.description}</Text>
        <Text style={styles.activityTime}>{formatTime(activity.timestamp)}</Text>
      </View>

      {activity.photo && (
        <Image
          source={{ uri: activity.photo.thumbnailUri || activity.photo.uri }}
          style={styles.activityThumbnail}
        />
      )}
    </TouchableOpacity>
  );

  // Group activities by date
  const groupedActivities = useMemo(() => {
    const groups = new Map<string, ActivityItem[]>();

    activities.forEach((activity) => {
      const date = new Date(activity.timestamp);
      const dateKey = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey)!.push(activity);
    });

    return Array.from(groups.entries());
  }, [activities]);

  return (
    <View style={styles.container}>
      <Header title="Activity" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {activities.length === 0 ? (
          <EmptyState
            icon="pulse-outline"
            title="No Activity Yet"
            message="Your recent activity will appear here as you use the app."
          />
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Recent Activity</Text>
              <Text style={styles.headerSubtitle}>{activities.length} events</Text>
            </View>

            {groupedActivities.map(([date, items]) => (
              <View key={date} style={styles.dateGroup}>
                <Text style={styles.dateLabel}>{date}</Text>
                {items.map((activity) => renderActivity(activity))}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) =>
  StyleSheet.create({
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
    header: {
      marginBottom: SPACING.lg,
    },
    headerTitle: {
      fontSize: FONT_SIZES.xxl,
      fontWeight: '700',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    headerSubtitle: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
    },
    dateGroup: {
      marginBottom: SPACING.lg,
    },
    dateLabel: {
      fontSize: FONT_SIZES.sm,
      fontWeight: '600',
      color: colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: SPACING.sm,
    },
    activityCard: {
      flexDirection: 'row',
      backgroundColor: colors.cardBackground,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.sm,
      alignItems: 'center',
    },
    activityIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: SPACING.md,
    },
    activityContent: {
      flex: 1,
    },
    activityTitle: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 2,
    },
    activityDescription: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    activityTime: {
      fontSize: FONT_SIZES.xs,
      color: colors.textMuted,
    },
    activityThumbnail: {
      width: 56,
      height: 56,
      borderRadius: BORDER_RADIUS.sm,
      marginLeft: SPACING.md,
    },
  });
