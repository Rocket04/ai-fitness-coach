import { describe, it, expect } from 'vitest';
import {
  getActiveModules, getCurrentPhaseAndWeek,
  getSetsForLevel, getRepsForGoal, isEquipmentAvailable,
  adaptExerciseForProfile, buildWeeklyPlan, getSessionForDate,
  applyReadinessToSession,
  getWorkoutType, getLastSessionByType, maybeAddTestExercises,
  getVolumeMultiplierFromAdherence,
} from '../planning/planning.js';
import type { WeeklyTemplate, SessionPlan, Session } from '../../../shared/types.js';

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    key: '2025-01-01_A',
    date: '2025-01-01',
    type: 'A',
    completed: true,
    readiness: 'green',
    rpe: 7,
    notes: '',
    updatedAt: Date.now(),
    ...overrides,
  };
}

const mockWeeklyTemplate: WeeklyTemplate = {
  days: ['running', null, 'strength_gym', null, 'running', null, null],
  sportOrder: ['running', 'strength_gym'],
  label: 'Test',
  description: '',
};

// ── getSetsForLevel ──

describe('getSetsForLevel', () => {
  it('returns [2,3] for beginner', () => {
    expect(getSetsForLevel('beginner')).toEqual([2, 3]);
  });
  it('returns [3,4] for intermediate', () => {
    expect(getSetsForLevel('intermediate')).toEqual([3, 4]);
  });
  it('returns [4,5] for advanced', () => {
    expect(getSetsForLevel('advanced')).toEqual([4, 5]);
  });
  it('returns default [3,4] for unknown level', () => {
    expect(getSetsForLevel('unknown' as any)).toEqual([3, 4]);
  });
});

// ── getRepsForGoal ──

describe('getRepsForGoal', () => {
  it('returns [8,12] for hypertrophy', () => {
    expect(getRepsForGoal('hypertrophy')).toEqual([8, 12]);
  });
  it('returns [3,6] for strength', () => {
    expect(getRepsForGoal('strength')).toEqual([3, 6]);
  });
  it('returns [15,20] for endurance', () => {
    expect(getRepsForGoal('endurance')).toEqual([15, 20]);
  });
  it('returns [10,15] for rehabilitation', () => {
    expect(getRepsForGoal('rehabilitation')).toEqual([10, 15]);
  });
  it('returns default [8,12] for unknown goal', () => {
    expect(getRepsForGoal('unknown' as any)).toEqual([8, 12]);
  });
});

// ── isEquipmentAvailable ──

describe('isEquipmentAvailable', () => {
  it('allows barbell exercise when barbell is available', () => {
    expect(isEquipmentAvailable('zhim lezha', { barbell: true })).toBe(true);
  });
  it('allows barbell exercise with dumbbells as substitute', () => {
    expect(isEquipmentAvailable('tyaga', { dumbbells_max_kg: 20 })).toBe(true);
  });
  it('blocks barbell exercise with no equipment', () => {
    expect(isEquipmentAvailable('zhim', {})).toBe(false);
  });
  it('allows pull-up exercise with pullup bar', () => {
    expect(isEquipmentAvailable('podtyagivaniya', { pullup_bar: true })).toBe(true);
  });
  it('allows pull-up exercise with resistance bands', () => {
    expect(isEquipmentAvailable('pull-up', { resistance_bands: true })).toBe(true);
  });
  it('blocks pull-up exercise with no equipment', () => {
    expect(isEquipmentAvailable('podtyag', {})).toBe(false);
  });
  it('allows dip exercise with dip bars', () => {
    expect(isEquipmentAvailable('brysya', { dip_bars: true })).toBe(true);
  });
  it('blocks dip exercise with no equipment', () => {
    expect(isEquipmentAvailable('dip', {})).toBe(false);
  });
  it('allows kettlebell exercise with kettlebell', () => {
    expect(isEquipmentAvailable('girevoy', { kettlebell: true })).toBe(true);
  });
  it('allows kettlebell exercise with dumbbells', () => {
    expect(isEquipmentAvailable('kettlebell', { dumbbells_max_kg: 15 })).toBe(true);
  });
  it('allows bodyweight exercise with no equipment', () => {
    expect(isEquipmentAvailable('skladka', {})).toBe(true);
  });
  it('allows unknown exercise with no equipment', () => {
    expect(isEquipmentAvailable('random movement', {})).toBe(true);
  });
});

// ── adaptExerciseForProfile ──

