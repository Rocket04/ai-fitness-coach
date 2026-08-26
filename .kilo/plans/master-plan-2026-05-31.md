# Master Plan — Smart Fitness Coach (2026-05-31)

**Status:** Comprehensive audit completed. Plan covers security, documentation, architecture, product gaps, and CI/CD.

---

## Phase 0: Critical Fixes (Do Now)

### 0.1 Rotate OpenRouter API Key
- **Severity:** HIGH
- **Why:** Key `sk-or-v1-e94f...` exists in `.env` and was previously exposed in git history (even if amended, reflog retains it). Must be considered compromised.
- **Action:** Generate new key on OpenRouter, update `.env`, revoke old key.
- **Files:** `.env`

### 0.2 Fix .gitignore — Remove package.json and knip.json
- **Severity:** HIGH
- **Why:** Both files are committed to git but listed in `.gitignore`. Future changes (version bumps, dependency updates) will be silently untracked.
- **Action:** Remove `knip.json` and `package.json` entries from `.gitignore`.
- **Files:** `.gitignore`

### 0.3 useOnlineStatus.ts Default Export (Already Fixed)
- **Severity:** CRITICAL (was blocking app render)
- **Status:** FIXED in this session. Changed `export * from` to `export { default, useOnlineStatus } from` in `js/hooks/useOnlineStatus.ts`.
- **Verification:** 783 tests pass, type-check clean, golden path audit passes.

---

## Phase 1: Documentation Overhaul

### 1.1 Update docs/README.md
- **Why:** Structure table lists nonexistent directories (`maintenance/`, `agents/AGENTS.md`), wrong domain paths (`planning/`, `storage/`).
- **Action:** Rewrite directory table to match reality: `domains/{analytics,core,ui}`, `guides/`, `reference/`, `reports/`, `sessions/`, `testing/`, `vision/`. Remove broken links.
- **Files:** `docs/README.md`

### 1.2 Update docs/reference/PROJECT_CONTEXT.md
- **Why:** Test count says "724+" (now 783), claims "Фаза 5 — 20%" when architecture migration is 100% complete, says "TypeScript 6.x" (verify actual version), parking lot items already implemented.
- **Action:** Update test count, phase status, TypeScript version, mark implemented parking lot items.
- **Files:** `docs/reference/PROJECT_CONTEXT.md`

### 1.3 Update docs/reference/VISION.md
- **Why:** Calls project "Aetos" (now "Smart Fitness Coach"), describes Stage 0 "Digital Journal" as current (product is between Stage 1-2), doesn't reflect 8 sports, tiered check-in, demo mode.
- **Action:** Rename to "Smart Fitness Coach", update stage to current reality, add implemented features.
- **Files:** `docs/reference/VISION.md`

### 1.4 Update docs/testing/README.md
- **Why:** Says "250 tests" (now 783), inventory missing domain tests and seam tests, last verified 2026-05-26.
- **Action:** Update test count, add domain test inventory, update verification date.
- **Files:** `docs/testing/README.md`

### 1.5 Update docs/guides/I18N_SETUP.md
- **Why:** Claims language switcher is not activated, but ProfilePage has RU/EN buttons.
- **Action:** Update "Current Status" section to reflect active language switcher.
- **Files:** `docs/guides/I18N_SETUP.md`

### 1.6 Update docs/guides/CONVENTIONS.md
- **Why:** Import paths reference `js/core/` instead of `js/domains/`, mentions `memory-bank/` directory.
- **Action:** Update import path examples, verify memory-bank reference.
- **Files:** `docs/guides/CONVENTIONS.md`

### 1.7 Delete Duplicate File
- **Why:** `docs/onboarding-e2e-report.md` is a duplicate of `docs/reports/onboarding-e2e-report.md`.
- **Action:** Delete `docs/onboarding-e2e-report.md`.
- **Files:** `docs/onboarding-e2e-report.md`

### 1.8 Archive Stale Reports
- **Why:** `vision/old_Production-Ready_Fitness_Coach_8de88bbd.md` is almost entirely outdated (references deleted NutritionPage, old architecture, `app.js`). `reports/rnd-report.md` proposals are mostly implemented.
- **Action:** Move to `docs/reports/archive/` or add "ARCHIVED" header with date.
- **Files:** `docs/vision/old_Production-Ready_Fitness_Coach_8de88bbd.md`, `docs/reports/rnd-report.md`

### 1.9 Update AGENTS.md Architecture Section
- **Why:** References `js/core/` as a key directory, but it doesn't exist. Core files are in `js/domains/`.
- **Action:** Update core files list to point to actual `js/domains/` paths.
- **Files:** `AGENTS.md`

