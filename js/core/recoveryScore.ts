// js/core/recoveryScore.ts
// Recovery Score 0–100 на основе HRV, сна, пульса и субъективных метрик

import { CHECKIN_TIERS } from '../config/constants.js';
import { formatISO, addDays, parseLocalDate } from './helpers.js';
import type { Checkin, CheckinTier } from './types.js';

/**
 * Recovery Score 0–100 на основе HRV, сна, пульса и субъективных метрик.
 * Взвешенная z-score модель: HRV 40%, сон 30%, пульс 10%, субъективные 20%.
 * @param checkin - текущий чек-ин
 * @param allCheckins - все чек-ины для расчета базовых линий
 * @param tier - выбранный tier чек-ина (полный, средний, легкий)
 */
export function calculateRecoveryScore(checkin: Checkin, allCheckins: Checkin[], tier: CheckinTier = 'medium'): number {
  // Adaptive tier: auto-detect available metrics from data, ignore CHECKIN_TIERS field list
  const isAdaptive = tier === 'adaptive';

  // For non-adaptive tiers, use CHECKIN_TIERS field list to determine available fields
  const tierFields = !isAdaptive ? (CHECKIN_TIERS[tier]?.fields ?? []) : [];

  // Determine which metrics are available based on tier + data presence
  const hrvAvailable = isAdaptive
    ? checkin.hrv > 0
    : tierFields.includes('hrv') && checkin.hrv > 0;
  const rhrAvailable = isAdaptive
    ? checkin.restHR > 0
    : tierFields.includes('restHR') && checkin.restHR > 0;
  const sleepAvailable = isAdaptive
    ? checkin.sleepHours > 0
    : tierFields.includes('sleepHours') && checkin.sleepHours > 0;
  const subjectiveFields = ['energy', 'mood', 'muscleSoreness'];
  const subjectiveAvailable = isAdaptive
    ? (checkin.energy > 0 || checkin.mood > 0 || checkin.muscleSoreness > 0)
    : subjectiveFields.some(field => tierFields.includes(field)) &&
      (checkin.energy > 0 || checkin.mood > 0 || checkin.muscleSoreness > 0);

  // If no metrics available, return neutral score
  if (!hrvAvailable && !rhrAvailable && !sleepAvailable && !subjectiveAvailable) {
    return 50;
  }

  const todayStr = checkin.date || formatISO(new Date());
  const today = parseLocalDate(todayStr) ?? new Date();
  const fourteenDaysAgo = addDays(today, -14);

  const inLast14 = allCheckins.filter(c => {
    if (!c || !c.date) return false;
    const cDate = parseLocalDate(c.date);
    return cDate && cDate >= fourteenDaysAgo && cDate <= today;
  });

  function getBaseline(values: number[]) {
    const n = values.length;
    if (n < 3) return null;
    const mean = values.reduce((a, b) => a + b, 0) / n;
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n;
    const std = Math.sqrt(variance) || 1;
    return { mean, std };
  }

  function zScoreToScore(z: number, invert = false) {
    if (invert) z = -z;
    const score = 5 + z * 2.5;
    return Math.min(10, Math.max(0, score));
  }

  // Calculate scores for each available component
  let hrvScore: number | null = null;
  let rhrScore: number | null = null;
  let sleepScore: number | null = null;
  let subjectiveScore: number | null = null;

  if (hrvAvailable) {
    const hrvValues = inLast14.map(c => c.hrv).filter(v => v > 0);
    const hrvBaseline = getBaseline(hrvValues);
    if (hrvBaseline) {
      const z = (checkin.hrv - hrvBaseline.mean) / hrvBaseline.std;
      hrvScore = zScoreToScore(z, false);
    } else {
      hrvScore = checkin.hrv >= 70 ? 10 : checkin.hrv >= 55 ? 7 : checkin.hrv >= 40 ? 4 : 1;
    }
  }

  if (rhrAvailable) {
    const rhrValues = inLast14.map(c => c.restHR).filter(v => v > 0);
    const rhrBaseline = getBaseline(rhrValues);
    if (rhrBaseline) {
      const z = (checkin.restHR - rhrBaseline.mean) / rhrBaseline.std;
      rhrScore = zScoreToScore(z, true);
    } else {
      rhrScore = checkin.restHR <= 60 ? 10 : checkin.restHR <= 70 ? 7 : checkin.restHR <= 76 ? 4 : 1;
    }
  }

  if (sleepAvailable) {
    sleepScore = Math.min(10, Math.max(0, (checkin.sleepHours / 8) * 10));
  }

  if (subjectiveAvailable) {
    const energy = checkin.energy > 0 ? checkin.energy : 3;
    const mood = checkin.mood > 0 ? checkin.mood : 3;
    const soreness = checkin.muscleSoreness > 0 ? checkin.muscleSoreness : 3;
    const subjectiveRaw = (energy + mood + (5 - soreness)) / 3;
    subjectiveScore = Math.min(10, Math.max(0, subjectiveRaw * 2));
  }

  // --- Tier-based weight selection ---
  // Full:    HRV 0.4, Sleep 0.3, RHR 0.1, Subjective 0.2
  // Medium:  HRV 0,   Sleep 0.3, RHR 0.3, Subjective 0.4
  // Light:   HRV 0,   Sleep 0,   RHR 0,   Subjective 1.0
  // Adaptive: use Full weights for whatever data is present, then renormalize
  let tierWeights: Record<string, number>;
  switch (tier) {
    case 'full':
      tierWeights = { hrv: 0.4, sleep: 0.3, rhr: 0.1, subjective: 0.2 };
      break;
    case 'medium':
      tierWeights = { hrv: 0, sleep: 0.3, rhr: 0.3, subjective: 0.4 };
      break;
    case 'light':
      tierWeights = { hrv: 0, sleep: 0, rhr: 0, subjective: 1.0 };
      break;
    case 'adaptive':
      // Start with Full weights, will renormalize to only available metrics
      tierWeights = { hrv: 0.4, sleep: 0.3, rhr: 0.1, subjective: 0.2 };
      break;
    default:
      tierWeights = { hrv: 0.4, sleep: 0.3, rhr: 0.1, subjective: 0.2 };
  }

  // Collect available scores with their tier weights
  const availableScores: number[] = [];
  const availableWeights: number[] = [];

  if (hrvScore !== null && tierWeights.hrv > 0) {
    availableScores.push(hrvScore);
    availableWeights.push(tierWeights.hrv);
  }
  if (rhrScore !== null && tierWeights.rhr > 0) {
    availableScores.push(rhrScore);
    availableWeights.push(tierWeights.rhr);
  }
  if (sleepScore !== null && tierWeights.sleep > 0) {
    availableScores.push(sleepScore);
    availableWeights.push(tierWeights.sleep);
  }
  if (subjectiveScore !== null && tierWeights.subjective > 0) {
    availableScores.push(subjectiveScore);
    availableWeights.push(tierWeights.subjective);
  }

  if (availableScores.length === 0) {
    return 50;
  }

  // Renormalize weights so they sum to 1
  const weightSum = availableWeights.reduce((s, w) => s + w, 0);
  const normalizedWeights = availableWeights.map(w => w / weightSum);

  let weightedSum = 0;
  for (let i = 0; i < availableScores.length; i++) {
    weightedSum += availableScores[i] * normalizedWeights[i];
  }

  return Math.round(weightedSum * 10);
}