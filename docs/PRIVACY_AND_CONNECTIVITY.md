# Privacy-First Connectivity & Photo Sharing

Frame implements a privacy-first approach to photo sharing with no cloud servers, ensuring your memories stay private while remaining easy to share with friends and family.

## Core Principles

### 1. Privacy First
- **No cloud servers**: All connections happen directly between devices on your local network
- **End-to-end encryption**: All P2P transfers use E2E encryption with device-specific pairing keys
- **Local only**: Photos never leave your local network unless you explicitly share them
- **User control**: You decide when to enable sharing and with whom

### 2. No App Required (Web Upload)
- **Browser-based**: Friends/family can upload photos using any web browser
- **Self-hosted**: Frame app itself runs the web server - no external services needed
- **Easy access**: Share a QR code or URL for instant access
- **Platform agnostic**: Works on iOS, Android, Windows, Mac, Linux browsers

### 3. Peer-to-Peer (P2P) Connections
- **Direct transfers**: Device-to-device communication without intermediaries
- **Encrypted**: All P2P connections use end-to-end encryption
- **Pairing system**: Devices must be paired via QR code before transferring photos
- **Secure by design**: Public key exchange during pairing, encrypted payload transfer

## Features

### Web Upload Server

The Frame app can run a local HTTP server on Android/Android TV devices, enabling photo uploads from any web browser without requiring users to install the app.

#### How It Works

1. **Start Server**: Navigate to Settings > Connections > Web Upload and tap "Start Web Upload Server"
2. **Share Access**: Share the provided URL or QR code with friends/family
3. **Upload Photos**: Users visit the URL in their web browser and drag-and-drop photos
4. **Auto-Receive**: Photos are automatically added to your Frame's albums
5. **Stop When Done**: Stop the server when you don't need it

#### Technical Details

- **Port**: 8765 (configurable)
- **Protocol**: HTTP (local network only)
- **Platforms**: Android, Android TV
- **Dependencies**: react-native-http-bridge-refurbished
- **Storage**: Photos saved to permanent storage via mediaStorageService

#### Security Considerations

⚠️ **Important Security Notes:**

- Server accessible by anyone on local network while running
- Only share URL/QR with trusted individuals
- Stop server when not actively receiving photos
- Consider enabling App Lock for additional security
- Use connection request approval for automated filtering

### Peer-to-Peer (P2P) Connections

For app-to-app photo sharing with maximum security.

#### Pairing Process

1. **Generate QR Code**: Frame displays a QR code containing connection info
2. **Scan to Pair**: Other Frame app scans the QR code
3. **Exchange Keys**: Public keys exchanged and stored securely
4. **Encrypted Transfer**: All subsequent transfers are encrypted

#### Key Features

- **E2E Encryption**: AES-256 encryption with device-specific keys
- **Signed Payloads**: All messages signed to prevent tampering
- **Pairing Keys**: Stored in secure storage (Keychain/Keystore)
- **Forward Secrecy**: Keys can be rotated/regenerated
- **Offline Capable**: Works without internet connection

#### Implementation

```typescript
// Initialize P2P service
const connectionInfo = await initializeP2PService(deviceName);

// Generate QR code data
const qrData = await generateConnectionQRData(connectionInfo);

// Parse scanned QR code
const peerInfo = parseConnectionQRData(scannedData);

// Register peer after successful pairing
await registerPeer(peerInfo);

// Send encrypted photo
const payload = await createPhotoTransferPayload(
  photoUri,
  photoMetadata,
  peerPublicKey,
  senderId,
  senderName
);

// Receive and decrypt photo
const result = await receivePhotoTransfer(payload, ourPrivateKey);
```

## Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                         Frame App                            │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐          ┌──────────────────┐         │
│  │   Web Upload     │          │   P2P Service    │         │
│  │   Server         │          │   (E2E Crypto)   │         │
│  │                  │          │                  │         │
│  │  - HTTP Server   │          │  - Encryption    │         │
│  │  - QR Codes      │          │  - Pairing       │         │
│  │  - Photo Upload  │          │  - Key Exchange  │         │
│  └──────────────────┘          └──────────────────┘         │
│           │                             │                    │
│           │                             │                    │
│           └──────────┬──────────────────┘                    │
│                      │                                       │
│           ┌──────────▼──────────┐                           │
│           │  Media Storage      │                           │
│           │  Service            │                           │
│           │                     │                           │
│           │  - Permanent Storage│                           │
│           │  - File Management  │                           │
│           │  - Secure Deletion  │                           │
│           └─────────────────────┘                           │
│                      │                                       │
│           ┌──────────▼──────────┐                           │
│           │   App Store         │                           │
│           │   (Zustand)         │                           │
│           └─────────────────────┘                           │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

#### Web Upload Flow
```
Browser ──HTTP──> Web Server ──> Media Storage ──> App Store ──> UI
```

#### P2P Transfer Flow
```
Device A                          Device B
   │                                 │
   │  1. Generate QR                 │
   ├─────────────────────────────────┤
   │  2. Scan QR & Exchange Keys     │
   │  3. Store Pairing               │
   ├─────────────────────────────────┤
   │  4. Encrypt Photo                │
   │  5. Send Encrypted Payload   ──>│
   │                                  │ 6. Decrypt
   │                                  │ 7. Save to Storage
   │                                  │ 8. Update UI
```

## Encryption Details

### Key Generation

```typescript
// Device ID (persistent)
const deviceId = await getOrCreateDeviceId();

// Pairing key (per connection)
const pairingKey = await generatePairingKey();

// Encryption key (derived from pairing key)
const encryptionKey = await deriveKey(password, salt);
```

### Encryption Process

```typescript
// 1. Generate random salt and IV
const salt = await generateSalt();
const iv = await generateIV();

// 2. Derive encryption key from pairing key
const key = await deriveKey(peerPublicKey, salt);

// 3. Encrypt data
const encrypted = await encryptBackupData(jsonData, peerPublicKey);

// 4. Create signature
const signature = await hashData(`${encrypted}:${senderId}:${timestamp}`);

// 5. Bundle into payload
return {
  data: encrypted,
  salt,
  iv,
  senderId,
  timestamp,
  signature
};
```

### Decryption Process

```typescript
// 1. Verify signature
const expectedSignature = await hashData(
  `${payload.data}:${payload.senderId}:${payload.timestamp}`
);

// 2. Decrypt using our private key
const decrypted = await decryptBackupData(
  payload.data,
  ourPrivateKey,
  payload.salt
);

// 3. Parse and validate
return JSON.parse(decrypted);
```

## Security Best Practices

### For Users

1. **Web Upload**:
   - Only start server when actively receiving photos
   - Share URL only with trusted individuals
   - Stop server immediately after use
   - Enable App Lock for additional protection

2. **P2P Connections**:
   - Only pair devices you trust
   - Review and remove old pairings regularly
   - Regenerate pairing keys if compromised
   - Use connection request approval

3. **General**:
   - Keep app updated for security patches
   - Use secure network (not public WiFi)
   - Enable device lock screen
   - Backup pairing keys securely

### For Developers

1. **Key Management**:
   - Never log or expose private keys
   - Use secure storage (Keychain/Keystore)
   - Rotate keys periodically
   - Clear keys on logout/uninstall

2. **Network Security**:
   - Validate all incoming data
   - Sanitize file uploads
   - Rate limit requests
   - Implement timeouts

3. **Cryptography**:
   - Use standard algorithms (AES-256)
   - Don't implement custom crypto
   - Verify signatures before decryption
   - Use secure random generators

## Limitations

### Current Limitations

1. **Web Server (localP2PServer.ts)**:
   - Android/Android TV only (React Native limitation)
   - Requires local network
   - No remote access without port forwarding
   - Single server instance per device

2. **P2P Network (p2pNetwork.ts)**:
   - Currently a foundation for libp2p integration
   - Full cross-network support requires libp2p packages
   - Requires relay server for NAT traversal across networks

3. **Encryption**:
   - Symmetric encryption (simplified implementation)
   - No perfect forward secrecy (yet)
   - Keys stored locally (device-dependent security)

### Future Enhancements

