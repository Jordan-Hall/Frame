import { useCallback, useRef } from 'react';
import {
  GestureResponderEvent,
  PanResponder,
  PanResponderGestureState,
  Dimensions,
} from 'react-native';
import { GestureSettings, GestureAction } from '../types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = 50;
const SWIPE_VELOCITY_THRESHOLD = 0.3;
const DOUBLE_TAP_DELAY = 300;
const LONG_PRESS_DELAY = 500;

interface UseGesturesProps {
  settings: GestureSettings;
  onAction: (action: GestureAction) => void;
  enabled?: boolean;
}

interface UseGesturesReturn {
  panResponder: ReturnType<typeof PanResponder.create>;
}

export function useGestures({
  settings,
  onAction,
  enabled = true,
}: UseGesturesProps): UseGesturesReturn {
  const lastTapRef = useRef<number>(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);

  const handleAction = useCallback(
    (action: GestureAction) => {
      if (enabled && action !== 'next') {
        // 'next' is a placeholder, we always call onAction
        onAction(action);
      } else if (enabled) {
        onAction(action);
      }
    },
    [enabled, onAction]
  );

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    isLongPressRef.current = false;
  }, []);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => enabled,
    onMoveShouldSetPanResponder: (_, gestureState) => {
      // Only respond to movement if it's significant
      return (
        enabled &&
        (Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10)
      );
    },

    onPanResponderGrant: (evt: GestureResponderEvent) => {
      // Start long press timer
      isLongPressRef.current = false;
      longPressTimerRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        handleAction(settings.longPressAction);
      }, LONG_PRESS_DELAY);
    },

    onPanResponderMove: (_, gestureState: PanResponderGestureState) => {
      // If we've moved, cancel long press
      if (Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10) {
        clearLongPressTimer();
      }
    },

    onPanResponderRelease: (
      evt: GestureResponderEvent,
      gestureState: PanResponderGestureState
    ) => {
      clearLongPressTimer();

      // If it was a long press, don't process other gestures
      if (isLongPressRef.current) {
        return;
      }

      const { dx, dy, vx, vy } = gestureState;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      // Check for swipe
      const isHorizontalSwipe =
        absDx > SWIPE_THRESHOLD &&
        absDx > absDy &&
        Math.abs(vx) > SWIPE_VELOCITY_THRESHOLD;

      const isVerticalSwipe =
        absDy > SWIPE_THRESHOLD &&
        absDy > absDx &&
        Math.abs(vy) > SWIPE_VELOCITY_THRESHOLD;

      if (isHorizontalSwipe) {
        if (dx > 0) {
          handleAction(settings.swipeRightAction);
        } else {
          handleAction(settings.swipeLeftAction);
        }
        return;
      }

      if (isVerticalSwipe) {
        if (dy > 0) {
          handleAction(settings.swipeDownAction);
        } else {
          handleAction(settings.swipeUpAction);
        }
        return;
      }

      // Check for tap (no significant movement)
      if (absDx < 10 && absDy < 10) {
        const now = Date.now();
        if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
          // Double tap
          handleAction(settings.doubleTapAction);
          lastTapRef.current = 0;
        } else {
          // Single tap - wait to see if it's a double tap
          lastTapRef.current = now;
          setTimeout(() => {
            if (lastTapRef.current === now) {
              // It was a single tap (no second tap came)
              // Single tap usually just toggles controls, handled by parent
            }
          }, DOUBLE_TAP_DELAY);
        }
      }
    },

    onPanResponderTerminate: () => {
      clearLongPressTimer();
    },
  });

  return { panResponder };
}

// Utility function to get gesture description
export function getGestureActionLabel(action: GestureAction): string {
  switch (action) {
    case 'next':
      return 'Next photo';
    case 'previous':
      return 'Previous photo';
    case 'play_pause':
      return 'Play/Pause';
    case 'toggle_info':
      return 'Show photo info';
    case 'toggle_favorite':
      return 'Toggle favorite';
    case 'hide_photo':
      return 'Hide photo';
    case 'exit':
      return 'Exit slideshow';
    case 'show_menu':
      return 'Show menu';
    default:
      return action;
  }
}

export const GESTURE_ACTION_OPTIONS: { label: string; value: GestureAction }[] = [
  { label: 'Next photo', value: 'next' },
  { label: 'Previous photo', value: 'previous' },
  { label: 'Play/Pause', value: 'play_pause' },
  { label: 'Show photo info', value: 'toggle_info' },
  { label: 'Toggle favorite', value: 'toggle_favorite' },
  { label: 'Hide photo', value: 'hide_photo' },
  { label: 'Exit slideshow', value: 'exit' },
  { label: 'Show menu', value: 'show_menu' },
];
