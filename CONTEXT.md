# CONTEXT.md — Domain Glossary for Smart Fitness Coach

## Domain Concepts (one-line definitions)

| Term | Definition |
|------|------------|
| **Recovery Score** | 0-100 composite metric combining HRV, sleep/restHR balance, subjective wellness; drives workout readiness decision |
| **Readiness Status** | Color-coded verdict (green/yellow/red) based on worst of three balance scores |
| **APRE** | Autoregulatory Progressive Resistance Exercise — adjusts loads based on RPE and reps achieved |
| **Check-in** | Daily data entry (HRV, sleep, restHR, pain, mood, stress, motivation) |
| **Session** | Completed workout record with type (A/B/C), exercises, RPE, readiness status |
| **Workout Types** | A, B, C = distinct session templates; morning/evening = non-training entries |
| **12-week Plan** | Pre-built program structure (base → development → integration phases) |
| **Tomorrow Preview** | Forward-looking workout suggestion based on recovery trends |
| **Streak** | Consecutive days with completed check-ins |
| **Dexie** | IndexedDB wrapper library for all persistent data storage |
| **Zustand Store** | Single source of truth for app state, forms, and derived values |
| **Coach Advice** | AI-generated recommendations based on Recovery Score and trends |
| **calisthenicLevel** | Progression level 1-5 for bodyweight exercises in APRE |

## Architecture Layers

```
UI Layer       → React 18 + TypeScript + JSX
                 (TodayPage.jsx uses React.createElement - legacy, do not extend)
Store Layer    → Zustand (useAppStore.ts + useCheckinStore.ts, useSessionStore.ts, ...)
                 — единый источник правды
Domain Layer   → js/core/*.ts (pure functions, without React/Dexie)
Storage Layer  → Dexie/IndexedDB
```

## Key File Paths

- `js/core/types.ts` — All TypeScript interfaces
- `js/core/storage.ts` — Dexie CRUD operations
- `js/stores/useAppStore.ts` — Central store with actions (762 lines)
- `js/ui/pages/TodayPage.jsx` — Main screen (555 lines, uses React.createElement)
- `js/ui/pages/LogPage.jsx` — Session logging
- `js/ui/pages/AnalyticsPage.jsx` — Analytics and trends
- `js/ui/pages/ProfilePage.jsx` — Profile and settings
- `js/ui/pages/MethodologyPage.jsx` — Training methodology
- `js/hooks/useFitnessData.ts` — Exercise configuration hook
- `js/core/apre/engine.js` — APRE engine (56 tests)
- `js/i18n/locales/ru.json` — Russian translations
- `js/i18n/locales/en.json` — English translations

## Data Flow

1. User enters Check-in data
2. `useAppStore` persists to Dexie
3. `_recompute()` calculates Recovery Score and readiness
4. UI displays tomorrow's workout or recovery advice

## Store Files

- `js/stores/useAppStore.ts` — main store with computeDerived
- `js/stores/useCheckinStore.ts` — checkin form state
- `js/stores/useSessionStore.ts` — session/RPE state
- `js/stores/useSettingsStore.ts` — app settings
- `js/stores/useTourStore.ts` — tour state
- `js/stores/useUIStore.ts` — UI state (modals, etc.)

## Core Modules

| Module | Purpose |
|--------|---------|
| `types.ts` | All TypeScript interfaces |
| `storage.ts` | Dexie CRUD operations |
| `readiness.ts` | Readiness calculation |
| `recoveryScore.ts` | Recovery Score algorithm |
| `planning.ts` | Workout planning |
| `apre/engine.js` | APRE load adjustment |
| `stats.ts` | Statistics (streaks, summaries) |
| `analytics.ts` | Trends and warnings |
| `advice.ts` | Coach advice generation |
| `correlations.ts` | Correlation analysis |
| `sessionLoad.ts` | Session load calculation |
| `loadAdjustments.ts` | Weekly multiplier adjustments |

## Configuration Files

- `js/config/constants.js` — Training constants, zones, HRV guides, APRE tables
- `js/config/achievements.js` — Achievement configurations
- `js/config/tooltips.js` — Tooltip definitions
- `js/config/tour-steps.js` — Guided tour steps

## CSS Architecture

- `css/design-tokens.css` — CSS variables (colors, spacing, typography)
- `css/styles.css` — Component styles (imports design-tokens)