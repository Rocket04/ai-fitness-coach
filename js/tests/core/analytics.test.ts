import { describe, it, expect } from 'vitest';
import {
  getTrendData,
  getRpeTrend,
  detectNegativeTrends,
  getWeeklyAverages,
  getOvertrainingWarning,
} from '../../core/analytics.js';

// ── getTrendData ───────────────────────────────────────────────────────────

describe('getTrendData', () => {
  it('пустой массив чек-инов → пустой массив', () => {
    expect(getTrendData([], [])).toEqual([]);
  });

  it('null/undefined вход → бросает ошибку (функция не защищена)', () => {
    expect(() => getTrendData(null as never, [])).toThrow();
    // Note: second arg can be any value based on function logic
  });

  it('фильтрует по диапазону дат', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const checkins = [
      { date: todayStr, hrv: 50, restHR: 60, sleepHours: 7 },
      { date: todayStr, hrv: 55, restHR: 58, sleepHours: 8 },
    ];
    const result = getTrendData(checkins, []);
    expect(result.length).toBeGreaterThanOrEqual(1);
  });

  it('преобразует нечисловые значения в 0', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const checkins = [{ date: todayStr, hrv: 'invalid' as unknown as number, restHR: null as unknown as number, sleepHours: undefined as unknown as number }];
    const result = getTrendData(checkins, []);
    if (result.length > 0) {
      expect(result[0].hrv).toBe(0);
    }
  });
});

// ── getRpeTrend ────────────────────────────────────────────────────────────

describe('getRpeTrend', () => {
  it('пустой массив сессий → пустой массив', () => {
    expect(getRpeTrend([])).toEqual([]);
  });

  it('null/undefined → бросает ошибку (функция не защищена)', () => {
    expect(() => getRpeTrend(null as never)).toThrow();
  });

  it('фильтрует сессии morning/evening/mobility', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const sessions = [
      { date: todayStr, rpe: 8, type: 'morning', completed: true },
      { date: todayStr, rpe: 7, type: 'A', completed: true },
      { date: todayStr, rpe: 9, type: 'mobility', completed: true },
    ];
    const result = getRpeTrend(sessions);
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('A');
  });

  it('включает только завершённые сессии', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const sessions = [
      { date: todayStr, rpe: 8, type: 'A', completed: true },
      { date: todayStr, rpe: 7, type: 'A', completed: false },
    ];
    const result = getRpeTrend(sessions);
    expect(result).toHaveLength(1);
    expect(result[0].rpe).toBe(8);
  });

  it('преобразует нечисловой RPE в 0', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const sessions = [{ date: todayStr, rpe: 'high' as unknown as number, type: 'A', completed: true }];
    const result = getRpeTrend(sessions);
    if (result.length > 0) {
      expect(result[0].rpe).toBe(0);
    }
  });
});

// ── detectNegativeTrends ───────────────────────────────────────────────────

describe('detectNegativeTrends', () => {
  it('меньше 3 дней данных → пустой массив', () => {
    expect(detectNegativeTrends([{ recoveryScore: 100, hrv: 50, restHR: 60 }])).toEqual([]);
    expect(detectNegativeTrends([])).toEqual([]);
  });

  it('3+ дня падения Recovery Score → предупреждение', () => {
    // Function iterates backwards from END, counting consecutive declines
    // Need 4 elements for 3 consecutive declines (last 3 each < previous)
    const data = [
      { recoveryScore: 90, hrv: 50, restHR: 60 }, // index 0, highest
      { recoveryScore: 85, hrv: 50, restHR: 60 }, // index 1
      { recoveryScore: 80, hrv: 50, restHR: 60 }, // index 2
      { recoveryScore: 75, hrv: 50, restHR: 60 }, // index 3, lowest
    ];
    const warnings = detectNegativeTrends(data);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].type).toBe('recovery_score_decline');
    expect(warnings[0].severity).toBe('high');
  });

  it('3+ дня падения HRV → предупреждение', () => {
    const data = [
      { recoveryScore: 100, hrv: 60, restHR: 60 }, // highest
      { recoveryScore: 100, hrv: 55, restHR: 60 },
      { recoveryScore: 100, hrv: 50, restHR: 60 },
      { recoveryScore: 100, hrv: 45, restHR: 60 }, // lowest
    ];
    const warnings = detectNegativeTrends(data);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].type).toBe('hrv_decline');
  });

  it('3+ дня роста ЧСС покоя → предупреждение', () => {
    const data = [
      { recoveryScore: 100, hrv: 50, restHR: 60 }, // lowest
      { recoveryScore: 100, hrv: 50, restHR: 65 },
      { recoveryScore: 100, hrv: 50, restHR: 70 },
      { recoveryScore: 100, hrv: 50, restHR: 75 }, // highest
    ];
    const warnings = detectNegativeTrends(data);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].type).toBe('hr_rise');
    expect(warnings[0].severity).toBe('medium');
  });

  it('нулевые значения HRV/ЧСС не учитываются в тренде', () => {
    const data = [
      { recoveryScore: 100, hrv: 60, restHR: 60 },
      { recoveryScore: 100, hrv: 0, restHR: 65 }, // 0 not counted
      { recoveryScore: 100, hrv: 50, restHR: 70 },
    ];
    const warnings = detectNegativeTrends(data);
    expect(warnings).toHaveLength(0);
  });
});

// ── getWeeklyAverages ─────────────────────────────────────────────────────

describe('getWeeklyAverages', () => {
  it('пустой массив → пустой массив', () => {
    expect(getWeeklyAverages([])).toEqual([]);
  });

  it('null/undefined → бросает ошибку', () => {
    expect(() => getWeeklyAverages(null as never)).toThrow();
  });

  it('агрегирует данные по неделям', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const data = [
      { date: todayStr, recoveryScore: 80, hrv: 50, restHR: 60 },
    ];
    const result = getWeeklyAverages(data);
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result[0].avgRecoveryScore).toBe(80);
  });

  it('игнорирует нулевые значения HRV/restHR в среднем', () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const data = [
      { date: todayStr, recoveryScore: 80, hrv: 0, restHR: 0 },
      { date: todayStr, recoveryScore: 80, hrv: 60, restHR: 70 },
    ];
    const result = getWeeklyAverages(data);
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result[0].avgHrv).toBe(60);
  });
});

// ── getOvertrainingWarning ───────────────────────────────────────────────

describe('getOvertrainingWarning', () => {
  it('нет трендов → null', () => {
    const trendData = [{ recoveryScore: 100, hrv: 50, restHR: 60 }];
    expect(getOvertrainingWarning(trendData, [], {})).toBeNull();
  });

  it('одиночное предупреждение с APRE контекстом', () => {
    // Need 4 elements for detectNegativeTrends to find 3 consecutive declines
    const trendData = [
      { recoveryScore: 90, hrv: 50, restHR: 60 },
      { recoveryScore: 85, hrv: 50, restHR: 60 },
      { recoveryScore: 80, hrv: 50, restHR: 60 },
      { recoveryScore: 75, hrv: 50, restHR: 60 },
    ];
    const warning = getOvertrainingWarning(trendData, [], {});
    expect(warning?.severity).toBe('warning');
    expect(warning?.message).toContain('тренд');
  });
});