# Recovery Score

**Source:** `src/domains/recovery/recoveryScore.ts` (131 lines)

## Tier Weights

| Tier | HRV | Sleep | RHR | Subjective | Source |
|------|-----|-------|-----|------------|--------|
| `full` | 0.4 | 0.3 | 0.1 | 0.2 | Gadgets: hrv_monitor |
| `medium` | — | 0.3 | 0.3 | 0.4 | Gadgets: smart_watch, hr_monitor |
| `light` | — | — | — | 1.0 | Gadgets: manual only |

## Algorithm (`calculateRecoveryScore`)

Z-score model with 14-day rolling baseline + hard-threshold fallback:

1. **HRV score** (0-10): z-score vs 14-day avg. Fallback: >=70→10, >=55→7, >=40→4, <40→1
2. **Sleep score** (0-10): linear `hours/8 * 10`. Fallback: 5
3. **RHR score** (0-10): inverse z-score (lower=better). Fallback: <=60→10, <=70→7, <=76→4, >76→1
4. **Subjective score** (0-10): `(energy + mood + (5-soreness)) / 3 * 2`. Always available.
5. **Composite**: weighted sum → scaled to 0-100

## Key Functions

- `calculateRecoveryScore(checkin, allCheckins, tier?)` → 0-100
- `getWeightsForTier(tier)` → weight config

## Related

- `src/domains/recovery/readiness.ts` — red/yellow/green thresholds
- `src/domains/recovery/advice.ts` — coaching advice from score
- `src/shared/config/constants.js` — `RECOVERY_WEIGHTS`, `SUBJECTIVE_THRESHOLDS`
