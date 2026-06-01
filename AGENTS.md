# AGENTS.md — Smart Fitness Coach

## Project Identity

Local-first adaptive training planner. Primary question: **"Am I ready to train today, and what exactly should I do?"**

- transparent APRE-based strength autoregulation (Mann tables);
- tiered recovery scoring (Full / Medium / Light);
- manual check-in;
- local data ownership;
- 8 sports with 12-week periodization.

Do not describe as Health OS, wearable platform, or medical system.

## Tech Stack

Pin versions to `package.json`. Core stack:

React 18 + TypeScript + Vite + Zustand 5 + Dexie 4 (IndexedDB) + Vitest + react-i18next + lucide-react + custom CSS + @base-ui/react.

No Tailwind, Bootstrap, Redux, or React Context for global state.

## Architecture

```
Input → IndexedDB (Dexie) → Zustand orchestrator → computeDerived → UI
```

- **Entry**: `src/app.tsx`
- **Store**: `src/store/index.ts` — Zustand orchestrator combining 5 slices (`src/store/slices/`) + `computeDerived.ts`. ~900 lines, 26% covered.
- **Domains**: `src/domains/` — 10 modules (training, recovery, checkin, analytics, profile, achievements, import, demo, onboarding, notifications).
- **Data**: `src/data/storage.ts` — Dexie/IndexedDB wrapper (467 lines). Guest mode uses `sessionStorage`, not IndexedDB.
- **Types**: `src/shared/types.ts` — single source of truth. Keep synchronized with store state.
- **Path aliases** (Vite): `@` → `/src`, `@/ui` → `/src/ui`, `@/config` → `/src/config`.

No `src/stores/` or `src/core/` physical directories exist — those paths in old docs are stale re-export bridges.

## Commands (run from project root)

| Command | What |
|---------|-------|
| `npm run dev` | Start Vite on `:3000`, host:true, HMR overlay off |
| `npm run type-check` | `tsc --noEmit` |
| `npm run lint` | ESLint (flat config, scoped to `src/`) |
| `npm run format` | Prettier (`src/`) |
| `npm test` | `vitest run` |
| `npm run test:coverage` | Vitest with v8 coverage |
| `npm run test:e2e` | Playwright (needs `npm run dev` on `:3000`) |
| `npm run build` | `tsc && vite build` |
| `npm run knip` | Dead file analysis |

**Order before declaring completion**: `type-check → lint → test`. CI runs `type-check → test → build` then E2E (separate job, 2 shards).

## Testing

- **Vitest 4.1.6**, jsdom, globals enabled, setup: `src/tests/setup.ts` (polyfills ResizeObserver).
- Test discovery patterns:
  - `src/tests/**/*.test.{ts,tsx}` — core legacy tests (27 files, ~350 tests)
  - `src/domains/**/tests/*.test.{ts,tsx}` — co-located domain tests (15 files, ~160 tests)
  - `src/shared/tests/**/*.test.{ts,tsx}`
  - `tests/integration/**/*.test.{ts,tsx}`
- Run a subset: `npx vitest run src/tests/core/` or `src/tests/components/` or `src/tests/ui/` or `src/tests/stores/`.
- Coverage scope (only these are instrumented): `src/store/**/*.ts`, `src/domains/**/*.ts`, `src/config/**/*.ts`. UI components are **not** in coverage.
- **E2E** (Playwright): specs in `e2e/tests/`, Page Object Models in `e2e/pages/`, fixtures in `e2e/fixtures/`. Browsers: chromium, firefox, mobile (iPhone 13).
- Do not claim suite green unless `npm test` passed in current session.
- If tests fail, report: failed files, count, and whether pre-existing or caused by the change.

## Coding Conventions

- Domain logic should be pure; use proper types or `unknown` with guards (no `any` in `src/domains/`).
- New React components use JSX; legacy pages may still use `React.createElement`. Do not expand legacy style.
- One Zustand subscription per component.
- User data in IndexedDB; LocalStorage only for small UI/settings flags.
- `tsconfig.json`: strict, `noUnusedLocals`, `noUnusedParameters`.

## Feature Honesty

Label features as: `implemented` / `partial` / `planned` / `placeholder` / `removed`.
Do not call placeholders "integrations". Do not call rule-based advice "AI".

## Documentation Updates

Changes to `src/domains/`, `src/store/`, or `src/config/` must update the corresponding `docs/domains/<domain>/README.md`. If API, data model, or architecture changes — mandatory.

## Workflow

For model selection, session logging, and memory guidelines, see `.kilo/workflow.md`.

## Known Quirks

- UI is in Russian (`lang="ru"` in `index.html`); i18n uses `react-i18next`.
- Critical CSS is inlined in `index.html`; full styles load async from `src/css/styles.css`.
- CSP is injected dynamically by a Vite plugin (`__CSP__` placeholder in `index.html`).
- Demo mode sets `virtualTodayOffset = -15` and creates backup before activation.
- Guest mode saves data to `sessionStorage` (lost on tab close).
- E2E uses `--disable-web-security` for Chromium due to local-file service worker quirks.
- Coverage `include` in `vite.config.ts` uses `src/stores/` but store lives in `src/store/` (no `s`) — store code may not be instrumented.
