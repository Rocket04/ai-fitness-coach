# APRE Engine (Mann Autoregulation)

**Source:** `src/domains/training/apre/engine.js` (382 lines)

## Protocol Keys

| Key | Rep Range | Use |
|-----|-----------|-----|
| `APRE_3` | 1-5 reps | Strength focus |
| `APRE_6` | 6-8 reps | Hypertrophy/strength |
| `APRE_10` | 9+ reps | Hypertrophy/endurance |

## 4-Set Structure

1. **Set 1**: 50% of current RM (warmup)
2. **Set 2**: 75% of current RM (working)
3. **Set 3**: 100% of current RM (AMRAP — key test set)
4. **Set 4**: Adjusted from Set 3 result per Mann table

## Key Exports

| Function | Signature | Purpose |
|----------|-----------|---------|
| `applyApre(protocolKey, actualReps, unit?)` | → `{ set4Adjust, nextWeekAdjust }` | Mann table lookup |
| `calcApreSets({ protocol, currentRM, unit?, isCalisthenics?, usesWeight?, set3Reps?, recoveryScore? })` | → full 4-set computation | AMRAP adjustment |
| `calcNextWeekRM(protocolKey, currentRM, set4Reps, unit?, isCalisthenics?)` | → new training max | Week-to-week progression |
| `inferApreProtocol(exerciseName, repsStr)` | → `ApreProtocolKey` | Auto-detect from rep range |
| `isStrengthExercise(ex)` | → boolean | Strength exercise classifier |
| `annotateExercisesWithApre(exercises, previousApreResults?, exerciseConfigs?)` | → `Exercise[]` | Marks first 2 strength exercises with APRE metadata |

## Recovery Score Integration

When `recoveryScore < 40`: effective RM is reduced by 10%.

## Calisthenics

Level-based (1-5) or weight-based progression. Epley formula for 1RM:
```
addedWeight * (1 + reps / 30)
```

## Sources
- `src/domains/training/plans/` — 8 sport modules using APRE
- `src/shared/config/constants.js` — `APRE_TABLES` with Mann 2010 adjustment tables
- `src/shared/types.ts` — `ApreProtocolKey`, `ApreUnit`, `ApreSetResult`, `ApreExerciseResult`
