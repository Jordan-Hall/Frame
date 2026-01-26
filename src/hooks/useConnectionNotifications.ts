import { useEffect, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import { useAppStore } from '../store/useAppStore';

/**
 * Hook to monitor pending connections and show approval notifications
 * This should be used in the main app component or root navigator
 */
export function useConnectionNotifications() {
  const { pendingConnections, approveConnection, rejectConnection, appMode } = useAppStore();
  const previousCountRef = useRef(pendingConnections.length);
  const notifiedConnectionsRef = useRef(new Set<string>());

  useEffect(() => {
    // Only show notifications in frame mode
    if (appMode !== 'frame') {
      return;
    }

    // Check for new pending connections
    const newConnections = pendingConnections.filter(
      (conn) => !notifiedConnectionsRef.current.has(conn.id)
    );

    if (newConnections.length > 0) {
      // Show notification for each new connection
      newConnections.forEach((connection) => {
        notifiedConnectionsRef.current.add(connection.id);
        showConnectionApprovalAlert(
          connection,
          approveConnection,
          rejectConnection
        );
      });
    }

    // Clean up notified connections that are no longer pending
    const currentConnectionIds = new Set(pendingConnections.map((c) => c.id));
    const staleIds = Array.from(notifiedConnectionsRef.current).filter(
      (id) => !currentConnectionIds.has(id)
    );
    staleIds.forEach((id) => notifiedConnectionsRef.current.delete(id));

    previousCountRef.current = pendingConnections.length;
  }, [pendingConnections, appMode, approveConnection, rejectConnection]);
}

function showConnectionApprovalAlert(
  connection: { id: string; deviceName: string; deviceId: string; type: string },
  onApprove: (id: string) => void,
  onReject: (id: string) => void
) {
  const deviceType = connection.type === 'wifi' ? 'via WiFi' : 'via Bluetooth';

  Alert.alert(
    'Connection Request',
    `"${connection.deviceName}" wants to connect to your frame ${deviceType}.\n\nDo you want to allow this connection?`,
    [
      {
        text: 'Reject',
        style: 'destructive',
        onPress: () => {
          onReject(connection.id);
          Alert.alert('Rejected', `Connection from "${connection.deviceName}" was rejected.`);
        },
      },
      {
        text: 'Approve',
        onPress: () => {
          onApprove(connection.id);
          Alert.alert(
            'Approved',
            `"${connection.deviceName}" can now send photos to your frame.`
          );
        },
      },
    ],
    { cancelable: false }
  );
}
