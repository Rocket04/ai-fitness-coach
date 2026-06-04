import { describe, it, expect } from 'vitest';
import type { Checkin } from '../../src/shared/types.js';
import { calculateRecoveryScore } from '../../src/domains/recovery/recoveryScore.js';
import { getTrendData } from '../../src/domains/analytics/analytics.js';
import { applyApre, calcNextWeekRM, annotateExercisesWithApre, inferApreProtocol } from '../../src/domains/training/apre/engine.js';
import ACHIEVEMENTS from '../../src/shared/config/achievements.js';

function makeCheckin(date: string, overrides: Partial<Checkin> = {}): Checkin {
  return {
    date, sleepHours: 8, restHR: 0, hrv: 0,
    hipPain: 0, shoulderPain: 0, breathing: 'good',
    weight: 80, notes: '', muscleSoreness: 1,
    energy: 5, mood: 5, sleepQuality: 5, stress: 1,
    ...overrides,
  };
}

function makeHistory(days: number, base?: Partial<Checkin>): Checkin[] {
  const history: Checkin[] = [];
  const now = new Date('2026-05-30T12:00:00');
  for (let i = days; i >= 1; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    history.push(makeCheckin(`${y}-${m}-${day}`, base));
  }
  return history;
}

describe('Integration 1: Tier propagation into trend data', () => {

  it('calculateRecoveryScore produces different scores for different tiers with same biometric data', () => {
    const history = makeHistory(14, { restHR: 60, hrv: 65, energy: 3, mood: 3 });
    const today = makeCheckin('2026-05-30', { sleepHours: 8, hrv: 0, restHR: 0, energy: 5, mood: 5, muscleSoreness: 1 });

    const scoreMedium = calculateRecoveryScore(today, history, 'medium');
    const scoreFull = calculateRecoveryScore(today, history, 'full');
    const scoreLight = calculateRecoveryScore(today, history, 'light');

    expect(scoreMedium).not.toBe(scoreFull);
    expect(scoreMedium).toBe(88);
    expect(scoreFull).toBe(56);
    expect(scoreLight).toBe(93);
  });

  it('getTrendData propagates tier to internal recovery score calculations', () => {
    const history = makeHistory(14, { restHR: 60, hrv: 65, energy: 3, mood: 3 });
    const today = makeCheckin('2026-05-30', { sleepHours: 8, hrv: 0, restHR: 0, energy: 5, mood: 5, muscleSoreness: 1 });

    const dataFull = getTrendData([today], history, 365, 'full');
    const dataMedium = getTrendData([today], history, 365, 'medium');

    expect(dataFull.length).toBeGreaterThan(0);
    expect(dataMedium.length).toBeGreaterThan(0);
    expect(dataFull[0].recoveryScore).toBe(56);
    expect(dataMedium[0].recoveryScore).toBe(88);
  });

});

describe('Integration 2: APRE loop closure', () => {

  it('calcNextWeekRM adjusts training max based on set4 AMRAP results', () => {
    const startingRM = 50;
    const adjustment = applyApre('APRE_6', 7, 'kg');
    expect(adjustment.nextWeekAdjust).toBe(2.5);

    const nextRM = calcNextWeekRM('APRE_6', startingRM, 7, 'kg');
    expect(nextRM).toBe(52.5);
  });

  it('annotateExercisesWithApre reads previous APRE results and stamps currentRM on exercises', () => {
    const exercises = [{ n: 'Жим штанги лежа', s: '4', r: '6-8' }];
    const protocol = inferApreProtocol('Жим штанги лежа', '6-8');
    expect(protocol).toBe('APRE_6');

    const previousResults = [{
      exerciseName: 'Жим штанги лежа',
      protocol: 'APRE_6' as const,
      nextRM: 52.5,
      unit: 'kg' as const,
      isCalisthenics: false,
      lastSet3Reps: 8,
      lastSet4Reps: 7,
    }];

    const annotated = annotateExercisesWithApre(exercises, previousResults);

    expect(annotated[0].isApre).toBe(true);
    expect(annotated[0].protocol).toBe('APRE_6');
    expect(annotated[0].currentRM).toBe(52.5);
  });

});
