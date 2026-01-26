import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  FlatList,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList, MediaItem, Album } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Button, EmptyState } from '../components';
import {
  authenticate,
  getAuthStatus,
  authenticateWithBiometrics,
  authenticateWithPin,
  getBiometricTypeName,
  checkAuthenticationCapabilities,
} from '../services';
import { pickMedia } from '../utils/photos';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const SCREEN_WIDTH = Dimensions.get('window').width;
const NUM_COLUMNS = 3;
const ITEM_SIZE = (SCREEN_WIDTH - SPACING.md * 2 - SPACING.xs * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

export function PrivateAlbumScreen() {
  const navigation = useNavigation<NavigationProp>();
  const {
    privateAlbumUnlocked,
    setPrivateAlbumUnlocked,
    getPrivatePhotos,
    getPrivateAlbum,
    moveFromPrivateAlbum,
    addToPrivateAlbum,
    albums,
  } = useAppStore();

  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAddingPhotos, setIsAddingPhotos] = useState(false);
  const [showPinInput, setShowPinInput] = useState(false);
  const [pin, setPin] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<string[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('Biometric');

  const privatePhotos = getPrivatePhotos();
  const privateAlbum = getPrivateAlbum();

  useEffect(() => {
    loadBiometricType();
    if (!privateAlbumUnlocked) {
      handleAuthenticate();
    }
  }, []);

  const loadBiometricType = async () => {
    const capabilities = await checkAuthenticationCapabilities();
    setBiometricType(getBiometricTypeName(capabilities.biometricTypes));
  };

  const handleAuthenticate = async () => {
    setIsAuthenticating(true);
    try {
      const result = await authenticate();

      if (result.success) {
        setPrivateAlbumUnlocked(true);
      } else if (result.needsPinFallback) {
        setShowPinInput(true);
      } else {
        // No lock enabled, just unlock
        setPrivateAlbumUnlocked(true);
      }
    } catch (error) {
      Alert.alert('Error', 'Authentication failed');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handlePinSubmit = async () => {
    if (pin.length < 4) {
      Alert.alert('Invalid PIN', 'PIN must be at least 4 digits');
      return;
    }

    const success = await authenticateWithPin(pin);
    if (success) {
      setPrivateAlbumUnlocked(true);
      setShowPinInput(false);
      setPin('');
    } else {
      Alert.alert('Incorrect PIN', 'Please try again');
      setPin('');
    }
  };

  const handleLock = () => {
    setPrivateAlbumUnlocked(false);
    navigation.goBack();
  };

  const handleAddPhotos = async () => {
    setIsAddingPhotos(true);
    try {
      const media = await pickMedia();
      if (media.length > 0) {
        addToPrivateAlbum(media);
        Alert.alert(
          'Added to Private',
          `${media.length} ${media.length === 1 ? 'item' : 'items'} added to your private album.`
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add photos. Please try again.');
    } finally {
      setIsAddingPhotos(false);
    }
  };

  const toggleSelection = (mediaId: string) => {
    if (selectedMedia.includes(mediaId)) {
      setSelectedMedia(selectedMedia.filter((id) => id !== mediaId));
    } else {
      setSelectedMedia([...selectedMedia, mediaId]);
    }
  };

  const handleMoveSelected = () => {
    const nonPrivateAlbums = albums.filter((a) => a.id !== 'private-album');

    if (nonPrivateAlbums.length === 0) {
      Alert.alert('No Albums', 'Please create an album first to move photos out of private.');
      return;
    }

    Alert.alert(
      'Move Photos',
      'Select an album to move the selected photos to:',
      [
        ...nonPrivateAlbums.slice(0, 5).map((album) => ({
          text: album.name,
          onPress: () => {
            selectedMedia.forEach((mediaId) => {
              moveFromPrivateAlbum(mediaId, album.id);
            });
            setSelectedMedia([]);
            setIsSelectionMode(false);
            Alert.alert('Success', `Moved ${selectedMedia.length} photo(s) to ${album.name}`);
          },
        })),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const renderMediaItem = ({ item }: { item: MediaItem }) => {
    const isSelected = selectedMedia.includes(item.id);

    return (
      <TouchableOpacity
        style={[styles.mediaItem, isSelected && styles.mediaItemSelected]}
        onPress={() => {
          if (isSelectionMode) {
            toggleSelection(item.id);
          }
        }}
        onLongPress={() => {
          if (!isSelectionMode) {
            setIsSelectionMode(true);
            toggleSelection(item.id);
          }
        }}
      >
        <Image
          source={{ uri: item.thumbnailUri || item.uri }}
          style={styles.mediaImage}
          resizeMode="cover"
        />
        {item.type === 'video' && (
          <View style={styles.videoIndicator}>
            <Ionicons name="play-circle" size={24} color={COLORS.text} />
          </View>
        )}
        {isSelectionMode && (
          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
            {isSelected && <Ionicons name="checkmark" size={16} color={COLORS.text} />}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Show PIN input screen
  if (showPinInput && !privateAlbumUnlocked) {
    return (
      <View style={styles.container}>
        <Header title="Private Album" onBackPress={() => navigation.goBack()} />
        <View style={styles.authContainer}>
          <Ionicons name="lock-closed" size={64} color={COLORS.primary} />
          <Text style={styles.authTitle}>Enter PIN</Text>
          <Text style={styles.authDescription}>
            Enter your PIN to access private photos
          </Text>

          <View style={styles.pinDots}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <View
                key={i}
                style={[styles.pinDot, i < pin.length && styles.pinDotFilled]}
              />
            ))}
          </View>

          <View style={styles.pinPad}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'del'].map((key, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.pinKey, key === '' && styles.pinKeyEmpty]}
                onPress={() => {
                  if (key === 'del') {
                    setPin(pin.slice(0, -1));
                  } else if (key !== '' && pin.length < 6) {
                    const newPin = pin + key;
                    setPin(newPin);
                    if (newPin.length >= 4) {
                      // Auto-submit when 4+ digits entered
                      setTimeout(() => handlePinSubmit(), 100);
                    }
                  }
                }}
                disabled={key === ''}
              >
                {key === 'del' ? (
                  <Ionicons name="backspace-outline" size={24} color={COLORS.text} />
                ) : (
                  <Text style={styles.pinKeyText}>{key}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.biometricButton}
            onPress={handleAuthenticate}
          >
            <Ionicons name="finger-print" size={24} color={COLORS.primary} />
            <Text style={styles.biometricButtonText}>Use {biometricType}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show authentication screen
  if (!privateAlbumUnlocked) {
    return (
      <View style={styles.container}>
        <Header title="Private Album" onBackPress={() => navigation.goBack()} />
        <View style={styles.authContainer}>
          <Ionicons name="lock-closed" size={64} color={COLORS.primary} />
          <Text style={styles.authTitle}>Private Album</Text>
          <Text style={styles.authDescription}>
            Authenticate to view your private photos
          </Text>
          <Button
            title={isAuthenticating ? 'Authenticating...' : 'Unlock'}
            onPress={handleAuthenticate}
            variant="primary"
            disabled={isAuthenticating}
            icon={<Ionicons name="lock-open" size={18} color={COLORS.text} />}
          />
        </View>
      </View>
    );
  }

  // Show private album content
  return (
    <View style={styles.container}>
      <Header
        title={isSelectionMode ? `${selectedMedia.length} selected` : 'Private Album'}
        onBackPress={() => {
          if (isSelectionMode) {
            setIsSelectionMode(false);
            setSelectedMedia([]);
          } else {
            navigation.goBack();
          }
        }}
        rightAction={
          isSelectionMode
            ? undefined
            : { icon: 'lock-closed', onPress: handleLock }
        }
      />

      {/* Quick Actions */}
      {!isSelectionMode && (
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.addPhotosButton}
            onPress={handleAddPhotos}
            disabled={isAddingPhotos}
          >
            {isAddingPhotos ? (
              <ActivityIndicator size="small" color={COLORS.text} />
            ) : (
              <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            )}
            <Text style={styles.addPhotosText}>
              {isAddingPhotos ? 'Adding...' : 'Add Photos & Videos'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {privatePhotos.length === 0 ? (
        <EmptyState
          icon="eye-off-outline"
          title="No Private Photos"
          message="Tap 'Add Photos & Videos' above to add media directly, or long press on any photo in an album and select 'Move to Private'."
          actionLabel="Add Photos"
          onAction={handleAddPhotos}
        />
      ) : (
        <>
          <FlatList
            data={privatePhotos}
            renderItem={renderMediaItem}
            keyExtractor={(item) => item.id}
            numColumns={NUM_COLUMNS}
            contentContainerStyle={styles.gridContent}
            columnWrapperStyle={styles.gridRow}
          />

          {isSelectionMode && selectedMedia.length > 0 && (
            <View style={styles.selectionBar}>
              <Text style={styles.selectionText}>
                {selectedMedia.length} selected
              </Text>
              <TouchableOpacity
                style={styles.selectionAction}
                onPress={handleMoveSelected}
              >
                <Ionicons name="move" size={20} color={COLORS.text} />
                <Text style={styles.selectionActionText}>Move Out</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  authTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  authDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  pinDots: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  pinDotFilled: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pinPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 280,
    justifyContent: 'center',
  },
  pinKey: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
    margin: SPACING.sm,
  },
  pinKeyEmpty: {
    backgroundColor: 'transparent',
  },
  pinKeyText: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '600',
    color: COLORS.text,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xl,
    padding: SPACING.md,
  },
  biometricButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: SPACING.sm,
  },
  headerButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '500',
  },
  gridContent: {
    padding: SPACING.md,
  },
  gridRow: {
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  mediaItem: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    backgroundColor: COLORS.cardBackground,
  },
  mediaItemSelected: {
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  videoIndicator: {
    position: 'absolute',
    bottom: SPACING.xs,
    right: SPACING.xs,
  },
  checkbox: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 2,
    borderColor: COLORS.text,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  selectionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  selectionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  selectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  selectionActionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '600',
  },
  quickActions: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  addPhotosButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardBackground,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  addPhotosText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
  },
});
