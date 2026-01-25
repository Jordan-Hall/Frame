import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, formatInviteCode, generateInviteCode } from '../constants';
import { Header } from '../components';

export function InviteCodeScreen() {
  const navigation = useNavigation();
  const { frameSettings, updateFrameSettings } = useAppStore();

  const inviteCode = frameSettings.inviteCode || generateInviteCode();
  const formattedCode = formatInviteCode(inviteCode);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Connect to my photo frame "${frameSettings.name}" using code: ${formattedCode}`,
        title: 'Photo Frame Invite Code',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleRegenerate = () => {
    Alert.alert(
      'Generate New Code',
      'This will invalidate the current code. Anyone using the old code will need the new one to connect.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Generate',
          onPress: () => {
            const newCode = generateInviteCode();
            updateFrameSettings({ inviteCode: newCode });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Invite Code" onBackPress={() => navigation.goBack()} />

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="key-outline" size={64} color={COLORS.primary} />
        </View>

        <Text style={styles.title}>Share Your Frame</Text>
        <Text style={styles.description}>
          Share this code with friends and family to let them send photos to your frame.
        </Text>

        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Your Invite Code</Text>
          <View style={styles.codeBox}>
            <Text style={styles.code}>{formattedCode}</Text>
          </View>
        </View>

        <View style={styles.frameInfo}>
          <Ionicons name="tv-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.frameInfoText}>
            Frame Name: <Text style={styles.frameName}>{frameSettings.name}</Text>
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.primaryButton} onPress={handleShare}>
            <Ionicons name="share-outline" size={20} color={COLORS.text} />
            <Text style={styles.primaryButtonText}>Share Code</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={handleRegenerate}>
            <Ionicons name="refresh-outline" size={20} color={COLORS.text} />
            <Text style={styles.secondaryButtonText}>Generate New Code</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>How to Connect</Text>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>
              Download the Frame app on another device
            </Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>
              Select "Connect to Frame" and enter this code
            </Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>
              Start sending photos directly to this frame!
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
  codeContainer: {
    width: '100%',
    marginBottom: SPACING.lg,
  },
  codeLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    gap: SPACING.md,
  },
  code: {
    fontSize: FONT_SIZES.title,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 4,
  },
  copiedText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.success,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  frameInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  frameInfoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  frameName: {
    color: COLORS.text,
    fontWeight: '600',
  },
  actions: {
    width: '100%',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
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
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  instructions: {
    width: '100%',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  instructionsTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  stepText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
});
