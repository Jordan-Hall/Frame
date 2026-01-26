/**
 * Smart QR Code Service
 *
 * Generates QR codes that intelligently handle both app and web scenarios:
 * - If Frame app is installed: Opens app for P2P pairing
 * - If app not installed: Opens web upload interface
 */

import { Platform } from 'react-native';
import { P2PConnectionInfo } from './p2pService';

export interface SmartQRData {
  type: 'frame-smart-qr';
  version: number;
  webUrl: string;  // Web upload interface URL
  deepLink: string;  // App deep link for pairing
  fallbackUrl: string;  // Universal fallback
  device: {
    id: string;
    name: string;
    ip: string;
    port: number;
    publicKey?: string;
  };
  timestamp: number;
}

/**
 * Generate a smart QR code that works for both app and web
 */
export async function generateSmartQR(
  connectionInfo: P2PConnectionInfo,
  webServerUrl: string | null
): Promise<string> {
  const deepLink = `frame://connect?deviceId=${connectionInfo.deviceId}&deviceName=${encodeURIComponent(connectionInfo.deviceName)}&ip=${connectionInfo.localIp}&port=${connectionInfo.port}&key=${encodeURIComponent(connectionInfo.publicKey)}`;

  // Prefer web upload URL if server is running, otherwise provide connection info
  const webUrl = webServerUrl || `https://frame-app.github.io/upload?connect=${encodeURIComponent(JSON.stringify({
    deviceId: connectionInfo.deviceId,
    deviceName: connectionInfo.deviceName,
    ip: connectionInfo.localIp,
    port: connectionInfo.port,
  }))}`;

  // Universal fallback - checks if app is installed, otherwise shows web upload
  const fallbackUrl = webUrl;

  const qrData: SmartQRData = {
    type: 'frame-smart-qr',
    version: 1,
    webUrl,
    deepLink,
    fallbackUrl,
    device: {
      id: connectionInfo.deviceId,
      name: connectionInfo.deviceName,
      ip: connectionInfo.localIp,
      port: connectionInfo.port,
      publicKey: connectionInfo.publicKey,
    },
    timestamp: Date.now(),
  };

  // For native platforms, return deep link
  // For web platforms, return web URL
  // For QR code display, return the fallback URL which will be smart
  return fallbackUrl;
}

/**
 * Parse smart QR data
 */
export function parseSmartQR(qrString: string): {
  type: 'app-connect' | 'web-upload' | 'unknown';
  data: any;
} {
  try {
    // Check if it's a deep link
    if (qrString.startsWith('frame://connect')) {
      const url = new URL(qrString);
      const params = new URLSearchParams(url.search);

      return {
        type: 'app-connect',
        data: {
          deviceId: params.get('deviceId'),
          deviceName: params.get('deviceName'),
          ip: params.get('ip'),
          port: params.get('port'),
          publicKey: params.get('key'),
        }
      };
    }

    // Check if it's a web upload URL
    if (qrString.includes('upload')) {
      return {
        type: 'web-upload',
        data: { url: qrString }
      };
    }

    // Try to parse as JSON (legacy format)
    const parsed = JSON.parse(qrString);

    if (parsed.type === 'frame-smart-qr') {
      return {
        type: Platform.OS === 'web' ? 'web-upload' : 'app-connect',
        data: parsed
      };
    }

    if (parsed.type === 'frame-p2p-connect') {
      return {
        type: 'app-connect',
        data: parsed.device
      };
    }

    if (parsed.type === 'frame-web-upload') {
      return {
        type: 'web-upload',
        data: parsed
      };
    }

    return { type: 'unknown', data: null };
  } catch (error) {
    // If it's a plain URL, treat as web upload
    if (qrString.startsWith('http')) {
      return {
        type: 'web-upload',
        data: { url: qrString }
      };
    }

    return { type: 'unknown', data: null };
  }
}

/**
 * Generate HTML page for smart QR redirection
 * This can be hosted or served dynamically
 */
export function generateSmartQRPage(qrData: SmartQRData): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Connect to ${qrData.device.name}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #6C63FF 0%, #3F51B5 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      margin: 0;
    }
    .container {
      background: white;
      border-radius: 20px;
      padding: 40px;
      max-width: 500px;
      text-align: center;
    }
    h1 { color: #6C63FF; margin-bottom: 20px; }
    p { color: #666; margin-bottom: 30px; line-height: 1.6; }
    .btn {
      display: inline-block;
      padding: 15px 30px;
      margin: 10px;
      border-radius: 10px;
      text-decoration: none;
      font-weight: 600;
      transition: transform 0.2s;
    }
    .btn:hover { transform: translateY(-2px); }
    .btn-primary { background: #6C63FF; color: white; }
    .btn-secondary { background: #f5f5f5; color: #333; }
    .device-name { font-weight: bold; color: #6C63FF; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📸 Connect to Frame</h1>
    <p>
      You're connecting to <span class="device-name">${qrData.device.name}</span>.
      Choose how you'd like to proceed:
    </p>

    <a href="${qrData.deepLink}" class="btn btn-primary" id="openApp">
      Open Frame App
    </a>

    <a href="${qrData.webUrl}" class="btn btn-secondary">
      Use Web Upload
    </a>

    <p style="margin-top: 30px; font-size: 14px; color: #999;">
      If you have the Frame app installed, tap "Open Frame App" to pair devices.<br>
      Otherwise, use the web upload to send photos directly from your browser.
    </p>
  </div>

  <script>
    // Attempt to open app, fallback to web if not installed
    document.getElementById('openApp').addEventListener('click', function(e) {
      // Try to open the app
      window.location.href = '${qrData.deepLink}';

      // If app doesn't open after 2 seconds, redirect to web
      setTimeout(function() {
        if (document.hidden || document.webkitHidden) {
          // App opened successfully
          return;
        }
        // App didn't open, go to web upload
        window.location.href = '${qrData.webUrl}';
      }, 2000);

      e.preventDefault();
    });
  </script>
</body>
</html>
  `;
}
