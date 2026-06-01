# Periodization Engine

**Sources:**
- `src/domains/training/planning/planning.ts` (430 lines)
- `src/domains/training/planning/weeklyPlan.ts` (134 lines)
- `src/domains/training/planning/loadAdjustments.ts` (167 lines)
- `src/domains/training/plans/` — 8 sport plan modules

## 4-Phase × 4-Week Cycle

| Week | Phase | Description |
|------|-------|-------------|
| 1 | `base` | Foundation volume, lower intensity |
| 2 | `build` | Progressive overload |
| 3 | `peak` | High intensity, peak volume |
| 4 | `deload` | 40% volume reduction, recovery |

Calculated by `getCurrentPhaseAndWeek(startDate, virtualTodayOffset?)` from week difference.

## 8 Sport Module Registry

| Module | Sport | File |
|--------|-------|------|
| RunningPlanModule | running | `plans/running.ts` (342 lines) |
| StrengthGymPlanModule | strength_gym | `plans/strength.ts` (334 lines) |
| CyclingPlanModule | cycling | `plans/cycling.ts` (99 lines) |
| SwimmingPlanModule | swimming | `plans/swimming.ts` (87 lines) |
| CalisthenicsPlanModule | calisthenics | `plans/calisthenics.ts` (134 lines) |
| YogaPlanModule | yoga | `plans/yoga.ts` (93 lines) |
| StretchingPlanModule | stretching | `plans/stretching.ts` (111 lines) |
| WalkingPlanModule | walking | `plans/walking.ts` (92 lines) |

All implement `SportPlanModule` interface: `{ sport, phases: { base, build, peak, deload } }`.

## Adaptation Pipeline (`getAdaptedSessionForDate`)

1. Select session from module's phase generator
2. Compute mode from readiness/debt/deload (full/yellow/minimum/deload)
3. Apply rehab filtering (exercise substitution) + pre-workout rehab exercises
4. Apply profile adaptation (level-based sets, goal-based reps, equipment check)
5. Apply `totalMultiplier` from yellow/minimum/deload mode
6. Apply APRE RPE adjustment
7. Adjust exercises for mode (`adjustExercisesForMode` — sets/volume)
8. Apply APRE annotations (protocol injection, RM restoration)
9. Apply adherence multiplier (1.2/1.0/0.8 based on completion rate)
10. Merge exercise pools (user-choice resolution)

## Key Functions

- `buildWeeklyPlan(modules, phase, weekInPhase, weeklyTemplate)` → `SessionPlan[]` (7 days)
- `getSessionForDate(date, selectedSports, startDate, weeklyTemplate, offset?)` → `SessionPlan | null`
- `getAdaptedSessionForDate(...)` → `{ session, modifications } | null` — main entry point
- `applyReadinessToSession(...)` → `{ session, modifications } | null`
- `getVolumeMultiplierFromAdherence(completionRate)` → 1.2/1.0/0.8

## Types

- `src/shared/types.ts` — `SessionPlan`, `SportPlanModule`, `WeeklyTemplate`, `ExerciseSlot`, `PhaseType`
- `src/domains/training/planning/weeklyPlan.ts` — `WeeklyPlanDay`, `WeeklyPlan`
