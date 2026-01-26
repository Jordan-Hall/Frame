import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Card } from '../components';
import { setHapticsEnabled } from '../services/hapticsService';
import { setSoundEffectsEnabled } from '../services/soundEffectsService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function AccessibilitySettingsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { accessibilitySettings, updateAccessibilitySettings } = useAppStore();

  const handleToggleSetting = (key: keyof typeof accessibilitySettings) => {
    const newValue = !accessibilitySettings[key];
    updateAccessibilitySettings({ [key]: newValue });

    // Special handling for haptic feedback
    if (key === 'hapticFeedback') {
      setHapticsEnabled(newValue as boolean);
    }

    // Special handling for sound effects
    if (key === 'soundEffects') {
      setSoundEffectsEnabled(newValue as boolean);
    }

    // Show alert for certain settings
    if (key === 'reducedMotion' && newValue) {
      Alert.alert(
        'Reduced Motion',
        'Animations and transitions will be minimized throughout the app.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleFontScaleChange = (value: number) => {
    updateAccessibilitySettings({ fontScale: value });
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.md,
    },
    section: {
      marginBottom: SPACING.xl,
    },
    sectionTitle: {
      fontSize: FONT_SIZES.sm,
      fontWeight: '600',
      color: colors.textSecondary,
      textTransform: 'uppercase',
      marginBottom: SPACING.sm,
      letterSpacing: 0.5,
    },
    sectionDescription: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginBottom: SPACING.md,
      lineHeight: 20,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: SPACING.md,
      paddingHorizontal: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    settingIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primary + '20',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: SPACING.md,
    },
    settingContent: {
      flex: 1,
    },
    settingLabel: {
      fontSize: FONT_SIZES.md,
      color: colors.text,
      fontWeight: '500',
      marginBottom: 2,
    },
    settingDescription: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      lineHeight: 18,
    },
    sliderContainer: {
      paddingVertical: SPACING.md,
      paddingHorizontal: SPACING.md,
    },
    sliderLabel: {
      fontSize: FONT_SIZES.md,
      color: colors.text,
      fontWeight: '500',
      marginBottom: SPACING.xs,
    },
    sliderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: SPACING.sm,
    },
    sliderValue: {
      fontSize: FONT_SIZES.md,
      color: colors.primary,
      fontWeight: '600',
      marginLeft: SPACING.md,
      minWidth: 45,
      textAlign: 'right',
    },
    previewText: {
      fontSize: FONT_SIZES.md * accessibilitySettings.fontScale,
      color: colors.text,
      marginTop: SPACING.sm,
      padding: SPACING.sm,
      backgroundColor: colors.backgroundSecondary,
      borderRadius: BORDER_RADIUS.md,
    },
    infoCard: {
      backgroundColor: colors.primary + '15',
      borderRadius: BORDER_RADIUS.lg,
      padding: SPACING.md,
      flexDirection: 'row',
      marginTop: SPACING.md,
    },
    infoIcon: {
      marginRight: SPACING.sm,
      marginTop: 2,
    },
    infoText: {
      flex: 1,
      fontSize: FONT_SIZES.sm,
      color: colors.text,
      lineHeight: 20,
    },
  });

  const renderSettingRow = (
    icon: keyof typeof Ionicons.glyphMap,
    label: string,
    description: string,
    settingKey: keyof typeof accessibilitySettings,
    value: boolean
  ) => (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={() => handleToggleSetting(settingKey)}
        trackColor={{ false: colors.border, true: colors.primary + '80' }}
        thumbColor={value ? colors.primary : colors.textMuted}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <Header
        title="Accessibility"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Screen Reader */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Screen Reader</Text>
          <Text style={styles.sectionDescription}>
            Enhance compatibility with screen readers like TalkBack and VoiceOver.
          </Text>
          <Card>
            {renderSettingRow(
              'book-outline',
              'Screen Reader Support',
              'Add detailed labels for screen reader navigation',
              'screenReaderEnabled',
              accessibilitySettings.screenReaderEnabled
            )}
          </Card>
        </View>

        {/* Visual */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Visual</Text>
          <Text style={styles.sectionDescription}>
            Adjust visual elements for better readability and contrast.
          </Text>
          <Card>
            {renderSettingRow(
              'contrast-outline',
              'High Contrast Mode',
              'Increase contrast for better visibility',
              'highContrastMode',
              accessibilitySettings.highContrastMode
            )}
            {renderSettingRow(
              'resize-outline',
              'Large Text',
              'Use larger text sizes throughout the app',
              'largeText',
              accessibilitySettings.largeText
            )}
            {renderSettingRow(
              'text-outline',
              'Bold Text',
              'Make text bolder for easier reading',
              'boldText',
              accessibilitySettings.boldText
            )}
            {renderSettingRow(
              'eye-outline',
              'Increase Contrast',
              'Further boost contrast for text and UI elements',
              'increaseContrast',
              accessibilitySettings.increaseContrast
            )}
            {renderSettingRow(
              'shapes-outline',
              'Button Shapes',
              'Show outlines around buttons for better identification',
              'buttonShapes',
              accessibilitySettings.buttonShapes
            )}
          </Card>

          {/* Font Scale Slider */}
          <Card style={{ marginTop: SPACING.md }}>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderLabel}>Text Size</Text>
              <Text style={styles.settingDescription}>
                Adjust the size of text throughout the app
              </Text>
              <View style={styles.sliderRow}>
                <Slider
                  style={{ flex: 1 }}
                  minimumValue={0.8}
                  maximumValue={2.0}
                  step={0.1}
                  value={accessibilitySettings.fontScale}
                  onValueChange={handleFontScaleChange}
                  minimumTrackTintColor={colors.primary}
                  maximumTrackTintColor={colors.border}
                  thumbTintColor={colors.primary}
                />
                <Text style={styles.sliderValue}>
                  {(accessibilitySettings.fontScale * 100).toFixed(0)}%
                </Text>
              </View>
              <Text style={styles.previewText}>
                Preview: This is how text will look with your current settings.
              </Text>
            </View>
          </Card>
        </View>

        {/* Motion */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Motion</Text>
          <Text style={styles.sectionDescription}>
            Control animations and motion effects.
          </Text>
          <Card>
            {renderSettingRow(
              'pause-outline',
              'Reduce Motion',
              'Minimize animations and transitions',
              'reducedMotion',
              accessibilitySettings.reducedMotion
            )}
          </Card>
        </View>

        {/* Interaction */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interaction</Text>
          <Text style={styles.sectionDescription}>
            Configure feedback when interacting with the app.
          </Text>
          <Card>
            {renderSettingRow(
              'phone-portrait-outline',
              'Haptic Feedback',
              'Feel vibrations when tapping buttons and controls',
              'hapticFeedback',
              accessibilitySettings.hapticFeedback
            )}
            {renderSettingRow(
              'volume-high-outline',
              'Sound Effects',
              'Play sounds for actions and notifications',
              'soundEffects',
              accessibilitySettings.soundEffects
            )}
          </Card>
        </View>

        {/* Info */}
        <View style={styles.infoCard}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color={colors.primary}
            style={styles.infoIcon}
          />
          <Text style={styles.infoText}>
            Frame is designed to be accessible to everyone. These settings help customize
            your experience based on your needs. Some settings may require restarting the
            app to take full effect.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
