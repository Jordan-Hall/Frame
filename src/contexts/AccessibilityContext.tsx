import React, { createContext, useContext, useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from './ThemeContext';
import type { ThemeColors } from '../types';

interface AccessibilityContextType {
  // Adjusted colors based on accessibility settings
  colors: ThemeColors;
  // Adjusted font sizes based on accessibility settings
  fontSize: (base: number) => number;
  // Whether reduced motion is enabled
  reducedMotion: boolean;
  // Whether haptic feedback is enabled
  hapticEnabled: boolean;
  // Whether sound effects are enabled
  soundEnabled: boolean;
  // Font weight adjustment
  fontWeight: (base: string) => string;
  // Border width adjustment for button shapes
  borderWidth: (base: number) => number;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const { accessibilitySettings } = useAppStore();
  const { colors: themeColors } = useTheme();

  const adjustedColors = useMemo((): ThemeColors => {
    if (!accessibilitySettings.highContrastMode && !accessibilitySettings.increaseContrast) {
      return themeColors;
    }

    // Apply high contrast adjustments
    const contrast = accessibilitySettings.highContrastMode ? 0.3 : 0.15;

    return {
      ...themeColors,
      // Make text more contrasting
      text: '#FFFFFF',
      textSecondary: adjustContrast(themeColors.textSecondary, contrast, true),
      textMuted: adjustContrast(themeColors.textMuted, contrast, true),

      // Make borders more visible
      border: adjustContrast(themeColors.border, contrast, true),

      // Increase primary color contrast
      primary: adjustContrast(themeColors.primary, contrast, true),

      // Make backgrounds darker for better contrast
      background: adjustContrast(themeColors.background, -contrast, false),
      backgroundSecondary: adjustContrast(themeColors.backgroundSecondary, -contrast, false),
      cardBackground: adjustContrast(themeColors.cardBackground, -contrast, false),
    };
  }, [themeColors, accessibilitySettings.highContrastMode, accessibilitySettings.increaseContrast]);

  const fontSize = useMemo(
    () => (base: number) => {
      let scale = accessibilitySettings.fontScale;
      if (accessibilitySettings.largeText) {
        scale *= 1.2;
      }
      return Math.round(base * scale);
    },
    [accessibilitySettings.fontScale, accessibilitySettings.largeText]
  );

  const fontWeight = useMemo(
    () => (base: string) => {
      if (!accessibilitySettings.boldText) return base;

      const weights: Record<string, string> = {
        '300': '500',
        '400': '600',
        '500': '700',
        '600': '800',
        '700': '900',
        'normal': '600',
        'bold': '800',
      };

      return weights[base] || base;
    },
    [accessibilitySettings.boldText]
  );

  const borderWidth = useMemo(
    () => (base: number) => {
      if (!accessibilitySettings.buttonShapes) return base;
      return Math.max(base, 2);
    },
    [accessibilitySettings.buttonShapes]
  );

  const value: AccessibilityContextType = {
    colors: adjustedColors,
    fontSize,
    reducedMotion: accessibilitySettings.reducedMotion,
    hapticEnabled: accessibilitySettings.hapticFeedback,
    soundEnabled: accessibilitySettings.soundEffects,
    fontWeight,
    borderWidth,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return context;
}

// Helper function to adjust color contrast
function adjustContrast(color: string, amount: number, lighten: boolean): string {
  // Parse hex color
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Adjust brightness
  const adjust = (value: number) => {
    const delta = lighten ? amount * 255 : -amount * 255;
    return Math.max(0, Math.min(255, value + delta));
  };

  const newR = Math.round(adjust(r));
  const newG = Math.round(adjust(g));
  const newB = Math.round(adjust(b));

  // Convert back to hex
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}
