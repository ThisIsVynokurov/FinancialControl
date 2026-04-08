# GreenPlus Mobile App

GreenPlus is an Expo + React Native mobile app for personal finance tracking with offline-first behavior.
The app stores data in local SQLite (via Drizzle ORM), syncs with a REST API when available, and is designed for Android.

## Features

- Home screen with transaction list and summary chart
- Transaction details screen with edit, save, and delete actions
- Add transaction screen
- User settings screen (nickname, average income, family status, age)
- Drawer navigation (Home, Add, Settings)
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

## Project Structure

```text
app/
  _layout.tsx                     # Root app layout, bootstrap, app lifecycle sync hooks
  (drawer)/
    _layout.tsx                   # Drawer configuration
    index.tsx                     # Home screen
    add/index.tsx                 # Add transaction screen
    settings/index.tsx            # User settings screen
    transaction/[id].tsx          # Transaction details screen

components/
  TransactionItem.tsx             # Transaction list row UI

db/
  client.ts                       # SQLite client + DB initialization
  schema.ts                       # Drizzle table schemas
  repository.ts                   # Data access layer (CRUD + snapshot helpers)

services/
  api.ts                          # REST API client
  syncService.ts                  # Sync orchestration

docs/
  rest-api.md                     # API contract for backend integration

server/
  mock-server.mjs                 # Local mock REST API
  mock-data-utils.mjs             # Mock snapshot/dataset helpers
  mock-force-from-dataset.mjs     # Force server snapshot from CSV
  mock-reset-snapshot.mjs         # Reset server snapshot to initial state
  dataset.csv                     # Source CSV for forced dataset sync
  server-data.json                # Mock API data snapshot

icons/                            # PNG icons used by UI
requirements.txt                  # System/build requirements overview
```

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
