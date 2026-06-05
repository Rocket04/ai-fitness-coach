// src/store/slices/checkinActions.ts
// Check-in logging: saveCheckin, manual override, recovery scoring

import type { Checkin } from '../../shared/types.js';
import { computeDerivedMemo } from '../derivedMemoization.js';
import type { ComputeDerivedParams } from '../computeDerived.js';
import { saveCheckin, saveManualStatus } from '../../data/storage.js';
import { checkAchievements } from '../../domains/achievements/achievements.js';
import { cancelDailyReminder } from '../../domains/notifications/notifications.js';

function getDerivedParams(state: any, overrides?: Partial<ComputeDerivedParams>): ComputeDerivedParams {
  const params: ComputeDerivedParams = {
    sessions: state.sessions, checkins: state.checkins, startDate: state.startDate,
    _trainDays: state.trainDays, manualOverride: state.manualOverride,
    todayISO: state.todayISO, checkinTier: state.checkinTier,
    virtualTodayOffset: state.virtualTodayOffset,
    selectedSports: state.selectedSports, weeklyTemplate: state.weeklyTemplate,
    rehabIssues: state.rehabIssues, rehabExercises: state.rehabExercises,
    profileLevel: state.profileLevel, profileGoals: state.profileGoals,
    profileEquipment: state.profileEquipment,
  };
  if (overrides) Object.assign(params, overrides);
  return params;
}

export interface CheckinActions {
  handleSaveCheckin: () => Promise<void>;
  handleManualOverrideChange: (status: 'unknown' | 'red' | 'yellow' | 'green') => Promise<void>;
}

export function createCheckinActions(
  set: (state: any) => void,
  get: () => any
): CheckinActions {
  return {
    handleSaveCheckin: async () => {
      const s = get();
      const checkin: Checkin = {
        date: s.todayISO, sleepHours: s.sleepHours, restHR: s.restHR, hrv: s.hrv,
        hipPain: s.hipPain, shoulderPain: s.shoulderPain, breathing: s.breathing,
        weight: s.weight, notes: s.notes,
        muscleSoreness: s.muscleSoreness, energy: s.energy, mood: s.mood,
        sleepQuality: s.sleepQuality, stress: s.stress,
        readiness: s.autoReadiness, ts: Date.now(),
      };
      try {
        const newCheckins = [...s.checkins.filter((c: Checkin) => c.date !== s.todayISO), checkin];
        await saveCheckin(checkin);
        cancelDailyReminder();
        const newAchievements = await checkAchievements(s.sessions, newCheckins, s.trainDays, s.startDate);
        const derived = computeDerivedMemo(getDerivedParams(s, { checkins: newCheckins }));
        if (newAchievements.length > 0) {
          set({ checkins: newCheckins, ...derived, pendingAchievement: { key: newAchievements[0].key, name: newAchievements[0].name, tier: newAchievements[0].tier, icon: newAchievements[0].icon } });
        } else {
          set({ checkins: newCheckins, ...derived });
        }
        s.showToast('Чек-ин сохранён');
      } catch (err) {
        console.error('Failed to save checkin:', err);
        s.showToast('Ошибка при сохранении чек-ина', 'error');
      }
    },

    handleManualOverrideChange: async (status: 'unknown' | 'red' | 'yellow' | 'green') => {
      const s = get();
      await saveManualStatus(s.todayISO, status);
      const derived = computeDerivedMemo(getDerivedParams(s, { manualOverride: status }));
      set({ manualOverride: status, ...derived });
    },
  };
}
