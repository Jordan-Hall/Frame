import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Card } from '../components';

interface GuideSection {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  content: string[];
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    icon: 'rocket-outline',
    content: [
      '**Welcome to Frame!** Your privacy-first photo frame app.',
      '',
      'Frame lets you display photos on any device - phone, tablet, or TV - without sending your data to the cloud.',
      '',
      '**First Steps:**',
      '1. Choose your device mode (Frame or Controller)',
      '2. Create your first album',
      '3. Add some photos',
      '4. Start a slideshow!',
      '',
      'That\'s it! You\'re ready to enjoy your memories.',
    ],
  },
  {
    id: 'modes',
    title: 'Device Modes',
    icon: 'swap-horizontal-outline',
    content: [
      'Frame has two modes to fit your needs:',
      '',
      '**Frame Mode**',
      'Use this on tablets, TVs, or dedicated display devices.',
      '• Displays slideshows',
      '• Receives photos from other devices',
      '• Shows QR code for others to connect',
      '• Perfect for family room, kitchen, or office',
      '',
      '**Controller Mode**',
      'Use this on your phone.',
      '• Sends photos to Frame devices',
      '• Manages remote frames',
      '• Quick photo sharing',
      '',
      'Switch modes anytime in the Connect tab.',
    ],
  },
  {
    id: 'albums',
    title: 'Managing Albums',
    icon: 'albums-outline',
    content: [
      'Organize photos into albums:',
      '',
      '**Creating Albums**',
      '1. Go to Albums tab',
      '2. Tap the + button',
      '3. Name your album',
      '4. Choose a cover photo',
      '',
      '**Adding Photos**',
      '• Import from device gallery',
      '• Receive from other devices',
      '• Use web upload feature',
      '',
      '**Smart Albums**',
      'Automatic albums that organize photos:',
      '• Favorites - All photos you\'ve favorited',
      '• Recent - Photos added in last 30 days',
      '• Videos - All video files',
      '• Received - Photos from other devices',
      '',
      '**Album Actions**',
      '• Rename, delete, or hide albums',
      '• Move photos between albums',
      '• Set album cover photo',
      '• Move albums to trash (30-day recovery)',
    ],
  },
  {
    id: 'slideshow',
    title: 'Slideshow Features',
    icon: 'play-circle-outline',
    content: [
      'Make the most of your photo displays:',
      '',
      '**Starting Slideshows**',
      '• Open an album and tap Play',
      '• Tap any photo to view and swipe',
      '• Auto-advances based on settings',
      '',
      '**Slideshow Controls**',
      '• Tap screen to show/hide controls',
      '• Swipe to navigate photos',
      '• Pinch to zoom',
      '• Double-tap to zoom in/out',
      '',
      '**Customization**',
      'Settings > Slideshow:',
      '• Display duration (3s - 60s)',
      '• Transition effects',
      '• Shuffle and loop options',
      '• Show captions',
      '• Ken Burns effect (pan & zoom)',
      '',
      '**Overlays**',
      '• Clock display (12h/24h)',
      '• Weather information',
      '• Photo captions',
      '• Reactions/emojis',
      '',
      '**Live Messages**',
      'During slideshow, show QR code for others to send messages that appear on screen with text-to-speech!',
    ],
  },
  {
    id: 'connections',
    title: 'Connecting Devices',
    icon: 'link-outline',
    content: [
      'Share photos between Frame devices:',
      '',
      '**Requirements**',
      '• Both devices on same WiFi network',
      '• One in Frame Mode, one in Controller Mode',
      '• Invite code for security',
      '',
      '**Connection Methods**',
      '',
      '**1. QR Code (Easiest)**',
      '• Frame device: Connect tab > Show QR code',
      '• Controller: Tap "Scan QR Code"',
      '• Enter invite code if prompted',
      '• Frame owner approves connection',
      '',
      '**2. Invite Code**',
      '• Get code from Frame (Settings > Invite Code)',
      '• Controller: "Enter Invite Code"',
      '• Type the 8-character code',
      '• Wait for approval',
      '',
      '**3. Manual IP Address**',
      '• Find Frame\'s IP (Connect tab)',
      '• Controller: Enter IP:PORT manually',
      '• Complete connection',
      '',
      '**Security**',
      '• All connections require approval',
      '• End-to-end encryption',
      '• Invite codes prevent unauthorized access',
      '• Regenerate codes anytime',
    ],
  },
  {
    id: 'photo-management',
    title: 'Photo Management',
    icon: 'images-outline',
    content: [
      'Organize and enhance your photos:',
      '',
      '**Editing Photos**',
      '• Crop to square',
      '• Rotate 90° increments',
      '• Flip horizontal',
      '• Add/edit captions',
      '• Edit filename and date',
      '',
      '**Organizing**',
      '• Mark favorites (heart icon)',
      '• Hide photos (keeps in album but hidden)',
      '• Add reactions/emojis',
      '• Move between albums',
      '• Bulk operations (select multiple)',
      '',
      '**Searching**',
      '• Search across all albums',
      '• Find by filename or caption',
      '• Filter by favorites, videos, etc.',
      '',
      '**Trash System**',
      '• Deleted photos go to trash',
      '• 30-day recovery window',
      '• Restore anytime within 30 days',
      '• Auto-delete after 30 days',
      '• Empty trash manually',
      '',
      '**Hidden Photos**',
      '• Hide sensitive photos',
      '• Not shown in slideshows',
      '• View in Settings > Hidden Photos',
      '• Unhide anytime',
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy & Security',
    icon: 'shield-checkmark-outline',
    content: [
      'Frame is designed privacy-first:',
      '',
      '**Local Storage**',
      '• All photos stored on your device only',
      '• No cloud uploads or external servers',
      '• You control your data completely',
      '',
      '**App Lock**',
      'Settings > Privacy > App Lock:',
      '• PIN or biometric authentication',
      '• Protects app access',
      '• Configured per device',
      '',
      '**Private Album**',
      'Settings > Privacy > Private Album:',
      '• Encrypted secure album',
      '• Requires authentication to access',
      '• Photos encrypted on device',
      '• Not visible in regular albums',
      '',
      '**Backups**',
      'Settings > Privacy > Backup & Restore:',
      '• Create encrypted backups',
      '• Password-protected',
      '• Stored locally (your choice where)',
      '• Restore anytime',
      '',
      '**Connection Security**',
      '• End-to-end encryption for transfers',
      '• Invite codes required',
      '• Manual approval required',
      '• Local network only (no internet relay)',
      '',
      '**Data Privacy**',
      '• No analytics or tracking',
      '• No user accounts',
      '• Open source - verify the code',
      '• EXIF metadata can be stripped',
    ],
  },
  {
    id: 'web-upload',
    title: 'Web Upload',
    icon: 'globe-outline',
    content: [
      'Let others upload photos via web browser:',
      '',
      '**Setup**',
      '1. Settings > Connections > Web Upload',
      '2. Start the web server',
      '3. Share the QR code or URL',
      '',
      '**How It Works**',
      '• Frame starts a local web server',
      '• Others scan QR or enter URL',
      '• Upload photos from any browser',
      '• Photos appear in received album',
      '',
      '**Security**',
      '• Local network only',
      '• Optional password protection',
      '• Stop server anytime',
      '• You control who has access',
      '',
      '**Perfect For:**',
      '• Party guests uploading photos',
      '• Family events',
      '• Quick transfers from computers',
      '• No app installation needed',
    ],
  },
  {
    id: 'storage',
    title: 'Storage Management',
    icon: 'server-outline',
    content: [
      'Keep your storage under control:',
      '',
      '**Storage Analytics**',
      'Settings > Storage Analytics:',
      '• See detailed storage breakdown',
      '• Photos by album size',
      '• Videos vs photos comparison',
      '• Identify large files',
      '',
      '**Automatic Cleanup**',
      'Configure cleanup rules:',
      '• Delete trash after X days (default: 30)',
      '• Remove old hidden photos',
      '• Enforce storage limits',
      '• Delete oldest non-favorites first',
      '',
      '**Manual Management**',
      '• Empty trash',
      '• Delete old albums',
      '• Remove hidden photos',
      '• Clear cache',
      '',
      '**Tips**',
      '• Regularly empty trash',
      '• Remove duplicate photos',
      '• Delete unused albums',
      '• Check storage analytics monthly',
    ],
  },
  {
    id: 'settings',
    title: 'Settings & Customization',
    icon: 'settings-outline',
    content: [
      'Personalize your Frame experience:',
      '',
      '**Themes**',
      'Settings > Frame Profile > Theme:',
      '• 6 built-in themes',
      '• Custom color options',
      '• Dark themes for nighttime viewing',
      '',
      '**Display Settings**',
      'Settings > Display Settings:',
      '• Photo fit mode',
      '• Ken Burns effect',
      '• Caption position and size',
      '• Clock format (12h/24h)',
      '• Weather units',
      '• Brightness',
      '',
      '**Slideshow Timing**',
      '• Display duration per photo',
      '• Transition duration',
      '• Auto-hide overlay timeout',
      '',
      '**Gestures**',
      'Settings > Gesture Controls:',
      '• Customize swipe actions',
      '• Double-tap behavior',
      '• Long press actions',
      '',
      '**Schedule**',
      'Settings > Schedule:',
      '• Auto sleep/wake times',
      '• Daily schedule',
      '• Energy saving mode',
      '',
      '**Notifications**',
      '• New photo notifications',
      '• Reaction notifications',
      '• Sound effects',
      '• Haptic feedback',
    ],
  },
  {
    id: 'tips',
    title: 'Tips & Tricks',
    icon: 'bulb-outline',
    content: [
      'Get the most out of Frame:',
      '',
      '**Pro Tips**',
      '• Use portrait mode on tablets for vertical frames',
      '• Create seasonal albums (holidays, summer, etc.)',
      '• Use favorites for your best photos',
      '• Set up automatic cleanup to manage storage',
      '• Enable haptic feedback for better interaction',
      '',
      '**Performance**',
      '• Restart slideshow if playback stutters',
      '• Reduce photo resolution for faster loading',
      '• Close other apps on resource-limited devices',
      '• Use WiFi for best connection speeds',
      '',
      '**Creative Uses**',
      '• Digital art gallery',
      '• Recipe slideshow in kitchen',
      '• Motivational quotes display',
      '• Pet photo frame',
      '• Office team photos',
      '• Event countdown with photos',
      '',
      '**Accessibility**',
      '• Large text mode available',
      '• High contrast themes',
      '• Voice-over support',
      '• Simple navigation',
      '',
      '**Backup Strategy**',
      '• Create weekly backups',
      '• Store backups in multiple locations',
      '• Test restore periodically',
      '• Document your backup password securely',
    ],
  },
];

