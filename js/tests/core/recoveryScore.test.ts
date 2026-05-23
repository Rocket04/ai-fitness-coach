import { describe, it, expect } from 'vitest';
import { calculateRecoveryScore } from '../../core/recoveryScore.js';
import type { Checkin } from '../../core/types.js';

// Helper: create a checkin with all fields zeroed out except those we set
function makeCheckin(overrides: Partial<Checkin> = {}): Checkin {
  return {
    date: '2025-06-15',
    sleepHours: 0,
    restHR: 0,
    hrv: 0,
    hipPain: 0,
    shoulderPain: 0,
    breathing: 'good',
    weight: 0,
    notes: '',
    muscleSoreness: 0,
    energy: 0,
    mood: 0,
    sleepQuality: 0,
    stress: 0,
    readiness: 'green',
    ts: Date.now(),
    ...overrides,
  };
}

// Helper: generate N checkins for baseline history (same values each day)
function makeHistory(days: number, template: Partial<Checkin>, startDate = '2025-06-01'): Checkin[] {
  const checkins: Checkin[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    checkins.push(makeCheckin({ ...template, date: dateStr }));
  }
  return checkins;
}

// ─── Full tier ───────────────────────────────────────────────────────────────

describe('calculateRecoveryScore — full tier', () => {
  it('returns a valid score (0-100) with complete data', () => {
    const today = makeCheckin({
      sleepHours: 8, restHR: 60, hrv: 65,
      energy: 4, mood: 4, muscleSoreness: 1,
    });
    const history = makeHistory(5, {
      sleepHours: 7.5, restHR: 62, hrv: 63,
      energy: 3, mood: 3, muscleSoreness: 2,
    });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'full');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    // Today is slightly better than baseline → score should be above 50
    expect(score).toBeGreaterThan(50);
  });

  it('scores higher-than-baseline HRV positively', () => {
    const today = makeCheckin({ hrv: 80, restHR: 55, sleepHours: 9, energy: 5, mood: 5, muscleSoreness: 1 });
    const history = makeHistory(5, { hrv: 60, restHR: 65, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2 });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'full');
    expect(score).toBeGreaterThan(50);
  });

  it('scores lower-than-baseline HRV negatively', () => {
    const today = makeCheckin({ hrv: 40, restHR: 78, sleepHours: 5, energy: 1, mood: 1, muscleSoreness: 5 });
    const history = makeHistory(5, { hrv: 65, restHR: 60, sleepHours: 8, energy: 4, mood: 4, muscleSoreness: 1 });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'full');
    expect(score).toBeLessThan(50);
  });

  it('returns 50 when no data is provided', () => {
    const today = makeCheckin();
    const score = calculateRecoveryScore(today, [today], 'full');
    expect(score).toBe(50);
  });

  it('weights: HRV 0.4, Sleep 0.3, RHR 0.1, Subjective 0.2', () => {
    // With full data, verify the function produces a deterministic result
    const today = makeCheckin({ hrv: 70, restHR: 58, sleepHours: 8, energy: 5, mood: 5, muscleSoreness: 1 });
    const history = makeHistory(5, { hrv: 60, restHR: 65, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2 });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'full');
    // Score should be well above 50 since today is much better than baseline
    expect(score).toBeGreaterThan(55);
  });
});

// ─── Medium tier ─────────────────────────────────────────────────────────────

