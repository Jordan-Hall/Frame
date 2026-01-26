import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { useTheme } from '../contexts/ThemeContext';
import { Header, Card } from '../components';

interface Statistic {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export function StatisticsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { albums, connectedDevices } = useAppStore();

  const statistics = useMemo(() => {
    const allAlbums = albums.filter((a) => !a.isTrashed);
    const allPhotos = allAlbums.flatMap((a) => a.photos.filter((p) => !p.isHidden));

    const totalPhotos = allPhotos.length;
    const totalVideos = allPhotos.filter((p) => p.type === 'video').length;
    const favoritePhotos = allPhotos.filter((p) => p.isFavorite).length;
    const hiddenPhotos = albums.flatMap((a) => a.photos.filter((p) => p.isHidden)).length;
    const receivedPhotos = allPhotos.filter((p) => p.senderName).length;
    const trashedAlbums = albums.filter((a) => a.isTrashed).length;

    // Calculate total reactions
    const totalReactions = allPhotos.reduce((sum, p) => sum + p.reactions.length, 0);

    // Calculate storage estimate (rough estimate)
    const estimatedStorage = Math.round((totalPhotos * 2.5 + totalVideos * 15) / 1024); // GB

    // Find oldest and newest photos
    const sortedByDate = [...allPhotos].sort((a, b) => a.createdAt - b.createdAt);
    const oldestPhoto = sortedByDate[0];
    const newestPhoto = sortedByDate[sortedByDate.length - 1];

    const stats: Statistic[] = [
      {
        label: 'Total Albums',
        value: allAlbums.length,
        icon: 'albums',
        color: '#6C63FF',
      },
      {
        label: 'Total Photos',
        value: totalPhotos,
        icon: 'images',
        color: '#FF6B9D',
      },
      {
        label: 'Videos',
        value: totalVideos,
        icon: 'videocam',
        color: '#4ECDC4',
      },
      {
        label: 'Favorites',
        value: favoritePhotos,
        icon: 'heart',
        color: '#E74C3C',
      },
      {
        label: 'Hidden',
        value: hiddenPhotos,
        icon: 'eye-off',
        color: '#95A5A6',
      },
      {
        label: 'Received from Others',
        value: receivedPhotos,
        icon: 'people',
        color: '#FFD93D',
      },
      {
        label: 'Reactions',
        value: totalReactions,
        icon: 'happy',
        color: '#F39C12',
      },
      {
        label: 'Connected Devices',
        value: connectedDevices.length,
        icon: 'phone-portrait',
        color: '#3498DB',
      },
      {
        label: 'Trashed Albums',
        value: trashedAlbums,
        icon: 'trash',
        color: '#BDC3C7',
      },
      {
        label: 'Est. Storage Used',
        value: `~${estimatedStorage} GB`,
        icon: 'save',
        color: '#9B59B6',
      },
    ];

    return {
      stats,
      oldestPhoto,
      newestPhoto,
      totalPhotos,
    };
  }, [albums, connectedDevices]);

  const renderStatCard = (stat: Statistic, index: number) => (
    <View key={index} style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: stat.color + '20' }]}>
        <Ionicons name={stat.icon} size={24} color={stat.color} />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{stat.value}</Text>
        <Text style={styles.statLabel}>{stat.label}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Header title="Statistics" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Your Library Stats</Text>
          <Text style={styles.subtitle}>Overview of your photo collection</Text>
        </View>

        {/* Main Stats Grid */}
        <View style={styles.statsGrid}>
          {statistics.stats.map((stat, index) => renderStatCard(stat, index))}
        </View>

        {/* Timeline Info */}
        {statistics.oldestPhoto && statistics.newestPhoto && (
          <Card style={styles.timelineCard}>
            <View style={styles.timelineHeader}>
              <Ionicons name="time" size={24} color={colors.primary} />
              <Text style={styles.timelineTitle}>Collection Timeline</Text>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineLabel}>Oldest Photo</Text>
              <Text style={styles.timelineValue}>
                {new Date(statistics.oldestPhoto.createdAt).toLocaleDateString()}
              </Text>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineLabel}>Newest Photo</Text>
              <Text style={styles.timelineValue}>
                {new Date(statistics.newestPhoto.createdAt).toLocaleDateString()}
              </Text>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineLabel}>Collection Span</Text>
              <Text style={styles.timelineValue}>
                {Math.ceil(
                  (statistics.newestPhoto.createdAt - statistics.oldestPhoto.createdAt) /
                    (1000 * 60 * 60 * 24)
                )}{' '}
                days
              </Text>
            </View>
          </Card>
        )}

        {/* Fun Facts */}
        {statistics.totalPhotos > 0 && (
          <Card style={styles.funFactsCard}>
            <View style={styles.funFactsHeader}>
              <Ionicons name="sparkles" size={24} color={colors.accent} />
              <Text style={styles.funFactsTitle}>Fun Facts</Text>
            </View>

            <Text style={styles.funFact}>
              📸 You have enough photos for a{' '}
              {Math.ceil(statistics.totalPhotos / 60)}-minute slideshow at 1 photo per second!
            </Text>

            <Text style={styles.funFact}>
              💾 Your collection would fit on about {Math.ceil(statistics.totalPhotos / 500)} CDs
              (if anyone still uses those!)
            </Text>

            {typeof statistics.stats[3].value === 'number' && statistics.stats[3].value > 0 && (
              <Text style={styles.funFact}>
                ❤️ {Math.round(((statistics.stats[3].value as number) / statistics.totalPhotos) * 100)}% of
                your photos are favorites!
              </Text>
            )}
          </Card>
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  statCard: {
    width: '48.5%',
    backgroundColor: colors.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  timelineCard: {
    marginBottom: SPACING.lg,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  timelineTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
  },
  timelineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timelineLabel: {
    fontSize: FONT_SIZES.md,
    color: colors.textSecondary,
  },
  timelineValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: colors.text,
  },
  funFactsCard: {
    backgroundColor: colors.cardBackground,
  },
  funFactsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  funFactsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: colors.text,
  },
  funFact: {
    fontSize: FONT_SIZES.md,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: SPACING.sm,
  },
});
