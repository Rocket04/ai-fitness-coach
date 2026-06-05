// src/domains/training/apre/engine.ts
// APRE (Autoregulatory Progressive Resistance Exercise) вычислительный движок.
// Все функции чистые (pure), без React/Dexie-зависимостей.
// Источник методологии: Mann J.B. et al. (2010).

import { APRE_TABLES, CALISTHENICS_PROGRESSIONS } from '../../../shared/config/constants.js';
import type { Exercise, ApreExerciseResult } from '../../../shared/types.js';

type ApreProtocolKey = keyof typeof APRE_TABLES;
type ApreProtocol = (typeof APRE_TABLES)[ApreProtocolKey];

interface AdjustmentRow {
  maxReps: number;
  set4: number;
  nextWeek: number;
}

interface ApreSet {
  weight: number;
  reps: number | string;
  readonly: boolean;
}

interface ApreOutput {
  set1: ApreSet;
  set2: ApreSet;
  set3: ApreSet;
  set4: {
    weight: number | null;
    reps: string;
    disabled: boolean;
    adjustmentReason: string;
  };
  effectiveRM: number;
  recoveryReduction: number;
}

interface CalcApreSetsParams {
  protocol: ApreProtocolKey;
  currentRM: number;
  unit?: 'kg' | 'lbs';
  isCalisthenics?: boolean;
  usesWeight?: boolean;
  set3Reps?: number | null;
  recoveryScore?: number;
}

interface ExerciseConfig {
  id: string;
  name: string;
  isCalisthenics: boolean;
  currentRM: number | null;
  usesWeight?: boolean;
}

/**
 * Маппинг шагов корректировок из кг в lbs.
 * 2.5 кг → 5 lbs | 5 кг → 10 lbs | 7.5 кг → 15 lbs | 10 кг → 20 lbs
 */
const KG_TO_LBS_STEP_MAP = new Map<number, number>([
  [-10,  -20],
  [-7.5, -15],
  [-5,   -10],
  [-2.5,  -5],
  [0,      0],
  [2.5,    5],
  [5,     10],
  [7.5,   15],
  [10,    20],
]);

/** Конвертирует шаг корректировки из кг в lbs */
function kgStepToLbs(kgStep: number): number {
  if (KG_TO_LBS_STEP_MAP.has(kgStep)) {
    return KG_TO_LBS_STEP_MAP.get(kgStep)!;
  }
  return kgStep * 2;
}

/** Находит строку корректировки из таблицы протокола по количеству повторений */
function findAdjustment(protocol: ApreProtocol, actualReps: number): { set4: number; nextWeek: number } {
  if (!protocol?.adjustments) {
    return { set4: 0, nextWeek: 0 };
  }
  const reps = Math.max(0, Math.floor(actualReps));
  for (const row of protocol.adjustments as AdjustmentRow[]) {
    if (reps <= row.maxReps) {
      return { set4: row.set4, nextWeek: row.nextWeek };
    }
  }
  const last = protocol.adjustments[protocol.adjustments.length - 1] as AdjustmentRow;
  return { set4: last.set4, nextWeek: last.nextWeek };
}

/**
 * Вычисляет корректировки веса для Сета 4 и следующей недели.
 * Методология Манна:
 *   - Сет 3 (AMRAP) → set4Adjust: скорректировать вес Сета 4
 *   - Сет 4 (AMRAP) → nextWeekAdjust: скорректировать currentRM для следующей недели
 */
export function applyApre(
  protocolKey: ApreProtocolKey,
  actualReps: number | null | undefined,
  unit: 'kg' | 'lbs' = 'kg'
): { set4Adjust: number; nextWeekAdjust: number } {
  const protocol = APRE_TABLES[protocolKey] as ApreProtocol | undefined;
  if (!protocol) return { set4Adjust: 0, nextWeekAdjust: 0 };
  if (actualReps === null || actualReps === undefined || isNaN(actualReps)) {
    return { set4Adjust: 0, nextWeekAdjust: 0 };
  }

  const adj = findAdjustment(protocol, actualReps);

  if (unit === 'lbs') {
    return {
      set4Adjust: kgStepToLbs(adj.set4),
      nextWeekAdjust: kgStepToLbs(adj.nextWeek),
    };
  }

  return { set4Adjust: adj.set4, nextWeekAdjust: adj.nextWeek };
}

/** Округляет вес до ближайшего допустимого шага (кг→2.5, lbs→5) */
export function roundToNearestStep(weight: number | null | undefined, unit: 'kg' | 'lbs' = 'kg'): number {
  if (weight === null || weight === undefined || isNaN(weight)) return 0;
  const step = unit === 'lbs' ? 5 : 2.5;
  return Math.round(weight / step) * step;
}

