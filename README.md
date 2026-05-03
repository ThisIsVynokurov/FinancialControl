# GreenPlus Mobile App

GreenPlus is an Expo + React Native mobile app for personal finance tracking with offline-first behavior and real-time goal alerts over WebSocket.
The app stores data in local SQLite (via Drizzle ORM), syncs with a REST API when available, and is designed for Android.

## Features

- Home screen with transaction list, monthly charts, and live WebSocket connection state
- Transaction details screen with edit, save, and delete actions
- Add income / Add expense screens
- Monthly category goals screen with spending progress and status
- Add Goal screen for creating new category spending limits
- Notifications screen with goal alert history and read/unread status
- User settings screen (nickname, average income, family status, age)
- Drawer navigation
- **WebSocket real-time channel** with connection state management and automatic reconnect
- **FakeSocketManager** — simulates a WebSocket server for demo mode without a real backend
- Offline-first sync strategy:
    - Sync DB on app start
    - Sync single transaction on details open
    - Sync DB on app close/background
    - Immediate sync after transaction/settings updates

## Tech Stack

- Expo SDK 54
- React Native 0.81
- Expo Router (file-based routing)
- SQLite (`expo-sqlite`)
- Drizzle ORM (`drizzle-orm/expo-sqlite`)
- WebSocket (`ws` compatible, native browser WebSocket API)
- Jest + `@testing-library/react-native` for unit and integration tests
- `expo-local-authentification` as biometric sensor access
- `@react-native-async-storage/async-storage` as persistent key-value storage for user preferences

## Project Structure

```text
GreenPlus/
  app/
    _layout.tsx                       # Root layout, RealtimeUpdatesProvider, lifecycle hooks
    login.tsx                         # Biometric login screen
    lock.tsx                          # App lock screen (shown after background timeout)
    (drawer)/
      _layout.tsx                     # Drawer configuration
      index.tsx                       # Home screen (charts, transactions, WebSocket state, notifications bell)
      add/index.tsx                   # Add income screen
      expense/index.tsx               # Add expense screen
      settings/
        index.tsx                      # User settings screen
        security.tsx                   # Security settings
      transaction/[id].tsx            # Transaction details + edit screen (delete requires biometric confirm)
      goals/
        index.tsx                     # Monthly goals list with progress
        add.tsx                       # Add new monthly goal
        [id].tsx                      # Edit existing goal
      notifications/index.tsx         # Notifications screen (goal alerts, read/unread)

  components/
    BiometricConfirmModal.tsx           # Modal that requires biometric confirmation for critical actions
    ui/
      AppActionButton.tsx               # Primary action button
      AppFormField.tsx                  # Labelled text input
      AppRoundButton.tsx                # Round icon button (used in settings, notifications)
      BottomPrimaryNav.tsx              # Bottom navigation bar

  context/
    RealtimeUpdatesContext.tsx        # WebSocket state + latest server event (React Context)

  hooks/
    useBiometrics.ts                  # Bridges BiometricManager to UI components

  services/
    BiometricManager.ts               # Biometric authentication logic
    SocketManager.ts                  # WebSocket client with reconnect logic
    FakeSocketManager.ts              # Simulated server for demo mode
    realtimeMessageParser.ts          # Parses raw JSON messages into typed events
    goalAnalysis.ts                   # Analyzes spending against monthly goals, generates alerts
    api.ts                            # REST API client
    syncService.ts                    # Sync orchestration

  db/
    client.ts                         # SQLite client + DB initialization
    schema.ts                         # Drizzle table schemas
    repository.ts                     # Data access layer (CRUD + snapshot helpers)

  types/
    models.ts                         # App model types (TransactionRecord, MonthlyGoalRecord, etc.)
    realtime.ts                       # WebSocket types (SocketConnectionState, RealtimeEvent, etc.)

  constants/
    theme.ts                          # Design system tokens (colors, spacing, typography)

  __tests__/
    BiometricManager.test.ts          # Biometric auth logic tests (21 test)
    SocketManager.test.ts             # Core WebSocket client tests (10 tests)
    FakeSocketManager.test.ts         # Simulated server tests (2 tests)
    Screens.test.tsx                  # UI reaction to real-time events (3 tests)

  icons/                              # PNG icons used by UI
  jest.config.js                      # Jest configuration
  jest.setup.ts                       # Jest global mocks and setup
  requirements.txt                    # System/build requirements overview

server/
  mock-server.mjs                     # Local mock REST API
  mock-data-utils.mjs                 # Mock snapshot/dataset helpers
  mock-force-from-dataset.mjs         # Force server snapshot from CSV
  mock-reset-snapshot.mjs             # Reset server snapshot to initial state
  dataset.csv                         # Source CSV for forced dataset sync
  server-data.json                    # Mock API data snapshot

docs/
  rest-api.md                         # API contract for backend integration

```

## Biometric Authentication

The app supports biometric authentication with `expo-local-authentication`. The feature is built around a centralized `BiometricManager` class.

### Auto-lock

The app automatically locks after a configurable timeout when sent to the background. When the app returns to the foreground after the timeout, the lock screen is shown and biometric authentication is required.

### Critical action confirmation

Deleting a transaction requires biometric confirmation instead of a simple message dialog.

## Real-time / WebSocket

The app maintains a persistent WebSocket connection managed by `SocketManager` (in `services/SocketManager.ts`).

### Connection lifecycle

