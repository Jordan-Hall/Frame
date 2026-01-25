import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { OverlayPosition, WeatherCondition } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';

interface SlideshowOverlayProps {
  visible: boolean;
}

// Weather icon mapping
const getWeatherIcon = (condition: WeatherCondition): keyof typeof Ionicons.glyphMap => {
  const iconMap: Record<WeatherCondition, keyof typeof Ionicons.glyphMap> = {
    sunny: 'sunny',
    cloudy: 'cloudy',
    rainy: 'rainy',
    snowy: 'snow',
    stormy: 'thunderstorm',
    foggy: 'cloud',
    windy: 'flag',
    'partly-cloudy': 'partly-sunny',
  };
  return iconMap[condition] || 'cloud';
};

// Format time based on settings
const formatTime = (date: Date, format: '12h' | '24h'): string => {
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

// Format date
const formatDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
};

// Get position styles
const getPositionStyle = (position: OverlayPosition) => {
  const styles: any = { position: 'absolute' };

  if (position.includes('top')) {
    styles.top = SPACING.xl;
  } else {
    styles.bottom = SPACING.xl;
  }

  if (position.includes('left')) {
    styles.left = SPACING.xl;
  } else {
    styles.right = SPACING.xl;
  }

  return styles;
};

export function SlideshowOverlay({ visible }: SlideshowOverlayProps) {
  const { slideshowSettings, weatherData } = useAppStore();
  const [currentTime, setCurrentTime] = useState(new Date());
  const opacity = React.useRef(new Animated.Value(0)).current;

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Animate visibility
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [visible, opacity]);

  const { showClock, clockPosition, clockFormat, showWeather, weatherPosition, weatherUnit } = slideshowSettings;

  // Don't render if nothing to show
  if (!showClock && !showWeather) {
    return null;
  }

  // Check if clock and weather are in the same position
  const samePosition = clockPosition === weatherPosition;

  return (
    <Animated.View style={[styles.container, { opacity }]} pointerEvents="none">
      {/* Clock */}
      {showClock && (
        <View style={[styles.overlay, getPositionStyle(clockPosition)]}>
          <Text style={styles.time}>{formatTime(currentTime, clockFormat)}</Text>
          <Text style={styles.date}>{formatDate(currentTime)}</Text>

          {/* Show weather here if same position */}
          {showWeather && samePosition && weatherData && (
            <View style={styles.weatherInline}>
              <Ionicons
                name={getWeatherIcon(weatherData.condition)}
                size={20}
                color={COLORS.text}
              />
              <Text style={styles.tempInline}>
                {weatherUnit === 'celsius'
                  ? `${weatherData.temperature}°C`
                  : `${Math.round(weatherData.temperature * 9/5 + 32)}°F`}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Weather (separate position) */}
      {showWeather && !samePosition && weatherData && (
        <View style={[styles.overlay, getPositionStyle(weatherPosition)]}>
          <View style={styles.weatherContainer}>
            <Ionicons
              name={getWeatherIcon(weatherData.condition)}
              size={32}
              color={COLORS.text}
            />
            <View style={styles.weatherInfo}>
              <Text style={styles.temperature}>
                {weatherUnit === 'celsius'
                  ? `${weatherData.temperature}°`
                  : `${Math.round(weatherData.temperature * 9/5 + 32)}°`}
              </Text>
              <Text style={styles.location}>{weatherData.location}</Text>
            </View>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

// Compact version for smaller displays
export function SlideshowOverlayCompact({ visible }: SlideshowOverlayProps) {
  const { slideshowSettings, weatherData } = useAppStore();
  const [currentTime, setCurrentTime] = useState(new Date());
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [visible, opacity]);

  const { showClock, clockFormat, showWeather, weatherUnit } = slideshowSettings;

  if (!showClock && !showWeather) return null;

  return (
    <Animated.View style={[styles.compactContainer, { opacity }]} pointerEvents="none">
      {showClock && (
        <Text style={styles.compactTime}>
          {formatTime(currentTime, clockFormat)}
        </Text>
      )}
      {showWeather && weatherData && (
        <View style={styles.compactWeather}>
          <Ionicons
            name={getWeatherIcon(weatherData.condition)}
            size={16}
            color={COLORS.text}
          />
          <Text style={styles.compactTemp}>
            {weatherUnit === 'celsius'
              ? `${weatherData.temperature}°`
              : `${Math.round(weatherData.temperature * 9/5 + 32)}°`}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  time: {
    fontSize: FONT_SIZES.xxl * 1.5,
    fontWeight: '300',
    color: COLORS.text,
    letterSpacing: 2,
  },
  date: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  weatherInline: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    gap: SPACING.xs,
  },
  tempInline: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  weatherContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weatherInfo: {
    marginLeft: SPACING.sm,
  },
  temperature: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '600',
    color: COLORS.text,
  },
  location: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  // Compact styles
  compactContainer: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    gap: SPACING.sm,
  },
  compactTime: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    color: COLORS.text,
  },
  compactWeather: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  compactTemp: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
});
