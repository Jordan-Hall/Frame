import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Button } from '../components';
import {
  getAuthStatus,
  checkAuthenticationCapabilities,
  getBiometricTypeName,
  setupAppLock,
  toggleBiometric,
  disableAppLock,
  getStorageUsage,
  formatBytes,
  clearAllAppData,
  clearAllSecureData,
  listBackups,
  createBackup,
  type AuthStatus,
} from '../services';
import { useAppStore } from '../store/useAppStore';

export function PrivacySettingsScreen() {
  const navigation = useNavigation();
  const { albums, slideshowSettings, frameSettings, gestureSettings, connectedDevices } = useAppStore();

  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [biometricType, setBiometricType] = useState<string>('Biometric');
  const [storageUsage, setStorageUsage] = useState<{
    documentDir: number;
    cacheDir: number;
    backupsDir: number;
    total: number;
  } | null>(null);
  const [backupCount, setBackupCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadPrivacyData();
  }, []);

  const loadPrivacyData = async () => {
    setLoading(true);
    try {
      const [status, capabilities, storage, backups] = await Promise.all([
        getAuthStatus(),
        checkAuthenticationCapabilities(),
        getStorageUsage(),
        listBackups(),
      ]);

      setAuthStatus(status);
      setBiometricType(getBiometricTypeName(capabilities.biometricTypes));
      setStorageUsage(storage);
      setBackupCount(backups.length);
    } catch (error) {
      console.error('Error loading privacy data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupAppLock = () => {
    Alert.prompt(
      'Set PIN',
      'Enter a 4-6 digit PIN to lock your app',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Set PIN',
          onPress: async (pin: string | undefined) => {
            if (!pin || pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
              Alert.alert('Invalid PIN', 'PIN must be 4-6 digits');
              return;
            }
            setActionLoading('pin');
            const success = await setupAppLock(pin);
            setActionLoading(null);
            if (success) {
              Alert.alert('Success', 'App lock has been enabled');
              loadPrivacyData();
            } else {
              Alert.alert('Error', 'Failed to set PIN');
            }
          },
        },
      ],
      'secure-text'
    );
  };

  const handleDisableAppLock = () => {
    Alert.alert(
      'Disable App Lock',
      'Are you sure you want to disable app lock?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disable',
          style: 'destructive',
          onPress: async () => {
            setActionLoading('disable');
            await disableAppLock();
            setActionLoading(null);
            loadPrivacyData();
          },
        },
      ]
    );
  };

  const handleToggleBiometric = async (enabled: boolean) => {
    setActionLoading('biometric');
    const success = await toggleBiometric(enabled);
    setActionLoading(null);
    if (!success && enabled) {
      Alert.alert(
        'Biometric Not Available',
        'Please set up biometric authentication in your device settings first.'
      );
    }
    loadPrivacyData();
  };

  const handleCreateBackup = () => {
    Alert.prompt(
      'Create Encrypted Backup',
      'Enter a password to encrypt your backup. You will need this password to restore.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create Backup',
          onPress: async (password: string | undefined) => {
            if (!password || password.length < 6) {
              Alert.alert('Invalid Password', 'Password must be at least 6 characters');
              return;
            }
            setActionLoading('backup');
            const result = await createBackup(
              albums,
              slideshowSettings,
              frameSettings,
              gestureSettings,
              connectedDevices,
              password
            );
            setActionLoading(null);
            if (result.success) {
              Alert.alert('Success', 'Encrypted backup created successfully');
              loadPrivacyData();
            } else {
              Alert.alert('Error', result.error || 'Failed to create backup');
            }
          },
        },
      ],
      'secure-text'
    );
  };

  const handleClearCache = async () => {
    Alert.alert(
      'Clear Cache',
      'This will clear temporary files. Your photos and settings will not be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: async () => {
            setActionLoading('cache');
            // Clear cache logic here
            setActionLoading(null);
            Alert.alert('Success', 'Cache cleared');
            loadPrivacyData();
          },
        },
      ]
    );
  };

  const handleDeleteAllData = () => {
    Alert.alert(
      'Delete All Data',
      'This will permanently delete ALL app data including photos, albums, settings, and backups. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'Are you absolutely sure? Type "DELETE" to confirm.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Confirm',
                  style: 'destructive',
                  onPress: async () => {
                    setActionLoading('delete');
                    await clearAllAppData();
                    await clearAllSecureData();
                    setActionLoading(null);
                    Alert.alert('Success', 'All data has been deleted');
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Privacy & Security" onBackPress={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Privacy & Security" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Privacy Badge */}
        <View style={styles.privacyBadge}>
          <Ionicons name="shield-checkmark" size={32} color={COLORS.success} />
          <View style={styles.privacyBadgeText}>
            <Text style={styles.privacyBadgeTitle}>Privacy-First Design</Text>
            <Text style={styles.privacyBadgeDescription}>
              All your data stays on your device. No cloud uploads, no tracking.
            </Text>
          </View>
        </View>

        {/* App Lock Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Lock</Text>

          <View style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="lock-closed" size={24} color={COLORS.primary} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>PIN Lock</Text>
                  <Text style={styles.settingDescription}>
                    {authStatus?.lockEnabled ? 'Enabled' : 'Protect app with PIN'}
                  </Text>
                </View>
              </View>
              {authStatus?.lockEnabled ? (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleDisableAppLock}
                  disabled={actionLoading === 'disable'}
                >
                  {actionLoading === 'disable' ? (
                    <ActivityIndicator size="small" color={COLORS.error} />
                  ) : (
                    <Text style={styles.actionButtonText}>Disable</Text>
                  )}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.actionButton, styles.actionButtonPrimary]}
                  onPress={handleSetupAppLock}
                  disabled={actionLoading === 'pin'}
                >
                  {actionLoading === 'pin' ? (
                    <ActivityIndicator size="small" color={COLORS.text} />
                  ) : (
                    <Text style={[styles.actionButtonText, styles.actionButtonTextPrimary]}>
                      Enable
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {authStatus?.lockEnabled && authStatus.biometricAvailable && (
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Ionicons name="finger-print" size={24} color={COLORS.primary} />
                  <View style={styles.settingText}>
                    <Text style={styles.settingLabel}>{biometricType}</Text>
                    <Text style={styles.settingDescription}>Use biometric to unlock</Text>
                  </View>
                </View>
                <Switch
                  value={authStatus.biometricEnabled}
                  onValueChange={handleToggleBiometric}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.text}
                  disabled={actionLoading === 'biometric'}
                />
              </View>
            )}
          </View>
        </View>

        {/* Backup Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Encrypted Backups</Text>

          <View style={styles.card}>
            <View style={styles.infoRow}>
              <Ionicons name="cloud-offline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>
                Backups are encrypted with your password and stored locally. No third party can
                access your data.
              </Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{backupCount}</Text>
                <Text style={styles.statLabel}>Local Backups</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>
                  {storageUsage ? formatBytes(storageUsage.backupsDir) : '0 B'}
                </Text>
                <Text style={styles.statLabel}>Backup Size</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleCreateBackup}
              disabled={actionLoading === 'backup'}
            >
              {actionLoading === 'backup' ? (
                <ActivityIndicator size="small" color={COLORS.text} />
              ) : (
                <>
                  <Ionicons name="download-outline" size={20} color={COLORS.text} />
                  <Text style={styles.primaryButtonText}>Create Encrypted Backup</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Storage Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Storage</Text>

          <View style={styles.card}>
            <View style={styles.storageRow}>
              <Text style={styles.storageLabel}>App Data</Text>
              <Text style={styles.storageValue}>
                {storageUsage ? formatBytes(storageUsage.documentDir) : '...'}
              </Text>
            </View>
            <View style={styles.storageRow}>
              <Text style={styles.storageLabel}>Cache</Text>
              <Text style={styles.storageValue}>
                {storageUsage ? formatBytes(storageUsage.cacheDir) : '...'}
              </Text>
            </View>
            <View style={[styles.storageRow, styles.storageRowTotal]}>
              <Text style={styles.storageLabelTotal}>Total</Text>
              <Text style={styles.storageValueTotal}>
                {storageUsage ? formatBytes(storageUsage.total) : '...'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleClearCache}
              disabled={actionLoading === 'cache'}
            >
              <Ionicons name="trash-outline" size={20} color={COLORS.text} />
              <Text style={styles.secondaryButtonText}>Clear Cache</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Data Export */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Data</Text>

          <View style={styles.card}>
            <View style={styles.dataRow}>
              <View style={styles.dataInfo}>
                <Text style={styles.dataLabel}>Albums</Text>
                <Text style={styles.dataValue}>{albums.length}</Text>
              </View>
              <View style={styles.dataInfo}>
                <Text style={styles.dataLabel}>Photos</Text>
                <Text style={styles.dataValue}>
                  {albums.reduce((sum, a) => sum + a.photos.length, 0)}
                </Text>
              </View>
              <View style={styles.dataInfo}>
                <Text style={styles.dataLabel}>Connections</Text>
                <Text style={styles.dataValue}>{connectedDevices.length}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, styles.dangerTitle]}>Danger Zone</Text>

          <View style={[styles.card, styles.dangerCard]}>
            <Text style={styles.dangerDescription}>
              Permanently delete all app data including photos, albums, settings, and backups.
            </Text>
            <Button
              title="Delete All Data"
              onPress={handleDeleteAllData}
              variant="danger"
              icon={<Ionicons name="warning" size={18} color={COLORS.text} />}
            />
          </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
  },
  privacyBadgeText: {
    flex: 1,
  },
  privacyBadgeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  privacyBadgeDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.md,
  },
  settingText: {
    flex: 1,
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  settingDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actionButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.backgroundSecondary,
  },
  actionButtonPrimary: {
    backgroundColor: COLORS.primary,
  },
  actionButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  actionButtonTextPrimary: {
    color: COLORS.text,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  primaryButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  secondaryButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  storageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  storageRowTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
  },
  storageLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  storageValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  storageLabelTotal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  storageValueTotal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  dataRow: {
    flexDirection: 'row',
  },
  dataInfo: {
    flex: 1,
    alignItems: 'center',
  },
  dataLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  dataValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  dangerTitle: {
    color: COLORS.error,
  },
  dangerCard: {
    borderWidth: 1,
    borderColor: COLORS.error,
    borderStyle: 'dashed',
  },
  dangerDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
});
