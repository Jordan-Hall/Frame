import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card, EmptyState } from '../components';

interface ConnectionHistoryItem {
  id: string;
  deviceName: string;
  deviceId: string;
  type: 'wifi' | 'bluetooth';
  connectedAt: number;
  disconnectedAt?: number;
  photosReceived: number;
  lastActiveAt: number;
}

export function ConnectionHistoryScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { connectedDevices, albums } = useAppStore();

  const connectionHistory = useMemo(() => {
    const history: ConnectionHistoryItem[] = [];

    // Add currently connected devices
    connectedDevices.forEach((device) => {
      const photosReceived = albums
        .flatMap((a) => a.photos)
        .filter((p) => p.senderId === device.id).length;

      history.push({
        id: device.id,
        deviceName: device.name,
        deviceId: device.id,
        type: device.type,
        connectedAt: device.connectedAt,
        photosReceived,
        lastActiveAt: device.lastActiveAt || device.connectedAt,
      });
    });

    // Sort by last active (most recent first)
    return history.sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }, [connectedDevices, albums]);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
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
    return date.toLocaleDateString();
  };

  const formatConnectionTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const getConnectionDuration = (connectedAt: number, disconnectedAt?: number) => {
    const endTime = disconnectedAt || Date.now();
    const duration = endTime - connectedAt;

    const hours = Math.floor(duration / (60 * 60 * 1000));
    const minutes = Math.floor((duration % (60 * 60 * 1000)) / (60 * 1000));

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const renderConnectionItem = (item: ConnectionHistoryItem) => (
    <Card key={item.id} style={styles.connectionCard}>
      <View style={styles.connectionHeader}>
        <View style={[styles.connectionIcon, { backgroundColor: colors.primary + '20' }]}>
          <Ionicons
            name={item.type === 'wifi' ? 'wifi' : 'bluetooth'}
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.connectionInfo}>
          <Text style={styles.deviceName}>{item.deviceName}</Text>
          <Text style={styles.deviceId}>{item.deviceId}</Text>
        </View>
        {!item.disconnectedAt && (
          <View style={styles.activeIndicator}>
            <View style={styles.activeDot} />
            <Text style={styles.activeText}>Active</Text>
          </View>
        )}
      </View>

      <View style={styles.connectionStats}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Photos Received</Text>
          <Text style={styles.statValue}>{item.photosReceived}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Last Active</Text>
          <Text style={styles.statValue}>{formatDate(item.lastActiveAt)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Duration</Text>
          <Text style={styles.statValue}>
            {getConnectionDuration(item.connectedAt, item.disconnectedAt)}
          </Text>
        </View>
      </View>

      <View style={styles.connectionDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            Connected {formatConnectionTime(item.connectedAt)}
          </Text>
        </View>
        {item.disconnectedAt && (
          <View style={styles.detailRow}>
            <Ionicons name="close-circle-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>
              Disconnected {formatConnectionTime(item.disconnectedAt)}
            </Text>
          </View>
        )}
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <Header title="Connection History" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {connectionHistory.length === 0 ? (
          <EmptyState
            icon="link-outline"
            title="No Connections Yet"
            message="When you connect with other devices, they'll appear here."
          />
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>Connection History</Text>
              <Text style={styles.subtitle}>
                {connectionHistory.length} connection{connectionHistory.length !== 1 ? 's' : ''}
              </Text>
            </View>

            {connectionHistory.map((item) => renderConnectionItem(item))}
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
    title: {
      fontSize: FONT_SIZES.xxl,
      fontWeight: '700',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    subtitle: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
    },
    connectionCard: {
      marginBottom: SPACING.md,
    },
    connectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: SPACING.md,
    },
    connectionIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    connectionInfo: {
      flex: 1,
      marginLeft: SPACING.md,
    },
    deviceName: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 2,
    },
    deviceId: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
    },
    activeIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.success + '20',
      paddingHorizontal: SPACING.sm,
      paddingVertical: 4,
      borderRadius: BORDER_RADIUS.sm,
    },
    activeDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.success,
      marginRight: 4,
    },
    activeText: {
      fontSize: FONT_SIZES.xs,
      fontWeight: '600',
      color: colors.success,
    },
    connectionStats: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.border,
      paddingVertical: SPACING.md,
      marginBottom: SPACING.md,
    },
    stat: {
      flex: 1,
      alignItems: 'center',
    },
    statLabel: {
      fontSize: FONT_SIZES.xs,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    statValue: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '700',
      color: colors.text,
    },
    connectionDetails: {
      gap: SPACING.xs,
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
    },
    detailText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
    },
  });
