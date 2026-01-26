import React, { useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Button, EmptyState, AlbumCard } from '../components';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function TrashScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { albums, restoreAlbumFromTrash, permanentlyDeleteAlbum, cleanupExpiredTrash } =
    useAppStore();

  // Cleanup expired trash on mount
  useEffect(() => {
    cleanupExpiredTrash();
  }, [cleanupExpiredTrash]);

  const trashedAlbums = albums.filter((album) => album.isTrashed);

  const handleRestore = (albumId: string, albumName: string) => {
    Alert.alert(
      'Restore Album',
      `Restore "${albumName}"? It will be moved back to your albums.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            restoreAlbumFromTrash(albumId);
            Alert.alert('Restored', `"${albumName}" has been restored.`);
          },
        },
      ]
    );
  };

  const handlePermanentDelete = (albumId: string, albumName: string) => {
    Alert.alert(
      'Delete Permanently',
      `Permanently delete "${albumName}"? This action cannot be undone and all photos in this album will be lost.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: () => {
            permanentlyDeleteAlbum(albumId);
            Alert.alert('Deleted', `"${albumName}" has been permanently deleted.`);
          },
        },
      ]
    );
  };

  const handleEmptyTrash = () => {
    if (trashedAlbums.length === 0) return;

    Alert.alert(
      'Empty Trash',
      `Permanently delete all ${trashedAlbums.length} album(s) in trash? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Empty Trash',
          style: 'destructive',
          onPress: () => {
            trashedAlbums.forEach((album) => permanentlyDeleteAlbum(album.id));
            Alert.alert('Trash Emptied', 'All albums have been permanently deleted.');
          },
        },
      ]
    );
  };

  const getDaysRemaining = (deletesAt?: number) => {
    if (!deletesAt) return 0;
    const daysRemaining = Math.ceil((deletesAt - Date.now()) / (1000 * 60 * 60 * 24));
    return Math.max(0, daysRemaining);
  };

  if (trashedAlbums.length === 0) {
    return (
      <View style={styles.container}>
        <Header title="Trash" onBackPress={() => navigation.goBack()} />
        <EmptyState
          icon="trash-outline"
          title="Trash is Empty"
          message="Deleted albums will appear here for 30 days before being permanently removed."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Trash" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle" size={20} color={colors.textSecondary} />
          <Text style={styles.infoText}>
            Albums in trash will be automatically deleted after 30 days.
          </Text>
        </View>

        {/* Empty Trash Button */}
        {trashedAlbums.length > 0 && (
          <View style={styles.actionBar}>
            <Button
              title={`Empty Trash (${trashedAlbums.length})`}
              onPress={handleEmptyTrash}
              variant="outline"
              icon={<Ionicons name="trash" size={20} color={colors.error} />}
              style={styles.emptyButton}
            />
          </View>
        )}

        {/* Trashed Albums */}
        <View style={styles.albumsGrid}>
          {trashedAlbums.map((album) => {
            const daysRemaining = getDaysRemaining(album.deletesAt);

            return (
              <View key={album.id} style={styles.albumItem}>
                <View style={styles.albumCardWrapper}>
                  <AlbumCard
                    album={album}
                    onPress={() => {}}
                    size="medium"
                  />
                  <View style={styles.deleteWarning}>
                    <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                    <Text style={styles.deleteWarningText}>
                      Deletes in {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>

                <View style={styles.albumActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.success + '20' }]}
                    onPress={() => handleRestore(album.id, album.name)}
                  >
                    <Ionicons name="arrow-undo" size={20} color={colors.success} />
                    <Text style={[styles.actionButtonText, { color: colors.success }]}>
                      Restore
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.error + '20' }]}
                    onPress={() => handlePermanentDelete(album.id, album.name)}
                  >
                    <Ionicons name="trash" size={20} color={colors.error} />
                    <Text style={[styles.actionButtonText, { color: colors.error }]}>
                      Delete Forever
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  infoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actionBar: {
    marginBottom: SPACING.lg,
  },
  emptyButton: {
    borderColor: colors.error,
  },
  albumsGrid: {
    gap: SPACING.lg,
  },
  albumItem: {
    marginBottom: SPACING.md,
  },
  albumCardWrapper: {
    position: 'relative',
    marginBottom: SPACING.sm,
  },
  deleteWarning: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground + 'E6',
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    gap: 4,
  },
  deleteWarningText: {
    fontSize: FONT_SIZES.xs,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  albumActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  actionButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
});
