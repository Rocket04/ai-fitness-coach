# Subagents Reference

All subagents defined in `.opencode/agents/*.md` with permissions in `opencode.json`.

## Agent Table

| Agent | Permission | When to Use | Definition File |
|-------|-----------|-------------|----------------|
| `@reviewer` | edit:deny, bash:deny, websearch:allow | Code review after any non-trivial diff or plan | `.opencode/agents/reviewer.md` |
| `@debug` | edit:ask, bash:allow, websearch:allow | Bug investigation, bisection, regression testing | `.opencode/agents/debug.md` |
| `@documenter` | edit:allow, bash:deny | Auto-documentation after code changes per Documentation Duty rule | `.opencode/agents/documenter.md` |
| `@researcher` | edit:deny, bash:deny, context7_*:allow | Live library docs via Context7 MCP | `.opencode/agents/researcher.md` |
| `@reviewer` | edit:deny, bash:deny, context7_*:allow | Code review + Context7 doc verification | `.opencode/agents/reviewer.md` |

## Invocation Rules

- All subagents invoked via `@name` (e.g. `@reviewer`, `@debug`)
- **Never** invoke `@researcher` via `Task` tool — Task subagents don't see MCP tools (OpenCode bug #16491)
- `@reviewer` must be called after every non-trivial plan or diff
- `@documenter` auto-invoked per Documentation Duty rule in AGENTS.md
- `@researcher` only when a specific library API question arises
- `@debug` for any bug deeper than 5 minutes of diagnosis

## Permission Model

- Permissions defined in `opencode.json` under `agent.<name>.permission`
- Agent `.md` files contain instructions only, not permission overrides
- All agents have Context7 MCP access (configured globally in `opencode.json`)
- This means `context7_*` tools are available to any agent, not just `@researcher`

## Default Agent (build)

The `build` agent is the default when no `@name` is used. It has:
- Full edit + bash permissions (with `rm *: ask` guard)
- Web search access
- Context7 MCP access (for library API verification in skeptic command)
- All other MCP tools
