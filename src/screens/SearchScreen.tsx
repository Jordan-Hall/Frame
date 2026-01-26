import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, MediaItem } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, EmptyState } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const ITEM_SPACING = SPACING.xs;
const ITEM_SIZE = (width - SPACING.md * 2 - ITEM_SPACING * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

interface SearchResult {
  photo: MediaItem;
  albumId: string;
  albumName: string;
}

export function SearchScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { albums } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');

  // Search across all photos in all albums
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase().trim();
    const results: SearchResult[] = [];

    albums.forEach((album) => {
      // Skip trashed albums
      if (album.isTrashed) return;

      album.photos.forEach((photo) => {
        // Skip hidden photos (optional - you can change this)
        if (photo.isHidden) return;

        // Search in filename
        const matchesFilename = photo.filename.toLowerCase().includes(query);

        // Search in caption
        const matchesCaption = photo.caption?.toLowerCase().includes(query) || false;

        // Search in sender name
        const matchesSender = photo.senderName?.toLowerCase().includes(query) || false;

        // Search in album name
        const matchesAlbum = album.name.toLowerCase().includes(query);

        if (matchesFilename || matchesCaption || matchesSender || matchesAlbum) {
          results.push({
            photo,
            albumId: album.id,
            albumName: album.name,
          });
        }
      });
    });

    return results;
  }, [albums, searchQuery]);

  const handlePhotoPress = (albumId: string, mediaId: string) => {
    navigation.navigate('MediaDetail', { albumId, mediaId });
  };

  const handleClear = () => {
    setSearchQuery('');
  };

  const renderSearchHints = () => {
    if (searchQuery.trim()) return null;

    const totalPhotos = albums
      .filter((a) => !a.isTrashed)
      .reduce((sum, a) => sum + a.photos.filter((p) => !p.isHidden).length, 0);

    return (
      <View style={styles.hints}>
        <Text style={styles.hintsTitle}>Search Tips</Text>

        <View style={styles.hint}>
          <Ionicons name="images-outline" size={20} color={colors.primary} />
          <Text style={styles.hintText}>
            Search by filename, caption, or sender name
          </Text>
        </View>

        <View style={styles.hint}>
          <Ionicons name="albums-outline" size={20} color={colors.primary} />
          <Text style={styles.hintText}>
            Search by album name to filter photos
          </Text>
        </View>

        <View style={styles.hint}>
          <Ionicons name="videocam-outline" size={20} color={colors.primary} />
          <Text style={styles.hintText}>
            Results include both photos and videos
          </Text>
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            Searching across {totalPhotos} photo{totalPhotos !== 1 ? 's' : ''} in{' '}
            {albums.filter((a) => !a.isTrashed).length} album
            {albums.filter((a) => !a.isTrashed).length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>
    );
  };

  const renderEmptyResults = () => {
    if (!searchQuery.trim()) return null;

    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon="search-outline"
          title="No Results Found"
          message={`No photos found matching "${searchQuery}"`}
        />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header title="Search Photos" onBackPress={() => navigation.goBack()} />

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search photos, albums, senders..."
            placeholderTextColor={colors.textMuted}
            autoFocus
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search Results Count */}
        {searchQuery.trim() && searchResults.length > 0 && (
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCount}>
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Search Hints */}
        {renderSearchHints()}

        {/* Empty Results */}
        {searchQuery.trim() && searchResults.length === 0 && renderEmptyResults()}

        {/* Photo Grid */}
        {searchResults.length > 0 && (
          <View style={styles.photoGrid}>
            {searchResults.map(({ photo, albumId, albumName }) => (
              <TouchableOpacity
                key={`${albumId}-${photo.id}`}
                style={styles.photoItem}
                onPress={() => handlePhotoPress(albumId, photo.id)}
                activeOpacity={0.8}
              >
                <Image
                  source={{ uri: photo.thumbnailUri || photo.uri }}
                  style={styles.photoImage}
                  resizeMode="cover"
                />

                {/* Album Badge */}
                <View style={styles.albumBadge}>
                  <Ionicons name="albums" size={12} color={COLORS.background} />
                  <Text style={styles.albumBadgeText} numberOfLines={1}>
                    {albumName}
                  </Text>
                </View>

                {/* Video Badge */}
                {photo.type === 'video' && (
                  <View style={styles.videoBadge}>
                    <Ionicons name="play-circle" size={32} color={COLORS.background} />
                  </View>
                )}

                {/* Favorite Badge */}
                {photo.isFavorite && (
                  <View style={styles.favoriteBadge}>
                    <Ionicons name="heart" size={16} color={colors.heart} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: colors.text,
    paddingVertical: SPACING.sm,
  },
  clearButton: {
    padding: SPACING.xs,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  resultsHeader: {
    marginBottom: SPACING.md,
  },
  resultsCount: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.text,
  },
  hints: {
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  hintsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  hintText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  statsContainer: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statsText: {
    fontSize: FONT_SIZES.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  emptyContainer: {
    paddingVertical: SPACING.xxl,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ITEM_SPACING,
  },
  photoItem: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  albumBadge: {
    position: 'absolute',
    bottom: SPACING.xs,
    left: SPACING.xs,
    right: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    gap: 4,
  },
  albumBadgeText: {
    flex: 1,
    fontSize: FONT_SIZES.xs,
    color: COLORS.background,
    fontWeight: '600',
  },
  videoBadge: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -16 }, { translateY: -16 }],
  },
  favoriteBadge: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: BORDER_RADIUS.round,
    padding: 4,
  },
});
