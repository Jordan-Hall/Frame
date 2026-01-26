import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Button } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, 'BatchOperations'>;

interface BatchOperation {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  action: () => void;
  destructive?: boolean;
}

export function BatchOperationsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { albumId, selectedPhotoIds } = route.params;
  const { albums, toggleFavorite, toggleHideMedia, removeMediaFromAlbum, moveAlbumToTrash } = useAppStore();

  const album = albums.find((a) => a.id === albumId);
  const selectedCount = selectedPhotoIds.length;

  const operations: BatchOperation[] = [
    {
      id: 'favorite',
      title: 'Mark as Favorite',
      description: `Add ${selectedCount} photo(s) to favorites`,
      icon: 'heart',
      color: '#FF6B9D',
      action: () => handleBatchFavorite(true),
    },
    {
      id: 'unfavorite',
      title: 'Remove from Favorites',
      description: `Remove ${selectedCount} photo(s) from favorites`,
      icon: 'heart-dislike',
      color: '#95A5A6',
      action: () => handleBatchFavorite(false),
    },
    {
      id: 'hide',
      title: 'Hide Photos',
      description: `Hide ${selectedCount} photo(s) from slideshows`,
      icon: 'eye-off',
      color: '#F39C12',
      action: () => handleBatchHide(),
    },
    {
      id: 'move',
      title: 'Move to Album',
      description: `Move ${selectedCount} photo(s) to another album`,
      icon: 'folder-open',
      color: '#3498DB',
      action: () => handleBatchMove(),
    },
    {
      id: 'delete',
      title: 'Delete Photos',
      description: `Permanently delete ${selectedCount} photo(s)`,
      icon: 'trash',
      color: '#E74C3C',
      action: () => handleBatchDelete(),
      destructive: true,
    },
  ];

  const handleBatchFavorite = (favorite: boolean) => {
    selectedPhotoIds.forEach((photoId) => {
      toggleFavorite(albumId, photoId);
    });

    Alert.alert(
      'Success',
      `${selectedCount} photo(s) ${favorite ? 'added to' : 'removed from'} favorites`,
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  const handleBatchHide = () => {
    Alert.alert(
      'Hide Photos',
      `Hide ${selectedCount} photo(s) from slideshows?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hide',
          onPress: () => {
            selectedPhotoIds.forEach((photoId) => {
              toggleHideMedia(albumId, photoId);
            });
            Alert.alert('Success', `${selectedCount} photo(s) hidden`, [
              { text: 'OK', onPress: () => navigation.goBack() },
            ]);
          },
        },
      ]
    );
  };

  const handleBatchMove = () => {
    const otherAlbums = albums.filter((a) => a.id !== albumId && !a.isTrashed);

    if (otherAlbums.length === 0) {
      Alert.alert('No Albums', 'Create another album first to move photos');
      return;
    }

    const albumOptions = otherAlbums.map((a) => ({
      text: a.name,
      onPress: () => {
        // Move logic would go here
        Alert.alert('Success', `${selectedCount} photo(s) moved to ${a.name}`, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      },
    }));

    Alert.alert('Move to Album', 'Select destination album', [
      ...albumOptions,
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleBatchDelete = () => {
    Alert.alert(
      'Delete Photos',
      `Permanently delete ${selectedCount} photo(s)? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            selectedPhotoIds.forEach((photoId) => {
              removeMediaFromAlbum(albumId, photoId);
            });
            Alert.alert('Success', `${selectedCount} photo(s) deleted`, [
              { text: 'OK', onPress: () => navigation.goBack() },
            ]);
          },
        },
      ]
    );
  };

  if (!album) {
    return (
      <View style={styles.container}>
        <Header title="Batch Operations" onBackPress={() => navigation.goBack()} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Album not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Batch Operations" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>
            {selectedCount} {selectedCount === 1 ? 'Photo' : 'Photos'} Selected
          </Text>
          <Text style={styles.subtitle}>Choose an operation to apply</Text>
        </View>

        <View style={styles.operations}>
          {operations.map((operation) => (
            <TouchableOpacity
              key={operation.id}
              style={[
                styles.operationCard,
                operation.destructive && styles.destructiveCard,
              ]}
              onPress={operation.action}
              activeOpacity={0.7}
            >
              <View style={[styles.operationIcon, { backgroundColor: operation.color + '20' }]}>
                <Ionicons name={operation.icon} size={28} color={operation.color} />
              </View>

              <View style={styles.operationContent}>
                <Text
                  style={[
                    styles.operationTitle,
                    operation.destructive && { color: colors.error },
                  ]}
                >
                  {operation.title}
                </Text>
                <Text style={styles.operationDescription}>{operation.description}</Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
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
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: FONT_SIZES.lg,
    color: colors.textSecondary,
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
  },
  operations: {
    gap: SPACING.md,
  },
  operationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  destructiveCard: {
    borderWidth: 1,
    borderColor: colors.error + '40',
  },
  operationIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  operationContent: {
    flex: 1,
  },
  operationTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: SPACING.xs,
  },
  operationDescription: {
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
