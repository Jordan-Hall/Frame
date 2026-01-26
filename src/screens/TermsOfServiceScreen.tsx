import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING, FONT_SIZES } from '../constants';
import { Header, Card } from '../components';

export function TermsOfServiceScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Header title="Terms of Service" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="document-text" size={64} color={colors.primary} />
          <Text style={styles.title}>Terms of Service</Text>
          <Text style={styles.lastUpdated}>Last Updated: January 26, 2026</Text>
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Agreement to Terms</Text>
          <Text style={styles.paragraph}>
            By using Frame, you agree to these Terms of Service. If you don't agree, please don't
            use the app.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>1. License & Usage</Text>
          <Text style={styles.paragraph}>
            Frame is free, open-source software licensed under the MIT License:
          </Text>
          <Text style={styles.bulletPoint}>• You can use Frame for free, forever</Text>
          <Text style={styles.bulletPoint}>
            • You can modify and distribute the source code
          </Text>
          <Text style={styles.bulletPoint}>• No warranties or guarantees are provided</Text>
          <Text style={styles.bulletPoint}>• You use the app at your own risk</Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>2. User Responsibilities</Text>
          <Text style={styles.paragraph}>You are responsible for:</Text>
          <Text style={styles.bulletPoint}>
            • Backing up your photos (we don't have access to them)
          </Text>
          <Text style={styles.bulletPoint}>
            • Securing your device and app lock PIN/password
          </Text>
          <Text style={styles.bulletPoint}>
            • Complying with local laws regarding content and privacy
          </Text>
          <Text style={styles.bulletPoint}>
            • Not using Frame for illegal or harmful purposes
          </Text>
          <Text style={styles.bulletPoint}>
            • Respecting copyrights of photos you import
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>3. Content Ownership</Text>
          <Text style={styles.paragraph}>
            You retain all rights to your photos and content. Frame does not claim any ownership of
            your media. We do not have access to, store, or transmit your content to any servers.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>4. Privacy & Data</Text>
          <Text style={styles.paragraph}>
            Frame is designed to be privacy-first:
          </Text>
          <Text style={styles.bulletPoint}>
            • All data is stored locally on your device
          </Text>
          <Text style={styles.bulletPoint}>• We don't collect analytics or personal data</Text>
          <Text style={styles.bulletPoint}>• No user accounts or registration required</Text>
          <Text style={styles.bulletPoint}>
            • Optional features are clearly labeled and require consent
          </Text>
          <Text style={styles.paragraph} style={{ marginTop: SPACING.md }}>
            See our Privacy Policy for complete details.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>5. Network Features</Text>
          <Text style={styles.paragraph}>
            When using P2P connections or web upload features:
          </Text>
          <Text style={styles.bulletPoint}>
            • You are responsible for securing your local network
          </Text>
          <Text style={styles.bulletPoint}>• Invite codes should be kept private</Text>
          <Text style={styles.bulletPoint}>
            • Only connect with trusted devices and people
          </Text>
          <Text style={styles.bulletPoint}>
            • You control who can connect to your Frame
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>6. Disclaimer of Warranties</Text>
          <Text style={styles.paragraph}>
            Frame is provided "AS IS" without any warranties:
          </Text>
          <Text style={styles.bulletPoint}>
            • We don't guarantee the app will be error-free
          </Text>
          <Text style={styles.bulletPoint}>
            • We're not liable for data loss (back up your photos!)
          </Text>
          <Text style={styles.bulletPoint}>
            • Use at your own risk - we can't be held liable for damages
          </Text>
          <Text style={styles.bulletPoint}>
            • Open source means the community can contribute, but quality varies
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>7. Limitation of Liability</Text>
          <Text style={styles.paragraph}>
            To the fullest extent permitted by law:
          </Text>
          <Text style={styles.bulletPoint}>
            • We're not liable for any damages from using Frame
          </Text>
          <Text style={styles.bulletPoint}>
            • We're not responsible for data loss or corruption
          </Text>
          <Text style={styles.bulletPoint}>
            • We're not liable for security breaches or unauthorized access
          </Text>
          <Text style={styles.bulletPoint}>
            • Maximum liability is limited to the amount you paid (which is $0)
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>8. Age Requirements</Text>
          <Text style={styles.paragraph}>
            Frame can be used by all ages. If you're under 13, please use the app with parental
            supervision. Parents are responsible for monitoring their children's use of the app.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>9. Modifications</Text>
          <Text style={styles.paragraph}>
            We may update these terms at any time. Changes will be reflected in the "Last Updated"
            date. Continued use after changes means you accept the new terms.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>10. Third-Party Content</Text>
          <Text style={styles.paragraph}>
            If you import photos from third-party services (Google Photos, etc.):
          </Text>
          <Text style={styles.bulletPoint}>
            • Those services have their own terms and privacy policies
          </Text>
          <Text style={styles.bulletPoint}>
            • You're responsible for complying with their terms
          </Text>
          <Text style={styles.bulletPoint}>
            • We're not affiliated with or responsible for third-party services
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>11. Termination</Text>
          <Text style={styles.paragraph}>
            You can stop using Frame at any time by uninstalling the app. Your data remains on your
            device until you manually delete it.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>12. Open Source</Text>
          <Text style={styles.paragraph}>
            Frame is open source (MIT License). You can:
          </Text>
          <Text style={styles.bulletPoint}>
            • View the source code on GitHub
          </Text>
          <Text style={styles.bulletPoint}>
            • Fork and modify the code
          </Text>
          <Text style={styles.bulletPoint}>
            • Contribute improvements
          </Text>
          <Text style={styles.bulletPoint}>
            • Report bugs and request features
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>13. Governing Law</Text>
          <Text style={styles.paragraph}>
            These terms are governed by the laws of your jurisdiction. Any disputes will be resolved
            in the appropriate courts of your location.
          </Text>
        </Card>

        <Card style={styles.highlightCard}>
          <View style={styles.highlightHeader}>
            <Ionicons name="code-slash" size={24} color={colors.primary} />
            <Text style={styles.highlightTitle}>Open Source Spirit</Text>
          </View>
          <Text style={styles.paragraph}>
            Frame is built by the community, for the community. We believe in transparency, privacy,
            and giving users full control. Join us on GitHub to contribute or just say hi!
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Contact</Text>
          <Text style={styles.paragraph}>
            Questions about these terms? Reach out via:
          </Text>
          <Text style={styles.contactEmail}>GitHub: github.com/frame-app/frame</Text>
          <Text style={styles.contactEmail}>Email: legal@frame-app.example</Text>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By using Frame, you agree to these Terms of Service
          </Text>
          <Text style={styles.footerText}>and our Privacy Policy</Text>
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
