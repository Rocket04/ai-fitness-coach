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
| `WorkoutType` | `'A' \| 'B' \| 'C' \| null` | Session type helper |
| `ToastType` | `'success' \| 'error'` | Toast notifications |
| `ApreUnit` | `'kg' \| 'lbs'` | APRE weight unit |

## Key Interfaces

| Interface | Fields | Purpose |
|-----------|--------|---------|
| `Checkin` | date, sleepHours, restHR, hrv, hipPain, shoulderPain, breathing, weight, muscleSoreness, energy, mood, sleepQuality, stress, motivation?, readiness?, ts?, notes? | Daily check-in |
| `Session` | key, date, type, completed, readiness, rpe, durationMinutes, sessionLoad?, notes, testResults?, mode?, updatedAt, apreResults?, exerciseResults?, hipPain?, shoulderPain?, postSessionFatigue?, postSessionPain?, plannedTotalSets? | Training session |
| `SessionPlan` | sessionId, date, sport (10-sport union), sessionType (8-type union), name, description, exercises, mode, isDeload, isRestDay, apreRule?, defaultParameters, alternativeForCrossTraining? | Planned session |
| `SportPlanModule` | sport, phases: { base: fn, build: fn, peak: fn, deload: fn } where each is `(weekInPhase: number) => Omit<SessionPlan, 'date' \| 'sessionId'>[]` | Sport module contract |
| `WeeklyTemplate` | days: (string \| null)[], sportOrder, label?, description? | Weekly day layout |
| `Settings` | startDate, trainDays, rehabIssues?, rehabExercises?, level?, goals?, equipment?: string (JSON-serialized Equipment) | User settings |
| `Exercise` | n, s, r, w?, isTest?, isApre?, protocol?, currentRM?, unit?, isCalisthenics?, calisthenicLevel? (deprecated), usesWeight? | Exercise definition |
| `Equipment` | dumbbells_max_kg?, pullup_bar?, dip_bars?, resistance_bands?, barbell?, kettlebell? | Available equipment |

## Interfaces

### Analytics & Trends
| Interface | Fields | Purpose |
|-----------|--------|---------|
| `WeeklySummary` | completed, avgRPE, green, yellow, red | Weekly aggregate stats |
| `MonthStats` | completed, green, yellow, red | Monthly aggregate per month |
| `TrendPoint` | date, recoveryScore, hrv, restHR, sleepHours | Single trend data point |
| `RpeTrendPoint` | date, rpe, type | RPE trend point |
| `WeeklyAverage` | recoveryScore, hrv, restHR | Weekly averages |
| `TrendWarning` | type, severity, metric, consecutiveDays, message | Negative trend warning |
| `OvertrainingWarning` | severity, title, message, recommendation, apreOverride? | Overtraining alert |

### Training Results
| Interface | Fields | Purpose |
|-----------|--------|---------|
| `TestResults` | pullUps, pushUps, plankSec | Fitness test results |
| `ApreSetResult` | reps, weight | Single AMRAP set result |
| `ApreExerciseResult` | exerciseName, protocol, nextRM, unit, set3Reps, set4Reps, adjustment | APRE exercise result |
| `SetResult` | setNumber, completed, repsDone?, weight?, rpe? | Set completion result |
| `ExerciseResult` | exerciseName, plannedSets, completedSets, sets, completed | Exercise completion result |

### Exercise Slots
| Interface | Fields | Purpose |
|-----------|--------|---------|
| `ExercisePool` | pattern, options, selectedIndex? | Exercise pool (user-choice) |
| `ExerciseSlot` | — | Type alias: `Exercise \| ExercisePool` |

### Store Shape
| Interface | Purpose |
|-----------|---------|
| `UserProfile` | Full user profile (sports, trainDays, tier, gadgets, rehab, level, goals, equipment) |
| `AppState` | Full Zustand store state shape |
| `AppDispatch` | Full Zustand store actions |

## Type Guards

- `isExercisePool(slot)` — checks if ExerciseSlot is a pool
- `isExercise(slot)` — checks if ExerciseSlot is a concrete exercise

## Related
- `src/shared/config/constants.js` — app constants
- `src/shared/config/achievements.js` — achievement definitions
- `src/shared/config/tour-steps.js` — tour step configs
