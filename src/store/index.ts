import { create } from 'zustand';
import { AppMode } from '../shared/types/appMode.js';
export type { AppMode } from '../shared/types/appMode.js';
import type {
  ToastType, WeeklyTemplate, FitnessGoal, FitnessLevel, Equipment,
} from '../shared/types.js';
import type { CheckinTier } from '../domains/recovery/recoveryScore.js';

import {
  exportAllData, saveSettings,
  getAllCheckins,
  setActiveDatabase, getActiveDatabase,
} from '../data/storage.js';
import type { BackupRecord } from '../data/storage.js';
import { markOnboardingCompleted } from '../domains/onboarding/onboardingStorage.js';
import { checkAchievements } from '../domains/achievements/achievements.js';
import { formatISO, getAppDateSync, setVirtualTodayOffset as setVirtualTodayOffsetHelper } from '../shared/helpers.js';

import { createCheckinSlice, type CheckinSlice } from '../domains/checkin/checkinSlice.js';
import { createDemoSlice, type DemoSlice } from '../domains/demo/demoSlice.js';
import { createSessionSlice, type SessionSlice } from './slices/sessionSlice.js';
import { createUiSlice, type UiSlice } from './slices/uiSlice.js';
import { createDataSlice, type DataSlice } from './slices/dataSlice.js';
import { computeDerived, type DerivedState } from './computeDerived.js';
import { createOrchestratorSlice, type OrchestratorSlice } from './slices/orchestratorSlice.js';
import { createSettingsActions, type SettingsActions } from './slices/settingsActions.js';
import { createCheckinActions, type CheckinActions } from './slices/checkinActions.js';
import { createSessionActions, type SessionActions } from './slices/sessionActions.js';
import { createDataActions, type DataActions } from './slices/dataActions.js';

function makeTodayISO(virtualOffset: number = 0) {
  return formatISO(getAppDateSync(virtualOffset));
}

const DEFAULT_SPORTS: string[] = ['calisthenics', 'running', 'walking', 'stretching'];
const DEFAULT_REHAB_ISSUES: string[] = ['hips', 'shoulder', 'back', 'neck'];
const DEFAULT_EQUIPMENT: Equipment = { pullup_bar: true, dumbbells_max_kg: 4 };

function mapGoalToFitnessGoal(wizardGoal: string | undefined): FitnessGoal[] {
  if (!wizardGoal) return ['rehabilitation', 'endurance'];
  const mapping: Record<string, FitnessGoal[]> = {
    strength: ['strength', 'endurance'],
    fitness: ['hypertrophy', 'endurance'],
    fatloss: ['endurance'],
  };
  return mapping[wizardGoal] || ['rehabilitation', 'endurance'];
}

function buildWeeklyTemplate(sports: string[]): WeeklyTemplate {
  if (sports.length === 0) return buildWeeklyTemplate(DEFAULT_SPORTS);
  const hasCalisthenics = sports.includes('calisthenics');
  const hasRunning = sports.includes('running');
  if (hasCalisthenics && hasRunning) {
    const other = sports.find(s => s !== 'calisthenics' && s !== 'running') || 'walking';
    return {
      days: ['calisthenics', 'running', 'calisthenics', other, 'calisthenics', 'running', null] as (string | null)[],
      sportOrder: ['calisthenics', 'running', other],
    };
  }
  const days: (string | null)[] = [];
  for (let i = 0; i < 7; i++) days.push(sports[i % sports.length]);
  days[6] = null;
  return { days, sportOrder: [...sports] };
}

type OrchestratorActions = {
  todayISO: string;
  pendingAchievement: { key: string; name: string; tier: string; icon: string } | null;
  backupList: BackupRecord[];
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  clearPendingAchievement: () => void;
  completeOnboarding: (data: {
    trainDays: number[]; selectedGoal?: string; apreProtocol?: string;
    checkinTier?: CheckinTier; selectedGadgets?: string[]; selectedSports?: string[];
  }) => Promise<void>;
  activateDemoMode: () => Promise<void>;
  deactivateDemoMode: () => Promise<void>;
  activateDemoModeWithProfile: (profile: any) => Promise<void>;
};

type AppStore = CheckinSlice & SessionSlice & UiSlice & DataSlice & DemoSlice & DerivedState
  & OrchestratorSlice & OrchestratorActions & SettingsActions & CheckinActions & SessionActions & DataActions;

