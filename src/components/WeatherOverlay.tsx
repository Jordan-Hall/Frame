import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { OverlayPosition, WeatherData } from '../types';
import { COLORS, FONT_SIZES, SPACING, BORDER_RADIUS } from '../constants';
import { weatherService } from '../services/weatherService';

interface WeatherOverlayProps {
  position?: OverlayPosition;
  unit: 'celsius' | 'fahrenheit';
  // Widget mode props
  showForecast?: boolean;
  textColor?: string;
  fontSize?: number;
}

function formatTimeUntil(date: Date): string {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  
  if (diffHours <= 0) return 'Soon';
  if (diffHours === 1) return 'In 1 hour';
  if (diffHours < 24) return `In ${diffHours}h`;
  return 'Tomorrow';
}

export function WeatherOverlay({ 
  position, 
  unit, 
  showForecast = true,
  textColor,
  fontSize,
}: WeatherOverlayProps) {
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
  const positionStyle = position ? getPositionStyle(position) : {};
  const isWidgetMode = !position;

  const dynamicTextStyle = {
    ...(textColor && { color: textColor }),
    ...(fontSize && { fontSize }),
  };

  return (
    <View style={[isWidgetMode ? styles.widgetContainer : styles.container, positionStyle]}>
      <View style={styles.row}>
        <Text style={[styles.icon, fontSize && { fontSize: fontSize * 1.5 }]}>{weather.icon}</Text>
        <Text style={[styles.temperature, dynamicTextStyle]}>
          {temperature}°{unit === 'celsius' ? 'C' : 'F'}
        </Text>
      </View>
      <Text style={[styles.location, textColor && { color: textColor }]}>{weather.location}</Text>
      {showForecast && weather.nextChange && (
        <View style={styles.forecast}>
          <Text style={styles.forecastIcon}>{weather.nextChange.icon}</Text>
          <Text style={[styles.forecastText, textColor && { color: textColor }]}>
            {weather.nextChange.description} {formatTimeUntil(new Date(weather.nextChange.time))}
          </Text>
        </View>
      )}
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
  widgetContainer: {
    flex: 1,
    justifyContent: 'center',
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
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  forecast: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  forecastIcon: {
    fontSize: FONT_SIZES.md,
    marginRight: SPACING.xs,
  },
  forecastText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
});
