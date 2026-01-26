import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, SmartAlbumFilter } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface SmartAlbumOption {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  color: string;
  filter: SmartAlbumFilter;
}

export function SmartAlbumsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { albums, addAlbum } = useAppStore();

  // Calculate counts for each smart album type
  const counts = useMemo(() => {
    const allPhotos = albums
      .filter((a) => !a.isTrashed)
      .flatMap((a) => a.photos.filter((p) => !p.isHidden));

    return {
      favorites: allPhotos.filter((p) => p.isFavorite).length,
      recent: allPhotos.filter((p) => p.createdAt > Date.now() - 7 * 24 * 60 * 60 * 1000).length,
      videos: allPhotos.filter((p) => p.type === 'video').length,
      received: allPhotos.filter((p) => p.senderName).length,
    };
  }, [albums]);

  const smartAlbumOptions: SmartAlbumOption[] = [
    {
      id: 'favorites',
      name: 'Favorites',
      icon: 'heart',
      description: 'All your favorite photos and videos',
      color: '#FF6B9D',
      filter: { type: 'favorites' },
    },
    {
      id: 'recent',
      name: 'Recent',
      icon: 'time',
      description: 'Photos added in the last 7 days',
      color: '#6C63FF',
      filter: { type: 'recent' },
    },
    {
      id: 'videos',
      name: 'Videos',
      icon: 'videocam',
      description: 'All video files',
      color: '#4ECDC4',
      filter: { type: 'videos' },
    },
    {
      id: 'received',
      name: 'Received',
      icon: 'people',
      description: 'Photos sent by friends and family',
      color: '#FFD93D',
      filter: { type: 'fromPerson' },
    },
  ];

  const handleCreateSmartAlbum = (option: SmartAlbumOption) => {
    const album = addAlbum(option.name);

    // Update the album to be a smart album
    const { updateAlbum } = useAppStore.getState();
    updateAlbum(album.id, {
      isSmartAlbum: true,
      smartFilter: option.filter,
    });

    navigation.navigate('AlbumDetail', { albumId: album.id });
  };

  return (
    <View style={styles.container}>
      <Header title="Smart Albums" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Create Smart Albums</Text>
          <Text style={styles.subtitle}>
            Smart albums automatically organize photos based on rules
          </Text>
        </View>

        <View style={styles.grid}>
          {smartAlbumOptions.map((option) => {
            const count = counts[option.id as keyof typeof counts] || 0;

            return (
              <TouchableOpacity
                key={option.id}
                style={styles.card}
                onPress={() => handleCreateSmartAlbum(option)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconContainer, { backgroundColor: option.color + '20' }]}>
                  <Ionicons name={option.icon} size={32} color={option.color} />
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{option.name}</Text>
                  <Text style={styles.cardDescription}>{option.description}</Text>

                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>
                      {count} {count === 1 ? 'item' : 'items'}
                    </Text>
                  </View>
                </View>

                <Ionicons name="add-circle" size={24} color={colors.primary} />
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color={colors.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>How Smart Albums Work</Text>
            <Text style={styles.infoText}>
              Smart albums update automatically as you add or remove photos. They don't move
              photos from other albums - they simply provide a filtered view.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  grid: {
    gap: SPACING.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  cardDescription: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  countBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  countText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    marginTop: SPACING.xl,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  infoText: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
