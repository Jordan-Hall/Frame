import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants';
import { Header, Card } from '../components';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: '1',
    category: 'Getting Started',
    question: 'How do I add photos to Frame?',
    answer:
      'There are several ways to add photos:\n\n1. Import from your device gallery (Albums tab > + button)\n2. Connect to another device and receive photos via P2P\n3. Use the web upload feature (Settings > Web Upload)\n4. Scan a QR code from another Frame device\n\nAll photos are stored locally on your device for privacy.',
  },
  {
    id: '2',
    category: 'Getting Started',
    question: 'What is the difference between Frame Mode and Controller Mode?',
    answer:
      'Frame Mode: Your device displays slideshows and receives photos from others. Use this on tablets or TVs.\n\nController Mode: Your device sends photos to Frame devices. Use this on your phone to share photos with family frames.\n\nYou can switch modes anytime in the Connect tab.',
  },
  {
    id: '3',
    category: 'Connections',
    question: 'How do I connect two Frame devices?',
    answer:
      'To connect devices on the same WiFi network:\n\n1. Set one device to Frame Mode\n2. Set the other to Controller Mode\n3. On the Frame device, show the QR code (Connect tab)\n4. On the Controller, tap "Scan QR Code"\n5. Scan the Frame\'s QR code\n6. Enter the invite code if prompted\n7. The Frame owner approves the connection\n\nBoth devices must be on the same local network.',
  },
  {
    id: '4',
    category: 'Connections',
    question: 'What is an invite code and where do I find it?',
    answer:
      'An invite code is an 8-character security code (e.g., ABCD-1234) required to connect to a Frame device.\n\nTo find your Frame\'s invite code:\n• Go to Settings > Connections > Invite Code\n\nShare this code with people you want to allow to send photos to your Frame. You can regenerate it anytime for security.',
  },
  {
    id: '5',
    category: 'Privacy',
    question: 'Where are my photos stored?',
    answer:
      'All photos are stored locally on your device in the app\'s private storage. They are NOT uploaded to any cloud service or external servers.\n\nYour photos remain on your device only, ensuring complete privacy. You control all data.',
  },
  {
    id: '6',
    category: 'Privacy',
    question: 'Is Frame secure? How is my data protected?',
    answer:
      'Yes! Frame is built with privacy-first principles:\n\n• All data stored locally on your device\n• No cloud uploads or external servers\n• P2P connections use end-to-end encryption\n• Optional biometric/PIN lock\n• Private album with encryption\n• Open source code for transparency\n\nYou have full control over your data.',
  },
  {
    id: '7',
    category: 'Albums',
    question: 'How do I organize photos into albums?',
    answer:
      'Create albums to organize your photos:\n\n1. Go to Albums tab\n2. Tap the + button\n3. Name your album\n4. Add photos by tapping "Add Photos"\n5. Select photos from your gallery\n\nYou can also use Smart Albums that auto-organize by favorites, recents, or received photos.',
  },
  {
    id: '8',
    category: 'Albums',
    question: 'What happens to deleted photos?',
    answer:
      'Deleted photos go to the Trash for 30 days:\n\n• You can restore them within 30 days\n• After 30 days, they\'re permanently deleted\n• Empty the trash manually to delete immediately\n\nAccess trash from Settings > Storage > Trash.',
  },
  {
    id: '9',
    category: 'Slideshow',
    question: 'How do I start a slideshow?',
    answer:
      'To start a slideshow:\n\n1. Open an album\n2. Tap the play button at the top\n3. Or tap any photo and swipe to navigate\n\nCustomize slideshow settings:\n• Display duration per photo\n• Transition effects\n• Show captions, clock, weather\n• Enable shuffle and loop\n\nSettings > Slideshow for all options.',
  },
  {
    id: '10',
    category: 'Slideshow',
    question: 'Can I send live messages to a slideshow?',
    answer:
      'Yes! Live messages appear as overlays during slideshows:\n\n1. On the Frame, start a slideshow\n2. Show the message QR code (tap screen, then QR icon)\n3. Others scan the QR code with their phone browser\n4. They type a message\n5. Message appears on the slideshow with text-to-speech\n\nPerfect for birthdays, events, or leaving notes!',
  },
  {
    id: '11',
    category: 'Features',
    question: 'What is the Private Album?',
    answer:
      'The Private Album is a secure, encrypted album for sensitive photos:\n\n• Protected by PIN or biometric authentication\n• Photos are encrypted on your device\n• Not visible in regular albums\n• Access via Settings > Privacy > Private Album\n\nUse it for photos you want to keep extra secure.',
  },
  {
    id: '12',
    category: 'Features',
    question: 'How do I edit photos?',
    answer:
      'Frame includes basic photo editing:\n\n1. Open a photo in an album\n2. Tap the "Edit" button\n3. Available tools:\n   • Crop (square crop)\n   • Rotate (90° increments)\n   • Flip horizontal\n   • Filters (coming soon)\n\nEdits create a new version; originals are preserved.',
  },
  {
    id: '13',
    category: 'Features',
    question: 'Can I backup my photos?',
    answer:
      'Yes! Frame offers encrypted local backups:\n\n1. Go to Settings > Privacy > Backup & Restore\n2. Tap "Create Backup"\n3. Choose a password\n4. Save the backup file\n\nBackups are encrypted and can be restored later. Store backup files in a safe location (cloud storage of your choice, external drive, etc.).',
  },
  {
    id: '14',
    category: 'Troubleshooting',
    question: 'Why can\'t I connect to another device?',
    answer:
      'Check these common issues:\n\n• Both devices on same WiFi network?\n• Frame device in Frame Mode?\n• Controller device in Controller Mode?\n• Invite code correct? (8 characters)\n• Frame owner approved connection?\n• Network firewall blocking ports?\n\nTry refreshing network status or restarting both devices.',
  },
  {
    id: '15',
    category: 'Troubleshooting',
    question: 'The app is using too much storage. What can I do?',
    answer:
      'To free up storage:\n\n1. Empty the trash (Settings > Storage > Trash)\n2. Delete hidden photos you no longer need\n3. Delete old albums\n4. Enable auto-cleanup (Settings > Storage)\n5. Check Storage Analytics to see what\'s using space\n\nYou can also set automatic cleanup rules to maintain a storage limit.',
  },
  {
    id: '16',
    category: 'Troubleshooting',
    question: 'How do I reset the app?',
    answer:
      'To reset Frame completely:\n\n1. Backup important photos first!\n2. Go to Settings\n3. Scroll to Danger Zone\n4. Tap "Clear All Data"\n5. Confirm the action\n\nThis deletes all photos, albums, and settings. Cannot be undone!',
  },
  {
    id: '17',
    category: 'Technical',
    question: 'What devices does Frame support?',
    answer:
      'Frame supports:\n\n• Android phones and tablets (Android 10+)\n• Android TV devices\n• iOS devices (iPhone, iPad - iOS 14+)\n• Web browsers (limited features)\n\nWorks best on tablets and TVs for display mode.',
  },
  {
    id: '18',
    category: 'Technical',
    question: 'Is Frame open source?',
    answer:
      'Yes! Frame is 100% open source under the MIT License:\n\n• View code on GitHub\n• Contribute improvements\n• Report bugs\n• Request features\n• Fork and customize\n\nWe believe in transparency and community-driven development.',
  },
];

