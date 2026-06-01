# Plans

File-based plans for Cascade, following the [Planning With Files](../.windsurf/skills/planning-with-files/SKILL.md) skill.

## Why This Directory Exists

File-based plans survive `/compact`, session restarts, and worktrees. Every non-trivial task gets a plan here before any code changes.

## Convention

- Filename: `<YYYY-MM-DD>-<slug>.md` (e.g., `2026-04-17-stripe-webhooks.md`)
- One plan = one PR = one merged feature
- Commit the empty plan template first — the plan is the contract

## Active Plans

| Plan | Status |
|------|--------|
| `2026-05-26-stabilization-swarm.md` | ✅ Done |
| `2026-05-26-user-customization.md` | ✅ Done |
| `2026-05-26-playwright-e2e-swarm.md` | ✅ Done |
| `2026-05-27-exercise-tracking-swarm.md` | ✅ Done (subtasks 1-4, 5-6 deferred) |
| `2026-05-29-phase-1-swarm.md` | ✅ Done |
| `2026-05-30-calisthenics-apre-weight.md` | ✅ Done |
| `2026-05-30-web-push-weekly-review.md` | ✅ Done |
| `2026-05-30-exercise-pools.md` | ✅ Done |
| `2026-05-31-postural-rehab-exercises.md` | ✅ Done |
| `phase-1-subtask-*.md` (0-6) | ✅ All done |

## Archive

Move completed plans to `plans/archive/<year>/` if you want to keep them searchable.

## Related

- Skill: [`planning-with-files`](../.windsurf/skills/planning-with-files/SKILL.md)
- Template: [`PRD.template.md`](../templates/PRD.template.md)
- Workflow: [`prd-driven`](../.windsurf/workflows/prd-driven.md)
- Guide: [§1 Cascade Modes](https://github.com/OnlyTerp/windsurf-unlocked#1-cascade-modes-code--plan--ask)