/**
 * Вычисляет веса для всех 4 сетов APRE.
 * Сет 1: 50%, Сет 2: 75%, Сет 3: 100% (AMRAP), Сет 4: 100% + корректировка.
 */
export function calcApreSets(params: CalcApreSetsParams): ApreOutput | null {
  const {
    protocol: protocolKey,
    currentRM,
    unit = 'kg',
    isCalisthenics = false,
    usesWeight = false,
    set3Reps = null,
    recoveryScore = 100,
  } = params;

  const protocolDef = APRE_TABLES[protocolKey] as ApreProtocol | undefined;
  if (!protocolDef || !currentRM || currentRM <= 0) return null;

  // Recovery-коррекция: снижение effectiveRM при низком recovery score
  let recoveryReduction = 0;
  let effectiveRM = currentRM;
  if (recoveryScore < 40) {
    recoveryReduction = roundToNearestStep(currentRM * 0.10, unit);
    effectiveRM = roundToNearestStep(currentRM - recoveryReduction, unit);
  }

  if (isCalisthenics) {
    const set4Weight = set3Reps !== null
      ? (() => {
          const { set4Adjust } = applyApre(protocolKey, set3Reps, unit);
          return Math.max(0, roundToNearestStep(currentRM + set4Adjust, unit));
        })()
      : null;

    const set2Reps = (protocolDef as Record<number, { reps: number }>)[75]?.reps ?? 8;

    if (usesWeight) {
      return {
        set1: { weight: currentRM, reps: (protocolDef as Record<number, { reps: number }>)[50]?.reps ?? 10, readonly: true },
        set2: { weight: currentRM, reps: set2Reps, readonly: true },
        set3: { weight: currentRM, reps: 'AMRAP', readonly: false },
        set4: {
          weight: set4Weight !== null ? Math.max(0, set4Weight) : null,
          reps: 'AMRAP',
          disabled: set3Reps === null,
          adjustmentReason: set4Weight !== null && set3Reps !== null
            ? (() => {
                const { set4Adjust } = applyApre(protocolKey, set3Reps, unit);
                if (set4Adjust === 0) return '';
                const sign = set4Adjust > 0 ? '+' : '';
                const unitLabel = unit === 'lbs' ? 'lbs' : 'кг';
                return `(${sign}${set4Adjust} ${unitLabel} за ${set3Reps} повт.)`;
              })()
            : '',
        },
        effectiveRM: currentRM,
        recoveryReduction: 0,
      };
    }

    // Legacy: map weight to level (1-5)
    const currentLevel = Math.max(1, Math.min(5, Math.round(currentRM / 2.5)));

    return {
      set1: { weight: currentLevel, reps: (protocolDef as Record<number, { reps: number }>)[50]?.reps ?? 10, readonly: true },
      set2: { weight: currentLevel, reps: set2Reps, readonly: true },
      set3: { weight: currentLevel, reps: 'AMRAP', readonly: false },
      set4: {
        weight: set4Weight !== null ? Math.max(1, Math.min(5, Math.round(set4Weight / 2.5))) : null,
        reps: 'AMRAP',
        disabled: set3Reps === null,
        adjustmentReason: set4Weight !== null && set3Reps !== null
          ? (() => {
              const { set4Adjust } = applyApre(protocolKey, set3Reps, unit);
              if (set4Adjust === 0) return '';
              const sign = set4Adjust > 0 ? '+' : '';
              const unitLabel = unit === 'lbs' ? 'lbs' : 'кг';
              return `(${sign}${set4Adjust} ${unitLabel} за ${set3Reps} повт.)`;
            })()
          : '',
      },
      effectiveRM: currentLevel,
      recoveryReduction: 0,
    };
  }

  const set1Weight = roundToNearestStep(effectiveRM * 0.50, unit);
  const set2Weight = roundToNearestStep(effectiveRM * 0.75, unit);
  const set3Weight = effectiveRM;

  let set4Weight: number | null = null;
  let set4AdjustmentReason = '';
  if (set3Reps !== null) {
    const { set4Adjust } = applyApre(protocolKey, set3Reps, unit);
    set4Weight = roundToNearestStep(effectiveRM + set4Adjust, unit);
    set4Weight = Math.max(0, set4Weight);
    if (set4Adjust !== 0) {
      const sign = set4Adjust > 0 ? '+' : '';
      const unitLabel = unit === 'lbs' ? 'lbs' : 'кг';
      set4AdjustmentReason = `(${sign}${set4Adjust} ${unitLabel} за ${set3Reps} повт.)`;
    }
  }

  return {
    set1: { weight: set1Weight, reps: (protocolDef as Record<number, { reps: number }>)[50]?.reps ?? 10, readonly: true },
    set2: { weight: set2Weight, reps: (protocolDef as Record<number, { reps: number }>)[75]?.reps ?? 8, readonly: true },
    set3: { weight: set3Weight, reps: 'AMRAP', readonly: false },
    set4: {
      weight: set4Weight,
      reps: 'AMRAP',
      disabled: set3Reps === null,
      adjustmentReason: set4AdjustmentReason,
    },
    effectiveRM,
    recoveryReduction,
  };
}

