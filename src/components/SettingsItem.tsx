import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';

interface SettingsItemProps {
  label: string;
  value?: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  type?: 'navigation' | 'toggle' | 'value';
  toggleValue?: boolean;
  onToggleChange?: (value: boolean) => void;
  description?: string;
}

export function SettingsItem({
  label,
  value,
  onPress,
  icon,
  type = 'navigation',
  toggleValue,
  onToggleChange,
  description,
}: SettingsItemProps) {
  const content = (
    <View style={styles.container}>
      {icon && (
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={22} color={COLORS.primary} />
        </View>
      )}
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      <View style={styles.rightSection}>
        {type === 'toggle' && onToggleChange && (
          <Switch
            value={toggleValue}
            onValueChange={onToggleChange}
            trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
            thumbColor={toggleValue ? COLORS.primary : COLORS.textMuted}
          />
        )}
        {type === 'value' && value && (
          <Text style={styles.value}>{value}</Text>
        )}
        {type === 'navigation' && (
          <>
            {value && <Text style={styles.value}>{value}</Text>}
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </>
        )}
      </View>
    </View>
  );

  if (onPress && type !== 'toggle') {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  description: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  value: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
});
