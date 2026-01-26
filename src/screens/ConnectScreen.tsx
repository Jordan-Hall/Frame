import React, { useState, useEffect, useCallback } from 'react';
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
import { Card, Button, ConnectionQRCode, SettingsItem, QRScanner, ConnectionStatusIndicator } from '../components';
import { getDeviceInfo, checkNetworkConnectivity, getConnectionUrl } from '../utils/network';
import { initializeP2PService, registerPeer, removePeer, validateInviteCode, registerDiscoveredFrame, registerSelfAsFrame, getLocalServerUrl } from '../services';
import { useNetworkMonitor, useConnectionHealthMonitor } from '../hooks/useNetworkMonitor';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function ConnectScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { deviceInfo, setDeviceInfo, connectedDevices, pendingConnections, appMode, setAppMode, removeConnectedDevice, frameSettings } =
    useAppStore();

  const [isLoading, setIsLoading] = useState(false);
  const [manualAddress, setManualAddress] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [localServerUrl, setLocalServerUrl] = useState<string | null>(null);

  // Real-time network monitoring (Issue #5 fix)
  const { networkState, refresh: refreshNetwork } = useNetworkMonitor({
    pollInterval: 5000,
    onStatusChange: (status) => {
      if (!status.isConnected) {
        // Network lost - show notification
        console.log('Network connection lost');
      } else {
        // Network restored
        console.log('Network connection restored');
      }
    },
  });

  // Connection health monitoring
  const { getDeviceHealth, disconnectInactiveDevices } = useConnectionHealthMonitor({
    inactivityThreshold: 30000,
  });

  // Use network state from monitor or fallback to manual check
  const networkStatus = {
    isConnected: networkState.isConnected,
    isWifi: networkState.isWifi,
    ipAddress: networkState.ipAddress,
  };

  const loadDeviceInfo = async () => {
    setIsLoading(true);
    try {
      const info = await getDeviceInfo();

      // Preserve existing device ID if we have one
      if (deviceInfo?.id) {
        info.id = deviceInfo.id;
      }

      setDeviceInfo(info);

      setLocalServerUrl(getLocalServerUrl());

      // Refresh network state
      await refreshNetwork();

      // Register self as frame if in frame mode with valid invite code
      if (appMode === 'frame' && frameSettings.inviteCode && networkState.ipAddress) {
        await registerSelfAsFrame(
          info.id,
          frameSettings.name,
          frameSettings.inviteCode,
          networkState.ipAddress,
          info.port || SERVER_PORT
        );
      }
    } catch (error) {
      console.error('Failed to load device info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDeviceInfo();
  }, []);

  // Re-register when mode or settings change
  useEffect(() => {
    if (appMode === 'frame' && frameSettings.inviteCode && networkState.ipAddress && deviceInfo) {
      registerSelfAsFrame(
        deviceInfo.id,
        frameSettings.name,
        frameSettings.inviteCode,
        networkState.ipAddress,
        deviceInfo.port || SERVER_PORT
      );
    }
  }, [appMode, frameSettings.inviteCode, frameSettings.name, networkState.ipAddress]);

  const handleQRScan = async (data: string) => {
    setShowScanner(false);

    try {
      // Parse the QR code JSON data
      const qrData = JSON.parse(data);

      if (qrData.type !== 'frame-connect' || !qrData.ip || !qrData.port) {
        Alert.alert('Invalid QR Code', 'This QR code is not a valid Frame connection code.');
        return;
      }

      // Auto-fill the connection details
      setManualAddress(`${qrData.ip}:${qrData.port}`);

      // Check if invite code is required
      if (qrData.requiresInviteCode) {
        // Prompt user to enter invite code
        Alert.prompt(
          'Invite Code Required',
          `Please enter the invite code for "${qrData.name}"`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Connect',
              onPress: (inviteCode?: string) => {
                if (!inviteCode || inviteCode.trim().length === 0) {
                  Alert.alert('Error', 'Invite code is required to connect');
                  return;
                }
                handleConnectToAddress(qrData.ip, qrData.port, qrData.name, inviteCode.trim());
              },
            },
          ],
          'plain-text'
        );
      } else {
        // Ask user if they want to connect immediately
        Alert.alert(
          'Connect to Frame?',
          `Connect to "${qrData.name}" at ${qrData.ip}:${qrData.port}?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Connect',
              onPress: () => handleConnectToAddress(qrData.ip, qrData.port, qrData.name),
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to parse QR code. Please try scanning again or enter the address manually.');
    }
  };

  const handleConnectToAddress = async (address: string, port: number, deviceName?: string, inviteCode?: string) => {
    setIsLoading(true);
    try {
      // Initialize P2P service if not already
      const connectionInfo = await initializeP2PService(deviceInfo?.name || 'Frame Device');

      if (!connectionInfo) {
        Alert.alert('Error', 'Failed to initialize connection service');
        setIsLoading(false);
        return;
      }

      // Validate invite code if provided
      if (inviteCode) {
        const validation = await validateInviteCode(inviteCode);

        if (!validation.valid) {
          Alert.alert(
            'Invalid Invite Code',
            validation.error || 'The invite code could not be validated. Please check and try again.'
          );
          setIsLoading(false);
          return;
        }

        // Register the discovered frame for future connections
        if (validation.frame) {
          await registerDiscoveredFrame({
            ...validation.frame,
            ipAddress: address,
            port,
            lastSeen: Date.now(),
          });
        }

        console.log('Invite code validated successfully:', inviteCode);
      }

      const connectUrl = `${getConnectionUrl(address, port)}/api/connect`;
      const payload = {
        deviceId: connectionInfo.deviceId,
        deviceName: connectionInfo.deviceName || deviceInfo?.name || 'Frame Device',
        ipAddress: connectionInfo.localIp || networkStatus.ipAddress || '',
        inviteCode,
      };

      const response = await fetch(connectUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Connection request failed');
      }

      // Register the peer locally (handshake is handled by the frame server)
      await registerPeer({
        localIp: address,
        port,
        deviceId: payload.deviceId,
        deviceName: deviceName || `Frame at ${address}`,
        publicKey: '', // Would be exchanged during handshake
      });

      Alert.alert(
        'Connection Request Sent',
        inviteCode
          ? `Request sent to ${address}:${port}. The device owner will receive your approval request.`
          : `Request sent to ${address}:${port}. The device owner will need to approve your connection.`,
        [{ text: 'OK' }]
      );
      setManualAddress('');
    } catch (error) {
      Alert.alert(
        'Error',
        'Failed to connect. Please check the address and ensure the Frame is online and connected to the same network.'
      );
    } finally {
      setIsLoading(false);
    }
  };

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

    await handleConnectToAddress(address, port);
  };

  const connectionUrl = localServerUrl || (deviceInfo?.ipAddress
    ? getConnectionUrl(deviceInfo.ipAddress, deviceInfo.port)
    : '');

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

      {/* Connection Status */}
      {connectedDevices.length > 0 && (
        <Card>
          <Text style={styles.cardTitle}>Connection Status</Text>
          {connectedDevices.map((device) => (
            <View key={device.id} style={styles.connectionStatusItem}>
              <ConnectionStatusIndicator
                status="connected"
                deviceName={device.name}
              />
            </View>
          ))}
        </Card>
      )}

      {pendingConnections.length > 0 && (
        <Card>
          <Text style={styles.cardTitle}>Pending Connections</Text>
          {pendingConnections.map((conn) => (
            <View key={conn.id} style={styles.connectionStatusItem}>
              <ConnectionStatusIndicator
                status="connecting"
                deviceName={conn.deviceName}
              />
            </View>
          ))}
        </Card>
      )}

      {/* QR Code for Frame Mode */}
      {appMode === 'frame' && networkStatus.isConnected && deviceInfo && (
        <ConnectionQRCode
          connectionUrl={connectionUrl}
          deviceName={deviceInfo.name}
          ipAddress={deviceInfo.ipAddress}
          port={deviceInfo.port}
          requiresInviteCode={frameSettings.requireApproval}
          inviteCode={frameSettings.inviteCode}
        />
      )}

      {/* Manual Connection for Controller Mode */}
      {appMode === 'controller' && (
        <>
          <Card style={styles.manualCard}>
            <Text style={styles.cardTitle}>Connect to Frame</Text>
            <Text style={styles.cardDescription}>
              Scan a QR code or enter the IP address manually
            </Text>

            <Button
              title="Scan QR Code"
              onPress={() => setShowScanner(true)}
              variant="secondary"
              icon={<Ionicons name="qr-code-outline" size={20} color={COLORS.text} />}
              style={styles.scanButton}
            />

            <Button
              title="Enter Invite Code"
              onPress={() => navigation.navigate('EnterInviteCode')}
              variant="secondary"
              icon={<Ionicons name="key-outline" size={20} color={COLORS.text} />}
              style={styles.scanButton}
            />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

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

          <QRScanner
            visible={showScanner}
            onClose={() => setShowScanner(false)}
            onScan={handleQRScan}
          />

          <Card style={styles.manualCard}>
            <Text style={styles.cardTitle}>Bluetooth Pairing</Text>
            <Text style={styles.cardDescription}>
              Pair with a nearby Frame device over Bluetooth to send photos and messages locally.
            </Text>
            <Button
              title="Open Bluetooth Pairing"
              onPress={() => navigation.navigate('BluetoothPairing')}
              variant="secondary"
              icon={<Ionicons name="bluetooth" size={20} color={COLORS.text} />}
              style={styles.scanButton}
            />
          </Card>
        </>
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
  scanButton: {
    marginBottom: SPACING.md,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    marginHorizontal: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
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
  connectionStatusItem: {
    marginBottom: SPACING.sm,
  },
});
