# Subagents Reference

All subagents defined in `.opencode/agents/*.md` with permissions frontmatter.

## Agent Table

| Agent | Permission | When to Use | Definition File |
|-------|-----------|-------------|----------------|
| `@reviewer` | edit:deny, bash:deny, webfetch/websearch:deny, all MCP:deny | Code review after any non-trivial diff or plan | `.opencode/agents/reviewer.md` |
| `@debug` | edit:allow, bash:allow (test/type-check/lint), webfetch/websearch:deny, all MCP:deny | Bug investigation, bisection, regression testing | `.opencode/agents/debug.md` |
| `@documenter` | edit:allow, bash:limited (git diff/status/log), webfetch/websearch:deny, all MCP:deny | Auto-documentation after code changes per Documentation Duty rule | `.opencode/agents/documenter.md` |
| `@researcher` | edit:deny, bash:deny, webfetch/websearch:deny, only context7 MCP allowed | Live library docs via Context7 MCP | `.opencode/agents/researcher.md` |
| `@web-scout` | edit:deny, bash:deny, webfetch/websearch:allow, only brave-search+puppeteer+memory MCP allowed | Internet research, web scraping, memory bank queries | `.opencode/agents/web-scout.md` |
| `@developer` | edit:allow, bash:allow (test/type-check/lint), webfetch/websearch:deny, only sequential-thinking+typescript-ast+context7 MCP allowed | Code writing, AST analysis, library API lookups | `.opencode/agents/developer.md` |

## Invocation Rules

- All subagents invoked via `@name` (e.g. `@reviewer`, `@debug`, `@web-scout`, `@developer`)
- **Never** invoke `@researcher` via `Task` tool — Task subagents don't see MCP tools (OpenCode bug #16491)
- `@reviewer` must be called after every non-trivial plan or diff
- `@documenter` auto-invoked per Documentation Duty rule in AGENTS.md
- `@researcher` only when a specific library API question arises
- `@web-scout` when internet research, competitor analysis, or site scraping is needed
- `@developer` when writing code, refactoring, or analyzing TypeScript AST
- `@debug` for any bug deeper than 5 minutes of diagnosis

## Permission Model

- Permissions defined in `.opencode/agents/*.md` as YAML frontmatter `permission:` section
- Agent `.md` files contain both instructions AND permission overrides (modern approach)
- MCP tools are filtered by wildcard patterns: `"brave-search*": "deny"` blocks all tools from that MCP server
- Default for unspecified permission keys = allowed
- Explicit `"deny"` entries prevent the model from seeing/using those tools entirely

## Default Agent (build)

The `build` agent is the default when no `@name` is used. It has:
- Full edit + bash permissions (with `rm *: ask` guard)
- Web search access
- All 6 MCP tools accessible (not restricted)
