/**
 * Web Server Service
 *
 * Runs a local HTTP server on the Frame device to enable photo uploads
 * from any device with a web browser - no app installation required.
 *
 * Privacy-first: All connections are local network only, no cloud relay.
 */

import { Platform } from 'react-native';
import httpBridge from 'react-native-http-bridge-refurbished';
import { getLocalIpAddress } from '../utils/network';
import { copyMediaToStorage, copyThumbnailToStorage } from './mediaStorageService';
import * as FileSystem from 'expo-file-system';
import { v4 as uuidv4 } from 'uuid';

const SERVER_PORT = 8765;
const WEB_UPLOAD_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Frame - Photo Upload</title>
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
    .header {
      text-align: center;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #6C63FF;
      font-size: 32px;
      margin-bottom: 10px;
    }
    .header p {
      color: #666;
      font-size: 16px;
    }
    .upload-area {
      border: 3px dashed #6C63FF;
      border-radius: 15px;
      padding: 60px 20px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s;
      margin-bottom: 20px;
    }
    .upload-area:hover {
      background: #f8f7ff;
      border-color: #5449CC;
    }
    .upload-area.drag-over {
      background: #f8f7ff;
      border-color: #5449CC;
      transform: scale(1.02);
    }
    .upload-icon { font-size: 48px; margin-bottom: 15px; }
    .upload-area h3 { color: #333; margin-bottom: 10px; }
    .upload-area p { color: #666; font-size: 14px; }
    #fileInput { display: none; }
    .preview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
      gap: 10px;
      margin-bottom: 20px;
      max-height: 300px;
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
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .preview-item .remove-btn {
      position: absolute;
      top: 5px;
      right: 5px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.7);
      color: white;
      border: none;
      cursor: pointer;
      font-size: 16px;
    }
    .button-group { display: flex; gap: 10px; }
    button {
      flex: 1;
      padding: 15px;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }
    .btn-primary {
      background: #6C63FF;
      color: white;
    }
    .btn-primary:hover:not(:disabled) {
      background: #5449CC;
      transform: translateY(-2px);
    }
    .btn-secondary {
      background: #f5f5f5;
      color: #333;
    }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .progress-bar {
      width: 100%;
      height: 6px;
      background: #f5f5f5;
      border-radius: 3px;
      overflow: hidden;
      margin: 20px 0;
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
      padding: 15px;
      border-radius: 10px;
      margin-top: 20px;
      font-size: 14px;
      display: none;
    }
    .message.show { display: block; }
    .message.success { background: #E8F5E9; color: #2E7D32; }
    .message.error { background: #FFEBEE; color: #C62828; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📸 Frame Upload</h1>
      <p>Share photos to your digital frame</p>
    </div>

    <div class="upload-area" id="uploadArea">
      <div class="upload-icon">📤</div>
      <h3>Drop photos here</h3>
      <p>or click to browse</p>
      <input type="file" id="fileInput" multiple accept="image/*,video/*" />
    </div>

    <div class="preview-grid" id="previewGrid"></div>

    <div class="progress-bar" id="progressBar">
      <div class="progress-fill" id="progressFill"></div>
    </div>

    <div class="button-group">
      <button class="btn-secondary" onclick="clearPhotos()">Clear</button>
      <button class="btn-primary" id="uploadBtn" onclick="uploadPhotos()" disabled>
        Upload Photos
      </button>
    </div>

    <div id="message" class="message"></div>
  </div>

  <script>
    let selectedFiles = [];
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    uploadArea.onclick = () => fileInput.click();

    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('drag-over');
      handleFiles(e.dataTransfer.files);
    });

    fileInput.addEventListener('change', (e) => {
      handleFiles(e.target.files);
    });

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
        div.innerHTML = \`
          <img src="\${e.target.result}" alt="\${file.name}">
          <button class="remove-btn" onclick="removeFile('\${file.name}')">×</button>
        \`;
        document.getElementById('previewGrid').appendChild(div);
      };
      reader.readAsDataURL(file);
    }

    function removeFile(filename) {
      selectedFiles = selectedFiles.filter(f => f.name !== filename);
      updatePreviewGrid();
    }

    function updatePreviewGrid() {
      document.getElementById('previewGrid').innerHTML = '';
      selectedFiles.forEach(addPreview);
      updateUploadButton();
    }

    function clearPhotos() {
      selectedFiles = [];
      document.getElementById('previewGrid').innerHTML = '';
      fileInput.value = '';
      updateUploadButton();
      hideMessage();
    }

    function updateUploadButton() {
      document.getElementById('uploadBtn').disabled = selectedFiles.length === 0;
    }

    async function uploadPhotos() {
      if (selectedFiles.length === 0) return;

      const progressBar = document.getElementById('progressBar');
      const progressFill = document.getElementById('progressFill');
      const uploadBtn = document.getElementById('uploadBtn');

      progressBar.classList.add('active');
      uploadBtn.disabled = true;

      try {
        const formData = new FormData();
        selectedFiles.forEach((file, i) => {
          formData.append(\`photo_\${i}\`, file);
        });

        const response = await fetch('/upload', {
          method: 'POST',
          body: formData
        });

        progressFill.style.width = '100%';

        if (response.ok) {
          const result = await response.json();
          showMessage(\`Successfully uploaded \${result.count} photos!\`, 'success');
          setTimeout(clearPhotos, 2000);
        } else {
          showMessage('Upload failed. Please try again.', 'error');
        }
      } catch (error) {
        showMessage('Upload failed: ' + error.message, 'error');
      } finally {
        progressBar.classList.remove('active');
        progressFill.style.width = '0%';
        uploadBtn.disabled = false;
      }
    }

    function showMessage(text, type) {
      const msg = document.getElementById('message');
      msg.textContent = text;
      msg.className = \`message show \${type}\`;
    }

    function hideMessage() {
      document.getElementById('message').className = 'message';
    }
  </script>
</body>
</html>
`;

interface WebServerConfig {
  onPhotoUpload: (photos: Array<{ uri: string; filename: string; type: 'photo' | 'video' }>) => void;
  onServerStart?: (url: string) => void;
  onServerStop?: () => void;
  onError?: (error: Error) => void;
}

let serverRunning = false;
let serverUrl: string | null = null;

/**
 * Start the web upload server
 */
export async function startWebServer(config: WebServerConfig): Promise<string | null> {
  // Web platform uses different approach (WebRTC or similar)
  if (Platform.OS === 'web') {
    return startWebPlatformServer(config);
  }

  if (Platform.OS !== 'android') {
    config.onError?.(new Error('Web server only supported on Android/Android TV and Web'));
    return null;
  }

  if (serverRunning) {
    return serverUrl;
  }

  try {
    const ipAddress = await getLocalIpAddress();
    if (!ipAddress) {
      throw new Error('Could not determine local IP address');
    }

    // Start HTTP server
    httpBridge.start(SERVER_PORT, 'frame_upload', (request) => {
      handleRequest(request, config);
    });

    serverRunning = true;
    serverUrl = `http://${ipAddress}:${SERVER_PORT}`;
    config.onServerStart?.(serverUrl);

    console.log(`Web server started at ${serverUrl}`);
    return serverUrl;
  } catch (error) {
    serverRunning = false;
    serverUrl = null;
    const err = error instanceof Error ? error : new Error('Failed to start server');
    config.onError?.(err);
    return null;
  }
}

/**
 * Stop the web upload server
 */
export function stopWebServer(config: WebServerConfig): void {
  if (!serverRunning) return;

  try {
    // Only stop httpBridge on native platforms
    if (Platform.OS === 'android') {
      httpBridge.stop();
    }

    serverRunning = false;
    serverUrl = null;
    config.onServerStop?.();
    console.log('Web server stopped');
  } catch (error) {
    console.error('Failed to stop web server:', error);
  }
}

/**
 * Check if server is currently running
 */
export function isServerRunning(): boolean {
  return serverRunning;
}

/**
 * Get the current server URL
 */
export function getServerUrl(): string | null {
  return serverUrl;
}

/**
 * Handle incoming HTTP requests
 */
async function handleRequest(request: any, config: WebServerConfig): Promise<void> {
  const { path, method, postData } = request;

  console.log(`Web server: ${method} ${path}`);

  try {
    if (path === '/' && method === 'GET') {
      // Serve the upload interface
      httpBridge.respond(request.requestId, 200, 'text/html', WEB_UPLOAD_HTML);
    } else if (path === '/upload' && method === 'POST') {
      // Handle photo upload
      await handlePhotoUpload(request, postData, config);
    } else {
      // 404 Not Found
      httpBridge.respond(
        request.requestId,
        404,
        'text/plain',
        'Not Found'
      );
    }
  } catch (error) {
    console.error('Error handling request:', error);
    httpBridge.respond(
      request.requestId,
      500,
      'text/plain',
      'Internal Server Error'
    );
  }
}

/**
 * Handle photo upload from web client
 */
async function handlePhotoUpload(
  request: any,
  postData: any,
  config: WebServerConfig
): Promise<void> {
  try {
    // Parse multipart form data
    // Note: react-native-http-bridge-refurbished should provide parsed data
    // If not, we'd need to parse it manually or use a library

    const photos: Array<{ uri: string; filename: string; type: 'photo' | 'video' }> = [];

    // Process each uploaded file
    if (postData && postData.files) {
      for (const fileData of postData.files) {
        const mediaId = uuidv4();
        const isVideo = fileData.type.startsWith('video/');
        const extension = fileData.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg');

        // Save file to permanent storage
        const tempUri = fileData.uri || fileData.path;
        const permanentUri = await copyMediaToStorage(tempUri, mediaId);

        photos.push({
          uri: permanentUri,
          filename: fileData.name,
          type: isVideo ? 'video' : 'photo'
        });
      }
    }

    // Notify callback
    if (photos.length > 0) {
      config.onPhotoUpload(photos);
    }

    // Send success response
    const response = JSON.stringify({
      success: true,
      count: photos.length,
      message: `Uploaded ${photos.length} photos successfully`
    });

    httpBridge.respond(
      request.requestId,
      200,
      'application/json',
      response
    );
  } catch (error) {
    console.error('Error processing photo upload:', error);

    const errorResponse = JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    });

    httpBridge.respond(
      request.requestId,
      500,
      'application/json',
      errorResponse
    );
  }
}

