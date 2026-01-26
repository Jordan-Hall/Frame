import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Card, Button } from '../components';

type EditMetadataRouteProp = RouteProp<RootStackParamList, 'EditMetadata'>;

export function EditMetadataScreen() {
  const navigation = useNavigation();
  const route = useRoute<EditMetadataRouteProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { albums, updatePhoto } = useAppStore();

  const { mediaId, albumId } = route.params;

  // Find the media item
  const album = albums.find((a) => a.id === albumId);
  const media = album?.photos.find((p) => p.id === mediaId);

  const [filename, setFilename] = useState(media?.filename || '');
  const [createdAt, setCreatedAt] = useState(new Date(media?.createdAt || Date.now()));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  if (!media || !album) {
    return (
      <View style={styles.container}>
        <Header title="Edit Metadata" onBackPress={() => navigation.goBack()} />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.error} />
          <Text style={styles.errorText}>Media not found</Text>
        </View>
      </View>
    );
  }

  const handleSave = () => {
    if (!filename.trim()) {
      Alert.alert('Invalid Filename', 'Filename cannot be empty');
      return;
    }

    // Update the photo metadata
    updatePhoto(albumId, mediaId, {
      filename: filename.trim(),
      createdAt: createdAt.getTime(),
    });

    Alert.alert('Metadata Updated', 'Photo metadata has been successfully updated', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Changes',
      'Discard all changes and restore original metadata?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setFilename(media.filename);
            setCreatedAt(new Date(media.createdAt));
          },
        },
      ]
    );
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      // Preserve time, only change date
      const newDate = new Date(createdAt);
      newDate.setFullYear(selectedDate.getFullYear());
      newDate.setMonth(selectedDate.getMonth());
      newDate.setDate(selectedDate.getDate());
      setCreatedAt(newDate);
    }
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      // Preserve date, only change time
      const newDate = new Date(createdAt);
      newDate.setHours(selectedTime.getHours());
      newDate.setMinutes(selectedTime.getMinutes());
      setCreatedAt(newDate);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const hasChanges =
    filename.trim() !== media.filename ||
    createdAt.getTime() !== media.createdAt;

  return (
    <View style={styles.container}>
      <Header title="Edit Metadata" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="information-circle" size={48} color={colors.primary} />
          <Text style={styles.title}>Photo Metadata</Text>
          <Text style={styles.subtitle}>
            Edit filename and date information for this {media.type}
          </Text>
        </View>

        {/* Filename */}
        <Card>
          <Text style={styles.fieldLabel}>Filename</Text>
          <Text style={styles.fieldHint}>
            The name of the file without extension
          </Text>
          <TextInput
            style={styles.input}
            value={filename}
            onChangeText={setFilename}
            placeholder="Enter filename"
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
          />
        </Card>

        {/* Date & Time */}
        <Card>
          <Text style={styles.fieldLabel}>Date Taken</Text>
          <Text style={styles.fieldHint}>
            When this {media.type} was created or added
          </Text>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <View style={styles.dateButtonContent}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text style={styles.dateButtonText}>{formatDate(createdAt)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowTimePicker(true)}
          >
            <View style={styles.dateButtonContent}>
              <Ionicons name="time-outline" size={20} color={colors.primary} />
              <Text style={styles.dateButtonText}>{formatTime(createdAt)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={createdAt}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onDateChange}
              maximumDate={new Date()}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={createdAt}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onTimeChange}
            />
          )}
        </Card>

        {/* Read-only Info */}
        <Card>
          <Text style={styles.fieldLabel}>File Information (Read-only)</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Type</Text>
            <Text style={styles.infoValue}>
              {media.type === 'video' ? 'Video' : 'Photo'}
            </Text>
          </View>

          {media.width && media.height && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Dimensions</Text>
              <Text style={styles.infoValue}>
                {media.width} × {media.height}
              </Text>
            </View>
          )}

          {media.type === 'video' && media.duration && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Duration</Text>
              <Text style={styles.infoValue}>
                {Math.floor(media.duration / 60000)}:
                {Math.floor((media.duration % 60000) / 1000)
                  .toString()
                  .padStart(2, '0')}
              </Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Source</Text>
            <Text style={styles.infoValue}>
              {media.importSource === 'received'
                ? 'Received'
                : media.importSource === 'google_photos'
                ? 'Google Photos'
                : 'Local'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Original Date</Text>
            <Text style={styles.infoValue}>
              {new Date(media.createdAt).toLocaleString()}
            </Text>
          </View>
        </Card>

        {/* Warning */}
        <Card style={styles.warningCard}>
          <View style={styles.warningHeader}>
            <Ionicons name="warning-outline" size={24} color={colors.warning} />
            <Text style={styles.warningTitle}>Important</Text>
          </View>
          <Text style={styles.warningText}>
            Changing metadata does not modify the actual file. These changes are
            stored in the app's database only. The original file remains unchanged.
          </Text>
        </Card>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            title="Reset"
            onPress={handleReset}
            variant="outline"
            style={styles.actionButton}
            disabled={!hasChanges}
          />
          <Button
            title="Save Changes"
            onPress={handleSave}
            variant="primary"
            style={styles.actionButton}
            disabled={!hasChanges}
          />
        </View>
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
    header: {
      alignItems: 'center',
      marginBottom: SPACING.xl,
    },
    title: {
      fontSize: FONT_SIZES.xxl,
      fontWeight: '700',
      color: colors.text,
      marginTop: SPACING.md,
      marginBottom: SPACING.xs,
    },
    subtitle: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    fieldLabel: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.xs,
    },
    fieldHint: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      marginBottom: SPACING.md,
    },
    input: {
      backgroundColor: colors.backgroundSecondary,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      fontSize: FONT_SIZES.md,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dateButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.backgroundSecondary,
      borderRadius: BORDER_RADIUS.md,
      padding: SPACING.md,
      marginBottom: SPACING.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dateButtonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
    },
    dateButtonText: {
      fontSize: FONT_SIZES.md,
      color: colors.text,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: SPACING.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    infoLabel: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
    },
    infoValue: {
      fontSize: FONT_SIZES.md,
      color: colors.text,
      fontWeight: '500',
    },
    warningCard: {
      backgroundColor: `${colors.warning}15`,
      borderColor: colors.warning,
      borderWidth: 1,
    },
    warningHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.sm,
    },
    warningTitle: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.warning,
    },
    warningText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    actions: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginTop: SPACING.md,
    },
    actionButton: {
      flex: 1,
    },
    errorContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.xl,
    },
    errorText: {
      fontSize: FONT_SIZES.lg,
      color: colors.error,
      marginTop: SPACING.md,
    },
  });
