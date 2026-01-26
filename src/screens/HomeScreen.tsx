import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Card, Button, AlbumCard, EmptyState } from '../components';
import { useTVDetection } from '../hooks/useTVDetection';
import { useTheme } from '../contexts/ThemeContext';
import { checkNetworkConnectivity } from '../utils/network';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { isTV } = useTVDetection();
  const { colors } = useTheme();
  const { albums, frameState, deviceInfo, pendingConnections, setCurrentAlbum, moveAlbumToTrash } =
    useAppStore();
  const [networkInfo, setNetworkInfo] = useState<{
    isConnected: boolean;
    ipAddress: string | null;
  }>({ isConnected: false, ipAddress: null });

  const currentAlbum = albums.find((a) => a.id === frameState.currentAlbumId);

  // Create dynamic styles based on theme and safe area
  const styles = useMemo(() => createStyles(colors, insets), [colors, insets]);

  useEffect(() => {
    checkNetworkConnectivity().then(setNetworkInfo);
  }, []);

  const handleStartSlideshow = (albumId: string) => {
    setCurrentAlbum(albumId);
    navigation.navigate('Slideshow', { albumId });
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'create-album':
        navigation.navigate('CreateAlbum');
        break;
      case 'view-albums':
        navigation.navigate('Main');
        break;
      case 'settings':
        navigation.navigate('Settings');
        break;
      case 'connections':
        navigation.navigate('ConnectionRequests');
        break;
      case 'private-album':
        navigation.navigate('PrivateAlbum');
        break;
    }
  };

  const handleAlbumMenu = (album: any) => {
    Alert.alert(album.name, 'Choose an action', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'View Album', onPress: () => navigation.navigate('AlbumDetail', { albumId: album.id }) },
      { text: 'Edit Album', onPress: () => navigation.navigate('EditAlbum', { albumId: album.id }) },
      {
        text: 'Move to Trash',
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            'Move to Trash',
            `Move "${album.name}" to trash? It will be deleted after 30 days.`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Move to Trash',
                style: 'destructive',
                onPress: () => {
                  moveAlbumToTrash(album.id);
                  Alert.alert('Moved to Trash', 'Album will be permanently deleted in 30 days');
                },
              },
            ]
          );
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Status Banner */}
      <Card style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View style={styles.statusInfo}>
            <Text style={styles.statusTitle}>
              {isTV ? 'TV Frame Mode' : 'Mobile Frame'}
            </Text>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  networkInfo.isConnected ? styles.statusOnline : styles.statusOffline,
                ]}
              />
              <Text style={styles.statusText}>
                {networkInfo.isConnected
                  ? `Connected - ${networkInfo.ipAddress}`
                  : 'Not connected to network'}
              </Text>
            </View>
          </View>
          {pendingConnections.length > 0 && (
            <TouchableOpacity
              style={styles.notificationBadge}
              onPress={() => navigation.navigate('ConnectionRequests')}
            >
              <Ionicons name="notifications" size={20} color={colors.text} />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingConnections.length}</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </Card>

      {/* Current Slideshow */}
      {currentAlbum && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Slideshow</Text>
          <Card style={styles.currentSlideshow}>
            <View style={styles.currentInfo}>
              <Text style={styles.currentAlbumName}>{currentAlbum.name}</Text>
              <Text style={styles.currentPhotoCount}>
                {currentAlbum.photos.length} photos
              </Text>
            </View>
            <Button
              title={frameState.isPlaying ? 'Now Playing' : 'Start'}
              onPress={() => handleStartSlideshow(currentAlbum.id)}
              variant={frameState.isPlaying ? 'secondary' : 'primary'}
              icon={
                <Ionicons
                  name={frameState.isPlaying ? 'pause' : 'play'}
                  size={18}
                  color={colors.text}
                />
              }
            />
          </Card>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => handleQuickAction('create-album')}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.primary }]}>
              <Ionicons name="add" size={24} color={colors.text} />
            </View>
            <Text style={styles.quickActionLabel}>Create Album</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => handleQuickAction('connections')}
          >
            <View
              style={[styles.quickActionIcon, { backgroundColor: colors.accentSecondary }]}
            >
              <Ionicons name="link" size={24} color={colors.text} />
            </View>
            <Text style={styles.quickActionLabel}>Connections</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => handleQuickAction('private-album')}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.error }]}>
              <Ionicons name="lock-closed" size={24} color={colors.text} />
            </View>
            <Text style={styles.quickActionLabel}>Private</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => handleQuickAction('settings')}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.backgroundTertiary }]}>
              <Ionicons name="settings" size={24} color={colors.text} />
            </View>
            <Text style={styles.quickActionLabel}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => navigation.navigate('Memories')}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: '#FFD93D' }]}>
              <Ionicons name="time" size={24} color="#000" />
            </View>
            <Text style={styles.quickActionLabel}>Memories</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Albums */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Albums</Text>
          {albums.length > 0 && (
            <TouchableOpacity onPress={() => handleQuickAction('create-album')}>
              <Ionicons name="add-circle" size={24} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {albums.length === 0 ? (
          <EmptyState
            icon="images-outline"
            title="No Albums Yet"
            message="Create your first album to start displaying photos"
            actionLabel="Create Album"
            onAction={() => handleQuickAction('create-album')}
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.albumsScroll}
          >
            {albums.filter(a => !a.isTrashed).slice(0, 5).map((album) => (
              <AlbumCard
                key={album.id}
                album={album}
                onPress={() => navigation.navigate('AlbumDetail', { albumId: album.id })}
                onPlayPress={() => handleStartSlideshow(album.id)}
                onMenuPress={() => handleAlbumMenu(album)}
                isSelected={album.id === frameState.currentAlbumId}
                size="medium"
              />
            ))}
          </ScrollView>
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: any, insets: { top: number; bottom: number; left: number; right: number }) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: SPACING.md,
    paddingTop: Math.max(insets.top, SPACING.md) + SPACING.sm,
    paddingBottom: Math.max(insets.bottom, SPACING.md),
  },
  statusCard: {
    marginBottom: SPACING.lg,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.sm,
  },
  statusOnline: {
    backgroundColor: colors.success,
  },
  statusOffline: {
    backgroundColor: colors.error,
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
  },
  notificationBadge: {
    position: 'relative',
    padding: SPACING.sm,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: colors.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: FONT_SIZES.xs,
    color: colors.text,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: SPACING.md,
  },
  currentSlideshow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currentInfo: {
    flex: 1,
  },
  currentAlbumName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
  },
  currentPhotoCount: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  quickAction: {
    alignItems: 'center',
    minWidth: 80,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  quickActionLabel: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  albumsScroll: {
    gap: SPACING.md,
    paddingRight: SPACING.md,
  },
});
