import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { MediaItem, MediaDisplaySettings } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';

interface DisplaySettingsEditorProps {
  visible: boolean;
  media: MediaItem;
  onClose: () => void;
  onSave: (settings: MediaDisplaySettings) => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const DEFAULT_SETTINGS: MediaDisplaySettings = {
  fitMode: 'contain',
  rotation: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
  flipHorizontal: false,
  flipVertical: false,
  brightness: 1,
  contrast: 1,
};

export function DisplaySettingsEditor({
  visible,
  media,
  onClose,
  onSave,
}: DisplaySettingsEditorProps) {
  const [settings, setSettings] = useState<MediaDisplaySettings>(
    media.displaySettings || DEFAULT_SETTINGS
  );

  useEffect(() => {
    setSettings(media.displaySettings || DEFAULT_SETTINGS);
  }, [media.id, media.displaySettings]);

  const updateSetting = <K extends keyof MediaDisplaySettings>(
    key: K,
    value: MediaDisplaySettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleRotate = (direction: 'cw' | 'ccw') => {
    const rotations: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
    const currentIdx = rotations.indexOf(settings.rotation);
    const newIdx = direction === 'cw' 
      ? (currentIdx + 1) % 4 
      : (currentIdx + 3) % 4;
    updateSetting('rotation', rotations[newIdx]);
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const handleSave = () => {
    onSave(settings);
    onClose();
  };

  // Preview transform style
  const getPreviewStyle = () => {
    const transforms: any[] = [];
    
    if (settings.rotation !== 0) {
      transforms.push({ rotate: `${settings.rotation}deg` });
    }
    if (settings.zoom !== 1) {
      transforms.push({ scale: settings.zoom });
    }
    if (settings.flipHorizontal) {
      transforms.push({ scaleX: -1 });
    }
    if (settings.flipVertical) {
      transforms.push({ scaleY: -1 });
    }
    
    return transforms.length > 0 ? { transform: transforms } : {};
  };

  const fitModes: { value: MediaDisplaySettings['fitMode']; label: string; icon: string }[] = [
    { value: 'contain', label: 'Fit', icon: 'scan-outline' },
    { value: 'cover', label: 'Fill', icon: 'expand-outline' },
    { value: 'fill', label: 'Stretch', icon: 'resize-outline' },
    { value: 'smart', label: 'Smart', icon: 'sparkles-outline' },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Display Settings</Text>
          <TouchableOpacity onPress={handleSave} style={styles.headerButton}>
            <Text style={styles.saveButton}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Preview */}
          <View style={styles.previewContainer}>
            <View style={styles.previewWrapper}>
              <Image
                source={{ uri: media.uri }}
                style={[
                  styles.previewImage,
                  getPreviewStyle(),
                  { opacity: settings.brightness },
                ]}
                resizeMode={
                  settings.fitMode === 'fill' ? 'stretch' :
                  settings.fitMode === 'cover' ? 'cover' : 'contain'
                }
              />
            </View>
          </View>

          {/* Fit Mode */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Fit Mode</Text>
            <View style={styles.fitModeGrid}>
              {fitModes.map((mode) => (
                <TouchableOpacity
                  key={mode.value}
                  style={[
                    styles.fitModeButton,
                    settings.fitMode === mode.value && styles.fitModeButtonActive,
                  ]}
                  onPress={() => updateSetting('fitMode', mode.value)}
                >
                  <Ionicons
                    name={mode.icon as any}
                    size={24}
                    color={settings.fitMode === mode.value ? COLORS.primary : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.fitModeLabel,
                      settings.fitMode === mode.value && styles.fitModeLabelActive,
                    ]}
                  >
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Rotation */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Rotation</Text>
            <View style={styles.rotationControls}>
              <TouchableOpacity
                style={styles.rotateButton}
                onPress={() => handleRotate('ccw')}
              >
                <Ionicons name="refresh-outline" size={28} color={COLORS.text} style={{ transform: [{ scaleX: -1 }] }} />
                <Text style={styles.rotateLabel}>-90°</Text>
              </TouchableOpacity>
              
              <View style={styles.rotationValue}>
                <Text style={styles.rotationValueText}>{settings.rotation}°</Text>
              </View>
              
              <TouchableOpacity
                style={styles.rotateButton}
                onPress={() => handleRotate('cw')}
              >
                <Ionicons name="refresh-outline" size={28} color={COLORS.text} />
                <Text style={styles.rotateLabel}>+90°</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Zoom */}
          <View style={styles.section}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sectionTitle}>Zoom</Text>
              <Text style={styles.sliderValue}>{Math.round(settings.zoom * 100)}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={3}
              step={0.1}
              value={settings.zoom}
              onValueChange={(value) => updateSetting('zoom', value)}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />
          </View>

          {/* Pan X */}
          <View style={styles.section}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sectionTitle}>Horizontal Position</Text>
              <Text style={styles.sliderValue}>{Math.round(settings.panX * 100)}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={-1}
              maximumValue={1}
              step={0.05}
              value={settings.panX}
              onValueChange={(value) => updateSetting('panX', value)}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />
          </View>

          {/* Pan Y */}
          <View style={styles.section}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sectionTitle}>Vertical Position</Text>
              <Text style={styles.sliderValue}>{Math.round(settings.panY * 100)}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={-1}
              maximumValue={1}
              step={0.05}
              value={settings.panY}
              onValueChange={(value) => updateSetting('panY', value)}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />
          </View>

          {/* Flip */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Flip</Text>
            <View style={styles.flipControls}>
              <TouchableOpacity
                style={[
                  styles.flipButton,
                  settings.flipHorizontal && styles.flipButtonActive,
                ]}
                onPress={() => updateSetting('flipHorizontal', !settings.flipHorizontal)}
              >
                <Ionicons
                  name="swap-horizontal"
                  size={24}
                  color={settings.flipHorizontal ? COLORS.primary : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.flipLabel,
                    settings.flipHorizontal && styles.flipLabelActive,
                  ]}
                >
                  Horizontal
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.flipButton,
                  settings.flipVertical && styles.flipButtonActive,
                ]}
                onPress={() => updateSetting('flipVertical', !settings.flipVertical)}
              >
                <Ionicons
                  name="swap-vertical"
                  size={24}
                  color={settings.flipVertical ? COLORS.primary : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.flipLabel,
                    settings.flipVertical && styles.flipLabelActive,
                  ]}
                >
                  Vertical
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Brightness */}
          <View style={styles.section}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sectionTitle}>Brightness</Text>
              <Text style={styles.sliderValue}>{Math.round(settings.brightness * 100)}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0.3}
              maximumValue={1.5}
              step={0.05}
              value={settings.brightness}
              onValueChange={(value) => updateSetting('brightness', value)}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />
          </View>

          {/* Reset Button */}
          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Ionicons name="refresh" size={20} color={COLORS.warning} />
            <Text style={styles.resetButtonText}>Reset to Default</Text>
          </TouchableOpacity>

          <View style={{ height: SPACING.xxl }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: SPACING.xl,
  },
  headerButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  saveButton: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  previewWrapper: {
    width: SCREEN_WIDTH - SPACING.md * 4,
    height: 200,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  fitModeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fitModeButton: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.xs,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  fitModeButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight || 'rgba(108, 99, 255, 0.1)',
  },
  fitModeLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  fitModeLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  rotationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  rotateButton: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  rotateLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  rotationValue: {
    paddingHorizontal: SPACING.xl,
  },
  rotationValueText: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  sliderValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  flipControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  flipButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.xs,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  flipButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight || 'rgba(108, 99, 255, 0.1)',
  },
  flipLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  flipLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  resetButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.warning,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
});
