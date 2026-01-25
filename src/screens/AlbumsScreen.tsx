import React, { useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, Album } from '../types';
import { COLORS, SPACING, FONT_SIZES } from '../constants';
import { AlbumCard, EmptyState, Button } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function AlbumsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { albums, deleteAlbum, setCurrentAlbum, frameState } = useAppStore();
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

  if (albums.length === 0) {
    return (
      <View style={styles.container}>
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
    <View style={styles.container}>
      {/* Header Actions */}
      <View style={styles.headerActions}>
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
        data={albums}
        renderItem={renderAlbum}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
});
