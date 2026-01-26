# Connection Approval System

## Overview

The connection approval system allows frame owners to control who can connect to their frame and send photos. When someone tries to connect, the frame owner receives a popup notification to approve or reject the connection request.

## How It Works

### For Controllers (People Connecting to Frames)

1. **Scan QR Code**
   - Open the app in Controller mode
   - Tap "Scan QR Code" on the Connect tab
   - Scan the QR code displayed on the frame
   - Connection request is automatically sent

2. **Enter Invite Code**
   - Open the app in Controller mode
   - Tap "Enter Invite Code" on the Connect tab
   - Type the 8-character code (format: XXXX-XXXX)
   - Connection request is sent

3. **Manual Connection**
   - Enter the frame's IP address and port
   - Tap "Connect"
   - Connection request is sent

### For Frame Owners (Receiving Connections)

1. **Receive Notification**
   - When someone tries to connect, an alert popup appears
   - Shows the device name and connection type (WiFi/Bluetooth)
   - Displays "Connection Request" with device details

2. **Approve or Reject**
   - **Approve**: Allows the device to send photos to your frame
   - **Reject**: Denies the connection request
   - Both actions show confirmation alerts

3. **Manage Connections**
   - View all connected devices on the Connect tab
   - Disconnect devices at any time
   - View pending requests via "View Requests" button

## Features

### Automatic Detection
- Monitors pending connections in real-time
- Shows notifications only for new connection requests
- Prevents duplicate notifications for the same request
- Auto-cleans up expired/resolved notifications

### Frame Mode Only
- Notifications only appear when the device is in "Frame Mode"
- Controller mode doesn't show approval popups
- Respects the user's device mode setting

### Non-Blocking
- Notifications don't interrupt slideshows
- Can be dismissed and reviewed later
- Pending requests remain visible on Connect tab

### Secure
- Each connection is tracked with unique ID
- Supports both WiFi and Bluetooth connections
- Device names and IDs are displayed for transparency

## Technical Implementation

### useConnectionNotifications Hook

Located in `src/hooks/useConnectionNotifications.ts`

**Purpose:**
- Monitors the `pendingConnections` array from the app store
- Detects new connection requests
- Shows Alert popups for approval

**How It Works:**
1. Tracks previously seen connection IDs using useRef
2. Compares current pending connections with tracked ones
3. Shows alert for any new connections
4. Marks connections as "notified" to prevent duplicates
5. Cleans up notifications for resolved connections

**Usage:**
```typescript
import { useConnectionNotifications } from './hooks/useConnectionNotifications';

function App() {
  useConnectionNotifications(); // Call once in root component
  return <AppNavigator />;
}
```

### Connection Flow

```
1. Controller sends connection request
   ↓
2. addPendingConnection() adds to store
   ↓
3. useConnectionNotifications detects new pending connection
   ↓
4. Alert popup shown to frame owner
   ↓
5. Frame owner chooses Approve or Reject
   ↓
6a. Approve → approveConnection() → adds to connectedDevices
6b. Reject → rejectConnection() → removes from pendingConnections
   ↓
7. Confirmation alert shown
   ↓
8. Connection established (if approved)
```

## Integration

### App.tsx
The hook is initialized in the main App component:

```typescript
function AppContent() {
  // Monitor connection requests
  useConnectionNotifications();

  // ... rest of app logic
}
```

### ConnectScreen
Provides three ways to initiate connections:
- **Scan QR Code**: Quick visual pairing
- **Enter Invite Code**: Manual 8-character code entry
- **Manual Connection**: IP address and port entry

Each method calls `addPendingConnection()` which triggers the notification.

### Enter Invite Code Screen
- New dedicated screen for entering invite codes
- Validates 8-character codes (format: XXXX-XXXX)
- Auto-formats input as user types
- Shows instructions and help text
- Accessible from Connect tab → "Enter Invite Code" button

## Navigation Structure

