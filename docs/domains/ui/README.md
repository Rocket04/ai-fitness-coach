# UI Domain

## Weekly Strip

The weekly 7-day strip in `TodayPage.jsx` displays workout type badges (A/B/C) for each training day.

**Last updated:** 2026-05-31 01:29

The strip now calls `getWorkoutType()` from `js/domains/training/planning/planning.ts` to determine the letter. This ensures the UI stays aligned with the planning engine's `% 3` cycle — 4th training day maps to 'A', 5th to 'B', 6th to 'C', etc., matching `getSessionForDate()`.

Previously the strip used inline `'ABCDEFGH'` indexing, which produced 'D'/'E' letters that the planning engine never uses.
