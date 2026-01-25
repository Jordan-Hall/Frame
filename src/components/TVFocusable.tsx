import React, { useState, useRef, useCallback } from 'react';
import {
  TouchableOpacity,
  View,
  StyleSheet,
  ViewStyle,
  Platform,
  findNodeHandle,
} from 'react-native';
import { COLORS, BORDER_RADIUS } from '../constants';

interface TVFocusableProps {
  children: React.ReactNode;
  onPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  style?: ViewStyle;
  focusedStyle?: ViewStyle;
  hasTVPreferredFocus?: boolean;
  nextFocusUp?: number;
  nextFocusDown?: number;
  nextFocusLeft?: number;
  nextFocusRight?: number;
  disabled?: boolean;
}

export function TVFocusable({
  children,
  onPress,
  onFocus,
  onBlur,
  style,
  focusedStyle,
  hasTVPreferredFocus = false,
  nextFocusUp,
  nextFocusDown,
  nextFocusLeft,
  nextFocusRight,
  disabled = false,
}: TVFocusableProps) {
  const [isFocused, setIsFocused] = useState(false);
  const ref = useRef<TouchableOpacity>(null);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    onFocus?.();
  }, [onFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    onBlur?.();
  }, [onBlur]);

  const combinedStyle = [
    styles.container,
    style,
    isFocused && styles.focused,
    isFocused && focusedStyle,
    disabled && styles.disabled,
  ];

  // On TV, we use TouchableOpacity which handles focus automatically
  if (Platform.isTV) {
    return (
      <TouchableOpacity
        ref={ref}
        style={combinedStyle}
        onPress={onPress}
        onFocus={handleFocus}
        onBlur={handleBlur}
        activeOpacity={0.8}
        disabled={disabled}
        hasTVPreferredFocus={hasTVPreferredFocus}
        nextFocusUp={nextFocusUp}
        nextFocusDown={nextFocusDown}
        nextFocusLeft={nextFocusLeft}
        nextFocusRight={nextFocusRight}
      >
        {children}
      </TouchableOpacity>
    );
  }

  // On mobile, just use a regular TouchableOpacity
  return (
    <TouchableOpacity
      style={[styles.container, style, disabled && styles.disabled]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={disabled}
    >
      {children}
    </TouchableOpacity>
  );
}

// A wrapper component for TV navigation grids
interface TVGridProps {
  children: React.ReactNode;
  columns?: number;
  style?: ViewStyle;
}

export function TVGrid({ children, columns = 3, style }: TVGridProps) {
  return (
    <View style={[styles.grid, { flexDirection: 'row', flexWrap: 'wrap' }, style]}>
      {React.Children.map(children, (child, index) => (
        <View
          style={{
            width: `${100 / columns}%`,
            padding: 4,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 3,
    borderColor: 'transparent',
    borderRadius: BORDER_RADIUS.md,
  },
  focused: {
    borderColor: COLORS.primary,
    transform: [{ scale: 1.02 }],
  },
  disabled: {
    opacity: 0.5,
  },
  grid: {
    width: '100%',
  },
});
