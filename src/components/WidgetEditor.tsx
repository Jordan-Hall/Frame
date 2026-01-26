import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { SlideshowWidget, WidgetType, WidgetSettings } from '../types';
import { useTheme } from '../contexts/ThemeContext';

interface WidgetEditorProps {
  visible: boolean;
  widgets: SlideshowWidget[];
  selectedWidgetId?: string;
  onClose: () => void;
  onUpdateWidget: (widget: SlideshowWidget) => void;
  onAddWidget: (type: WidgetType) => void;
  onDeleteWidget: (widgetId: string) => void;
  onSave: () => void;
}

const WIDGET_TYPES: { type: WidgetType; label: string; icon: string }[] = [
  { type: 'clock', label: 'Clock', icon: 'time' },
  { type: 'weather', label: 'Weather', icon: 'cloudy' },
  { type: 'caption', label: 'Caption', icon: 'text' },
  { type: 'date', label: 'Date', icon: 'calendar' },
  { type: 'battery', label: 'Battery', icon: 'battery-half' },
  { type: 'custom-text', label: 'Custom Text', icon: 'create' },
  { type: 'message', label: 'Message', icon: 'chatbubble' },
];

const FONT_SIZES: { value: 'small' | 'medium' | 'large'; label: string }[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

const PRESET_COLORS = [
  '#FFFFFF',
  '#000000',
  '#FF4444',
  '#44FF44',
  '#4444FF',
  '#FFD700',
  '#FF69B4',
  '#00CED1',
];

export const WidgetEditor: React.FC<WidgetEditorProps> = ({
  visible,
  widgets,
  selectedWidgetId,
  onClose,
  onUpdateWidget,
  onAddWidget,
  onDeleteWidget,
  onSave,
}) => {
  const theme = useTheme();
  const [showAddWidget, setShowAddWidget] = useState(false);
  
  const selectedWidget = widgets.find((w) => w.id === selectedWidgetId);

  const renderWidgetSettings = (widget: SlideshowWidget) => {
    return (
      <View style={styles.settingsContainer}>
        {/* Widget header */}
        <View style={styles.settingsHeader}>
          <Text style={[styles.settingsTitle, { color: theme.colors.text }]}>
            {widget.type.charAt(0).toUpperCase() + widget.type.slice(1)} Settings
          </Text>
          <TouchableOpacity
            style={styles.deleteWidgetButton}
            onPress={() => onDeleteWidget(widget.id)}
          >
            <Ionicons name="trash" size={20} color="#FF4444" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.settingsScroll}>
          {/* Enabled toggle */}
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Visible
            </Text>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                widget.enabled && styles.toggleButtonActive,
              ]}
              onPress={() => onUpdateWidget({ ...widget, enabled: !widget.enabled })}
            >
              <Text style={styles.toggleText}>
                {widget.enabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Opacity slider */}
          <View style={styles.settingColumn}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Opacity: {Math.round(widget.opacity * 100)}%
            </Text>
            <Slider
              style={styles.slider}
              value={widget.opacity}
              minimumValue={0.1}
              maximumValue={1}
              minimumTrackTintColor={theme.colors.primary}
              maximumTrackTintColor={theme.colors.border}
              thumbTintColor={theme.colors.primary}
              onValueChange={(value) =>
                onUpdateWidget({ ...widget, opacity: value })
              }
            />
          </View>

          {/* Font size picker */}
          <View style={styles.settingColumn}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Font Size
            </Text>
            <View style={styles.buttonGroup}>
              {FONT_SIZES.map((size) => (
                <TouchableOpacity
                  key={size.value}
                  style={[
                    styles.sizeButton,
                    widget.fontSize === size.value && {
                      backgroundColor: theme.colors.primary,
                    },
                  ]}
                  onPress={() =>
                    onUpdateWidget({ ...widget, fontSize: size.value })
                  }
                >
                  <Text
                    style={[
                      styles.sizeButtonText,
                      widget.fontSize === size.value && { color: '#FFFFFF' },
                    ]}
                  >
                    {size.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Text color picker */}
          <View style={styles.settingColumn}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Text Color
            </Text>
            <View style={styles.colorGrid}>
              {PRESET_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: color },
                    widget.textColor === color && styles.selectedColor,
                  ]}
                  onPress={() => onUpdateWidget({ ...widget, textColor: color })}
                />
              ))}
            </View>
          </View>

          {/* Background color picker */}
          <View style={styles.settingColumn}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Background Color
            </Text>
            <View style={styles.colorGrid}>
              <TouchableOpacity
                style={[
                  styles.colorSwatch,
                  styles.transparentSwatch,
                  !widget.backgroundColor && styles.selectedColor,
                ]}
                onPress={() =>
                  onUpdateWidget({ ...widget, backgroundColor: undefined })
                }
              >
                <Ionicons name="close" size={16} color="#888" />
              </TouchableOpacity>
              {PRESET_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: color + '80' }, // 50% opacity
                    widget.backgroundColor === color + '80' && styles.selectedColor,
                  ]}
                  onPress={() =>
                    onUpdateWidget({ ...widget, backgroundColor: color + '80' })
                  }
                />
              ))}
            </View>
          </View>

          {/* Widget-specific settings */}
          {renderTypeSpecificSettings(widget)}

          {/* Position display */}
          <View style={styles.positionInfo}>
            <Text style={[styles.positionText, { color: theme.colors.textSecondary }]}>
              Position: {Math.round(widget.x)}%, {Math.round(widget.y)}%
            </Text>
            <Text style={[styles.positionText, { color: theme.colors.textSecondary }]}>
              Size: {Math.round(widget.width)}% × {Math.round(widget.height)}%
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderTypeSpecificSettings = (widget: SlideshowWidget) => {
    switch (widget.type) {
      case 'clock':
        return (
          <>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                24-Hour Format
              </Text>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  widget.settings?.clockFormat === '24h' && styles.toggleButtonActive,
                ]}
                onPress={() =>
                  onUpdateWidget({
                    ...widget,
                    settings: {
                      ...widget.settings,
                      clockFormat:
                        widget.settings?.clockFormat === '24h' ? '12h' : '24h',
                    },
                  })
                }
              >
                <Text style={styles.toggleText}>
                  {widget.settings?.clockFormat === '24h' ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Show Date
              </Text>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  widget.settings?.showDate && styles.toggleButtonActive,
                ]}
                onPress={() =>
                  onUpdateWidget({
                    ...widget,
                    settings: {
                      ...widget.settings,
                      showDate: !widget.settings?.showDate,
                    },
                  })
                }
              >
                <Text style={styles.toggleText}>
                  {widget.settings?.showDate ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        );

      case 'weather':
        return (
          <>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Temperature Unit
              </Text>
              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  style={[
                    styles.unitButton,
                    widget.settings?.weatherUnit !== 'celsius' && {
                      backgroundColor: theme.colors.primary,
                    },
                  ]}
                  onPress={() =>
                    onUpdateWidget({
                      ...widget,
                      settings: { ...widget.settings, weatherUnit: 'fahrenheit' },
                    })
                  }
                >
                  <Text style={styles.unitText}>°F</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.unitButton,
                    widget.settings?.weatherUnit === 'celsius' && {
                      backgroundColor: theme.colors.primary,
                    },
                  ]}
                  onPress={() =>
                    onUpdateWidget({
                      ...widget,
                      settings: { ...widget.settings, weatherUnit: 'celsius' },
                    })
                  }
                >
                  <Text style={styles.unitText}>°C</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Show Forecast
              </Text>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  widget.settings?.showForecast && styles.toggleButtonActive,
                ]}
                onPress={() =>
                  onUpdateWidget({
                    ...widget,
                    settings: {
                      ...widget.settings,
                      showForecast: !widget.settings?.showForecast,
                    },
                  })
                }
              >
                <Text style={styles.toggleText}>
                  {widget.settings?.showForecast ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        );

      case 'caption':
        return (
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Show Sender Name
            </Text>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                widget.settings?.showSender && styles.toggleButtonActive,
              ]}
              onPress={() =>
                onUpdateWidget({
                  ...widget,
                  settings: {
                    ...widget.settings,
                    showSender: !widget.settings?.showSender,
                  },
                })
              }
            >
              <Text style={styles.toggleText}>
                {widget.settings?.showSender ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'custom-text':
        return (
          <View style={styles.settingColumn}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Custom Text
            </Text>
            <TextInput
              style={[styles.textInput, { color: theme.colors.text, borderColor: theme.colors.border }]}
              value={widget.settings?.customText || ''}
              onChangeText={(text) =>
                onUpdateWidget({
                  ...widget,
                  settings: { ...widget.settings, customText: text },
                })
              }
              placeholder="Enter text..."
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />
          </View>
        );

      default:
        return null;
    }
  };

  const renderAddWidgetPicker = () => (
    <Modal
      visible={showAddWidget}
      transparent
      animationType="fade"
      onRequestClose={() => setShowAddWidget(false)}
    >
      <TouchableOpacity
        style={styles.pickerOverlay}
        activeOpacity={1}
        onPress={() => setShowAddWidget(false)}
      >
        <View style={[styles.pickerContainer, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.pickerTitle, { color: theme.colors.text }]}>
            Add Widget
          </Text>
          <View style={styles.widgetGrid}>
            {WIDGET_TYPES.map(({ type, label, icon }) => (
              <TouchableOpacity
                key={type}
                style={[styles.widgetTypeButton, { backgroundColor: theme.colors.background }]}
                onPress={() => {
                  onAddWidget(type);
                  setShowAddWidget(false);
                }}
              >
                <Ionicons
                  name={icon as any}
                  size={28}
                  color={theme.colors.primary}
                />
                <Text style={[styles.widgetTypeLabel, { color: theme.colors.text }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
            <TouchableOpacity onPress={onClose} style={styles.headerButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Edit Widgets
            </Text>
            <TouchableOpacity onPress={onSave} style={styles.headerButton}>
              <Ionicons name="checkmark" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Widget list */}
          <ScrollView
            style={styles.widgetList}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {widgets.map((widget) => (
              <TouchableOpacity
                key={widget.id}
                style={[
                  styles.widgetTab,
                  { backgroundColor: theme.colors.background },
                  widget.id === selectedWidgetId && {
                    backgroundColor: theme.colors.primary,
                  },
                ]}
                onPress={() => {
                  // Trigger selection via parent
                }}
              >
                <Ionicons
                  name={
                    WIDGET_TYPES.find((w) => w.type === widget.type)?.icon as any ||
                    'help'
                  }
                  size={18}
                  color={
                    widget.id === selectedWidgetId
                      ? '#FFFFFF'
                      : widget.enabled
                      ? theme.colors.text
                      : theme.colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.widgetTabText,
                    {
                      color:
                        widget.id === selectedWidgetId
                          ? '#FFFFFF'
                          : theme.colors.text,
                    },
                  ]}
                >
                  {widget.type}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Add widget button */}
            <TouchableOpacity
              style={[styles.addWidgetButton, { backgroundColor: theme.colors.background }]}
              onPress={() => setShowAddWidget(true)}
            >
              <Ionicons name="add" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </ScrollView>

          {/* Selected widget settings */}
          {selectedWidget ? (
            renderWidgetSettings(selectedWidget)
          ) : (
            <View style={styles.noSelection}>
              <Ionicons
                name="hand-left"
                size={48}
                color={theme.colors.textSecondary}
              />
              <Text style={[styles.noSelectionText, { color: theme.colors.textSecondary }]}>
                Select a widget to edit, or tap + to add a new one
              </Text>
            </View>
          )}
        </View>

        {renderAddWidgetPicker()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    maxHeight: '70%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  widgetList: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  widgetTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  widgetTabText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  addWidgetButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#666',
  },
  settingsContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  settingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  deleteWidgetButton: {
    padding: 8,
  },
  settingsScroll: {
    flex: 1,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingColumn: {
    paddingVertical: 12,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  toggleButton: {
    backgroundColor: '#444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  toggleButtonActive: {
    backgroundColor: '#4CAF50',
  },
  toggleText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  sizeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#333',
  },
  sizeButtonText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
  },
  unitButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#333',
  },
  unitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  transparentSwatch: {
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedColor: {
    borderColor: '#6495ED',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 60,
  },
  positionInfo: {
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 8,
  },
  positionText: {
    fontSize: 12,
  },
  noSelection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  noSelectionText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerContainer: {
    width: '80%',
    padding: 20,
    borderRadius: 16,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
  },
  widgetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  widgetTypeButton: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    gap: 4,
  },
  widgetTypeLabel: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
});

export default WidgetEditor;
