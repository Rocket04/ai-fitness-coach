# Cleanup Log — 2026-06-01

## Overview
Comprehensive root-directory cleanup: deleted dead files, consolidated duplicates, renamed `js/` → `src/`, moved `css/` into `src/`.

---

## Phase 1 — Deleted Dead Weight (16 items)

### Stale test output files
- `coverage_output.txt` — vitest run log, ANSI-containing
- `coverage-output.txt` — same, different date
- `engine_test_output.txt` — failed Node.js test output
- `test_output.txt` — vitest run log
- `tsc-errors.txt` — empty file (0 bytes)

### Temp/IDE artifacts
- `tmpsfn1dfql.md` — LLM agent prompt from past session
- `initial-page.yml` — screenshot-to-code tool output
- `windsurf-temp/` — empty IDE artifact
- `.playwright-mcp/` — empty MCP server config directory

### Unreferenced screenshots
- `main-page.png`, `onboarding-step1.png`, `profile-page-full.png`, `profile-page-visual.png`

### Empty/stale directories
- `core/` — was a re-export bridge, now empty
- `ui/` + `components/` + `pages/` — empty shells; real code lives in `src/ui/`
- `codebaseforllm/` — never populated

## Phase 2 — Consolidated Duplicates

- **`manifest.json`** (root) → deleted. Kept `public/manifest.json` (richer version with shortcuts and screenshots). Dev server serves `public/` content at root; build copies it to `dist/`. `index.html` already links `href="manifest.json"` — no change needed to the HTML.
- **`llms.txt`** (root) → deleted. Kept `public/llms.txt` (served at `/llms.txt`). Also fixed stale content in `public/llms.txt` (Vite 5→8, removed "Tailwind CSS").
- **`public/` `manifest.json` and `llms.txt`** kept as single source of truth.

## Phase 3 — Reorganized Directory Structure

### File moves
- `js/` → `src/` (all source code, tests, domains, store, UI, config)
- `css/` → `src/css/` (2 CSS files: `design-tokens.css`, `styles.css`)
- `global.d.ts` → `src/global.d.ts` (type declarations)

### Config updates
| File | What changed |
|------|-------------|
| `index.html` | `js/app.tsx` → `src/app.tsx` (L212); `css/styles.css` → `src/css/styles.css` (L206-207) |
| `vite.config.ts` | Aliases `@` → `/src`; test include paths; coverage include paths; setupFiles path |
| `tsconfig.json` | `include` paths: `src/**/*` (was `js/**/*`) |
| `package.json` | `lint`/`format` scripts: `js/` → `src/`; CSS format scope: `src/css/**/*.css` |
| `knip.json` | `entry`/`project` paths: `js/` → `src/` |
| `AGENTS.md` | All `js/` references → `src/`; fixed `src/stores` → `src/store` (correct dir name); fixed CSS path; fixed alias docs |

### Import path fixes (test files)
- `tests/integration/seam-tests.test.ts` — 6 relative imports: `../../js/` → `../../src/`
- `e2e/fixtures/seedData.ts` — 2 relative imports: `../../js/` → `../../src/`
- 9 E2E spec files + `e2e/utils/clearStorage.ts` — 20+ dynamic `import('/js/...')` → `'/src/...'`
- `e2e/tests/workout.spec.ts` — fixed stale `stores/useAppStore.js` → `store/index.js`

### What stayed the same
- `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/` — listed in `.gitignore`, regeneratable
- `.env` — has live API key, not in git, left alone
- `health-sync-data-me/` — user health data, left alone
- All config/hidden dirs (`.github/`, `.kilo/`, `.windsurf/`, `memory-bank/`) — left alone
- `public/` — static assets (icons, SW, robots.txt, manifest.json, llms.txt)
- `e2e/`, `docs/`, `plans/`, `vault/`, `scripts/`, `templates/` — left as-is
