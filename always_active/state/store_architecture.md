# Store Architecture

**Source:** `src/store/index.ts` (904 lines)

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
AppStore = CheckinSlice & SessionSlice & UiSlice & DataSlice & DemoSlice & DerivedState
```

## Orchestrator Actions (40+)

- `initApp()` — bootstrap: open DB → load data → compute derived → handle guest/demo
- `handleSaveCheckin()` — persist → check achievements → recompute → show toast
- `handleToggleTraining()` — toggle session → compute load → save → recompute
- `handleExportData()` / `handleImportData(file)` — export/import with validation
- `handleImportHealthSyncCSV(csvContent)` — parse CSV → merge → save checkins
- `activateDemoMode()` / `activateDemoModeWithProfile(profile)` — backup → demo DB
- `completeOnboarding(data)` / `completeGuestModeOnboarding(data)` — finalize setup
- `_recompute()` — calls `computeDerived()` with all current state

## Re-computation Trigger

`_recompute()` is called after every state-mutating action that changes raw data or settings.

## Related
- `src/store/computeDerived.ts` (241 lines) — pure function reference
- `src/store/slices/` — individual slice files (checkin, session, ui, data, demo)
- `src/domains/checkin/checkinSlice.ts` — checkin slice (lives in domain, not store/slices/)
- `src/domains/demo/demoSlice.ts` — demo/guest slice (lives in domain)
