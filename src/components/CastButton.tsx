import React from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  ViewStyle,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useChromecast } from '../hooks/useChromecast';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';

// Only import GoogleCastButton on native platforms
const GoogleCastButton = Platform.OS !== 'web'
  ? require('react-native-google-cast').CastButton
  : null;

interface CastButtonProps {
  style?: ViewStyle;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  tintColor?: string;
}

export function CastButton({
  style,
  size = 'medium',
  showLabel = false,
  tintColor = COLORS.text,
}: CastButtonProps) {
  const { isAvailable, isConnected, deviceName } = useChromecast();

  const iconSize = size === 'small' ? 20 : size === 'large' ? 32 : 24;

  // Don't render if casting is not available
  if (!isAvailable) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      {Platform.OS !== 'web' && GoogleCastButton ? (
        <GoogleCastButton
          style={{ width: iconSize + 8, height: iconSize + 8, tintColor }}
        />
      ) : (
        <Ionicons name="tv-outline" size={iconSize} color={tintColor} />
      )}
      {isConnected && (
        <View style={styles.connectedDot} />
      )}
      {showLabel && (
        <Text style={[styles.label, { color: tintColor }]}>
          {isConnected ? deviceName || 'Connected' : 'Cast'}
        </Text>
      )}
    </View>
  );
}

interface CastBannerProps {
  onPress?: () => void;
}

export function CastBanner({ onPress }: CastBannerProps) {
  const { isConnected, deviceName, showExpandedControls, endSession } = useChromecast();

  if (!isConnected) {
    return null;
  }

  const handlePress = async () => {
    if (onPress) {
      onPress();
    } else {
      await showExpandedControls();
    }
  };

  return (
    <TouchableOpacity
      style={styles.banner}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <View style={styles.bannerContent}>
        <Ionicons name="tv-outline" size={20} color={COLORS.text} />
        <Text style={styles.bannerText}>
          Casting to {deviceName}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.disconnectButton}
        onPress={endSession}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close-circle" size={24} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    position: 'relative',
  },
  connectedDot: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    borderWidth: 1,
    borderColor: COLORS.background,
  },
  label: {
    marginLeft: SPACING.xs,
    fontSize: FONT_SIZES.sm,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.md,
    marginVertical: SPACING.sm,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  bannerText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  disconnectButton: {
    padding: SPACING.xs,
  },
});
