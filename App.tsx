import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation';
import { useAppStore } from './src/store/useAppStore';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { AccessibilityProvider } from './src/contexts/AccessibilityContext';
import { initializeMediaStorage } from './src/services/mediaStorageService';
import { initializeSoundEffects, setSoundEffectsEnabled } from './src/services/soundEffectsService';
import { initializeImageCache } from './src/services/imageCacheService';
import { initializeExternalStorage } from './src/services/externalStorageService';
import { setHapticsEnabled } from './src/services/hapticsService';
import { useConnectionNotifications } from './src/hooks/useConnectionNotifications';
import { useDeepLinking } from './src/hooks/useDeepLinking';
import { COLORS } from './src/constants';

function AppContent() {
  const { isInitialized, loadFromStorage, accessibilitySettings } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);

  // Monitor connection requests and show approval notifications
  useConnectionNotifications();

  // Handle deep links (frame:// URLs and universal links)
  useDeepLinking();

  useEffect(() => {
    const initialize = async () => {
      try {
        // Initialize media storage directories
        await initializeMediaStorage();
        // Initialize image cache
        await initializeImageCache();
        // Initialize external storage support
        await initializeExternalStorage();
        // Load app data from storage
        await loadFromStorage();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initialize();
  }, []);

  // Initialize accessibility features after loading settings
  useEffect(() => {
    if (isInitialized && accessibilitySettings) {
      initializeSoundEffects(accessibilitySettings.soundEffects);
      setHapticsEnabled(accessibilitySettings.hapticFeedback);
    }
  }, [isInitialized, accessibilitySettings]);

  if (isLoading || !isInitialized) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading Frame...</Text>
      </View>
    );
  }

  return <AppNavigator />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AccessibilityProvider>
            <StatusBar style="light" />
            <AppContent />
          </AccessibilityProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textSecondary,
  },
});