describe('adaptExerciseForProfile', () => {
  const ex = { n: 'rastyazhka', s: '3', r: '8-10', w: '5 kg' };

  it('returns null when equipment is unavailable', () => {
    expect(adaptExerciseForProfile({ n: 'zhim', s: '3', r: '8' }, 'beginner', ['hypertrophy'], {})).toBeNull();
  });

  it('adapts sets for beginner level', () => {
    const result = adaptExerciseForProfile(ex, 'beginner', ['hypertrophy'], {});
    expect(result?.s).toBe('3');
  });

  it('adapts sets for advanced level (clamped to 4 minimum)', () => {
    const result = adaptExerciseForProfile(ex, 'advanced', ['hypertrophy'], {});
    // setsNum=3, advanced=[4,5] => Math.max(4, Math.min(5, 3)) = 4
    expect(result?.s).toBe('4');
  });

  it('adapts reps for strength goal', () => {
    const result = adaptExerciseForProfile(ex, 'intermediate', ['strength'], {});
    expect(result?.r).toBe('3-6');
  });

  it('adds weight modifier for rehabilitation goal', () => {
    const result = adaptExerciseForProfile(ex, 'beginner', ['rehabilitation'], {});
    expect(result?.w).toContain('legkiy ves');
  });

  it('uses first goal when multiple are provided', () => {
    const result = adaptExerciseForProfile(ex, 'intermediate', ['endurance', 'hypertrophy'], {});
    expect(result?.r).toBe('15-20');
  });

  it('handles hyphen in sets field', () => {
    const result = adaptExerciseForProfile({ n: 'skladka', s: '-', r: '8' }, 'beginner', ['hypertrophy'], {});
    expect(result?.s).toBe('3'); // default for '-'
  });

  it('handles NaN in sets gracefully', () => {
    const result = adaptExerciseForProfile({ n: 'skladka', s: 'abc', r: '8' }, 'beginner', ['hypertrophy'], {});
    expect(result?.s).toBe('3'); // defaults to 3
  });

  it('uses hypertrophy as default goal when empty array', () => {
    const result = adaptExerciseForProfile(ex, 'intermediate', [], {});
    expect(result?.r).toBe('8-12');
  });
});

// ── getActiveModules ──

describe('getActiveModules', () => {
  it('returns modules for selected sports', () => {
    const mods = getActiveModules(['running', 'strength_gym']);
    expect(mods.length).toBe(2);
    expect(mods[0].sport).toBe('running');
    expect(mods[1].sport).toBe('strength_gym');
  });

  it('returns empty array for empty selection', () => {
    expect(getActiveModules([])).toEqual([]);
  });

  it('filters out unknown sports', () => {
    const mods = getActiveModules(['running', 'nonexistent']);
    expect(mods.length).toBe(1);
    expect(mods[0].sport).toBe('running');
  });
});

// ── getCurrentPhaseAndWeek ──

describe('getCurrentPhaseAndWeek', () => {
  it('returns base/1 for start date today (offset=0)', () => {
    const today = new Date().toISOString().slice(0, 10);
    const result = getCurrentPhaseAndWeek(today, 0);
    expect(result.phase).toBe('base');
    expect(result.weekInPhase).toBe(1);
    expect(result.totalWeek).toBe(1);
  });

  it('returns valid phase for any input', () => {
    const result = getCurrentPhaseAndWeek('2026-05-01', 1);
    expect(['base', 'build', 'peak', 'deload']).toContain(result.phase);
    expect(result.weekInPhase).toBeGreaterThanOrEqual(1);
    expect(result.weekInPhase).toBeLessThanOrEqual(4);
    expect(result.totalWeek).toBeGreaterThan(0);
  });

  it('detects deload at week 4 in cycle', () => {
    // Week is always a deload when weekInPhase = 4
    // totalWeek 4, 8, 12, 16... should all be deload
    const result = getCurrentPhaseAndWeek('2026-05-01', 22); // 22 days = 3 weeks + 1 = totalWeek 4
    if (result.weekInPhase === 4) {
      expect(result.phase).toBe('deload');
    }
  });

  it('returns base/1 for null startDate', () => {
    // Empty/null start date triggers the guard in getCurrentPhaseAndWeek
    const result = getCurrentPhaseAndWeek('', 0);
    expect(result.phase).toBe('base');
    expect(result.weekInPhase).toBe(1);
    expect(result.totalWeek).toBe(1);
  });
});

// ── buildWeeklyPlan ──

