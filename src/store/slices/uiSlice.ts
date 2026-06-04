import type { ManualStatus, ToastType, WeeklyTemplate } from '../../shared/types.js';

export interface UiSlice {
  activeTab: number;
  showReadiness: boolean;
  showSettings: boolean;
  showResetConfirm: boolean;
  showAchievements: boolean;
  editStartDate: string;
  editTrainDays: number[];
  manualOverride: ManualStatus;
  toast: { message: string; type: ToastType; visible: boolean };
  weeklyTemplate: WeeklyTemplate;
  setActiveTab: (v: number) => void;
  setShowReadiness: (v: boolean) => void;
  setShowSettings: (v: boolean) => void;
  setShowResetConfirm: (v: boolean) => void;
  setShowAchievements: (v: boolean) => void;
  setEditStartDate: (v: string) => void;
  setEditTrainDays: (v: number[]) => void;
}

export function createUiSlice(set: (partial: Record<string, unknown>) => void, _get: () => any): UiSlice {
  return {
    activeTab: 0,
    showReadiness: false,
    showSettings: false,
    showResetConfirm: false,
    showAchievements: false,
    editStartDate: '',
    editTrainDays: [1, 2, 3, 4, 5, 6],
    manualOverride: 'unknown' as ManualStatus,
    toast: { message: '', type: 'success' as ToastType, visible: false },
    weeklyTemplate: {
      days: ['calisthenics', 'running', 'calisthenics', 'stretching', 'calisthenics', 'running', null] as (string | null)[],
      sportOrder: ['calisthenics', 'running', 'stretching'] as string[],
    },

    setActiveTab: (v: number) => set({ activeTab: v }),
    setShowReadiness: (v: boolean) => set({ showReadiness: v }),
    setShowSettings: (v: boolean) => set({ showSettings: v }),
    setShowResetConfirm: (v: boolean) => set({ showResetConfirm: v }),
    setShowAchievements: (v: boolean) => set({ showAchievements: v }),
    setEditStartDate: (v: string) => set({ editStartDate: v }),
    setEditTrainDays: (v: number[]) => set({ editTrainDays: v }),
  };
}
