# Recovery Domain

Recovery assessment: tiered Recovery Score, readiness status, and coach advice generation.

## Files

| File | Description |
|------|-------------|
| `recoveryScore.ts` | z-score based recovery score (0-100), 3 tiers (full/medium/light) with different weights |
| `readiness.ts` | `calcReadiness()` — green/yellow/red based on objective + subjective thresholds |
| `advice.ts` | Coach advice strings, APRE explanations, i18n-ready explanations |

## Key Functions

- `calculateRecoveryScore()` — main entry point, tier-aware
- `calcReadiness()` — status determination
- `detectRecoveryDebt()` — checks last 3 days for accumulated fatigue
- `getCoachAdvice()` / `getApreExplanation()` — explanation generation

## Coverage

- Recovery score: 94.73% stmts
- Readiness: 77.5% stmts
- Advice: 69.66% stmts