/**
 * Start web platform server (uses browser APIs instead of HTTP server)
 */
async function startWebPlatformServer(config: WebServerConfig): Promise<string | null> {
  try {
    // For web platform, we create a unique session ID and use the current URL
    const sessionId = Math.random().toString(36).substring(7);
    const baseUrl = window.location.origin;
    const uploadUrl = `${baseUrl}?session=${sessionId}&mode=upload`;

    serverRunning = true;
    serverUrl = uploadUrl;

    // Set up message listener for same-page communication
    if (typeof window !== 'undefined') {
      window.addEventListener('message', (event) => {
        if (event.data.type === 'frame-photo-upload' && event.data.sessionId === sessionId) {
          handleWebPlatformUpload(event.data.photos, config);
        }
      });
    }

    config.onServerStart?.(uploadUrl);
    console.log(`Web platform upload session started: ${uploadUrl}`);
    return uploadUrl;
  } catch (error) {
    serverRunning = false;
    serverUrl = null;
    const err = error instanceof Error ? error : new Error('Failed to start web platform server');
    config.onError?.(err);
    return null;
  }
}

/**
 * Handle photo upload from web platform
 */
async function handleWebPlatformUpload(
  photosData: Array<{ name: string; type: string; dataUrl: string }>,
  config: WebServerConfig
): Promise<void> {
  try {
    const photos: Array<{ uri: string; filename: string; type: 'photo' | 'video' }> = [];

    for (const photoData of photosData) {
      // Convert data URL to blob and save
      const response = await fetch(photoData.dataUrl);
      const blob = await response.blob();

      // Create a temporary URL for the blob
      const tempUrl = URL.createObjectURL(blob);

      const isVideo = photoData.type.startsWith('video/');

      photos.push({
        uri: tempUrl,
        filename: photoData.name,
        type: isVideo ? 'video' : 'photo'
      });
    }

    config.onPhotoUpload(photos);
  } catch (error) {
    console.error('Error handling web platform upload:', error);
  }
}

/**
 * Generate QR code data for accessing the web upload interface
 */
export function generateWebUploadQR(serverUrl: string): string {
  return JSON.stringify({
    type: 'frame-web-upload',
    version: 1,
    url: serverUrl,
    timestamp: Date.now()
  });
}
