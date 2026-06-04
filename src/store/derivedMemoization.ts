/**
 * Memoization layer for computeDerived.
 * Caches result based on reference equality of sessions and checkins arrays.
 * This prevents unnecessary recomputation when only form fields change (e.g., rpe, sleepHours).
 */

import type { ComputeDerivedParams, DerivedState } from './computeDerived.js';
import { computeDerived as computeDerivedCore } from './computeDerived.js';

interface MemoCache {
  sessions: any[];
  checkins: any[];
  profile: string; // JSON stringified profile params
  other: string; // JSON stringified other params
  result: DerivedState;
}

let cache: MemoCache | null = null;

/**
 * Computes derived state with memoization based on:
 * - sessions array reference
 * - checkins array reference
 * - profile-related fields (level, goals, equipment, rehabIssues, rehabExercises)
 * - other params (startDate, todayISO, checkinTier, etc.)
 *
 * Avoids recomputation when only UI-state changes (e.g., form field values).
 */
export function computeDerivedMemo(params: ComputeDerivedParams): DerivedState {
  // Extract profile params
  const profileKey = JSON.stringify({
    level: params.profileLevel,
    goals: params.profileGoals,
    equipment: params.profileEquipment,
    rehabIssues: params.rehabIssues,
    rehabExercises: params.rehabExercises,
  });

  // Extract other params (excluding sessions/checkins)
  const otherKey = JSON.stringify({
    startDate: params.startDate,
    trainDays: params._trainDays,
    manualOverride: params.manualOverride,
    todayISO: params.todayISO,
    checkinTier: params.checkinTier,
    virtualTodayOffset: params.virtualTodayOffset,
    selectedSports: params.selectedSports,
    weeklyTemplate: params.weeklyTemplate,
  });

  // Check cache: if sessions, checkins, profile, and other params haven't changed by reference or value
  if (
    cache &&
    cache.sessions === params.sessions &&
    cache.checkins === params.checkins &&
    cache.profile === profileKey &&
    cache.other === otherKey
  ) {
    return cache.result;
  }

  // Recompute and update cache
  const result = computeDerivedCore(params);
  cache = {
    sessions: params.sessions,
    checkins: params.checkins,
    profile: profileKey,
    other: otherKey,
    result,
  };

  return result;
}

/**
 * Clear memoization cache (use after data reset or significant changes).
 */
export function clearDerivedCache() {
  cache = null;
}
