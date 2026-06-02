# Consolidate Test Files — Co-location Migration

Status: done
Commit: d0609dc "test: consolidate src/tests/core/ into co-located domain tests"
Owner: QA Engineer
Started: 2026-06-02
Completed: 2026-06-02

## Goal

Eliminate the split between `src/tests/core/` and `src/domains/*/tests/` by moving all 28 tests into co-located `src/domains/*/tests/` directories, plus `src/shared/tests/` and a new `src/data/tests/` for non-domain code, then removing `src/tests/core/`. Operators get a single source of truth per module — no more silent drift between the two locations — and maintenance surface is halved (one file per module instead of two).

## Non-Goals

- Does NOT touch `src/tests/components/`, `src/tests/stores/`, `src/tests/ui/`, `src/tests/deriveTier.test.ts`, or `src/tests/setup.ts` — those test other layers or are top-level fixtures.
- Does NOT change test logic, assertions, mocks, or vi.fn definitions — only file locations and import paths.
- Does NOT refactor or consolidate test infrastructure.
- Does NOT modify production code in `src/domains/`, `src/shared/`, or `src/data/`.
- Does NOT add or remove tests — every currently-passing `describe`/`it`/`test` must still pass after the move.

## Constraints

- From AGENTS.md: 4 test discovery patterns exist: `src/shared/tests/**/*.test.{ts,tsx}`, `src/tests/**/*.test.{ts,tsx}`, `src/domains/**/tests/*.test.{ts,tsx}`, `tests/integration/**/*.test.{ts,tsx}`. There is **no** `src/data/tests/` pattern — adding one requires updating `vitest.config.ts` `test.include`.
- From AGENTS.md: every function should have a regression test; "zero test loss" is a hard invariant.
- From AGENTS.md: features are labeled `implemented` / `partial` / `planned` / `placeholder` / `removed` — this plan keeps every test as `implemented`.
- From user context: "не трогай `expect`, моки" — test internals are read-only.
- From user context: do not delete `src/tests/components/`, `src/tests/stores/`, `src/tests/ui/`.
- Hard deadlines: none.

## Approach

Categorize the 28 files in `src/tests/core/` into three buckets based on which source code they exercise:

| Bucket | Count | Strategy |
|--------|-------|----------|
| **A. Domain counterparts (drifted)** | 19 | Both core and domain files exist but have diverged. Diff each pair, copy unique test blocks from core into the domain file, fix import paths. |
| **B. Domain-orphan (needs new test dir/file)** | 6 | No domain counterpart exists yet. `advice.test.ts`, `readiness.test.ts`, `recoveryScore.test.ts` need a new `src/domains/recovery/tests/` dir (recovery is missing one entirely). `adherenceMultiplier.test.ts`, `exercisePool.test.ts`, `planningPools.test.ts` go into the existing `src/domains/training/tests/`. |
| **C. Non-domain code** | 3 | `helpers.test.ts` merges into existing `src/shared/tests/helpers.test.ts` (single import-path diff). `storage.test.ts` and `storage.demo.test.ts` move to a new `src/data/tests/` dir (requires vitest config update). |

**Sequence:** capture baseline → resolve buckets A, B, C → update vitest config → delete `src/tests/core/` → verify zero test loss.

**Alternatives considered:**
1. Keep `src/tests/core/` and add a deprecation notice — rejected; perpetuates drift and the user's brief explicitly says to delete it.
2. Move storage tests under `src/tests/storage/` (keeping the `src/tests/**` umbrella) — rejected; breaks the co-location convention used by the rest of the project and means storage tests sit next to UI/store/component tests that test different layers.
3. Delete `src/tests/core/` first, then handle merges — rejected; you'd lose the unique tests that haven't been migrated yet. Must migrate first, delete last.

## Task Breakdown

### Phase 1 — Baseline

- [x] 1. **Capture** — `npx vitest run --reporter=verbose` from `src/tests/core/` → record total `Tests` count and save to `docs/sessions/2026-06-02-baseline-test-count.md` for later diff. *Acceptance:* baseline file exists with a single integer (passing test count).

### Phase 2 — Merge domain duplicates (Bucket A: 19 files)

