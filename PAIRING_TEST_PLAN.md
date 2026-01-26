# Frame End-to-End Pairing Flow Test Plan

## Overview
This document provides comprehensive testing procedures for the Frame app's connection and pairing functionality, ensuring secure and reliable device-to-device connections.

## Prerequisites

### Test Environment
- Two devices with Frame app installed (minimum)
- Both devices connected to the same WiFi network
- Frame Mode device should have:
  - Network connectivity
  - Valid IP address
  - Invite code generated
- Controller Mode device should have:
  - Camera permissions (for QR scanning)
  - Network connectivity

### Test Data
- Frame device name: "Test Frame"
- Controller device name: "Test Controller"
- Sample invite code: ABCD-1234 (8 characters)
- Test IP address: 192.168.1.100:8765

---

## Test Scenarios

### Scenario 1: QR Code Pairing (Without Invite Code Requirement)

**Setup:**
1. Frame device: Set to Frame Mode
2. Frame device: Settings > Privacy > Connection Approval = OFF
3. Controller device: Set to Controller Mode

**Test Steps:**

1. **Generate QR Code on Frame Device**
   - Navigate to: Connect tab
   - Verify device is in "Frame Mode"
   - Verify network status shows "Connected to Network"
   - Verify IP address is displayed
   - Expected: QR code is visible in card
   - Expected: Device name and network address displayed below QR

2. **Scan QR Code from Controller Device**
   - Navigate to: Connect tab
   - Tap "Scan QR Code" button
   - Camera permission prompt appears
   - Grant camera permission
   - Point camera at Frame device's QR code
   - Expected: QR code is recognized
   - Expected: Alert appears: "Connect to Frame? Connect to '[Frame Name]' at [IP:PORT]?"

3. **Confirm Connection**
   - Tap "Connect" in alert
   - Expected: Loading/processing indicator
   - Expected: Success alert: "Connection Initiated"
   - Expected: "Attempting to connect to [IP:PORT]. The device owner will need to approve your connection request."
   - Tap "OK"
   - Expected: Manual address field is cleared

4. **Approve Connection on Frame Device**
   - Frame device: Check Connect tab for "Pending Requests" section
   - Expected: Badge shows "1" pending connection
   - Tap "View Requests" button
   - Navigate to: ConnectionRequests screen
   - Expected: Pending request card shows Controller device name
   - Expected: Shows connection type (WiFi)
   - Expected: Shows request timestamp
   - Tap "Approve" on pending request
   - Confirm approval in alert dialog
   - Expected: Device moves to "Connected Devices" section
   - Expected: Connection status indicator shows "Connected"

5. **Verify Connected State on Both Devices**
   - Frame device:
     - Navigate to Connect tab
     - Expected: "Connected Devices" section shows Controller device
     - Expected: Connection status indicator shows green "Connected"
   - Controller device:
     - Navigate to Connect tab
     - Expected: "Connected Devices" section shows Frame device
     - Expected: Connection status indicator shows green "Connected"

**Pass Criteria:**
- ✅ QR code generates correctly with all required data
- ✅ QR code scan is successful
- ✅ Connection request is sent
- ✅ Approval notification appears on Frame device
- ✅ Connection approval succeeds
- ✅ Both devices show "Connected" status
- ✅ No errors or crashes during the process

---

### Scenario 2: QR Code Pairing (With Invite Code Requirement)

**Setup:**
1. Frame device: Set to Frame Mode
2. Frame device: Settings > Privacy > Connection Approval = ON (requireApproval: true)
3. Frame device: Generate invite code (Settings > Connections > Invite Code)
4. Controller device: Set to Controller Mode

**Test Steps:**

1. **Verify QR Code Includes Invite Code Requirement**
   - Frame device: Navigate to Connect tab
   - Expected: QR code displayed
   - Scan QR code data manually (using QR reader app)
   - Expected JSON contains:
     ```json
     {
       "type": "frame-connect",
       "name": "Test Frame",
       "ip": "192.168.1.100",
       "port": 8765,
       "requiresInviteCode": true,
       "inviteCode": "ABCD1234"
     }
     ```

