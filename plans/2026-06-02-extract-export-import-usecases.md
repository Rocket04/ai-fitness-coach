# Extract Export/Import Use Cases from Store

Status: done
Owner: @architect
Started: 2026-06-02

## Goal

Move `handleExportData` and `handleImportData` orchestrator actions out of the bloated Zustand store (`src/store/index.ts`, ~981 lines) into dedicated use-case functions in `src/usecases/data/`. This makes the store thinner, the data logic independently testable, and the import/export paths easy to verify in isolation.

## Non-Goals

- This does NOT change the storage layer (`src/data/storage.ts`) — `exportAllData`, `importAllData`, `clearAllData` remain as-is.
- This does NOT refactor any other store actions or slices.
- This does NOT add new features to import/export (no format changes, no new validations, no batch export).
- This does NOT change the test suite or add new tests (though future testability improves).

## Constraints

- From AGENTS.md invariants: Use Case functions must not depend on Zustand directly. They receive data and callbacks via parameters.
- From AGENTS.md invariants: Error handling (try/catch) and user notifications (toast) must be preserved exactly as-is.
- All store state mutations (e.g., `set({ pendingAchievement })`) remain in the store — the use case returns data, the store applies it.
- No `any` types in `src/usecases/` — use proper types or `unknown` with guards.

## Approach

Extract each action into its own file under `src/usecases/data/`. Each function accepts a minimal set of dependencies as parameters rather than accessing the store directly.

**Alternatives considered:**
1. *One file per action* (chosen) — clean separation, easy to test, easy to find.
2. *Single file `src/usecases/data.ts`* — rejected because it recreates the same bloat problem in a different location.
3. *Custom hook `useDataActions.ts`* — rejected because hooks are tied to React render cycle; use cases should be callable outside components (e.g., from service workers, batch scripts).

## Task Breakdown

- [x] 1. Create `src/usecases/data/` directory and `src/usecases/data/exportData.ts` containing extracted `handleExportData` logic. Acceptance: function signature takes `() => void` callbacks (e.g., `showToast`) and calls `exportAllData` from storage, generates file download.
- [x] 2. Create `src/usecases/data/importData.ts` containing extracted `handleImportData` logic. Acceptance: function signature takes `(File, AppState) => Promise<void>` with callbacks (`showToast`, `set`), reads file, calls `importAllData`, reloads.
- [x] 3. Update `src/store/index.ts` — import both use case functions, replace inline logic with delegating calls. Acceptance: `handleExportData` and `handleImportData` in the store call the external functions; no duplicate logic remains; type-check passes; all tests pass.

## Risks & Mitigations

- **Risk:** Use case function needs access to store state (e.g., `get().showToast`). **Mitigation:** Accept callbacks and state snapshot as plain parameters — no direct store access.
- **Risk:** Missing a store dependency hidden inside the action. **Mitigation:** Read the full implementation carefully, trace every `get()`, `set()`, and `this` reference.
- **Risk:** Browser-native `confirm()` dialog mock in new files. **Mitigation:** The confirm is a side effect — pass it as an optional injectable (default: `window.confirm`).

## Rollback Plan

Revert the commit:
```
git revert <commit-hash> --no-edit
```
The old inline code is intact in the reverted state. Verify with `npm run type-check && npm test`.
