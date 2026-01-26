import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Button } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type PhotoEditRouteProp = RouteProp<RootStackParamList, 'PhotoEdit'>;

interface EditAction {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  action: () => void;
}

interface Filter {
  id: string;
  label: string;
  preview: string;
}

export function PhotoEditScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<PhotoEditRouteProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { updatePhotoInAlbum, albums } = useAppStore();

  const { mediaId, albumId } = route.params;
  const album = albums.find((a) => a.id === albumId);
  const photo = album?.photos.find((p) => p.id === mediaId);

  const [editedUri, setEditedUri] = useState<string>(photo?.uri || '');
  const [originalUri] = useState<string>(photo?.uri || '');
  const [isSaving, setIsSaving] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [brightness, setBrightness] = useState(1.0); // 0.5 to 1.5
  const [contrast, setContrast] = useState(1.0); // 0.5 to 1.5

  if (!photo || !album) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Photo</Text>
          </View>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Photo not found</Text>
        </View>
      </View>
    );
  }

  const applyRotation = async (degrees: number) => {
    try {
      const result = await ImageManipulator.manipulateAsync(
        editedUri,
        [{ rotate: degrees }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );
      setEditedUri(result.uri);
      setRotation((prev) => (prev + degrees) % 360);
    } catch (error) {
      console.error('Failed to rotate image:', error);
      Alert.alert('Error', 'Failed to rotate image');
    }
  };

  const applyCrop = async () => {
    try {
      // Get image dimensions first
      const imageInfo = await ImageManipulator.manipulateAsync(editedUri, [], {});
      const { width, height } = imageInfo;

      // Crop to square from center
      const size = Math.min(width, height);
      const originX = (width - size) / 2;
      const originY = (height - size) / 2;

      const result = await ImageManipulator.manipulateAsync(
        editedUri,
        [
          {
            crop: {
              originX,
              originY,
              width: size,
              height: size,
            },
          },
        ],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );
      setEditedUri(result.uri);
    } catch (error) {
      console.error('Failed to crop image:', error);
      Alert.alert('Error', 'Failed to crop image');
    }
  };

  const applyFilter = async (filterId: string) => {
    try {
      if (filterId === 'none') {
        setEditedUri(originalUri);
        setSelectedFilter(null);
        setBrightness(1.0);
        setContrast(1.0);
        return;
      }

      // Note: expo-image-manipulator has limited filter support
      // For production, consider using react-native-image-filter-kit or expo-gl with shaders
      // For now, we'll provide brightness/contrast adjustments via manual editing

      switch (filterId) {
        case 'grayscale':
        case 'sepia':
          Alert.alert(
            'Filter Preview',
            'Advanced color filters require additional libraries. Use brightness and contrast adjustments below for now.',
            [{ text: 'OK' }]
          );
          setSelectedFilter(filterId);
          break;
        case 'brighten':
          setBrightness(1.3);
          setContrast(1.1);
          setSelectedFilter(filterId);
          break;
        case 'darken':
          setBrightness(0.7);
          setContrast(1.1);
          setSelectedFilter(filterId);
          break;
        default:
          setSelectedFilter(filterId);
      }
    } catch (error) {
      console.error('Failed to apply filter:', error);
      Alert.alert('Error', 'Failed to apply filter');
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);

      // Create a new filename with timestamp
      const timestamp = Date.now();
      const newFilename = `edited_${timestamp}_${photo.filename}`;
      const newPath = `${FileSystem.documentDirectory}${newFilename}`;

      // Copy the edited image to permanent storage
      await FileSystem.copyAsync({
        from: editedUri,
        to: newPath,
      });

      // Update the photo in the store
      updatePhotoInAlbum(albumId, mediaId, { uri: newPath, filename: newFilename });

      Alert.alert('Success', 'Photo saved successfully', [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error) {
      console.error('Failed to save edited photo:', error);
      Alert.alert('Error', 'Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const editActions: EditAction[] = [
    {
      id: 'rotate-left',
      label: 'Rotate Left',
      icon: 'arrow-undo-outline',
      action: () => applyRotation(-90),
    },
    {
      id: 'rotate-right',
      label: 'Rotate Right',
      icon: 'arrow-redo-outline',
      action: () => applyRotation(90),
    },
    {
      id: 'crop',
      label: 'Crop Square',
      icon: 'crop-outline',
      action: applyCrop,
    },
    {
      id: 'flip',
      label: 'Flip',
      icon: 'swap-horizontal-outline',
      action: async () => {
        try {
          const result = await ImageManipulator.manipulateAsync(
            editedUri,
            [{ flip: ImageManipulator.FlipType.Horizontal }],
            { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
          );
          setEditedUri(result.uri);
        } catch (error) {
          Alert.alert('Error', 'Failed to flip image');
        }
      },
    },
  ];

  const filters: Filter[] = [
    { id: 'none', label: 'Original', preview: '🎨' },
    { id: 'grayscale', label: 'B&W', preview: '⚪' },
    { id: 'sepia', label: 'Sepia', preview: '🟤' },
    { id: 'brighten', label: 'Bright', preview: '☀️' },
    { id: 'darken', label: 'Dark', preview: '🌙' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => {
              Alert.alert('Discard Changes?', 'Your changes will be lost.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
              ]);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Photo</Text>
        </View>
        <TouchableOpacity onPress={handleSave} disabled={isSaving}>
          <Text style={[styles.saveText, isSaving && styles.saveTextDisabled]}>
            {isSaving ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Preview */}
        <View style={styles.previewContainer}>
          <Image source={{ uri: editedUri }} style={styles.previewImage} resizeMode="contain" />
          {isSaving && (
            <View style={styles.savingOverlay}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.savingText}>Saving changes...</Text>
            </View>
          )}
        </View>

        {/* Edit Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Edit Tools</Text>
          <View style={styles.actionsGrid}>
            {editActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={styles.actionButton}
                onPress={action.action}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name={action.icon} size={24} color={colors.primary} />
                </View>
                <Text style={styles.actionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Filters */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Filters</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContainer}
          >
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter.id}
                style={[
                  styles.filterButton,
                  selectedFilter === filter.id && styles.filterButtonSelected,
                ]}
                onPress={() => applyFilter(filter.id)}
              >
                <Text style={styles.filterPreview}>{filter.preview}</Text>
                <Text
                  style={[
                    styles.filterLabel,
                    selectedFilter === filter.id && styles.filterLabelSelected,
                  ]}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={[styles.infoBox, { marginTop: SPACING.sm }]}>
            <Ionicons name="flask-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.infoText, { fontSize: FONT_SIZES.xs }]}>
              Note: Advanced color filters (B&W, Sepia) require additional libraries and will be
              added in a future update. Use brightness/contrast for now.
            </Text>
          </View>
        </View>

        {/* Adjustments */}
        {selectedFilter && selectedFilter !== 'none' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Adjustments</Text>
            <View style={styles.adjustmentRow}>
              <Ionicons name="sunny-outline" size={20} color={colors.text} />
              <Text style={styles.adjustmentLabel}>Brightness</Text>
              <Text style={styles.adjustmentValue}>{brightness.toFixed(2)}</Text>
            </View>
            <View style={styles.adjustmentRow}>
              <Ionicons name="contrast-outline" size={20} color={colors.text} />
              <Text style={styles.adjustmentLabel}>Contrast</Text>
              <Text style={styles.adjustmentValue}>{contrast.toFixed(2)}</Text>
            </View>
            <View style={[styles.infoBox, { marginTop: SPACING.sm }]}>
              <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.infoText, { fontSize: FONT_SIZES.xs }]}>
                Brightness and contrast sliders will be added in the next update.
              </Text>
            </View>
          </View>
        )}

        {/* Info */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={20} color={colors.textSecondary} />
          <Text style={styles.infoText}>
            Edits will create a new version of your photo. The original will be preserved.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
    },
    headerTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
    },
    backButton: {
      padding: SPACING.xs,
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: SPACING.md,
      paddingBottom: SPACING.xxl,
    },
    errorContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    errorText: {
      fontSize: FONT_SIZES.lg,
      color: colors.textSecondary,
    },
    saveText: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.primary,
    },
    saveTextDisabled: {
      opacity: 0.5,
    },
    previewContainer: {
      width: '100%',
      height: 400,
      backgroundColor: colors.backgroundSecondary,
      borderRadius: BORDER_RADIUS.md,
      marginBottom: SPACING.xl,
      overflow: 'hidden',
    },
    previewImage: {
      width: '100%',
      height: '100%',
    },
    savingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    savingText: {
      marginTop: SPACING.sm,
      fontSize: FONT_SIZES.md,
      color: '#FFFFFF',
    },
    section: {
      marginBottom: SPACING.xl,
    },
    sectionTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.md,
    },
    actionsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.md,
    },
    actionButton: {
      width: '22%',
      alignItems: 'center',
    },
    actionIcon: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.cardBackground,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: SPACING.xs,
    },
    actionLabel: {
      fontSize: FONT_SIZES.xs,
      color: colors.text,
      textAlign: 'center',
    },
    filtersContainer: {
      gap: SPACING.sm,
      paddingVertical: SPACING.xs,
    },
    filterButton: {
      width: 80,
      height: 90,
      borderRadius: BORDER_RADIUS.md,
      backgroundColor: colors.cardBackground,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.sm,
    },
    filterButtonSelected: {
      backgroundColor: colors.primary,
    },
    filterPreview: {
      fontSize: 32,
      marginBottom: SPACING.xs,
    },
    filterLabel: {
      fontSize: FONT_SIZES.xs,
      color: colors.text,
      textAlign: 'center',
    },
    filterLabelSelected: {
      color: '#FFFFFF',
    },
    infoBox: {
      flexDirection: 'row',
      backgroundColor: colors.cardBackground,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      gap: SPACING.sm,
      marginTop: SPACING.md,
    },
    infoText: {
      flex: 1,
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    adjustmentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.cardBackground,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.sm,
      gap: SPACING.sm,
    },
    adjustmentLabel: {
      flex: 1,
      fontSize: FONT_SIZES.md,
      color: colors.text,
    },
    adjustmentValue: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.primary,
      fontFamily: 'monospace',
    },
  });
