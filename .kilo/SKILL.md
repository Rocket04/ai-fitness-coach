# SKILL.md — Auto Documentation Update

## Purpose
Automatically update memory-bank documentation after code changes that affect architecture, features, or progress.

## When to Trigger

Run after successful code changes that modify:
- New features (`js/core/`, `js/ui/`)
- Architecture (`js/stores/`, `js/app.tsx`)
- Dependencies (`package.json`, `tsconfig.json`)
- Critical bug fixes affecting behavior

Do NOT run for:
- Typos, formatting, comments
- Test-only changes without behavior impact

## Update Logic

### 1. Scan Phase
Read all memory-bank/*.md and PROJECT_CONTEXT.md to understand current state.

### 2. Detect Changes
Compare against code changes:
- **Новые фичи** → обновить `productContext.md` (описание), `progress.md` (статус)
- **Архитектурные изменения** → обновить `systemPatterns.md`, `techContext.md`
- **Критические баги** → обновить `activeContext.md` (проблемы → решения)
- **Прогресс фаз** → обновить `progress.md` секцию "Completed" или "In Progress"
- **Стек/зависимости** → обновить `techContext.md`

### 3. Update Files
Only modify sections with actual changes. Preserve existing structure.

### 4. Report
Output:
```
Documentation updated:
- activeContext.md: "Current Focus" section
- progress.md: "Completed" section (added APRE engine)
```

## Trigger Keywords
- "after this change"
- "update docs"
- "sync documentation"
- "memory-bank"

## Files to Monitor
- `memory-bank/projectbrief.md`
- `memory-bank/productContext.md`
- `memory-bank/systemPatterns.md`
- `memory-bank/techContext.md`
- `memory-bank/activeContext.md`
- `memory-bank/progress.md`
- `PROJECT_CONTEXT.md`
