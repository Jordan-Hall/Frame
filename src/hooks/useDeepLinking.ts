import { useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';
import { RootStackParamList } from '../types';
import { parseDeepLink, DeepLinkAction, getInitialDeepLink } from '../services/deepLinkService';
import { useAppStore } from '../store/useAppStore';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function useDeepLinking() {
  const navigation = useNavigation<NavigationProp>();
  const { albums } = useAppStore();
  const hasHandledInitialLink = useRef(false);

  const handleDeepLink = (action: DeepLinkAction) => {
    try {
      switch (action.type) {
        case 'album': {
          // Navigate to album detail
          const album = albums.find((a) => a.id === action.albumId);
          if (album) {
            navigation.navigate('AlbumDetail', { albumId: action.albumId });
          } else {
            Alert.alert('Album Not Found', 'The requested album does not exist.');
          }
          break;
        }

        case 'slideshow': {
          // Start slideshow for album
          const album = albums.find((a) => a.id === action.albumId);
          if (album) {
            navigation.navigate('Slideshow', { albumId: action.albumId });
          } else {
            Alert.alert('Album Not Found', 'The requested album does not exist.');
          }
          break;
        }

        case 'connect': {
          // Navigate to connect screen
          navigation.navigate('Main');
          setTimeout(() => {
            if (action.inviteCode) {
              // Navigate to enter invite code screen with pre-filled code
              navigation.navigate('EnterInviteCode');
            } else {
              // Just navigate to connect tab
              navigation.navigate('Main');
            }
          }, 100);
          break;
        }

        case 'upload': {
          // Navigate to web upload screen
          navigation.navigate('WebUpload');
          break;
        }

        case 'message': {
          // Navigate to send message screen
          navigation.navigate('SendMessage');
          break;
        }

        case 'settings': {
          // Navigate to settings
          navigation.navigate('Settings');
          break;
        }

        case 'unknown': {
          console.log('Unknown deep link:', action.url);
          break;
        }
      }
    } catch (error) {
      console.error('Error handling deep link:', error);
      Alert.alert('Error', 'Failed to open link');
    }
  };

  useEffect(() => {
    // Handle initial URL (app was opened from a link)
    const handleInitialUrl = async () => {
      if (hasHandledInitialLink.current) return;

      const url = await getInitialDeepLink();
      if (url) {
        hasHandledInitialLink.current = true;
        const action = parseDeepLink(url);
        console.log('Initial deep link:', url, action);

        // Add a small delay to ensure navigation is ready
        setTimeout(() => {
          handleDeepLink(action);
        }, 500);
      }
    };

    handleInitialUrl();
  }, []);

  useEffect(() => {
    // Handle links when app is already open
    const subscription = Linking.addEventListener('url', (event: { url: string }) => {
      console.log('Deep link received:', event.url);
      const action = parseDeepLink(event.url);
      handleDeepLink(action);
    });

    return () => {
      subscription.remove();
    };
  }, [albums, navigation]);

  return null;
}
