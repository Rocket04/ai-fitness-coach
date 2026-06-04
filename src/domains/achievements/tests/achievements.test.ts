// js/domains/achievements/tests/achievements.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Checkin, Session } from '../../../shared/types.js';

function makeCheckin(date: string, overrides: Partial<Checkin> = {}): Checkin {
  return {
    date,
    sleepHours: 7,
    restHR: 60,
    hrv: 50,
    hipPain: 0,
    shoulderPain: 0,
    breathing: 'good',
    weight: 70,
    muscleSoreness: 0,
    energy: 5,
    mood: 5,
    sleepQuality: 5,
    stress: 3,
    readiness: 'green',
    ts: Date.now(),
    ...overrides,
  };
}

function makeSession(date: string, type: 'A' | 'B' | 'C' | 'morning' | 'evening' = 'A', completed = true): Session {
  return {
    key: `${date}_${type}`,
    date,
    type,
    completed,
    readiness: 'green',
    rpe: 7,
    notes: '',
    updatedAt: Date.now(),
  };
}

const mockToArray = vi.fn();
const mockBulkAdd = vi.fn();
const mockClear = vi.fn();

vi.mock('../../../data/storage.js', () => ({
  getActiveDatabase: () => ({
    achievements: {
      toArray: () => mockToArray(),
      bulkAdd: (...args: any[]) => mockBulkAdd(...args),
      clear: () => mockClear(),
    },
  }),
}));

describe('Achievement System', () => {
  beforeEach(() => {
    mockToArray.mockReset();
    mockBulkAdd.mockReset();
    mockClear.mockReset();
  });

  describe('checkAchievements', () => {
    it('7 checkins unlocks First Week achievement', async () => {
      mockToArray.mockResolvedValue([]);
      const { checkAchievements } = await import('../achievements.js');
      const checkins = Array.from({ length: 7 }, (_, i) => makeCheckin(`2025-01-${10 + i}`));
      const newAchievements = await checkAchievements([], checkins, [], null);
      expect(newAchievements.some(a => a.key === 'checkin_first')).toBe(true);
    });

    it('30 checkins unlocks First Month achievement', async () => {
      mockToArray.mockResolvedValue([]);
      const { checkAchievements } = await import('../achievements.js');
      const checkins = Array.from({ length: 30 }, (_, i) => makeCheckin(`2025-01-${i + 1}`));
      const newAchievements = await checkAchievements([], checkins, [], null);
      expect(newAchievements.some(a => a.key === 'checkin_month')).toBe(true);
    });

    it('no data yields no new achievements', async () => {
      mockToArray.mockResolvedValue([]);
      const { checkAchievements } = await import('../achievements.js');
      const newAchievements = await checkAchievements([], [], [], null);
      expect(newAchievements).toHaveLength(0);
    });

    it('already-unlocked achievements are skipped', async () => {
      mockToArray.mockResolvedValue([{ achievementKey: 'checkin_first', earnedAt: Date.now() }]);
      const { checkAchievements } = await import('../achievements.js');
      const checkins = Array.from({ length: 7 }, (_, i) => makeCheckin(`2025-01-${10 + i}`));
      const newAchievements = await checkAchievements([], checkins, [], null);
      expect(newAchievements.some(a => a.key === 'checkin_first')).toBe(false);
    });
  });

  describe('getAchievementStatus', () => {
    it('shows progress toward monthly goal', async () => {
      mockToArray.mockResolvedValue([]);
      const { getAchievementStatus } = await import('../achievements.js');
      const checkins = Array.from({ length: 10 }, (_, i) => makeCheckin(`2025-01-${i + 1}`));
      const status = await getAchievementStatus([], checkins, [], null);
      const monthlyGoal = status.find(a => a.key === 'checkin_month');
      expect(monthlyGoal).toBeDefined();
      const progress = (monthlyGoal as any).progress;
      expect(progress).toBeDefined();
      expect(progress.current).toBe(10);
      expect(progress.target).toBe(30);
    });

    it('marks unlocked achievements with earnedAt timestamp', async () => {
      const earnedAt = 1700000000000;
      mockToArray.mockResolvedValue([{ achievementKey: 'checkin_first', earnedAt }]);
      const { getAchievementStatus } = await import('../achievements.js');
      const checkins = Array.from({ length: 7 }, (_, i) => makeCheckin(`2025-01-${10 + i}`));
      const status = await getAchievementStatus([], checkins, [], null);
      const firstCheckin = status.find(a => a.key === 'checkin_first');
      expect(firstCheckin?.earnedAt).toBe(earnedAt);
    });
  });

  describe('pure helper functions', () => {
    it('groupByTier groups achievements by tier', async () => {
      const { groupByTier } = await import('../achievements.js');
      const achievements = [
        { key: 'a', tier: 'bronze' } as any,
        { key: 'b', tier: 'silver' } as any,
        { key: 'c', tier: 'bronze' } as any,
      ];
      const grouped = groupByTier(achievements);
      expect(grouped.bronze).toHaveLength(2);
      expect(grouped.silver).toHaveLength(1);
    });

    it('groupByCategory groups achievements by category', async () => {
      const { groupByCategory } = await import('../achievements.js');
      const achievements = [
        { key: 'a', category: 'checkin' } as any,
        { key: 'b', category: 'workout' } as any,
        { key: 'c', category: 'checkin' } as any,
      ];
      const grouped = groupByCategory(achievements);
      expect(grouped.checkin).toHaveLength(2);
      expect(grouped.workout).toHaveLength(1);
    });
  });
});
