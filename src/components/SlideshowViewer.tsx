import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { Photo, TransitionType, SlideshowSettings } from '../types';
import { COLORS } from '../constants';

interface SlideshowViewerProps {
  currentPhoto: Photo | null;
  previousPhoto: Photo | null;
  settings: SlideshowSettings;
  onTap?: () => void;
}

const { width, height } = Dimensions.get('window');

export function SlideshowViewer({
  currentPhoto,
  previousPhoto,
  settings,
  onTap,
}: SlideshowViewerProps) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [displayedPhoto, setDisplayedPhoto] = useState<Photo | null>(currentPhoto);

  useEffect(() => {
    if (currentPhoto?.id !== displayedPhoto?.id) {
      runTransition();
    }
  }, [currentPhoto?.id]);

  const runTransition = () => {
    const { transitionType, transitionDuration } = settings;

    switch (transitionType) {
      case 'fade':
        Animated.sequence([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: transitionDuration / 2,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: transitionDuration / 2,
            useNativeDriver: true,
          }),
        ]).start();
        setTimeout(() => setDisplayedPhoto(currentPhoto), transitionDuration / 2);
        break;

      case 'slide':
        slideAnim.setValue(width);
        setDisplayedPhoto(currentPhoto);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: transitionDuration,
          useNativeDriver: true,
        }).start();
        break;

      case 'zoom':
        scaleAnim.setValue(0.8);
        fadeAnim.setValue(0);
        setDisplayedPhoto(currentPhoto);
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: transitionDuration,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: transitionDuration,
            useNativeDriver: true,
          }),
        ]).start();
        break;

      case 'none':
      default:
        setDisplayedPhoto(currentPhoto);
        break;
    }
  };

  const getAnimatedStyle = () => {
    switch (settings.transitionType) {
      case 'fade':
        return { opacity: fadeAnim };
      case 'slide':
        return { transform: [{ translateX: slideAnim }] };
      case 'zoom':
        return {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        };
      default:
        return {};
    }
  };

  if (!displayedPhoto) {
    return (
      <View style={styles.container}>
        <View style={styles.placeholder} />
      </View>
    );
  }

  return (
    <TouchableWithoutFeedback onPress={onTap}>
      <View style={styles.container}>
        <Animated.View style={[styles.imageContainer, getAnimatedStyle()]}>
          <Image
            source={{ uri: displayedPhoto.uri }}
            style={styles.image}
            resizeMode="contain"
          />
        </Animated.View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
});