| State | Meaning |
|---|---|
| `Connecting` | Initial handshake in progress |
| `Connected` | Active connection, events are flowing |
| `Reconnecting` | Connection lost, retry scheduled |
| `Disconnected` | No connection, retries exhausted or app closed |

The current state is displayed as a badge on the Home screen.

### Demo mode — FakeSocketManager

`FakeSocketManager` replaces the real WebSocket in the app and emits simulated events every 3–5 seconds:

- `goals_check_requested` — triggers analysis of local spending against monthly goals
- `sync_completed` — signals a sync cycle finished
- `server_notice` — generic server message

When a `goals_check_requested` event arrives, the Home screen reads real transaction and goal data from SQLite and runs `goalAnalysis`. If any category is overspent, a notification is written to the DB and a toast is shown.

### Notifications

Goal alerts are persisted in the `notifications` SQLite table with deduplication (`dedupKey`). The bell icon on the Home screen shows an unread count badge. The Notifications screen supports:

- Viewing all past alerts
- Marking all as read
- Clearing all notifications

## Tests

```bash
cd GreenPlus
npm test
```

36 tests across 4 suites:

| Suite | Tests | What is covered |
|---|---|---|
| `BiometricManager.test.ts` | 21 | Hardware check, auth state, state transitions, AsyncStorage read/write |
| `SocketManager.test.ts` | 10 | State transitions, reconnect, message send, JSON parse, cleanup |
| `FakeSocketManager.test.ts` | 2 | Event emission type, timer cleanup on disconnect |
| `Screens.test.tsx` | 3 | Home badge, goal alert toast, no fake data injection |

## Requirements

See `requirements.txt` for full prerequisites.

Minimum practical setup:

- Node.js 20+
- npm 10+
- Java 17
- Android Studio + Android SDK
- EAS CLI (for cloud APK builds)

## Installation

```bash
npm install
```

Install biometric and storage dependencies:

```bash
npm expo install expo-local-authentication @react-native-async-storage/async-storage
```

## Configure API URL (Optional)

Default API URL in app:

- `http://x.x.x.x:3000/api`

Override with env variable:

- `EXPO_PUBLIC_API_URL`

Example (PowerShell):

```powershell
$env:EXPO_PUBLIC_API_URL="http://x.x.x.x:3000/api"
```

## Run Locally

1. Start mock API (optional but recommended for sync testing):

```bash
npm run api:mock
```

2. Start Expo:

```bash
npm run android
```

For a clean cache start:

```bash
npx expo start -c
```

## Mock Commands

Start mock REST API:

```bash
npm run api:mock
```

Force-update mock DB from `server/dataset.csv` (client will treat it as newer on `GET /api/db`):

```bash
npm run api:mock:force-dataset
```

Reset mock DB to initial default snapshot:

```bash
npm run api:mock:reset
```

Force-update from a custom CSV file:

```bash
node server/mock-force-from-dataset.mjs --dataset=server/dataset.csv
```

Force-update with explicit timestamp (advanced):

```bash
node server/mock-force-from-dataset.mjs --updated-at=2775677231101
```

Force-update while keeping current server user settings:

```bash
node server/mock-force-from-dataset.mjs --keep-current-settings
```

Reset snapshot with explicit timestamp:

```bash
node server/mock-reset-snapshot.mjs --updated-at=2775677231101
```

Reset snapshot and clear all transactions:

```bash
node server/mock-reset-snapshot.mjs --empty-transactions
```

Optional server re-initialization on start:

```bash
$env:REINIT_MOCK_DB="1"; npm run api:mock
```

## Verify Mock Sync in Expo Go (Step-by-Step)

1. Ensure phone and PC are on the same Wi-Fi network.
2. Start the mock server:

```bash
npm run api:mock
```

3. Force server snapshot from CSV:

```bash
npm run api:mock:force-dataset
```

4. Validate mock payload on PC:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/db | Select-Object updatedAt, @{Name='tx';Expression={$_.transactions.Count}}
```

Expected: `tx` close to `9401` and a large `updatedAt`.

5. Start Expo in LAN mode and clear cache:

```bash
npx expo start --lan -c
```

6. Fully close and reopen Expo Go app, then open project from QR.
7. Check Metro logs. On successful pull you should see:
   - `[sync] startup check using http://<your-lan-ip>:3000/api`
   - `[sync] startup compare local(... ) remote(... )`
   - `[sync] startup action: pulled remote DB -> local replaced (9401 tx)`

If you see `pushed local DB -> server`, it means local snapshot is considered newer than remote.

8. Re-check server snapshot after app open:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/db | Select-Object updatedAt, @{Name='tx';Expression={$_.transactions.Count}}
```

If `tx` changed unexpectedly, run `npm run api:mock:force-dataset` again while app is closed and reopen Expo Go.

## Build APK

### Option A: EAS cloud build (recommended)

1. Install and login:

```bash
npm install -g eas-cli
eas login
```

2. Configure EAS once:

```bash
eas build:configure
```

3. Build preview APK:

```bash
eas build -p android --profile preview
```

4. Download the generated APK from the EAS build page.

### Option B: Local native build (advanced)

Use Expo prebuild + Android Gradle tooling if you need fully local APK builds.

## REST API Endpoints Used by Client

- `GET /api/db`
- `POST /api/db`
- `GET /api/transaction/:id`

See `docs/rest-api.md` for payload examples.

## Notes

- The app is designed to keep working without network access.
- If server sync fails, local changes are preserved in SQLite.
- On next successful connectivity, local snapshot can be pushed to server.