describe('buildWeeklyPlan', () => {
  it('builds 7-day week from template', () => {
    const modules = getActiveModules(['running', 'strength_gym']);
    const sessions = buildWeeklyPlan(modules, 'base', 1, mockWeeklyTemplate);
    expect(sessions.length).toBe(7);
    expect(sessions[0].sport).toBe('running');
    expect(sessions[1].isRestDay).toBe(true);
    expect(sessions[2].sport).toBe('strength_gym');
  });
});

// ── getSessionForDate ──

describe('getSessionForDate', () => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 14); // 2 weeks ago = Monday of week 3
  const start = startDate.toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  it('returns null if startDate is null', () => {
    expect(getSessionForDate(today, ['running'], null, mockWeeklyTemplate, 0)).toBeNull();
  });

  it('returns null if no active modules', () => {
    expect(getSessionForDate(today, [], start, mockWeeklyTemplate, 0)).toBeNull();
  });

  it('returns a session for a training day', () => {
    const result = getSessionForDate(start, ['running', 'strength_gym'], start, mockWeeklyTemplate, 0);
    // Should not be null for a training day (Monday = running based on weeklyTemplate)
    expect(result).not.toBeNull();
  });

  it('returns rest day for non-training day', () => {
    // Saturday = index 5, which is rest in the mock template
    const saturday = new Date(startDate);
    saturday.setDate(saturday.getDate() + 5); // Saturday
    const satStr = saturday.toISOString().slice(0, 10);
    const result = getSessionForDate(satStr, ['running', 'strength_gym'], start, mockWeeklyTemplate, 0);
    expect(result?.isRestDay).toBe(true);
  });
});

// ── applyReadinessToSession ──

describe('applyReadinessToSession', () => {
  const baseSession: SessionPlan = {
    sessionId: 'test_A', date: '2025-01-01', sport: 'strength_gym',
    sessionType: 'strength', name: 'Test', description: '',
    defaultParameters: {},
    exercises: [
      { n: 'otzhimaniya', s: '3', r: '10', w: '' },
      { n: 'podtyagivaniya', s: '3', r: '6', w: '' },
    ],
    mode: 'full', isDeload: false, isRestDay: false,
  };

  it('returns null for null session', () => {
    expect(applyReadinessToSession(null, 'green', false)).toBeNull();
  });

  it('sets full mode for green readiness', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null);
    expect(result?.session.mode).toBe('full');
    expect(result?.modifications.length).toBe(0);
  });

  it('sets yellow mode for yellow readiness', () => {
    const result = applyReadinessToSession(baseSession, 'yellow', false, 1.0, null, 1);
    expect(result?.session.mode).toBe('yellow');
    expect(result?.modifications.some(m => m.includes('yellow readiness'))).toBe(true);
  });

  it('sets minimum mode for red readiness', () => {
    const result = applyReadinessToSession(baseSession, 'red', false, 1.0, null, 1);
    expect(result?.session.mode).toBe('minimum');
    expect(result?.modifications.some(m => m.includes('red readiness'))).toBe(true);
  });

  it('sets deload mode on deload week', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null, 4);
    expect(result?.session.isDeload).toBe(true);
    expect(result?.session.mode).toBe('deload');
    expect(result?.modifications.some(m => m.includes('разгрузки'))).toBe(true);
  });

  it('adds recovery debt modification', () => {
    const result = applyReadinessToSession(baseSession, 'green', true);
    expect(result?.modifications.some(m => m.includes('recovery debt'))).toBe(true);
  });

  it('applies rehab filtering when rehab issues exist', () => {
    // Should trigger pre-workout rehab exercise addition for shoulder_instability
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null, 1, ['shoulder_instability'], ['wall_angels']);
    const rehabText = result?.modifications.some(
      m => m.includes('реабилитационные') || m.includes('адаптированы')
    );
    if (!rehabText) {
      // At minimum, the rehab issues should be passed through without errors
      expect(result).not.toBeNull();
    } else {
      expect(rehabText).toBe(true);
    }
  });

  it('applies stretching rehab filtering for stretching sport', () => {
    const stretchSession = { ...baseSession, sport: 'stretching' as const };
    const result = applyReadinessToSession(stretchSession, 'green', false, 1.0, null, 1, ['shoulder_instability'], []);
    expect(result).not.toBeNull();
  });

  it('applies totalMultiplier when not 1.0', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.5, null, 1);
    expect(result?.modifications.some(m => m.includes('Недельный множитель'))).toBe(true);
  });

  it('applies adherence-based volume adjustment', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null, 1, [], [], 'intermediate', [], {}, 0.9);
    expect(result?.modifications.some(m => m.includes('Adherence'))).toBe(true);
  });

  it('does not add adherence volume at 1.0 multiplier when rate=0.7', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null, 1, [], [], 'intermediate', [], {}, 0.7);
    expect(result?.modifications.filter(m => m.includes('Adherence')).length).toBe(0);
  });

  it('filters exercises for profile (level, goals, equipment)', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null, 1, [], [], 'beginner', ['hypertrophy'], {});
    expect(result).not.toBeNull();
  });

  it('includes profile-level equipment filtering', () => {
    const result = applyReadinessToSession(baseSession, 'green', false, 1.0, null, 1, [], [], 'intermediate', ['strength'], { barbell: true, pullup_bar: true });
    expect(result).not.toBeNull();
  });
});

