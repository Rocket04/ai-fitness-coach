# Analytics Domain

Trend analysis, correlations, streak tracking, and weekly/monthly statistics.

## Files

| File | Description |
|------|-------------|
| `analytics.ts` | Trend data, RPE trend, negative trend detection, weekly averages, overtraining warning, period comparison |
| `correlations.ts` | 6 behavioral correlation functions linking sleep/HRV/stress/energy to recovery outcomes |
| `stats.ts` | Weekly summary, monthly stats |
| `streak.ts` | Checkin, training, and green-readiness streak tracking with bonus calculation |
| `weekReview.ts` | Week-over-week comparison, best lift delta detection |

## Key Functions

### analytics.ts
- `getTrendData()` — 7/30-day trend arrays from checkins (recoveryScore, HRV, restHR, sleepHours)
- `getRpeTrend()` — RPE trend from sessions
- `detectNegativeTrends()` — flags declining metrics over consecutive days
- `getWeeklyAverages()` — per-week aggregates of recoveryScore, HRV, restHR
- `getOvertrainingWarning()` — multi-factor overtraining alert
- `calculateWeeklyCompletionRate()` — session completion rate for a given week
- `getPeriodComparison()` — compare performance between two periods

### correlations.ts
- `sleepToRecovery()` — avg recovery score with ≥7h vs <7h sleep
- `sleepQualityToHrv()` — avg HRV with sleep quality ≥4 vs <4
- `stressToRecovery()` — recovery score at low stress (1–2) vs high stress (3+)
- `energyToRecovery()` — recovery score at energy ≥4 vs <4
- `hrvToReadiness()` — % green readiness when HRV above vs below baseline
- `weightTrend()` — linear regression slope (kg/week change)
- `getAllCorrelations()` — runs all 6 correlations at once

### stats.ts
- `getWeeklySummary()` — weekly count of completed/green/yellow/red + avg RPE
- `getMonthStats()` — monthly aggregates per year-month

### streak.ts
- `getCheckinStreak()` — current consecutive checkin streak
- `getTrainingStreak()` — current consecutive training streak (skips rest days)
- `getGreenStreak()` — current consecutive green-readiness streak
- `getAllStreaks()` — all 3 streak types at once
- `getStreakBonus()` — volume bonus multiplier from streak length
- `getLongestStreak()` — longest recorded checkin streak

### weekReview.ts
- `getBestLiftDelta()` — best week-over-week lift improvement
- `getPreviousWeekAvgScore()` — current vs previous week average recovery score