const todayISO0 = makeTodayISO();
const initialDerived = computeDerived({
  sessions: [], checkins: [], startDate: null, _trainDays: [1, 2, 3, 4, 5, 6],
  manualOverride: 'unknown', todayISO: todayISO0, checkinTier: 'medium', virtualTodayOffset: 0,
  selectedSports: ['calisthenics', 'running', 'walking', 'stretching'],
  weeklyTemplate: {
    days: ['calisthenics', 'running', 'calisthenics', 'stretching', 'calisthenics', 'running', null] as (string | null)[],
    sportOrder: ['calisthenics', 'running', 'stretching'] as string[],
  },
  rehabIssues: ['hips', 'shoulder', 'back', 'neck'], rehabExercises: [],
  profileLevel: 'intermediate', profileGoals: ['rehabilitation', 'endurance'],
  profileEquipment: { pullup_bar: true, dumbbells_max_kg: 4 },
});

export const useAppStore = create<AppStore>((set, get) => {
  const checkin = createCheckinSlice(set, get as any);
  const session = createSessionSlice(set, get as any);
  const ui = createUiSlice(set, get as any);
  const data = createDataSlice();
  const demo = createDemoSlice();
  const orchestrator = createOrchestratorSlice(set, get);
  const settingsActions = createSettingsActions(set, get);
  const checkinActions = createCheckinActions(set, get);
  const sessionActions = createSessionActions(set, get);
  const dataActions = createDataActions(set, get);

  return {
    ...checkin, ...session, ...ui, ...data, ...demo,
    ...orchestrator, ...settingsActions, ...checkinActions, ...sessionActions, ...dataActions,

    todayISO: todayISO0,
    pendingAchievement: null,
    backupList: [],
    ...initialDerived,

    showToast: (message: string, type: ToastType = 'success', duration: number = 2000) => {
      set({ toast: { message, type, visible: true } });
      setTimeout(() => set({ toast: { message: '', type: 'success' as ToastType, visible: false } }), duration);
    },

    clearPendingAchievement: () => set({ pendingAchievement: null }),

    activateDemoMode: async () => {
      const s = get();
      const hasExistingData = (s.sessions && s.sessions.length > 0) || (s.checkins && s.checkins.length > 0);
      if (hasExistingData) {
        try {
          const backup = await exportAllData();
          const backupKey = `fitness-backup-before-demo-${Date.now()}`;
          localStorage.setItem(backupKey, JSON.stringify(backup));
          const backupKeys = Object.keys(localStorage).filter(k => k.startsWith('fitness-backup-')).sort();
          while (backupKeys.length > 5) { localStorage.removeItem(backupKeys.shift()!); }
          s.showToast('Резервная копия создана перед активацией демо');
        } catch (backupErr) { console.warn('Failed to create backup before demo:', backupErr); }
      }
      const { generateDemoData: generateDemo } = await import('../domains/demo/demoData.js');
      const demoData = generateDemo();
      await setActiveDatabase('demo', demoData);
      const [allSessions, allCheckins] = await Promise.all([
        getActiveDatabase().sessions.toArray() as any,
        getActiveDatabase().checkins.toArray() as any,
      ]);
      const demoOffset = -15;
      const selectedSports = ['running'];
      const derived = computeDerived({
        sessions: allSessions, checkins: allCheckins,
        startDate: allSessions.length > 0 ? allSessions[0].date : null,
        _trainDays: [1, 3, 5], manualOverride: 'unknown',
        todayISO: allCheckins.length > 0 ? allCheckins[allCheckins.length - 1].date : formatISO(new Date()),
        checkinTier: 'medium', virtualTodayOffset: demoOffset, selectedSports,
        weeklyTemplate: { days: ['running', 'strength', null, 'running', 'strength', null, 'running'], sportOrder: ['running'] },
        rehabIssues: [], rehabExercises: [],
        profileLevel: 'intermediate', profileGoals: [], profileEquipment: {},
      });
      setVirtualTodayOffsetHelper(demoOffset);
      set({ ...derived, dataLoaded: true, trainDays: [1, 3, 5], selectedSports, startDate: allSessions.length > 0 ? allSessions[0].date : formatISO(new Date()), virtualTodayOffset: demoOffset, appMode: AppMode.DEMO });
    },

    deactivateDemoMode: async () => {
      await setActiveDatabase('real');
      setVirtualTodayOffsetHelper(0);
      set({ dataLoaded: true, sessions: [], checkins: [], virtualTodayOffset: 0, appMode: AppMode.REAL });
    },

    activateDemoModeWithProfile: async (profile: any) => {
      const s = get();
      const hasExistingData = (s.sessions && s.sessions.length > 0) || (s.checkins && s.checkins.length > 0);
      if (hasExistingData) {
        try {
          const backup = await exportAllData();
          const backupKey = `fitness-backup-before-demo-${profile}-${Date.now()}`;
          localStorage.setItem(backupKey, JSON.stringify(backup));
          const backupKeys = Object.keys(localStorage).filter(k => k.startsWith('fitness-backup-')).sort();
          while (backupKeys.length > 5) { localStorage.removeItem(backupKeys.shift()!); }
        } catch (backupErr) { console.warn('Failed to create backup before demo:', backupErr); }
      }
      const { generateDemoDataForProfile, DEMO_PROFILES } = await import('../domains/demo/demoData.js');
      const profileConfig = (DEMO_PROFILES as any)[profile];
      const demoData = generateDemoDataForProfile(profile);
      await setActiveDatabase('demo', demoData);
      const [allSessions, allCheckins] = await Promise.all([
        getActiveDatabase().sessions.toArray() as any,
        getActiveDatabase().checkins.toArray() as any,
      ]);
      const demoOffset = -15;
      const selectedSports = profileConfig.settings.selectedSports || ['running'];
      const profileLevel = (profileConfig.settings.level || 'intermediate') as any;
      const profileEquipment = profileConfig.settings.equipment ? JSON.parse(profileConfig.settings.equipment) : {};
      const checkinTier = profileConfig.settings.checkinTier || 'medium';
      const derived = computeDerived({
        sessions: allSessions, checkins: allCheckins,
        startDate: allSessions.length > 0 ? allSessions[0].date : null,
        _trainDays: profileConfig.settings.trainDays || [1, 3, 5],
        manualOverride: 'unknown',
        todayISO: allCheckins.length > 0 ? allCheckins[allCheckins.length - 1].date : formatISO(new Date()),
        checkinTier, virtualTodayOffset: demoOffset, selectedSports,
        weeklyTemplate: profileConfig.weeklyTemplate,
        rehabIssues: [], rehabExercises: [],
        profileLevel, profileGoals: profileConfig.settings.goals as any || [],
        profileEquipment,
      });
      setVirtualTodayOffsetHelper(demoOffset);
      set({
        ...derived, dataLoaded: true,
        trainDays: profileConfig.settings.trainDays || [1, 3, 5], selectedSports,
        startDate: allSessions.length > 0 ? allSessions[0].date : formatISO(new Date()),
        virtualTodayOffset: demoOffset, profileLevel, profileGoals: profileConfig.settings.goals as any || [],
        profileEquipment, checkinTier,
        appMode: AppMode.DEMO,
      });
      s.showToast(`Демо: ${profileConfig.name} — ${allSessions.length} тренировок, ${allCheckins.length} чек-инов`);
    },

    completeOnboarding: async (data: any) => {
      const s = get();
      try {
        const tier = data.checkinTier || 'medium';
        const selectedSports = data.selectedSports || [];
        const profileGoals = mapGoalToFitnessGoal(data.selectedGoal);
        const weeklyTemplate = buildWeeklyTemplate(selectedSports);
        await saveSettings({
          startDate: s.todayISO, trainDays: data.trainDays, checkinTier: tier,
          selectedGadgets: data.selectedGadgets || [], selectedSports,
          rehabIssues: DEFAULT_REHAB_ISSUES, rehabExercises: [],
          level: 'intermediate', goals: profileGoals,
          equipment: JSON.stringify(DEFAULT_EQUIPMENT),
        });
        const allCheckins = await getAllCheckins();
        const derived = computeDerived({
          sessions: s.sessions, checkins: allCheckins, startDate: s.todayISO,
          _trainDays: data.trainDays, manualOverride: 'unknown', todayISO: s.todayISO,
          checkinTier: tier, virtualTodayOffset: s.virtualTodayOffset, selectedSports, weeklyTemplate,
          rehabIssues: DEFAULT_REHAB_ISSUES, rehabExercises: [],
          profileLevel: 'intermediate', profileGoals, profileEquipment: DEFAULT_EQUIPMENT,
        });
        const newAchievements = await checkAchievements(s.sessions, allCheckins, data.trainDays, s.todayISO);
        const baseState = {
          trainDays: data.trainDays, startDate: s.todayISO, editTrainDays: data.trainDays,
          editStartDate: s.todayISO, checkinTier: tier, selectedGadgets: data.selectedGadgets || [],
          selectedSports, checkins: allCheckins, ...derived,
          profileLevel: 'intermediate' as FitnessLevel, profileGoals,
          profileEquipment: DEFAULT_EQUIPMENT, rehabIssues: DEFAULT_REHAB_ISSUES, weeklyTemplate,
        };
        if (newAchievements.length > 0) {
          set({ ...baseState, pendingAchievement: { key: newAchievements[0].key, name: newAchievements[0].name, tier: newAchievements[0].tier, icon: newAchievements[0].icon } });
        } else {
          set(baseState);
        }
        markOnboardingCompleted();
        s.showToast('Настройка завершена!');
      } catch (err) {
        console.error('Onboarding completion failed:', err);
        s.showToast('Ошибка при сохранении настроек', 'error');
      }
    },
  };
});