For each pair: diff `src/tests/core/<name>.test.ts` against its domain counterpart, copy unique test blocks into the domain file, adjust import paths. After each merge, run that single file to confirm parity.

- [x] 2. **Merge** `src/tests/core/achievements.test.ts` → `src/domains/achievements/tests/achievements.test.ts`. *Acceptance:* domain file runs green, all originally-unique-to-core tests now pass there.
- [x] 3. **Merge** `src/tests/core/analytics.test.ts` → `src/domains/analytics/tests/analytics.test.ts`. *Acceptance:* same as #2.
- [x] 4. **Merge** `src/tests/core/apre.test.ts` → `src/domains/training/tests/apre.test.ts`. *Acceptance:* same as #2.
- [x] 5. **Merge** `src/tests/core/completionRate.test.ts` → `src/domains/training/tests/completionRate.test.ts`. *Acceptance:* same as #2.
- [x] 6. **Merge** `src/tests/core/correlations.test.ts` → `src/domains/analytics/tests/correlations.test.ts`. *Acceptance:* same as #2.
- [x] 7. **Merge** `src/tests/core/csvParser.test.ts` → `src/domains/import/tests/csvParser.test.ts`. *Acceptance:* same as #2.
- [x] 8. **Merge** `src/tests/core/demoData.test.ts` → `src/domains/demo/tests/demoData.test.ts`. *Acceptance:* same as #2.
- [x] 9. **Merge** `src/tests/core/exerciseDatabase.test.ts` → `src/domains/profile/tests/exerciseDatabase.test.ts`. *Acceptance:* same as #2.
- [x] 10. **Merge** `src/tests/core/exerciseTracking.test.ts` → `src/domains/training/tests/exerciseTracking.test.ts`. *Acceptance:* same as #2.
- [x] 11. **Merge** `src/tests/core/importSchemas.test.ts` → `src/domains/import/tests/importSchemas.test.ts`. *Acceptance:* same as #2.
- [x] 12. **Merge** `src/tests/core/loadAdjustments.test.ts` → `src/domains/training/tests/loadAdjustments.test.ts`. *Acceptance:* same as #2.
- [x] 13. **Merge** `src/tests/core/mergeImportedData.test.ts` → `src/domains/import/tests/mergeImportedData.test.ts`. *Acceptance:* same as #2.
- [x] 14. **Merge** `src/tests/core/planning.test.ts` → `src/domains/training/tests/planning.test.ts`. *Acceptance:* same as #2.
- [x] 15. **Merge** `src/tests/core/rehabProtocol.test.ts` → `src/domains/profile/tests/rehabProtocol.test.ts`. *Acceptance:* same as #2.
- [x] 16. **Merge** `src/tests/core/sessionLoad.test.ts` → `src/domains/training/tests/sessionLoad.test.ts`. *Acceptance:* same as #2.
- [x] 17. **Merge** `src/tests/core/stats.test.ts` → `src/domains/analytics/tests/stats.test.ts`. *Acceptance:* same as #2.
- [x] 18. **Merge** `src/tests/core/streak.test.ts` → `src/domains/analytics/tests/streak.test.ts`. *Acceptance:* same as #2.
- [x] 19. **Merge** `src/tests/core/validation.test.ts` → `src/domains/checkin/tests/validation.test.ts`. *Acceptance:* same as #2.
- [x] 20. **Merge** `src/tests/core/weeklyPlan.test.ts` → `src/domains/training/tests/weeklyPlan.test.ts`. *Acceptance:* same as #2.

### Phase 3 — Move domain-orphan files (Bucket B: 6 files)

- [x] 21. **Create** `src/domains/recovery/tests/` directory (currently missing). *Acceptance:* dir exists, `ls src/domains/recovery/tests/` succeeds.
- [x] 22. **Move** `src/tests/core/advice.test.ts` → `src/domains/recovery/tests/advice.test.ts`, fixing imports. *Acceptance:* `npx vitest run src/domains/recovery/tests/advice.test.ts` passes.
- [x] 23. **Move** `src/tests/core/readiness.test.ts` → `src/domains/recovery/tests/readiness.test.ts`, fixing imports. *Acceptance:* same as #22.
- [x] 24. **Move** `src/tests/core/recoveryScore.test.ts` → `src/domains/recovery/tests/recoveryScore.test.ts`, fixing imports. *Acceptance:* same as #22.
- [x] 25. **Move** `src/tests/core/adherenceMultiplier.test.ts` → `src/domains/training/tests/adherenceMultiplier.test.ts`, fixing imports. *Acceptance:* same as #22.
- [x] 26. **Move** `src/tests/core/exercisePool.test.ts` → `src/domains/training/tests/exercisePool.test.ts`, fixing imports. *Acceptance:* same as #22.
- [x] 27. **Move** `src/tests/core/planningPools.test.ts` → `src/domains/training/tests/planningPools.test.ts`, fixing imports. *Acceptance:* same as #22.