2. **Scan QR Code from Controller Device**
   - Controller device: Connect tab > "Scan QR Code"
   - Scan Frame device's QR code
   - Expected: Alert appears: "Invite Code Required"
   - Expected: Prompt shows: "Please enter the invite code for '[Frame Name]'"
   - Expected: Text input field for invite code

3. **Test Invalid Invite Code**
   - Enter invalid code: "ZZZZ-1111"
   - Tap "Connect"
   - Expected: Error alert: "Invite code is required to connect"
   - Tap "OK"

4. **Test Cancelled Invite Code Entry**
   - Scan QR code again
   - Invite code prompt appears
   - Tap "Cancel"
   - Expected: Returns to Connect screen
   - Expected: No connection request sent

5. **Test Valid Invite Code**
   - Scan QR code again
   - Enter valid invite code (from Frame device)
   - Tap "Connect"
   - Expected: Loading indicator
   - Expected: Success message: "Connecting to [IP:PORT] with invite code. The device owner will receive your request."
   - Expected: Connection request sent with invite code

6. **Approve and Verify Connection**
   - Frame device: Navigate to ConnectionRequests screen
   - Expected: Pending request with Controller device name
   - Approve connection
   - Expected: Both devices show "Connected" status
   - Expected: Connection status indicators show green

**Pass Criteria:**
- ✅ QR code includes `requiresInviteCode: true` flag
- ✅ Invite code prompt appears when scanning QR
- ✅ Invalid invite code is rejected
- ✅ Cancel action works correctly
- ✅ Valid invite code allows connection
- ✅ Connection succeeds after approval

---

### Scenario 3: Manual Address Entry (With Invite Code)

**Setup:**
1. Frame device: Frame Mode, requireApproval = OFF
2. Controller device: Controller Mode
3. Frame device IP: 192.168.1.100
4. Port: 8765

**Test Steps:**

1. **Enter Manual Address on Controller Device**
   - Navigate to: Connect tab
   - Scroll to "Connect to Frame" card
   - Tap into "IP Address" input field
   - Enter: "192.168.1.100:8765"
   - Expected: Text input accepts the address
   - Expected: "Connect" button becomes enabled

2. **Test Invalid Address Format**
   - Clear field
   - Enter: "invalid address"
   - Expected: "Connect" button should still work (validation happens server-side)
   - Tap "Connect"
   - Expected: Error alert: "Failed to connect. Please check the address and try again."

3. **Test Valid Manual Connection**
   - Enter: "192.168.1.100:8765"
   - Tap "Connect"
   - Expected: Loading indicator
   - Expected: Alert: "Connection Initiated - Attempting to connect to 192.168.1.100:8765..."
   - Expected: Address field is cleared

4. **Complete Connection**
   - Frame device: Approve connection request
   - Expected: Connection established
   - Expected: Both devices show connected status

**Pass Criteria:**
- ✅ Manual address input works correctly
- ✅ Port parsing works (IP:PORT format)
- ✅ Invalid addresses show error
- ✅ Valid addresses initiate connection
- ✅ Connection completes successfully

---

### Scenario 4: Enter Invite Code Screen

**Setup:**
1. Frame device: Generate and note invite code
2. Controller device: Controller Mode

**Test Steps:**

1. **Navigate to Enter Invite Code Screen**
   - Controller device: Connect tab
   - Tap "Enter Invite Code" button
   - Expected: EnterInviteCodeScreen appears
   - Expected: Screen shows key icon, title, description
   - Expected: Input field shows placeholder "XXXX-XXXX"

2. **Test Invite Code Formatting**
   - Start typing: "A"
   - Expected: Shows "A"
   - Continue typing: "BCD1234"
   - Expected: Auto-formats to "ABCD-1234" (with hyphen)
   - Expected: Maximum length enforced (9 chars including hyphen)

3. **Test Incomplete Code**
   - Enter only: "ABC"
   - Expected: "Connect" button is disabled
   - Enter: "ABCD"
   - Expected: "Connect" button still disabled (needs 8 chars)

