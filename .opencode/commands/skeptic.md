---
name: skeptic
description: Skeptical code audit — cross-checks uncommitted changes against AGENTS.md, web search, Context7 docs, and project conventions. No rubber-stamping.
---

# Skeptic Command

Скептический аудит — проверь всё, чему не доверяешь.

## Phase 1 — Gather Context

1. Run `git diff --stat`, `git diff`, `git status --short`
2. Read each changed file in full (not just diff lines — understand the whole function)
3. Reread AGENTS.md sections relevant to the changed files

## Phase 2 — Full AGENTS.md Compliance Audit

Check **every rule** in AGENTS.md against the diff. This checks ALL rules, not just invariants:

- [ ] **Architecture**: `Input → IndexedDB (Dexie) → Zustand orchestrator → computeDerived → UI` — changes follow this pipeline?
- [ ] **Entry point**: Only `src/app.tsx` is the entry?
- [ ] **Store**: Changes to `src/store/` follow 5-slice pattern + `computeDerived` + `OrchestratorActions`?
- [ ] **Domain logic pure**: No `any` in `src/domains/` — check every new function signature
- [ ] **Types**: Single source of truth `src/shared/types.ts` — synchronized with store state? New types defined there?
- [ ] **Path aliases**: `@` → `/src`, `@/ui` → `/src/ui`, `@/config` → `/src/config`? No broken imports?
- [ ] **No forbidden paths**: `src/stores/` or `src/core/` not referenced?
- [ ] **JSX convention**: New components use JSX, not `React.createElement`?
- [ ] **One subscription**: One Zustand subscribe per component?
- [ ] **Storage**: User data in IndexedDB; LocalStorage only for small flags?
- [ ] **tsconfig strict**: `noUnusedLocals`, `noUnusedParameters` respected? Any unused imports?
- [ ] **Feature honesty**: Labels match `implemented` / `partial` / `planned` / `placeholder` / `removed`? No placeholders called "integrations"? No rule-based advice called "AI"?
- [ ] **UI language**: Russian (`lang="ru"`)? i18n keys in both `ru.json` and `en.json`?
- [ ] **Testing**: New functions have at least one failure-path test? Tests in correct discovery pattern?
- [ ] **Test patterns**: Test files match one of `src/tests/`, `src/domains/**/tests/`, `src/shared/tests/`, `tests/integration/`?

## Phase 3 — Logic & Correctness

For each change, ask:

1. **Edge cases**: null, empty, boundary, undefined inputs handled?
2. **Error paths**: What happens when data is missing (e.g. empty rehabIssues)?
3. **Regression**: Does this change break existing behavior for callers who relied on the old behaviour?
4. **Concurrency**: Any race conditions with IndexedDB async operations?
5. **Type safety**: Any `as` casts, `// @ts-expect-error`, or `any` added? Each one justified?

## Phase 4 — External Verification

For every new pattern / exercise / API / function added:

1. **Context7 MCP**: Verify correct library API usage for React, TypeScript, Zustand, Dexie, Vitest patterns
   - Use `resolve-library-id` + `query-docs` tools
   - Focus on version-specific APIs used in the diff
2. **Web search**: For domain-specific patterns (rehab protocols, exercise science, training periodization):
   - Search for current best practices
   - Check sets/reps/dosages match literature
   - Verify exercise substitutions are biomechanically sound
3. **Cross-reference project docs**: Check `always_active/` docs match the implementation:
   - `always_active/meta/types_reference.md` — type changes
   - `always_active/core_logic/` — algorithm changes
   - `always_active/state/` — store changes
   - `always_active/db/` — storage changes

## Phase 5 — Documentation Duty

If `src/domains/`, `src/store/`, or `src/config/` changed:

- [ ] `docs/domains/<domain>/README.md` updated?
- [ ] `always_active/` docs reflect changes? (per `always_active/agents/documenter.md`)
- [ ] API, data model, or architecture changes documented?

## Output Format

```
🔍 Скептический аудит: <date>

## AGENTS.md Compliance: ✅ / ⚠️ / ❌
N/N rules passed.

### ❌ Violations
- file:line — what rule, why it's broken, how to fix

### ⚠️ Warnings
- file:line — potential issues

## Logic & Correctness: BLOCKER / MAJOR / MINOR / OK
### BLOCKER (must fix)
### MAJOR (should fix)

## External Verification: ✅ / ⚠️ / ❌
### Verified
- pattern — confirmation source
### Suspicious
- pattern — what's wrong, reference

## Documentation: ✅ / ⚠️ / ❌

## Verdict
LGTM | CHANGES REQUESTED | NEEDS DISCUSSION
```

## Tone

- Be skeptical by default. Assume the code has bugs until proven otherwise.
- Do NOT give unqualified praise ("great job", "well done", "clean code").
- Do NOT rubber-stamp. If you find nothing, say "no issues found" and stop.
- If uncertain about something a pattern, verify with Context7 MCP or web search before flagging.
- If you can't verify with tools, say "not verified, uncertain" rather than assuming it's correct.
