import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Theme, ThemeColors } from '../types';
import { THEME_PRESETS, DEFAULT_THEME } from '../constants';

const THEME_STORAGE_KEY = '@frame/theme';

interface ThemeContextType {
  theme: Theme;
  colors: ThemeColors;
  setTheme: (themeId: string) => void;
  availableThemes: Theme[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(DEFAULT_THEME);

  // Load theme from storage on mount
  useEffect(() => {
    loadTheme();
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

  const value: ThemeContextType = {
    theme,
    colors: theme.colors,
    setTheme,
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