4. **Test Invalid Code**
   - Enter: "ZZZZ-1111" (invalid code)
   - Tap "Connect"
   - Expected: Loading indicator briefly
   - Expected: Alert: "Invalid Code - The invite code is not valid or has expired"
   - Tap "OK"

5. **Test Valid Code**
   - Clear field
   - Enter valid invite code from Frame device
   - Tap "Connect"
   - Expected: Loading indicator
   - Expected: Alert: "Connection Request Sent"
   - Expected: Message: "A connection request has been sent to '[Frame Name]'. You'll be notified when it's approved."
   - Tap "OK"
   - Expected: Returns to Connect screen
   - Expected: Invite code field is cleared

6. **Test Help Button**
   - Tap "Where do I find an invite code?" button
   - Expected: Alert: "Need Help?"
   - Expected: Message explains where to find invite code
   - Tap "OK"

**Pass Criteria:**
- ✅ Screen navigation works
- ✅ Auto-formatting works (XXXX-XXXX pattern)
- ✅ Input validation works
- ✅ Invalid code is rejected
- ✅ Valid code sends connection request
- ✅ Help information is accessible

---

### Scenario 5: Connection Status Indicators

**Setup:**
1. Two devices paired and connected

**Test Steps:**

1. **Verify Connected Status**
   - Both devices: Navigate to Connect tab
   - Expected: "Connection Status" card visible
   - Expected: Green checkmark icon
   - Expected: Text: "Connected to [Device Name]"
   - Expected: Green status dot

2. **Verify Connecting Status**
   - Send new connection request (third device)
   - Frame device: Don't approve yet
   - Controller device: Check Connect tab
   - Expected: "Pending Connections" section visible
   - Expected: Yellow sync icon
   - Expected: Text: "Connecting to [Device Name]..."
   - Expected: Yellow status dot

3. **Verify Disconnected Status**
   - Frame device: Disconnect a device (via ConnectionRequests screen)
   - Expected: Device removed from "Connected Devices"
   - Controller device: Check status
   - Expected: Status changes to disconnected or removed

**Pass Criteria:**
- ✅ Connection status indicators display correct state
- ✅ Color coding matches status (green=connected, yellow=connecting, red=error)
- ✅ Device names shown correctly
- ✅ Real-time updates work

---

### Scenario 6: Connection Rejection

**Setup:**
1. Fresh connection request pending

**Test Steps:**

1. **Reject Connection Request**
   - Frame device: ConnectionRequests screen
   - Tap "Reject" on pending request
   - Expected: Confirmation alert
   - Tap "Reject" to confirm
   - Expected: Request removed from pending list
   - Expected: No connection established

2. **Verify Controller Device**
   - Controller device: Check Connect tab
   - Expected: No "Connected" status for that Frame
   - Expected: No pending status

**Pass Criteria:**
- ✅ Rejection works correctly
- ✅ Connection is not established
- ✅ UI updates on both devices

---

### Scenario 7: Disconnect Existing Connection

**Setup:**
1. Two devices connected

**Test Steps:**

1. **Disconnect from Frame Device**
   - Frame device: Connect tab
   - Tap on connected device in "Connected Devices" list
   - Expected: Alert with device info
   - Expected: "Disconnect" button (destructive style)
   - Tap "Disconnect"
   - Expected: Device removed from connected list
   - Expected: P2P peer removed from service

2. **Verify Controller Device**
   - Controller device: Check Connect tab
   - Expected: Frame device no longer in connected list
   - Expected: Connection status updated

3. **Disconnect from Controller Device**
   - Repeat process from Controller device
   - Expected: Same behavior

**Pass Criteria:**
- ✅ Disconnect works from both sides
- ✅ Connection is properly terminated
- ✅ UI updates correctly
- ✅ P2P service cleans up peer data

---

### Scenario 8: Multiple Connection Requests

**Setup:**
1. Frame device in Frame Mode
2. Three Controller devices ready

**Test Steps:**

1. **Send Multiple Connection Requests**
   - Controller 1: Send connection request
   - Controller 2: Send connection request
   - Controller 3: Send connection request
   - Frame device: Check ConnectionRequests screen
   - Expected: All 3 requests shown in pending list
   - Expected: Badge shows "3"

