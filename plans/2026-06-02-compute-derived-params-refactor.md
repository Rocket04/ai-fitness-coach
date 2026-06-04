# ComputeDerived — Options Object Refactor

Status: done
Owner: <human name>
Started: 2026-06-02

## Goal
Replace the 16 positional arguments of `computeDerived()` with a single options object (`ComputeDerivedParams`) so callers pass named properties. This eliminates argument-ordering bugs, improves readability at all 19 call sites in `src/store/index.ts`, and makes the function signature self-documenting.

## Non-Goals
- No business logic changes inside `computeDerived`.
- No changes to the `DerivedState` return type.
- No changes to any other function signatures outside `computeDerived` and its callers.
- No refactoring of the call sites beyond converting positional args → object spread.

## Constraints
- From AGENTS.md invariants: all default parameter values must be preserved (`checkinTier = 'medium'`, `virtualTodayOffset = 0`, `selectedSports = []`, `rehabIssues = []`, `rehabExercises = []`, `profileLevel = 'intermediate'`, `profileGoals = []`, `profileEquipment = {}`).
- From user context: `_trainDays` remains in the params interface even though it's unused; must not remove it.
- All 19 call sites in `src/store/index.ts` + 3 in `src/tests/stores/useAppStore.test.ts` must be updated.
- TypeScript `--noEmit` must pass. Tests must pass. Lint must pass.

## Approach
1. Define `ComputeDerivedParams` interface in `src/store/computeDerived.ts` containing all 16 current parameters with their exact types and optionality (keeping defaults).
2. Change `computeDerived(...)` signature to `computeDerived(params: ComputeDerivedParams)`.
3. Add `const { sessions, checkins, ... } = params;` destructuring as the first line of the body.
4. Update all 22 call sites to pass an object literal instead of positional args.

Only two alternatives were considered:
- **Keep positional args with named locals** (`const x = computeDerived(a, b, c...)`) — no improvement, still error-prone at call sites.
- **Builder pattern** — too heavy for a single internal function. The options object is the idiomatic TypeScript pattern for this.

## Task Breakdown
- [ ] 1. Define `ComputeDerivedParams` interface in `src/store/computeDerived.ts` — add before the function, include all 16 params with types.
- [ ] 2. Refactor `computeDerived` signature — switch to single `params: ComputeDerivedParams` arg, add destructuring as first line.
- [ ] 3. Update call site at `src/store/index.ts:187` (`initialDerived`) — pass object with all 16 fields.
- [ ] 4. Update call site at `src/store/index.ts:268` (`initApp` derived) — pass object with `sessions, checkins, sd, td, manualStatus, todayISO, ct, vto, ss, weeklyTemplate, ri, re, settings.level, settings.goals, settings.equipment`.
- [ ] 5. Update call sites at `src/store/index.ts:321,333,407,417,455,473,504,572,588,661,695,716,743,780,829,865` (16 more calls in `setCheckinTier`, `setVirtualTodayOffset`, `handleSaveCheckin`, `handleToggleTraining`, `handleManualOverrideChange`, `handleSaveSettings`, `setSelectedGadgets`, `setSelectedSports`, `setRehabIssues`, `setRehabExercises`, `setProfileLevel`, `setProfileGoals`, `setProfileEquipment`, `activateDemoMode`, `handleResetAll`, `completeOnboarding`) — pass object with `s.sessions, s.checkins, s.startDate, s.trainDays, s.manualOverride, s.todayISO, s.checkinTier, s.virtualTodayOffset, s.selectedSports, s.weeklyTemplate, s.rehabIssues, s.rehabExercises, s.profileLevel, s.profileGoals, s.profileEquipment`.
- [ ] 6. Update 3 call sites in `src/tests/stores/useAppStore.test.ts:454,475,496` — pass object with `s.sessions, s.checkins, s.startDate, s.trainDays, s.manualOverride, s.todayISO, s.checkinTier, s.virtualTodayOffset, s.selectedSports, s.weeklyTemplate, s.rehabIssues, s.rehabExercises, s.profileLevel, s.profileGoals, s.profileEquipment`.
- [ ] 7. Verify — run `npm run type-check && npm test && npm run lint`.

## Risks & Mitigations
- **Risk:** Missing a default value during migration — one of the existing defaults might be overlooked. **Mitigation:** Cross-reference every param in the original signature against the interface; all defaults must have `= value` in the destructuring.
- **Risk:** One of 22 call sites is missed — refactoring doesn't compile. **Mitigation:** TypeScript `--noEmit` will catch every missed site immediately.
- **Risk:** Test assertions break if order of derived state changes — no, body is untouched.

## Rollback Plan
`git checkout -- src/store/computeDerived.ts src/store/index.ts src/tests/stores/useAppStore.test.ts` — all changes are contained to these 3 files. Revert is < 1 minute.
