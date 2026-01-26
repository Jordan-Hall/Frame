import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAppStore } from '../store/useAppStore';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card, SettingsItem } from '../components';
import { ConnectionApprovalSettings } from '../types';

type ApprovalMethod = ConnectionApprovalSettings['approvalMethod'];

export function ConnectionApprovalSettingsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { connectionApprovalSettings, updateConnectionApprovalSettings } = useAppStore();

  const [showPinSetup, setShowPinSetup] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('Biometric');

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);

      if (compatible) {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricType('Face ID');
        } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometricType('Touch ID');
        }
      }
    } catch (error) {
      setBiometricAvailable(false);
    }
  };

  const handleApprovalMethodChange = (method: ApprovalMethod) => {
    if (method === 'biometric' && !biometricAvailable) {
      Alert.alert(
        'Biometric Not Available',
        `${biometricType} is not set up on this device. Please enable it in your device settings first.`
      );
      return;
    }

    if (method === 'pin' && !connectionApprovalSettings.approvalPin) {
      setShowPinSetup(true);
      return;
    }

    updateConnectionApprovalSettings({ approvalMethod: method });
  };

  const handleSetPin = () => {
    if (newPin.length < 4) {
      Alert.alert('Invalid PIN', 'PIN must be at least 4 digits.');
      return;
    }

    if (newPin !== confirmPin) {
      Alert.alert('PIN Mismatch', 'The PINs you entered do not match.');
      return;
    }

    updateConnectionApprovalSettings({
      approvalPin: newPin,
      approvalMethod: 'pin',
    });
    setShowPinSetup(false);
    setNewPin('');
    setConfirmPin('');
    Alert.alert('PIN Set', 'Your approval PIN has been set successfully.');
  };

  const handleChangePin = () => {
    setShowPinSetup(true);
    setNewPin('');
    setConfirmPin('');
  };

  const handleRemovePin = () => {
    Alert.alert(
      'Remove PIN',
      'Are you sure you want to remove your approval PIN? This will switch approval to simple tap.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            updateConnectionApprovalSettings({
              approvalPin: undefined,
              approvalMethod: 'simple',
            });
          },
        },
      ]
    );
  };

  const approvalMethods: { value: ApprovalMethod; label: string; description: string; icon: string }[] = [
    {
      value: 'simple',
      label: 'Simple Tap',
      description: 'Approve with a single tap',
      icon: 'hand-left-outline',
    },
    {
      value: 'biometric',
      label: biometricType,
      description: `Use ${biometricType.toLowerCase()} to approve`,
      icon: biometricType === 'Face ID' ? 'scan-outline' : 'finger-print-outline',
    },
    {
      value: 'pin',
      label: 'PIN Code',
      description: 'Enter a PIN to approve',
      icon: 'keypad-outline',
    },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title="Connection Approval" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Require Approval Toggle */}
        <Card style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Require Approval</Text>
              <Text style={styles.settingDescription}>
                New devices must be approved before connecting
              </Text>
            </View>
            <Switch
              value={connectionApprovalSettings.requireApproval}
              onValueChange={(value) =>
                updateConnectionApprovalSettings({ requireApproval: value })
              }
              trackColor={{ false: colors.border, true: colors.primary + '60' }}
              thumbColor={connectionApprovalSettings.requireApproval ? colors.primary : colors.textMuted}
            />
          </View>
        </Card>

        {connectionApprovalSettings.requireApproval && (
          <>
            {/* Approval Method */}
            <Text style={styles.sectionTitle}>Approval Method</Text>
            <Card style={styles.card}>
              {approvalMethods.map((method, index) => (
                <TouchableOpacity
                  key={method.value}
                  style={[
                    styles.methodOption,
                    index < approvalMethods.length - 1 && styles.methodOptionBorder,
                    method.value === 'biometric' && !biometricAvailable && styles.methodDisabled,
                  ]}
                  onPress={() => handleApprovalMethodChange(method.value)}
                  disabled={method.value === 'biometric' && !biometricAvailable}
                >
                  <View style={[styles.methodIcon, { backgroundColor: colors.primary + '20' }]}>
                    <Ionicons
                      name={method.icon as any}
                      size={24}
                      color={method.value === 'biometric' && !biometricAvailable
                        ? colors.textMuted
                        : colors.primary
                      }
                    />
                  </View>
                  <View style={styles.methodInfo}>
                    <Text
                      style={[
                        styles.methodLabel,
                        method.value === 'biometric' && !biometricAvailable && styles.methodLabelDisabled,
                      ]}
                    >
                      {method.label}
                    </Text>
                    <Text style={styles.methodDescription}>{method.description}</Text>
                    {method.value === 'biometric' && !biometricAvailable && (
                      <Text style={styles.methodUnavailable}>Not available</Text>
                    )}
                  </View>
                  <View style={styles.radioContainer}>
                    <View
                      style={[
                        styles.radioOuter,
                        connectionApprovalSettings.approvalMethod === method.value && styles.radioOuterSelected,
                      ]}
                    >
                      {connectionApprovalSettings.approvalMethod === method.value && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </Card>

            {/* PIN Setup */}
            {showPinSetup && (
              <Card style={styles.card}>
                <Text style={styles.pinTitle}>Set Approval PIN</Text>
                <Text style={styles.pinDescription}>
                  Choose a PIN that you'll use to approve connection requests.
                </Text>
                <TextInput
                  style={styles.pinInput}
                  placeholder="Enter PIN (min 4 digits)"
                  placeholderTextColor={colors.textMuted}
                  value={newPin}
                  onChangeText={setNewPin}
                  keyboardType="numeric"
                  secureTextEntry
                  maxLength={6}
                />
                <TextInput
                  style={styles.pinInput}
                  placeholder="Confirm PIN"
                  placeholderTextColor={colors.textMuted}
                  value={confirmPin}
                  onChangeText={setConfirmPin}
                  keyboardType="numeric"
                  secureTextEntry
                  maxLength={6}
                />
                <View style={styles.pinButtons}>
                  <TouchableOpacity
                    style={[styles.pinButton, styles.pinButtonCancel]}
                    onPress={() => {
                      setShowPinSetup(false);
                      setNewPin('');
                      setConfirmPin('');
                    }}
                  >
                    <Text style={styles.pinButtonCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.pinButton, styles.pinButtonConfirm]}
                    onPress={handleSetPin}
                  >
                    <Text style={styles.pinButtonConfirmText}>Set PIN</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            )}

            {/* PIN Management */}
            {connectionApprovalSettings.approvalPin && !showPinSetup && (
              <Card style={styles.card}>
                <View style={styles.pinManagement}>
                  <View style={styles.pinStatus}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                    <Text style={styles.pinStatusText}>PIN is set</Text>
                  </View>
                  <View style={styles.pinActions}>
                    <TouchableOpacity onPress={handleChangePin}>
                      <Text style={styles.pinActionText}>Change</Text>
                    </TouchableOpacity>
                    <Text style={styles.pinActionDivider}>|</Text>
                    <TouchableOpacity onPress={handleRemovePin}>
                      <Text style={[styles.pinActionText, { color: colors.error }]}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            )}

            {/* Expiration Settings */}
            <Text style={styles.sectionTitle}>Request Expiration</Text>
            <Card style={styles.card}>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Auto-Reject Expired</Text>
                  <Text style={styles.settingDescription}>
                    Automatically reject requests after expiration
                  </Text>
                </View>
                <Switch
                  value={connectionApprovalSettings.autoRejectExpired}
                  onValueChange={(value) =>
                    updateConnectionApprovalSettings({ autoRejectExpired: value })
                  }
                  trackColor={{ false: colors.border, true: colors.primary + '60' }}
                  thumbColor={connectionApprovalSettings.autoRejectExpired ? colors.primary : colors.textMuted}
                />
              </View>

              <View style={[styles.settingRow, styles.expirationRow]}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Expiration Time</Text>
                  <Text style={styles.settingDescription}>
                    How long until requests expire
                  </Text>
                </View>
                <View style={styles.expirationOptions}>
                  {[1, 6, 12, 24].map((hours) => (
                    <TouchableOpacity
                      key={hours}
                      style={[
                        styles.expirationOption,
                        connectionApprovalSettings.requestExpirationHours === hours &&
                          styles.expirationOptionSelected,
                      ]}
                      onPress={() =>
                        updateConnectionApprovalSettings({ requestExpirationHours: hours })
                      }
                    >
                      <Text
                        style={[
                          styles.expirationOptionText,
                          connectionApprovalSettings.requestExpirationHours === hours &&
                            styles.expirationOptionTextSelected,
                        ]}
                      >
                        {hours}h
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </Card>

            {/* Notification Settings */}
            <Text style={styles.sectionTitle}>Notifications</Text>
            <Card style={styles.card}>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Push Notification</Text>
                  <Text style={styles.settingDescription}>
                    Receive notifications for new requests
                  </Text>
                </View>
                <Switch
                  value={connectionApprovalSettings.notifyOnRequest}
                  onValueChange={(value) =>
                    updateConnectionApprovalSettings({ notifyOnRequest: value })
                  }
                  trackColor={{ false: colors.border, true: colors.primary + '60' }}
                  thumbColor={connectionApprovalSettings.notifyOnRequest ? colors.primary : colors.textMuted}
                />
              </View>

              <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: SPACING.md }]}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Sound</Text>
                  <Text style={styles.settingDescription}>
                    Play a sound for new requests
                  </Text>
                </View>
                <Switch
                  value={connectionApprovalSettings.notifySound}
                  onValueChange={(value) =>
                    updateConnectionApprovalSettings({ notifySound: value })
                  }
                  trackColor={{ false: colors.border, true: colors.primary + '60' }}
                  thumbColor={connectionApprovalSettings.notifySound ? colors.primary : colors.textMuted}
                  disabled={!connectionApprovalSettings.notifyOnRequest}
                />
              </View>

              <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: SPACING.md }]}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Vibration</Text>
                  <Text style={styles.settingDescription}>
                    Vibrate for new requests
                  </Text>
                </View>
                <Switch
                  value={connectionApprovalSettings.notifyVibration}
                  onValueChange={(value) =>
                    updateConnectionApprovalSettings({ notifyVibration: value })
                  }
                  trackColor={{ false: colors.border, true: colors.primary + '60' }}
                  thumbColor={connectionApprovalSettings.notifyVibration ? colors.primary : colors.textMuted}
                  disabled={!connectionApprovalSettings.notifyOnRequest}
                />
              </View>
            </Card>

            {/* Quick Links */}
            <Text style={styles.sectionTitle}>Manage</Text>
            <Card style={styles.card}>
              <SettingsItem
                icon="time-outline"
                label="Connection History"
                onPress={() => navigation.navigate('ConnectionHistory' as never)}
              />
            </Card>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: SPACING.md,
      paddingBottom: SPACING.xxl,
    },
    sectionTitle: {
      fontSize: FONT_SIZES.sm,
      fontWeight: '600',
      color: colors.textSecondary,
      marginTop: SPACING.lg,
      marginBottom: SPACING.sm,
      marginLeft: SPACING.xs,
      textTransform: 'uppercase',
    },
    card: {
      marginBottom: SPACING.sm,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    settingInfo: {
      flex: 1,
      marginRight: SPACING.md,
    },
    settingLabel: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
    },
    settingDescription: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginTop: 2,
    },
    methodOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: SPACING.md,
    },
    methodOptionBorder: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    methodDisabled: {
      opacity: 0.5,
    },
    methodIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    methodInfo: {
      flex: 1,
      marginLeft: SPACING.md,
    },
    methodLabel: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
    },
    methodLabelDisabled: {
      color: colors.textMuted,
    },
    methodDescription: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginTop: 2,
    },
    methodUnavailable: {
      fontSize: FONT_SIZES.xs,
      color: colors.error,
      marginTop: 2,
    },
    radioContainer: {
      marginLeft: SPACING.md,
    },
    radioOuter: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioOuterSelected: {
      borderColor: colors.primary,
    },
    radioInner: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.primary,
    },
    pinTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '700',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    pinDescription: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginBottom: SPACING.md,
    },
    pinInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: BORDER_RADIUS.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      fontSize: FONT_SIZES.lg,
      color: colors.text,
      backgroundColor: colors.backgroundSecondary,
      marginBottom: SPACING.sm,
      letterSpacing: 4,
      textAlign: 'center',
    },
    pinButtons: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginTop: SPACING.sm,
    },
    pinButton: {
      flex: 1,
      paddingVertical: SPACING.sm,
      borderRadius: BORDER_RADIUS.md,
      alignItems: 'center',
    },
    pinButtonCancel: {
      backgroundColor: colors.backgroundSecondary,
    },
    pinButtonCancelText: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    pinButtonConfirm: {
      backgroundColor: colors.primary,
    },
    pinButtonConfirmText: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: '#fff',
    },
    pinManagement: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    pinStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
    },
    pinStatusText: {
      fontSize: FONT_SIZES.md,
      color: colors.text,
    },
    pinActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
    },
    pinActionText: {
      fontSize: FONT_SIZES.sm,
      fontWeight: '600',
      color: colors.primary,
    },
    pinActionDivider: {
      color: colors.textMuted,
    },
    expirationRow: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: SPACING.md,
      marginTop: SPACING.md,
      flexDirection: 'column',
      alignItems: 'flex-start',
    },
    expirationOptions: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginTop: SPACING.md,
      width: '100%',
    },
    expirationOption: {
      flex: 1,
      paddingVertical: SPACING.sm,
      borderRadius: BORDER_RADIUS.md,
      backgroundColor: colors.backgroundSecondary,
      alignItems: 'center',
    },
    expirationOptionSelected: {
      backgroundColor: colors.primary,
    },
    expirationOptionText: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    expirationOptionTextSelected: {
      color: '#fff',
    },
  });
