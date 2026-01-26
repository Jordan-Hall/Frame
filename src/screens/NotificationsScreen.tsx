import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, FrameNotification } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card, EmptyState, Button } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function NotificationsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { notifications, markNotificationRead, clearNotifications } = useAppStore();

  const sortedNotifications = useMemo(() => {
    return [...notifications].sort((a, b) => b.createdAt - a.createdAt);
  }, [notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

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

  const getNotificationIcon = (type: FrameNotification['type']) => {
    switch (type) {
      case 'new_photo':
        return 'image';
      case 'new_connection':
        return 'link';
      case 'reaction':
        return 'heart';
      case 'live_message':
        return 'chatbubble';
      case 'system':
        return 'information-circle';
      default:
        return 'notifications';
    }
  };

  const getNotificationColor = (type: FrameNotification['type']) => {
    switch (type) {
      case 'new_photo':
        return '#FF6B9D';
      case 'new_connection':
        return '#4ECDC4';
      case 'reaction':
        return '#E74C3C';
      case 'live_message':
        return '#FFD93D';
      case 'system':
        return colors.primary;
      default:
        return colors.textSecondary;
    }
  };

  const handleNotificationPress = (notification: FrameNotification) => {
    // Mark as read
    if (!notification.read) {
      markNotificationRead(notification.id);
    }

    // Navigate based on notification type
    if (notification.mediaId) {
      // Find the album containing this media
      const { albums } = useAppStore.getState();
      const album = albums.find((a) => a.photos.some((p) => p.id === notification.mediaId));
      if (album) {
        navigation.navigate('MediaDetail', {
          albumId: album.id,
          mediaId: notification.mediaId,
        });
      }
    } else if (notification.type === 'new_connection') {
      navigation.navigate('Friends');
    } else if (notification.type === 'live_message') {
      navigation.navigate('SendMessage');
    }
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Notifications',
      'Are you sure you want to clear all notifications?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => clearNotifications(),
        },
      ]
    );
  };

  const renderNotification = (notification: FrameNotification) => (
    <TouchableOpacity
      key={notification.id}
      style={[styles.notificationCard, !notification.read && styles.notificationUnread]}
      onPress={() => handleNotificationPress(notification)}
    >
      <View
        style={[
          styles.notificationIcon,
          { backgroundColor: getNotificationColor(notification.type) + '20' },
        ]}
      >
        <Ionicons
          name={getNotificationIcon(notification.type)}
          size={24}
          color={getNotificationColor(notification.type)}
        />
      </View>

      <View style={styles.notificationContent}>
        <View style={styles.notificationHeader}>
          <Text style={styles.notificationTitle}>{notification.title}</Text>
          {!notification.read && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.notificationMessage}>{notification.message}</Text>
        <Text style={styles.notificationTime}>{formatTime(notification.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Header
        title="Notifications"
        onBackPress={() => navigation.goBack()}
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : undefined}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {notifications.length === 0 ? (
          <EmptyState
            icon="notifications-outline"
            title="No Notifications"
            message="You'll see notifications here when you receive photos, connections, or reactions."
          />
        ) : (
          <>
            {notifications.length > 0 && (
              <View style={styles.actionBar}>
                <Button
                  title="Clear All"
                  onPress={handleClearAll}
                  variant="secondary"
                  icon={<Ionicons name="trash-outline" size={18} color={colors.text} />}
                />
              </View>
            )}

            {sortedNotifications.map((notification) => renderNotification(notification))}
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
    actionBar: {
      marginBottom: SPACING.md,
    },
    notificationCard: {
      flexDirection: 'row',
      backgroundColor: colors.cardBackground,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.sm,
      borderLeftWidth: 3,
      borderLeftColor: 'transparent',
    },
    notificationUnread: {
      borderLeftColor: colors.primary,
      backgroundColor: colors.primary + '10',
    },
    notificationIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: SPACING.md,
    },
    notificationContent: {
      flex: 1,
    },
    notificationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    notificationTitle: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
      flex: 1,
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      marginLeft: SPACING.xs,
    },
    notificationMessage: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginBottom: 4,
      lineHeight: 18,
    },
    notificationTime: {
      fontSize: FONT_SIZES.xs,
      color: colors.textMuted,
    },
  });
