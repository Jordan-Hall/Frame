import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../contexts/ThemeContext';
import { useAppStore } from '../store/useAppStore';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Button, Card } from '../components';
import {
  startWebServer,
  stopWebServer,
  isServerRunning,
  getServerUrl,
  generateWebUploadQR,
} from '../services';
import { MediaItem } from '../types';

export function WebUploadScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { addMediaToAlbum, albums } = useAppStore();

  const [serverActive, setServerActive] = useState(false);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [qrData, setQrData] = useState<string>('');

  useEffect(() => {
    // Check if server is already running
    setServerActive(isServerRunning());
    const url = getServerUrl();
    if (url) {
      setServerUrl(url);
      setQrData(generateWebUploadQR(url));
    }
  }, []);

  const handleStartServer = async () => {
    if (Platform.OS !== 'android' && Platform.OS !== 'web') {
      Alert.alert(
        'Not Supported',
        'Web upload server is only supported on Android, Android TV, and Web platforms.'
      );
      return;
    }

    try {
      const url = await startWebServer({
        onPhotoUpload: handlePhotoUpload,
        onServerStart: (url) => {
          setServerUrl(url);
          setQrData(generateWebUploadQR(url));
          setServerActive(true);
        },
        onServerStop: () => {
          setServerActive(false);
          setServerUrl(null);
          setQrData('');
        },
        onError: (error) => {
          Alert.alert('Server Error', error.message);
          setServerActive(false);
        },
      });

      if (!url) {
        Alert.alert('Failed to Start', 'Could not start web upload server');
      }
    } catch (error) {
      console.error('Failed to start web server:', error);
      Alert.alert('Error', 'Failed to start web upload server');
    }
  };

  const handleStopServer = () => {
    Alert.alert(
      'Stop Web Upload',
      'This will stop the web upload server and people won\'t be able to upload photos via web browser.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop',
          style: 'destructive',
          onPress: () => {
            stopWebServer({
              onPhotoUpload: handlePhotoUpload,
              onServerStop: () => {
                setServerActive(false);
                setServerUrl(null);
                setQrData('');
              },
            });
          },
        },
      ]
    );
  };

  const handlePhotoUpload = (photos: Array<{ uri: string; filename: string; type: 'photo' | 'video' }>) => {
    // Add photos to the first album or create a default one
    const targetAlbum = albums[0];
    if (targetAlbum) {
      const mediaItems: MediaItem[] = photos.map(photo => ({
        id: photo.uri.split('/').pop() || '',
        uri: photo.uri,
        type: photo.type,
        filename: photo.filename,
        createdAt: Date.now(),
        isHidden: false,
        isFavorite: false,
        reactions: [],
        importSource: 'received' as const,
        receivedAt: Date.now(),
      }));

      mediaItems.forEach(item => {
        addMediaToAlbum(targetAlbum.id, [item]);
      });

      console.log(`Received ${photos.length} photos via web upload`);
    }
  };

  const handleShareUrl = async () => {
    if (!serverUrl) return;

    try {
      await Share.share({
        message: `Upload photos to my Frame: ${serverUrl}`,
        title: 'Photo Frame Web Upload',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Web Upload" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons
            name="globe-outline"
            size={64}
            color={serverActive ? colors.success : colors.textMuted}
          />
        </View>

        <Text style={styles.title}>
          {serverActive ? 'Web Upload Active' : 'Web Upload'}
        </Text>
        <Text style={styles.description}>
          {serverActive
            ? 'Anyone on your local network can upload photos via web browser'
            : 'Start a local web server to let others upload photos without installing the app'}
        </Text>

        {/* Server Status */}
        <Card style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={[
              styles.statusDot,
              serverActive ? styles.statusActive : styles.statusInactive
            ]} />
            <Text style={styles.statusText}>
              {serverActive ? 'Server Running' : 'Server Stopped'}
            </Text>
          </View>

          {serverActive && serverUrl && (
            <>
              <View style={styles.urlContainer}>
                <Text style={styles.urlLabel}>Access URL:</Text>
                <View style={styles.urlBox}>
                  <Text style={styles.url}>{serverUrl}</Text>
                </View>
              </View>

              {/* QR Code */}
              <View style={styles.qrContainer}>
                <Text style={styles.qrLabel}>Scan to Access</Text>
                <View style={styles.qrCodeWrapper}>
                  <QRCode
                    value={serverUrl}
                    size={200}
                    backgroundColor="white"
                    color={colors.backgroundSecondary}
                  />
                </View>
              </View>
            </>
          )}
        </Card>

        {/* Actions */}
        <View style={styles.actions}>
          {!serverActive ? (
            <Button
              title="Start Web Upload Server"
              onPress={handleStartServer}
              variant="primary"
              icon={<Ionicons name="play" size={20} color={colors.text} />}
            />
          ) : (
            <>
              <Button
                title="Share URL"
                onPress={handleShareUrl}
                variant="secondary"
                icon={<Ionicons name="share-outline" size={20} color={colors.text} />}
              />
              <Button
                title="Stop Server"
                onPress={handleStopServer}
                variant="danger"
                icon={<Ionicons name="stop" size={20} color={colors.text} />}
              />
            </>
          )}
        </View>

        {/* Information */}
        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Ionicons name="information-circle" size={24} color={colors.primary} />
            <Text style={styles.infoTitle}>How It Works</Text>
          </View>

          <View style={styles.infoContent}>
            <View style={styles.infoItem}>
              <View style={styles.bulletPoint} />
              <Text style={styles.infoText}>
                Upload server runs on your device (Android TV, phone, or web browser)
              </Text>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.bulletPoint} />
              <Text style={styles.infoText}>
                <Text style={styles.bold}>Privacy first:</Text> No cloud servers, all transfers happen on your local network
              </Text>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.bulletPoint} />
              <Text style={styles.infoText}>
                <Text style={styles.bold}>E2E encrypted:</Text> Peer-to-peer connections use end-to-end encryption
              </Text>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.bulletPoint} />
              <Text style={styles.infoText}>
                Friends/family can visit the URL with any web browser to upload photos
              </Text>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.bulletPoint} />
              <Text style={styles.infoText}>
                Works on same WiFi network - no internet connection required
              </Text>
            </View>
          </View>
        </Card>

        {/* Security Notice */}
        <Card style={styles.securityCard}>
          <View style={styles.securityHeader}>
            <Ionicons name="shield-checkmark" size={20} color={colors.warning} />
            <Text style={styles.securityTitle}>Security Notice</Text>
          </View>
          <Text style={styles.securityText}>
            Anyone on your local network can access the upload page while the server is running.
            Only share the URL with trusted people and stop the server when not in use.
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    alignSelf: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: colors.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
  },
  statusCard: {
    marginBottom: SPACING.lg,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusActive: {
    backgroundColor: colors.success,
  },
  statusInactive: {
    backgroundColor: colors.textMuted,
  },
  statusText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.text,
  },
  urlContainer: {
    marginBottom: SPACING.lg,
  },
  urlLabel: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    marginBottom: SPACING.sm,
  },
  urlBox: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  url: {
    fontSize: FONT_SIZES.md,
    color: colors.primary,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  qrContainer: {
    alignItems: 'center',
  },
  qrLabel: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    marginBottom: SPACING.md,
  },
  qrCodeWrapper: {
    padding: SPACING.md,
    backgroundColor: 'white',
    borderRadius: BORDER_RADIUS.md,
  },
  actions: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  infoCard: {
    marginBottom: SPACING.lg,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  infoTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
  },
  infoContent: {
    gap: SPACING.md,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 7,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '600',
    color: colors.text,
  },
  securityCard: {
    backgroundColor: colors.backgroundSecondary,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  securityTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.warning,
  },
  securityText: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
