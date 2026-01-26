import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - SPACING.md * 2;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface Memory {
  yearsAgo: number;
  date: Date;
  photos: Array<{
    photo: MediaItem;
    albumId: string;
    albumName: string;
  }>;
}

export function MemoriesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { albums } = useAppStore();

  const memories = useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentDay = today.getDate();
    const currentYear = today.getFullYear();

    const memoriesMap = new Map<number, Array<{ photo: MediaItem; albumId: string; albumName: string }>>();

    // Find photos from the same day in previous years
    albums.forEach((album) => {
      if (album.isTrashed) return;

      album.photos.forEach((photo) => {
        if (photo.isHidden) return;

        const photoDate = new Date(photo.createdAt);
        const photoMonth = photoDate.getMonth();
        const photoDay = photoDate.getDate();
        const photoYear = photoDate.getFullYear();

        // Check if it's the same month and day, but a previous year
        if (photoMonth === currentMonth && photoDay === currentDay && photoYear < currentYear) {
          const yearsAgo = currentYear - photoYear;

          if (!memoriesMap.has(yearsAgo)) {
            memoriesMap.set(yearsAgo, []);
          }

          memoriesMap.get(yearsAgo)!.push({
            photo,
            albumId: album.id,
            albumName: album.name,
          });
        }
      });
    });

    // Convert to array and sort by years ago (most recent first)
    const memoriesList: Memory[] = [];
    Array.from(memoriesMap.entries())
      .sort(([a], [b]) => a - b)
      .forEach(([yearsAgo, photos]) => {
        const date = new Date(currentYear - yearsAgo, currentMonth, currentDay);
        memoriesList.push({
          yearsAgo,
          date,
          photos,
        });
      });

    return memoriesList;
  }, [albums]);

  const formatMemoryTitle = (yearsAgo: number) => {
    if (yearsAgo === 1) return '1 Year Ago';
    return `${yearsAgo} Years Ago`;
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handlePhotoPress = (albumId: string, mediaId: string) => {
    navigation.navigate('MediaDetail', { albumId, mediaId });
  };

  const renderMemoryCard = (memory: Memory) => (
    <View key={memory.yearsAgo} style={styles.memoryCard}>
      <View style={styles.memoryHeader}>
        <View style={styles.memoryHeaderLeft}>
          <Ionicons name="time" size={24} color={colors.primary} />
          <View style={styles.memoryHeaderText}>
            <Text style={styles.memoryTitle}>{formatMemoryTitle(memory.yearsAgo)}</Text>
            <Text style={styles.memoryDate}>{formatDate(memory.date)}</Text>
          </View>
        </View>
        <View style={styles.memoryBadge}>
          <Text style={styles.memoryBadgeText}>{memory.photos.length}</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.photosContainer}
      >
        {memory.photos.map((item, index) => (
          <TouchableOpacity
            key={`${item.photo.id}-${index}`}
            style={styles.photoCard}
            onPress={() => handlePhotoPress(item.albumId, item.photo.id)}
          >
            <Image
              source={{ uri: item.photo.thumbnailUri || item.photo.uri }}
              style={styles.photoImage}
            />
            <View style={styles.photoOverlay}>
              <Text style={styles.photoAlbum} numberOfLines={1}>
                {item.albumName}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.container}>
      <Header
        title="Memories"
        onBackPress={() => navigation.goBack()}
        subtitle="On This Day"
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {memories.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title="No Memories Yet"
            message="Memories will appear here when you have photos from previous years on this date."
          />
        ) : (
          <>
            <View style={styles.headerSection}>
              <Text style={styles.headerTitle}>Your Memories</Text>
              <Text style={styles.headerSubtitle}>
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </View>

            {memories.map((memory) => renderMemoryCard(memory))}

            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={20} color={colors.textSecondary} />
              <Text style={styles.infoText}>
                Memories show photos from previous years taken on the same day. Check back tomorrow for more!
              </Text>
            </View>
          </>
        )}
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
    headerSection: {
      marginBottom: SPACING.xl,
    },
    headerTitle: {
      fontSize: FONT_SIZES.xxl,
      fontWeight: '700',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    headerSubtitle: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
    },
    memoryCard: {
      backgroundColor: colors.cardBackground,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.lg,
    },
    memoryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: SPACING.md,
    },
    memoryHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    memoryHeaderText: {
      marginLeft: SPACING.sm,
      flex: 1,
    },
    memoryTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 2,
    },
    memoryDate: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
    },
    memoryBadge: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingHorizontal: SPACING.sm,
      paddingVertical: 4,
      minWidth: 32,
      alignItems: 'center',
    },
    memoryBadgeText: {
      fontSize: FONT_SIZES.sm,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    photosContainer: {
      gap: SPACING.sm,
    },
    photoCard: {
      width: 160,
      height: 160,
      borderRadius: BORDER_RADIUS.md,
      overflow: 'hidden',
      backgroundColor: colors.backgroundSecondary,
    },
    photoImage: {
      width: '100%',
      height: '100%',
    },
    photoOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      padding: SPACING.xs,
    },
    photoAlbum: {
      fontSize: FONT_SIZES.xs,
      color: '#FFFFFF',
      fontWeight: '600',
    },
    infoBox: {
      flexDirection: 'row',
      backgroundColor: colors.cardBackground,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      gap: SPACING.sm,
      marginTop: SPACING.md,
    },
    infoText: {
      flex: 1,
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      lineHeight: 20,
    },
  });