/** Рассчитывает новый currentRM для следующей недели (по результату Сета 4) */
export function calcNextWeekRM(
  protocolKey: ApreProtocolKey,
  currentRM: number,
  set4Reps: number,
  unit: 'kg' | 'lbs' = 'kg',
  _isCalisthenics: boolean = false
): number {
  const { nextWeekAdjust } = applyApre(protocolKey, set4Reps, unit);
  return Math.max(0, roundToNearestStep(currentRM + nextWeekAdjust, unit));
}

/** Определяет протокол APRE по названию упражнения и повторениям */
export function inferApreProtocol(_exerciseName: string, repsStr: string): ApreProtocolKey {
  const match = (repsStr || '').match(/^(\d+)/);
  if (!match) return 'APRE_6';
  const reps = parseInt(match[1], 10);
  if (reps <= 5) return 'APRE_3';
  if (reps <= 8) return 'APRE_6';
  return 'APRE_10';
}

/** Определяет, является ли упражнение силовым (подходящим для APRE) */
export function isStrengthExercise(ex: Exercise | null | undefined): boolean {
  if (!ex?.n) return false;
  if ((ex as any).isTest) return false;

  const name = ex.n.toLowerCase();
  const reps = (ex.r || '').toLowerCase();

  const excluded = [
    'бег', 'ходьба', 'ход', 'разминка', 'заминка', 'прогулка',
    'мобильн', 'растяж', 'дыхан', 'breathing', 'box breath',
    'отдых', 'восстановлен', 'mobility', 'stretch',
    'zone 1', 'zone 2', 'zone 3', 'z1', 'z2', 'z3', 'интервал',
    'пробежка', 'фартлек бег', 'темповый бег',
    'планка', 'hollow body', 'arch rock', 'bird-dog', 'dead bug',
    'wall slide', 'мфр', 'pigeon', 'clamshell',
  ];
  if (excluded.some(kw => name.includes(kw))) return false;
  if (/сек|мин|bpm|мс|zone/i.test(reps)) return false;
  if (!/\d/.test(reps)) return false;

  const setsNum = parseInt(ex.s, 10);
  if (isNaN(setsNum) || setsNum < 2) return false;

  return true;
}

/** Помечает силовые упражнения как APRE (первые 2 в плане) */
export function annotateExercisesWithApre(
  exercises: Exercise[] | null | undefined,
  previousApreResults: ApreExerciseResult[] = [],
  exerciseConfigs: ExerciseConfig[] = []
): Exercise[] {
  if (!exercises) return [];

  let strengthCount = 0;
  const maxApreExercises = 2;

  return exercises.map(ex => {
    if (!isStrengthExercise(ex)) return ex;

    strengthCount++;
    const isApre = strengthCount <= maxApreExercises;

    const prev = previousApreResults.find(r => r.exerciseName === ex.n);
    const userConfig = exerciseConfigs.find(c =>
      c.name === ex.n || ex.n?.toLowerCase().includes(c.name.toLowerCase())
    );

    const protocol = inferApreProtocol(ex.n, ex.r);
    const defaultAddedWeight = 0;
    const usesWeight = userConfig?.usesWeight ?? false;
    const configuredRM = userConfig?.currentRM ?? null;

    return {
      ...ex,
      isApre,
      protocol,
      isCalisthenics: userConfig?.isCalisthenics ?? false,
      unit: 'kg' as const,
      usesWeight,
      currentRM: usesWeight
        ? (prev ? prev.nextRM : (configuredRM ?? defaultAddedWeight))
        : (prev ? prev.nextRM : defaultAddedWeight),
      calisthenicLevel: usesWeight ? undefined : (prev ? (prev.calisthenicLevel ?? defaultAddedWeight) : defaultAddedWeight),
    };
  });
}

export { CALISTHENICS_PROGRESSIONS };
