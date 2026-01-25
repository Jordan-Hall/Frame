import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Button, TVFocusable } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const THEME_COLORS = [
  { name: 'Purple', primary: '#6C63FF', background: '#1a1a2e' },
  { name: 'Blue', primary: '#3B82F6', background: '#0f172a' },
  { name: 'Green', primary: '#10B981', background: '#14201e' },
  { name: 'Orange', primary: '#F59E0B', background: '#1e1a14' },
  { name: 'Pink', primary: '#EC4899', background: '#1e1419' },
  { name: 'Teal', primary: '#14B8A6', background: '#141e1e' },
];

export function FrameProfileScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { isTV } = useTVDetection();
  const { frameSettings, updateFrameSettings, deviceInfo } = useAppStore();

  const [frameName, setFrameName] = useState(frameSettings.name || 'My Frame');
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(0);

  const handleSave = () => {
    updateFrameSettings({ name: frameName });
    setIsEditing(false);
    Alert.alert('Saved', 'Frame profile updated successfully.');
  };

  const handleThemeSelect = (index: number) => {
    setSelectedTheme(index);
    // Theme would need to be applied app-wide via context
    Alert.alert(
      'Theme Selected',
      `${THEME_COLORS[index].name} theme selected. Full theme support coming soon!`
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Frame Profile"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Frame Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Ionicons name="image" size={48} color={COLORS.primary} />
          </View>
          <TouchableOpacity style={styles.changeAvatarButton}>
            <Text style={styles.changeAvatarText}>Change Photo</Text>
          </TouchableOpacity>
        </View>

        {/* Frame Name */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frame Name</Text>
          <View style={styles.nameContainer}>
            {isEditing ? (
              <TextInput
                style={styles.nameInput}
                value={frameName}
                onChangeText={setFrameName}
                placeholder="Enter frame name"
                placeholderTextColor={COLORS.textSecondary}
                autoFocus
                maxLength={30}
              />
            ) : (
              <Text style={styles.nameText}>{frameName}</Text>
            )}
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                if (isEditing) {
                  handleSave();
                } else {
                  setIsEditing(true);
                }
              }}
            >
              <Ionicons
                name={isEditing ? 'checkmark' : 'pencil'}
                size={20}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.helperText}>
            This name will be shown to friends when they connect.
          </Text>
        </View>

        {/* Device Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Device Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Device ID</Text>
              <Text style={styles.infoValue}>
                {deviceInfo?.id.slice(0, 8) || 'Unknown'}...
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Device Type</Text>
              <Text style={styles.infoValue}>
                {deviceInfo?.isTV ? 'TV / Display' : 'Mobile'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>IP Address</Text>
              <Text style={styles.infoValue}>
                {deviceInfo?.ipAddress || 'Not connected'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invite Code</Text>
              <Text style={styles.infoValue}>{frameSettings.inviteCode}</Text>
            </View>
          </View>
        </View>

        {/* Theme Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Theme</Text>
          <View style={styles.themesGrid}>
            {THEME_COLORS.map((theme, index) => (
              <TVFocusable
                key={theme.name}
                onPress={() => handleThemeSelect(index)}
                style={StyleSheet.flatten(selectedTheme === index ? [styles.themeOption, styles.themeOptionSelected] : [styles.themeOption])}
              >
                <View
                  style={[
                    styles.themePreview,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <View
                    style={[
                      styles.themeAccent,
                      { backgroundColor: theme.primary },
                    ]}
                  />
                </View>
                <Text style={styles.themeName}>{theme.name}</Text>
                {selectedTheme === index && (
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={COLORS.primary}
                    style={styles.themeCheck}
                  />
                )}
              </TVFocusable>
            ))}
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification Settings</Text>
          <View style={styles.settingsCard}>
            <TouchableOpacity
              style={styles.settingRow}
              onPress={() =>
                updateFrameSettings({
                  notifyOnNewPhotos: !frameSettings.notifyOnNewPhotos,
                })
              }
            >
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>New Photo Alerts</Text>
                <Text style={styles.settingDescription}>
                  Show notification when new photos arrive
                </Text>
              </View>
              <View
                style={[
                  styles.toggle,
                  frameSettings.notifyOnNewPhotos && styles.toggleOn,
                ]}
              >
                <View
                  style={[
                    styles.toggleKnob,
                    frameSettings.notifyOnNewPhotos && styles.toggleKnobOn,
                  ]}
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingRow}
              onPress={() =>
                updateFrameSettings({
                  notifyOnReactions: !frameSettings.notifyOnReactions,
                })
              }
            >
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Reaction Alerts</Text>
                <Text style={styles.settingDescription}>
                  Notify when someone reacts to a photo
                </Text>
              </View>
              <View
                style={[
                  styles.toggle,
                  frameSettings.notifyOnReactions && styles.toggleOn,
                ]}
              >
                <View
                  style={[
                    styles.toggleKnob,
                    frameSettings.notifyOnReactions && styles.toggleKnobOn,
                  ]}
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingRow}
              onPress={() =>
                updateFrameSettings({
                  notifySound: !frameSettings.notifySound,
                })
              }
            >
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Sound</Text>
                <Text style={styles.settingDescription}>
                  Play sound with notifications
                </Text>
              </View>
              <View
                style={[
                  styles.toggle,
                  frameSettings.notifySound && styles.toggleOn,
                ]}
              >
                <View
                  style={[
                    styles.toggleKnob,
                    frameSettings.notifySound && styles.toggleKnobOn,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Share Invite */}
        <View style={styles.section}>
          <Button
            title="Share Invite Code"
            onPress={() => navigation.navigate('InviteCode')}
            variant="primary"
            icon={<Ionicons name="share-outline" size={18} color={COLORS.text} />}
          />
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
  content: {
    padding: SPACING.md,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  changeAvatarButton: {
    padding: SPACING.sm,
  },
  changeAvatarText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: SPACING.sm,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  nameText: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  nameInput: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    padding: 0,
  },
  editButton: {
    padding: SPACING.sm,
  },
  helperText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  infoCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  themeOption: {
    width: '30%',
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  themeOptionSelected: {
    borderColor: COLORS.primary,
  },
  themePreview: {
    width: 60,
    height: 40,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    marginBottom: SPACING.xs,
  },
  themeAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 8,
  },
  themeName: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text,
    fontWeight: '500',
  },
  themeCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  settingsCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  settingDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    padding: 2,
  },
  toggleOn: {
    backgroundColor: COLORS.primary,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.text,
  },
  toggleKnobOn: {
    alignSelf: 'flex-end',
  },
});