### 1.10 Populate docs/domains/
- **Why:** AGENTS.md requires domain READMEs for core changes. Only 3 of 10 domains have docs.
- **Action:** Create READMEs for: `training/`, `recovery/`, `checkin/`, `demo/`, `import/`, `notifications/`, `onboarding/`, `profile/`.
- **Files:** `docs/domains/{training,recovery,checkin,demo,import,notifications,onboarding,profile}/README.md`

---

## Phase 2: Architecture Cleanup

### 2.1 Remove Dead Code
- **Why:** `handleMarkMorning`/`handleMarkEvening` are commented out with TODO in `js/store/index.ts:485-529` and `js/shared/types.ts:404-406`.
- **Action:** Delete commented-out functions and TODO comments.
- **Files:** `js/store/index.ts`, `js/shared/types.ts`

### 2.2 Remove Re-export Proxies
- **Why:** `js/config/` (3 files) are empty proxies to `js/shared/config/`. Adds unnecessary indirection.
- **Action:** Update imports in `app.tsx`, `achievements.ts`, `readiness.ts`, `engine.js` to use `js/shared/config/` directly. Delete `js/config/`.
- **Files:** `js/config/achievements.js`, `js/config/constants.js`, `js/config/tour-steps.js`, and 4 consumer files.

### 2.3 Unify Test Locations
- **Why:** Tests exist in both `js/tests/core/` and `js/domains/*/tests/`. Some files are duplicated (e.g., planning tests in both locations).
- **Action:** Choose co-located `js/domains/*/tests/` as canonical. Move or delete duplicates from `js/tests/core/`. Keep `js/tests/` for integration/UI tests only.
- **Files:** Multiple test files across `js/tests/core/` and `js/domains/*/tests/`.

### 2.4 Reduce `any` Usage in Store
- **Why:** `js/store/index.ts` uses `as any` at least 12 times. Violates AGENTS.md rule.
- **Action:** Replace with proper types or `unknown` with guards.
- **Files:** `js/store/index.ts`

---

## Phase 3: Test Coverage Gaps

### 3.1 useTourStore.ts — 0% Coverage
- **Why:** 111 lines, guided tour state management, completely untested.
- **Action:** Add unit tests for tour step navigation, persistence, reset.
- **Target:** 80%+ coverage.

### 3.2 onboardingStorage.ts — 9% Coverage
- **Why:** 40 lines, localStorage wrapper, barely tested.
- **Action:** Add unit tests for get/set/clear onboarding status.
- **Target:** 100% coverage.

### 3.3 planning.ts — 55% Coverage (Core Logic)
- **Why:** 430 lines, the heart of the app. Branch coverage only 48.69%. Uncovered: equipment filtering, profile-based adjustments, rehab injection.
- **Action:** Add tests for branch paths: equipment filtering, level-based set/rep adjustment, rehab exercise injection, sport combination.
- **Target:** 80%+ coverage.

### 3.4 demoData.ts — 50% Coverage
- **Why:** `generateDemoDataForProfile()` and `DEMO_PROFILES` are untested.
- **Action:** Add tests for profile-specific demo data generation.
- **Target:** 80%+ coverage.

### 3.5 useAppStore.ts — 26.5% Coverage
- **Why:** 950 lines, orchestrator actions are integration-level. Key untested paths: `handleToggleTraining`, `completeOnboarding`, `activateDemoMode`.
- **Action:** Add integration tests for orchestrator actions with mocked storage.
- **Target:** 50%+ coverage (realistic for orchestrator).

---

## Phase 4: Product Gaps (from Golden Path Audit)

### 4.1 Adaptation Banner
- **Why:** Golden path Scene 4 describes "🔼 Прогресс! Объём увеличен на 20%" banner. Audit found no adaptation indicators after seeding high-adherence data.
- **Action:** Implement adherence-based volume notification in TodayPage. Show banner when `weeklyAdherenceMultiplier !== 1.0`.
- **Files:** `js/ui/pages/TodayPage.jsx`, possibly `js/domains/training/planning/loadAdjustments.ts`.

### 4.2 "Why?" Explanation Drill-down
- **Why:** Golden path Scene 5 describes tapping "Why?" to see detailed recovery breakdown. Audit found warning text but no explanation mechanism.
- **Action:** Add expandable "Почему?" section to recovery card showing: HRV trend, RHR trend, sleep trend, probable cause, recommendation.
- **Files:** `js/ui/pages/TodayPage.jsx`, `js/domains/recovery/advice.ts`.

