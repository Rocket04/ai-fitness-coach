# Store Architecture

**Source:** `src/store/index.ts` (981 lines)

## Pattern

Single Zustand orchestrator combining 5 domain slices + derived state computation.

```
DataSlice (raw state)
  ├── sessions[], checkins[], settings
  ├── user preferences (sports, tier, rehab, profile)
  └── demo/guest mode flags
         ↓
CheckinSlice (form state)
  ├── 13 checkin fields (weight, HRV, sleep, soreness, etc.)
  └── 13 setters (setWeight, setHrv, etc.)
         ↓
SessionSlice (logging state)
  ├── RPE, duration, notes, test results
  ├── APRE results, set results
  └── post-session fatigue/pain
         ↓
UiSlice (UI state)
  ├── active tab, toast, modals
  └── weekly template, manual override
         ↓
computeDerived() ←— pure function
  ├── Today plan, tomorrow plan, weekly plan
  ├── Readiness, recovery score, debt
  ├── Phase/weekInPhase, periodization
  ├── Analytics (trends, correlations, warnings)
  ├── Coach advice, modifications
  └── Streaks, stats, completion rates
         ↓
UI subscribes via Zustand selectors
```

## Slice Composition

```typescript
AppStore = CheckinSlice & SessionSlice & UiSlice & DataSlice & DemoSlice & DerivedState & OrchestratorActions
```

## Orchestrator Actions (40+)

- `initApp()` — bootstrap: open DB → load data → compute derived → handle guest/demo; defaults include `running` in sports, `neck` in rehabIssues, `intermediate` level, `['rehabilitation', 'endurance']` goals
- `handleSaveCheckin()` — persist → check achievements → recompute → show toast
- `handleToggleTraining()` — toggle session → compute load → save → recompute
- `handleExportData()` / `handleImportData(file)` — export/import with validation
- `handleImportHealthSyncCSV(csvContent)` — parse CSV → merge → save checkins
- `activateDemoMode()` / `activateDemoModeWithProfile(profile)` — backup → demo DB
- `completeOnboarding(data)` / `completeGuestModeOnboarding(data)` — finalize setup; uses default rehabIssues/equipment instead of empty
- `_recompute()` — defined but **not called by production code**. Each action inline-calls `computeDerived()` directly. `_recompute()` is only used in test assertions.

## Re-computation Trigger

`computeDerived()` is called inline after every state-mutating action that changes raw data or settings. The full list of additional OrchestratorActions (40+ total):

### Settings & Profile Actions
- `setCheckinTier(v)` — persist tier, recompute
- `setVirtualTodayOffset(v)` — persist offset, recompute
- `setSelectedGadgets(v)` / `setSelectedSports(v)` / `setRehabIssues(v)`
- `setRehabExercises(v)` / `setProfileLevel(v)` / `setProfileGoals(v)` / `setProfileEquipment(v)`
- `handleSaveSettings()` — persist settings, recompute

### UI Actions
- `showToast(msg, type?, duration?)` / `clearPendingAchievement()`
- `openSettings()` / `closeSettings()` / `toggleDay(day)`
- `handleManualOverrideChange(status)` — save override, recompute

### Reset & Backup
- `handleResetAll()` / `closeResetConfirm()` / `confirmResetData()` — wipe, recompute
- `handleRestoreBackup(backupId)` / `refreshBackupList()`

### Demo & Guest
- `deactivateDemoMode()` / `setDemoMode(v)` / `setShowGuestModal(v)`
- `setGuestMode(v)` / `startTracking()` — guest→full conversion

### State Fields
- `todayISO` — current ISO date string
- `pendingAchievement` — achievement popup data
- `backupList` — backup records list

## Use Case Extraction (in progress)

Heavy business logic is being extracted from `OrchestratorActions` into `src/usecases/` as pure functions with dependency injection. This makes the store thinner and the logic independently testable.

- `src/usecases/data/exportData.ts` — `handleExportData` extracted
- `src/usecases/data/importData.ts` — `handleImportData` extracted

Each use case function receives its dependencies (storage fns, `showToast`, `computeDerived`, state snapshot) as plain parameters — no direct Zustand access.

## Related
- `src/store/computeDerived.ts` (241 lines) — pure function reference
- `src/store/slices/` — individual slice files (checkin, session, ui, data, demo)
- `src/domains/checkin/checkinSlice.ts` — checkin slice (lives in domain, not store/slices/)
- `src/domains/demo/demoSlice.ts` — demo/guest slice (lives in domain)
- `src/usecases/` — extracted business logic functions