### Phase 4 — Migrate non-domain tests (Bucket C: 3 files)

- [x] 28. **Merge** `src/tests/core/helpers.test.ts` → `src/shared/tests/helpers.test.ts`. *Acceptance:* diff shows only the previously-unique content was added; the resulting file runs green.
- [x] 29. **Create** `src/data/tests/` directory. *Acceptance:* dir exists.
- [x] 30. **Move** `src/tests/core/storage.test.ts` → `src/data/tests/storage.test.ts`, fixing imports. *Acceptance:* `npx vitest run src/data/tests/storage.test.ts` passes once the vitest include pattern is updated (task #32).
- [x] 31. **Move** `src/tests/core/storage.demo.test.ts` → `src/data/tests/storage.demo.test.ts`, fixing imports. *Acceptance:* same as #30.

### Phase 5 — Wire up `src/data/tests/` and delete

- [x] 32. **Update** `vitest.config.ts` `test.include` to add `'src/data/tests/**/*.test.{ts,tsx}'`. *Acceptance:* `npx vitest list-files | grep -E 'src/data/tests/'` returns both storage test paths.
- [x] 33. **Delete** `src/tests/core/` directory. *Acceptance:* `test -d src/tests/core` exits non-zero; `ls src/tests/` shows only `components`, `stores`, `ui`, `setup.ts`, `deriveTier.test.ts`.

### Phase 6 — Verify

- [x] 34. **Verify** — Run `npm test`, `npm run type-check`, `npm run lint`. *Acceptance:* all three exit 0, and `npx vitest run` total test count equals the baseline recorded in task #1.

## Risks & Mitigations

- **Risk:** Import path errors in moved/merged files cause test failures. **Mitigation:** Each Phase 2/3/4 task runs the destination file individually as its acceptance check; failures are caught at the file level, not after 28 moves.
- **Risk:** A test in `src/tests/core/` depends on a helper, fixture, or mock defined in a sibling core file (e.g. shared `beforeEach` setup). **Mitigation:** Phase 1 baseline captures pre-move pass count; the Phase 6 verification will flag a drop. If a shared core helper exists, promote it to `src/tests/setup.ts` (already in include) as part of the merge.
- **Risk:** Same-named test (`it('handles empty input', ...)`) exists in both core and domain with different bodies. **Mitigation:** During each merge, prefer the more comprehensive version; if genuinely divergent, keep both under different `describe` scopes.
- **Risk:** `vitest.config.ts` change in task #32 silently breaks discovery of other tests. **Mitigation:** Task #32 acceptance uses `npx vitest list-files` to enumerate discovered files; the Phase 6 count check catches regressions.
- **Risk:** `src/tests/setup.ts` import resolution breaks if any moved test imports from a relative `../tests/setup` path. **Mitigation:** Verified during Phase 1 — the existing setup file at `src/tests/setup.ts` is referenced by `vitest.config.ts` via an absolute `setupFiles` entry, so relative imports from moved files resolve correctly.
- **Risk:** Coverage instrumentation scope (`src/store/**`, `src/domains/**`, `src/config/**`) misses new test files outside those paths. **Mitigation:** The `src/data/tests/` files test code in `src/data/` which is not currently in the `coverage.include` scope, so coverage is unaffected. No change needed.

## Rollback Plan

`git checkout HEAD -- src/tests/core/ src/domains/ src/shared/tests/ src/data/ vitest.config.ts` restores all touched paths to their pre-plan state. The plan only adds files (no deletions outside `src/tests/core/`) and only adds a string to `vitest.config.ts`, so revert is a single command. Total time: <1 minute.
