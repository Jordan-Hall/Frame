import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PendingConnection } from '../types';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Button } from './Button';
import { Card } from './Card';

interface ConnectionRequestProps {
  connection: PendingConnection;
  onApprove: () => void;
  onReject: () => void;
}

export function ConnectionRequest({
  connection,
  onApprove,
  onReject,
}: ConnectionRequestProps) {
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons
            name={connection.type === 'wifi' ? 'wifi' : 'bluetooth'}
            size={24}
            color={COLORS.primary}
          />
        </View>
        <View style={styles.info}>
          <Text style={styles.deviceName}>{connection.deviceName}</Text>
          <Text style={styles.connectionType}>
            {connection.type === 'wifi' ? 'WiFi' : 'Bluetooth'} connection request
          </Text>
          <Text style={styles.timestamp}>
            Requested at {formatTime(connection.requestedAt)}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="Reject"
          onPress={onReject}
          variant="outline"
          size="small"
          style={styles.button}
        />
        <Button
          title="Approve"
          onPress={onApprove}
          variant="primary"
          size="small"
          style={styles.button}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  info: {
    flex: 1,
  },
  deviceName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  connectionType: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  timestamp: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
  },
  button: {
    minWidth: 100,
  },
});