### 4.3 Quick Check-in (3 Fields)
- **Why:** `smart-fitness-coach-audit.md` lists this as priority #1. Current check-in has too many fields for daily use.
- **Action:** Implement "Quick mode" with only sleep hours, RHR, and subjective well-being (1 slider). Full mode available via "Подробнее" toggle.
- **Files:** `js/ui/pages/CheckinForm.jsx`.

### 4.4 APRE Toast Notification
- **Why:** Audit lists as priority #2. After AMRAP set, user should see immediate "+2.5 kg next week" feedback.
- **Action:** Show toast notification when APRE engine computes weight change.
- **Files:** `js/ui/components/` (new Toast component), `js/domains/training/apre/engine.js`.

### 4.5 Comparative Recovery Line
- **Why:** Audit lists as priority #3. Recovery ring should show "vs. last week" comparison.
- **Action:** Add small text below recovery score: "+5 vs. прошлая неделя" or "-8 vs. прошлая неделя".
- **Files:** `js/ui/pages/TodayPage.jsx`.

### 4.6 Weekly Overview Card
- **Why:** Audit lists as priority #4. User should see week summary without navigating to Analytics.
- **Action:** Add compact weekly summary card on TodayPage: sessions completed, average recovery, streak.
- **Files:** `js/ui/pages/TodayPage.jsx`, `js/ui/components/` (new WeeklyOverviewCard).

---

## Phase 5: CI/CD Improvements

### 5.1 Add Lint + Format Checks to CI
- **Why:** `npm run lint` and `npm run format:check` are not executed in CI. Code quality gates are missing.
- **Action:** Add lint and format steps to `.github/workflows/ci.yml` before the test step.
- **Files:** `.github/workflows/ci.yml`

### 5.2 Consolidate Redundant E2E Workflows
- **Why:** `ci.yml` and `e2e.yml` both run E2E tests on every push. Redundant.
- **Action:** Remove E2E job from `ci.yml`, keep standalone `e2e.yml`.
- **Files:** `.github/workflows/ci.yml`, `.github/workflows/e2e.yml`

### 5.3 Fix Knip Schema URL
- **Why:** `knip.json` references `knip@5/schema.json` but `knip@6.14.1` is installed.
- **Action:** Update `$schema` to `https://unpkg.com/knip@6/schema.json`.
- **Files:** `knip.json`

---

## Phase 6: Security Hardening

### 6.1 Tighten Production CSP
- **Why:** `style-src 'unsafe-inline'` is present in production. While needed for inline critical CSS, a nonce-based approach is more secure.
- **Action:** Generate nonce per request, apply to inline `<style>` block and React `style={}` objects.
- **Files:** `vite.config.ts`, `index.html`.
- **Note:** This is complex for a static PWA. Consider if the security gain justifies the complexity.

### 6.2 Add Auto-backup Before clearAllData()
- **Why:** Security audit recommends backup before destructive operations.
- **Action:** Export current IndexedDB state to localStorage before `clearAllData()`. Offer "Undo" for 30 seconds.
- **Files:** `js/data/storage.ts`.

### 6.3 Tighten Zod Schemas
- **Why:** Import schemas use `.passthrough()` instead of `.strict()`. Allows unexpected fields.
- **Action:** Switch to `.strict()` on import validation schemas.
- **Files:** `js/domains/import/importSchemas.ts`.

---

## Execution Order

| Priority | Phase | Effort | Impact |
|----------|-------|--------|--------|
| 1 | Phase 0: Critical Fixes | Low | Prevents data loss, security breach |
| 2 | Phase 1: Documentation | Medium | Eliminates confusion, onboarding friction |
| 3 | Phase 5: CI/CD | Low | Catches issues earlier |
| 4 | Phase 2: Architecture | Medium | Reduces tech debt, improves maintainability |
| 5 | Phase 3: Test Coverage | High | Prevents regressions in core logic |
| 6 | Phase 4: Product Gaps | High | Delivers user-facing value |
| 7 | Phase 6: Security | Medium | Hardens production readiness |

---

## Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Unit tests | 783 | 900+ |
| Test coverage (overall) | 62.57% | 75%+ |
| Test coverage (core domains) | 72.67% | 85%+ |
| Docs files needing update | 7 | 0 |
| Dead code instances | 3 | 0 |
| CI quality gates | 0 | 2 (lint + format) |
| Golden path scenes passing | 4/5 | 5/5 |
| Security findings (high) | 1 | 0 |
