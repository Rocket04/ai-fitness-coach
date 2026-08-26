# computeDerived — 40+ Derived Fields

**Source:** `src/store/computeDerived.ts` (241 lines)

## Signature

```typescript
computeDerived(
  sessions, checkins, startDate, trainDays, manualOverride, todayISO,
  checkinTier?, virtualTodayOffset?, selectedSports?, weeklyTemplate?,
  rehabIssues?, rehabExercises?, profileLevel?, profileGoals?, profileEquipment?
) => DerivedState
```

## All Derived Fields

### Today / Tomorrow
- `todayDate`, `tomorrowDate` — parsed ISO dates

### Readiness
- `lastCheckin` — most recent checkin (sorted)
- `autoReadiness` — from `calcReadiness()`
- `readiness` — effective after `getEffectiveReadiness()` (respects manual override)
- `recoveryDebt` — from `detectRecoveryDebt()` (last 3 checkins)

### Recovery Score
- `recoveryScore` — for last checkin
- `scoreLast30DayAvg` — average over 30 days (requires >=14 checkins)

### Periodization
- `phase`, `weekInPhase`, `totalWeek` — from `getCurrentPhaseAndWeek()`
- `weekLabel` — `'Неделя ${totalWeek}'` — Russian week label string

### Today's Training
- `sessionPlan`, `planModifications` — from `getAdaptedSessionForDate()`
- `tomorrowPlan` — same for tomorrow

### Weekly Plan
- `weeklyPlan` — 7-day plan from `buildWeeklyPlanDays()`
- `weeklyAdherenceMultiplier` — from `getVolumeMultiplierFromAdherence()`

### History & Stats
- `testHistory` — sessions with test results
- `monthStats` — `{ completed, green, yellow, red }` per month
- `morningDone`, `eveningDone`, `trainingDone` — boolean flags
- `streak` — current checkin streak

### Analytics
- `coachAdvice` — from `getCoachAdvice()`
- `correlations` — all 6 from `getAllCorrelations()`
- `trendData7`, `trendData30` — trend arrays
- `rpeTrend7`, `rpeTrend30` — RPE trend arrays
- `weeklyAverages` — per-week aggregates
- `trendWarnings` — from `detectNegativeTrends()`
- `overtrainingWarning` — from `getOvertrainingWarning()`
