import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { GestureAction } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, TVFocusable } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';

const GESTURE_ACTIONS: { value: GestureAction; label: string; icon: string }[] = [
  { value: 'next', label: 'Next Photo', icon: 'arrow-forward' },
  { value: 'previous', label: 'Previous Photo', icon: 'arrow-back' },
  { value: 'play_pause', label: 'Play/Pause', icon: 'play-pause' },
  { value: 'toggle_info', label: 'Show Info', icon: 'information-circle' },
  { value: 'toggle_favorite', label: 'Toggle Favorite', icon: 'heart' },
  { value: 'hide_photo', label: 'Hide Photo', icon: 'eye-off' },
  { value: 'show_menu', label: 'Show Menu', icon: 'menu' },
  { value: 'exit', label: 'Exit Slideshow', icon: 'close' },
];

interface GestureSettingProps {
  label: string;
  icon: string;
  currentAction: GestureAction;
  onActionChange: (action: GestureAction) => void;
}

function GestureSetting({ label, icon, currentAction, onActionChange }: GestureSettingProps) {
  const [expanded, setExpanded] = React.useState(false);
  const currentActionLabel = GESTURE_ACTIONS.find((a) => a.value === currentAction)?.label || 'None';

  return (
    <View style={styles.gestureSetting}>
      <TouchableOpacity
        style={styles.gestureHeader}
        onPress={() => setExpanded(!expanded)}
      >
        <View style={styles.gestureInfo}>
          <Ionicons name={icon as any} size={24} color={COLORS.primary} />
          <Text style={styles.gestureLabel}>{label}</Text>
        </View>
        <View style={styles.gestureValue}>
          <Text style={styles.gestureValueText}>{currentActionLabel}</Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={COLORS.textSecondary}
          />
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.actionList}>
          {GESTURE_ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.value}
              style={[
                styles.actionItem,
                currentAction === action.value && styles.actionItemSelected,
              ]}
              onPress={() => {
                onActionChange(action.value);
                setExpanded(false);
              }}
            >
              <Ionicons
                name={action.icon as any}
                size={18}
                color={currentAction === action.value ? COLORS.text : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.actionText,
                  currentAction === action.value && styles.actionTextSelected,
                ]}
              >
                {action.label}
              </Text>
              {currentAction === action.value && (
                <Ionicons name="checkmark" size={18} color={COLORS.text} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export function GestureSettingsScreen() {
  const navigation = useNavigation();
  const { gestureSettings, updateGestureSettings } = useAppStore();

  return (
    <View style={styles.container}>
      <Header title="Gesture Controls" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.description}>
          Customize what happens when you use gestures during slideshow playback on mobile devices.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Swipe Gestures</Text>

          <GestureSetting
            label="Swipe Left"
            icon="arrow-back-outline"
            currentAction={gestureSettings.swipeLeftAction}
            onActionChange={(action) => updateGestureSettings({ swipeLeftAction: action })}
          />

          <GestureSetting
            label="Swipe Right"
            icon="arrow-forward-outline"
            currentAction={gestureSettings.swipeRightAction}
            onActionChange={(action) => updateGestureSettings({ swipeRightAction: action })}
          />

          <GestureSetting
            label="Swipe Up"
            icon="arrow-up-outline"
            currentAction={gestureSettings.swipeUpAction}
            onActionChange={(action) => updateGestureSettings({ swipeUpAction: action })}
          />

          <GestureSetting
            label="Swipe Down"
            icon="arrow-down-outline"
            currentAction={gestureSettings.swipeDownAction}
            onActionChange={(action) => updateGestureSettings({ swipeDownAction: action })}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tap Gestures</Text>

          <GestureSetting
            label="Double Tap"
            icon="finger-print-outline"
            currentAction={gestureSettings.doubleTapAction}
            onActionChange={(action) => updateGestureSettings({ doubleTapAction: action })}
          />

          <GestureSetting
            label="Long Press"
            icon="time-outline"
            currentAction={gestureSettings.longPressAction}
            onActionChange={(action) => updateGestureSettings({ longPressAction: action })}
          />
        </View>

        <View style={styles.tipBox}>
          <Ionicons name="bulb-outline" size={20} color={COLORS.accentSecondary} />
          <Text style={styles.tipText}>
            Tip: Single tap always toggles the control overlay visibility.
          </Text>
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
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 22,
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
  gestureSetting: {
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
  },
  gestureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
  },
  gestureInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  gestureLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  gestureValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  gestureValueText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  actionList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: SPACING.xs,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  actionItemSelected: {
    backgroundColor: COLORS.primary,
  },
  actionText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  actionTextSelected: {
    color: COLORS.text,
    fontWeight: '500',
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accentSecondary,
  },
  tipText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
});
