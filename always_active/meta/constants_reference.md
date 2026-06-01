# Constants Reference

**Source:** `src/shared/config/constants.js` (441 lines)

## Key Exports

| Export | Type | Content |
|--------|------|---------|
| `DAYS` | string[] | `['Пн','Вт','Ср','Чт','Пт','Сб','Вс']` |
| `RECOVERY_WEIGHTS` | object | `{ hrv: 0.4, sleep: 0.3, rhr: 0.1, subjective: 0.2 }` |
| `SUBJECTIVE_THRESHOLDS` | object | Soreness >=4, energy <=2, mood <=2, stress >=4, sleepQuality <=2 |
| `APRE_TABLES` | object | Mann 2010 tables for 3RM/6RM/10RM with rep→adjustment mapping |
| `CALISTHENICS_PROGRESSIONS` | object | Level 1–5 mapping (Easy→Elite) |
| `ZONES` | array | 5 HR zones with BPM ranges and descriptions |
| `HRV_GUIDE` | array | 4 HRV ranges with color labels |
| `GADGETS` | array | 4 device types → tier mapping |
| `SPORT_CATEGORIES` | array | 4 categories (cardio, strength, mindbody, combat) |
| `MORNING_ROUTINE` | array | 7 morning activation exercises |
| `EVENING_ROUTINE` | array | 8 evening relaxation exercises |
| `NUTRITION` | array | 8 nutritional guidelines |
| `TRAINING_PLANS` | array | 4 preset training plans (rehab, running, strength, full-body) |
| `deriveTierFromGadgets(gadgets)` | function | Auto-derives checkin tier |
| `DAYS_TO_DOW` | number[] | `[1,2,3,4,5,6,0]` — maps DAYS index to Date.getDay() |
| `DOW_TO_DAYS_INDEX` | number[] | `[6,0,1,2,3,4,5]` — maps Date.getDay() to DAYS index |
| `TRAIN_ORDER` | string[] | `['A','B','C']` — rotation order for training types |
| `MONTHS` | object[] | 3 month objects from preset training plans |

## Achievements

**Source:** `src/shared/config/achievements.js` (354 lines)

20 achievements across 6 categories (CHECKIN, WORKOUT, STREAK, RECOVERY, TEST, CONSISTENCY) with 3 tiers (BRONZE, SILVER, GOLD). Each has a `test()` function and optional `progress()`.

## Exercise Library

**Source:** `src/domains/profile/exerciseDatabase.ts` (610 lines)

52 exercises in `exerciseLibrary` (Record<string, ExerciseInfo>) with helper functions `getSafeExercises(rehabIssues)`, `getRehabExercises(rehabIssues)`, `filterExercisesForRehab(exercises, rehabIssues)`, `filterStretchingForRehab(exercises, rehabIssues)`. Covering:
- Strength (squat, deadlift, bench press, OHP, rows, pull-ups, dips)
- Calisthenics (push-up variants, ring rows, scapular work)
- Rehab (iliopsoas stretch, glute bridge, clamshell, wall slides, face pulls)
- Cardio (running, cycling, walking, swimming)
- Mobility (cat-cow, pigeon, wall angels, thoracic extension)

## Tour Steps

**Source:** `src/shared/config/tour-steps.js` (83 lines)

8 guided tour steps with CSS selectors and i18n keys. Helper functions: `getTotalSteps()`, `getStep(index)`, `getStepNumber(index)`.
