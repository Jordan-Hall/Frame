import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

export type DeepLinkAction =
  | { type: 'album'; albumId: string }
  | { type: 'slideshow'; albumId: string }
  | { type: 'connect'; inviteCode?: string }
  | { type: 'upload'; frameId?: string }
  | { type: 'message'; frameId?: string }
  | { type: 'settings' }
  | { type: 'unknown'; url: string };

/**
 * Parse a deep link URL and return the action to perform
 *
 * Supported formats:
 * - frame://album/{albumId}
 * - frame://slideshow/{albumId}
 * - frame://connect?code={inviteCode}
 * - frame://upload?frame={frameId}
 * - frame://message?frame={frameId}
 * - frame://settings
 */
export function parseDeepLink(url: string): DeepLinkAction {
  try {
    const parsed = Linking.parse(url);
    const { hostname, path, queryParams } = parsed;

    // Handle frame:// scheme
    if (parsed.scheme === 'frame') {
      // Album detail: frame://album/123
      if (hostname === 'album' && path) {
        const albumId = path.replace(/^\//, '');
        return { type: 'album', albumId };
      }

      // Start slideshow: frame://slideshow/123
      if (hostname === 'slideshow' && path) {
        const albumId = path.replace(/^\//, '');
        return { type: 'slideshow', albumId };
      }

      // Connect with invite code: frame://connect?code=ABC123
      if (hostname === 'connect') {
        const inviteCode = queryParams?.code as string | undefined;
        return { type: 'connect', inviteCode };
      }

      // Upload photos: frame://upload?frame=xyz
      if (hostname === 'upload') {
        const frameId = queryParams?.frame as string | undefined;
        return { type: 'upload', frameId };
      }

      // Send message: frame://message?frame=xyz
      if (hostname === 'message') {
        const frameId = queryParams?.frame as string | undefined;
        return { type: 'message', frameId };
      }

      // Settings: frame://settings
      if (hostname === 'settings') {
        return { type: 'settings' };
      }
    }

    // Handle universal links: https://frame.app/...
    if (parsed.scheme === 'https' && hostname === 'frame.app') {
      const pathSegments = path?.split('/').filter(Boolean) || [];

      if (pathSegments[0] === 'album' && pathSegments[1]) {
        return { type: 'album', albumId: pathSegments[1] };
      }

      if (pathSegments[0] === 'slideshow' && pathSegments[1]) {
        return { type: 'slideshow', albumId: pathSegments[1] };
      }

      if (pathSegments[0] === 'connect') {
        const inviteCode = queryParams?.code as string | undefined;
        return { type: 'connect', inviteCode };
      }

      if (pathSegments[0] === 'upload') {
        const frameId = queryParams?.frame as string | undefined;
        return { type: 'upload', frameId };
      }

      if (pathSegments[0] === 'message') {
        const frameId = queryParams?.frame as string | undefined;
        return { type: 'message', frameId };
      }

      if (pathSegments[0] === 'settings') {
        return { type: 'settings' };
      }
    }

    return { type: 'unknown', url };
  } catch (error) {
    console.error('Failed to parse deep link:', url, error);
    return { type: 'unknown', url };
  }
}

/**
 * Generate a deep link URL for sharing
 */
export function createDeepLink(action: DeepLinkAction): string {
  switch (action.type) {
    case 'album':
      return `frame://album/${action.albumId}`;
    case 'slideshow':
      return `frame://slideshow/${action.albumId}`;
    case 'connect':
      return action.inviteCode ? `frame://connect?code=${action.inviteCode}` : 'frame://connect';
    case 'upload':
      return action.frameId ? `frame://upload?frame=${action.frameId}` : 'frame://upload';
    case 'message':
      return action.frameId ? `frame://message?frame=${action.frameId}` : 'frame://message';
    case 'settings':
      return 'frame://settings';
    case 'unknown':
      return action.url || 'frame://';
  }
}

/**
 * Generate a universal link for sharing (works in browsers)
 */
export function createUniversalLink(action: DeepLinkAction): string {
  switch (action.type) {
    case 'album':
      return `https://frame.app/album/${action.albumId}`;
    case 'slideshow':
      return `https://frame.app/slideshow/${action.albumId}`;
    case 'connect':
      return action.inviteCode ? `https://frame.app/connect?code=${action.inviteCode}` : 'https://frame.app/connect';
    case 'upload':
      return action.frameId ? `https://frame.app/upload?frame=${action.frameId}` : 'https://frame.app/upload';
    case 'message':
      return action.frameId ? `https://frame.app/message?frame=${action.frameId}` : 'https://frame.app/message';
    case 'settings':
      return 'https://frame.app/settings';
    case 'unknown':
      return action.url || 'https://frame.app';
  }
}

/**
 * Open the app with a specific action
 */
export async function openDeepLink(url: string): Promise<boolean> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to open deep link:', url, error);
    Alert.alert('Error', 'Failed to open link');
    return false;
  }
}

/**
 * Get the initial deep link URL if the app was opened from a link
 */
export async function getInitialDeepLink(): Promise<string | null> {
  try {
    const initialUrl = await Linking.getInitialURL();
    return initialUrl;
  } catch (error) {
    console.error('Failed to get initial URL:', error);
    return null;
  }
}
