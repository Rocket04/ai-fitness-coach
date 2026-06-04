# TS Migration: Modal & EmptyState

Status: draft
Owner: developer
Started: 2026-06-02

## Goal
Rename `Modal.jsx` and `EmptyState.jsx` to `.tsx` with strict prop typing, and update all import paths referencing `.jsx` to allow Vite/TypeScript to resolve the new files. No runtime behavior changes — only types and file extensions.

## Non-Goals
- Do NOT touch any other `.jsx` components or migrate additional files.
- Do NOT change JSX structure, CSS classes, or component logic.
- Do NOT add new features, refactor internals, or change the focus-trap hook signature in Modal.
- Do NOT convert EmptyState from `React.createElement` to JSX syntax.

## Constraints
- From AGENTS.md: `noUnusedLocals`, `noUnusedParameters` are enabled in tsconfig — avoid unused type params.
- TypeScript strict mode is on — all props must be fully typed, no implicit `any`.
- Child components `ExerciseConfigModal` imports `Modal` — must keep working after rename.
- 3 pages + 1 test file import `Modal.jsx` explicitly. 3 pages + 1 test file import `EmptyState.jsx` explicitly.
- `children` must use `React.ReactNode`, callbacks `() => void`.

## Approach
Two parallel tracks (Modal + EmptyState) since they are independent files with no cross-dependency. Both follow the same pattern: rename file, create props interface inline, apply to component, then update all `.jsx` import references in consumers to drop the extension (Vite resolves extensions automatically).

Alternatives considered:
1. **Barrel re-export**: Not needed — simpler to just update existing imports.
2. **Named exports instead of default**: Would break import syntax across all consumers — not worth it.
3. **Separate types file**: Overkill for 2 small components — inline interfaces keep things local.

## Task Breakdown
- [ ] 1. Rename `src/ui/components/Modal.jsx` → `.tsx`, create `ModalProps` interface, apply to component.
- [ ] 2. Rename `src/ui/components/EmptyState.jsx` → `.tsx`, create `EmptyStateProps` interface, apply to component.
- [ ] 3. Update 4 import paths that reference `Modal.jsx` to drop the `.jsx` extension (in `app.tsx`, `ProfilePage.jsx`, `ExerciseConfigModal.jsx`, `ExerciseConfigModal.test.tsx`).
- [ ] 4. Update 4 import paths that reference `EmptyState.jsx` to drop the `.jsx` extension (in `SessionLogger.jsx`, `AnalyticsPage.jsx`, `MethodologyPage.jsx`, `EmptyState.test.tsx`).
- [ ] 5. Run `npm run type-check` and `npm test` to verify no regressions.

## Risks & Mitigations
- **Risk:** TypeScript strict mode reveals an untyped callback or implicit `any` in unused code path. **Mitigation:** If `onClose` is called from a non-obvious path, add `() => void` as declared — adjust only if TS flags it.
- **Risk:** Focus-trap hook `useFocusTrap` uses `useRef(null)` without typing the ref. **Mitigation:** Leave the hook as-is (it's an internal helper, not exported); no type errors expected since it's read-only JS.
- **Risk:** `.jsx` imports that are missed in the grep. **Mitigation:** Re-run grep after all changes and before final verification.

## Rollback Plan
`git checkout -- src/ui/components/Modal.jsx src/ui/components/EmptyState.jsx` plus `git checkout` for any modified import files — fully reversible in under 1 minute since only 2 components and 8 import lines change.
