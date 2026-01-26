import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

interface ConnectionStatusIndicatorProps {
  status: ConnectionStatus;
  deviceName?: string;
  compact?: boolean;
}

export function ConnectionStatusIndicator({
  status,
  deviceName,
  compact = false,
}: ConnectionStatusIndicatorProps) {
  const { colors } = useTheme();

  const getStatusConfig = () => {
    switch (status) {
      case 'connected':
        return {
          icon: 'checkmark-circle' as const,
          color: colors.success,
          label: deviceName ? `Connected to ${deviceName}` : 'Connected',
          dotColor: colors.success,
        };
      case 'connecting':
        return {
          icon: 'sync' as const,
          color: colors.warning,
          label: deviceName ? `Connecting to ${deviceName}...` : 'Connecting...',
          dotColor: colors.warning,
        };
      case 'disconnected':
        return {
          icon: 'close-circle' as const,
          color: colors.textMuted,
          label: 'Disconnected',
          dotColor: colors.textMuted,
        };
      case 'error':
        return {
          icon: 'alert-circle' as const,
          color: colors.error,
          label: 'Connection Error',
          dotColor: colors.error,
        };
    }
  };

  const config = getStatusConfig();

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <View style={[styles.statusDot, { backgroundColor: config.dotColor }]} />
        <Text style={[styles.compactLabel, { color: config.color }]}>{config.label}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: config.color + '15' }]}>
      <Ionicons name={config.icon} size={20} color={config.color} />
      <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  compactLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
});
