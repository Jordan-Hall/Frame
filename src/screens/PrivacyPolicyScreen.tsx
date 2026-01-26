import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Card } from '../components';

export function PrivacyPolicyScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Header title="Privacy Policy" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="shield-checkmark" size={64} color={colors.primary} />
          <Text style={styles.title}>Your Privacy Matters</Text>
          <Text style={styles.lastUpdated}>Last Updated: January 26, 2026</Text>
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Privacy First</Text>
          <Text style={styles.paragraph}>
            Frame is designed with your privacy as the top priority. We believe your photos and
            personal moments belong to you, not us or any third party.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>1. Data Collection</Text>
          <Text style={styles.paragraph}>
            Frame does NOT collect, transmit, or store any of your personal data, photos, or
            information on external servers. Everything stays on your device.
          </Text>
          <Text style={styles.bulletPoint}>• Photos are stored locally on your device</Text>
          <Text style={styles.bulletPoint}>• No analytics or tracking</Text>
          <Text style={styles.bulletPoint}>• No user accounts or registration</Text>
          <Text style={styles.bulletPoint}>• No cloud sync (unless you explicitly enable it)</Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>2. Photo Storage</Text>
          <Text style={styles.paragraph}>
            All photos and videos you add to Frame are stored in your device's local storage:
          </Text>
          <Text style={styles.bulletPoint}>• Photos remain on your device only</Text>
          <Text style={styles.bulletPoint}>• No automatic uploads to any server</Text>
          <Text style={styles.bulletPoint}>• You have full control over your media</Text>
          <Text style={styles.bulletPoint}>
            • Deleted photos are moved to trash for 30 days, then permanently removed
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>3. P2P Connections</Text>
          <Text style={styles.paragraph}>
            When connecting Frame devices on your local network:
          </Text>
          <Text style={styles.bulletPoint}>• Connections are local network only (WiFi)</Text>
          <Text style={styles.bulletPoint}>• End-to-end encryption protects transfers</Text>
          <Text style={styles.bulletPoint}>• No relay servers or cloud intermediaries</Text>
          <Text style={styles.bulletPoint}>
            • Connection requires manual approval by device owner
          </Text>
          <Text style={styles.bulletPoint}>• Invite codes prevent unauthorized access</Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>4. Permissions</Text>
          <Text style={styles.paragraph}>Frame requests the following permissions:</Text>
          <Text style={styles.bulletPoint}>
            • <Text style={styles.bold}>Photos/Media</Text>: To import and display your photos
          </Text>
          <Text style={styles.bulletPoint}>
            • <Text style={styles.bold}>Camera</Text>: For QR code scanning (optional)
          </Text>
          <Text style={styles.bulletPoint}>
            • <Text style={styles.bold}>Network</Text>: For local WiFi connections
          </Text>
          <Text style={styles.bulletPoint}>
            • <Text style={styles.bold}>Biometric</Text>: For app lock feature (optional)
          </Text>
          <Text style={styles.paragraph} style={{ marginTop: SPACING.md }}>
            All permissions are used solely for their stated purpose and can be revoked at any time.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>5. App Lock & Private Album</Text>
          <Text style={styles.paragraph}>
            Frame offers optional security features:
          </Text>
          <Text style={styles.bulletPoint}>
            • PIN or biometric lock stored securely on your device
          </Text>
          <Text style={styles.bulletPoint}>• Private album encrypted with device keys</Text>
          <Text style={styles.bulletPoint}>• No backup of security credentials</Text>
          <Text style={styles.bulletPoint}>
            • If you forget your PIN, you'll need to clear app data
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>6. Third-Party Services</Text>
          <Text style={styles.paragraph}>
            Frame does not integrate with any third-party analytics, advertising, or tracking
            services. Optional features that connect to external services (e.g., Google Photos
            import) require explicit user consent and can be disabled at any time.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>7. Backups</Text>
          <Text style={styles.paragraph}>
            If you choose to create backups:
          </Text>
          <Text style={styles.bulletPoint}>
            • Backups are encrypted and stored locally on your device
          </Text>
          <Text style={styles.bulletPoint}>
            • You control where backup files are stored (local/cloud of your choice)
          </Text>
          <Text style={styles.bulletPoint}>• Backup files are password-protected</Text>
          <Text style={styles.bulletPoint}>
            • We never have access to your backup files
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>8. Children's Privacy</Text>
          <Text style={styles.paragraph}>
            Frame does not knowingly collect any information from children. The app is designed for
            all ages and does not require personal information to use.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>9. Open Source</Text>
          <Text style={styles.paragraph}>
            Frame is open source software. You can review our code, verify our privacy claims, and
            even build the app yourself from source code available on GitHub.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>10. Changes to This Policy</Text>
          <Text style={styles.paragraph}>
            We may update this privacy policy from time to time. Changes will be reflected in the
            "Last Updated" date above. Continued use of the app after changes constitutes acceptance
            of the updated policy.
          </Text>
        </Card>

        <Card style={styles.highlightCard}>
          <View style={styles.highlightHeader}>
            <Ionicons name="heart" size={24} color={colors.heart} />
            <Text style={styles.highlightTitle}>Our Promise</Text>
          </View>
          <Text style={styles.paragraph}>
            Frame is built on the principle that your photos are yours alone. We will never sell,
            share, or monetize your personal data. Your trust is more important to us than any
            business model based on data collection.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Contact</Text>
          <Text style={styles.paragraph}>
            Questions about this privacy policy? Contact us through our GitHub repository or email:
          </Text>
          <Text style={styles.contactEmail}>privacy@frame-app.example</Text>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Frame - Free, Open Source, Privacy-First Photo Frame App
          </Text>
          <Text style={styles.footerText}>Made with ❤️ for your memories</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: SPACING.md,
      paddingBottom: SPACING.xxl,
    },
    header: {
      alignItems: 'center',
      marginBottom: SPACING.xl,
    },
    title: {
      fontSize: FONT_SIZES.xxl,
      fontWeight: '700',
      color: colors.text,
      marginTop: SPACING.md,
      marginBottom: SPACING.xs,
      textAlign: 'center',
    },
    lastUpdated: {
      fontSize: FONT_SIZES.sm,
      color: colors.textSecondary,
      fontStyle: 'italic',
    },
    sectionTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.md,
    },
    paragraph: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 24,
      marginBottom: SPACING.sm,
    },
    bulletPoint: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 24,
      marginLeft: SPACING.sm,
      marginBottom: SPACING.xs,
    },
    bold: {
      fontWeight: '600',
      color: colors.text,
    },
    highlightCard: {
      backgroundColor: `${colors.primary}15`,
      borderColor: colors.primary,
      borderWidth: 1,
    },
    highlightHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.md,
    },
    highlightTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.primary,
    },
    contactEmail: {
      fontSize: FONT_SIZES.md,
      color: colors.primary,
      fontWeight: '500',
      marginTop: SPACING.sm,
    },
    footer: {
      alignItems: 'center',
      paddingVertical: SPACING.xl,
    },
    footerText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: SPACING.xs,
    },
  });