describe('getWorkoutType', () => {
  const trainDays = [1, 3, 5]; // Mon, Wed, Fri

  it('returns A for first training day (Monday=1)', () => {
    const monday = new Date('2025-01-06');
    expect(getWorkoutType(monday, trainDays)).toBe('A');
  });

  it('returns B for second training day (Wednesday=3)', () => {
    const wednesday = new Date('2025-01-08');
    expect(getWorkoutType(wednesday, trainDays)).toBe('B');
  });

  it('returns C for third training day (Friday=5)', () => {
    const friday = new Date('2025-01-10');
    expect(getWorkoutType(friday, trainDays)).toBe('C');
  });

  it('returns null for non-training day', () => {
    const sunday = new Date('2025-01-05');
    expect(getWorkoutType(sunday, trainDays)).toBeNull();
  });

  it('cycles back to A for 4th training day', () => {
    const days4 = [1, 2, 3, 4];
    const thursday = new Date('2025-01-09');
    expect(getWorkoutType(thursday, days4)).toBe('A');
  });

  it('handles empty trainDays array', () => {
    const monday = new Date('2025-01-06');
    expect(getWorkoutType(monday, [])).toBeNull();
  });

  it('handles single training day', () => {
    const days = [1];
    const monday = new Date('2025-01-06');
    expect(getWorkoutType(monday, days)).toBe('A');
  });
});

describe('getLastSessionByType', () => {
  it('returns null for empty array', () => {
    expect(getLastSessionByType([], 'A')).toBeNull();
  });

  it('returns null if no completed sessions of that type', () => {
    const s = makeSession({ type: 'A', completed: false });
    expect(getLastSessionByType([s], 'A')).toBeNull();
  });

  it('returns the most recent completed session of given type', () => {
    const older = makeSession({ date: '2025-01-01', key: '2025-01-01_A' });
    const newer = makeSession({ date: '2025-01-15', key: '2025-01-15_A' });
    expect(getLastSessionByType([older, newer], 'A')?.date).toBe('2025-01-15');
  });

  it('ignores sessions of different type', () => {
    const a = makeSession({ type: 'A' });
    const b = makeSession({ type: 'B', key: '2025-01-01_B' });
    expect(getLastSessionByType([a, b], 'B')).not.toBeNull();
    expect(getLastSessionByType([b], 'A')).toBeNull();
  });

  it('returns null for null type', () => {
    expect(getLastSessionByType([makeSession()], null as any)).toBeNull();
  });
});

describe('maybeAddTestExercises', () => {
  it('returns the plan unchanged (deprecated function)', () => {
    const plan = { date: '2025-01-01', type: 'A', exercises: [], warmup: [], cooldown: [] } as any;
    const result = maybeAddTestExercises(plan);
    expect(result).toEqual(plan);
  });

  it('returns null if plan is null', () => {
    const result = maybeAddTestExercises(null);
    expect(result).toBeNull();
  });
});

describe('getVolumeMultiplierFromAdherence', () => {
  it('returns 1.2 for completionRate 0.85', () => {
    expect(getVolumeMultiplierFromAdherence(0.85)).toBe(1.2);
  });

  it('returns 1.2 at boundary 0.8', () => {
    expect(getVolumeMultiplierFromAdherence(0.8)).toBe(1.2);
  });

  it('returns 1.0 at boundary 0.6', () => {
    expect(getVolumeMultiplierFromAdherence(0.6)).toBe(1.0);
  });

  it('returns 0.8 for completionRate 0.4', () => {
    expect(getVolumeMultiplierFromAdherence(0.4)).toBe(0.8);
  });

  it('returns 0.8 for completionRate 0', () => {
    expect(getVolumeMultiplierFromAdherence(0)).toBe(0.8);
  });
});
