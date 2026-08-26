# Dexie/IndexedDB Schema

**Source:** `src/data/storage.ts` (467 lines)

## Schema

**Database:** `FitnessAppDB` (main), `SmartFitnessCoachDemo` (demo mode)

| Table | Key Path | Indexes | Version | Purpose |
|-------|----------|---------|---------|---------|
| `sessions` | `key` (string) | `key`, `date`, `type` | v2 | Training sessions |
| `checkins` | `date` (string) | `date` | v2 | Daily check-ins |
| `settings` | `key` (string) | `key` | v2 | Key-value config store |
| `achievements` | `++id` (auto) | `achievementKey`, `earnedAt` | v2 | Unlocked achievements |
| `backups` | `++id` (auto) | `createdAt` | v3 | Auto-backups |
| `waitlist` (demo DB only) | `++id` (auto) | — | demo | Waitlist signups |

## Versioning

- **v2**: sessions + checkins + settings + achievements
- **v3**: adds `backups` table

## Guest Mode

SessionStorage fallback (not IndexedDB):
- Keys: `fitness-tracker-guest-{sessions/checkins/settings}`
- Lost on tab close
- Migrated to IndexedDB on guest→full conversion (`completeGuestModeOnboarding`)

## Auto-Backup Strategy

- Created before `clearAllData()` (IndexedDB) and `handleImportData()` (localStorage — different mechanism)
- Max 10 backups retained (`trimBackups()`)
- Restore via `restoreFromBackup(backupId)`
- Each backup stores full app state as JSON blob

## Demo Mode

- Separate DB instance `SmartFitnessCoachDemo`
- Toggled via `activateDemoData()` / `deactivateDemoData()`
- Populated with deterministic synthetic data: `generateDemoData()` uses `createRNG(42)`, `generateDemoDataForProfile()` uses `createRNG(hashCode(profile))` per profile
- Sets `virtualTodayOffset = -15`
- 4 profiles: marathoner, yogi, crossfitter, rehab
