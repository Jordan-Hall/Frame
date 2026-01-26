import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Theme, ThemeColors } from '../types';
import { THEME_PRESETS, DEFAULT_THEME } from '../constants';

const THEME_STORAGE_KEY = '@frame/theme';
const CUSTOM_COLORS_STORAGE_KEY = '@frame/custom_colors';

interface ThemeContextType {
  theme: Theme;
  colors: ThemeColors;
  setTheme: (themeId: string) => void;
  setCustomColors: (customColors: Partial<ThemeColors>) => void;
  availableThemes: Theme[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(DEFAULT_THEME);
  const [customColors, setCustomColorsState] = useState<Partial<ThemeColors> | null>(null);

  // Load theme from storage on mount
  useEffect(() => {
    loadTheme();
    loadCustomColors();
  }, []);

  const loadTheme = async () => {
    try {
      const savedThemeId = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedThemeId) {
        const foundTheme = THEME_PRESETS.find((t) => t.id === savedThemeId);
        if (foundTheme) {
          setThemeState(foundTheme);
        }
      }
    } catch (error) {
      console.error('Failed to load theme:', error);
    }
  };

  const loadCustomColors = async () => {
    try {
      const savedColors = await AsyncStorage.getItem(CUSTOM_COLORS_STORAGE_KEY);
      if (savedColors) {
        setCustomColorsState(JSON.parse(savedColors));
      }
    } catch (error) {
      console.error('Failed to load custom colors:', error);
    }
  };

  const setTheme = async (themeId: string) => {
    const newTheme = THEME_PRESETS.find((t) => t.id === themeId);
    if (newTheme) {
      setThemeState(newTheme);
      try {
        await AsyncStorage.setItem(THEME_STORAGE_KEY, themeId);
      } catch (error) {
        console.error('Failed to save theme:', error);
      }
    }
  };

  const setCustomColors = async (newCustomColors: Partial<ThemeColors>) => {
    setCustomColorsState(newCustomColors);
    try {
      await AsyncStorage.setItem(CUSTOM_COLORS_STORAGE_KEY, JSON.stringify(newCustomColors));
    } catch (error) {
      console.error('Failed to save custom colors:', error);
    }
  };

  // Merge custom colors with theme colors
  const mergedColors: ThemeColors = customColors
    ? { ...theme.colors, ...customColors }
    : theme.colors;

  const value: ThemeContextType = {
    theme,
    colors: mergedColors,
    setTheme,
    setCustomColors,
    availableThemes: THEME_PRESETS,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
