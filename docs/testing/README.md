# Test Suite Report — Smart Fitness Coach

> **Status:** `GREEN` — all 67 Vitest test files passing (783 tests)
> **Last verified:** 2026-05-31
> **Vitest version:** 4.1.6

---

## Table of Contents

- [Executive Summary](#executive-summary)
- [Test Infrastructure](#test-infrastructure)
- [E2E Tests](#e2e-tests)
- [Test Inventory](#test-inventory)
  - [Core Domain Tests](#core-domain-tests)
  - [Store & Utility Tests](#store--utility-tests)
  - [Component Tests](#component-tests)
  - [UI Page Tests](#ui-page-tests)
  - [Standalone / Legacy Tests](#standalone--legacy-tests)
- [Coverage Analysis](#coverage-analysis)
  - [Well-Covered Modules](#well-covered-modules)
  - [Under-Covered Modules](#under-covered-modules)
  - [Excluded from Coverage Config](#excluded-from-coverage-config)
- [TDD Compliance Assessment](#tdd-compliance-assessment)
- [Known Issues & Technical Debt](#known-issues--technical-debt)
- [Running the Tests](#running-the-tests)
- [Appendix: Source vs. Test Matrix](#appendix-source-vs-test-matrix)

---

## Executive Summary

The project currently maintains **67 active Vitest test files** covering **783 individual tests**, all passing. The test suite is split across multiple layers:

| Layer | Files | Tests | Status |
|-------|-------|-------|--------|
| Domain unit tests (co-located) | 15 | ~160 | All green |
| Core legacy tests (`js/tests/core/`) | 27 | ~350 | All green |
| React components | 8 | ~60 | All green |
| Store & offset tests | 2 | ~15 | All green |
| UI page integration tests | 3 | ~20 | All green |
| Integration tests | 1 | ~8 | All green |
| Demo domain tests | 1 | ~7 | All green |
| **Total** | **67** | **783** | **100 % pass** |
| E2E (Playwright) | 10 specs | **51** | All green |

**Coverage is 62.57 %** (statements) for the instrumented modules (`js/core/**/*.ts` + `js/stores/**/*.ts` + `js/domains/**/*.ts`). UI code, hooks, and configuration files are **not tracked by the coverage reporter**.

---

## Test Infrastructure

| Item | Configuration |
|------|---------------|
| Runner | Vitest 4.1.6 |
| Environment | `jsdom` |
| Globals | Enabled (`globals: true`) |
| Setup file | `js/tests/setup.ts` |
| Test file pattern | `js/shared/tests/**/*.test.{ts,tsx}`, `js/tests/**/*.test.{ts,tsx}`, `js/domains/**/tests/*.test.{ts,tsx}`, `tests/integration/**/*.test.{ts,tsx}` |
| Coverage provider | `@vitest/coverage-v8` |
| Coverage includes | `js/stores/**/*.ts`, `js/domains/**/*.ts`, `js/config/**/*.ts` |
| Coverage reporters | `text`, `lcov` |
| DOM helpers | `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event` |

The setup file (`js/tests/setup.ts`) polyfills `ResizeObserver` for jsdom, which is required by responsive components such as `TrendChart`.

---

## E2E Tests

> **Runner:** Playwright 1.60.0  
> **Specs:** 51 tests in 10 files  
> **Browsers:** Chromium, Firefox, Mobile (375×812)  
> **Config:** `playwright.config.ts`  

### E2E Inventory

| # | File | Flow | Notes |
|---|------|------|-------|
| 1 | `golden-path.spec.ts` | Golden path: onboarding→checkin→training→adaptation | Full user journey |
| 2 | `onboarding.spec.ts` | Onboarding wizard (5-step flow) | Validation, tier auto-detect |
| 3 | `checkin.spec.ts` | Check-in form | Fill, submit, tier selector, validation errors |
| 4 | `recovery.spec.ts` | Recovery score | Ring rendering, status pill, metric panel |
| 5 | `workout.spec.ts` | Workout logging | Session creation, APRE adjustment |
| 6 | `analytics.spec.ts` | Analytics page | Charts, toggles, empty state, warnings |
| 7 | `profile.spec.ts` | Profile settings | Tier selector, achievements, language switcher |
| 8 | `navigation.spec.ts` | Bottom nav | Tab switching, active state |
| 9 | `guest.spec.ts` | Guest mode | Badge, start tracking, data persistence |
| 10 | `data.spec.ts` | Data management | Import, export, clear, demo mode |
| 11 | `settings.spec.ts` | App settings | Theme, notifications, units, about |

### Running E2E Tests

```powershell
Set-Location -Path 'c:\Projects\fitness-tracker'

# All specs, all projects (headless)
npm run test:e2e

# Interactive UI mode
npm run test:e2e:ui

# Headed browsers for debugging
npm run test:e2e:headed

# Step-through with Playwright inspector
npm run test:e2e:debug

# Single project
npx playwright test --project=chromium
```

**Prerequisite:** `npm run dev` must be running on `http://localhost:3000`.

### E2E Architecture

- **Page Object Models** (`e2e/pages/`) — encapsulate locators and actions per page.
- **Fixtures** (`e2e/fixtures/`) — auth helpers, seed data factories.
- **Utils** (`e2e/utils/`) — custom assertions, stable selector helpers.
- **Projects** — `chromium`, `firefox`, `mobile` (iPhone 13 viewport).

See `e2e/README.md` for the full guide.

---

## Test Inventory

### Core Domain Tests

Located in `js/tests/core/` and `js/domains/*/tests/`. These exercise the pure/domain logic.

| Area | Files | Key Tests | Coverage |
|------|:-----:|-----------|:--------:|
| APRE engine | 1 | 56 — Mann tables, RM calc, conversions, calisthenics | 90%+ |
| Planning | 3 | 29 — scheduling, weekly plan, completion rate | 55%/90% |
| Recovery | 4 | 47 — recoveryScore, readiness, advice, correlations | 78-95% |
| Analytics | 3 | 28 — stats, streak, trends, warnings | 62-95% |
| Profile | 2 | 20 — exercise database, rehab protocol | 90%+ |
| Achievements | 2 | 16 — badge unlock, progress, streak | 92% |
| Import | 3 | 46 — CSV parser, schemas, merge | 90-100% |
| Checkin | 1 | 9 — validation rules | 100% |
| Storage | 3 | 33 — CRUD, demo mode | 57% |
| Helpers | 1 | 5 — date utilities | 55% |
| Demo data | 1 | 7 — synthetic data generation | 50% |
| Load adjustments | 1 | 18 — volume multiplier, mode | 71% |
| Adherence | 1 | 7 — adherence multiplier | (new) |
| Session load | 1 | 6 — RPE x duration | 100% |
| Tier derivation | 1 | 8 — tier auto-detection | (new) |

**Subtotal:** 27 files · ~350 tests (core legacy) + 15 files · ~160 tests (domain co-located)

### Store & Utility Tests

| # | File | Tests | Target Module(s) | Notes |
|---|------|-------|------------------|-------|
| 17 | `deriveTier.test.ts` | 8 | Tier derivation logic | Standalone utility (not tied to a single core file) |
| 18 | `stores/useAppStore.test.ts` | 11 | `js/stores/useAppStore.ts` | Main Zustand store — user actions & state transitions |
| 19 | `stores/useAppStore.offset.test.ts` | 4 | `js/stores/useAppStore.ts` | Virtual-date offset behaviour |

**Subtotal:** 3 files · 23 tests

### Component Tests

Located in `js/tests/components/`. These render React components in jsdom and assert on DOM output.

| # | File | Tests | Target Component | Notes |
|---|------|-------|------------------|-------|
| 20 | `CorrelationCard.test.tsx` | 6 | `CorrelationCard.jsx` | Stats card rendering |
| 21 | `EmptyState.test.tsx` | 6 | `EmptyState.jsx` | Empty-state illustration & CTA |
| 22 | `MiniSparkline.test.tsx` | 4 | `MiniSparkline.jsx` | SVG sparkline edge cases (null, empty, NaN) |
| 23 | `ScaleSelector.test.tsx` | 5 | `ScaleSelector.jsx` | 1-5 scale button grid |
| 24 | `Skeleton.test.tsx` | 2 | `Skeleton.jsx` | Loading placeholder |
| 25 | `StatBox.test.tsx` | 3 | `StatBox.jsx` | Metric box with trend arrow |

**Subtotal:** 6 files · 26 tests

### UI Page Tests

Located in `js/tests/ui/`. These exercise full pages with heavy `vi.mock()` usage for stores, i18n, and child components.

| # | File | Tests | Target Page | Notes |
|---|------|-------|-------------|-------|
| 26 | `CheckinForm.test.tsx` | 6 | `CheckinForm.jsx` | Validation errors, tier saving |
| 27 | `OnboardingWizard.test.tsx` | 7 | `OnboardingWizard.jsx` | Step progression, tier auto-detection |
| 28 | `TodayPage.test.tsx` | 7 | `TodayPage.jsx` | Recovery score display, weekly strip |

**Subtotal:** 3 files · 20 tests

### Standalone / Legacy Tests

None. All test code lives under `js/tests/` and is executed by Vitest. The previous legacy file `js/core/engine.test.js` (CommonJS harness, broken in ESM) was removed after migrating its `calculateSessionLoad` scenarios to `js/tests/core/sessionLoad.test.ts`.

---

## Coverage Analysis

Generated with `npx vitest run --coverage`.

### Overall

| Metric | Value |
|--------|-------|
| Statements | 62.57 % |
| Branches | 57.1 % |
| Functions | 70.84 % |
| Lines | 62.95 % |

### Well-Covered Modules (75%+ stmts)

| Module | Stmts | Branches | Funcs | Lines |
|--------|-------|----------|-------|-------|
| `validation.ts` | 100 % | 100 % | 100 % | 100 % |
| `sessionLoad.ts` | 100 % | 100 % | 100 % | 100 % |
| `checkinSlice.ts` | 100 % | 100 % | 100 % | 100 % |
| `importSchemas.ts` | 100 % | 95.23 % | 100 % | 100 % |
| `correlations.ts` | 95.09 % | 71.07 % | 100 % | 95.52 % |
| `recoveryScore.ts` | 94.73 % | 80.48 % | 100 % | 96.15 % |
| `exerciseDatabase.ts` | 92.53 % | 77.77 % | 94.11 % | 94.73 % |
| `achievements.ts` | 92.68 % | 93.75 % | 92.85 % | 91.17 % |
| `completionRate.ts` | 90 % | 77.27 % | 88.88 % | 100 % |
| `csvParser.ts` | 90.14 % | 75.34 % | 100 % | 97.61 % |
| `rehabProtocol.ts` | 90.38 % | 65.85 % | 100 % | 97.72 % |

### Under-Covered Modules (<50% stmts)

| Module | Stmts | Branches | Funcs | Lines | Why it matters |
|--------|-------|----------|-------|-------|----------------|
| `useTourStore.ts` | 0 % | 0 % | 0 % | 0 % | Tour state (Zustand) — 111 lines, no tests |
| `onboardingStorage.ts` | 9.09 % | 0 % | 0 % | 10 % | Onboarding persistence — localStorage wrapper |
| `types.ts` | 0 % | 0 % | 0 % | 0 % | Type-only file; no runtime code to cover |
| `storage.ts` | 57.57 % | 39.62 % | 77.14 % | 59.86 % | IndexedDB wrapper; error paths untested |
| `planning.ts` | 55.19 % | 48.69 % | 76 % | 57.23 % | Core planning engine — largest coverage gap |
| `demoData.ts` | 50 % | 31.57 % | 66.66 % | 50.53 % | Profile generation untested |
| `useAppStore.ts` | 26.5 % | 18 % | 26.15 % | 26.38 % | 950-line orchestrator; integration-level |
| `uiSlice.ts` | 42.85 % | 100 % | 42.85 % | 42.85 % | Basic UI state setters |
| `sessionSlice.ts` | 47.82 % | 0 % | 69.23 % | 47.82 % | Session form state |

### Excluded from Coverage Config

The following code is **not instrumented at all** by the current coverage settings:

- **All UI components** (`js/ui/components/*.jsx|tsx`) — 30+ files
- **All UI pages** (`js/ui/pages/*.jsx|tsx`) — 6 files
- **React hooks** (`js/hooks/*.ts`) — 1 file (re-export stubs)
- **Configuration** (`js/config/*`) — 3 files (re-export stubs)
- **i18n layer** (`js/shared/i18n/*`) — 1 directory
- **App entry** (`js/app.tsx`)
- **E2E tests** (`e2e/`) — tested by Playwright, not Vitest

---

## TDD Compliance Assessment

### What "TDD" means in this project

Per the project skill and the swarm plan (`test-suite-green-54cd62.md`):

1. **Vertical slices, not horizontal** — fix one test → verify → next test.
2. **Test behaviour, not implementation** — verify public interfaces and user-facing outcomes.
3. **Minimal changes** — change only enough to make the current test pass.
4. **Never refactor while RED** — get to green first.
5. **Type-check after every change** — `npm run type-check`.

### Current compliance

| Criterion | Verdict | Evidence |
|-----------|---------|----------|
| Tests assert public interfaces | **Yes** | All core tests import named exports and assert return values. Store tests mock storage and assert state transitions. |
| Component tests assert DOM, not internals | **Yes** | `@testing-library/react` queries and `toBeInTheDocument()` / `toBeNull()` checks. |
| Page tests mock stores, assert user flow | **Yes** | `TodayPage`, `OnboardingWizard`, and `CheckinForm` tests use `vi.mock()` for stores and assert visible text / step progression. |
| No speculative test code | **Mostly** | A few tests contain multiple `expect` calls in a single `it` block (e.g., `MiniSparkline` null/undefined checks). This is minor over-assertion, not harmful. |
| Tests are discoverable & runnable | **Yes** | `npm test` (=`vitest run`) discovers all 28 files automatically. |
| Every bug fix accompanied by a regression test | **Partial** | The test suite is green now, but historical commit history would be needed to confirm. |

### Gaps

- There is no **failing test** committed first for new features — this is a process check that can only be enforced by PR review, not tooling.

---

## Known Issues & Technical Debt

| # | Issue | Severity | File(s) | Recommended Fix |
|---|-------|----------|---------|---------------|
| 1 | `planning.ts` has **55 %** coverage with **49 %** branches | High | `js/domains/training/planning/planning.ts` | Add tests for equipment filtering, profile-based set/rep adjustment, rehab exercise injection. |
| 2 | `useTourStore.ts` has **0 %** coverage | Medium | `js/domains/onboarding/useTourStore.ts` | Add unit tests for tour step navigation, persistence, reset. |
| 3 | `useAppStore.ts` is huge (950+ lines) and only ~26 % covered | Medium | `js/stores/useAppStore.ts` | Add integration tests for orchestrator actions with mocked storage. |
| 4 | `storage.ts` has only **57 %** coverage | Medium | `js/data/storage.ts` | Add tests for error handling, backup restores, export edge cases. |
| 5 | `onboardingStorage.ts` has **9 %** coverage | Low | `js/domains/onboarding/onboardingStorage.ts` | Add unit tests for get/set/clear onboarding status. |
| 6 | Coverage config ignores UI layer | Low | `vite.config.ts` | Consider expanding `coverage.include` to `js/ui/**/*.{ts,tsx,jsx}`. |

---

## Running the Tests

```powershell
# Run all tests (fast)
Set-Location -Path 'c:\Projects\fitness-tracker'
npm test

# Run with coverage (slow)
npm run test:coverage

# Watch mode
npm run test:watch

# Run a single group
npx vitest run js/tests/core/
npx vitest run js/tests/components/
npx vitest run js/tests/ui/

# Type-check (required before declaring completion per AGENTS.md)
npm run type-check
```

---

## Appendix: Coverage Summary by Module

| Module | Stmts | Branches | Funcs | Lines |
|--------|:-----:|:--------:|:-----:|:-----:|
| **Core domain** (js/core/) | 72.67 % | 65.55 % | 83.87 % | 74.57 % |
| **Core import** (js/core/import/) | 90.14 % | 75.34 % | 100 % | 97.61 % |
| **Store** (js/stores/) | 24.49 % | 17.19 % | 22.36 % | 24.21 % |
| **Store slices** (js/stores/slices/) | 65.21 % | 0 % | 77.77 % | 65.21 % |
| **Overall** | **62.57 %** | **57.1 %** | **70.84 %** | **62.95 %** |

---

## Changelog

| Date | Change |
|------|--------|
| 2026-05-31 | Updated to 67 files / 783 tests / 62.57 % coverage. Added domain co-located tests, integration tests, E2E specs. New sections: exercise pools, adherence multiplier, ExerciseConfigModal. |
| 2026-05-26 | Migrated `engine.test.js` → `js/tests/core/sessionLoad.test.ts` (6 tests). Suite at 28 files / 250 tests. |
| 2026-05-26 | Initial report. 27 Vitest files, 244 tests, 43.76 % coverage. |
