import React from 'react';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { RootStackParamList, MainTabParamList } from '../types';
import { COLORS } from '../constants';
import { useAppStore } from '../store/useAppStore';
import { useDeepLinking } from '../hooks/useDeepLinking';
import {
  HomeScreen,
  AlbumsScreen,
  AlbumDetailScreen,
  CreateAlbumScreen,
  EditAlbumScreen,
  SlideshowScreen,
  ConnectScreen,
  SettingsScreen,
  ConnectionRequestsScreen,
  DisplaySettingsScreen,
  GestureSettingsScreen,
  ScheduleSettingsScreen,
  InviteCodeScreen,
  PrivacySettingsScreen,
  PrivateAlbumScreen,
  MediaDetailScreen,
  FriendsScreen,
  FrameProfileScreen,
  AboutScreen,
  WebUploadScreen,
  SendMessageScreen,
  TrashScreen,
  HiddenPhotosScreen,
  SearchScreen,
  OnboardingScreen,
  SmartAlbumsScreen,
  BatchOperationsScreen,
  StatisticsScreen,
  PhotoEditScreen,
  ConnectionHistoryScreen,
  StorageScreen,
  MemoriesScreen,
  NotificationsScreen,
  ActivityFeedScreen,
  ThemeCustomizationScreen,
  EditMetadataScreen,
  PrivacyPolicyScreen,
  TermsOfServiceScreen,
  FAQScreen,
  UserGuideScreen,
  AccessibilitySettingsScreen,
  ConnectionApprovalSettingsScreen,
  BluetoothPairingScreen,
} from '../screens';
import { EnterInviteCodeScreen } from '../screens/EnterInviteCodeScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'Home':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Albums':
              iconName = focused ? 'albums' : 'albums-outline';
              break;
            case 'Connect':
              iconName = focused ? 'link' : 'link-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'help-circle-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.cardBackground,
          borderTopColor: COLORS.border,
          paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 20) : Math.max(insets.bottom, 8),
          paddingTop: 8,
          height: Platform.OS === 'ios' ? 85 : 65 + insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Home' }}
      />
      <Tab.Screen
        name="Albums"
        component={AlbumsScreen}
        options={{ title: 'Albums' }}
      />
      <Tab.Screen
        name="Connect"
        component={ConnectScreen}
        options={{ title: 'Connect' }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

function NavigationContent() {
  const { hasCompletedOnboarding, frameState, albums } = useAppStore();

  // Handle deep links (frame:// URLs and universal links)
  // Must be called inside NavigationContainer
  useDeepLinking();

  // Determine default album for slideshow
  const defaultAlbumId = frameState.currentAlbumId || albums.filter(a => !a.isTrashed)[0]?.id;
  const shouldStartSlideshow = hasCompletedOnboarding && defaultAlbumId;

  return (
    <Stack.Navigator
      initialRouteName={!hasCompletedOnboarding ? 'Onboarding' : shouldStartSlideshow ? 'Slideshow' : 'Main'}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
        animation: 'slide_from_right',
      }}
    >
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen
          name="Slideshow"
          component={SlideshowScreen}
          initialParams={{ albumId: defaultAlbumId || '' }}
          options={{
            animation: 'fade',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen name="AlbumDetail" component={AlbumDetailScreen} />
        <Stack.Screen
          name="CreateAlbum"
          component={CreateAlbumScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="EditAlbum" component={EditAlbumScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="ConnectionRequests" component={ConnectionRequestsScreen} />
        <Stack.Screen name="DisplaySettings" component={DisplaySettingsScreen} />
        <Stack.Screen name="GestureSettings" component={GestureSettingsScreen} />
        <Stack.Screen name="ScheduleSettings" component={ScheduleSettingsScreen} />
        <Stack.Screen name="InviteCode" component={InviteCodeScreen} />
        <Stack.Screen name="EnterInviteCode" component={EnterInviteCodeScreen} />
        <Stack.Screen name="PrivacySettings" component={PrivacySettingsScreen} />
        <Stack.Screen name="PrivateAlbum" component={PrivateAlbumScreen} />
        <Stack.Screen
          name="MediaDetail"
          component={MediaDetailScreen}
          options={{
            animation: 'fade',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen name="Friends" component={FriendsScreen} />
        <Stack.Screen name="FrameProfile" component={FrameProfileScreen} />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="WebUpload" component={WebUploadScreen} />
        <Stack.Screen name="SendMessage" component={SendMessageScreen} />
        <Stack.Screen name="Trash" component={TrashScreen} />
        <Stack.Screen name="HiddenPhotos" component={HiddenPhotosScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="SmartAlbums" component={SmartAlbumsScreen} />
        <Stack.Screen name="BatchOperations" component={BatchOperationsScreen} />
        <Stack.Screen name="Statistics" component={StatisticsScreen} />
        <Stack.Screen name="PhotoEdit" component={PhotoEditScreen} />
        <Stack.Screen name="ConnectionHistory" component={ConnectionHistoryScreen} />
        <Stack.Screen name="Storage" component={StorageScreen} />
        <Stack.Screen name="Memories" component={MemoriesScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="ActivityFeed" component={ActivityFeedScreen} />
        <Stack.Screen name="ThemeCustomization" component={ThemeCustomizationScreen} />
        <Stack.Screen name="EditMetadata" component={EditMetadataScreen} />
        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
        <Stack.Screen name="TermsOfService" component={TermsOfServiceScreen} />
        <Stack.Screen name="FAQ" component={FAQScreen} />
        <Stack.Screen name="UserGuide" component={UserGuideScreen} />
        <Stack.Screen name="AccessibilitySettings" component={AccessibilitySettingsScreen} />
        <Stack.Screen name="ConnectionApprovalSettings" component={ConnectionApprovalSettingsScreen} />
        <Stack.Screen name="BluetoothPairing" component={BluetoothPairingScreen} />
      </Stack.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <NavigationContent />
    </NavigationContainer>
  );
}
