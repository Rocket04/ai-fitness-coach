# Smart Fitness Coach — Project Brain

## Identity
Local-first adaptive training planner. **"Am I ready to train today, and what exactly should I do?"**
- APRE-based strength autoregulation (Mann tables)
- Tiered recovery scoring (Full / Medium / Light)
- Manual check-in, local data ownership
- 8 sports with 12-week periodization
- NOT a Health OS, wearable platform, or medical system

## Tech Stack (pin to `package.json`)
React 18 + TypeScript + Vite 8 + Zustand 5 + Dexie 4 + Vitest 4 + react-i18next + lucide-react + custom CSS + @base-ui/react

**No** Tailwind, Bootstrap, Redux, or React Context for global state.

## Architecture
```
Input → IndexedDB (Dexie) → Zustand orchestrator → computeDerived → UI
```
- **Entry**: `src/app.tsx`
- **Store**: `src/store/index.ts` (~981 lines, 5 slices + computeDerived + OrchestratorActions)
- **Domains**: `src/domains/` — 10 modules
- **Data**: `src/data/storage.ts` — Dexie wrapper (467 lines)
- **Types**: `src/shared/types.ts` — single source of truth
- **Aliases**: `@` → `/src`, `@/ui` → `/src/ui`, `@/config` → `/src/config`

## Commands
| Command | What |
|---------|------|
| `npm run dev` | Vite on `:3000`, host:true, no HMR overlay |
| `npm run type-check` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config, scoped to `src/` |
| `npm test` | `vitest run` |
| `npm run build` | `tsc && vite build` |
| `npm run knip` | Dead file analysis |

## Testing
- Vitest 4.1.6, jsdom, globals, setup: `src/tests/setup.ts`
- 4 discovery patterns: `src/tests/`, `src/domains/**/tests/`, `src/shared/tests/`, `tests/integration/`
- Coverage: `src/store/**`, `src/domains/**`, `src/config/**` (NOT UI)
- E2E: Playwright, `e2e/tests/`, `e2e/pages/`, `e2e/fixtures/`
- **Always verify**: `type-check → test → lint` before completion

## Coding Conventions
- No `any` in `src/domains/` — use proper types or `unknown` with guards
- New React components: JSX. Legacy pages may use `React.createElement` — do NOT expand.
- One Zustand subscription per component
- User data: IndexedDB. LocalStorage: only small UI/settings flags
- `tsconfig.json`: strict, `noUnusedLocals`, `noUnusedParameters`

## Feature Honesty
Label: `implemented` / `partial` / `planned` / `placeholder` / `removed`
Don't call placeholders "integrations". Don't call rule-based advice "AI".

## Known Quirks
- UI in Russian (`lang="ru"`); i18n via react-i18next
- Critical CSS inlined in `index.html`; full styles at `src/css/styles.css` (async)
- CSP injected via Vite plugin (`__CSP__` in `index.html`)
- Demo: `virtualTodayOffset = -15`, backup before activation
- Guest: `sessionStorage` (lost on tab close)
- E2E: Chromium needs `--disable-features=IsolateOrigins,site-per-process` for SW local-file quirks

## Workflow (from .kilo)
- Model selection: SWE 1.6 for quick fixes, Kimi K2 for code writing, Claude/ChatGPT for architecture
- Session logging: `docs/sessions/YYYY-MM-DD-title.md`
- Plan files: `plans/` — one file per task >20 LOC
- Knowledge base: `always_active/` — survives session compactions (vault/ has been removed; always_active/ is the single source of truth)

## Security (active credentials — do NOT log)
- GitHub PATs in `.kilo/kilo.json` and `.windsurf/mcp_config.json`
- Brave API key in `.kilo/kilo.json` and `~/.config/opencode/opencode.jsonc`
- OpenRouter API key in `.env`
- Context7 API key in `opencode.json` (project root, added to `.gitignore`)
- All already in `.gitignore`

## Navigation
| Need | Look In |
|------|---------|
| Recovery logic | `src/domains/recovery/` |
| Training/APRE | `src/domains/training/apre/` |
| Periodization | `src/domains/training/planning/` |
| Sport plans | `src/domains/training/plans/` |
| Analytics | `src/domains/analytics/` |
| Profile/exercises | `src/domains/profile/` |
| Achievements | `src/domains/achievements/` |
| Import | `src/domains/import/` |
| Demo data | `src/domains/demo/` |
| Notifications | `src/domains/notifications/` |
| Onboarding | `src/domains/onboarding/` |
| Check-in | `src/domains/checkin/` |
| Store | `src/store/` |
| Types | `src/shared/types.ts` |
| Constants | `src/shared/config/constants.js` |
| DB/storage | `src/data/storage.ts` |
| PWA | `public/sw.js`, `public/sw-register.js` |
| E2E tests | `e2e/tests/` |
| Plans | `plans/` |
| Docs | `docs/` |
| Knowledge base | `always_active/` |
