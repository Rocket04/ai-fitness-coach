# Training Domain

Core training logic: planning, APRE autoregulation, session load, and sport plan modules.

## Files

| File | Description |
|------|-------------|
| `apre/engine.js` | APRE autoregulation engine — Mann tables, RM calculation, weight/calisthenics conversion |
| `planning/planning.ts` | Periodized multi-sport planning engine — 4-phase model (base/build/peak/deload), 8 sport modules |
| `planning/completionRate.ts` | Session and weekly completion rate calculation |
| `planning/exercisePool.ts` | Exercise pool resolution from equivalent exercises |
| `planning/loadAdjustments.ts` | Volume multiplier, mode adjustments (deload/injury/travel) |
| `planning/weeklyPlan.ts` | Full weekly plan view builder |
| `session/sessionLoad.ts` | Foster session load (RPE x duration) |
| `calisthenicsOnboarding.ts` | RM estimation for weighted calisthenics |
| `plans/` | 8 sport plan modules: calisthenics, cycling, running, strength, stretching, swimming, walking, yoga. Calisthenics plan: dead bug → standing woodchopper, glute bridge → bulgarian split squat, face pull → rear delt fly across all phases |

## Key Functions

- `getAdaptedSessionForDate()` — main planning entry point
- `applyReadinessToSession()` — session builder with profile/equipment/rehab filters
- `buildWeeklyPlan()` — multi-sport weekly plan construction from active modules
- `buildWeeklyTemplate()` — smart template generation for calisthenics+running combo
- `applyApre()` / `applyMultiplierToExercises()` — load adjustment chain

## Coverage

- APRE engine: 56 tests, 90%+
- Planning: 55% stmts, 49% branches — largest coverage gap
- Session load: 100%
