import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES } from '../constants';
import {
  Header,
  ConnectionRequest,
  Card,
  EmptyState,
  Button,
} from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function ConnectionRequestsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const {
    pendingConnections,
    connectedDevices,
    approveConnection,
    rejectConnection,
    removeConnectedDevice,
  } = useAppStore();

  const handleApprove = (connectionId: string, deviceName: string) => {
    Alert.alert(
      'Approve Connection',
      `Allow "${deviceName}" to connect and send photos to this device?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: () => approveConnection(connectionId),
        },
      ]
    );
  };

  const handleReject = (connectionId: string, deviceName: string) => {
    Alert.alert(
      'Reject Connection',
      `Reject connection request from "${deviceName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => rejectConnection(connectionId),
        },
      ]
    );
  };

  const handleDisconnect = (deviceId: string, deviceName: string) => {
    Alert.alert(
      'Disconnect Device',
      `Remove "${deviceName}" from connected devices?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: () => removeConnectedDevice(deviceId),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Connections"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Pending Requests */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Pending Requests</Text>
            {pendingConnections.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingConnections.length}</Text>
              </View>
            )}
          </View>

          {pendingConnections.length === 0 ? (
            <Card>
              <View style={styles.emptySection}>
                <Ionicons
                  name="hourglass-outline"
                  size={32}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>No pending requests</Text>
              </View>
            </Card>
          ) : (
            pendingConnections.map((connection) => (
              <ConnectionRequest
                key={connection.id}
                connection={connection}
                onApprove={() => handleApprove(connection.id, connection.deviceName)}
                onReject={() => handleReject(connection.id, connection.deviceName)}
              />
            ))
          )}
        </View>

        {/* Connected Devices */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connected Devices</Text>

          {connectedDevices.length === 0 ? (
            <Card>
              <View style={styles.emptySection}>
                <Ionicons
                  name="link-outline"
                  size={32}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>No connected devices</Text>
                <Text style={styles.emptySubtext}>
                  Other devices can connect to this Frame using the QR code or IP address
                </Text>
              </View>
            </Card>
          ) : (
            connectedDevices.map((device) => (
              <Card key={device.id} style={styles.deviceCard}>
                <View style={styles.deviceHeader}>
                  <View style={styles.deviceIcon}>
                    <Ionicons
                      name={device.type === 'wifi' ? 'wifi' : 'bluetooth'}
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.deviceInfo}>
                    <Text style={styles.deviceName}>{device.name}</Text>
                    <Text style={styles.deviceMeta}>
                      {device.type === 'wifi' ? 'WiFi' : 'Bluetooth'} •{' '}
                      Connected {new Date(device.connectedAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
                <Button
                  title="Disconnect"
                  onPress={() => handleDisconnect(device.id, device.name)}
                  variant="outline"
                  size="small"
                />
              </Card>
            ))
          )}
        </View>

        {/* Help Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Help</Text>
          <Card>
            <View style={styles.helpItem}>
              <Ionicons name="qr-code-outline" size={24} color={COLORS.primary} />
              <View style={styles.helpText}>
                <Text style={styles.helpTitle}>QR Code Connection</Text>
                <Text style={styles.helpDescription}>
                  Other devices can scan your Frame's QR code to connect quickly
                </Text>
              </View>
            </View>
            <View style={styles.helpItem}>
              <Ionicons name="globe-outline" size={24} color={COLORS.primary} />
              <View style={styles.helpText}>
                <Text style={styles.helpTitle}>Manual Connection</Text>
                <Text style={styles.helpDescription}>
                  Enter your Frame's IP address on another device to connect
                </Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  badge: {
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    marginBottom: SPACING.sm,
  },
  badgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text,
    fontWeight: 'bold',
  },
  emptySection: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  deviceCard: {
    marginBottom: SPACING.sm,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  deviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  deviceMeta: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  helpItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  helpText: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  helpTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  helpDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
