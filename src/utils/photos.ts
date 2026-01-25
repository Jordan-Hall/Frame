import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { v4 as uuidv4 } from 'uuid';
import { Photo } from '../types';

export async function requestMediaPermissions(): Promise<boolean> {
  const { status } = await MediaLibrary.requestPermissionsAsync();
  return status === 'granted';
}

export async function pickImages(): Promise<Photo[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    quality: 1,
    exif: false,
  });

  if (result.canceled) {
    return [];
  }

  return result.assets.map((asset) => ({
    id: uuidv4(),
    uri: asset.uri,
    filename: asset.fileName || `photo_${Date.now()}`,
    width: asset.width,
    height: asset.height,
    createdAt: Date.now(),
  }));
}

export async function getPhotosFromLibrary(limit: number = 50): Promise<Photo[]> {
  const hasPermission = await requestMediaPermissions();
  if (!hasPermission) {
    throw new Error('Media library permission not granted');
  }

  const { assets } = await MediaLibrary.getAssetsAsync({
    mediaType: MediaLibrary.MediaType.photo,
    first: limit,
    sortBy: [MediaLibrary.SortBy.creationTime],
  });

  return assets.map((asset) => ({
    id: asset.id,
    uri: asset.uri,
    filename: asset.filename,
    width: asset.width,
    height: asset.height,
    createdAt: asset.creationTime,
  }));
}

export function shufflePhotos<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
