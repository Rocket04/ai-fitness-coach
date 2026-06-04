---
name: coverage
description: Run coverage and report instrumented files below 50% threshold.
---

Run the project's coverage and identify files that need attention.

## Steps

1. Run `npm run test:coverage`
   - Capture the full output

2. Parse the coverage report for instrumented files (scope: `src/store/**/*.ts`, `src/domains/**/*.ts`, `src/config/**/*.ts`)
   - Files with < 50% coverage → list with filename, coverage %, estimated effort
   - Files with ≥ 50% coverage → group summary

3. Output:
   ```
   📊 Coverage Report
   
   Below 50% threshold:
   - src/domains/foo.ts — 32% (2 functions untested)
   - src/store/bar.ts — 41% (3 branches uncovered)
   
   All others ≥ 50% across N instrumented files.
   
   Coverage Δ from baseline: to be tracked
   ```
