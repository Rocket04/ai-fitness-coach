// src/store/slices/settingsActions.ts
// Settings management: checkin tier, virtual offset, sports, rehab, profile level/goals/equipment

import type { FitnessLevel, FitnessGoal } from '../../shared/types.js';
import { computeDerivedMemo } from '../derivedMemoization.js';
import type { ComputeDerivedParams } from '../computeDerived.js';
import { saveSetting, saveSettings } from '../../data/storage.js';
import { setVirtualTodayOffset as setVirtualTodayOffsetHelper } from '../../shared/helpers.js';
import type { CheckinTier } from '../../domains/recovery/recoveryScore.js';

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

export interface SettingsActions {
  setCheckinTier: (v: CheckinTier) => Promise<void>;
  setVirtualTodayOffset: (v: number) => Promise<void>;
  setSelectedGadgets: (v: string[]) => Promise<void>;
  setSelectedSports: (v: string[]) => Promise<void>;
  setRehabIssues: (v: string[]) => Promise<void>;
  setRehabExercises: (v: string[]) => Promise<void>;
  setProfileLevel: (v: FitnessLevel) => Promise<void>;
  setProfileGoals: (v: FitnessGoal[]) => Promise<void>;
  setProfileEquipment: (v: Record<string, unknown>) => Promise<void>;
  handleSaveSettings: () => Promise<void>;
  openSettings: () => void;
  closeSettings: () => void;
  toggleDay: (day: number) => void;
}

export function createSettingsActions(
  set: (state: any) => void,
  get: () => any
): SettingsActions {
  return {
    setCheckinTier: async (v: CheckinTier) => {
      const s = get();
      await saveSetting('checkinTier', v);
      const derived = computeDerivedMemo(getDerivedParams(s, { checkinTier: v }));
      set({ checkinTier: v, ...derived });
    },
    setVirtualTodayOffset: async (v: number) => {
      const s = get();
      await saveSetting('virtualTodayOffset', v);
      setVirtualTodayOffsetHelper(v);
      const derived = computeDerivedMemo(getDerivedParams(s, { virtualTodayOffset: v }));
      set({ virtualTodayOffset: v, ...derived });
    },
    setSelectedGadgets: async (v: string[]) => { await saveSetting('selectedGadgets', v); set({ selectedGadgets: v }); },
    setSelectedSports: async (v: string[]) => { await saveSetting('selectedSports', v); set({ selectedSports: v }); },
    setRehabIssues: async (v: string[]) => { await saveSetting('rehabIssues', v); set({ rehabIssues: v }); },
    setRehabExercises: async (v: string[]) => { await saveSetting('rehabExercises', v); set({ rehabExercises: v }); },
    setProfileLevel: async (v: FitnessLevel) => { await saveSetting('level', v); set({ profileLevel: v }); },
    setProfileGoals: async (v: FitnessGoal[]) => { await saveSetting('goals', v); set({ profileGoals: v }); },
    setProfileEquipment: async (v: Record<string, unknown>) => { await saveSetting('equipment', JSON.stringify(v)); set({ profileEquipment: v }); },

    handleSaveSettings: async () => {
      const s = get();
      const { editStartDate, editTrainDays } = s;
      try {
        await saveSettings({ startDate: editStartDate, trainDays: editTrainDays });
        const derived = computeDerivedMemo(getDerivedParams(s, { startDate: editStartDate, _trainDays: editTrainDays }));
        set({ startDate: editStartDate, trainDays: editTrainDays, showSettings: false, ...derived });
        s.showToast('Настройки сохранены');
      } catch (err) {
        console.error('Failed to save settings:', err);
        s.showToast('Ошибка при сохранении настроек', 'error');
      }
    },

    openSettings: () => {
      const s = get();
      set({ editStartDate: s.startDate || s.todayISO, editTrainDays: s.trainDays, showSettings: true });
    },
    closeSettings: () => set({ showSettings: false }),
    toggleDay: (day: number) => {
      const s = get();
      set({ editTrainDays: s.editTrainDays.includes(day) ? s.editTrainDays.filter((d: number) => d !== day) : [...s.editTrainDays, day].sort((a: number, b: number) => a - b) });
    },
  };
}
