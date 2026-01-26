import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, Album } from '../types';
import { COLORS, SPACING, FONT_SIZES } from '../constants';
import { AlbumCard, EmptyState, Button } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function AlbumsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { albums, deleteAlbum, setCurrentAlbum, frameState, getPrivatePhotos } = useAppStore();
  const privatePhotosCount = getPrivatePhotos().length;

  // Filter out the private album from the main list
  const visibleAlbums = albums.filter((a) => a.id !== 'private-album');
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedAlbums, setSelectedAlbums] = useState<Set<string>>(new Set());

  const handleAlbumPress = (album: Album) => {
    if (isSelecting) {
      const newSelection = new Set(selectedAlbums);
      if (newSelection.has(album.id)) {
        newSelection.delete(album.id);
      } else {
        newSelection.add(album.id);
      }
      setSelectedAlbums(newSelection);
    } else {
      navigation.navigate('AlbumDetail', { albumId: album.id });
    }
  };

  const handlePlayAlbum = (albumId: string) => {
    setCurrentAlbum(albumId);
    navigation.navigate('Slideshow', { albumId });
  };

  const handleDeleteSelected = () => {
    Alert.alert(
      'Delete Albums',
      `Are you sure you want to delete ${selectedAlbums.size} album(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            selectedAlbums.forEach((id) => deleteAlbum(id));
            setSelectedAlbums(new Set());
            setIsSelecting(false);
          },
        },
      ]
    );
  };

  const renderAlbum = ({ item }: { item: Album }) => (
    <View style={styles.albumItem}>
      <AlbumCard
        album={item}
        onPress={() => handleAlbumPress(item)}
        onPlayPress={() => handlePlayAlbum(item.id)}
        isSelected={
          isSelecting
            ? selectedAlbums.has(item.id)
            : item.id === frameState.currentAlbumId
        }
        size="large"
      />
    </View>
  );

  if (visibleAlbums.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Screen Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Albums</Text>
        </View>

        {/* Private Album Shortcut */}
        <TouchableOpacity
          style={[styles.privateAlbumCard, { marginHorizontal: SPACING.md }]}
          onPress={() => navigation.navigate('PrivateAlbum')}
        >
          <View style={styles.privateAlbumIcon}>
            <Ionicons name="lock-closed" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.privateAlbumInfo}>
            <Text style={styles.privateAlbumTitle}>Private Album</Text>
            <Text style={styles.privateAlbumCount}>
              {privatePhotosCount} {privatePhotosCount === 1 ? 'photo' : 'photos'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <EmptyState
          icon="images-outline"
          title="No Albums"
          message="Create your first album to organize and display your photos"
          actionLabel="Create Album"
          onAction={() => navigation.navigate('CreateAlbum')}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Screen Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.screenTitle}>Albums</Text>
      </View>

      {/* Header Actions */}
      <View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.navigate('Search')}
        >
          <Ionicons name="search" size={24} color={COLORS.text} />
          <Text style={styles.headerButtonText}>Search</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => {
            setIsSelecting(!isSelecting);
            setSelectedAlbums(new Set());
          }}
        >
          <Ionicons
            name={isSelecting ? 'close' : 'checkmark-circle-outline'}
            size={24}
            color={COLORS.text}
          />
          <Text style={styles.headerButtonText}>
            {isSelecting ? 'Cancel' : 'Select'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.navigate('CreateAlbum')}
        >
          <Ionicons name="add" size={24} color={COLORS.primary} />
          <Text style={[styles.headerButtonText, { color: COLORS.primary }]}>
            New Album
          </Text>
        </TouchableOpacity>
      </View>

      {/* Smart Albums Button */}
      {!isSelecting && (
        <View style={styles.smartAlbumsContainer}>
          <TouchableOpacity
            style={styles.smartAlbumsButton}
            onPress={() => navigation.navigate('SmartAlbums')}
          >
            <Ionicons name="sparkles" size={20} color={COLORS.primary} />
            <Text style={styles.smartAlbumsText}>Create Smart Album</Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Selection Actions */}
      {isSelecting && selectedAlbums.size > 0 && (
        <View style={styles.selectionActions}>
          <Text style={styles.selectionCount}>
            {selectedAlbums.size} selected
          </Text>
          <Button
            title="Delete"
            onPress={handleDeleteSelected}
            variant="danger"
            size="small"
          />
        </View>
      )}

      <FlatList
        data={visibleAlbums}
        renderItem={renderAlbum}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <TouchableOpacity
            style={styles.privateAlbumCard}
            onPress={() => navigation.navigate('PrivateAlbum')}
          >
            <View style={styles.privateAlbumIcon}>
              <Ionicons name="lock-closed" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.privateAlbumInfo}>
              <Text style={styles.privateAlbumTitle}>Private Album</Text>
              <Text style={styles.privateAlbumCount}>
                {privatePhotosCount} {privatePhotosCount === 1 ? 'photo' : 'photos'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  titleContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  screenTitle: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    padding: SPACING.sm,
  },
  headerButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  smartAlbumsContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  smartAlbumsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    padding: SPACING.md,
    borderRadius: SPACING.sm,
    gap: SPACING.sm,
  },
  smartAlbumsText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
  },
  selectionActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectionCount: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
  },
  list: {
    padding: SPACING.md,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  albumItem: {
    width: '48%',
  },
  privateAlbumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  privateAlbumIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  privateAlbumInfo: {
    flex: 1,
  },
  privateAlbumTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  privateAlbumCount: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
