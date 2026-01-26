import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { Video, VideoRef } from './PlatformVideo';
import { COLORS, SPACING, FONT_SIZES } from '../constants';

interface VideoPlayerProps {
  uri: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  onPlaybackStatusUpdate?: (status: any) => void;
  style?: any;
  resizeMode?: 'contain' | 'cover' | 'stretch';
}

export function VideoPlayer({
  uri,
  autoPlay = false,
  muted = false,
  loop = false,
  onPlaybackStatusUpdate,
  style,
  resizeMode = 'contain',
}: VideoPlayerProps) {
  const videoRef = useRef<VideoRef>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isLoading, setIsLoading] = useState(true);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideControlsTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, []);

  const resetHideTimer = () => {
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    setShowControls(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    hideControlsTimer.current = setTimeout(() => {
      if (isPlaying) {
        Animated.timing(controlsOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => setShowControls(false));
      }
    }, 3000);
  };

  const handlePlayPause = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        await videoRef.current.playAsync();
        setIsPlaying(true);
        resetHideTimer();
      }
    }
  };

  const handleSeek = async (value: number) => {
    if (videoRef.current) {
      await videoRef.current.setPositionAsync(value * 1000);
      setPosition(value);
    }
  };

  const handleRewind = async () => {
    if (videoRef.current && position >= 10) {
      await videoRef.current.setPositionAsync((position - 10) * 1000);
      setPosition(position - 10);
    } else if (videoRef.current) {
      await videoRef.current.setPositionAsync(0);
      setPosition(0);
    }
    resetHideTimer();
  };

  const handleFastForward = async () => {
    if (videoRef.current && position + 10 <= duration) {
      await videoRef.current.setPositionAsync((position + 10) * 1000);
      setPosition(position + 10);
    }
    resetHideTimer();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlaybackStatusUpdate = (status: any) => {
    if (status.isLoaded) {
      setIsLoading(false);
      setDuration(status.durationMillis / 1000);
      setPosition(status.positionMillis / 1000);
      setIsPlaying(status.isPlaying);

      if (status.didJustFinish && !loop) {
        setIsPlaying(false);
        setPosition(0);
      }
    }

    if (onPlaybackStatusUpdate) {
      onPlaybackStatusUpdate(status);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <Video
        ref={videoRef}
        source={{ uri }}
        style={styles.video}
        resizeMode={resizeMode}
        shouldPlay={autoPlay}
        isLooping={loop}
        isMuted={muted}
        onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
      />

      <TouchableOpacity
        style={styles.touchOverlay}
        onPress={() => {
          if (showControls) {
            handlePlayPause();
          } else {
            resetHideTimer();
          }
        }}
        activeOpacity={1}
      />

      {showControls && (
        <Animated.View style={[styles.controls, { opacity: controlsOpacity }]}>
          {/* Progress bar */}
          <View style={styles.progressContainer}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <Slider
              style={styles.slider}
              value={position}
              minimumValue={0}
              maximumValue={duration}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor="rgba(255,255,255,0.3)"
              thumbTintColor={COLORS.primary}
              onValueChange={handleSeek}
              onSlidingStart={() => {
                if (hideControlsTimer.current) {
                  clearTimeout(hideControlsTimer.current);
                }
              }}
              onSlidingComplete={() => resetHideTimer()}
            />
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>

          {/* Control buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity onPress={handleRewind} style={styles.button}>
              <Ionicons name="play-back" size={32} color={COLORS.text} />
              <Text style={styles.buttonLabel}>10s</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handlePlayPause} style={styles.playButton}>
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={48}
                color={COLORS.text}
              />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleFastForward} style={styles.button}>
              <Ionicons name="play-forward" size={32} color={COLORS.text} />
              <Text style={styles.buttonLabel}>10s</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {isLoading && (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  video: {
    flex: 1,
  },
  touchOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  slider: {
    flex: 1,
    marginHorizontal: SPACING.sm,
  },
  timeText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    minWidth: 45,
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.xl,
  },
  button: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  playButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 40,
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.xs,
    marginTop: 2,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  loadingText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
  },
});
