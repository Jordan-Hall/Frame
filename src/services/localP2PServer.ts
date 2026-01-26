/**
 * Local P2P Server Service
 *
 * A fully local, privacy-first server implementation for Frame-to-Frame communication.
 * No cloud services, no external servers - everything stays on the local network.
 *
 * This is the LOCAL NETWORK implementation. For cross-network P2P, see p2pNetwork.ts
 * which uses peer IDs and can work with libp2p for true P2P across different networks.
 *
 * Features:
 * - HTTP server for web uploads and live messaging
 * - Long-polling for real-time message delivery (WebSocket alternative)
 * - Device discovery and registration
 * - Secure invite code validation
 * - Cross-platform support (Android native server, iOS/Web fallback)
 * - Dynamic IP detection (no hardcoded IPs)
 *
 * For a full P2P solution across different networks, libp2p can be integrated:
 * - npm install libp2p @libp2p/webrtc @libp2p/websockets @libp2p/circuit-relay-v2
 * - npm install react-native-webrtc (for React Native WebRTC support)
 * - See: https://github.com/ipfs-shipyard/js-libp2p-react-native
 */

import { Platform } from 'react-native';
import { getLocalIpAddress } from '../utils/network';
import { v4 as uuidv4 } from 'uuid';

// Lazy-load httpBridge to prevent crashes in Expo Go
let httpBridge: any = null;
let httpBridgeLoaded = false;

function getHttpBridge() {
  if (httpBridgeLoaded) return httpBridge;
  httpBridgeLoaded = true;
  
  if (Platform.OS === 'android') {
    try {
      httpBridge = require('react-native-http-bridge-refurbished').default;
    } catch (e) {
      console.warn('[P2P Server] HTTP bridge not available (expected in Expo Go):', e);
      httpBridge = null;
    }
  }
  return httpBridge;
}

function isHttpBridgeAvailable(): boolean {
  const bridge = getHttpBridge();
  return bridge !== null && typeof bridge?.start === 'function';
}

// Server configuration
const DEFAULT_PORT = 8765;
const LONG_POLL_TIMEOUT = 30000; // 30 seconds
const MESSAGE_RETENTION = 60000; // Keep messages for 1 minute

// Types
export interface ServerConfig {
  port?: number;
  frameId: string;
  frameName: string;
  inviteCode: string;
  requireApproval: boolean;
  onPhotoReceived?: (photo: ReceivedPhoto) => void;
  onMessageReceived?: (message: LiveMessage) => void;
  onConnectionRequest?: (request: ConnectionRequest) => void;
  onError?: (error: Error) => void;
}

export interface ReceivedPhoto {
  id: string;
  uri: string;
  filename: string;
  type: 'photo' | 'video';
  senderId: string;
  senderName: string;
  receivedAt: number;
  caption?: string;
}

export interface LiveMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  emoji?: string;
  readAloud: boolean;
  timestamp: number;
  displayDuration: number;
}

export interface ConnectionRequest {
  id: string;
  deviceId: string;
  deviceName: string;
  ipAddress: string;
  inviteCode?: string;
  timestamp: number;
}

interface PendingResponse {
  requestId: string;
  timestamp: number;
  resolve: (messages: LiveMessage[]) => void;
}

// Server state
let serverRunning = false;
let serverUrl: string | null = null;
let serverConfig: ServerConfig | null = null;
let messageQueue: LiveMessage[] = [];
let pendingLongPolls: Map<string, PendingResponse> = new Map();
let connectedClients: Map<string, { lastSeen: number; name: string }> = new Map();

