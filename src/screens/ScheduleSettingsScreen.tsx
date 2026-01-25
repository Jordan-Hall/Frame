import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header } from '../components';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sun', full: 'Sunday' },
  { value: 1, label: 'Mon', full: 'Monday' },
  { value: 2, label: 'Tue', full: 'Tuesday' },
  { value: 3, label: 'Wed', full: 'Wednesday' },
  { value: 4, label: 'Thu', full: 'Thursday' },
  { value: 5, label: 'Fri', full: 'Friday' },
  { value: 6, label: 'Sat', full: 'Saturday' },
];

const TIME_OPTIONS = [
  '00:00', '01:00', '02:00', '03:00', '04:00', '05:00',
  '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
  '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
  '18:00', '19:00', '20:00', '21:00', '22:00', '23:00',
];

interface TimePickerModalProps {
  visible: boolean;
  currentTime: string;
  title: string;
  onSelect: (time: string) => void;
  onClose: () => void;
}

function TimePickerModal({ visible, currentTime, title, onSelect, onClose }: TimePickerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          <ScrollView style={styles.timeList} showsVerticalScrollIndicator={false}>
            {TIME_OPTIONS.map((time) => (
              <TouchableOpacity
                key={time}
                style={[
                  styles.timeOption,
                  currentTime === time && styles.timeOptionSelected,
                ]}
                onPress={() => {
                  onSelect(time);
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.timeOptionText,
                    currentTime === time && styles.timeOptionTextSelected,
                  ]}
                >
                  {formatTime(time)}
                </Text>
                {currentTime === time && (
                  <Ionicons name="checkmark" size={20} color={COLORS.text} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.modalClose} onPress={onClose}>
            <Text style={styles.modalCloseText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

export function ScheduleSettingsScreen() {
  const navigation = useNavigation();
  const { frameSettings, updateFrameSettings } = useAppStore();
  const [showWakeTimePicker, setShowWakeTimePicker] = useState(false);
  const [showSleepTimePicker, setShowSleepTimePicker] = useState(false);

  const toggleDay = (day: number) => {
    const currentDays = frameSettings.scheduleDays;
    if (currentDays.includes(day)) {
      updateFrameSettings({ scheduleDays: currentDays.filter((d) => d !== day) });
    } else {
      updateFrameSettings({ scheduleDays: [...currentDays, day].sort() });
    }
  };

  const allDaysSelected = frameSettings.scheduleDays.length === 7;
  const weekdaysSelected = [1, 2, 3, 4, 5].every((d) => frameSettings.scheduleDays.includes(d));
  const weekendsSelected = [0, 6].every((d) => frameSettings.scheduleDays.includes(d));

  return (
    <View style={styles.container}>
      <Header title="Schedule" onBackPress={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.description}>
          Set a schedule to automatically turn the display on and off at specific times.
        </Text>

        <View style={styles.section}>
          <View style={styles.toggleItem}>
            <View style={styles.toggleInfo}>
              <Ionicons name="time-outline" size={24} color={COLORS.primary} />
              <View style={styles.toggleText}>
                <Text style={styles.settingLabel}>Enable Schedule</Text>
                <Text style={styles.settingDescription}>
                  Automatically sleep and wake the frame
                </Text>
              </View>
            </View>
            <Switch
              value={frameSettings.scheduleEnabled}
              onValueChange={(value) => updateFrameSettings({ scheduleEnabled: value })}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.text}
            />
          </View>
        </View>

        {frameSettings.scheduleEnabled && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Active Hours</Text>

              <TouchableOpacity
                style={styles.timeSelector}
                onPress={() => setShowWakeTimePicker(true)}
              >
                <View style={styles.timeSelectorInfo}>
                  <Ionicons name="sunny-outline" size={20} color={COLORS.accentSecondary} />
                  <Text style={styles.timeSelectorLabel}>Wake Time</Text>
                </View>
                <View style={styles.timeSelectorValue}>
                  <Text style={styles.timeSelectorValueText}>
                    {formatTime(frameSettings.wakeTime)}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.timeSelector}
                onPress={() => setShowSleepTimePicker(true)}
              >
                <View style={styles.timeSelectorInfo}>
                  <Ionicons name="moon-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.timeSelectorLabel}>Sleep Time</Text>
                </View>
                <View style={styles.timeSelectorValue}>
                  <Text style={styles.timeSelectorValueText}>
                    {formatTime(frameSettings.sleepTime)}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Active Days</Text>

              <View style={styles.quickSelect}>
                <TouchableOpacity
                  style={[styles.quickSelectButton, allDaysSelected && styles.quickSelectButtonActive]}
                  onPress={() => updateFrameSettings({ scheduleDays: allDaysSelected ? [] : [0, 1, 2, 3, 4, 5, 6] })}
                >
                  <Text style={[styles.quickSelectText, allDaysSelected && styles.quickSelectTextActive]}>
                    Every Day
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickSelectButton, weekdaysSelected && !weekendsSelected && styles.quickSelectButtonActive]}
                  onPress={() => updateFrameSettings({ scheduleDays: [1, 2, 3, 4, 5] })}
                >
                  <Text style={[styles.quickSelectText, weekdaysSelected && !weekendsSelected && styles.quickSelectTextActive]}>
                    Weekdays
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickSelectButton, weekendsSelected && !weekdaysSelected && styles.quickSelectButtonActive]}
                  onPress={() => updateFrameSettings({ scheduleDays: [0, 6] })}
                >
                  <Text style={[styles.quickSelectText, weekendsSelected && !weekdaysSelected && styles.quickSelectTextActive]}>
                    Weekends
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.daysRow}>
                {DAYS_OF_WEEK.map((day) => (
                  <TouchableOpacity
                    key={day.value}
                    style={[
                      styles.dayButton,
                      frameSettings.scheduleDays.includes(day.value) && styles.dayButtonSelected,
                    ]}
                    onPress={() => toggleDay(day.value)}
                  >
                    <Text
                      style={[
                        styles.dayButtonText,
                        frameSettings.scheduleDays.includes(day.value) && styles.dayButtonTextSelected,
                      ]}
                    >
                      {day.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.summaryBox}>
              <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
              <Text style={styles.summaryText}>
                {frameSettings.scheduleDays.length === 0
                  ? 'No days selected - schedule is disabled'
                  : frameSettings.scheduleDays.length === 7
                  ? `Active every day from ${formatTime(frameSettings.wakeTime)} to ${formatTime(frameSettings.sleepTime)}`
                  : `Active on ${frameSettings.scheduleDays.map((d) => DAYS_OF_WEEK[d].full).join(', ')} from ${formatTime(frameSettings.wakeTime)} to ${formatTime(frameSettings.sleepTime)}`}
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      <TimePickerModal
        visible={showWakeTimePicker}
        currentTime={frameSettings.wakeTime}
        title="Wake Time"
        onSelect={(time) => updateFrameSettings({ wakeTime: time })}
        onClose={() => setShowWakeTimePicker(false)}
      />

      <TimePickerModal
        visible={showSleepTimePicker}
        currentTime={frameSettings.sleepTime}
        title="Sleep Time"
        onSelect={(time) => updateFrameSettings({ sleepTime: time })}
        onClose={() => setShowSleepTimePicker(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  description: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  toggleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  toggleText: {
    flex: 1,
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  settingDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  timeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  timeSelectorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  timeSelectorLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  timeSelectorValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  timeSelectorValueText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  quickSelect: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickSelectButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.round,
    backgroundColor: COLORS.backgroundSecondary,
  },
  quickSelectButtonActive: {
    backgroundColor: COLORS.primary,
  },
  quickSelectText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  quickSelectTextActive: {
    color: COLORS.text,
    fontWeight: '600',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  dayButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayButtonText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dayButtonTextSelected: {
    color: COLORS.text,
  },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  summaryText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  modalContent: {
    width: '100%',
    maxWidth: 320,
    maxHeight: '70%',
    backgroundColor: COLORS.cardBackground,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    textAlign: 'center',
  },
  timeList: {
    maxHeight: 300,
  },
  timeOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  timeOptionSelected: {
    backgroundColor: COLORS.primary,
  },
  timeOptionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  timeOptionTextSelected: {
    fontWeight: '600',
  },
  modalClose: {
    padding: SPACING.md,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalCloseText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
});
