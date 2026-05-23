# Agent Instructions

## Agent skills

### Issue tracker

Issues tracked as local markdown files in `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default label vocabulary — five canonical roles map 1:1 to their names. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout. Domain concepts defined in `CONTEXT.md` at repo root. See `docs/agents/domain.md`.

---

## Quick Start for AI Agents

### Essential Commands
```bash
npm run dev       # Start dev server (Vite)
npm test          # Run all tests (Vitest)
npm run type-check # TypeScript check
npm run lint      # ESLint (if eslint.config.js exists)
npm run build     # Production build
```

### Project Overview
- **Product:** Smart Fitness Coach — offline-first React PWA
- **Stack:** React 18 + Vite + TypeScript 5 + Zustand 5 + Dexie 4
- **Purpose:** Reads recovery data → outputs workout plan
- **Data:** All local in IndexedDB (Dexie), no external APIs

### Code Navigation
- `js/core/` — Business logic (readiness, recoveryScore, planning, apre/)
- `js/stores/` — Zustand store (`useAppStore.ts`)
- `js/ui/pages/` — Screen components (TodayPage, LogPage, etc.)
- `js/ui/components/` — Reusable UI components
- `js/tests/` — 142+ tests

### Critical Rules
1. **No API keys in context files** — banned
2. **One `useAppStore()` call per component** — destructure all needed values
3. **No `React.createElement`** — use JSX only
4. **No localStorage for user data** — IndexedDB only
5. **Tests must stay green** after changes

See `CONVENTIONS.md` for complete guidelines.