// HTML Templates
const getUploadPageHTML = (frameName: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${frameName} - Photo Upload</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #6C63FF 0%, #3F51B5 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 600px;
      width: 100%;
      padding: 40px;
    }
    .header { text-align: center; margin-bottom: 30px; }
    .header h1 { color: #6C63FF; font-size: 28px; margin-bottom: 8px; }
    .header .frame-name { color: #333; font-size: 20px; font-weight: 600; }
    .header p { color: #666; font-size: 14px; margin-top: 8px; }
    .tabs { display: flex; gap: 10px; margin-bottom: 20px; }
    .tab {
      flex: 1;
      padding: 12px;
      border: none;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      background: #f5f5f5;
      color: #666;
      transition: all 0.3s;
    }
    .tab.active { background: #6C63FF; color: white; }
    .tab-content { display: none; }
    .tab-content.active { display: block; }
    .upload-area {
      border: 3px dashed #6C63FF;
      border-radius: 15px;
      padding: 40px 20px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s;
      margin-bottom: 20px;
    }
    .upload-area:hover { background: #f8f7ff; }
    .upload-area.drag-over { background: #f8f7ff; transform: scale(1.02); }
    .upload-icon { font-size: 48px; margin-bottom: 10px; }
    #fileInput { display: none; }
    .preview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
      gap: 8px;
      margin-bottom: 15px;
      max-height: 200px;
      overflow-y: auto;
    }
    .preview-item {
      position: relative;
      padding-top: 100%;
      border-radius: 8px;
      overflow: hidden;
      background: #f5f5f5;
    }
    .preview-item img {
      position: absolute;
      top: 0; left: 0;
      width: 100%; height: 100%;
      object-fit: cover;
    }
    .preview-item .remove-btn {
      position: absolute;
      top: 4px; right: 4px;
      width: 20px; height: 20px;
      border-radius: 50%;
      background: rgba(0,0,0,0.7);
      color: white;
      border: none;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
    }
    .form-group { margin-bottom: 15px; }
    .form-group label {
      display: block;
      font-size: 14px;
      font-weight: 600;
      color: #333;
      margin-bottom: 6px;
    }
    .form-group input, .form-group textarea {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
      transition: border-color 0.3s;
    }
    .form-group input:focus, .form-group textarea:focus {
      outline: none;
      border-color: #6C63FF;
    }
    .emoji-picker {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 15px;
    }
    .emoji-btn {
      width: 44px; height: 44px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      background: white;
      font-size: 24px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .emoji-btn:hover { border-color: #6C63FF; transform: scale(1.1); }
    .emoji-btn.selected { border-color: #6C63FF; background: #f8f7ff; }
    .checkbox-group {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 15px;
    }
    .checkbox-group input { width: 18px; height: 18px; }
    button.primary {
      width: 100%;
      padding: 15px;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      background: #6C63FF;
      color: white;
      transition: all 0.3s;
    }
    button.primary:hover:not(:disabled) { background: #5449CC; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .progress-bar {
      width: 100%;
      height: 6px;
      background: #f5f5f5;
      border-radius: 3px;
      overflow: hidden;
      margin: 15px 0;
      display: none;
    }
    .progress-bar.active { display: block; }
    .progress-fill {
      height: 100%;
      background: #6C63FF;
      width: 0%;
      transition: width 0.3s;
    }
    .message {
      padding: 12px;
      border-radius: 10px;
      margin-top: 15px;
      font-size: 14px;
      display: none;
    }
    .message.show { display: block; }
    .message.success { background: #E8F5E9; color: #2E7D32; }
    .message.error { background: #FFEBEE; color: #C62828; }
    .char-count { font-size: 12px; color: #999; text-align: right; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📸 Frame</h1>
      <div class="frame-name">${frameName}</div>
      <p>Share photos or send a live message</p>
    </div>

    <div class="tabs">
      <button class="tab active" onclick="switchTab('upload')">📷 Upload Photos</button>
      <button class="tab" onclick="switchTab('message')">💬 Send Message</button>
    </div>

    <!-- Upload Tab -->
    <div id="tab-upload" class="tab-content active">
      <div class="upload-area" id="uploadArea">
        <div class="upload-icon">📤</div>
        <h3>Drop photos here</h3>
        <p>or tap to browse</p>
        <input type="file" id="fileInput" multiple accept="image/*,video/*" />
      </div>

      <div class="preview-grid" id="previewGrid"></div>

      <div class="form-group">
        <label>Your Name</label>
        <input type="text" id="senderName" placeholder="Enter your name" maxlength="50" />
      </div>

      <div class="form-group">
        <label>Caption (optional)</label>
        <input type="text" id="caption" placeholder="Add a caption..." maxlength="200" />
      </div>

      <div class="progress-bar" id="progressBar">
        <div class="progress-fill" id="progressFill"></div>
      </div>

      <button class="primary" id="uploadBtn" onclick="uploadPhotos()" disabled>
        Upload Photos
      </button>
    </div>

    <!-- Message Tab -->
    <div id="tab-message" class="tab-content">
      <div class="form-group">
        <label>Your Name</label>
        <input type="text" id="msgSenderName" placeholder="Enter your name" maxlength="50" />
      </div>

      <div class="form-group">
        <label>Select Emoji (optional)</label>
        <div class="emoji-picker" id="emojiPicker">
          <button class="emoji-btn" onclick="selectEmoji('❤️')">❤️</button>
          <button class="emoji-btn" onclick="selectEmoji('😊')">😊</button>
          <button class="emoji-btn" onclick="selectEmoji('👋')">👋</button>
          <button class="emoji-btn" onclick="selectEmoji('🎉')">🎉</button>
          <button class="emoji-btn" onclick="selectEmoji('👍')">👍</button>
          <button class="emoji-btn" onclick="selectEmoji('🌟')">🌟</button>
          <button class="emoji-btn" onclick="selectEmoji('💕')">💕</button>
          <button class="emoji-btn" onclick="selectEmoji('🥰')">🥰</button>
        </div>
      </div>

      <div class="form-group">
        <label>Message</label>
        <textarea id="messageText" placeholder="Type your message..." maxlength="200" rows="3"></textarea>
        <div class="char-count"><span id="charCount">0</span>/200</div>
      </div>

      <div class="checkbox-group">
        <input type="checkbox" id="readAloud" checked />
        <label for="readAloud">Read message aloud on frame</label>
      </div>

      <button class="primary" id="sendMsgBtn" onclick="sendMessage()" disabled>
        Send Message
      </button>
    </div>

    <div id="statusMsg" class="message"></div>
  </div>

  <script>
    let selectedFiles = [];
    let selectedEmoji = null;
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const messageText = document.getElementById('messageText');

    // Tab switching
    function switchTab(tab) {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      event.target.classList.add('active');
      document.getElementById('tab-' + tab).classList.add('active');
      hideMessage();
    }

    // Upload functionality
    uploadArea.onclick = () => fileInput.click();
    uploadArea.ondragover = (e) => { e.preventDefault(); uploadArea.classList.add('drag-over'); };
    uploadArea.ondragleave = () => uploadArea.classList.remove('drag-over');
    uploadArea.ondrop = (e) => {
      e.preventDefault();
      uploadArea.classList.remove('drag-over');
      handleFiles(e.dataTransfer.files);
    };
    fileInput.onchange = (e) => handleFiles(e.target.files);

    function handleFiles(files) {
      Array.from(files).forEach(file => {
        if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
          selectedFiles.push(file);
          addPreview(file);
        }
      });
      updateUploadButton();
    }

    function addPreview(file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const div = document.createElement('div');
        div.className = 'preview-item';
        div.innerHTML = \`<img src="\${e.target.result}"><button class="remove-btn" onclick="removeFile('\${file.name}')">×</button>\`;
        document.getElementById('previewGrid').appendChild(div);
      };
      reader.readAsDataURL(file);
    }

    function removeFile(filename) {
      selectedFiles = selectedFiles.filter(f => f.name !== filename);
      document.getElementById('previewGrid').innerHTML = '';
      selectedFiles.forEach(addPreview);
      updateUploadButton();
    }

    function updateUploadButton() {
      document.getElementById('uploadBtn').disabled = selectedFiles.length === 0;
    }

    async function uploadPhotos() {
      if (!selectedFiles.length) return;
      const senderName = document.getElementById('senderName').value.trim() || 'Anonymous';
      const caption = document.getElementById('caption').value.trim();
      const progressBar = document.getElementById('progressBar');
      const progressFill = document.getElementById('progressFill');
      const btn = document.getElementById('uploadBtn');

      progressBar.classList.add('active');
      btn.disabled = true;

      try {
        const formData = new FormData();
        formData.append('senderName', senderName);
        formData.append('caption', caption);
        selectedFiles.forEach((file, i) => formData.append('photo_' + i, file));

        const response = await fetch('/api/upload', { method: 'POST', body: formData });
        progressFill.style.width = '100%';

        if (response.ok) {
          const result = await response.json();
          showMessage('Successfully uploaded ' + result.count + ' photo(s)!', 'success');
          setTimeout(() => {
            selectedFiles = [];
            document.getElementById('previewGrid').innerHTML = '';
            document.getElementById('caption').value = '';
            updateUploadButton();
          }, 2000);
        } else {
          showMessage('Upload failed. Please try again.', 'error');
        }
      } catch (err) {
        showMessage('Upload failed: ' + err.message, 'error');
      } finally {
        progressBar.classList.remove('active');
        progressFill.style.width = '0%';
        btn.disabled = false;
      }
    }

    // Message functionality
    function selectEmoji(emoji) {
      selectedEmoji = selectedEmoji === emoji ? null : emoji;
      document.querySelectorAll('.emoji-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.textContent === selectedEmoji);
      });
    }

    messageText.oninput = () => {
      const count = messageText.value.length;
      document.getElementById('charCount').textContent = count;
      document.getElementById('sendMsgBtn').disabled = count === 0;
    };

    async function sendMessage() {
      const senderName = document.getElementById('msgSenderName').value.trim() || 'Anonymous';
      const message = messageText.value.trim();
      if (!message) return;

      const btn = document.getElementById('sendMsgBtn');
      btn.disabled = true;

      try {
        const response = await fetch('/api/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderName,
            message,
            emoji: selectedEmoji,
            readAloud: document.getElementById('readAloud').checked
          })
        });

        if (response.ok) {
          showMessage('Message sent!', 'success');
          messageText.value = '';
          document.getElementById('charCount').textContent = '0';
          selectedEmoji = null;
          document.querySelectorAll('.emoji-btn').forEach(btn => btn.classList.remove('selected'));
        } else {
          showMessage('Failed to send message.', 'error');
        }
      } catch (err) {
        showMessage('Error: ' + err.message, 'error');
      } finally {
        btn.disabled = messageText.value.length === 0;
      }
    }

    function showMessage(text, type) {
      const msg = document.getElementById('statusMsg');
      msg.textContent = text;
      msg.className = 'message show ' + type;
    }

    function hideMessage() {
      document.getElementById('statusMsg').className = 'message';
    }
  </script>
</body>
</html>
`;

const getLiveMessagePageHTML = (frameName: string, sessionId: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Send Message to ${frameName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #6C63FF 0%, #3F51B5 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 400px;
      width: 100%;
      padding: 30px;
    }
    .header { text-align: center; margin-bottom: 25px; }
    .header h1 { color: #6C63FF; font-size: 24px; margin-bottom: 5px; }
    .header .frame-name { color: #333; font-size: 18px; }
    .header .live-badge {
      display: inline-block;
      background: #FF5252;
      color: white;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      margin-top: 10px;
      animation: pulse 2s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
    .form-group { margin-bottom: 15px; }
    .form-group label { display: block; font-size: 14px; font-weight: 600; color: #333; margin-bottom: 6px; }
    .form-group input, .form-group textarea {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
    }
    .form-group input:focus, .form-group textarea:focus { outline: none; border-color: #6C63FF; }
    .emoji-picker { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 15px; }
    .emoji-btn {
      width: 44px; height: 44px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      background: white;
      font-size: 24px;
      cursor: pointer;
    }
    .emoji-btn:hover { border-color: #6C63FF; }
    .emoji-btn.selected { border-color: #6C63FF; background: #f8f7ff; }
    .checkbox-group { display: flex; align-items: center; gap: 8px; margin-bottom: 15px; }
    .checkbox-group input { width: 18px; height: 18px; }
    button.primary {
      width: 100%;
      padding: 15px;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      background: #6C63FF;
      color: white;
    }
    button.primary:hover:not(:disabled) { background: #5449CC; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .message { padding: 12px; border-radius: 10px; margin-top: 15px; font-size: 14px; display: none; }
    .message.show { display: block; }
    .message.success { background: #E8F5E9; color: #2E7D32; }
    .message.error { background: #FFEBEE; color: #C62828; }
    .char-count { font-size: 12px; color: #999; text-align: right; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💬 Live Message</h1>
      <div class="frame-name">${frameName}</div>
      <div class="live-badge">● LIVE</div>
    </div>

    <div class="form-group">
      <label>Your Name</label>
      <input type="text" id="senderName" placeholder="Enter your name" maxlength="50" />
    </div>

    <div class="form-group">
      <label>Emoji (optional)</label>
      <div class="emoji-picker">
        <button class="emoji-btn" onclick="selectEmoji('❤️')">❤️</button>
        <button class="emoji-btn" onclick="selectEmoji('😊')">😊</button>
        <button class="emoji-btn" onclick="selectEmoji('👋')">👋</button>
        <button class="emoji-btn" onclick="selectEmoji('🎉')">🎉</button>
        <button class="emoji-btn" onclick="selectEmoji('👍')">👍</button>
        <button class="emoji-btn" onclick="selectEmoji('🌟')">🌟</button>
      </div>
    </div>

    <div class="form-group">
      <label>Message</label>
      <textarea id="messageText" placeholder="Type your message..." maxlength="200" rows="3"></textarea>
      <div class="char-count"><span id="charCount">0</span>/200</div>
    </div>

    <div class="checkbox-group">
      <input type="checkbox" id="readAloud" checked />
      <label for="readAloud">Read aloud on frame</label>
    </div>

    <button class="primary" id="sendBtn" onclick="sendMessage()" disabled>Send Message</button>

    <div id="statusMsg" class="message"></div>
  </div>

  <script>
    let selectedEmoji = null;
    const messageText = document.getElementById('messageText');
    const sessionId = '${sessionId}';

    function selectEmoji(emoji) {
      selectedEmoji = selectedEmoji === emoji ? null : emoji;
      document.querySelectorAll('.emoji-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.textContent === selectedEmoji);
      });
    }

    messageText.oninput = () => {
      const count = messageText.value.length;
      document.getElementById('charCount').textContent = count;
      document.getElementById('sendBtn').disabled = count === 0;
    };

    async function sendMessage() {
      const senderName = document.getElementById('senderName').value.trim() || 'Anonymous';
      const message = messageText.value.trim();
      if (!message) return;

      const btn = document.getElementById('sendBtn');
      btn.disabled = true;

      try {
        const response = await fetch('/api/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            senderName,
            message,
            emoji: selectedEmoji,
            readAloud: document.getElementById('readAloud').checked
          })
        });

        if (response.ok) {
          showMessage('Message sent!', 'success');
          messageText.value = '';
          document.getElementById('charCount').textContent = '0';
          selectedEmoji = null;
          document.querySelectorAll('.emoji-btn').forEach(btn => btn.classList.remove('selected'));
        } else {
          showMessage('Failed to send message.', 'error');
        }
      } catch (err) {
        showMessage('Error: ' + err.message, 'error');
      } finally {
        btn.disabled = messageText.value.length === 0;
      }
    }

    function showMessage(text, type) {
      const msg = document.getElementById('statusMsg');
      msg.textContent = text;
      msg.className = 'message show ' + type;
      setTimeout(() => msg.className = 'message', 3000);
    }
  </script>
</body>
</html>
`;

/**
 * Start the local P2P server
 */
export async function startLocalServer(config: ServerConfig): Promise<string | null> {
  if (serverRunning) {
    return serverUrl;
  }

  serverConfig = config;
  const port = config.port || DEFAULT_PORT;

  try {
    const ipAddress = await getLocalIpAddress();
    if (!ipAddress) {
      throw new Error('Could not determine local IP address. Ensure you are connected to WiFi.');
    }

    if (Platform.OS === 'android') {
      // Check if HTTP bridge is available (not available in Expo Go)
      if (!isHttpBridgeAvailable()) {
        console.warn('[P2P Server] Native HTTP server not available (Expo Go). Server features disabled.');
        // Still set URL for display purposes, but note server won't actually work
        serverRunning = false;
        serverUrl = `http://${ipAddress}:${port}`;
        return null;
      }
      
      const bridge = getHttpBridge();
      // Start native HTTP server on Android
      bridge.start(port, 'frame_server', handleHttpRequest);
      console.log(`[P2P Server] Native HTTP server started on Android`);
    } else if (Platform.OS === 'ios') {
      // iOS: Use polling-based approach (native server not available in Expo managed)
      console.log(`[P2P Server] iOS mode: Server URL for external access`);
      // Note: iOS would need either:
      // 1. expo-dev-client with native HTTP server module
      // 2. Or run server externally and communicate via fetch
    } else if (Platform.OS === 'web') {
      console.log(`[P2P Server] Web mode: Using service worker approach`);
    }

    serverRunning = true;
    serverUrl = `http://${ipAddress}:${port}`;
    
    // Start cleanup interval for old messages
    startMessageCleanup();

    console.log(`[P2P Server] Server started at ${serverUrl}`);
    return serverUrl;
  } catch (error) {
    serverRunning = false;
    serverUrl = null;
    serverConfig = null;
    const err = error instanceof Error ? error : new Error('Failed to start server');
    config.onError?.(err);
    console.error('[P2P Server] Failed to start:', error);
    return null;
  }
}

/**
 * Stop the local P2P server
 */
export function stopLocalServer(): void {
  if (!serverRunning) return;

  try {
    if (Platform.OS === 'android' && isHttpBridgeAvailable()) {
      const bridge = getHttpBridge();
      bridge.stop();
    }

    // Resolve any pending long-polls
    pendingLongPolls.forEach((pending) => {
      pending.resolve([]);
    });
    pendingLongPolls.clear();

    serverRunning = false;
    serverUrl = null;
    serverConfig = null;
    messageQueue = [];
    connectedClients.clear();

    console.log('[P2P Server] Server stopped');
  } catch (error) {
    console.error('[P2P Server] Error stopping server:', error);
  }
}

/**
 * Check if server is running
 */
export function isLocalServerRunning(): boolean {
  return serverRunning;
}

/**
 * Get server URL
 */
export function getLocalServerUrl(): string | null {
  return serverUrl;
}

/**
 * Helper to respond to HTTP request using lazy-loaded bridge
 */
function respond(requestId: string, statusCode: number, contentType: string, body: string): void {
  const bridge = getHttpBridge();
  if (bridge && typeof bridge.respond === 'function') {
    bridge.respond(requestId, statusCode, contentType, body);
  }
}

/**
 * Handle incoming HTTP request
 */
function handleHttpRequest(request: any): void {
  const { requestId, url, type: method, postData } = request;
  const path = url || '/';

  console.log(`[P2P Server] ${method} ${path}`);

  try {
    // Route requests
    if (path === '/' && method === 'GET') {
      // Serve main upload page
      const html = getUploadPageHTML(serverConfig?.frameName || 'Frame');
      respond(requestId, 200, 'text/html; charset=utf-8', html);
    } else if (path.startsWith('/live') && method === 'GET') {
      // Serve live message page
      const sessionId = path.split('session=')[1] || uuidv4();
      const html = getLiveMessagePageHTML(serverConfig?.frameName || 'Frame', sessionId);
      respond(requestId, 200, 'text/html; charset=utf-8', html);
    } else if (path === '/api/upload' && method === 'POST') {
      handlePhotoUpload(requestId, postData);
    } else if (path === '/api/message' && method === 'POST') {
      handleLiveMessage(requestId, postData);
    } else if (path === '/api/connect' && method === 'POST') {
      handleConnectionRequest(requestId, postData);
    } else if (path === '/api/poll' && method === 'GET') {
      // Long polling for real-time messages
      handleLongPoll(requestId, path);
    } else if (path === '/api/status' && method === 'GET') {
      // Server status endpoint
      respond(requestId, 200, 'application/json', JSON.stringify({
        status: 'online',
        frameName: serverConfig?.frameName,
        frameId: serverConfig?.frameId,
        timestamp: Date.now()
      }));
    } else {
      respond(requestId, 404, 'text/plain', 'Not Found');
    }
  } catch (error) {
    console.error('[P2P Server] Request error:', error);
    respond(requestId, 500, 'text/plain', 'Internal Server Error');
  }
}

/**
 * Handle photo upload
 */
function handlePhotoUpload(requestId: string, postData: any): void {
  try {
    const photos: ReceivedPhoto[] = [];
    const senderName = postData?.senderName || 'Anonymous';
    const caption = postData?.caption || '';
    const senderId = uuidv4();

    // Process uploaded files
    if (postData?.files) {
      for (const fileData of postData.files) {
        const isVideo = fileData.type?.startsWith('video/') || false;
        const photo: ReceivedPhoto = {
          id: uuidv4(),
          uri: fileData.uri || fileData.path || '',
          filename: fileData.name || `photo_${Date.now()}`,
          type: isVideo ? 'video' : 'photo',
          senderId,
          senderName,
          receivedAt: Date.now(),
          caption: caption || undefined,
        };
        photos.push(photo);
      }
    }

    // Notify callback
    photos.forEach(photo => {
      serverConfig?.onPhotoReceived?.(photo);
    });

    respond(requestId, 200, 'application/json', JSON.stringify({
      success: true,
      count: photos.length,
      message: `Received ${photos.length} photo(s)`
    }));
  } catch (error) {
    console.error('[P2P Server] Upload error:', error);
    respond(requestId, 500, 'application/json', JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    }));
  }
}

/**
 * Handle live message
 */
function handleLiveMessage(requestId: string, postData: any): void {
  try {
    let data = postData;
    if (typeof postData === 'string') {
      data = JSON.parse(postData);
    }

    const message: LiveMessage = {
      id: uuidv4(),
      senderId: data.senderId || uuidv4(),
      senderName: data.senderName || 'Anonymous',
      message: data.message || '',
      emoji: data.emoji,
      readAloud: data.readAloud !== false,
      timestamp: Date.now(),
      displayDuration: data.displayDuration || 10000,
    };

    // Add to queue
    messageQueue.push(message);

    // Notify callback
    serverConfig?.onMessageReceived?.(message);

    // Notify any long-polling clients
    notifyLongPollClients([message]);

    respond(requestId, 200, 'application/json', JSON.stringify({
      success: true,
      messageId: message.id
    }));
  } catch (error) {
    console.error('[P2P Server] Message error:', error);
    respond(requestId, 500, 'application/json', JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send message'
    }));
  }
}

/**
 * Handle connection request
 */
function handleConnectionRequest(requestId: string, postData: any): void {
  try {
    let data = postData;
    if (typeof postData === 'string') {
      data = JSON.parse(postData);
    }

    // Validate invite code if required
    if (serverConfig?.requireApproval && serverConfig?.inviteCode) {
      if (data.inviteCode !== serverConfig.inviteCode) {
        respond(requestId, 401, 'application/json', JSON.stringify({
          success: false,
          error: 'Invalid invite code'
        }));
        return;
      }
    }

    const connectionRequest: ConnectionRequest = {
      id: uuidv4(),
      deviceId: data.deviceId || uuidv4(),
      deviceName: data.deviceName || 'Unknown Device',
      ipAddress: data.ipAddress || '',
      inviteCode: data.inviteCode,
      timestamp: Date.now(),
    };

    // Register client
    connectedClients.set(connectionRequest.deviceId, {
      lastSeen: Date.now(),
      name: connectionRequest.deviceName,
    });

    // Notify callback
    serverConfig?.onConnectionRequest?.(connectionRequest);

    respond(requestId, 200, 'application/json', JSON.stringify({
      success: true,
      requestId: connectionRequest.id,
      frameId: serverConfig?.frameId,
      frameName: serverConfig?.frameName,
      requiresApproval: serverConfig?.requireApproval
    }));
  } catch (error) {
    console.error('[P2P Server] Connection request error:', error);
    respond(requestId, 500, 'application/json', JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Connection failed'
    }));
  }
}

/**
 * Handle long polling for real-time updates
 */
function handleLongPoll(requestId: string, path: string): void {
  const params = new URLSearchParams(path.split('?')[1] || '');
  const lastTimestamp = parseInt(params.get('since') || '0', 10);
  const clientId = params.get('clientId') || uuidv4();

  // Check for any new messages since last poll
  const newMessages = messageQueue.filter(m => m.timestamp > lastTimestamp);

  if (newMessages.length > 0) {
    // Return immediately if there are new messages
    respond(requestId, 200, 'application/json', JSON.stringify({
      messages: newMessages,
      timestamp: Date.now()
    }));
  } else {
    // Hold the request for long polling
    const pending: PendingResponse = {
      requestId,
      timestamp: Date.now(),
      resolve: (messages) => {
        respond(requestId, 200, 'application/json', JSON.stringify({
          messages,
          timestamp: Date.now()
        }));
        pendingLongPolls.delete(clientId);
      }
    };

    pendingLongPolls.set(clientId, pending);

    // Timeout after LONG_POLL_TIMEOUT
    setTimeout(() => {
      if (pendingLongPolls.has(clientId)) {
        pendingLongPolls.delete(clientId);
        respond(requestId, 200, 'application/json', JSON.stringify({
          messages: [],
          timestamp: Date.now()
        }));
      }
    }, LONG_POLL_TIMEOUT);
  }
}

/**
 * Notify long-polling clients of new messages
 */
function notifyLongPollClients(messages: LiveMessage[]): void {
  pendingLongPolls.forEach((pending, clientId) => {
    pending.resolve(messages);
  });
}

/**
 * Start cleanup interval for old messages
 */
function startMessageCleanup(): void {
  setInterval(() => {
    const cutoff = Date.now() - MESSAGE_RETENTION;
    messageQueue = messageQueue.filter(m => m.timestamp > cutoff);
  }, 30000); // Run every 30 seconds
}

/**
 * Send a message to a specific client (for P2P communication)
 */
export function broadcastMessage(message: LiveMessage): void {
  messageQueue.push(message);
  notifyLongPollClients([message]);
}

/**
 * Get connected clients
 */
export function getConnectedClients(): Map<string, { lastSeen: number; name: string }> {
  return new Map(connectedClients);
}

/**
 * Generate QR data for accessing the server
 */
export function generateServerQRData(type: 'upload' | 'message' | 'connect' = 'upload'): string {
  if (!serverUrl || !serverConfig) {
    return '';
  }

  const sessionId = uuidv4();
  let url = serverUrl;

  if (type === 'message') {
    url = `${serverUrl}/live?session=${sessionId}`;
  } else if (type === 'connect') {
    url = `${serverUrl}/api/connect`;
  }

  return JSON.stringify({
    type: `frame-${type}`,
    version: 2,
    url,
    frameId: serverConfig.frameId,
    frameName: serverConfig.frameName,
    requiresInviteCode: serverConfig.requireApproval,
    inviteCode: serverConfig.requireApproval ? serverConfig.inviteCode : undefined,
    sessionId,
    timestamp: Date.now(),
  });
}