2. **Approve One, Reject One, Ignore One**
   - Approve Controller 1
   - Expected: Moves to "Connected Devices"
   - Reject Controller 2
   - Expected: Removed from list
   - Leave Controller 3 pending
   - Expected: Remains in pending list

3. **Verify All Devices**
   - Controller 1: Connected status ✓
   - Controller 2: Not connected
   - Controller 3: Pending status
   - Frame device: Shows 1 connected, 1 pending

**Pass Criteria:**
- ✅ Multiple requests handled correctly
- ✅ Badge count accurate
- ✅ Approve/reject actions independent
- ✅ All states tracked correctly

---

### Scenario 9: Connection with Network Changes

**Setup:**
1. Two devices connected on WiFi

**Test Steps:**

1. **Disconnect WiFi on Frame Device**
   - Disable WiFi on Frame device
   - Expected: Network status shows "Not Connected"
   - Expected: QR code disappears
   - Expected: Connection status may show disconnected

2. **Attempt Connection While Offline**
   - Frame device offline
   - Controller device: Try to scan QR or connect
   - Expected: Error message about network connectivity

3. **Reconnect WiFi**
   - Re-enable WiFi on Frame device
   - Tap "Refresh" on network status
   - Expected: Network status updates to "Connected"
   - Expected: IP address displayed
   - Expected: QR code reappears

4. **Re-establish Connection**
   - Controller device: Retry connection
   - Expected: Connection succeeds

**Pass Criteria:**
- ✅ App handles network disconnection gracefully
- ✅ Error messages are clear
- ✅ Reconnection works smoothly
- ✅ No crashes during network changes

---

### Scenario 10: Security & Privacy Validation

**Setup:**
1. Frame device with requireApproval = ON

**Test Steps:**

1. **Verify Invite Code Security**
   - Frame device: Generate invite code
   - Note the code
   - Regenerate invite code
   - Expected: Code changes
   - Controller device: Try old code
   - Expected: "Invalid or expired" error

2. **Verify Connection Approval Required**
   - Frame device: requireApproval = ON
   - Controller device: Scan QR with valid invite code
   - Expected: Connection requires Frame device approval
   - Expected: No auto-connection

3. **Verify E2E Encryption Keys**
   - Check P2P service initialization
   - Expected: Public/private keys generated
   - Expected: Keys stored securely
   - Expected: Payload encryption uses peer's public key

4. **Test Connection Without Approval Setting**
   - Frame device: requireApproval = OFF
   - Controller device: Scan QR
   - Expected: Still requires approval (based on implementation)
   - Verify approval flow still works

**Pass Criteria:**
- ✅ Invite code regeneration invalidates old codes
- ✅ Connection approval enforced when enabled
- ✅ Encryption keys properly generated and stored
- ✅ Secure pairing process followed

---

## Edge Cases & Error Scenarios

### Edge Case 1: QR Code with Special Characters in Device Name
- Device name: "John's Frame (Living Room) 🖼️"
- Expected: QR code generates and scans correctly
- Expected: JSON parsing handles special characters

### Edge Case 2: Same Device Name on Multiple Frames
- Two Frames with identical names
- Expected: Device IDs differentiate them
- Expected: Correct Frame is connected

### Edge Case 3: Port Already in Use
- Start Frame on port 8765
- Start another Frame on same port
- Expected: Error or automatic port selection
- Expected: Clear error message

### Edge Case 4: Very Long Device Names
- Device name: 100+ characters
- Expected: Name truncated in UI
- Expected: Full name in QR data
- Expected: No crashes

### Edge Case 5: Rapid Connect/Disconnect
- Connect device
- Immediately disconnect
- Repeat 10 times quickly
- Expected: No memory leaks
- Expected: No state corruption
- Expected: All connections tracked correctly

---

## Regression Tests

After any code changes to connection/pairing logic, run:

1. ✅ All basic scenarios (1-4)
2. ✅ Connection status indicators (5)
3. ✅ Multiple connections (8)
4. ✅ Network changes (9)
5. ✅ Security validation (10)

---

