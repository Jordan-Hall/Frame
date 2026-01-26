import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card, EmptyState } from '../components';
import { ConnectionHistoryRecord, TrustedDevice, BlockedDevice } from '../types';

type TabType = 'history' | 'trusted' | 'blocked';

export function ConnectionHistoryScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [activeTab, setActiveTab] = useState<TabType>('history');
  
  const {
    connectionHistory,
    trustedDevices,
    blockedDevices,
    clearConnectionHistory,
    removeTrustedDevice,
    removeBlockedDevice,
    addTrustedDevice,
    addBlockedDevice,
  } = useAppStore();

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

  const formatDuration = (ms: number) => {
    const hours = Math.floor(ms / (60 * 60 * 1000));
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getActionIcon = (action: ConnectionHistoryRecord['action']) => {
    switch (action) {
      case 'approved':
      case 'auto_approved':
        return 'checkmark-circle';
      case 'rejected':
      case 'auto_rejected':
        return 'close-circle';
      case 'expired':
        return 'time';
      case 'disconnected':
        return 'log-out';
      default:
        return 'help-circle';
    }
  };

  const getActionColor = (action: ConnectionHistoryRecord['action']) => {
    switch (action) {
      case 'approved':
      case 'auto_approved':
        return colors.success;
      case 'rejected':
      case 'auto_rejected':
        return colors.error;
      case 'expired':
        return colors.warning;
      case 'disconnected':
        return colors.textSecondary;
      default:
        return colors.textMuted;
    }
  };

  const getActionText = (action: ConnectionHistoryRecord['action']) => {
    switch (action) {
      case 'approved':
        return 'Approved';
      case 'auto_approved':
        return 'Auto-Approved (Trusted)';
      case 'rejected':
        return 'Rejected';
      case 'auto_rejected':
        return 'Auto-Rejected (Blocked)';
      case 'expired':
        return 'Expired';
      case 'disconnected':
        return 'Disconnected';
      default:
        return 'Unknown';
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all connection history? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: clearConnectionHistory,
        },
      ]
    );
  };

  const handleRemoveTrusted = (device: TrustedDevice) => {
    Alert.alert(
      'Remove Trusted Device',
      `Are you sure you want to remove "${device.deviceName}" from trusted devices? Future connections will require manual approval.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeTrustedDevice(device.deviceId),
        },
      ]
    );
  };

  const handleRemoveBlocked = (device: BlockedDevice) => {
    Alert.alert(
      'Unblock Device',
      `Are you sure you want to unblock "${device.deviceName}"? This device will be able to request connections again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unblock',
          onPress: () => removeBlockedDevice(device.deviceId),
        },
      ]
    );
  };

  const handleBlockFromHistory = (record: ConnectionHistoryRecord) => {
    Alert.alert(
      'Block Device',
      `Block "${record.deviceName}"? This device will be automatically rejected in the future.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () => addBlockedDevice(record.deviceId, record.deviceName, 'Blocked from history'),
        },
      ]
    );
  };

  const handleTrustFromHistory = (record: ConnectionHistoryRecord) => {
    Alert.alert(
      'Trust Device',
      `Trust "${record.deviceName}"? This device will be automatically approved in the future.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Trust',
          onPress: () => addTrustedDevice(record.deviceId, record.deviceName),
        },
      ]
    );
  };

  const renderHistoryItem = (item: ConnectionHistoryRecord) => (
    <Card key={item.id} style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <View style={[styles.actionIcon, { backgroundColor: getActionColor(item.action) + '20' }]}>
          <Ionicons
            name={getActionIcon(item.action)}
            size={20}
            color={getActionColor(item.action)}
          />
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.deviceName}>{item.deviceName}</Text>
          <Text style={styles.actionText}>{getActionText(item.action)}</Text>
        </View>
        <Text style={styles.timestamp}>{formatDate(item.timestamp)}</Text>
      </View>

      <View style={styles.itemDetails}>
        <View style={styles.detailRow}>
          <Ionicons
            name={item.type === 'wifi' ? 'wifi' : 'bluetooth'}
            size={14}
            color={colors.textSecondary}
          />
          <Text style={styles.detailText}>
            {item.type === 'wifi' ? 'WiFi' : 'Bluetooth'}
          </Text>
        </View>
        {item.photosReceived !== undefined && item.photosReceived > 0 && (
          <View style={styles.detailRow}>
            <Ionicons name="images" size={14} color={colors.textSecondary} />
            <Text style={styles.detailText}>{item.photosReceived} photos</Text>
          </View>
        )}
        {item.sessionDuration !== undefined && item.sessionDuration > 0 && (
          <View style={styles.detailRow}>
            <Ionicons name="time" size={14} color={colors.textSecondary} />
            <Text style={styles.detailText}>{formatDuration(item.sessionDuration)}</Text>
          </View>
        )}
      </View>

      <View style={styles.itemActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleTrustFromHistory(item)}
        >
          <Ionicons name="shield-checkmark" size={16} color={colors.success} />
          <Text style={[styles.actionButtonText, { color: colors.success }]}>Trust</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleBlockFromHistory(item)}
        >
          <Ionicons name="ban" size={16} color={colors.error} />
          <Text style={[styles.actionButtonText, { color: colors.error }]}>Block</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  const renderTrustedItem = (device: TrustedDevice) => (
    <Card key={device.deviceId} style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <View style={[styles.actionIcon, { backgroundColor: colors.success + '20' }]}>
          <Ionicons name="shield-checkmark" size={20} color={colors.success} />
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.deviceName}>{device.deviceName}</Text>
          <Text style={styles.actionText}>
            {device.addedBy === 'manual' ? 'Manually trusted' : 'Auto-trusted on approval'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => handleRemoveTrusted(device)}>
          <Ionicons name="close-circle" size={24} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <Text style={styles.timestampSmall}>Trusted {formatDate(device.trustedAt)}</Text>
    </Card>
  );

  const renderBlockedItem = (device: BlockedDevice) => (
    <Card key={device.deviceId} style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <View style={[styles.actionIcon, { backgroundColor: colors.error + '20' }]}>
          <Ionicons name="ban" size={20} color={colors.error} />
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.deviceName}>{device.deviceName}</Text>
          <Text style={styles.actionText}>{device.reason || 'Blocked by user'}</Text>
        </View>
        <TouchableOpacity onPress={() => handleRemoveBlocked(device)}>
          <Ionicons name="close-circle" size={24} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <Text style={styles.timestampSmall}>Blocked {formatDate(device.blockedAt)}</Text>
    </Card>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'history':
        if (connectionHistory.length === 0) {
          return (
            <EmptyState
              icon="time-outline"
              title="No Connection History"
              message="Connection requests and their outcomes will appear here."
            />
          );
        }
        return (
          <>
            <View style={styles.listHeader}>
              <Text style={styles.listCount}>
                {connectionHistory.length} record{connectionHistory.length !== 1 ? 's' : ''}
              </Text>
              <TouchableOpacity onPress={handleClearHistory}>
                <Text style={styles.clearButton}>Clear All</Text>
              </TouchableOpacity>
            </View>
            {connectionHistory.map(renderHistoryItem)}
          </>
        );

      case 'trusted':
        if (trustedDevices.length === 0) {
          return (
            <EmptyState
              icon="shield-checkmark-outline"
              title="No Trusted Devices"
              message="Devices you trust will be automatically approved when they connect."
            />
          );
        }
        return (
          <>
            <View style={styles.listHeader}>
              <Text style={styles.listCount}>
                {trustedDevices.length} device{trustedDevices.length !== 1 ? 's' : ''}
              </Text>
            </View>
            {trustedDevices.map(renderTrustedItem)}
          </>
        );

      case 'blocked':
        if (blockedDevices.length === 0) {
          return (
            <EmptyState
              icon="ban-outline"
              title="No Blocked Devices"
              message="Devices you block will be automatically rejected when they try to connect."
            />
          );
        }
        return (
          <>
            <View style={styles.listHeader}>
              <Text style={styles.listCount}>
                {blockedDevices.length} device{blockedDevices.length !== 1 ? 's' : ''}
              </Text>
            </View>
            {blockedDevices.map(renderBlockedItem)}
          </>
        );
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Connection History" onBackPress={() => navigation.goBack()} />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          <Ionicons
            name="time"
            size={18}
            color={activeTab === 'history' ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
            History
          </Text>
          {connectionHistory.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{connectionHistory.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'trusted' && styles.tabActive]}
          onPress={() => setActiveTab('trusted')}
        >
          <Ionicons
            name="shield-checkmark"
            size={18}
            color={activeTab === 'trusted' ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'trusted' && styles.tabTextActive]}>
            Trusted
          </Text>
          {trustedDevices.length > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.success }]}>
              <Text style={styles.badgeText}>{trustedDevices.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'blocked' && styles.tabActive]}
          onPress={() => setActiveTab('blocked')}
        >
          <Ionicons
            name="ban"
            size={18}
            color={activeTab === 'blocked' ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'blocked' && styles.tabTextActive]}>
            Blocked
          </Text>
          {blockedDevices.length > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.error }]}>
              <Text style={styles.badgeText}>{blockedDevices.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {renderTabContent()}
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
    tabContainer: {
      flexDirection: 'row',
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: SPACING.sm,
      paddingHorizontal: SPACING.sm,
      borderRadius: BORDER_RADIUS.md,
      gap: SPACING.xs,
    },
    tabActive: {
      backgroundColor: colors.primary + '20',
    },
    tabText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    tabTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
    badge: {
      backgroundColor: colors.primary,
      borderRadius: BORDER_RADIUS.round,
      paddingHorizontal: 6,
      paddingVertical: 2,
      minWidth: 20,
      alignItems: 'center',
    },
    badgeText: {
      fontSize: FONT_SIZES.xs,
      color: '#fff',
      fontWeight: '600',
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: SPACING.md,
      paddingBottom: SPACING.xxl,
    },
    listHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.md,
    },
    listCount: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
    },
    clearButton: {
      fontSize: FONT_SIZES.sm,
      color: colors.error,
      fontWeight: '600',
    },
    itemCard: {
      marginBottom: SPACING.sm,
    },
    itemHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemInfo: {
      flex: 1,
      marginLeft: SPACING.md,
    },
    deviceName: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
    },
    actionText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginTop: 2,
    },
    timestamp: {
      fontSize: FONT_SIZES.xs,
      color: colors.textMuted,
    },
    timestampSmall: {
      fontSize: FONT_SIZES.xs,
      color: colors.textMuted,
      marginTop: SPACING.sm,
      marginLeft: 52,
    },
    itemDetails: {
      flexDirection: 'row',
      marginTop: SPACING.sm,
      marginLeft: 52,
      gap: SPACING.md,
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    detailText: {
      fontSize: FONT_SIZES.xs,
      color: colors.textSecondary,
    },
    itemActions: {
      flexDirection: 'row',
      marginTop: SPACING.md,
      marginLeft: 52,
      gap: SPACING.md,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: SPACING.xs,
      paddingHorizontal: SPACING.sm,
      borderRadius: BORDER_RADIUS.sm,
      backgroundColor: colors.backgroundSecondary,
    },
    actionButtonText: {
      fontSize: FONT_SIZES.xs,
      fontWeight: '600',
    },
  });
