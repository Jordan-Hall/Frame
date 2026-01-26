import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptic Feedback Service
 *
 * Provides tactile feedback for user interactions to enhance UX.
 * Supports iOS and Android with appropriate fallbacks.
 */

export enum HapticFeedbackType {
  LIGHT = 'light',
  MEDIUM = 'medium',
  HEAVY = 'heavy',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
  SELECTION = 'selection',
}

let isHapticsEnabled = true;

/**
 * Initialize haptics service with user preferences
 */
export async function initializeHaptics(enabled: boolean = true) {
  isHapticsEnabled = enabled;
}

/**
 * Enable or disable haptic feedback
 */
export function setHapticsEnabled(enabled: boolean) {
  isHapticsEnabled = enabled;
}

/**
 * Check if haptics are enabled
 */
export function areHapticsEnabled(): boolean {
  return isHapticsEnabled;
}

/**
 * Trigger light haptic feedback
 * Use for: button taps, list item selections
 */
export async function triggerLight() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Trigger medium haptic feedback
 * Use for: toggle switches, checkbox changes, photo selections
 */
export async function triggerMedium() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Trigger heavy haptic feedback
 * Use for: delete actions, important confirmations
 */
export async function triggerHeavy() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Trigger success feedback
 * Use for: successful save, upload complete, action confirmed
 */
export async function triggerSuccess() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Trigger warning feedback
 * Use for: validation errors, warnings, alerts
 */
export async function triggerWarning() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Trigger error feedback
 * Use for: failed actions, errors, deletions
 */
export async function triggerError() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Trigger selection feedback
 * Use for: picker scrolling, slider adjustments, swipe navigation
 */
export async function triggerSelection() {
  if (!isHapticsEnabled) return;

  try {
    await Haptics.selectionAsync();
  } catch (error) {
    console.debug('Haptics not supported:', error);
  }
}

/**
 * Convenience function to trigger haptic based on type
 */
export async function trigger(type: HapticFeedbackType) {
  switch (type) {
    case HapticFeedbackType.LIGHT:
      return triggerLight();
    case HapticFeedbackType.MEDIUM:
      return triggerMedium();
    case HapticFeedbackType.HEAVY:
      return triggerHeavy();
    case HapticFeedbackType.SUCCESS:
      return triggerSuccess();
    case HapticFeedbackType.WARNING:
      return triggerWarning();
    case HapticFeedbackType.ERROR:
      return triggerError();
    case HapticFeedbackType.SELECTION:
      return triggerSelection();
  }
}

/**
 * Haptic patterns for common interactions
 */
export const HapticPatterns = {
  /**
   * Button press
   */
  buttonPress: () => triggerLight(),

  /**
   * Toggle switch
   */
  toggle: () => triggerMedium(),

  /**
   * Photo favorite/unfavorite
   */
  favorite: () => triggerMedium(),

  /**
   * Photo delete
   */
  delete: () => triggerHeavy(),

  /**
   * Successful save/upload
   */
  saveSuccess: () => triggerSuccess(),

  /**
   * Save/upload error
   */
  saveError: () => triggerError(),

  /**
   * Swipe gesture (left/right)
   */
  swipe: () => triggerSelection(),

  /**
   * Long press
   */
  longPress: () => triggerMedium(),

  /**
   * Pull to refresh
   */
  pullToRefresh: () => triggerLight(),

  /**
   * Modal open/close
   */
  modalToggle: () => triggerLight(),

  /**
   * Tab switch
   */
  tabSwitch: () => triggerSelection(),

  /**
   * Slider/picker change
   */
  sliderChange: () => triggerSelection(),
};

// Export for use in components
export { Haptics };
