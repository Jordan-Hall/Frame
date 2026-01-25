import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { OverlayPosition, WeatherData } from '../types';
import { COLORS, FONT_SIZES, SPACING, BORDER_RADIUS } from '../constants';
import { weatherService } from '../services/weatherService';

interface WeatherOverlayProps {
  position: OverlayPosition;
  unit: 'celsius' | 'fahrenheit';
}

export function WeatherOverlay({ position, unit }: WeatherOverlayProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWeather();

    // Refresh weather every 30 minutes
    const interval = setInterval(loadWeather, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const loadWeather = async () => {
    try {
      const data = await weatherService.fetchWeather();
      setWeather(data);
    } catch (error) {
      console.error('Failed to load weather:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !weather) {
    return null;
  }

  const temperature = weatherService.convertTemperature(weather.temperature, unit);
  const positionStyle = getPositionStyle(position);

  return (
    <View style={[styles.container, positionStyle]}>
      <View style={styles.row}>
        <Text style={styles.icon}>{weather.icon}</Text>
        <Text style={styles.temperature}>
          {temperature}°{unit === 'celsius' ? 'C' : 'F'}
        </Text>
      </View>
      <Text style={styles.location}>{weather.location}</Text>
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
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  icon: {
    fontSize: FONT_SIZES.xxxl,
  },
  temperature: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '500',
    color: COLORS.text,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  location: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
