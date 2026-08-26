# Plan: Refactor AGENTS.md

## Current State

- **Root `AGENTS.md`**: 341 lines — bloated
- **`docs/agents/AGENTS.md`**: 181 lines — older duplicate, stale paths (`js/core/` vs `js/domains/`)
- **Broken link**: `docs/guides/ai-team-protocol.md` referenced but does not exist

## Phase 1: Contradictions Found

### Contradiction 1 — Two AGENTS.md files

| File | Lines | Status |
|------|-------|--------|
| `AGENTS.md` (root) | 341 | Active, current |
| `docs/agents/AGENTS.md` | 181 | Stale, references `js/core/` which doesn't exist |

**Resolution:** Delete `docs/agents/AGENTS.md`. Root `AGENTS.md` is authoritative.

---

## Phase 2: Bloat Analysis

| Section | Lines | Verdict | Reason |
|---------|-------|---------|--------|
| Project Identity | 1–19 | **Keep** | Essential context |
| Tech Stack | 21–35 | **Keep** | Essential context |
| Product Boundaries | 37–59 | **Keep** | Critical constraints |
| Architecture | 61–79 | **Keep** | Data flow + core files |
| Coding Rules | 81–114 | **Keep** | Universal rules |
| Feature Honesty | 116–130 | **Keep** | Critical product rule |
| Testing Rules | 132–150 | **Keep** | Essential commands |
| Product Priorities | 152–164 | **Keep** | Decision framework |
| Model Selection | 166–170 | **Extract** | Operational preference, not project knowledge |
| Team Workflow | 172–174 | **Fix or remove** | Broken link |
| **Agent Skills table** | **176–310** | **DELETE** | **Fully redundant — system prompt already injects `<available_skills>` with all skill names and descriptions** |
| Documentation Update Rule | 312–316 | **Keep** | Universal rule |
| Session Logging | 318–322 | **Extract** | Workflow process |
| Memory Usage | 324–341 | **Extract** | Workflow process |

---

## Phase 3: Refactoring Actions

### Action 1 — DELETE the Agent Skills trigger table (lines 176–310)

**Why:** The Kilo system prompt already injects the full `<available_skills>` block with every skill name, description, and file location. Duplicating it in AGENTS.md wastes ~135 lines of context on every request.

**Impact:** Saves ~135 lines. Zero functionality loss — the agent already has this data from the system prompt.

### Action 2 — Extract workflow sections to `.kilo/workflow.md`

Move these sections to a new linked file:
- Model Selection by Task Type
- Session Logging
- Memory Usage (including Session Skill Log)

**New file:** `.kilo/workflow.md`

**Root file replacement:**
```markdown
## Workflow & Process

For session logging, memory usage, and model selection guidelines, see [.kilo/workflow.md](.kilo/workflow.md).
```

### Action 3 — Fix or remove Team Workflow section

The link `[AI Team Protocol](docs/guides/ai-team-protocol.md)` is broken.

**Decision:** Remove the section entirely. No protocol file exists and none is planned.

### Action 4 — Delete `docs/agents/AGENTS.md`

Stale duplicate. References non-existent `js/core/` paths. Confusing to have two AGENTS.md files.

### Action 5 — Minor cleanup

- Remove trailing whitespace
- Ensure consistent formatting
- Verify all remaining links work

---

## Phase 4: Target Structure

```
AGENTS.md                          # ~150 lines (down from 341)
.kilo/
└── workflow.md                    # ~50 lines (extracted workflow sections)
```

### Target AGENTS.md outline (~150 lines)

```
# AGENTS.md — Smart Fitness Coach

## Project Identity           (keep as-is)
## Tech Stack                 (keep as-is)
## Product Boundaries         (keep as-is)
## Architecture               (keep as-is)
## Coding Rules               (keep as-is)
## Feature Honesty Rules      (keep as-is)
## Testing Rules              (keep as-is)
## Product Priorities         (keep as-is)
## Documentation Update Rule  (keep as-is)
## Workflow & Process          (1-line link to .kilo/workflow.md)
```

### .kilo/workflow.md outline (~50 lines)

```
# Workflow & Process Guidelines

## Model Selection by Task Type
## Session Logging
## Memory Usage
### Session Skill Log
```

---

## Phase 5: Flagged for Deletion

| Instruction | Reason |
|-------------|--------|
| Agent Skills trigger table (135 lines) | Redundant — system prompt injects `<available_skills>` |
| `docs/agents/AGENTS.md` (entire file) | Stale duplicate, wrong paths |
| Team Workflow broken link | References non-existent file |

---

## Execution Checklist

- [ ] Delete Agent Skills trigger table from AGENTS.md (lines 176–310)
- [ ] Create `.kilo/workflow.md` with extracted sections
- [ ] Replace extracted sections in AGENTS.md with link to workflow.md
- [ ] Remove Team Workflow section entirely
- [ ] Delete `docs/agents/` directory (stale duplicate)
- [ ] Verify all remaining links work
- [ ] Verify root AGENTS.md is under 200 lines
- [ ] Run type-check and tests to ensure no breakage

---

## Resolved Questions

1. **Team Workflow:** Remove section entirely.
2. **`docs/agents/` directory:** Delete the entire directory (only contained the stale duplicate).

---

## Estimated Impact

| Metric | Before | After |
|--------|--------|-------|
| Root AGENTS.md lines | 341 | ~150 |
| Token cost per request | ~2500 | ~1100 |
| Broken links | 1 | 0 |
| Stale duplicate files | 1 | 0 |
