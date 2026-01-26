import { Audio } from 'expo-av';
import { Platform } from 'react-native';

// Sound effect types
export enum SoundEffect {
  BUTTON_PRESS = 'button_press',
  TOGGLE = 'toggle',
  SUCCESS = 'success',
  ERROR = 'error',
  NOTIFICATION = 'notification',
  SWIPE = 'swipe',
  FAVORITE = 'favorite',
  DELETE = 'delete',
  PHOTO_CAPTURE = 'photo_capture',
  MESSAGE_SENT = 'message_sent',
  MESSAGE_RECEIVED = 'message_received',
}

// Settings
let soundEffectsEnabled = false;
let volume = 0.5;
let isInitialized = false;

// Initialize audio mode
export async function initializeSoundEffects(enabled: boolean = false) {
  soundEffectsEnabled = enabled;

  if (!enabled || isInitialized) {
    return;
  }

  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
    isInitialized = true;
  } catch (error) {
    console.error('Failed to initialize audio mode:', error);
  }
}

// Enable or disable sound effects
export function setSoundEffectsEnabled(enabled: boolean) {
  soundEffectsEnabled = enabled;
}

// Check if sound effects are enabled
export function areSoundEffectsEnabled(): boolean {
  return soundEffectsEnabled;
}

// Set volume (0.0 - 1.0)
export function setVolume(newVolume: number) {
  volume = Math.max(0, Math.min(1, newVolume));
}

// Get current volume
export function getVolume(): number {
  return volume;
}

// Play a sound effect
export async function playSoundEffect(effect: SoundEffect) {
  if (!soundEffectsEnabled) return;

  try {
    // NOTE: Sound playback is currently a stub implementation.
    // To enable actual sounds:
    // 1. Add audio files to assets/sounds/ directory
    // 2. Uncomment the Audio.Sound.createAsync code below
    // 3. Update getSoundSource() to return actual audio file paths

    if (__DEV__) {
      console.debug(`[Sound] Would play: ${effect} (volume: ${volume})`);
    }

    // STUB: Actual sound playback code (uncomment when audio files are available)
    // let sound = soundCache.get(effect);
    // if (!sound) {
    //   const { sound: newSound } = await Audio.Sound.createAsync(
    //     getSoundSource(effect),
    //     { shouldPlay: false, volume }
    //   );
    //   soundCache.set(effect, newSound);
    //   sound = newSound;
    // }
    // await sound.setVolumeAsync(volume);
    // await sound.setPositionAsync(0);
    // await sound.playAsync();
  } catch (error) {
    console.debug('Failed to play sound effect:', error);
  }
}

// Preload sound effects for better performance (stub)
export async function preloadSoundEffects(effects: SoundEffect[]) {
  if (!soundEffectsEnabled) return;

  if (__DEV__) {
    console.debug(`[Sound] Would preload: ${effects.join(', ')}`);
  }

  // STUB: Actual preloading would happen here
}

// Unload all sound effects to free memory (stub)
export async function unloadSoundEffects() {
  if (__DEV__) {
    console.debug('[Sound] Would unload all sound effects');
  }

  // STUB: Actual unloading would happen here
}

// Get sound source for a given effect (stub - returns undefined for now)
function getSoundSource(effect: SoundEffect): any {
  // TODO: Add actual audio files to assets/sounds/ directory
  // Example: return require('../../assets/sounds/click.mp3');

  // For now, return undefined - this prevents errors when audio files don't exist
  return undefined;
}

// Predefined sound patterns for common interactions
export const SoundPatterns = {
  buttonPress: () => playSoundEffect(SoundEffect.BUTTON_PRESS),
  toggle: () => playSoundEffect(SoundEffect.TOGGLE),
  success: () => playSoundEffect(SoundEffect.SUCCESS),
  error: () => playSoundEffect(SoundEffect.ERROR),
  notification: () => playSoundEffect(SoundEffect.NOTIFICATION),
  swipe: () => playSoundEffect(SoundEffect.SWIPE),
  favorite: () => playSoundEffect(SoundEffect.FAVORITE),
  delete: () => playSoundEffect(SoundEffect.DELETE),
  photoCapture: () => playSoundEffect(SoundEffect.PHOTO_CAPTURE),
  messageSent: () => playSoundEffect(SoundEffect.MESSAGE_SENT),
  messageReceived: () => playSoundEffect(SoundEffect.MESSAGE_RECEIVED),
};
