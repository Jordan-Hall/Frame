import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, MediaItem } from '../types';
import { COLORS, SPACING, FONT_SIZES } from '../constants';
import { Header, PhotoGrid, Button, EmptyState } from '../components';
import { pickMedia } from '../utils/photos';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, 'AlbumDetail'>;

export function AlbumDetailScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { albumId } = route.params;

  const { albums, addPhotosToAlbum, removePhotoFromAlbum, setCurrentAlbum, moveAlbumToTrash, toggleHideMedia } =
    useAppStore();
  const album = albums.find((a) => a.id === albumId);

  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  if (!album) {
    return (
      <View style={styles.container}>
        <Header title="Album Not Found" onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="alert-circle-outline"
          title="Album Not Found"
          message="This album may have been deleted"
          actionLabel="Go Back"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const handleAddPhotos = async () => {
    setIsLoading(true);
    try {
      const media = await pickMedia();
      if (media.length > 0) {
        addPhotosToAlbum(albumId, media);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add media. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSelected = () => {
    Alert.alert(
      'Remove Photos',
      `Remove ${selectedPhotos.size} photo(s) from this album?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            selectedPhotos.forEach((photoId) => {
              removePhotoFromAlbum(albumId, photoId);
            });
            setSelectedPhotos(new Set());
            setIsSelecting(false);
          },
        },
      ]
    );
  };

  const handleStartSlideshow = () => {
    if (album.photos.length === 0) {
      Alert.alert('No Photos', 'Add photos to this album before starting a slideshow.');
      return;
    }
    setCurrentAlbum(albumId);
    navigation.navigate('Slideshow', { albumId });
  };

  const handleDeleteAlbum = () => {
    Alert.alert(
      'Move to Trash',
      'This album will be moved to trash and deleted after 30 days.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Move to Trash',
          style: 'destructive',
          onPress: () => {
            moveAlbumToTrash(albumId);
            navigation.goBack();
            Alert.alert('Moved to Trash', 'Album will be permanently deleted in 30 days');
          },
        },
      ]
    );
  };

  const handleHideSelected = () => {
    Alert.alert(
      'Hide Photos',
      `Hide ${selectedPhotos.size} photo(s)? Hidden photos won't appear in slideshows but can be viewed from settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hide',
          onPress: () => {
            selectedPhotos.forEach((photoId) => {
              toggleHideMedia(albumId, photoId);
            });
            setSelectedPhotos(new Set());
            setIsSelecting(false);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title={album.name}
        subtitle={`${album.photos.length} photos`}
        onBackPress={() => navigation.goBack()}
        rightAction={{
          icon: 'ellipsis-vertical',
          onPress: () => {
            Alert.alert(album.name, 'Choose an action', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Edit Album', onPress: () => navigation.navigate('EditAlbum', { albumId }) },
              { text: 'Hide Selected Photos', onPress: () => {
                if (selectedPhotos.size === 0) {
                  setIsSelecting(true);
                } else {
                  handleHideSelected();
                }
              }},
              { text: 'Move to Trash', style: 'destructive', onPress: handleDeleteAlbum },
            ]);
          },
        }}
      />

      {/* Action Bar */}
      <View style={styles.actionBar}>
        <Button
          title="Add Photos"
          onPress={handleAddPhotos}
          variant="primary"
          size="small"
          loading={isLoading}
          icon={<Ionicons name="add" size={18} color={COLORS.text} />}
        />
        <Button
          title="Start Slideshow"
          onPress={handleStartSlideshow}
          variant="secondary"
          size="small"
          disabled={album.photos.length === 0}
          icon={<Ionicons name="play" size={18} color={COLORS.text} />}
        />
        <Button
          title={isSelecting ? 'Cancel' : 'Select'}
          onPress={() => {
            setIsSelecting(!isSelecting);
            setSelectedPhotos(new Set());
          }}
          variant="outline"
          size="small"
        />
      </View>

      {/* Selection Actions */}
      {isSelecting && selectedPhotos.size > 0 && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionText}>
            {selectedPhotos.size} selected
          </Text>
          <Button
            title="Hide"
            onPress={handleHideSelected}
            variant="outline"
            size="small"
          />
          <Button
            title="Remove"
            onPress={handleDeleteSelected}
            variant="danger"
            size="small"
          />
        </View>
      )}

      {/* Photos Grid */}
      {album.photos.length === 0 ? (
        <EmptyState
          icon="images-outline"
          title="No Photos"
          message="Add photos to this album to display them in a slideshow"
          actionLabel="Add Photos"
          onAction={handleAddPhotos}
        />
      ) : (
        <PhotoGrid
          photos={album.photos}
          selectable={isSelecting}
          selectedIds={selectedPhotos}
          onSelectionChange={setSelectedPhotos}
          onPhotoPress={(photo, index) => {
            navigation.navigate('MediaDetail', { mediaId: photo.id, albumId });
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  selectionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
  },
});
