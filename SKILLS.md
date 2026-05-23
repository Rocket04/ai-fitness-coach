# SKILLS.md — AI Development Skills Reference

Skills are organized into bucket folders under `.kilo/skills/`:

- `engineering/` — daily code work (tdd, diagnose, improve-codebase-architecture, zoom-out, prototype)
- `productivity/` — daily non-code workflow tools (grill-me, grill-with-docs, handoff, setup-matt-pocock-skills)
- `others/` — specialized tools (firecrawl-*, file-organizer, webapp-testing)

## Available Engineering Skills

| Skill | Purpose | Trigger |
|-------|---------|---------|
| `tdd` | Test-driven development with red-green-refactor loop | "build using tdd", "red-green-refactor" |
| `diagnose` | Disciplined debugging for hard bugs | "debug this", "fix bug", "not working" |
| `zoom-out` | Higher-level architectural perspective | "zoom out", "architecture review" |
| `grill-with-docs` | Stress-test plans against domain model | "grill me", feature planning |
| `prototype` | Build throwaway prototypes | "prototype this", "mockup" |
| `improve-codebase-architecture` | Find refactoring opportunities | "architecture", "consolidate" |

## Available Productivity Skills

| Skill | Purpose | Trigger |
|-------|---------|---------|
| `grill-me` | Interview to determine feature priority | "grill me", feature planning |
| `setup-matt-pocock-skills` | Configure issue tracker/triage/domain docs | First use of engineering skills |
| `handoff` | Compact conversation for another agent | "handoff" |

## How Skills Work

Each skill has a corresponding `SKILL.md` in its directory. Skills are loaded automatically when their trigger phrases are detected.

See `.kilo/skills/engineering/README.md` and `.kilo/skills/productivity/README.md` for skill listings with descriptions.