import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, Photo } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Button, PhotoGrid } from '../components';
import { pickImages } from '../utils/photos';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function CreateAlbumScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { addAlbum, addPhotosToAlbum } = useAppStore();

  const [name, setName] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleAddPhotos = async () => {
    setIsLoading(true);
    try {
      const newPhotos = await pickImages();
      if (newPhotos.length > 0) {
        setPhotos((prev) => [...prev, ...newPhotos]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select photos. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleCreate = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an album name.');
      return;
    }

    const album = addAlbum(name.trim());
    if (photos.length > 0) {
      addPhotosToAlbum(album.id, photos);
    }

    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header
        title="Create Album"
        onBackPress={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <View style={styles.inputSection}>
          <Text style={styles.label}>Album Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter album name"
            placeholderTextColor={COLORS.textMuted}
            autoFocus
          />
        </View>

        <View style={styles.photosSection}>
          <View style={styles.photoHeader}>
            <Text style={styles.label}>
              Photos {photos.length > 0 && `(${photos.length})`}
            </Text>
            <Button
              title="Add Photos"
              onPress={handleAddPhotos}
              variant="outline"
              size="small"
              loading={isLoading}
            />
          </View>

          {photos.length > 0 ? (
            <PhotoGrid
              photos={photos}
              selectable
              selectedIds={new Set()}
              onPhotoLongPress={(photo) => {
                Alert.alert('Remove Photo', 'Remove this photo from the album?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => handleRemovePhoto(photo.id),
                  },
                ]);
              }}
            />
          ) : (
            <View style={styles.emptyPhotos}>
              <Text style={styles.emptyText}>
                No photos added yet. Tap "Add Photos" to select images.
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title="Cancel"
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.footerButton}
        />
        <Button
          title="Create Album"
          onPress={handleCreate}
          variant="primary"
          style={styles.footerButton}
          disabled={!name.trim()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  inputSection: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.lg,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photosSection: {
    flex: 1,
  },
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
  },
  emptyPhotos: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    padding: SPACING.md,
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerButton: {
    flex: 1,
  },
});
