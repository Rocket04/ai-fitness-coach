# Types Reference

**Source:** `src/shared/types.ts` (413 lines)

## Key Unions

| Type | Values | Used In |
|------|--------|---------|
| `ReadinessStatus` | `'green' \| 'yellow' \| 'red'` | Session adaptation |
| `ManualStatus` | `'green' \| 'yellow' \| 'red' \| 'unknown'` | Override |
| `SessionType` | `'A' \| 'B' \| 'C' \| 'rest' \| 'morning' \| 'evening' \| 'mobility'` | Training log |
| `SessionMode` | `'full' \| 'yellow' \| 'minimum' \| 'deload'` | Training intensity |
| `PhaseType` | `'base' \| 'build' \| 'peak' \| 'deload'` | Periodization |
| `ApreProtocolKey` | `'APRE_3' \| 'APRE_6' \| 'APRE_10'` | APRE engine |
| `FitnessLevel` | `'beginner' \| 'intermediate' \| 'advanced'` | Profile |
| `FitnessGoal` | `'hypertrophy' \| 'strength' \| 'endurance' \| 'rehabilitation'` | Profile |
| `RehabIssue` | `'hips' \| 'shoulder' \| 'back' \| 'knees' \| 'neck' \| 'elbow' \| 'wrist'` | Rehab |
| `BreathingStatus` | `'good' \| 'mild' \| 'bad'` | Checkin |

## Key Interfaces

| Interface | Fields | Purpose |
|-----------|--------|---------|
| `Checkin` | date, sleepHours, restHR, hrv, hipPain, shoulderPain, breathing, weight, muscleSoreness, energy, mood, sleepQuality, stress, notes? | Daily check-in |
| `Session` | key, date, type, completed, readiness, rpe, durationMinutes, sessionLoad?, notes, testResults?, mode?, updatedAt, apreResults?, exerciseResults? | Training session |
| `SessionPlan` | sessionId, date, sport, sessionType, name, description, exercises, mode, isDeload, isRestDay, apreRule? | Planned session |
| `SportPlanModule` | sport, phases: { base, build, peak, deload } | Sport module contract |
| `WeeklyTemplate` | days, sportOrder, label?, description? | Weekly day layout |
| `Settings` | startDate, trainDays, rehabIssues?, rehabExercises?, level?, goals?, equipment? | User settings |
| `Exercise` | n, s, r, w?, isTest?, isApre?, protocol?, currentRM?, unit?, isCalisthenics? | Exercise definition |
| `Equipment` | dumbbells_max_kg?, pullup_bar?, dip_bars?, resistance_bands?, barbell?, kettlebell? | Available equipment |

## Type Guards

- `isExercisePool(slot)` — checks if ExerciseSlot is a pool
- `isExercise(slot)` — checks if ExerciseSlot is a concrete exercise

## Related
- `src/shared/config/constants.js` — app constants
- `src/shared/config/achievements.js` — achievement definitions
- `src/shared/config/tour-steps.js` — tour step configs
