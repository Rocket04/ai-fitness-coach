# Correlation Engine

**Source:** `src/domains/analytics/correlations.ts` (196 lines)

## 6 Correlations

| Function | What It Measures |
|----------|-----------------|
| `sleepToRecovery(checkins, tier?)` | Avg recovery score with >=7h sleep vs <7h sleep |
| `sleepQualityToHrv(checkins)` | Avg HRV with sleep quality >=4 vs <4 |
| `stressToRecovery(checkins, tier?)` | Recovery score at low stress (1-2) vs high stress (3+) |
| `energyToRecovery(checkins, tier?)` | Recovery score at energy >=4 vs <4 |
| `hrvToReadiness(checkins)` | % green readiness when HRV above vs below baseline |
| `weightTrend(checkins)` | Linear regression slope (kg/week change) |

## Output

All return `CorrelationResult[]` with `{ title, icon, insight, deltaPercent, sampleSize }`.

`getAllCorrelations(checkins, tier?)` runs all 6 at once.

## Related
- `src/domains/analytics/analytics.ts` — trend detection, period comparison, overtraining warning
- `src/domains/analytics/stats.ts` — streak tracking, weekly/monthly stats
- `src/domains/analytics/weekReview.ts` — week-over-week comparison