export function UserGuideScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const renderContent = (content: string[]) => {
    return content.map((line, index) => {
      if (line === '') {
        return <View key={index} style={{ height: SPACING.sm }} />;
      }

      if (line.startsWith('**') && line.endsWith('**')) {
        const text = line.slice(2, -2);
        return (
          <Text key={index} style={styles.boldText}>
            {text}
          </Text>
        );
      }

      if (line.startsWith('• ')) {
        return (
          <Text key={index} style={styles.bulletText}>
            {line}
          </Text>
        );
      }

      return (
        <Text key={index} style={styles.contentText}>
          {line}
        </Text>
      );
    });
  };

  return (
    <View style={styles.container}>
      <Header title="User Guide" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="book" size={64} color={colors.primary} />
          <Text style={styles.title}>Frame User Guide</Text>
          <Text style={styles.subtitle}>
            Everything you need to know about using Frame
          </Text>
        </View>

        {GUIDE_SECTIONS.map((section) => {
          const isExpanded = expandedId === section.id;

          return (
            <Card key={section.id} style={styles.sectionCard}>
              <TouchableOpacity
                onPress={() => toggleSection(section.id)}
                style={styles.sectionHeader}
                activeOpacity={0.7}
              >
                <View style={styles.sectionTitleRow}>
                  <Ionicons name={section.icon} size={24} color={colors.primary} />
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={24}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>

              {isExpanded && (
                <View style={styles.sectionContent}>
                  {renderContent(section.content)}
                </View>
              )}
            </Card>
          );
        })}

        <Card style={styles.helpCard}>
          <View style={styles.helpHeader}>
            <Ionicons name="help-circle" size={24} color={colors.primary} />
            <Text style={styles.helpTitle}>Need More Help?</Text>
          </View>
          <Text style={styles.helpText}>
            Check out the FAQ section for common questions, or visit our GitHub repository for
            community support and bug reporting.
          </Text>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Frame v1.0.0 - Free & Open Source</Text>
          <Text style={styles.footerText}>Made with ❤️ by the Frame community</Text>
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
    subtitle: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    sectionCard: {
      marginBottom: SPACING.sm,
      padding: 0,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: SPACING.md,
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      flex: 1,
    },
    sectionTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
    },
    sectionContent: {
      paddingHorizontal: SPACING.md,
      paddingBottom: SPACING.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: SPACING.md,
    },
    contentText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 22,
      marginBottom: SPACING.xs,
    },
    boldText: {
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
      marginBottom: SPACING.xs,
      marginTop: SPACING.xs,
    },
    bulletText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 22,
      marginLeft: SPACING.sm,
      marginBottom: SPACING.xs,
    },
    helpCard: {
      backgroundColor: `${colors.primary}10`,
      borderColor: colors.primary,
      borderWidth: 1,
    },
    helpHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.sm,
    },
    helpTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
    },
    helpText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    footer: {
      alignItems: 'center',
      paddingVertical: SPACING.xl,
    },
    footerText: {
      fontSize: FONT_SIZES.sm,
      color: colors.textMuted,
      marginBottom: SPACING.xs,
    },
  });
