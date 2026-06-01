# Session: Exercise Pool System (Flexible Workout Menus)

Date: 2026-05-31
Status: in-progress

## Goal
Implement ExercisePools — instead of fixed exercises, the weekly template defines movement patterns (Pull, Push, etc.) with a pool of equivalent exercises. The athlete selects one before starting the session.

## Tasks
- [ ] 1. Update types — add ExercisePool, ExerciseSlot, update SessionPlan
- [ ] 2. Create ExercisePoolPicker UI component with CSS module
- [ ] 3. Wire pools into plan generation (planning.ts — createPoolsFromTemplate, adapt pipeline)
- [ ] 4. Wire pool picker into WorkoutMode + TodayPage
- [ ] 5. Write unit tests (picker rendering, plan builder with pool, pool selection)
- [ ] 6. Verify APRE works with weighted calisthenics
- [ ] 7. Run npm test && npm run type-check; commit

## Decisions
- Use `ExerciseSlot = Exercise | ExercisePool` union type per task spec
- In adaptation pipeline, separate pools from exercises, process only Exercise objects, merge back
- Pool options mapped from exerciseDatabase by ID
- UI resolves unresolved pools before rendering exercise list
