/**
 * Live Message Service
 *
 * Handles real-time messages sent to the frame during slideshows.
 * Messages appear as overlays and can be read aloud with text-to-speech.
 */

import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { LiveMessage } from '../types';

// Message listeners
type MessageListener = (message: LiveMessage) => void;
const messageListeners: Set<MessageListener> = new Set();

// Active messages (expire after display duration)
const activeMessages: Map<string, LiveMessage> = new Map();

// Message queue for sequential display
const messageQueue: LiveMessage[] = [];
let isProcessingQueue = false;

/**
 * Subscribe to live messages
 */
export function subscribeToMessages(listener: MessageListener): () => void {
  messageListeners.add(listener);
  return () => messageListeners.delete(listener);
}

/**
 * Send a live message to the frame
 */
export function sendLiveMessage(
  senderName: string,
  message: string,
  options?: {
    senderDeviceId?: string;
    readAloud?: boolean;
    emoji?: string;
    displayDuration?: number;
  }
): LiveMessage {
  const displayDuration = options?.displayDuration || 10000; // 10 seconds default

  const liveMessage: LiveMessage = {
    id: Date.now().toString(),
    senderName,
    senderDeviceId: options?.senderDeviceId,
    message,
    timestamp: Date.now(),
    expiresAt: Date.now() + displayDuration,
    readAloud: options?.readAloud ?? true,
    emoji: options?.emoji,
  };

  // Add to queue
  messageQueue.push(liveMessage);
  processMessageQueue();

  return liveMessage;
}

/**
 * Process message queue (display one at a time)
 */
async function processMessageQueue() {
  if (isProcessingQueue || messageQueue.length === 0) {
    return;
  }

  isProcessingQueue = true;

  while (messageQueue.length > 0) {
    const message = messageQueue.shift()!;

    // Add to active messages
    activeMessages.set(message.id, message);

    // Notify listeners
    messageListeners.forEach(listener => listener(message));

    // Read aloud if enabled
    if (message.readAloud && isSpeechAvailable()) {
      await speakMessage(message);
    }

    // Wait for display duration
    const displayTime = message.expiresAt - Date.now();
    if (displayTime > 0) {
      await new Promise(resolve => setTimeout(resolve, displayTime));
    }

    // Remove from active messages
    activeMessages.delete(message.id);
  }

  isProcessingQueue = false;
}

/**
 * Speak a message using text-to-speech
 */
async function speakMessage(message: LiveMessage): Promise<void> {
  if (!isSpeechAvailable()) {
    return;
  }

  try {
    const text = `Message from ${message.senderName}: ${message.message}`;

    await Speech.speak(text, {
      language: 'en-US',
      pitch: 1.0,
      rate: 0.9,
      onDone: () => console.log('Finished speaking'),
      onError: (error) => console.error('Speech error:', error),
    });
  } catch (error) {
    console.error('Failed to speak message:', error);
  }
}

/**
 * Check if text-to-speech is available
 */
export function isSpeechAvailable(): boolean {
  if (Platform.OS === 'web') {
    return 'speechSynthesis' in window;
  }
  return true; // expo-speech is available on native platforms
}

/**
 * Stop all speech
 */
export function stopSpeaking(): void {
  if (Platform.OS === 'web' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  } else {
    Speech.stop();
  }
}

/**
 * Get active messages
 */
export function getActiveMessages(): LiveMessage[] {
  return Array.from(activeMessages.values());
}

/**
 * Clear all messages
 */
export function clearAllMessages(): void {
  messageQueue.length = 0;
  activeMessages.clear();
  stopSpeaking();
}

/**
 * Generate QR code data for sending messages
 */
export function generateMessageQRData(frameInfo: {
  deviceId: string;
  deviceName: string;
  sessionId: string;
}): string {
  const qrData = {
    type: 'frame-send-message',
    version: 1,
    frameId: frameInfo.deviceId,
    frameName: frameInfo.deviceName,
    sessionId: frameInfo.sessionId,
    messageUrl: `frame://message/${frameInfo.sessionId}`,
    timestamp: Date.now(),
  };

  return JSON.stringify(qrData);
}

/**
 * Parse message QR data
 */
export function parseMessageQRData(qrString: string): {
  frameId: string;
  frameName: string;
  sessionId: string;
  messageUrl: string;
} | null {
  try {
    const data = JSON.parse(qrString);

    if (data.type !== 'frame-send-message') {
      return null;
    }

    return {
      frameId: data.frameId,
      frameName: data.frameName,
      sessionId: data.sessionId,
      messageUrl: data.messageUrl,
    };
  } catch {
    return null;
  }
}

/**
 * Generate web interface HTML for sending messages
 */
