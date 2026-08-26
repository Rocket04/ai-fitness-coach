# Storage API Reference

**Source:** `src/data/storage.ts` (467 lines)

## All Exported Functions

### Session Management
- `saveSession(session)` → upsert by `key`
- `deleteSession(key)` → delete by key
- `getAllSessions()` → `Session[]`
- `getLatestTestResults()` → `TestResults | null`

### Checkin Management
- `saveCheckin(checkin)` → upsert by `date`
- `getCheckin(date)` → `Checkin | null`
- `getAllCheckins()` → `Checkin[]`
- `getCheckinsForLastDays(days)` → `Checkin[]`

### Settings
- `saveSetting(key, value)` — JSON serialized
- `getSetting(key)` — JSON parsed
- `saveSettings(settings)` — bulk save
- `getSettings()` → all 10 settings fields
- `saveManualStatus(date, status)` / `getManualStatus(date)`

### Export/Import
- `exportAllData()` → JSON bundle (version 2)
- `importAllData(data)` → Zod-validated import with legacy format support
- `clearAllData()` → creates backup → clears 4 tables → trims backups

### Backup Management (v3+)
- `getBackups()` → list (reverse chronological)
- `removeBackup(id)` / `trimBackups()` / `restoreFromBackup(backupId)`

### Demo Mode
- `isDemoMode()` / `loadDemoModeState()`
- `getActiveDatabase()` → returns demo or main DB
- `activateDemoData(data)` / `deactivateDemoData()`

### Other Exports
- `init()` — opens the database, called during app bootstrap
- `db` — raw Dexie `FitnessAppDB` instance
- `saveWaitlistEntry(email, provider)` — saves to waitlist table
- `getWaitlistEntries()` — reads from waitlist table

### Guest Mode (sessionStorage) — in `src/store/index.ts`, not storage.ts
- `saveGuestSessions` / `getGuestSessions` (private, `src/store/index.ts`)
- `saveGuestCheckins` / `getGuestCheckins` (private, `src/store/index.ts`)
- `saveGuestSettings` / `clearGuestData` (private, `src/store/index.ts`)