export function FAQScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const categories = Array.from(new Set(FAQ_DATA.map((item) => item.category)));

  const toggleItem = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <View style={styles.container}>
      <Header title="FAQ" onBackPress={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="help-circle" size={64} color={colors.primary} />
          <Text style={styles.title}>Frequently Asked Questions</Text>
          <Text style={styles.subtitle}>
            Find answers to common questions about Frame
          </Text>
        </View>

        {categories.map((category) => {
          const categoryItems = FAQ_DATA.filter((item) => item.category === category);

          return (
            <View key={category} style={styles.categorySection}>
              <Text style={styles.categoryTitle}>{category}</Text>

              {categoryItems.map((item) => {
                const isExpanded = expandedId === item.id;

                return (
                  <Card key={item.id} style={styles.faqCard}>
                    <TouchableOpacity
                      onPress={() => toggleItem(item.id)}
                      style={styles.questionHeader}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.questionText}>{item.question}</Text>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={24}
                        color={colors.primary}
                      />
                    </TouchableOpacity>

                    {isExpanded && (
                      <View style={styles.answerContainer}>
                        <Text style={styles.answerText}>{item.answer}</Text>
                      </View>
                    )}
                  </Card>
                );
              })}
            </View>
          );
        })}

        <Card style={styles.contactCard}>
          <View style={styles.contactHeader}>
            <Ionicons name="chatbubbles" size={24} color={colors.primary} />
            <Text style={styles.contactTitle}>Still have questions?</Text>
          </View>
          <Text style={styles.contactText}>
            Can't find what you're looking for? Reach out to the community on GitHub or check the
            User Guide for more detailed information.
          </Text>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Frame - Free & Open Source</Text>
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
    categorySection: {
      marginBottom: SPACING.lg,
    },
    categoryTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.primary,
      marginBottom: SPACING.md,
      marginLeft: SPACING.xs,
    },
    faqCard: {
      marginBottom: SPACING.sm,
      padding: 0,
    },
    questionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: SPACING.md,
    },
    questionText: {
      flex: 1,
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
      color: colors.text,
      marginRight: SPACING.sm,
    },
    answerContainer: {
      paddingHorizontal: SPACING.md,
      paddingBottom: SPACING.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: SPACING.md,
    },
    answerText: {
      fontSize: FONT_SIZES.md,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    contactCard: {
      backgroundColor: `${colors.primary}10`,
      borderColor: colors.primary,
      borderWidth: 1,
    },
    contactHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginBottom: SPACING.sm,
    },
    contactTitle: {
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
      color: colors.text,
    },
    contactText: {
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
    },
  });
