import { describe, it, expect } from 'vitest';
import {
  createExercisePool,
  hasUnresolvedPools,
  getUnresolvedPools,
  resolvePool,
  resolveAllPools,
} from '../../domains/training/planning/exercisePool.js';

describe('exercisePool utilities', () => {
  describe('createExercisePool', () => {
    it('creates a pool with options from exerciseDatabase by ID', () => {
      const pool = createExercisePool('pull', ['pull_up', 'australian_pull_up']);
      expect(pool.pattern).toBe('pull');
      expect(pool.selectedIndex).toBeUndefined();
      expect(pool.options).toHaveLength(2);
      expect(pool.options[0].n).toBe('Подтягивания');
      expect(pool.options[1].n).toBe('Австралийские подтягивания на кольцах');
    });

    it('skips unknown exercise IDs silently', () => {
      const pool = createExercisePool('push', ['push_up', 'nonexistent_exercise']);
      expect(pool.options).toHaveLength(1);
      expect(pool.options[0].n).toContain('Отжимания');
    });

    it('returns empty options for all unknown IDs', () => {
      const pool = createExercisePool('core', ['unknown_1', 'unknown_2']);
      expect(pool.options).toHaveLength(0);
    });
  });

  describe('hasUnresolvedPools', () => {
    it('returns true when a pool has no selectedIndex', () => {
      const pool = createExercisePool('pull', ['pull_up', 'australian_pull_up']);
      const slots = [{ n: 'Разминка', s: '1', r: '5 min' }, pool];
      expect(hasUnresolvedPools(slots)).toBe(true);
    });

    it('returns false when all pools are resolved', () => {
      const pool = { ...createExercisePool('pull', ['pull_up']), selectedIndex: 0 };
      const slots = [{ n: 'Разминка', s: '1', r: '5 min' }, pool];
      expect(hasUnresolvedPools(slots)).toBe(false);
    });

    it('returns false when there are no pools', () => {
      const slots = [{ n: 'Exercise A', s: '3', r: '8' }, { n: 'Exercise B', s: '3', r: '10' }];
      expect(hasUnresolvedPools(slots)).toBe(false);
    });

    it('returns false for empty slots', () => {
      expect(hasUnresolvedPools([])).toBe(false);
    });
  });

  describe('getUnresolvedPools', () => {
    it('returns only unresolved pools', () => {
      const pool1 = createExercisePool('pull', ['pull_up']);
      const pool2 = { ...createExercisePool('push', ['push_up']), selectedIndex: 0 };
      const slots = [{ n: 'Разминка', s: '1', r: '5 min' }, pool1, pool2];
      const unresolved = getUnresolvedPools(slots);
      expect(unresolved).toHaveLength(1);
      expect(unresolved[0].pattern).toBe('pull');
    });
  });

  describe('resolvePool', () => {
    it('returns the selected exercise from the pool', () => {
      const pool = createExercisePool('pull', ['pull_up', 'australian_pull_up']);
      const ex = resolvePool(pool, 1);
      expect(ex.n).toBe('Австралийские подтягивания на кольцах');
    });

    it('clamps index to valid range', () => {
      const pool = createExercisePool('pull', ['pull_up']);
      const ex = resolvePool(pool, 5);
      expect(ex.n).toBe('Подтягивания');
    });

    it('handles negative index', () => {
      const pool = createExercisePool('pull', ['pull_up']);
      const ex = resolvePool(pool, -1);
      expect(ex.n).toBe('Подтягивания');
    });
  });

  describe('resolveAllPools', () => {
    it('resolves all pools to concrete exercises', () => {
      const pool1 = { ...createExercisePool('pull', ['pull_up']), selectedIndex: 0 };
      const pool2 = createExercisePool('push', ['push_up']);
      const warmup = { n: 'Разминка', s: '1', r: '5 min' };
      const slots = [warmup, pool1, pool2];
      const resolved = resolveAllPools(slots);
      expect(resolved).toHaveLength(3);
      expect(resolved[0]).toEqual(warmup);
      expect(resolved[1].n).toBe('Подтягивания');
      // Unselected pool falls back to first option
      expect(resolved[2].n).toBe('Отжимания');
    });
  });
});
