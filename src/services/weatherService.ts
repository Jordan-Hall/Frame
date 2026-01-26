import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { WeatherData, WeatherCondition, WeatherForecastItem } from '../types';
import { STORAGE_KEYS, WEATHER_API_URL } from '../constants';

interface WeatherApiResponse {
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    weather_code: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
  };
}

const WEATHER_CODE_MAP: Record<number, WeatherCondition> = {
  0: 'sunny',
  1: 'sunny',
  2: 'partly-cloudy',
  3: 'cloudy',
  45: 'foggy',
  48: 'foggy',
  51: 'rainy',
  53: 'rainy',
  55: 'rainy',
  61: 'rainy',
  63: 'rainy',
  65: 'rainy',
  71: 'snowy',
  73: 'snowy',
  75: 'snowy',
  77: 'snowy',
  80: 'rainy',
  81: 'rainy',
  82: 'rainy',
  85: 'snowy',
  86: 'snowy',
  95: 'stormy',
  96: 'stormy',
  99: 'stormy',
};

const WEATHER_ICONS: Record<WeatherCondition, string> = {
  'sunny': '☀️',
  'partly-cloudy': '⛅',
  'cloudy': '☁️',
  'rainy': '🌧️',
  'snowy': '❄️',
  'stormy': '⛈️',
  'foggy': '🌫️',
  'windy': '💨',
};

const WEATHER_DESCRIPTIONS: Record<WeatherCondition, string> = {
  'sunny': 'Clear skies',
  'partly-cloudy': 'Partly cloudy',
  'cloudy': 'Cloudy',
  'rainy': 'Rain expected',
  'snowy': 'Snow expected',
  'stormy': 'Storms expected',
  'foggy': 'Foggy conditions',
  'windy': 'Windy conditions',
};

// Weather conditions ordered by severity/priority for change detection
const WEATHER_PRIORITY: Record<WeatherCondition, number> = {
  'stormy': 5,
  'snowy': 4,
  'rainy': 3,
  'foggy': 2,
  'cloudy': 1,
  'partly-cloudy': 1,
  'windy': 1,
  'sunny': 0,
};

class WeatherService {
  private static instance: WeatherService;
  private cachedWeather: WeatherData | null = null;
  private updateInterval: ReturnType<typeof setInterval> | null = null;

  private constructor() {}

  static getInstance(): WeatherService {
    if (!WeatherService.instance) {
      WeatherService.instance = new WeatherService();
    }
    return WeatherService.instance;
  }

  async initialize(): Promise<void> {
    // Load cached weather data
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.WEATHER_DATA);
      if (cached) {
        this.cachedWeather = JSON.parse(cached);
      }
    } catch (error) {
      console.error('Failed to load cached weather:', error);
    }

    // Start periodic updates
    this.startUpdates();
  }

  private startUpdates(): void {
    // Update every 30 minutes
    this.updateInterval = setInterval(() => {
      this.fetchWeather();
    }, 30 * 60 * 1000);
  }

  stopUpdates(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  async requestLocationPermission(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Failed to request location permission:', error);
      return false;
    }
  }

  async getCurrentLocation(): Promise<{ latitude: number; longitude: number } | null> {
    try {
      const hasPermission = await this.requestLocationPermission();
      if (!hasPermission) return null;

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      console.error('Failed to get current location:', error);
      return null;
    }
  }

  async fetchWeather(forceRefresh = false): Promise<WeatherData | null> {
    // Return cached if recent enough (less than 15 minutes old) and not forcing refresh
    if (
      !forceRefresh &&
      this.cachedWeather &&
      Date.now() - this.cachedWeather.updatedAt < 15 * 60 * 1000
    ) {
      return this.cachedWeather;
    }

    try {
      const location = await this.getCurrentLocation();
      if (!location) return this.cachedWeather;

      // Request current weather + 24-hour forecast
      const url = `${WEATHER_API_URL}?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,weather_code&hourly=temperature_2m,weather_code&forecast_hours=24`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Weather API request failed');

      const data: WeatherApiResponse = await response.json();
      const weatherCode = data.current.weather_code;
      const condition = WEATHER_CODE_MAP[weatherCode] || 'cloudy';

      // Get location name
      const locationName = await this.getLocationName(location.latitude, location.longitude);

      // Parse hourly forecast
      const forecast: WeatherForecastItem[] = [];
      if (data.hourly) {
        for (let i = 0; i < data.hourly.time.length && i < 24; i++) {
          const hourCondition = WEATHER_CODE_MAP[data.hourly.weather_code[i]] || 'cloudy';
          forecast.push({
            time: new Date(data.hourly.time[i]),
            temperature: Math.round(data.hourly.temperature_2m[i]),
            condition: hourCondition,
            icon: WEATHER_ICONS[hourCondition],
          });
        }
      }

      // Find next major weather change
      const nextChange = this.findNextMajorChange(condition, forecast);

      const weather: WeatherData = {
        location: locationName,
        temperature: Math.round(data.current.temperature_2m),
        condition,
        humidity: data.current.relative_humidity_2m,
        icon: WEATHER_ICONS[condition],
        updatedAt: Date.now(),
        forecast,
        nextChange,
      };

      // Cache the weather data
      this.cachedWeather = weather;
      await AsyncStorage.setItem(STORAGE_KEYS.WEATHER_DATA, JSON.stringify(weather));

      return weather;
    } catch (error) {
      console.error('Failed to fetch weather:', error);
      return this.cachedWeather;
    }
  }

  private findNextMajorChange(
    currentCondition: WeatherCondition,
    forecast: WeatherForecastItem[]
  ): WeatherData['nextChange'] {
    const currentPriority = WEATHER_PRIORITY[currentCondition];
    
    for (const item of forecast) {
      const itemPriority = WEATHER_PRIORITY[item.condition];
      // Report change if it's a significant weather shift (different condition type)
      // Prioritize worsening weather (storms, rain, snow) or significant improvement
      if (item.condition !== currentCondition && Math.abs(itemPriority - currentPriority) >= 1) {
        return {
          time: item.time,
          condition: item.condition,
          icon: item.icon,
          description: WEATHER_DESCRIPTIONS[item.condition],
        };
      }
    }
    
    return undefined;
  }

  private async getLocationName(latitude: number, longitude: number): Promise<string> {
    try {
      const [location] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (location) {
        return location.city || location.region || location.country || 'Unknown';
      }
    } catch (error) {
      console.error('Failed to get location name:', error);
    }
    return 'Unknown';
  }

  getCachedWeather(): WeatherData | null {
    return this.cachedWeather;
  }

  convertTemperature(celsius: number, unit: 'celsius' | 'fahrenheit'): number {
    if (unit === 'fahrenheit') {
      return Math.round((celsius * 9) / 5 + 32);
    }
    return celsius;
  }
}

export const weatherService = WeatherService.getInstance();
