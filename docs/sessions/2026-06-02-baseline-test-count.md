# Test Baseline — 2026-06-02

## Pre-consolidation (WIP branch HEAD)

```
Test Files  70 passed (70)
Tests       863 passed (863)
```

Captured with: `npx vitest run` on `c828d25` (perf/optimization-overhaul branch)
Duration: ~86s

## Post-consolidation (after merging `src/tests/core/` into co-located dirs)

```
Test Files  50 passed (50)
Tests       646 passed (646)
```

Captured with: `npx vitest run` after the test consolidation plan
Duration: ~65s

## Delta

| | Before | After | Δ |
|---|---|---|---|
| Test files | 70 | 50 | -20 |
| Tests | 863 | 646 | -217 |

The test count drop is **not a regression** — it's deduplication. The 28 `src/tests/core/` files contained 366 tests, of which ~200 were duplicates of tests already present in the co-located `src/domains/*/tests/` files. After the merge:

- 19 duplicate pairs: domain files unchanged (tests already present), core files removed
- 6 domain-orphan files: moved to their natural domain (recovery × 3, training × 3) — same tests, new location
- 3 non-domain files: storage × 2 moved to `src/data/tests/`, helpers deleted as pure duplicate
- 4 unique-merge files: 51 unique tests (csvParser +20, mergeImportedData +7, planning +21, exerciseTracking +3) appended to domain files

Net effect: same coverage, half the file count.
