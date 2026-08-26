# Custom Commands Reference

All commands defined in `.opencode/commands/*.md`. Invoked via `/name` in the CLI.

## Command Table

| Command | Description | Definition File |
|---------|-------------|----------------|
| `/verify` | Run type-check → test → lint in order. Stop on first failure. | `.opencode/commands/verify.md` |
| `/plan` | Create new plan file in `plans/<date>-<slug>.md` with template. | `.opencode/commands/plan.md` |
| `/coverage` | Run coverage and report instrumented files below 50% threshold. | `.opencode/commands/coverage.md` |
| `/skeptic` | Skeptical code audit — cross-check diff against AGENTS.md, web search, Context7 docs, conventions. | `.opencode/commands/skeptic.md` |

## Usage Examples

| Command | Example | When to Run |
|---------|---------|-------------|
| `/verify` | After every edit batch, before PR, before commit | Blocks until all three checks pass |
| `/plan add-equipment-filter` | Before implementing any non-trivial feature | Creates structured plan at `plans/<date>-add-equipment-filter.md` |
| `/coverage` | Weekly, or when adding new domain logic | Read-only report; does not modify files |
| `/skeptic` | After every non-trivial edit batch, or when you don't trust your own changes | Read-only report; does not modify files |

## Verification Pipeline

```
/verify
├── npm run type-check  ─── 0 errors required
├── npm test            ─── all tests must pass
└── npm run lint        ─── 0 errors required
```

## Integration Notes

- `/verify` is the primary gate for all code changes
- `/plan` is required before any task >20 LOC or spanning >1 file (per AGENTS.md)
- `/coverage` outputs files sorted by coverage ascending, focusing on instrumented scope only (`src/store/**`, `src/domains/**`, `src/config/**`)
- `/skeptic` uses web search + Context7 MCP for external verification. Needs internet. Best run when you have doubts about recent changes.