```
Connect Tab (Controller Mode)
  ├─ Scan QR Code
  ├─ Enter Invite Code → EnterInviteCodeScreen
  └─ Manual Connection

Connect Tab (Frame Mode)
  ├─ Display QR Code
  ├─ Pending Requests → ConnectionRequestsScreen
  └─ Connected Devices
```

## Android Tab Bar Fix

### Problem
On Android, the bottom tab bar was appearing behind the system navigation buttons, making it hard to tap.

### Solution
Implemented SafeAreaView insets for proper positioning:

```typescript
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function MainTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: {
          paddingBottom: Platform.OS === 'ios'
            ? Math.max(insets.bottom, 20)
            : Math.max(insets.bottom, 8),
          height: Platform.OS === 'ios'
            ? 85
            : 65 + insets.bottom,
        },
      }}
    />
  );
}
```

### Benefits
- Tab bar appears above navigation buttons
- Respects device-specific safe areas
- Works across all Android versions
- Maintains iOS behavior

## API Reference

### useConnectionNotifications()
```typescript
function useConnectionNotifications(): void
```
Monitors pending connections and shows approval popups.
- No parameters
- No return value
- Side effect: Shows Alert popups

### addPendingConnection()
```typescript
function addPendingConnection(
  connection: Omit<PendingConnection, 'id' | 'requestedAt'>
): void
```
Adds a new pending connection to the store.

**Parameters:**
- `deviceId`: Unique device identifier
- `deviceName`: Display name of connecting device
- `type`: 'wifi' | 'bluetooth'
- `address`: IP address or Bluetooth MAC

### approveConnection()
```typescript
function approveConnection(connectionId: string): void
```
Approves a pending connection and adds it to connected devices.

### rejectConnection()
```typescript
function rejectConnection(connectionId: string): void
```
Rejects and removes a pending connection.

## User Experience

### Typical Flow

**As a Frame Owner:**
1. Share your invite code or QR code
2. Wait for connection requests
3. Receive popup: "John's iPhone wants to connect via WiFi. Allow?"
4. Tap "Approve"
5. See confirmation: "John's iPhone can now send photos"
6. Start receiving photos!

**As a Controller:**
1. Get invite code from frame owner
2. Open app in Controller mode
3. Tap "Enter Invite Code"
4. Type the code
5. Tap "Connect"
6. Wait for approval
7. See "Connection approved!"
8. Start sending photos!

## Security Considerations

- Each connection requires explicit approval
- Device names help identify legitimate connections
- Can disconnect devices at any time
- Pending requests don't grant access
- Rejected connections must request again

## Future Enhancements

- [ ] Push notifications instead of just alerts
- [ ] Connection request expiration (auto-reject after 24 hours)
- [ ] Remember trusted devices (auto-approve)
- [ ] Block list for rejected devices
- [ ] Connection history with timestamps
- [ ] Multiple approval methods (biometric, PIN)
- [ ] Silent approve mode for trusted networks
- [ ] Notification sound/vibration customization

## Testing

1. Set device A to Frame mode
2. Set device B to Controller mode
3. On device B, tap "Enter Invite Code"
4. Enter device A's invite code
5. Verify popup appears on device A
6. Test both Approve and Reject
7. Verify confirmation messages
8. Check pending/connected devices lists
9. Test disconnection
10. Test Android tab bar positioning

## Troubleshooting

**Notifications not appearing:**
- Check device is in Frame mode
- Verify useConnectionNotifications is called in App
- Check pendingConnections array in store

**Duplicate notifications:**
- Should be prevented by notifiedConnectionsRef
- Check console for errors

**Tab bar hidden behind navigation:**
- Verify SafeAreaProvider wraps app
- Check insets are being applied
- Test on physical Android device

## Known Issues

- Web platform: Alert API may behave differently
- TV platform: May need custom notification UI
- Background mode: Notifications may not show if app is backgrounded
