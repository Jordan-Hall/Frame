import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Share,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, TVFocusable } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const APP_VERSION = Constants.expoConfig?.version || '1.0.0';
const BUILD_NUMBER = Constants.expoConfig?.ios?.buildNumber || '1';

export function AboutScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { isTV } = useTVDetection();
  const { deviceInfo } = useAppStore();

  const handleShare = async () => {
    try {
      await Share.share({
        message: 'Check out Frame - a privacy-first digital photo frame app! Download it now.',
        title: 'Share Frame App',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch((err) =>
      console.error('Failed to open URL:', err)
    );
  };

  return (
    <View style={styles.container}>
      <Header title="About" onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        {/* App Logo and Name */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="image" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.appName}>Frame</Text>
          <Text style={styles.appTagline}>Privacy-first digital photo frame</Text>
          <Text style={styles.version}>Version {APP_VERSION} (Build {BUILD_NUMBER})</Text>
        </View>

        {/* Device Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Device Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="finger-print-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Device ID</Text>
                <Text style={styles.infoValue} selectable>
                  {deviceInfo?.id || 'Not available'}
                </Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="tv-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Device Type</Text>
                <Text style={styles.infoValue}>
                  {deviceInfo?.isTV ? 'TV / Display' : 'Mobile Device'}
                </Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="wifi-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Network Address</Text>
                <Text style={styles.infoValue}>
                  {deviceInfo?.ipAddress || 'Not connected'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Privacy Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy Features</Text>
          <View style={styles.featuresCard}>
            <View style={styles.featureRow}>
              <Ionicons name="shield-checkmark" size={24} color={COLORS.success} />
              <Text style={styles.featureText}>End-to-end encrypted backups</Text>
            </View>
            <View style={styles.featureRow}>
              <Ionicons name="cloud-offline" size={24} color={COLORS.success} />
              <Text style={styles.featureText}>No cloud uploads - fully local</Text>
            </View>
            <View style={styles.featureRow}>
              <Ionicons name="lock-closed" size={24} color={COLORS.success} />
              <Text style={styles.featureText}>Biometric & PIN protection</Text>
            </View>
            <View style={styles.featureRow}>
              <Ionicons name="eye-off" size={24} color={COLORS.success} />
              <Text style={styles.featureText}>EXIF metadata stripping</Text>
            </View>
            <View style={styles.featureRow}>
              <Ionicons name="trash" size={24} color={COLORS.success} />
              <Text style={styles.featureText}>Secure file deletion</Text>
            </View>
          </View>
        </View>

        {/* Links */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resources</Text>
          <View style={styles.linksCard}>
            <TVFocusable
              onPress={() => navigation.navigate('PrivacyPolicy')}
              style={styles.linkRow}
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.text} />
              <Text style={styles.linkText}>Privacy Policy</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TVFocusable>

            <TVFocusable
              onPress={() => navigation.navigate('TermsOfService')}
              style={styles.linkRow}
            >
              <Ionicons name="document-text-outline" size={20} color={COLORS.text} />
              <Text style={styles.linkText}>Terms of Service</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TVFocusable>

            <TVFocusable
              onPress={() => navigation.navigate('UserGuide')}
              style={styles.linkRow}
            >
              <Ionicons name="book-outline" size={20} color={COLORS.text} />
              <Text style={styles.linkText}>User Guide</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TVFocusable>

            <TVFocusable
              onPress={() => navigation.navigate('FAQ')}
              style={styles.linkRow}
            >
              <Ionicons name="help-circle-outline" size={20} color={COLORS.text} />
              <Text style={styles.linkText}>FAQ</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TVFocusable>

            <TVFocusable
              onPress={() => handleOpenLink('https://example.com/licenses')}
              style={styles.linkRow}
            >
              <Ionicons name="code-slash-outline" size={20} color={COLORS.text} />
              <Text style={styles.linkText}>Open Source Licenses</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TVFocusable>

            <TVFocusable
              onPress={() => handleOpenLink('mailto:support@example.com')}
              style={styles.linkRow}
            >
              <Ionicons name="mail-outline" size={20} color={COLORS.text} />
              <Text style={styles.linkText}>Contact Support</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TVFocusable>
          </View>
        </View>

        {/* Share */}
        <View style={styles.section}>
          <TVFocusable onPress={handleShare} style={styles.shareButton}>
            <Ionicons name="share-social-outline" size={20} color={COLORS.text} />
            <Text style={styles.shareButtonText}>Share Frame with Friends</Text>
          </TVFocusable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Made with privacy in mind</Text>
          <Text style={styles.copyright}>© 2025 Frame App</Text>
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
  content: {
    padding: SPACING.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
    paddingVertical: SPACING.lg,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: COLORS.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  appName: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  appTagline: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  version: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: SPACING.sm,
  },
  infoCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
    marginTop: 2,
  },
  featuresCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  featureText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  linksCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  linkText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  shareButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  footerText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  copyright: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
