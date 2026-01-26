import React, { useRef, useEffect, forwardRef, useImperativeHandle, useState } from 'react';
import { Platform, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';

export const ResizeMode = {
  CONTAIN: 'contain' as const,
  COVER: 'cover' as const,
  STRETCH: 'stretch' as const,
};

interface VideoProps {
  source: { uri: string };
  style?: any;
  resizeMode?: 'contain' | 'cover' | 'stretch';
  shouldPlay?: boolean;
  isLooping?: boolean;
  isMuted?: boolean;
  onPlaybackStatusUpdate?: (status: any) => void;
}

export interface VideoRef {
  playAsync: () => Promise<void>;
  pauseAsync: () => Promise<void>;
  setPositionAsync: (millis: number) => Promise<void>;
  getStatusAsync: () => Promise<{
    isLoaded: boolean;
    isPlaying: boolean;
    positionMillis: number;
    durationMillis: number;
    didJustFinish: boolean;
  }>;
}

export const Video = forwardRef<VideoRef, VideoProps>(
  (
    {
      source,
      style,
      resizeMode = 'contain',
      shouldPlay = false,
      isLooping = false,
      isMuted = false,
      onPlaybackStatusUpdate,
    },
    ref
  ) => {
    const player = useVideoPlayer(source.uri, (player) => {
      player.loop = isLooping;
      player.muted = isMuted;
      if (shouldPlay) {
        player.play();
      }
    });

    const [isPlaying, setIsPlaying] = useState(false);

    useImperativeHandle(ref, () => ({
      playAsync: async () => {
        player.play();
      },
      pauseAsync: async () => {
        player.pause();
      },
      setPositionAsync: async (millis: number) => {
        player.currentTime = millis / 1000;
      },
      getStatusAsync: async () => {
        return {
          isLoaded: true,
          isPlaying: player.playing,
          positionMillis: player.currentTime * 1000,
          durationMillis: player.duration * 1000,
          didJustFinish: player.status === 'idle' && player.currentTime >= player.duration - 0.1,
        };
      },
    }));

    useEffect(() => {
      if (shouldPlay) {
        player.play();
      } else {
        player.pause();
      }
    }, [shouldPlay, player]);

    useEffect(() => {
      player.loop = isLooping;
    }, [isLooping, player]);

    useEffect(() => {
      player.muted = isMuted;
    }, [isMuted, player]);

    useEffect(() => {
      if (!onPlaybackStatusUpdate) return;

      const interval = setInterval(() => {
        const status = {
          isLoaded: true,
          isPlaying: player.playing,
          positionMillis: player.currentTime * 1000,
          durationMillis: player.duration * 1000,
          didJustFinish: player.status === 'idle' && player.currentTime >= player.duration - 0.1,
        };
        onPlaybackStatusUpdate(status);
        setIsPlaying(player.playing);
      }, 100);

      return () => clearInterval(interval);
    }, [player, onPlaybackStatusUpdate]);

    // Map resizeMode to valid contentFit values (expo-video doesn't support "stretch")
    const contentFit = resizeMode === 'stretch' ? 'cover' : resizeMode;

    return (
      <VideoView
        player={player}
        style={style}
        contentFit={contentFit}
      />
    );
  }
);

Video.displayName = 'PlatformVideo';
