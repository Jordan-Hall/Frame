import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Header, Card, Button } from '../components';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import {
  BluetoothDeviceInfo,
  isBluetoothSupported,
  requestBluetoothPermissions,
  startBluetoothScan,
  connectToBluetoothDevice,
  disconnectBluetoothDevice,
  sendBluetoothMessage,
  sendBluetoothPhoto,
} from '../services/bluetoothService';

export function BluetoothPairingScreen() {
  const navigation = useNavigation();
  const [isSupported, setIsSupported] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<BluetoothDeviceInfo[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<BluetoothDeviceInfo | null>(null);
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const checkSupport = async () => {
      const supported = await isBluetoothSupported();
      setIsSupported(supported);
    };
    checkSupport();
  }, []);

  const handleScan = useCallback(async () => {
    try {
      const hasPermissions = await requestBluetoothPermissions();
      if (!hasPermissions) {
        Alert.alert('Permissions Required', 'Bluetooth permissions are required to scan for devices.');
        return;
      }

      setDevices([]);
      setIsScanning(true);

      const stop = await startBluetoothScan((device) => {
        setDevices((prev) => {
          if (prev.some((d) => d.id === device.id)) return prev;
          return [...prev, device];
        });
      });

      setTimeout(() => {
        stop();
        setIsScanning(false);
      }, 8000);
    } catch (error) {
      console.error('Bluetooth scan failed:', error);
      setIsScanning(false);
      Alert.alert('Scan Failed', 'Unable to scan for Bluetooth devices.');
    }
  }, []);

  const handleConnect = useCallback(async (device: BluetoothDeviceInfo) => {
    try {
      const connected = await connectToBluetoothDevice(device.id);
      setConnectedDevice(connected);
      Alert.alert('Paired', `Connected to ${connected.name}`);
    } catch (error) {
      console.error('Bluetooth connect failed:', error);
      Alert.alert('Connection Failed', 'Could not connect to the selected device.');
    }
  }, []);

  const handleDisconnect = useCallback(async () => {
    try {
      await disconnectBluetoothDevice();
      setConnectedDevice(null);
    } catch (error) {
      console.error('Bluetooth disconnect failed:', error);
    }
  }, []);

  const handleSendMessage = useCallback(async () => {
    if (!connectedDevice) return;
    if (!message.trim()) return;

    try {
      setIsSending(true);
      await sendBluetoothMessage(connectedDevice.id, message.trim());
      setMessage('');
      Alert.alert('Sent', 'Message sent over Bluetooth.');
    } catch (error) {
      console.error('Bluetooth message send failed:', error);
      Alert.alert('Send Failed', 'Could not send message over Bluetooth.');
    } finally {
      setIsSending(false);
    }
  }, [connectedDevice, message]);

  const handleSendPhoto = useCallback(async () => {
    if (!connectedDevice) return;

    try {
      setIsSending(true);

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        base64: false,
      });

      if (result.canceled || result.assets.length === 0) {
        setIsSending(false);
        return;
      }

      const asset = result.assets[0];
      const filename = asset.fileName || `photo-${Date.now()}.jpg`;

      await sendBluetoothPhoto(connectedDevice.id, {
        uri: asset.uri,
        filename,
      });

      Alert.alert('Sent', 'Photo sent over Bluetooth.');
    } catch (error) {
      console.error('Bluetooth photo send failed:', error);
      Alert.alert('Send Failed', 'Could not send photo over Bluetooth.');
    } finally {
      setIsSending(false);
    }
  }, [connectedDevice]);

  return (
    <View style={styles.container}>
      <Header title="Bluetooth Pairing" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {!isSupported && (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>Bluetooth Not Available</Text>
            <Text style={styles.noticeText}>
              Bluetooth pairing is only supported on devices with Bluetooth hardware. Web browsers may not support it.
            </Text>
          </Card>
        )}

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Pair with a Nearby Device</Text>
          <Text style={styles.cardSubtitle}>
            Scan for nearby Frame devices and connect over Bluetooth.
          </Text>

          <Button
            title={isScanning ? 'Scanning…' : 'Scan for Devices'}
            onPress={handleScan}
            variant="primary"
            disabled={!isSupported || isScanning}
            icon={<Ionicons name="bluetooth" size={18} color={COLORS.text} />}
          />

          {devices.length === 0 && !isScanning && (
            <Text style={styles.emptyText}>No devices found yet.</Text>
          )}

          {devices.map((device) => (
            <View key={device.id} style={styles.deviceRow}>
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceName}>{device.name}</Text>
                <Text style={styles.deviceMeta}>ID: {device.id}</Text>
              </View>
              <Button
                title="Pair"
                onPress={() => handleConnect(device)}
                variant="secondary"
                size="small"
              />
            </View>
          ))}
        </Card>

        {connectedDevice && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Connected</Text>
            <Text style={styles.cardSubtitle}>{connectedDevice.name}</Text>

            <Button
              title="Disconnect"
              onPress={handleDisconnect}
              variant="outline"
              size="small"
            />

            <View style={styles.messageSection}>
              <Text style={styles.sectionTitle}>Send Message</Text>
              <TextInput
                style={styles.input}
                placeholder="Type a message"
                placeholderTextColor={COLORS.textMuted}
                value={message}
                onChangeText={setMessage}
                editable={!isSending}
              />
              <Button
                title="Send Message"
                onPress={handleSendMessage}
                variant="primary"
                disabled={isSending || !message.trim()}
              />
            </View>

            <View style={styles.messageSection}>
              <Text style={styles.sectionTitle}>Send Photo</Text>
              <Button
                title="Choose Photo"
                onPress={handleSendPhoto}
                variant="secondary"
                disabled={isSending}
                icon={<Ionicons name="image" size={18} color={COLORS.text} />}
              />
            </View>
          </Card>
        )}

        {Platform.OS === 'web' && (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>Web Support</Text>
            <Text style={styles.noticeText}>
              Web Bluetooth support depends on the browser and is limited. For best results, use Android.
            </Text>
          </Card>
        )}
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
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  card: {
    padding: SPACING.lg,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  cardSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  emptyText: {
    marginTop: SPACING.md,
    color: COLORS.textMuted,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  deviceInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  deviceName: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  deviceMeta: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
  },
  messageSection: {
    marginTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  noticeCard: {
    padding: SPACING.lg,
    backgroundColor: COLORS.cardBackground,
  },
  noticeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  noticeText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});
