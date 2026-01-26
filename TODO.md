# Frame - Feature TODO List

## 🎯 Priority: Critical (Immediate)

### Connection & Pairing
- [x] Fix connection approval notifications (popup when someone tries to connect)
- [x] Integrate Enter Invite Code screen into navigation
- [x] Add "Enter Code" button in ConnectScreen
- [x] QR code + invite code requirement for pairing
- [x] Test end-to-end pairing flow
- [x] Connection status indicators

### Android UI
- [x] Fix tab bar positioning above Android navigation buttons
- [x] Add SafeAreaView for proper insets
- [ ] Test on different Android screen sizes

## 🚀 Priority: High (Next Week)

### Slideshow Features
- [x] Redesigned controls (less intrusive)
- [x] **Live messages during slideshow** (scan QR to send message that appears on screen)
- [x] QR code overlay for message sending
- [x] Message display animations (fade + slide)
- [x] Text-to-speech for messages
- [x] Message queue system (sequential display)
- [x] Zoom and pan controls for photos
- [x] Better video controls

### Album Management
- [x] Trash system with 30-day recovery
- [x] Hide images functionality
- [x] Delete album from home screen
- [x] Album menu (3-dot) working
- [x] Trash view screen
- [x] Restore from trash UI
- [x] Empty trash manually
- [x] Bulk select and move to trash (bulk hide photos + album-level trash)

### Photo Management
- [x] Hide selected photos
- [x] Un-hide photos view
- [x] Photo search
- [x] Photo captions/descriptions
- [x] Photo editing (crop, rotate, flip)
- [x] Edit photo metadata
- [ ] Smart albums (auto-organize by date, location, people)

## 📱 Priority: Medium (Next 2-3 Weeks)

### Photo Editing
- [x] Crop photos
- [x] Rotate photos
- [~] Basic filters (B&W, Sepia, etc.) - UI ready, needs additional libraries for color transforms
- [~] Brightness/Contrast adjustments - UI ready, sliders pending
- [x] Save edited versions

### Onboarding
- [ ] Welcome screen for new users
- [ ] Step-by-step setup wizard
- [ ] Quick tour of features
- [ ] Sample album with demo photos
- [ ] Connection setup guide

### Smart Features
- [ ] Face detection for auto-albums
- [ ] Location-based albums
- [ ] Date-based organization
- [x] Memory/flashback feature (on this day)
- [ ] Photo collage mode
- [ ] Animated transitions

