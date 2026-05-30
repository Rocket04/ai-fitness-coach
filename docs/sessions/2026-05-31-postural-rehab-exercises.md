# Session: Add postural and rehabilitation exercises to exercise database

**Date**: 2026-05-31
**Role**: Developer
**Skill**: TDD

## Goal

Add 9 missing postural and rehabilitation exercises from the clinical plan to `exerciseDatabase.ts` so the rehab engine can use them.

## What was done

1. Analyzed existing library — 6 of 9 requested exercises already existed (`scapular_pull_up`, `ring_row_neutral`, `serratus_anterior_plank`, `side_lying_hip_abduction`, `hip_flexor_kneeling_stretch`, `it_band_stretch`).
2. Added 2 new exercises: `wall_angels` (posture/shoulder rehab), `weighted_dead_bug` (core/back rehab with dumbbell).
3. Updated `chin_tuck.rehabFor` to include `'posture'` tag (was only `'neck'`).
4. Wrote unit tests (13 total across both test files) verifying:
   - New entries exist in `exerciseLibrary`
   - `chin_tuck` now tagged with both `'posture'` and `'neck'`
   - `getRehabExercises` returns correct exercises for posture, shoulder, and hip rehab issues

## Files changed

- `js/domains/profile/exerciseDatabase.ts` — added `wall_angels`, `weighted_dead_bug`; updated `chin_tuck.rehabFor`
- `js/domains/profile/tests/exerciseDatabase.test.ts` — added 6 new tests
- `js/tests/core/exerciseDatabase.test.ts` — added same 6 new tests (duplicate)

## Results

- `npm test`: 757 passed, 64 files, 0 failures
- `npm run type-check`: clean (0 errors)
