import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SERVER_PORT } from '../constants';
import { Card, Button, ConnectionQRCode, SettingsItem } from '../components';
import { getDeviceInfo, checkNetworkConnectivity, getConnectionUrl } from '../utils/network';
import { initializeP2PService, registerPeer, removePeer } from '../services';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function ConnectScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { deviceInfo, setDeviceInfo, connectedDevices, pendingConnections, appMode, setAppMode, removeConnectedDevice } =
    useAppStore();

  const [isLoading, setIsLoading] = useState(false);
  const [networkStatus, setNetworkStatus] = useState<{
    isConnected: boolean;
    isWifi: boolean;
    ipAddress: string | null;
  }>({ isConnected: false, isWifi: false, ipAddress: null });
  const [manualAddress, setManualAddress] = useState('');

  const loadDeviceInfo = async () => {
    setIsLoading(true);
    try {
      const [info, network] = await Promise.all([
        getDeviceInfo(),
        checkNetworkConnectivity(),
      ]);

      // Preserve existing device ID if we have one
      if (deviceInfo?.id) {
        info.id = deviceInfo.id;
      }

      setDeviceInfo(info);
      setNetworkStatus(network);
    } catch (error) {
      console.error('Failed to load device info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDeviceInfo();
  }, []);

  const handleConnectManually = async () => {
    if (!manualAddress.trim()) {
      Alert.alert('Error', 'Please enter a valid address');
      return;
    }

    // Parse the address (could be IP:port or just IP)
    let address = manualAddress.trim();
    let port = SERVER_PORT;
    if (address.includes(':')) {
      const parts = address.split(':');
      address = parts[0];
      port = parseInt(parts[1], 10) || SERVER_PORT;
    }

    setIsLoading(true);
    try {
      // Initialize P2P service if not already
      const connectionInfo = await initializeP2PService(deviceInfo?.name || 'Frame Device');

      if (!connectionInfo) {
        Alert.alert('Error', 'Failed to initialize connection service');
        return;
      }

      // Register the peer (in a real implementation, this would involve handshaking)
      await registerPeer({
        localIp: address,
        port,
        deviceId: `manual-${Date.now()}`,
        deviceName: `Frame at ${address}`,
        publicKey: '', // Would be exchanged during handshake
      });

      Alert.alert(
        'Connection Initiated',
        `Attempting to connect to ${address}:${port}. The device owner will need to approve your connection request.`,
        [{ text: 'OK' }]
      );
      setManualAddress('');
    } catch (error) {
      Alert.alert('Error', 'Failed to connect. Please check the address and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const connectionUrl = deviceInfo?.ipAddress
    ? getConnectionUrl(deviceInfo.ipAddress, deviceInfo.port)
    : '';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={loadDeviceInfo} />
      }
    >
      {/* Mode Toggle */}
      <Card style={styles.modeCard}>
        <Text style={styles.modeTitle}>Device Mode</Text>
        <Text style={styles.modeDescription}>
          {appMode === 'frame'
            ? 'This device displays slideshows and accepts photo uploads from other devices'
            : 'This device can send photos to Frame devices'}
        </Text>
        <View style={styles.modeButtons}>
          <Button
            title="Frame Mode"
            onPress={() => setAppMode('frame')}
            variant={appMode === 'frame' ? 'primary' : 'outline'}
            size="small"
            style={styles.modeButton}
          />
          <Button
            title="Controller Mode"
            onPress={() => setAppMode('controller')}
            variant={appMode === 'controller' ? 'primary' : 'outline'}
            size="small"
            style={styles.modeButton}
          />
        </View>
      </Card>

      {/* Network Status */}
      <Card style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Ionicons
            name={networkStatus.isConnected ? 'wifi' : 'wifi-outline'}
            size={24}
            color={networkStatus.isConnected ? COLORS.success : COLORS.error}
          />
          <View style={styles.statusInfo}>
            <Text style={styles.statusTitle}>
              {networkStatus.isConnected ? 'Connected to Network' : 'Not Connected'}
            </Text>
            {networkStatus.ipAddress && (
              <Text style={styles.statusSubtitle}>
                IP: {networkStatus.ipAddress}
              </Text>
            )}
          </View>
          <Button
            title="Refresh"
            onPress={loadDeviceInfo}
            variant="outline"
            size="small"
          />
        </View>
      </Card>

      {/* QR Code for Frame Mode */}
      {appMode === 'frame' && networkStatus.isConnected && deviceInfo && (
        <ConnectionQRCode
          connectionUrl={connectionUrl}
          deviceName={deviceInfo.name}
          ipAddress={deviceInfo.ipAddress}
          port={deviceInfo.port}
        />
      )}

      {/* Manual Connection for Controller Mode */}
      {appMode === 'controller' && (
        <Card style={styles.manualCard}>
          <Text style={styles.cardTitle}>Connect to Frame</Text>
          <Text style={styles.cardDescription}>
            Enter the IP address of the Frame device you want to connect to
          </Text>
          <TextInput
            style={styles.input}
            value={manualAddress}
            onChangeText={setManualAddress}
            placeholder="192.168.1.100:8765"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button
            title="Connect"
            onPress={handleConnectManually}
            variant="primary"
            disabled={!manualAddress.trim()}
          />
        </Card>
      )}

      {/* Connected Devices */}
      {connectedDevices.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connected Devices</Text>
          {connectedDevices.map((device) => (
            <SettingsItem
              key={device.id}
              label={device.name}
              value={device.type === 'wifi' ? 'WiFi' : 'Bluetooth'}
              icon={device.type === 'wifi' ? 'wifi' : 'bluetooth'}
              type="navigation"
              onPress={() => {
                Alert.alert(device.name, `Connected via ${device.type}`, [
                  { text: 'OK' },
                  {
                    text: 'Disconnect',
                    style: 'destructive',
                    onPress: async () => {
                      await removePeer(device.id);
                      removeConnectedDevice(device.id);
                    },
                  },
                ]);
              }}
            />
          ))}
        </View>
      )}

      {/* Pending Requests */}
      {pendingConnections.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Pending Requests</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{pendingConnections.length}</Text>
            </View>
          </View>
          <Button
            title="View Requests"
            onPress={() => navigation.navigate('ConnectionRequests')}
            variant="secondary"
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
  },
  modeCard: {
    marginBottom: SPACING.md,
  },
  modeTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  modeDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  modeButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modeButton: {
    flex: 1,
  },
  statusCard: {
    marginBottom: SPACING.md,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  statusSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  manualCard: {
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  cardDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  input: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  section: {
    marginTop: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  badge: {
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text,
    fontWeight: 'bold',
  },
});