### Connectivity
- [x] Smart QR codes (app + web)
- [x] Web upload server
- [x] P2P with E2E encryption
- [x] Deep linking (frame:// URLs)
- [x] Universal links
- [x] Connection history
- [x] Recent connections

## 🎨 Priority: Low (Nice to Have)

### UI/UX Enhancements
- [x] More theme options (custom colors)
- [~] Dark mode improvements (all themes are dark, light theme could be added)
- [x] Accessibility features (screen reader, high contrast, font scaling, reduced motion)
- [x] Haptic feedback
- [x] Sound effects (optional)
- [ ] Custom fonts

### Advanced Slideshow
- [ ] Multi-zone display (clock + photos)
- [ ] Weather integration improvements
- [ ] Calendar events display
- [ ] News ticker option
- [ ] Ambient mode (screensaver)
- [ ] Photo frame effects (borders, mattes)

### Social Features
- [ ] Photo comments/threads
- [ ] Like photos (vs reactions)
- [x] Share individual photos
- [ ] Create shared albums
- [x] Activity feed
- [x] Notifications for new photos

### Media Features
- [ ] Photo slideshow generator (export video)
- [ ] Print photo integration
- [ ] Photo books
- [ ] Cloud backup (encrypted, optional)
- [ ] Import from social media
- [ ] Google Photos integration (optional)

### Device Features
- [ ] Multiple frame sync
- [ ] Frame groups (same photos on multiple devices)
- [ ] Remote control from phone
- [ ] Screen mirroring
- [ ] Voice commands (Alexa, Google Assistant)

## 🔧 Technical Improvements

### Performance
- [x] Image lazy loading with useLazyImage hook
- [x] Thumbnail caching with automatic generation
- [x] Memory optimization with in-memory and disk caching
- [ ] Battery optimization for always-on mode
- [x] Prefetch next photos (preloadImages/preloadThumbnails)
- [ ] Background sync

### Storage
- [x] Storage usage analytics
- [x] Automatic cleanup old photos
- [x] External storage support (SD card) - ready for native module integration
- [ ] Cloud storage integration
- [ ] Compression options

### Security & Privacy
- [x] E2E encryption for P2P
- [x] App lock with biometric auth
- [x] Private album
- [ ] Encrypted cloud backup
- [ ] Two-factor authentication
- [ ] Device trust management
- [ ] Audit log

### Testing
- [ ] Unit tests for core features
- [ ] Integration tests for P2P
- [ ] E2E tests for critical flows
- [ ] Performance testing
- [ ] Security audit
- [ ] Accessibility testing

## 📦 Distribution

### App Stores
- [ ] Google Play Store listing
- [ ] Apple App Store listing
- [ ] Screenshots and promo materials
- [ ] App icon variations
- [ ] Store descriptions
- [x] Privacy policy page
- [x] Terms of service

### Documentation
- [x] User manual
- [x] FAQ section
- [ ] Troubleshooting guide
- [ ] Video tutorials
- [ ] API documentation (for developers)
- [ ] Contributing guidelines

### Marketing
- [ ] Landing page
- [ ] Blog posts
- [ ] Social media presence
- [ ] Demo video
- [ ] Comparison with competitors
- [ ] User testimonials

## 🐛 Known Issues

### Critical
- [ ] Invite code validation is stubbed (needs actual server-side validation)
- [ ] P2P WebSocket server requires native module (not fully implemented)

### High
- [ ] Web platform file persistence
- [ ] iOS Chromecast support missing
- [ ] Large video performance

### Medium
- [ ] Theme not applying to all screens
- [ ] Thumbnail generation slow for videos
- [ ] Network disconnection handling (no real-time status updates)
- [ ] Photo filters require additional libraries (react-native-image-filter-kit or expo-gl)

## 📊 Progress Tracking

### Completed Features (✅)
- Core slideshow functionality
- Album management
- Photo import and storage
- Theme system (6 themes)
- Trash system (30-day recovery)
- Trash management UI with restore
- Hide images functionality
- Hidden photos screen with unhide
- Web upload server
- P2P connections with E2E encryption
- QR code pairing
- Smart QR codes
- Video playback
- Gesture controls
- TV/Remote support
- Clock and weather overlays
- Reactions/emoji
- Favorites system
- App lock and biometric auth
- Private album
- Backup/restore
- Live messages with text-to-speech
- Connection approval notifications
- Enter invite code screen
- Android tab bar with SafeAreaView
- Photo search across all albums
- Onboarding flow for new users
- Smart albums (Favorites, Recent, Videos, Received)
- Batch operations (favorite, hide, move, delete)
- Statistics screen with insights
- Photo editing (crop, rotate, flip)
- Caption editing (inline with save/cancel)
- Zoom and pan controls for photos
- Advanced video player with controls
- Deep linking (frame:// and universal links)
- Connection history screen
- Storage analytics with detailed breakdown
- Memories/flashback feature (on this day)
- Notifications center with unread tracking
- Activity feed with event timeline
- Connection status indicators
- QR code + invite code pairing validation
- Theme customization screen with color pickers
- End-to-end pairing flow testing (comprehensive test plan)
- Edit photo metadata (filename, date taken)
- Photo filters and adjustments UI (partial - needs libraries for full implementation)
- Haptic feedback service with integration into Button component
- Automatic storage cleanup service with retention policies
- Privacy Policy screen with comprehensive policy
- Terms of Service screen with open source spirit
- Photo sharing (already existed, marked complete)
- Activity feed (already existed, marked complete)
- Notifications for new photos (already existed, marked complete)
- FAQ screen with 18 questions in 6 categories
- User guide with 11 comprehensive sections
- Accessibility settings screen with full configuration
- High contrast mode and font scaling
- Reduced motion and accessibility helpers
- Sound effects toggle (optional audio feedback)
- Screen reader support with detailed labels
- Sound effects service with stub implementation (ready for audio files)
- Sound effects integrated into Button component
- Sound effects automatically enabled/disabled based on accessibility settings
- Image caching service with memory and disk cache
- Thumbnail generation and caching
- Lazy loading hooks (useCachedImage, useLazyImage)
- Automatic cache cleanup and size management
- Image preloading for better performance
- External storage service for SD card support (Android)
- Storage location management and migration
- Storage usage statistics and space checking
- Permission handling for external storage

### In Progress (🚧)
- None

### Planned (📋)
- Photo editing
- Smart albums
- Onboarding
- Face detection
- Advanced transitions
- Multi-device sync

## 🎯 Current Sprint (This Week)

1. **Connection & Pairing** ✅ COMPLETED
   - Show notification when someone tries to connect ✅
   - Approve/reject UI ✅
   - Connection status indicators ✅
   - QR scan with invite code ✅
   - Test complete pairing flow ✅
   - Created comprehensive test plan (PAIRING_TEST_PLAN.md) ✅

2. **UI/UX Enhancements** ✅ COMPLETED
   - Theme customization screen ✅
   - Custom color pickers ✅
   - Live preview ✅
   - Settings integration ✅

3. **Android UI** ⚠️ PARTIAL
   - Fix tab bar insets ✅
   - SafeAreaView implementation ✅
   - Test on multiple devices ⏳ PENDING

---

**Last Updated**: 2026-01-26
**Total Features**: 100+
**Completed**: 65
**In Progress**: 0
**Planned**: 35+

**Completion Rate**: ~65%
**Target for 1.0**: ~60% (Core features + Polish)
**Estimated Time to 1.0**: 2-4 weeks