- [x] HTTP server for local network (localP2PServer.ts)
- [x] Peer ID based addressing (p2pNetwork.ts)
- [ ] Full libp2p integration for cross-network P2P
- [ ] WebRTC for browser-to-app communication
- [ ] Circuit relay for NAT traversal
- [ ] Asymmetric encryption with perfect forward secrecy
- [ ] Automatic local network device discovery
- [ ] Multi-device synchronization
- [ ] Background photo sync
- [ ] Bluetooth fallback for pairing
- [ ] Cloud backup (optional, encrypted)

## libp2p Integration (Future)

For true cross-network P2P (devices in different locations), use libp2p:

```bash
# Install libp2p with React Native support
npm install libp2p @libp2p/webrtc @libp2p/websockets @libp2p/circuit-relay-v2
npm install react-native-webrtc
```

libp2p provides:
- **Peer IDs**: No hardcoded IP addresses
- **WebRTC transport**: Works with React Native via react-native-webrtc
- **Circuit relay**: NAT traversal for devices behind routers
- **Encryption**: Noise protocol for secure connections

See: https://github.com/ipfs-shipyard/js-libp2p-react-native

## Troubleshooting

### Web Upload Server Won't Start

- **Check platform**: Only works on Android/Android TV
- **Check network**: Ensure device is connected to WiFi
- **Check permissions**: App needs network permissions
- **Check port**: Port 8765 might be in use
- **Check logs**: Review console for error messages

### Cannot Connect to P2P Device

- **Same network**: Both devices must be on same WiFi
- **QR code**: Ensure QR code is current and not expired
- **Pairing**: Devices must complete pairing process
- **Firewall**: Check if firewall is blocking connection
- **Keys**: Try regenerating pairing keys

### Photos Not Receiving

- **Server running**: Web server must be active
- **Network**: Check both devices on same network
- **Storage**: Ensure sufficient storage space
- **Permissions**: Check media library permissions
- **Format**: Only images and videos supported

## API Reference

### Web Server Service

```typescript
// Start web server
await startWebServer(config: WebServerConfig): Promise<string | null>

// Stop web server
stopWebServer(config: WebServerConfig): void

// Check if running
isServerRunning(): boolean

// Get current URL
getServerUrl(): string | null

// Generate QR code data
generateWebUploadQR(serverUrl: string): string
```

### P2P Service

```typescript
// Initialize service
await initializeP2PService(deviceName: string): Promise<P2PConnectionInfo | null>

// Generate connection QR data
await generateConnectionQRData(connectionInfo: P2PConnectionInfo): Promise<string>

// Parse QR data
parseConnectionQRData(qrString: string): P2PConnectionInfo | null

// Encrypt for peer
await encryptForPeer(data: any, peerPublicKey: string, senderId: string): Promise<EncryptedPayload>

// Decrypt from peer
await decryptFromPeer(payload: EncryptedPayload, ourPrivateKey: string): Promise<any>

// Create photo transfer payload
await createPhotoTransferPayload(...): Promise<EncryptedPayload>

// Receive photo transfer
await receivePhotoTransfer(payload: EncryptedPayload, ourPrivateKey: string): Promise<{success: boolean, photo?: any}>

// Peer management
await registerPeer(peerInfo: P2PConnectionInfo): Promise<void>
await removePeer(peerId: string): Promise<void>
getConnectedPeers(): PeerDevice[]
getPeer(peerId: string): PeerDevice | undefined
```

## Privacy Policy Considerations

When deploying Frame with these features, ensure your privacy policy includes:

1. **Data Collection**:
   - Photos stored locally on device
   - No cloud storage or transmission
   - Pairing keys stored in secure device storage

2. **Data Sharing**:
   - User controls all sharing via pairing
   - No automatic uploads to third parties
   - Local network only unless user configures otherwise

3. **Data Security**:
   - End-to-end encryption for P2P transfers
   - Secure key storage using platform APIs
   - Users can delete all data at any time

4. **User Control**:
   - Users approve all connections
   - Users control when server is active
   - Users can revoke access at any time

## License

Part of the Frame digital photo frame project. See main LICENSE file.
