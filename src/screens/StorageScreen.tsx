import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { getStorageUsed } from '../services/mediaStorageService';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card } from '../components';

interface StorageInfo {
  totalUsed: number;
  byType: {
    photos: number;
    videos: number;
    thumbnails: number;
  };
  byAlbum: Array<{
    albumId: string;
    albumName: string;
    size: number;
    photoCount: number;
  }>;
}

export function StorageScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { albums } = useAppStore();

  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const calculateStorage = async () => {
      try {
        const totalUsed = await getStorageUsed();

        // Calculate storage by type (estimated)
        const allPhotos = albums.flatMap((a) => a.photos);
        const photoCount = allPhotos.filter((p) => p.type === 'photo').length;
        const videoCount = allPhotos.filter((p) => p.type === 'video').length;

        // Rough estimates (MB)
        const photoStorage = photoCount * 2.5; // ~2.5MB per photo
        const videoStorage = videoCount * 15; // ~15MB per video
        const thumbnailStorage = allPhotos.length * 0.05; // ~50KB per thumbnail

        // Calculate storage by album
        const byAlbum = albums
          .filter((a) => !a.isTrashed && a.photos.length > 0)
          .map((album) => {
            const photos = album.photos.filter((p) => p.type === 'photo').length;
            const videos = album.photos.filter((p) => p.type === 'video').length;
            const size = photos * 2.5 + videos * 15;

            return {
              albumId: album.id,
              albumName: album.name,
              size,
              photoCount: album.photos.length,
            };
          })
          .sort((a, b) => b.size - a.size);

        setStorageInfo({
          totalUsed: totalUsed / (1024 * 1024), // Convert to MB
          byType: {
            photos: photoStorage,
            videos: videoStorage,
            thumbnails: thumbnailStorage,
          },
          byAlbum,
        });
      } catch (error) {
        console.error('Failed to calculate storage:', error);
      } finally {
        setIsLoading(false);
      }
    };

    calculateStorage();
  }, [albums]);

  const formatSize = (mb: number) => {
    if (mb < 1) {
      return `${Math.round(mb * 1024)} KB`;
    }
    if (mb < 1024) {
      return `${mb.toFixed(1)} MB`;
    }
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  const getStorageColor = (percentage: number) => {
    if (percentage < 50) return colors.success;
    if (percentage < 80) return colors.warning;
    return colors.error;
  };

  if (isLoading || !storageInfo) {
    return (
      <View style={styles.container}>
        <Header title="Storage" onBackPress={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Calculating storage...</Text>
        </View>
      </View>
    );
  }

  const storagePercentage = Math.min((storageInfo.totalUsed / 1024) * 100, 100); // Assume 1GB limit for demo

  return (
    <View style={styles.container}>
      <Header title="Storage" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Total Storage */}
        <Card>
          <Text style={styles.cardTitle}>Total Storage Used</Text>
          <View style={styles.storageOverview}>
            <Text style={styles.storageAmount}>{formatSize(storageInfo.totalUsed)}</Text>
            <Text style={styles.storageLabel}>of estimated 1 GB</Text>
          </View>

          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${Math.min(storagePercentage, 100)}%`,
                  backgroundColor: getStorageColor(storagePercentage),
                },
              ]}
            />
          </View>

          <Text style={styles.progressText}>{storagePercentage.toFixed(1)}% used</Text>
        </Card>

        {/* Storage by Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Storage by Type</Text>
          <Card padding="none">
            <View style={styles.typeRow}>
              <View style={[styles.typeIcon, { backgroundColor: '#FF6B9D20' }]}>
                <Ionicons name="image" size={24} color="#FF6B9D" />
              </View>
              <View style={styles.typeInfo}>
                <Text style={styles.typeName}>Photos</Text>
                <Text style={styles.typeSize}>{formatSize(storageInfo.byType.photos)}</Text>
              </View>
            </View>

            <View style={styles.typeRow}>
              <View style={[styles.typeIcon, { backgroundColor: '#4ECDC420' }]}>
                <Ionicons name="videocam" size={24} color="#4ECDC4" />
              </View>
              <View style={styles.typeInfo}>
                <Text style={styles.typeName}>Videos</Text>
                <Text style={styles.typeSize}>{formatSize(storageInfo.byType.videos)}</Text>
              </View>
            </View>

            <View style={styles.typeRow}>
              <View style={[styles.typeIcon, { backgroundColor: '#9B59B620' }]}>
                <Ionicons name="albums" size={24} color="#9B59B6" />
              </View>
              <View style={styles.typeInfo}>
                <Text style={styles.typeName}>Thumbnails</Text>
                <Text style={styles.typeSize}>{formatSize(storageInfo.byType.thumbnails)}</Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Storage by Album */}
        {storageInfo.byAlbum.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Storage by Album</Text>
            {storageInfo.byAlbum.map((album, index) => {
              const percentage = (album.size / storageInfo.totalUsed) * 100;
              return (
                <Card key={album.albumId} style={index > 0 ? styles.albumCardSpacing : undefined}>
                  <View style={styles.albumHeader}>
                    <Text style={styles.albumName}>{album.albumName}</Text>
                    <Text style={styles.albumSize}>{formatSize(album.size)}</Text>
                  </View>
                  <Text style={styles.albumCount}>{album.photoCount} items</Text>
                  <View style={styles.albumProgressContainer}>
                    <View
                      style={[
                        styles.albumProgress,
                        {
                          width: `${percentage}%`,
                          backgroundColor: colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.albumPercent}>{percentage.toFixed(1)}% of total</Text>
                </Card>
              );
            })}
          </View>
        )}

        {/* Storage Tips */}
        <Card style={styles.tipsCard}>
          <View style={styles.tipsHeader}>
            <Ionicons name="bulb-outline" size={24} color={colors.accent} />
            <Text style={styles.tipsTitle}>Storage Tips</Text>
          </View>
          <Text style={styles.tipText}>
            • Clear trash to permanently delete old albums
          </Text>
          <Text style={styles.tipText}>
            • Videos use significantly more storage than photos
          </Text>
          <Text style={styles.tipText}>
            • Remove duplicate or unwanted photos to free up space
          </Text>
          <Text style={styles.tipText}>
            • Consider moving old photos to external storage
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) =>
  StyleSheet.create({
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
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: {
      marginTop: SPACING.md,
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
    },
    cardTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.md,
    },
    storageOverview: {
      alignItems: 'center',
      marginBottom: SPACING.lg,
    },
    storageAmount: {
      fontSize: 48,
      fontWeight: '700',
      color: colors.text,
    },
    storageLabel: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      marginTop: SPACING.xs,
    },
    progressBarContainer: {
      height: 12,
      backgroundColor: colors.border,
      borderRadius: 6,
      overflow: 'hidden',
      marginBottom: SPACING.sm,
    },
    progressBar: {
      height: '100%',
      borderRadius: 6,
    },
    progressText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    section: {
      marginTop: SPACING.lg,
    },
    sectionTitle: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.sm,
    },
    typeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    typeIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    typeInfo: {
      flex: 1,
      marginLeft: SPACING.md,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    typeName: {
      fontSize: FONT_SIZES.md,
      color: colors.text,
      fontWeight: '600',
    },
    typeSize: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    albumCardSpacing: {
      marginTop: SPACING.sm,
    },
    albumHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.xs,
    },
    albumName: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
      flex: 1,
    },
    albumSize: {
      fontSize: FONT_SIZES.md,
      fontWeight: '700',
      color: colors.primary,
    },
    albumCount: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginBottom: SPACING.sm,
    },
    albumProgressContainer: {
      height: 6,
      backgroundColor: colors.border,
      borderRadius: 3,
      overflow: 'hidden',
      marginBottom: SPACING.xs,
    },
    albumProgress: {
      height: '100%',
      borderRadius: 3,
    },
    albumPercent: {
      fontSize: FONT_SIZES.xs,
      color: colors.textSecondary,
    },
    tipsCard: {
      marginTop: SPACING.lg,
      backgroundColor: colors.cardBackground,
    },
    tipsHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    tipsTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
    },
    tipText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 24,
      marginBottom: SPACING.xs,
    },
  });
