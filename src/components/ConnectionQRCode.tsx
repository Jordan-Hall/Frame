import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Card } from './Card';

interface ConnectionQRCodeProps {
  connectionUrl: string;
  deviceName: string;
  ipAddress: string | null;
  port: number;
  requiresInviteCode?: boolean;
  inviteCode?: string;
}

export function ConnectionQRCode({
  connectionUrl,
  deviceName,
  ipAddress,
  port,
  requiresInviteCode = false,
  inviteCode,
}: ConnectionQRCodeProps) {
  const qrData = JSON.stringify({
    type: 'frame-connect',
    url: connectionUrl,
    name: deviceName,
    ip: ipAddress,
    port: port,
    requiresInviteCode: requiresInviteCode,
    inviteCode: requiresInviteCode ? inviteCode : undefined,
  });

  return (
    <Card style={styles.container}>
      <Text style={styles.title}>Connect to this Frame</Text>
      <Text style={styles.subtitle}>
        Scan this QR code with another device running Frame
      </Text>

      <View style={styles.qrContainer}>
        <QRCode
          value={qrData}
          size={200}
          backgroundColor={COLORS.text}
          color={COLORS.background}
        />
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.label}>Device Name</Text>
        <Text style={styles.value}>{deviceName}</Text>

        <Text style={styles.label}>Network Address</Text>
        <Text style={styles.value}>
          {ipAddress ? `${ipAddress}:${port}` : 'Not available'}
        </Text>
      </View>

      <Text style={styles.hint}>
        Or manually enter the address in the other device
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  qrContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.text,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.lg,
  },
  infoContainer: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
  },
  value: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.text,
    fontWeight: '600',
  },
  hint: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
