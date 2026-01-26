import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, TransitionType } from '../types';
import { clearAllAppData } from '../services';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  TRANSITION_OPTIONS,
  DISPLAY_DURATION_OPTIONS,
} from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, SettingsItem, Card, Button } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function SettingsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isTV } = useTVDetection();
  const {
    slideshowSettings,
    updateSlideshowSettings,
    deviceInfo,
    albums,
    connectedDevices,
  } = useAppStore();

  const getTransitionLabel = (value: TransitionType) => {
    return TRANSITION_OPTIONS.find((opt) => opt.value === value)?.label || value;
  };

  const getDurationLabel = (value: number) => {
    return DISPLAY_DURATION_OPTIONS.find((opt) => opt.value === value)?.label || `${value / 1000}s`;
  };

  const handleTransitionChange = () => {
    Alert.alert('Transition Effect', 'Choose a transition effect', [
      ...TRANSITION_OPTIONS.map((option) => ({
        text: option.label,
        onPress: () =>
          updateSlideshowSettings({ transitionType: option.value as TransitionType }),
      })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDurationChange = () => {
    Alert.alert('Display Duration', 'How long should each photo be displayed?', [
      ...DISPLAY_DURATION_OPTIONS.map((option) => ({
        text: option.label,
        onPress: () => updateSlideshowSettings({ displayDuration: option.value }),
      })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all albums and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear all file system data securely
              await clearAllAppData();

              // Clear AsyncStorage
              await AsyncStorage.clear();

              Alert.alert('Success', 'All data has been cleared. Please restart the app.');
            } catch (error) {
              console.error('Failed to clear data:', error);
              Alert.alert('Error', 'Failed to clear all data. Please try again.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Settings" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Device Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Device</Text>
          <Card padding="none">
            <SettingsItem
              label="Device Name"
              value={deviceInfo?.name || 'Unknown'}
              icon="phone-portrait-outline"
              type="value"
            />
            <SettingsItem
              label="Device Type"
              value={isTV ? 'Android TV' : 'Mobile'}
              icon={isTV ? 'tv-outline' : 'phone-portrait-outline'}
              type="value"
            />
            <SettingsItem
              label="IP Address"
              value={deviceInfo?.ipAddress || 'Not connected'}
              icon="wifi-outline"
              type="value"
            />
          </Card>
        </View>

        {/* Slideshow Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Slideshow</Text>
          <Card padding="none">
            <SettingsItem
              label="Display Settings"
              description="Transitions, timing, overlays"
              icon="tv-outline"
              type="navigation"
              onPress={() => navigation.navigate('DisplaySettings')}
            />
            <SettingsItem
              label="Shuffle Photos"
              icon="shuffle-outline"
              type="toggle"
              toggleValue={slideshowSettings.shuffle}
              onToggleChange={(value) => updateSlideshowSettings({ shuffle: value })}
            />
            <SettingsItem
              label="Loop Slideshow"
              icon="repeat-outline"
              type="toggle"
              toggleValue={slideshowSettings.loop}
              onToggleChange={(value) => updateSlideshowSettings({ loop: value })}
            />
          </Card>
        </View>

        {/* Frame Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frame</Text>
          <Card padding="none">
            <SettingsItem
              label="Schedule"
              description="Auto sleep & wake times"
              icon="time-outline"
              type="navigation"
              onPress={() => navigation.navigate('ScheduleSettings')}
            />
            <SettingsItem
              label="Gesture Controls"
              description="Customize swipe & tap actions"
              icon="hand-left-outline"
              type="navigation"
              onPress={() => navigation.navigate('GestureSettings')}
            />
          </Card>
        </View>

        {/* Frame Profile */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frame Profile</Text>
          <Card padding="none">
            <SettingsItem
              label="Frame Profile"
              description="Name, theme, notifications"
              icon="image-outline"
              type="navigation"
              onPress={() => navigation.navigate('FrameProfile')}
            />
            <SettingsItem
              label="Theme Customization"
              description="Customize colors and appearance"
              icon="color-palette-outline"
              type="navigation"
              onPress={() => navigation.navigate('ThemeCustomization')}
            />
          </Card>
        </View>

        {/* Connections */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connections</Text>
          <Card padding="none">
            <SettingsItem
              label="Web Upload"
              description="Let others upload via web browser"
              icon="globe-outline"
              type="navigation"
              onPress={() => navigation.navigate('WebUpload')}
            />
            <SettingsItem
              label="Live Messages"
              description="Let others send messages to the frame"
              icon="chatbubbles-outline"
              type="navigation"
              onPress={() => navigation.navigate('SendMessage')}
            />
            <SettingsItem
              label="Friends"
              value={`${connectedDevices.length} connected`}
              icon="people-outline"
              type="navigation"
              onPress={() => navigation.navigate('Friends')}
            />
            <SettingsItem
              label="Connection Requests"
              icon="notifications-outline"
              type="navigation"
              onPress={() => navigation.navigate('ConnectionRequests')}
            />
            <SettingsItem
              label="Invite Code"
              description="Share to let others send photos"
              icon="key-outline"
              type="navigation"
              onPress={() => navigation.navigate('InviteCode')}
            />
            <SettingsItem
              label="Connection History"
              description="View past connections and activity"
              icon="time-outline"
              type="navigation"
              onPress={() => navigation.navigate('ConnectionHistory')}
            />
            <SettingsItem
              label="Connection Approval"
              description="Trusted devices, blocked devices, security"
              icon="shield-checkmark-outline"
              type="navigation"
              onPress={() => navigation.navigate('ConnectionApprovalSettings')}
            />
          </Card>
        </View>

        {/* Privacy & Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy & Security</Text>
          <Card padding="none">
            <SettingsItem
              label="Privacy Settings"
              description="App lock, backups, data management"
              icon="shield-checkmark-outline"
              type="navigation"
              onPress={() => navigation.navigate('PrivacySettings')}
            />
          </Card>
        </View>

        {/* Accessibility */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Accessibility</Text>
          <Card padding="none">
            <SettingsItem
              label="Accessibility Settings"
              description="Screen reader, text size, high contrast"
              icon="accessibility-outline"
              type="navigation"
              onPress={() => navigation.navigate('AccessibilitySettings')}
            />
          </Card>
        </View>

        {/* Storage */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Storage</Text>
          <Card padding="none">
            <SettingsItem
              label="Storage Analytics"
              description="View detailed storage usage"
              icon="analytics-outline"
              type="navigation"
              onPress={() => navigation.navigate('Storage')}
            />
            <SettingsItem
              label="Albums"
              value={`${albums.filter(a => !a.isTrashed).length}`}
              icon="albums-outline"
              type="value"
            />
            <SettingsItem
              label="Total Photos"
              value={`${albums.filter(a => !a.isTrashed).reduce((sum, a) => sum + a.photos.length, 0)}`}
              icon="images-outline"
              type="value"
            />
            <SettingsItem
              label="Trash"
              value={`${albums.filter(a => a.isTrashed).length} album(s)`}
              icon="trash-outline"
              type="navigation"
              onPress={() => navigation.navigate('Trash')}
            />
            <SettingsItem
              label="Hidden Photos"
              value={`${albums.reduce((sum, a) => sum + a.photos.filter(p => p.isHidden).length, 0)} photo(s)`}
              icon="eye-off-outline"
              type="navigation"
              onPress={() => navigation.navigate('HiddenPhotos')}
            />
          </Card>
        </View>

        {/* Insights */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Insights</Text>
          <Card padding="none">
            <SettingsItem
              label="Notifications"
              description="View your notifications"
              icon="notifications-outline"
              type="navigation"
              onPress={() => navigation.navigate('Notifications')}
            />
            <SettingsItem
              label="Activity Feed"
              description="See recent activity"
              icon="pulse-outline"
              type="navigation"
              onPress={() => navigation.navigate('ActivityFeed')}
            />
            <SettingsItem
              label="Statistics"
              description="View your library statistics"
              icon="stats-chart-outline"
              type="navigation"
              onPress={() => navigation.navigate('Statistics')}
            />
          </Card>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Card padding="none">
            <SettingsItem
              label="About Frame"
              description="Version, privacy, support"
              icon="information-circle-outline"
              type="navigation"
              onPress={() => navigation.navigate('About')}
            />
          </Card>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.error }]}>
            Danger Zone
          </Text>
          <Button
            title="Clear All Data"
            onPress={handleClearData}
            variant="danger"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
});
