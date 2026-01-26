import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  PanResponder,
  TouchableOpacity,
  Text,
  GestureResponderEvent,
  PanResponderGestureState,
} from 'react-native';
import { SlideshowWidget } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { ClockOverlay } from './ClockOverlay';
import { WeatherOverlay } from './WeatherOverlay';
import { CaptionOverlay } from './CaptionOverlay';
import { Ionicons } from '@expo/vector-icons';

interface WidgetContainerProps {
  widget: SlideshowWidget;
  editMode: boolean;
  onUpdate: (widget: SlideshowWidget) => void;
  onDelete: (widgetId: string) => void;
  onSelect?: (widgetId: string) => void;
  selected?: boolean;
  // Caption-specific props
  caption?: string;
  senderName?: string;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Snap to grid (5% increments)
const snapToGrid = (value: number): number => {
  return Math.round(value / 5) * 5;
};

// Clamp value between min and max
const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

export const WidgetContainer: React.FC<WidgetContainerProps> = ({
  widget,
  editMode,
  onUpdate,
  onDelete,
  onSelect,
  selected = false,
  caption,
  senderName,
}) => {
  const theme = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  // Refs to track gesture state
  const startPosRef = useRef({ x: widget.x, y: widget.y });
  const startSizeRef = useRef({ width: widget.width, height: widget.height });

  // Convert percentage to pixels
  const toPixels = (percent: number, dimension: 'x' | 'y') => {
    return dimension === 'x'
      ? (percent / 100) * SCREEN_WIDTH
      : (percent / 100) * SCREEN_HEIGHT;
  };

  // Convert pixels to percentage
  const toPercent = (pixels: number, dimension: 'x' | 'y') => {
    return dimension === 'x'
      ? (pixels / SCREEN_WIDTH) * 100
      : (pixels / SCREEN_HEIGHT) * 100;
  };

  // Drag pan responder
  const dragPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => editMode,
      onMoveShouldSetPanResponder: () => editMode,
      onPanResponderGrant: () => {
        setIsDragging(true);
        startPosRef.current = { x: widget.x, y: widget.y };
        onSelect?.(widget.id);
      },
      onPanResponderMove: (_, gestureState) => {
        const dx = toPercent(gestureState.dx, 'x');
        const dy = toPercent(gestureState.dy, 'y');

        const newX = clamp(startPosRef.current.x + dx, 0, 100 - widget.width);
        const newY = clamp(startPosRef.current.y + dy, 0, 100 - widget.height);

        onUpdate({
          ...widget,
          x: snapToGrid(newX),
          y: snapToGrid(newY),
        });
      },
      onPanResponderRelease: () => {
        setIsDragging(false);
      },
    })
  ).current;

  // Resize pan responder
  const resizePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => editMode,
      onMoveShouldSetPanResponder: () => editMode,
      onPanResponderGrant: () => {
        setIsResizing(true);
        startSizeRef.current = { width: widget.width, height: widget.height };
      },
      onPanResponderMove: (_, gestureState) => {
        const dw = toPercent(gestureState.dx, 'x');
        const dh = toPercent(gestureState.dy, 'y');

        const newWidth = clamp(startSizeRef.current.width + dw, 10, 100 - widget.x);
        const newHeight = clamp(startSizeRef.current.height + dh, 5, 100 - widget.y);

        onUpdate({
          ...widget,
          width: snapToGrid(newWidth),
          height: snapToGrid(newHeight),
        });
      },
      onPanResponderRelease: () => {
        setIsResizing(false);
      },
    })
  ).current;

  // Render the widget content based on type
  const renderWidgetContent = () => {
    const textColor = widget.textColor || '#FFFFFF';
    const fontSize =
      widget.fontSize === 'small' ? 14 : widget.fontSize === 'large' ? 24 : 18;

    switch (widget.type) {
      case 'clock':
        return (
          <ClockOverlay
            format={widget.settings?.clockFormat || '12h'}
            showDate={widget.settings?.showDate}
            textColor={textColor}
            fontSize={fontSize}
          />
        );

      case 'weather':
        return (
          <WeatherOverlay
            unit={widget.settings?.weatherUnit || 'fahrenheit'}
            showForecast={widget.settings?.showForecast}
            textColor={textColor}
            fontSize={fontSize}
          />
        );

      case 'caption':
        return (
          <CaptionOverlay
            caption={caption || ''}
            senderName={widget.settings?.showSender ? senderName : undefined}
            textColor={textColor}
            fontSize={fontSize}
          />
        );

      case 'date':
        return (
          <View style={styles.widgetContent}>
            <Text
              style={[styles.dateText, { color: textColor, fontSize }]}
              numberOfLines={1}
            >
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </Text>
          </View>
        );

      case 'battery':
        // Placeholder - would need expo-battery
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="battery-half" size={fontSize + 4} color={textColor} />
            <Text style={[styles.batteryText, { color: textColor, fontSize }]}>
              75%
            </Text>
          </View>
        );

      case 'custom-text':
        return (
          <View style={styles.widgetContent}>
            <Text
              style={[styles.customText, { color: textColor, fontSize }]}
              numberOfLines={3}
            >
              {widget.settings?.customText || 'Custom Text'}
            </Text>
          </View>
        );

      case 'message':
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="chatbubble" size={fontSize + 4} color={textColor} />
            <Text style={[styles.messageText, { color: textColor, fontSize }]}>
              {widget.settings?.messageText || 'No messages'}
            </Text>
          </View>
        );

      default:
        return (
          <View style={styles.widgetContent}>
            <Text style={{ color: textColor }}>Unknown Widget</Text>
          </View>
        );
    }
  };

  // Don't render if widget is disabled and not in edit mode
  if (!widget.enabled && !editMode) {
    return null;
  }

  // Convert percentages to pixel values for React Native
  const containerStyle = {
    position: 'absolute' as const,
    left: toPixels(widget.x, 'x'),
    top: toPixels(widget.y, 'y'),
    width: toPixels(widget.width, 'x'),
    height: toPixels(widget.height, 'y'),
    opacity: widget.enabled ? widget.opacity : 0.4,
  };

  const backgroundStyle = widget.backgroundColor
    ? { backgroundColor: widget.backgroundColor }
    : {};

  return (
    <View
      style={[containerStyle, styles.container, backgroundStyle]}
      {...(editMode ? dragPanResponder.panHandlers : {})}
    >
      {/* Widget content */}
      <View style={styles.contentWrapper}>{renderWidgetContent()}</View>

      {/* Edit mode overlay */}
      {editMode && (
        <View
          style={[
            styles.editOverlay,
            selected && styles.selectedOverlay,
            (isDragging || isResizing) && styles.activeOverlay,
          ]}
        >
          {/* Widget type label */}
          <View style={styles.labelContainer}>
            <Text style={styles.labelText}>{widget.type}</Text>
          </View>

          {/* Toggle visibility button */}
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => onUpdate({ ...widget, enabled: !widget.enabled })}
          >
            <Ionicons
              name={widget.enabled ? 'eye' : 'eye-off'}
              size={16}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* Delete button */}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(widget.id)}
          >
            <Ionicons name="trash" size={16} color="#FF4444" />
          </TouchableOpacity>

          {/* Resize handle */}
          <View
            style={styles.resizeHandle}
            {...resizePanResponder.panHandlers}
          >
            <Ionicons name="resize" size={16} color="#FFFFFF" />
          </View>

          {/* Border indicators */}
          <View style={styles.borderTop} />
          <View style={styles.borderRight} />
          <View style={styles.borderBottom} />
          <View style={styles.borderLeft} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minWidth: 50,
    minHeight: 30,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
    padding: 4,
  },
  widgetContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dateText: {
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  batteryText: {
    fontWeight: '500',
    marginLeft: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  customText: {
    fontWeight: '400',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  messageText: {
    fontWeight: '500',
    marginLeft: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  editOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: 'rgba(100, 149, 237, 0.5)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  selectedOverlay: {
    borderColor: '#6495ED',
    borderStyle: 'solid',
    backgroundColor: 'rgba(100, 149, 237, 0.2)',
  },
  activeOverlay: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
  },
  labelContainer: {
    position: 'absolute',
    top: 2,
    left: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  toggleButton: {
    position: 'absolute',
    top: 2,
    right: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 4,
    borderRadius: 4,
  },
  deleteButton: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 4,
    borderRadius: 4,
  },
  resizeHandle: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(100, 149, 237, 0.8)',
    padding: 4,
    borderTopLeftRadius: 8,
  },
  borderTop: {
    position: 'absolute',
    top: 0,
    left: '50%',
    width: 20,
    height: 4,
    marginLeft: -10,
    backgroundColor: 'rgba(100, 149, 237, 0.8)',
    borderRadius: 2,
  },
  borderRight: {
    position: 'absolute',
    right: 0,
    top: '50%',
    width: 4,
    height: 20,
    marginTop: -10,
    backgroundColor: 'rgba(100, 149, 237, 0.8)',
    borderRadius: 2,
  },
  borderBottom: {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    width: 20,
    height: 4,
    marginLeft: -10,
    backgroundColor: 'rgba(100, 149, 237, 0.8)',
    borderRadius: 2,
  },
  borderLeft: {
    position: 'absolute',
    left: 0,
    top: '50%',
    width: 4,
    height: 20,
    marginTop: -10,
    backgroundColor: 'rgba(100, 149, 237, 0.8)',
    borderRadius: 2,
  },
});

export default WidgetContainer;
