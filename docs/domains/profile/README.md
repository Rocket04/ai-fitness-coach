# Profile Domain

User profile management: exercise database and rehabilitation protocols.

## Files

| File | Description |
|------|-------------|
| `exerciseDatabase.ts` | Exercise library (610 lines, 55 exercises) — metadata: target muscles, equipment, rehab tags, contraindications, technique notes. New: `standing_woodchopper`, `rear_delt_fly_standing`, `bulgarian_split_squat` |
| `rehabProtocol.ts` | Rehabilitation protocols — 3 protocols (hip snapping, shoulder stability, postural), issue-to-protocol mapping, rehab session builder |

## Key Functions

- `getSafeExercises()` — filtered exercise list (avoids rehab-contraindicated exercises)
- `getRehabExercises()` — rehab-specific exercise list
- `filterExercisesForRehab()` — equipment/contraindication filtering
- `buildRehabSession()` / `getRehabDailySession()` — rehab plan generation

## Coverage

- Exercise database: 92.53% stmts
- Rehab protocol: 90.38% stmts
