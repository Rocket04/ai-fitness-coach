# Readiness System

**Sources:**
- `src/domains/recovery/readiness.ts` (107 lines) — threshold logic
- `src/domains/recovery/advice.ts` (180 lines) — coaching advice
- `src/shared/config/constants.js` — threshold constants

## Readiness Tiers

| Trigger | RED | YELLOW | GREEN |
|---------|-----|--------|-------|
| Sleep | < 6h | < 7h | >= 7h |
| Rest HR | >= 76 | >= 71 | < 71 |
| HRV | < 40 | < 55 | >= 55 |
| Pain | >= 5 | >= 3 | < 3 |
| Breathing | bad | not good | good |
| Muscle Soreness | > 4 | >= 4 | < 4 |
| Energy | < 2 | <= 2 | > 2 |
| Mood | < 2 | <= 2 | > 2 |
| Sleep Quality | < 2 | <= 2 | > 2 |
| Stress | > 4 | >= 4 | < 4 |

## Recovery Debt Detection (`detectRecoveryDebt`)

Analyzes last 3 checkins with points system:
- >= 4 points across all checkins → debt detected
- Each abnormal metric contributes 1-2 points (2 for severe deviation, 1 for mild)

## Training Mode Mapping

| Readiness | Session Mode |
|-----------|-------------|
| Green | `full` — normal session |
| Yellow | `yellow` — reduced volume, 1 less set per exercise |
| Red | `minimum` — recovery work only |
| Deload week | `deload` — 40% volume reduction |
| Recovery debt | → `yellow` mode (1 less set per exercise) |

## Manual Override

`getEffectiveReadiness(autoReadiness, manualStatus)` — manual takes priority over automatic.

## Related
- `src/domains/recovery/recoveryScore.ts` — 0-100 quantitative score
- `src/domains/training/planning/loadAdjustments.ts` — mode-based volume adjustment
- `src/domains/training/planning/planning.ts` — `applyReadinessToSession()`
