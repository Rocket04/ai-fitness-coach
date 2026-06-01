# always_active/ — Smart Fitness Coach Brain

Permanently active knowledge directory for AI agent sessions. Loads at session start to give instant access to all critical project knowledge.

## Directory Map

```
always_active/
├── README.md                    ← This file — content map + usage
├── prompts/
│   ├── project_brain.md        ← Condensed AGENTS.md + project invariants
│   └── prd_template.md         ← PRD template (moved from templates/)
├── core_logic/                  ← Domain algorithms and business rules
│   ├── recovery_score.md       ← Tiered z-score recovery algorithm
│   ├── apre_engine.md          ← Mann APRE autoregulation engine
│   ├── readiness_system.md     ← Multi-factor red/yellow/green thresholds
│   ├── periodization.md        ← 4-phase × 4-week cycling, 8 sports
│   └── correlations.md         ← 6 behavioral correlation functions
├── db/                          ← Database schema and storage API
│   ├── dexie_schema.md         ← 5 tables, keys, versions, demo/guest modes
│   └── storage_api.md          ← All 25+ exported functions
├── state/                       ← Zustand store architecture
│   ├── store_architecture.md   ← 5-slice orchestrator pattern
│   └── compute_derived.md      ← 40+ derived fields pipeline
├── pwa/                         ← Progressive Web App utilities
│   ├── service_worker.md       ← Cache strategies, sync, notifications
│   └── update_ux.md            ← SW update detection + UX pattern
├── meta/                        ← Type system, constants, helpers
│   ├── types_reference.md      ← All interfaces, unions, type guards
│   ├── constants_reference.md  ← APRE tables, exercises, achievements
│   └── helpers_reference.md    ← Date utils, validation, i18n
├── skills/                      ← Reusable agent skills (moved from .windsurf)
│   ├── ralph_loop.md           ← Persistent fix loop with guardrails
│   └── swarm_split.md          ← 6-agent swarm task decomposition
├── agents/                      ← Agent role specs (moved from .windsurf)
│   ├── architect.md            ← Plan-mode agent (never codes)
│   ├── implementer.md           ← Code-mode agent (never plans)
│   └── reviewer.md             ← Review agent (read-only, 6-dimension checklist)
├── config/                      ← Tool and workflow configuration
│   └── kilo_workflow.md        ← Model selection + session logging rules
├── research_first.md            ← Mandatory web search protocol (invariant)
└── memory_snapshots/            ← MCP memory dumps (populated at session boundaries)
```

## How To Use

1. **Reference core logic**: Open `core_logic/` files to understand algorithms without reading full source.
2. **Find the right file**: Each doc cites exact source paths (`src/domains/...`, `src/data/...`).
3. **Navigate the store**: `state/` files explain the Zustand orchestrator and derived state pipeline.
4. **Run commands**: `prompts/project_brain.md` lists all npm scripts.
5. **Understand conventions**: Same file documents coding rules, tech stack, known quirks.

## Sources Integration

| Source | How It's Used Here |
|--------|-------------------|
| `AGENTS.md` (root) | Kept at root. `project_brain.md` is the condensed copy. |
| `src/domains/` | Referenced with file paths in `core_logic/` docs |
| `src/data/storage.ts` | Documented in `db/` docs |
| `src/store/` | Referenced in `state/` docs |
| `src/shared/` | Documented in `meta/` docs |
| `public/sw.js`, `sw-register.js` | Documented in `pwa/` docs |
| `memory-bank/` | Content extracted into this directory, then deleted |
| `.windsurf/agents/` | Agent specs moved to `agents/`; unused agents cleaned up |
| `.windsurf/workflows/` | Key workflows moved to `skills/` |
| `.kilo/workflow.md` | Moved to `config/kilo_workflow.md` |
| `templates/PRD.template.md` | Moved to `prompts/prd_template.md` |

## Stats

- **Total files**: 23 (excluding README)
- **Core logic docs**: 5 (recovery, APRE, readiness, periodization, correlations)
- **Database docs**: 2
- **State docs**: 2
- **PWA docs**: 2
- **Meta references**: 3
- **Prompts**: 2
- **Agents**: 3
- **Skills**: 3
- **Config**: 1
- **Enforcement**: 1 (research_first.md)
