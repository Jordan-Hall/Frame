import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, ConnectedDevice } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, EmptyState, TVFocusable } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Generate avatar color from device name
function getAvatarColor(name: string): string {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  ];
  const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[index % colors.length];
}

// Get initials from device name
function getInitials(name: string): string {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Format relative time
function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function FriendsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { isTV } = useTVDetection();
  const {
    connectedDevices,
    removeConnectedDevice,
    pendingConnections,
  } = useAppStore();

  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);

  const handleRemoveFriend = (device: ConnectedDevice) => {
    Alert.alert(
      'Remove Friend',
      `Are you sure you want to remove ${device.name}? They will no longer be able to send photos to your frame.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeConnectedDevice(device.id),
        },
      ]
    );
  };

  const handleDevicePress = (device: ConnectedDevice) => {
    if (isTV) {
      setSelectedDevice(selectedDevice === device.id ? null : device.id);
    }
  };

  const renderDevice = ({ item }: { item: ConnectedDevice }) => {
    const isSelected = selectedDevice === item.id;
    const avatarColor = item.avatarColor || getAvatarColor(item.name);
    const isOnline = item.lastActiveAt && Date.now() - item.lastActiveAt < 5 * 60 * 1000;

    return (
      <TVFocusable
        onPress={() => handleDevicePress(item)}
        style={StyleSheet.flatten(isSelected ? [styles.deviceCard, styles.deviceCardSelected] : [styles.deviceCard])}
      >
        <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
          <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
          {isOnline && <View style={styles.onlineIndicator} />}
        </View>

        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{item.name}</Text>
          <Text style={styles.deviceMeta}>
            {item.photoCount || 0} photos sent
          </Text>
          {item.lastActiveAt && (
            <Text style={styles.deviceMeta}>
              Last active: {formatRelativeTime(item.lastActiveAt)}
            </Text>
          )}
        </View>

        <View style={styles.deviceActions}>
          <View style={[styles.connectionType, { backgroundColor: item.type === 'wifi' ? COLORS.success : COLORS.primary }]}>
            <Ionicons
              name={item.type === 'wifi' ? 'wifi' : 'bluetooth'}
              size={14}
              color={COLORS.text}
            />
          </View>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleRemoveFriend(item)}
          >
            <Ionicons name="person-remove-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </TVFocusable>
    );
  };

  const renderPendingConnection = ({ item }: { item: typeof pendingConnections[0] }) => {
    return (
      <View style={styles.pendingCard}>
        <View style={[styles.avatar, { backgroundColor: getAvatarColor(item.deviceName) }]}>
          <Text style={styles.avatarText}>{getInitials(item.deviceName)}</Text>
        </View>
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{item.deviceName}</Text>
          <Text style={styles.pendingText}>Pending approval</Text>
        </View>
        <Ionicons name="time-outline" size={24} color={COLORS.warning} />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Friends"
        onBackPress={() => navigation.goBack()}
        rightAction={{
          icon: 'person-add',
          onPress: () => navigation.navigate('InviteCode'),
        }}
      />

      {connectedDevices.length === 0 && pendingConnections.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No Friends Yet"
          message="Share your invite code to let friends and family send photos to your frame."
          actionLabel="Get Invite Code"
          onAction={() => navigation.navigate('InviteCode')}
        />
      ) : (
        <FlatList
          data={connectedDevices}
          renderItem={renderDevice}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            pendingConnections.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Pending Requests ({pendingConnections.length})
                </Text>
                {pendingConnections.map((connection) => (
                  <View key={connection.id}>
                    {renderPendingConnection({ item: connection })}
                  </View>
                ))}
                <TouchableOpacity
                  style={styles.viewAllButton}
                  onPress={() => navigation.navigate('ConnectionRequests')}
                >
                  <Text style={styles.viewAllText}>Manage Requests</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            ) : null
          }
          ListFooterComponent={
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {connectedDevices.length} friend{connectedDevices.length !== 1 ? 's' : ''} connected
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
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
    marginBottom: SPACING.sm,
  },
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  deviceCardSelected: {
    borderColor: COLORS.primary,
  },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.cardBackground,
  },
  deviceInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  deviceName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  deviceMeta: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pendingText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.warning,
    marginTop: 2,
  },
  deviceActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  connectionType: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButton: {
    padding: SPACING.sm,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '20',
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.sm,
  },
  viewAllText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    marginRight: SPACING.xs,
  },
  footer: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  footerText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});
