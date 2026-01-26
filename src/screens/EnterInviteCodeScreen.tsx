import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAppStore } from '../store/useAppStore';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Button, Card } from '../components';
import { parseInviteCode } from '../constants';

export function EnterInviteCodeScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { addPendingConnection } = useAppStore();

  const [inviteCode, setInviteCode] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const formatInviteCodeInput = (text: string) => {
    // Remove all non-alphanumeric characters
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '');

    // Format as XXXX-XXXX (8 characters total)
    if (cleaned.length <= 4) {
      return cleaned;
    }
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
  };

  const handleCodeChange = (text: string) => {
    const formatted = formatInviteCodeInput(text);
    setInviteCode(formatted);
  };

  const handleConnect = async () => {
    if (!inviteCode || inviteCode.replace(/-/g, '').length < 8) {
      Alert.alert('Invalid Code', 'Please enter a valid 8-character invite code');
      return;
    }

    setIsProcessing(true);

    try {
      // Parse invite code
      const codeData = parseInviteCode(inviteCode);

      if (!codeData) {
        Alert.alert('Invalid Code', 'The invite code is not valid or has expired');
        setIsProcessing(false);
        return;
      }

      // Add as pending connection
      addPendingConnection({
        id: Date.now().toString(),
        deviceId: codeData.deviceId || 'unknown',
        deviceName: codeData.deviceName || 'Frame Device',
        type: 'wifi',
        address: '',
        requestedAt: Date.now(),
      });

      Alert.alert(
        'Connection Request Sent',
        `A connection request has been sent to "${codeData.deviceName}". You'll be notified when it's approved.`,
        [
          {
            text: 'OK',
            onPress: () => {
              setInviteCode('');
              navigation.goBack();
            }
          }
        ]
      );
    } catch (error) {
      console.error('Failed to process invite code:', error);
      Alert.alert('Error', 'Failed to process invite code. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaste = async () => {
    // Note: Clipboard API requires expo-clipboard package
    // For now, users can manually paste
    Alert.alert('Paste Code', 'Please paste the invite code into the text field');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title="Enter Invite Code" onBackPress={() => navigation.goBack()} />

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="key" size={64} color={colors.primary} />
        </View>

        <Text style={styles.title}>Connect to a Frame</Text>
        <Text style={styles.description}>
          Enter the 8-character invite code shared by the Frame owner
        </Text>

        <Card style={styles.inputCard}>
          <Text style={styles.inputLabel}>Invite Code</Text>
          <TextInput
            style={styles.input}
            value={inviteCode}
            onChangeText={handleCodeChange}
            placeholder="XXXX-XXXX"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={9}  // 8 chars + 1 hyphen
            returnKeyType="done"
            onSubmitEditing={handleConnect}
          />
        </Card>

        <View style={styles.actions}>
          <Button
            title="Connect"
            onPress={handleConnect}
            variant="primary"
            disabled={inviteCode.replace(/-/g, '').length < 8 || isProcessing}
            icon={<Ionicons name="link" size={20} color={colors.text} />}
          />
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color={colors.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>How it works</Text>
            <Text style={styles.infoText}>
              1. Frame owner shares their invite code{'\n'}
              2. You enter the code here{'\n'}
              3. Frame owner approves your connection{'\n'}
              4. Start sending photos!
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.helpButton} onPress={() => {
          Alert.alert(
            'Need Help?',
            'Ask the Frame owner to share their invite code from Settings > Connections > Invite Code'
          );
        }}>
          <Text style={styles.helpText}>Where do I find an invite code?</Text>
          <Ionicons name="help-circle-outline" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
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
  },
  inputCard: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.xl,
    color: colors.text,
    fontWeight: '600',
    letterSpacing: 2,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  actions: {
    marginBottom: SPACING.lg,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  infoText: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
  },
  helpText: {
    fontSize: FONT_SIZES.sm,
    color: colors.primary,
    fontWeight: '500',
  },
});