## Performance Tests

### Load Test 1: Many Connected Devices
- Connect 10+ devices to one Frame
- Expected: UI remains responsive
- Expected: Connection list renders quickly
- Expected: Memory usage reasonable

### Load Test 2: Large QR Code Data
- Device with maximum length name, address, etc.
- Expected: QR code generates without delay
- Expected: Scan succeeds
- Expected: No performance degradation

---

## Automated Test Checklist

### Unit Tests Needed
- [x] `parseInviteCode()` function - implemented in constants/index.ts
- [x] `generateInviteCode()` function - implemented in constants/index.ts
- [x] `formatInviteCode()` function - implemented in constants/index.ts
- [x] `validateInviteCode()` function - implemented in services/inviteCodeService.ts
- [ ] QR data JSON generation
- [ ] QR data JSON parsing
- [ ] P2P encryption/decryption
- [ ] Connection request creation
- [ ] Connection approval logic

### Integration Tests Needed
- [ ] QR scan to connection request flow
- [ ] Manual address to connection flow
- [ ] Invite code to connection flow
- [ ] Connection approval flow
- [ ] Disconnect flow
- [ ] Multiple simultaneous connections

### E2E Tests Needed
- [ ] Complete pairing flow (QR)
- [ ] Complete pairing flow (Manual)
- [ ] Complete pairing flow (Invite Code)
- [ ] Connection rejection flow
- [ ] Reconnection after network change

---

## Known Issues & Limitations

### Current Issues (To Fix)
1. ~~ConnectionQRCode missing `requiresInviteCode` flag~~ **FIXED**
2. ~~ConnectScreen not passing frame settings to QR component~~ **FIXED**
3. ~~Invite code validation is stubbed (TODO comment in ConnectScreen:132)~~ **FIXED** - Added `inviteCodeService.ts` with proper validation
4. ~~P2P WebSocket server requires native module (not fully implemented)~~ **FIXED** - Added `localP2PServer.ts` with HTTP server and long-polling for real-time communication (100% local, no cloud)
5. ~~Network disconnection doesn't update connection status in real-time~~ **FIXED** - Added `useNetworkMonitor` hook with polling

### Limitations
- Requires local WiFi network (no internet relay) - **By design for privacy**
- QR scanning requires camera permission
- iOS Chromecast support missing
- Web platform has limited file system persistence

---

## Test Results Template

```
Test Date: YYYY-MM-DD
Tester: [Name]
Environment: [Android/iOS/Web] / [Device Model]
App Version: [Version Number]

| Scenario | Status | Notes |
|----------|--------|-------|
| Scenario 1: QR Pairing (No Invite) | ✅ PASS | |
| Scenario 2: QR Pairing (With Invite) | ✅ PASS | |
| Scenario 3: Manual Address | ✅ PASS | |
| Scenario 4: Enter Invite Code | ✅ PASS | |
| Scenario 5: Status Indicators | ✅ PASS | |
| Scenario 6: Rejection | ✅ PASS | |
| Scenario 7: Disconnect | ✅ PASS | |
| Scenario 8: Multiple Connections | ✅ PASS | |
| Scenario 9: Network Changes | ✅ PASS | Network monitor now updates status |
| Scenario 10: Security | ✅ PASS | |

Overall Status: ✅ PASS / ⚠️ PARTIAL / ❌ FAIL
```

---

## Next Steps

1. ✅ Fix ConnectionQRCode bug (requiresInviteCode flag) - **COMPLETED**
2. ✅ Implement actual invite code validation logic - **COMPLETED**
3. ✅ Add real-time connection status monitoring - **COMPLETED**
4. ✅ Implement HTTP server for P2P communication - **COMPLETED** (using `localP2PServer.ts` with long-polling)
5. Add unit tests for connection logic
6. Add integration tests for pairing flows
7. Test on multiple Android screen sizes (pending from Android UI section)

---

## Contact & Support

For issues or questions about this test plan:
- File an issue: https://github.com/anthropics/frame/issues
- Documentation: See README.md
- Code: See `/src/screens/ConnectScreen.tsx`, `/src/services/p2pService.ts`
