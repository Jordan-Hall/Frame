# Live Messaging Feature

## Overview

The Live Messaging feature allows people to send real-time messages to the frame during slideshows. Messages appear as animated overlays and can be read aloud using text-to-speech.

## How It Works

### For Frame Owners

1. **Display QR Code**
   - During slideshow: Tap the chat icon in the top bar
   - From settings: Navigate to Settings > Connections > Live Messages
   - This displays a QR code that others can scan

2. **Receive Messages**
   - Messages appear as animated overlays during slideshows
   - Each message shows:
     - Sender's name
     - Optional emoji
     - Message text (max 200 characters)
     - "LIVE" indicator
   - Messages auto-expire after 10 seconds (configurable)
   - Messages are read aloud by default (can be disabled by sender)

### For Senders

1. **Scan QR Code**
   - Use phone camera to scan the QR code displayed on the frame
   - Opens a web interface for sending messages

2. **Compose Message**
   - Enter your name
   - Select an optional emoji (❤️ 😊 👋 🎉 👍 🌟)
   - Type message (up to 200 characters)
   - Choose whether to read aloud

3. **Send**
   - Message appears immediately on the frame
   - Spoken aloud if enabled

## Features

### Message Display
- **Animated entrance**: Fade in + slide down
- **Animated exit**: Fade out + slide up
- **Sequential display**: Messages queue and display one at a time
- **Auto-expiry**: Configurable display duration (default 10s)

### Text-to-Speech
- Reads: "Message from [sender name]: [message text]"
- Language: en-US
- Customizable pitch and rate
- Works on iOS, Android, and Android TV
- Web platform uses browser's speech synthesis

### Message Queue
- Messages display sequentially
- No overlap between messages
- Smooth transitions between messages
- Wait for speech to complete before showing next message

## Technical Implementation

### Components

**LiveMessageOverlay** (`src/components/LiveMessageOverlay.tsx`)
- React Native Animated for smooth animations
- Handles auto-expiry and callbacks
- Responsive layout with max-width constraint
- Theme-aware styling

**SendMessageScreen** (`src/screens/SendMessageScreen.tsx`)
- QR code display using react-native-qrcode-svg
- Instructions and device info
- Accessible from settings and slideshow

**liveMessageService** (`src/services/liveMessageService.ts`)
- Message queue management
- Text-to-speech integration (expo-speech)
- Subscription system for listeners
- QR data generation
- Web interface HTML generation

### Integration

**SlideshowScreen**
- Subscribes to live messages on mount
- Displays LiveMessageOverlay
- Chat button in top bar for easy access
- Pauses slideshow when opening SendMessage screen

**Settings**
- "Live Messages" option under Connections
- Navigation to SendMessageScreen

### Message Flow

```
1. Frame displays QR code (SendMessageScreen)
2. User scans QR with phone
3. Opens web interface with frame session info
4. User composes message
5. Web interface sends to frame's web server
6. Server calls sendLiveMessage()
7. Message added to queue
8. processMessageQueue() displays message
9. LiveMessageOverlay renders with animation
10. Text-to-speech reads message (if enabled)
11. Message expires after displayDuration
12. Next message in queue displays
```

## Configuration

### Message Settings
```typescript
{
  displayDuration: 10000,      // 10 seconds
  readAloud: true,             // Enable text-to-speech
  emoji: '❤️',                 // Optional emoji
  senderName: 'John',          // Sender's name
  message: 'Hello!',           // Message text (max 200 chars)
}
```

### Speech Settings
```typescript
{
  language: 'en-US',
  pitch: 1.0,
  rate: 0.9,
}
```

## Future Enhancements

- [x] ~~Integrate with web server service for actual message sending~~ **DONE**
- [x] ~~Add actual server implementation for real-time delivery~~ **DONE** (using long-polling)
- [ ] Message history and reply functionality
- [ ] Custom display duration per message
- [ ] More emoji options
- [ ] Message reactions
- [ ] Photo attachments with messages
- [ ] Multi-language support for TTS
- [ ] Custom TTS voices
- [ ] Message moderation/filtering
- [ ] Rate limiting
- [ ] Block senders

## Dependencies

- `expo-speech@55.0.1` - Text-to-speech
- `react-native-qrcode-svg` - QR code generation
- React Native Animated - Animations

## API Reference

### sendLiveMessage()
```typescript
function sendLiveMessage(
  senderName: string,
  message: string,
  options?: {
    senderDeviceId?: string;
    readAloud?: boolean;
    emoji?: string;
    displayDuration?: number;
  }
): LiveMessage
```

### subscribeToMessages()
```typescript
function subscribeToMessages(
  listener: (message: LiveMessage) => void
): () => void  // Returns unsubscribe function
```

### generateMessageQRData()
```typescript
function generateMessageQRData(frameInfo: {
  deviceId: string;
  deviceName: string;
  sessionId: string;
}): string
```

### parseMessageQRData()
```typescript
function parseMessageQRData(qrString: string): {
  frameId: string;
  frameName: string;
  sessionId: string;
  messageUrl: string;
} | null
```

## Testing

1. Navigate to slideshow
2. Tap chat icon
3. Verify QR code displays
4. Test message queue with multiple messages
5. Verify text-to-speech works
6. Check animations are smooth
7. Verify auto-expiry works correctly
8. Test on different screen sizes
9. Test on TV platform
10. Verify sequential display of messages

## Known Issues

- ~~Web interface HTML is generated but not yet connected to actual server~~ **FIXED**
- ~~Requires integration with webServerService for production use~~ **FIXED**
- ~~QR data currently uses placeholder URLs~~ **FIXED**

## Recent Updates

### Local P2P Server Implementation (Completed)

The live messaging system now uses a fully local P2P HTTP server:

**New Files:**
- `src/services/localP2PServer.ts` - Full HTTP server implementation with:
  - `/live` endpoint - Beautiful web interface for sending messages
  - `/api/message` - API endpoint for message submission
  - `/api/poll` - Long-polling endpoint for real-time updates
  - No internet required - 100% local network

**Updated liveMessageService.ts:**
- `initializeLiveMessaging()` - Starts the local P2P server with message callback
- `stopLiveMessaging()` - Stops the server when not needed
- `getLiveMessagingUrl()` - Returns the actual server URL (e.g., `http://192.168.1.100:8765`)
- `generateMessageQRData()` - Now includes actual server URL

**Updated SendMessageScreen.tsx:**
- Automatically starts server when screen is shown
- Displays actual server URL below QR code
- Shows LIVE badge when server is running
- Privacy badge showing 100% local messaging
- Error handling with retry option
