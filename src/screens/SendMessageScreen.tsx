import React, { useMemo, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Button } from '../components';
import { 
  generateMessageQRData, 
  initializeLiveMessaging, 
  stopLiveMessaging,
  isLiveMessagingActive,
  getLiveMessagingUrl,
  sendLiveMessage,
} from '../services';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function SendMessageScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { deviceInfo, frameSettings } = useAppStore();
  const [isServerRunning, setIsServerRunning] = useState(false);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);

  // Start the live messaging server when screen is focused
  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const startServer = async () => {
        if (!deviceInfo) return;
        
        setIsStarting(true);
        
        try {
          // Server temporarily disabled for debugging
          const success = await initializeLiveMessaging({
            frameId: deviceInfo.id,
            frameName: frameSettings.name,
            inviteCode: 'TEMP-CODE',
          });
          
          if (mounted) {
            setIsServerRunning(!!success);
            if (success) {
              setServerUrl(getLiveMessagingUrl());
            }
          }
        } catch (error) {
          console.error('Failed to start live messaging server:', error);
          if (mounted) {
            setIsServerRunning(false);
          }
        } finally {
          if (mounted) {
            setIsStarting(false);
          }
        }
      };

      startServer();

      // Cleanup when screen loses focus
      return () => {
        mounted = false;
        stopLiveMessaging();
        setIsServerRunning(false);
        setServerUrl(null);
      };
    }, [deviceInfo, frameSettings.name])
  );

  const qrData = useMemo(() => {
    if (!deviceInfo || !serverUrl) return '';

    return generateMessageQRData({
      deviceId: deviceInfo.id,
      deviceName: frameSettings.name,
      sessionId: `session-${Date.now()}`,
    });
  }, [deviceInfo, frameSettings.name, serverUrl]);

  // The actual URL for the message page
  const messageUrl = serverUrl ? `${serverUrl}/live` : null;

  if (!deviceInfo) {
    return (
      <View style={styles.container}>
        <Header title="Send Message" onBackPress={() => navigation.goBack()} />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Device information not available</Text>
        </View>
      </View>
    );
  }

  if (isStarting) {
    return (
      <View style={styles.container}>
        <Header title="Send Message to Frame" onBackPress={() => navigation.goBack()} />
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.emptyText, { marginTop: SPACING.lg }]}>
            Starting live messaging server...
          </Text>
        </View>
      </View>
    );
  }

  if (!isServerRunning || !serverUrl) {
    return (
      <View style={styles.container}>
        <Header title="Send Message to Frame" onBackPress={() => navigation.goBack()} />
        <View style={styles.emptyState}>
          <Ionicons name="warning" size={48} color={colors.warning} />
          <Text style={[styles.emptyText, { marginTop: SPACING.lg }]}>
            Unable to start messaging server
          </Text>
          <Text style={[styles.description, { marginTop: SPACING.sm }]}>
            Please ensure you're connected to a local network and try again.
          </Text>
          <Button
            title="Retry"
            onPress={() => navigation.replace('SendMessage')}
            style={{ marginTop: SPACING.lg }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Send Message to Frame" onBackPress={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.iconContainer}>
            <Ionicons name="chatbubbles" size={48} color={colors.primary} />
          </View>

          <View style={styles.titleRow}>
            <Text style={styles.title}>Send Live Messages</Text>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
          <Text style={styles.description}>
            Anyone can scan this QR code with their phone camera to instantly open a web page and send messages to your frame. No app needed!
          </Text>
        </View>

        {/* QR Code */}
        <View style={styles.qrSection}>
          <View style={styles.qrContainer}>
            <QRCode
              value={qrData}
              size={280}
              backgroundColor={COLORS.background}
              color={colors.text}
              logo={require('../../assets/icon.png')}
              logoSize={60}
              logoBackgroundColor={COLORS.background}
              logoBorderRadius={10}
            />
          </View>
          
          {/* Server URL */}
          <View style={styles.serverUrlContainer}>
            <Text style={styles.serverUrlLabel}>Or type this URL in any browser:</Text>
            <Text style={styles.serverUrl}>{messageUrl}</Text>
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsSection}>
          <Text style={styles.instructionsTitle}>How it works:</Text>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>
              Point any phone camera at this QR code - a link will appear
            </Text>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>
              Tap the link to open — no app download needed
            </Text>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>
              Type your message and hit send - it shows on the frame instantly!
            </Text>
          </View>
        </View>

        {/* Privacy Notice */}
        <View style={styles.privacySection}>
          <Ionicons name="shield-checkmark" size={24} color={colors.success} />
          <Text style={styles.privacyText}>
            100% Local - Messages are sent directly over your local network. No internet required, no cloud storage.
          </Text>
        </View>

        {/* Device Info */}
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceInfoLabel}>Frame Name</Text>
          <Text style={styles.deviceInfoValue}>{frameSettings.name}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    color: colors.textMuted,
    textAlign: 'center',
  },
  section: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF5252',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: SPACING.sm,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'white',
    marginRight: 4,
  },
  liveText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: 'white',
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
  },
  qrSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  qrContainer: {
    padding: SPACING.xl,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    ...Platform.select({
      ios: {
        boxShadow: '0px 2px 8px 0px rgba(0, 0, 0, 0.1)',
      },
      android: {
        elevation: 4,
      },
    }),
  },
  serverUrlContainer: {
    marginTop: SPACING.lg,
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    width: '100%',
  },
  serverUrlLabel: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    marginBottom: SPACING.xs,
  },
  serverUrl: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.primary,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
  },
  instructionsSection: {
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  instructionsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: SPACING.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  stepNumberText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.background,
  },
  stepText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: colors.textSecondary,
    lineHeight: 22,
    paddingTop: 4,
  },
  privacySection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight || colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: colors.success,
  },
  privacyText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: colors.success,
    marginLeft: SPACING.sm,
    lineHeight: 18,
  },
  deviceInfo: {
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
  },
  deviceInfoLabel: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    marginBottom: SPACING.xs,
    fontWeight: '600',
  },
  deviceInfoValue: {
    fontSize: FONT_SIZES.lg,
    color: colors.text,
    fontWeight: '600',
  },
});
