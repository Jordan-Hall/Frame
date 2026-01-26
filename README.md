# Frame - Digital Photo Frame App

Turn any Android device or Android TV into a beautiful digital photo frame. Create albums, organize photos, and display stunning slideshows with customizable transitions.

## Features

- **Cross-Platform**: Works on Android phones, tablets, and Android TV
- **Album Management**: Create, edit, and organize photo albums
- **Slideshow Display**: Beautiful full-screen slideshows with multiple transition effects
- **Chromecast Support**: Cast slideshows from your phone to any Chromecast device
- **Device Connection**: Connect devices via WiFi to share photos
- **Customizable**: Adjust display duration, transitions, shuffle mode, and more
- **TV Remote Support**: Full D-pad navigation support for Android TV
- **Dual Mode**: Use as a Frame (display photos) or Controller (send photos to other frames)

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- Expo CLI
- Android Studio (for Android development)
- Android device or emulator

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Frame
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Run on Android:
```bash
npm run android
```

## Project Structure

```
Frame/
├── App.tsx                 # Main app entry point
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── AlbumCard.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── ConnectionQRCode.tsx
│   │   ├── ConnectionRequest.tsx
│   │   ├── EmptyState.tsx
│   │   ├── Header.tsx
│   │   ├── PhotoGrid.tsx
│   │   ├── SettingsItem.tsx
│   │   ├── SlideshowViewer.tsx
│   │   └── TVFocusable.tsx
│   ├── screens/            # App screens
│   │   ├── HomeScreen.tsx
│   │   ├── AlbumsScreen.tsx
│   │   ├── AlbumDetailScreen.tsx
│   │   ├── CreateAlbumScreen.tsx
│   │   ├── EditAlbumScreen.tsx
│   │   ├── SlideshowScreen.tsx
│   │   ├── ConnectScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   └── ConnectionRequestsScreen.tsx
│   ├── navigation/         # Navigation configuration
│   ├── store/              # State management (Zustand)
│   ├── hooks/              # Custom React hooks
│   ├── services/           # Business logic services
│   ├── utils/              # Utility functions
│   ├── types/              # TypeScript type definitions
│   └── constants/          # App constants and theme
├── assets/                 # Static assets
└── app.json               # Expo configuration
```

## Usage

### Creating Albums

1. Open the app and navigate to the "Albums" tab
2. Tap "New Album" or the "+" button
3. Enter a name for your album
4. Add photos from your device's gallery
5. Tap "Create Album" to save

### Playing Slideshows

1. Navigate to an album
2. Tap "Start Slideshow" or the play button
3. The slideshow will begin with your configured settings
4. Tap the screen to show/hide controls
5. Use the controls to pause, skip, or exit

### Connecting Devices

**As a Frame (receiving photos):**
1. Go to the "Connect" tab
2. Ensure "Frame Mode" is selected
3. Share your QR code or IP address with other devices
4. Approve connection requests when they appear

**As a Controller (sending photos):**
1. Go to the "Connect" tab
2. Select "Controller Mode"
3. Scan a Frame's QR code or enter its IP address
4. Once connected, you can send photos to the Frame

### Settings

- **Transition Effect**: Choose from Fade, Slide, Zoom, or None
- **Display Duration**: How long each photo is shown (3s - 1min)
- **Shuffle**: Randomize photo order
- **Loop**: Continuously repeat the slideshow

### Chromecast

Cast your slideshows to any Chromecast, Chromecast-enabled TV, or Google Home Hub:

1. Start a slideshow on your phone
2. Tap the Cast icon in the top-right corner
3. Select your Chromecast device from the list
4. Photos will display on your TV while you control from your phone
5. Use the slideshow controls to navigate photos
6. Tap the Cast banner to disconnect

**Note**: Chromecast is only available on mobile devices. Android TV acts as a display device and cannot cast to other devices.

## Android TV

The app is fully optimized for Android TV:

- Use the D-pad to navigate between items
- Press Select/Enter to activate buttons and start slideshows
- Use Play/Pause button during slideshows
- Press Back to return to previous screens

### Building for Android TV

The app automatically detects when running on Android TV and adjusts the UI accordingly. The `app.json` includes the necessary `LEANBACK_LAUNCHER` intent filter for TV app launcher visibility.

## Tech Stack

- **React Native** with **Expo** - Cross-platform mobile development
- **TypeScript** - Type-safe JavaScript
- **Zustand** - Lightweight state management
- **React Navigation** - Navigation and routing
- **Expo Image Picker** - Photo selection
- **Expo Media Library** - Media access
- **React Native Reanimated** - Smooth animations
- **React Native QRCode SVG** - QR code generation
- **React Native Google Cast** - Chromecast integration

## Configuration

### App Configuration (app.json)

Key configurations for Android TV:
- `android.intentFilters` - Includes LEANBACK_LAUNCHER for TV
- `android.permissions` - Network and media permissions

### Slideshow Settings

Default settings can be modified in `src/constants/index.ts`:

```typescript
export const DEFAULT_SLIDESHOW_SETTINGS = {
  transitionDuration: 1000,  // 1 second transition
  displayDuration: 5000,     // 5 seconds per photo
  transitionType: 'fade',
  shuffle: false,
  loop: true,
};
```

## Development

### Running Tests
```bash
npm test
```

### Development Builds

**Important**: Due to Android permission changes, Expo Go has limited media library access on Android. To test full functionality:

1. **Create a development build**:
```bash
npx expo install expo-dev-client
eas build --profile development --platform android
```

2. **Or use EAS Build for preview**:
```bash
eas build --profile preview --platform android
```

3. **Install the APK** on your device and use it instead of Expo Go

**What requires a development build:**
- Full media library access on Android
- Media library browsing and permissions
- Background tasks and notifications
- Native module functionality

**What works in Expo Go:**
- Basic UI and navigation
- Slideshow with manually selected photos
- Settings and configuration
- Web version (limited features)

### Building for Production
```bash
npx expo build:android
```

### EAS Build
```bash
# Preview build (for testing)
eas build --platform android --profile preview

# Production build
eas build --platform android --profile production
```

## Troubleshooting

### "crypto.getRandomValues() not supported" Error
This has been fixed with a polyfill in `src/utils/crypto-polyfill.ts`. If you still see this error:
- Ensure `expo-crypto` is installed: `npm install expo-crypto`
- Clear Metro bundler cache: `npx expo start --clear`

### "Media library permission not granted" on Android
- **If using Expo Go**: This is expected on Android. Create a development build instead.
- **If using development build**: Go to device Settings → Apps → Frame → Permissions and enable Media/Photos access.

### Video playback not working
- The app uses `expo-video` which requires SDK 55+
- On web, ensure your browser supports the video codec
- Videos require proper file permissions

### App crashes on TV
- Ensure you're using the correct build profile for TV (`preview_tv` or `production_tv`)
- Check that all required TV libraries are included in the build

### Settings not persisting
- Check AsyncStorage permissions
- Look for errors in the console related to storage
- Try clearing app data and restarting

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Inspired by [Frameo](https://frameo.net/) digital photo frames
- Built with [Expo](https://expo.dev/)
- Icons by [Ionicons](https://ionic.io/ionicons)
