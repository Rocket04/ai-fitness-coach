import { describe, it, expect } from 'vitest';
import { isExercisePool } from '../../shared/types.js';
import { getSessionForDate } from '../../domains/training/planning/planning.js';
import { createExercisePool } from '../../domains/training/planning/exercisePool.js';
import type { WeeklyTemplate, ExercisePool, Exercise, ExerciseSlot } from '../../shared/types.js';

describe('ExercisePool integration with planning', () => {
  it('createExercisePool creates an ExercisePool type that isExercisePool detects', () => {
    const pool = createExercisePool('pull', ['pull_up', 'australian_pull_up']);
    expect(isExercisePool(pool)).toBe(true);
    expect(pool.selectedIndex).toBeUndefined();
  });

  it('isExercisePool returns false for regular Exercise objects', () => {
    const ex: Exercise = { n: 'Test', s: '3', r: '10' };
    expect(isExercisePool(ex)).toBe(false);
  });

  it('isExercisePool returns false for plain objects without pattern/options', () => {
    expect(isExercisePool({} as any)).toBe(false);
    expect(isExercisePool({ n: 'foo', s: '3', r: '8' } as any)).toBe(false);
  });

  it('isExercisePool returns true for objects with pattern and options', () => {
    const pool: ExercisePool = { pattern: 'pull', options: [{ n: 'Test', s: '3', r: '8' }] };
    expect(isExercisePool(pool)).toBe(true);
  });

  it('ExerciseSlot union type accepts both Exercise and ExercisePool', () => {
    const slot1: ExerciseSlot = { n: 'Test', s: '3', r: '10' };
    const slot2: ExerciseSlot = createExercisePool('pull', ['pull_up']);
    expect(slot1).toBeDefined();
    expect(slot2).toBeDefined();
  });

  it('getSessionForDate returns a SessionPlan with ExerciseSlot[] exercises', () => {
    const template: WeeklyTemplate = {
      days: ['calisthenics', null, 'calisthenics', null, 'calisthenics', null, null],
      sportOrder: ['calisthenics'],
    };
    const result = getSessionForDate(
      '2026-05-25',
      ['calisthenics'],
      '2026-05-25',
      template,
      0
    );
    expect(result).not.toBeNull();
    expect(Array.isArray(result!.exercises)).toBe(true);
    if (result && result.exercises.length > 0) {
      // All entries should be Exercise objects (not pools)
      const first = result.exercises[0];
      expect(typeof (first as Exercise).n).toBe('string');
    }
  });
});
