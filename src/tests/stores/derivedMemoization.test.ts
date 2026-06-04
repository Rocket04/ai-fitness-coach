import { describe, it, expect, beforeEach } from 'vitest';
import { computeDerivedMemo, clearDerivedCache } from '../../store/derivedMemoization.js';
import type { ComputeDerivedParams } from '../../store/computeDerived.js';

const mockParams: ComputeDerivedParams = {
  sessions: [],
  checkins: [],
  startDate: null,
  _trainDays: [1, 2, 3],
  manualOverride: 'unknown',
  todayISO: '2025-01-15',
  checkinTier: 'medium',
  virtualTodayOffset: 0,
  selectedSports: ['running'],
  weeklyTemplate: { days: [null, 'running', null, null, null, null, null], sportOrder: ['running'] },
  rehabIssues: [],
  rehabExercises: [],
  profileLevel: 'intermediate',
  profileGoals: [],
  profileEquipment: {},
};

describe('computeDerivedMemo', () => {
  beforeEach(() => {
    clearDerivedCache();
  });

  it('should compute derived state on first call', () => {
    const result = computeDerivedMemo(mockParams);
    expect(result).toBeDefined();
    expect(result.sessionPlan).toBeDefined();
  });

  it('should return cached result when params are unchanged (same reference)', () => {
    const result1 = computeDerivedMemo(mockParams);
    const result2 = computeDerivedMemo(mockParams);
    // Should be the exact same object reference
    expect(result1).toBe(result2);
  });

  it('should recompute when sessions array changes (different reference)', () => {
    const result1 = computeDerivedMemo(mockParams);
    
    const newSessions: typeof mockParams.sessions = []; // Different reference, even though empty
    const newParams = { ...mockParams, sessions: newSessions };
    const result2 = computeDerivedMemo(newParams);
    
    // Should be different objects because sessions reference changed
    expect(result1).not.toBe(result2);
  });

  it('should recompute when other params change', () => {
    const result1 = computeDerivedMemo(mockParams);
    
    const newParams = { ...mockParams, virtualTodayOffset: 1 };
    const result2 = computeDerivedMemo(newParams);
    
    // Should be different objects
    expect(result1).not.toBe(result2);
  });

  it('should clear cache on clearDerivedCache()', () => {
    const result1 = computeDerivedMemo(mockParams);
    clearDerivedCache();
    const result2 = computeDerivedMemo(mockParams);
    
    // After cache clear, should be different objects
    expect(result1).not.toBe(result2);
  });
});
