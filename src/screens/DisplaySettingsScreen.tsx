import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { TransitionType, PhotoFitMode, OverlayPosition } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, TVFocusable } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';

const TRANSITION_OPTIONS: { value: TransitionType; label: string }[] = [
  { value: 'fade', label: 'Fade' },
  { value: 'slide', label: 'Slide' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'dissolve', label: 'Dissolve' },
  { value: 'none', label: 'None' },
];

const PHOTO_FIT_OPTIONS: { value: PhotoFitMode; label: string; icon: string }[] = [
  { value: 'contain', label: 'Fit', icon: 'contract-outline' },
  { value: 'cover', label: 'Fill', icon: 'expand-outline' },
  { value: 'smart', label: 'Smart', icon: 'sparkles-outline' },
];

const POSITION_OPTIONS: { value: OverlayPosition; label: string }[] = [
  { value: 'top-left', label: 'Top Left' },
  { value: 'top-right', label: 'Top Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'bottom-right', label: 'Bottom Right' },
];

const DURATION_OPTIONS = [
  { value: 5000, label: '5s' },
  { value: 10000, label: '10s' },
  { value: 15000, label: '15s' },
  { value: 30000, label: '30s' },
  { value: 60000, label: '1m' },
];

export function DisplaySettingsScreen() {
  const navigation = useNavigation();
  const { isTV } = useTVDetection();
  const { slideshowSettings, updateSlideshowSettings } = useAppStore();

  // Use TVFocusable wrapper on TV for better D-pad navigation
  const FocusableOption = isTV ? TVFocusable : TouchableOpacity;

  return (
    <View style={styles.container}>
      <Header title="Display Settings" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Slideshow Timing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Slideshow Timing</Text>

          <Text style={styles.settingLabel}>Display Duration</Text>
          <View style={styles.optionRow}>
            {DURATION_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.optionButton,
                  slideshowSettings.displayDuration === option.value && styles.optionButtonSelected,
                ]}
                onPress={() => updateSlideshowSettings({ displayDuration: option.value })}
              >
                <Text
                  style={[
                    styles.optionText,
                    slideshowSettings.displayDuration === option.value && styles.optionTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Transition Style */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transition Style</Text>
          <View style={styles.optionRow}>
            {TRANSITION_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.optionButton,
                  slideshowSettings.transitionType === option.value && styles.optionButtonSelected,
                ]}
                onPress={() => updateSlideshowSettings({ transitionType: option.value })}
              >
                <Text
                  style={[
                    styles.optionText,
                    slideshowSettings.transitionType === option.value && styles.optionTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Photo Display */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Photo Display</Text>

          <View style={styles.fitOptionRow}>
            {PHOTO_FIT_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.fitOption,
                  slideshowSettings.photoFit === option.value && styles.fitOptionSelected,
                ]}
                onPress={() => updateSlideshowSettings({ photoFit: option.value })}
              >
                <Ionicons
                  name={option.icon as any}
                  size={24}
                  color={slideshowSettings.photoFit === option.value ? COLORS.text : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.fitOptionText,
                    slideshowSettings.photoFit === option.value && styles.fitOptionTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Ken Burns Effect</Text>
              <Text style={styles.settingDescription}>Subtle pan and zoom animation</Text>
            </View>
            <Switch
              value={slideshowSettings.kenBurnsEffect}
              onValueChange={(value) => updateSlideshowSettings({ kenBurnsEffect: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Shuffle Photos</Text>
              <Text style={styles.settingDescription}>Random playback order</Text>
            </View>
            <Switch
              value={slideshowSettings.shuffle}
              onValueChange={(value) => updateSlideshowSettings({ shuffle: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>
        </View>

        {/* Video Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Video Settings</Text>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Autoplay Videos</Text>
              <Text style={styles.settingDescription}>Play videos automatically</Text>
            </View>
            <Switch
              value={slideshowSettings.videoAutoplay}
              onValueChange={(value) => updateSlideshowSettings({ videoAutoplay: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Mute Videos</Text>
              <Text style={styles.settingDescription}>Play without sound</Text>
            </View>
            <Switch
              value={slideshowSettings.videoMuted}
              onValueChange={(value) => updateSlideshowSettings({ videoMuted: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>
        </View>

        {/* Clock Overlay */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Clock Overlay</Text>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Show Clock</Text>
            </View>
            <Switch
              value={slideshowSettings.showClock}
              onValueChange={(value) => updateSlideshowSettings({ showClock: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>

          {slideshowSettings.showClock && (
            <>
              <Text style={styles.subLabel}>Position</Text>
              <View style={styles.smallOptionRow}>
                {POSITION_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.smallOption,
                      slideshowSettings.clockPosition === option.value && styles.smallOptionSelected,
                    ]}
                    onPress={() => updateSlideshowSettings({ clockPosition: option.value })}
                  >
                    <Text
                      style={[
                        styles.smallOptionText,
                        slideshowSettings.clockPosition === option.value && styles.smallOptionTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.subLabel}>Format</Text>
              <View style={styles.smallOptionRow}>
                <TouchableOpacity
                  style={[
                    styles.smallOption,
                    slideshowSettings.clockFormat === '12h' && styles.smallOptionSelected,
                  ]}
                  onPress={() => updateSlideshowSettings({ clockFormat: '12h' })}
                >
                  <Text
                    style={[
                      styles.smallOptionText,
                      slideshowSettings.clockFormat === '12h' && styles.smallOptionTextSelected,
                    ]}
                  >
                    12-hour
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.smallOption,
                    slideshowSettings.clockFormat === '24h' && styles.smallOptionSelected,
                  ]}
                  onPress={() => updateSlideshowSettings({ clockFormat: '24h' })}
                >
                  <Text
                    style={[
                      styles.smallOptionText,
                      slideshowSettings.clockFormat === '24h' && styles.smallOptionTextSelected,
                    ]}
                  >
                    24-hour
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Weather Overlay */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weather Overlay</Text>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Show Weather</Text>
            </View>
            <Switch
              value={slideshowSettings.showWeather}
              onValueChange={(value) => updateSlideshowSettings({ showWeather: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>

          {slideshowSettings.showWeather && (
            <>
              <Text style={styles.subLabel}>Temperature Unit</Text>
              <View style={styles.smallOptionRow}>
                <TouchableOpacity
                  style={[
                    styles.smallOption,
                    slideshowSettings.weatherUnit === 'celsius' && styles.smallOptionSelected,
                  ]}
                  onPress={() => updateSlideshowSettings({ weatherUnit: 'celsius' })}
                >
                  <Text
                    style={[
                      styles.smallOptionText,
                      slideshowSettings.weatherUnit === 'celsius' && styles.smallOptionTextSelected,
                    ]}
                  >
                    Celsius
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.smallOption,
                    slideshowSettings.weatherUnit === 'fahrenheit' && styles.smallOptionSelected,
                  ]}
                  onPress={() => updateSlideshowSettings({ weatherUnit: 'fahrenheit' })}
                >
                  <Text
                    style={[
                      styles.smallOptionText,
                      slideshowSettings.weatherUnit === 'fahrenheit' && styles.smallOptionTextSelected,
                    ]}
                  >
                    Fahrenheit
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Captions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Captions</Text>

          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Text style={styles.settingLabel}>Show Captions</Text>
              <Text style={styles.settingDescription}>Display photo captions and sender info</Text>
            </View>
            <Switch
              value={slideshowSettings.showCaptions}
              onValueChange={(value) => updateSlideshowSettings({ showCaptions: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
    marginBottom: SPACING.sm,
  },
  settingDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  toggleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  toggleInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  optionButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  optionTextSelected: {
    fontWeight: '600',
  },
  fitOptionRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  fitOption: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fitOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  fitOptionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  fitOptionTextSelected: {
    color: COLORS.text,
    fontWeight: '600',
  },
  smallOptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  smallOption: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.backgroundSecondary,
  },
  smallOptionSelected: {
    backgroundColor: COLORS.primary,
  },
  smallOptionText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  smallOptionTextSelected: {
    color: COLORS.text,
    fontWeight: '600',
  },
});
