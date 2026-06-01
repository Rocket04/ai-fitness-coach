# Analytics Domain

## Correlation Tests

**Last updated:** 2026-05-31 01:33

Integration test `sleepToRecovery produces different deltas for full vs medium tiers with no-HRV data` added to `tests/integration/seam-tests.test.ts`. This verifies that correlation functions (`sleepToRecovery`, `stressToRecovery`, `energyToRecovery`) receive and propagate the tier parameter to `calculateRecoveryScore` — with no-HRV check-ins, medium tier produces different internal scores than full tier due to different weight distributions (`WEIGHTS_MEDIUM` vs `WEIGHTS_FULL`).