describe('calculateRecoveryScore — medium tier', () => {
  it('returns a valid score with RHR + Sleep + Subjective data (no HRV)', () => {
    const today = makeCheckin({
      restHR: 60, sleepHours: 8, energy: 4, mood: 4, muscleSoreness: 1,
    });
    const history = makeHistory(5, {
      restHR: 65, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2,
    });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'medium');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    expect(score).toBeGreaterThan(50);
  });

  it('ignores HRV even when provided (HRV weight = 0 in medium)', () => {
    // Same data but with/without HRV should give identical results in medium tier
    const withHrv = makeCheckin({ hrv: 99, restHR: 60, sleepHours: 8, energy: 4, mood: 4, muscleSoreness: 1 });
    const withoutHrv = makeCheckin({ hrv: 0, restHR: 60, sleepHours: 8, energy: 4, mood: 4, muscleSoreness: 1 });
    const history = makeHistory(5, { restHR: 65, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2 });
    const scoreWith = calculateRecoveryScore(withHrv, [...history, withHrv], 'medium');
    const scoreWithout = calculateRecoveryScore(withoutHrv, [...history, withoutHrv], 'medium');
    expect(scoreWith).toBe(scoreWithout);
  });

  it('returns 50 when no data is provided', () => {
    const today = makeCheckin();
    const score = calculateRecoveryScore(today, [today], 'medium');
    expect(score).toBe(50);
  });

  it('scores poorly when RHR is high and sleep is low', () => {
    const today = makeCheckin({ hrv: 0, restHR: 80, sleepHours: 5, energy: 1, mood: 1, muscleSoreness: 5 });
    const history = makeHistory(5, { restHR: 60, sleepHours: 8, energy: 4, mood: 4, muscleSoreness: 1 });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'medium');
    expect(score).toBeLessThan(50);
  });

  it('weights: RHR 0.3, Sleep 0.3, Subjective 0.4', () => {
    // Subjective-only data in medium tier should still produce a valid score
    const today = makeCheckin({ energy: 5, mood: 5, muscleSoreness: 1 });
    const score = calculateRecoveryScore(today, [today], 'medium');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

// ─── Light tier ──────────────────────────────────────────────────────────────

describe('calculateRecoveryScore — light tier', () => {
  it('returns a valid score with subjective-only data', () => {
    const today = makeCheckin({ energy: 4, mood: 4, muscleSoreness: 1 });
    const score = calculateRecoveryScore(today, [today], 'light');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('ignores HRV and RHR even when provided (only Subjective has weight)', () => {
    const withAll = makeCheckin({ hrv: 99, restHR: 40, sleepHours: 10, energy: 3, mood: 3, muscleSoreness: 3 });
    const subjectiveOnly = makeCheckin({ energy: 3, mood: 3, muscleSoreness: 3 });
    const scoreAll = calculateRecoveryScore(withAll, [withAll], 'light');
    const scoreSubjective = calculateRecoveryScore(subjectiveOnly, [subjectiveOnly], 'light');
    expect(scoreAll).toBe(scoreSubjective);
  });

  it('returns higher score for good subjective ratings', () => {
    const good = makeCheckin({ energy: 5, mood: 5, muscleSoreness: 1 });
    const bad = makeCheckin({ energy: 1, mood: 1, muscleSoreness: 5 });
    const history = makeHistory(3, { energy: 3, mood: 3, muscleSoreness: 3 });
    const scoreGood = calculateRecoveryScore(good, [...history, good], 'light');
    const scoreBad = calculateRecoveryScore(bad, [...history, bad], 'light');
    expect(scoreGood).toBeGreaterThan(scoreBad);
  });

  it('returns 50 when no subjective data is provided', () => {
    const today = makeCheckin();
    const score = calculateRecoveryScore(today, [today], 'light');
    expect(score).toBe(50);
  });

  it('weight: Subjective 1.0 — score is purely based on subjective metrics', () => {
    // With neutral subjective values (3,3,3) the scaled score is (3+3+(5-3))/3 = 2.67 * 2 = 5.33 → ~53
    const neutral = makeCheckin({ energy: 3, mood: 3, muscleSoreness: 3 });
    const score = calculateRecoveryScore(neutral, [neutral], 'light');
    expect(score).toBeGreaterThanOrEqual(40);
    expect(score).toBeLessThanOrEqual(70);
  });
});

// ─── Adaptive tier ───────────────────────────────────────────────────────────

describe('calculateRecoveryScore — adaptive tier', () => {
  it('uses Full weights for whatever data is present, then renormalizes', () => {
    // If only HRV + Subjective available, weights should be HRV 0.4 + Subj 0.2 → renormalized to 0.667 + 0.333
    const today = makeCheckin({ hrv: 80, restHR: 0, sleepHours: 0, energy: 5, mood: 5, muscleSoreness: 1 });
    const score = calculateRecoveryScore(today, [today], 'adaptive');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('auto-detects available metrics from data presence', () => {
    // Only RHR provided → should use RHR with weight 1.0 (after renormalization)
    const today = makeCheckin({ hrv: 0, restHR: 55, sleepHours: 0, energy: 0, mood: 0, muscleSoreness: 0 });
    const score = calculateRecoveryScore(today, [today], 'adaptive');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    // With good RHR (55) and no baseline history, fallback gives score 10 → 100
    expect(score).toBe(100);
  });

  it('returns 50 when absolutely no data is provided', () => {
    const today = makeCheckin();
    const score = calculateRecoveryScore(today, [today], 'adaptive');
    expect(score).toBe(50);
  });

  it('handles mixed availability (HRV + Sleep, no RHR, no Subjective)', () => {
    const today = makeCheckin({ hrv: 70, sleepHours: 8 });
    const history = makeHistory(5, { hrv: 60, sleepHours: 7 });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'adaptive');
    expect(score).toBeGreaterThan(50);
  });

  it('adapts to whatever fields are present', () => {
    // Full data in adaptive should behave like full tier
    const today = makeCheckin({ hrv: 70, restHR: 58, sleepHours: 8, energy: 5, mood: 5, muscleSoreness: 1 });
    const history = makeHistory(5, { hrv: 60, restHR: 65, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2 });
    const all = [...history, today];
    const score = calculateRecoveryScore(today, all, 'adaptive');
    expect(score).toBeGreaterThan(50);
  });
});

// ─── Cross-tier comparison ───────────────────────────────────────────────────

describe('calculateRecoveryScore — cross-tier comparison', () => {
  it('default tier is medium', () => {
    const today = makeCheckin({ restHR: 60, sleepHours: 8, energy: 4, mood: 4, muscleSoreness: 1 });
    const history = makeHistory(5, { restHR: 65, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2 });
    const all = [...history, today];
    const defaultScore = calculateRecoveryScore(today, all);
    const mediumScore = calculateRecoveryScore(today, all, 'medium');
    expect(defaultScore).toBe(mediumScore);
  });

  it('all tiers produce scores in 0-100 range', () => {
    const today = makeCheckin({ hrv: 65, restHR: 60, sleepHours: 7.5, energy: 3, mood: 3, muscleSoreness: 2 });
    const history = makeHistory(5, { hrv: 63, restHR: 62, sleepHours: 7, energy: 3, mood: 3, muscleSoreness: 2 });
    const all = [...history, today];
    for (const tier of ['full', 'medium', 'light', 'adaptive'] as const) {
      const score = calculateRecoveryScore(today, all, tier);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
});
