import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Card, Button } from '../components';

const PRESET_COLORS = {
  primary: ['#6C63FF', '#FF6B9D', '#4ECDC4', '#F39C12', '#E74C3C', '#9B59B6', '#3498DB'],
  accent: ['#FFD93D', '#FF6B9D', '#4ECDC4', '#6C63FF', '#F39C12', '#E74C3C'],
  background: ['#0F0E17', '#1a1a2e', '#16213e', '#2C3E50', '#34495E'],
};

export function ThemeCustomizationScreen() {
  const navigation = useNavigation();
  const { colors, setCustomColors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [customPrimary, setCustomPrimary] = useState(colors.primary);
  const [customAccent, setCustomAccent] = useState(colors.accent);
  const [customBackground, setCustomBackground] = useState(colors.background);

  const handleSave = () => {
    setCustomColors({
      primary: customPrimary,
      accent: customAccent,
      background: customBackground,
    });
    Alert.alert('Theme Saved', 'Your custom theme has been applied', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Theme',
      'Reset to default theme colors?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setCustomPrimary(COLORS.primary);
            setCustomAccent(COLORS.accent);
            setCustomBackground(COLORS.background);
          },
        },
      ]
    );
  };

  const renderColorPicker = (
    title: string,
    selectedColor: string,
    colors: string[],
    onSelect: (color: string) => void
  ) => (
    <Card style={styles.pickerCard}>
      <Text style={styles.pickerTitle}>{title}</Text>
      <View style={styles.colorGrid}>
        {colors.map((color) => (
          <TouchableOpacity
            key={color}
            style={[
              styles.colorOption,
              { backgroundColor: color },
              selectedColor === color && styles.colorOptionSelected,
            ]}
            onPress={() => onSelect(color)}
          >
            {selectedColor === color && (
              <Ionicons name="checkmark" size={24} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <Header title="Theme Customization" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Customize Your Theme</Text>
          <Text style={styles.subtitle}>Choose colors for your Frame experience</Text>
        </View>

        {/* Preview Card */}
        <Card
          style={[
            styles.previewCard,
            { backgroundColor: customBackground },
          ]}
        >
          <Text style={[styles.previewTitle, { color: customPrimary }]}>
            Preview
          </Text>
          <Text style={styles.previewText}>
            This is how your custom theme will look
          </Text>
          <View style={styles.previewButtons}>
            <View
              style={[styles.previewButton, { backgroundColor: customPrimary }]}
            >
              <Text style={styles.previewButtonText}>Primary</Text>
            </View>
            <View
              style={[styles.previewButton, { backgroundColor: customAccent }]}
            >
              <Text style={styles.previewButtonText}>Accent</Text>
            </View>
          </View>
        </Card>

        {/* Color Pickers */}
        {renderColorPicker('Primary Color', customPrimary, PRESET_COLORS.primary, setCustomPrimary)}
        {renderColorPicker('Accent Color', customAccent, PRESET_COLORS.accent, setCustomAccent)}
        {renderColorPicker('Background Color', customBackground, PRESET_COLORS.background, setCustomBackground)}

        {/* Info Box */}
        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Ionicons name="information-circle-outline" size={24} color={colors.primary} />
            <Text style={styles.infoTitle}>Color Guide</Text>
          </View>
          <Text style={styles.infoText}>
            • <Text style={styles.infoBold}>Primary</Text> - Main buttons and highlights
          </Text>
          <Text style={styles.infoText}>
            • <Text style={styles.infoBold}>Accent</Text> - Secondary highlights and badges
          </Text>
          <Text style={styles.infoText}>
            • <Text style={styles.infoBold}>Background</Text> - Main app background color
          </Text>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Button
            title="Reset to Default"
            onPress={handleReset}
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            title="Save Theme"
            onPress={handleSave}
            variant="primary"
            style={styles.actionButton}
          />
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
    scrollView: {
      flex: 1,
    },
    content: {
      padding: SPACING.md,
      paddingBottom: SPACING.xxl,
    },
    header: {
      marginBottom: SPACING.xl,
    },
    title: {
      fontSize: FONT_SIZES.xxl,
      fontWeight: '700',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    subtitle: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
    },
    previewCard: {
      padding: SPACING.xl,
      marginBottom: SPACING.lg,
      borderWidth: 2,
      borderColor: colors.border,
    },
    previewTitle: {
      fontSize: FONT_SIZES.xl,
      fontWeight: '700',
      marginBottom: SPACING.sm,
    },
    previewText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      marginBottom: SPACING.md,
    },
    previewButtons: {
      flexDirection: 'row',
      gap: SPACING.sm,
    },
    previewButton: {
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      borderRadius: BORDER_RADIUS.sm,
    },
    previewButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
      fontSize: FONT_SIZES.sm,
    },
    pickerCard: {
      marginBottom: SPACING.lg,
    },
    pickerTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.md,
    },
    colorGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.sm,
    },
    colorOption: {
      width: 60,
      height: 60,
      borderRadius: 30,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 3,
      borderColor: 'transparent',
    },
    colorOptionSelected: {
      borderColor: '#FFFFFF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 5,
    },
    infoCard: {
      marginBottom: SPACING.lg,
    },
    infoHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    infoTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
    },
    infoText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 24,
      marginBottom: SPACING.xs,
    },
    infoBold: {
      fontWeight: '600',
      color: colors.text,
    },
    actions: {
      flexDirection: 'row',
      gap: SPACING.sm,
    },
    actionButton: {
      flex: 1,
    },
  });