export function generateMessageWebInterface(frameInfo: {
  deviceId: string;
  deviceName: string;
  sessionId: string;
}): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Send Message to ${frameInfo.deviceName}</title>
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
      max-width: 500px;
      width: 100%;
      padding: 40px;
    }
    h1 {
      color: #6C63FF;
      font-size: 28px;
      margin-bottom: 10px;
      text-align: center;
    }
    .subtitle {
      color: #666;
      text-align: center;
      margin-bottom: 30px;
    }
    .frame-name {
      font-weight: bold;
      color: #6C63FF;
    }
    .form-group {
      margin-bottom: 20px;
    }
    label {
      display: block;
      color: #333;
      font-weight: 600;
      margin-bottom: 8px;
      font-size: 14px;
    }
    input, textarea {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
      font-family: inherit;
      transition: border-color 0.3s;
    }
    input:focus, textarea:focus {
      outline: none;
      border-color: #6C63FF;
    }
    textarea {
      resize: vertical;
      min-height: 120px;
    }
    .emoji-picker {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }
    .emoji-btn {
      width: 50px;
      height: 50px;
      font-size: 28px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      background: white;
      cursor: pointer;
      transition: all 0.2s;
    }
    .emoji-btn:hover {
      transform: scale(1.1);
      border-color: #6C63FF;
    }
    .emoji-btn.selected {
      background: #6C63FF;
      border-color: #6C63FF;
    }
    .checkbox-group {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
    }
    .checkbox-group input[type="checkbox"] {
      width: 20px;
      height: 20px;
    }
    .send-btn {
      width: 100%;
      padding: 16px;
      background: #6C63FF;
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }
    .send-btn:hover:not(:disabled) {
      background: #5449CC;
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(108, 99, 255, 0.3);
    }
    .send-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .message {
      padding: 15px;
      border-radius: 10px;
      margin-top: 20px;
      text-align: center;
      display: none;
    }
    .message.show { display: block; }
    .message.success {
      background: #E8F5E9;
      color: #2E7D32;
    }
    .message.error {
      background: #FFEBEE;
      color: #C62828;
    }
    .char-count {
      text-align: right;
      color: #999;
      font-size: 12px;
      margin-top: 5px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>💬 Send a Message</h1>
    <p class="subtitle">to <span class="frame-name">${frameInfo.deviceName}</span></p>

    <form id="messageForm">
      <div class="form-group">
        <label>Your Name</label>
        <input type="text" id="senderName" placeholder="Enter your name" maxlength="50" required>
      </div>

      <div class="form-group">
        <label>Add an Emoji (optional)</label>
        <div class="emoji-picker">
          <button type="button" class="emoji-btn" data-emoji="❤️">❤️</button>
          <button type="button" class="emoji-btn" data-emoji="😊">😊</button>
          <button type="button" class="emoji-btn" data-emoji="👋">👋</button>
          <button type="button" class="emoji-btn" data-emoji="🎉">🎉</button>
          <button type="button" class="emoji-btn" data-emoji="👍">👍</button>
          <button type="button" class="emoji-btn" data-emoji="🌟">🌟</button>
        </div>
      </div>

      <div class="form-group">
        <label>Your Message</label>
        <textarea id="message" placeholder="Type your message here..." maxlength="200" required></textarea>
        <div class="char-count"><span id="charCount">0</span>/200</div>
      </div>

      <div class="checkbox-group">
        <input type="checkbox" id="readAloud" checked>
        <label for="readAloud">Read message aloud on the frame</label>
      </div>

      <button type="submit" class="send-btn">Send Message</button>
    </form>

    <div id="statusMessage" class="message"></div>
  </div>

  <script>
    let selectedEmoji = null;

    // Emoji selection
    document.querySelectorAll('.emoji-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('selected'));
        if (selectedEmoji === btn.dataset.emoji) {
          selectedEmoji = null;
        } else {
          selectedEmoji = btn.dataset.emoji;
          btn.classList.add('selected');
        }
      });
    });

    // Character counter
    const messageInput = document.getElementById('message');
    const charCount = document.getElementById('charCount');
    messageInput.addEventListener('input', () => {
      charCount.textContent = messageInput.value.length;
    });

    // Form submission
    document.getElementById('messageForm').addEventListener('submit', async (e) => {
      e.preventDefault();

      const senderName = document.getElementById('senderName').value.trim();
      const message = document.getElementById('message').value.trim();
      const readAloud = document.getElementById('readAloud').checked;

      if (!senderName || !message) {
        showMessage('Please fill in all fields', 'error');
        return;
      }

      try {
        // Here we would send to the Frame via WebSocket or HTTP
        // For now, simulate sending
        showMessage('Sending message...', 'success');

        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));

        showMessage('✓ Message sent successfully!', 'success');

        // Reset form
        document.getElementById('messageForm').reset();
        charCount.textContent = '0';
        selectedEmoji = null;
        document.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('selected'));
      } catch (error) {
        showMessage('Failed to send message. Please try again.', 'error');
      }
    });

    function showMessage(text, type) {
      const msg = document.getElementById('statusMessage');
      msg.textContent = text;
      msg.className = \`message show \${type}\`;
      setTimeout(() => {
        msg.classList.remove('show');
      }, type === 'success' ? 5000 : 3000);
    }
  </script>
</body>
</html>
  `;
}
