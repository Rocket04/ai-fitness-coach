# Remove duplicate `src/hooks/` and `src/i18n/` directories

Status: draft
Owner: TBD
Started: 2026-06-02

## Goal

Eliminate confusion by deleting the stale re-export bridges `src/hooks/` and `src/i18n/` and pointing all imports directly at `src/shared/hooks/` and `src/shared/i18n/`. After this change, every consumer imports from the single authoritative location.

## Non-Goals

- No behavioural changes to hooks or i18n configuration.
- No refactoring or renaming inside `src/shared/`.
- No changes to import paths in test/e2e fixtures.
- No addition of missing locale keys (audit confirmed none exist).

## Constraints

- **AGENTS.md invariants:** Must pass `npm run type-check`, `npm test`, `npm run lint` after migration.
- No files outside `src/hooks/`, `src/i18n/`, and the 3 consumer files (`src/app.tsx`, `src/ui/components/OnlineStatus.jsx`) may be touched.
- The 4 re-export bridges (`src/i18n/index.ts`, `src/hooks/use*.ts`) are pure `export *` / `export { default }` shims — their implementation is already in `src/shared/`.

## Approach

3 consumer files import from the deprecated bridges — 2 in `src/app.tsx` and 1 in `src/ui/components/OnlineStatus.jsx`. The bridges are pure re-exports (confirmed by diff: identical to the `shared/` originals). The plan is to update those 3 imports inline, then delete the bridge directories.

## Task Breakdown

- [ ] 1. **Update** `src/app.tsx` — replace `from './i18n/index.js'` with `from './shared/i18n/index.js'` and `from './hooks/useServiceWorkerUpdate.js'` with `from './shared/hooks/useServiceWorkerUpdate.js'`
- [ ] 2. **Update** `src/ui/components/OnlineStatus.jsx` — replace `from '../../hooks/useOnlineStatus.js'` with `from '../../shared/hooks/useOnlineStatus.js'`
- [ ] 3. **Delete** directories `src/hooks/` and `src/i18n/` (each is a pure re-export bridge; no unique locale keys exist)
- [ ] 4. **Verify** — run `npm run type-check && npm test && npm run lint` with zero regressions

## Risks & Mitigations

- **Risk:** An overlooked consumer imports from the deleted path. **Mitigation:** After deleting directories, type-check will surface any unresolved imports immediately.
- **Risk:** `src/shared/i18n/locales/` is missing keys that `src/i18n/locales/` had. **Mitigation:** Pre-audit confirmed no missing keys (scripted comparison of flat key sets).

## Rollback Plan

Restore the deleted directories and revert the 3 consumer-file edits:
```
git checkout src/app.tsx src/ui/components/OnlineStatus.jsx src/hooks/ src/i18n/
```
