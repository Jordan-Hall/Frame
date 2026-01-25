import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { OverlayPosition } from '../types';
import { COLORS, FONT_SIZES, SPACING, BORDER_RADIUS } from '../constants';

interface ClockOverlayProps {
  position: OverlayPosition;
  format: '12h' | '24h';
  showDate?: boolean;
}

export function ClockOverlay({ position, format, showDate = false }: ClockOverlayProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date): string => {
    if (format === '24h') {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    }
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const positionStyle = getPositionStyle(position);

  return (
    <View style={[styles.container, positionStyle]}>
      <Text style={styles.time}>{formatTime(time)}</Text>
      {showDate && <Text style={styles.date}>{formatDate(time)}</Text>}
    </View>
  );
}

function getPositionStyle(position: OverlayPosition) {
  switch (position) {
    case 'top-left':
      return { top: SPACING.lg, left: SPACING.lg };
    case 'top-right':
      return { top: SPACING.lg, right: SPACING.lg };
    case 'bottom-left':
      return { bottom: SPACING.lg, left: SPACING.lg };
    case 'bottom-right':
      return { bottom: SPACING.lg, right: SPACING.lg };
  }
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    backgroundColor: COLORS.overlayLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  time: {
    fontSize: FONT_SIZES.clock,
    fontWeight: '300',
    color: COLORS.text,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  date: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
});
