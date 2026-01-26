import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { LiveMessage } from '../types';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';

interface LiveMessageOverlayProps {
  message: LiveMessage | null;
  onExpire?: () => void;
}

const { width } = Dimensions.get('window');

export function LiveMessageOverlay({ message, onExpire }: LiveMessageOverlayProps) {
  const { colors } = useTheme();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  useEffect(() => {
    if (message) {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-expire
      const expiryTime = message.expiresAt - Date.now();
      if (expiryTime > 0) {
        const timer = setTimeout(() => {
          // Animate out
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
              toValue: -100,
              duration: 500,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onExpire?.();
          });
        }, expiryTime - 500); // Start fade out 500ms before expiry

        return () => clearTimeout(timer);
      }
    }
  }, [message]);

  if (!message) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={[styles.card, { backgroundColor: colors.cardBackground }]}>
        {message.emoji && (
          <Text style={styles.emoji}>{message.emoji}</Text>
        )}
        <View style={styles.content}>
          <Text style={[styles.senderName, { color: colors.primary }]}>
            {message.senderName}
          </Text>
          <Text style={[styles.message, { color: colors.text }]}>
            {message.message}
          </Text>
        </View>
        <View style={styles.indicator}>
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
          <Text style={[styles.liveText, { color: colors.textSecondary }]}>
            LIVE
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: SPACING.xl,
    left: SPACING.md,
    right: SPACING.md,
    zIndex: 100,
    alignItems: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    maxWidth: Math.min(width - SPACING.md * 2, 600),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    gap: SPACING.md,
  },
  emoji: {
    fontSize: 40,
  },
  content: {
    flex: 1,
    gap: SPACING.xs,
  },
  senderName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  message: {
    fontSize: FONT_SIZES.lg,
    lineHeight: 24,
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
