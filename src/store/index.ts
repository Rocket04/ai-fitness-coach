import { create } from 'zustand';
import { AppMode } from '../shared/types/appMode.js';
export { AppMode } from '../shared/types/appMode.js';
import type {
  Session,
  Checkin,
  ManualStatus,
  BreathingStatus,
  ToastType,
  WeeklyTemplate,
  FitnessGoal,
  FitnessLevel,
  Equipment,
} from '../shared/types.js';
import { isExercisePool } from '../shared/types.js';
import type { CheckinTier } from '../domains/recovery/recoveryScore.js';
import { cancelDailyReminder } from '../domains/notifications/notifications.js';

import {
  init,
  saveSession,
  deleteSession,
  saveCheckin,
  getCheckin,
  getLatestTestResults,
  exportAllData,
  importAllData,
  clearAllData,
  getAllSessions,
  getAllCheckins,
  getSettings,
  saveSettings,
  saveSetting,
  getManualStatus,
  saveManualStatus,
  activateDemoData,
  deactivateDemoData,
  getActiveDatabase,
  getBackups,
  restoreFromBackup,
} from '../data/storage.js';
import type { BackupRecord } from '../data/storage.js';
import { markOnboardingCompleted, isOnboardingCompleted } from '../domains/onboarding/onboardingStorage.js';
import { generateDemoData } from '../domains/demo/demoData.js';
import { calculateSessionLoad } from '../domains/training/session/sessionLoad.js';
import { checkAchievements } from '../domains/achievements/achievements.js';
import { formatISO, getAppDateSync, setVirtualTodayOffset as setVirtualTodayOffsetHelper } from '../shared/helpers.js';
import { parseHealthSyncCSV } from '../domains/import/csvParser.js';
import { mergeImportedBiometrics } from '../domains/import/mergeImportedData.js';

import { createCheckinSlice, type CheckinSlice } from '../domains/checkin/checkinSlice.js';
import { createDemoSlice, type DemoSlice } from '../domains/demo/demoSlice.js';
import { createSessionSlice, type SessionSlice } from './slices/sessionSlice.js';
import { createUiSlice, type UiSlice } from './slices/uiSlice.js';
import { createDataSlice, type DataSlice } from './slices/dataSlice.js';
import { computeDerived, type DerivedState, type ComputeDerivedParams } from './computeDerived.js';
import { computeDerivedMemo, clearDerivedCache } from './derivedMemoization.js';
import { exportData } from '../usecases/data/exportData.js';
import { importData } from '../usecases/data/importData.js';

function makeTodayISO(virtualOffset: number = 0) {
  return formatISO(getAppDateSync(virtualOffset));
}

/**
 * Helper to construct ComputeDerivedParams from current store state.
 * Ensures all parameters are passed consistently, with correct virtualTodayOffset.
 * Fixes the bug where some calls hardcode virtualTodayOffset: 0.
 * 
 * @param state Current store state (from get())
 * @param overrides Optional parameter overrides (e.g., { checkinTier: 'light' })
 */
function getDerivedParams(state: any, overrides?: Partial<ComputeDerivedParams>): ComputeDerivedParams {
  const params: ComputeDerivedParams = {
    sessions: state.sessions,
    checkins: state.checkins,
    startDate: state.startDate,
    _trainDays: state.trainDays,
    manualOverride: state.manualOverride,
    todayISO: state.todayISO,
    checkinTier: state.checkinTier,
    virtualTodayOffset: state.virtualTodayOffset,  // ← Use actual state, not hardcoded 0
    selectedSports: state.selectedSports,
    weeklyTemplate: state.weeklyTemplate,
    rehabIssues: state.rehabIssues,
    rehabExercises: state.rehabExercises,
    profileLevel: state.profileLevel,
    profileGoals: state.profileGoals,
    profileEquipment: state.profileEquipment,
  };
  
  // Apply overrides (e.g., for parameter changes)
  if (overrides) {
    Object.assign(params, overrides);
  }
  
  return params;
}

const GUEST_SESSIONS_KEY = 'fitness-tracker-guest-sessions';
const GUEST_CHECKINS_KEY = 'fitness-tracker-guest-checkins';
const GUEST_SETTINGS_KEY = 'fitness-tracker-guest-settings';

function saveGuestSessions(sessions: Session[]) {
  try { sessionStorage.setItem(GUEST_SESSIONS_KEY, JSON.stringify(sessions)); } catch { /* ignore */ }
}

function getGuestSessions(): Session[] {
  try { const raw = sessionStorage.getItem(GUEST_SESSIONS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

function saveGuestCheckins(checkins: Checkin[]) {
  try { sessionStorage.setItem(GUEST_CHECKINS_KEY, JSON.stringify(checkins)); } catch { /* ignore */ }
}

function getGuestCheckins(): Checkin[] {
  try { const raw = sessionStorage.getItem(GUEST_CHECKINS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

function saveGuestSettings(settings: Record<string, unknown>) {
  try { sessionStorage.setItem(GUEST_SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

function clearGuestData() {
  sessionStorage.removeItem(GUEST_SESSIONS_KEY);
  sessionStorage.removeItem(GUEST_CHECKINS_KEY);
  sessionStorage.removeItem(GUEST_SETTINGS_KEY);
}

/**
 * Helper: Update appMode and sync guestMode/demoMode flags
 * This ensures backward compatibility while migrating to AppMode enum
 */
function syncAppMode(appMode: typeof AppMode[keyof typeof AppMode], guestMode: boolean = false, demoMode: boolean = false): { appMode: typeof AppMode[keyof typeof AppMode]; guestMode: boolean; demoMode: boolean } {
  return { appMode, guestMode, demoMode };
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
  if (sports.length === 0) {
    return buildWeeklyTemplate(DEFAULT_SPORTS);
  }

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
  for (let i = 0; i < 7; i++) {
    days.push(sports[i % sports.length]);
  }
  days[6] = null;
  return { days, sportOrder: [...sports] };
}

type OrchestratorActions = {
  todayISO: string;
  pendingAchievement: { key: string; name: string; tier: string; icon: string } | null;
  backupList: BackupRecord[];

  initApp: () => Promise<void>;
  setCheckinTier: (v: CheckinTier) => Promise<void>;
  setVirtualTodayOffset: (v: number) => Promise<void>;
  setSelectedGadgets: (v: string[]) => Promise<void>;
  setSelectedSports: (v: string[]) => Promise<void>;
  setRehabIssues: (v: string[]) => Promise<void>;
  setRehabExercises: (v: string[]) => Promise<void>;
  setProfileLevel: (v: any) => Promise<void>;
  setProfileGoals: (v: any) => Promise<void>;
  setProfileEquipment: (v: any) => Promise<void>;
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  clearPendingAchievement: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  toggleDay: (day: number) => void;
  handleSaveSettings: () => Promise<void>;
  handleSaveCheckin: () => Promise<void>;
  handleManualOverrideChange: (status: ManualStatus) => Promise<void>;
  handleToggleTraining: () => Promise<void>;
  handleExportData: () => Promise<void>;
  handleImportData: (file: File) => Promise<void>;
  handleImportHealthSyncCSV: (csvContent: string) => Promise<void>;
  handleResetAll: () => void;
  closeResetConfirm: () => void;
  confirmResetData: () => Promise<void>;
  refreshBackupList: () => Promise<void>;
  handleRestoreBackup: (backupId: number) => Promise<void>;
  completeOnboarding: (data: {
    trainDays: number[];
    selectedGoal?: string;
    apreProtocol?: string;
    checkinTier?: CheckinTier;
    selectedGadgets?: string[];
    selectedSports?: string[];
  }) => Promise<void>;
  setShowGuestModal: (v: boolean) => void;
  setGuestMode: (v: boolean) => void;
  startTracking: () => void;
  completeGuestModeOnboarding: (data: {
    trainDays: number[];
    selectedGoal?: string;
    apreProtocol?: string;
    checkinTier?: CheckinTier;
    selectedGadgets?: string[];
    selectedSports?: string[];
  }) => Promise<void>;
  activateDemoMode: () => Promise<void>;
  deactivateDemoMode: () => Promise<void>;
  setDemoMode: (v: boolean) => void;
  activateDemoModeWithProfile: (profile: any) => Promise<void>;
};

type AppStore = CheckinSlice & SessionSlice & UiSlice & DataSlice & DemoSlice & DerivedState & OrchestratorActions;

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

  return {
    ...checkin,
    ...session,
    ...ui,
    ...data,
    ...demo,

    todayISO: todayISO0,
    pendingAchievement: null,
    backupList: [],
    ...initialDerived,

    initApp: async () => {
      const todayISO = makeTodayISO();
      try {
        await init();
        const [allSessions, allCheckins, rawSettings] = await Promise.all([
          getAllSessions(),
          getAllCheckins(),
          getSettings(),
        ]);

        const settings = rawSettings as any;
        const sd = (settings.startDate as string | null) || todayISO;
        const td = (settings.trainDays as number[] | null) || [1, 2, 3, 4, 5, 6];
        const ct = (settings.checkinTier as CheckinTier | null) || 'medium';
        const sg = (settings.selectedGadgets as string[] | null) || [];
        const ss = (settings.selectedSports as string[] | null) || ['calisthenics', 'running', 'walking', 'stretching'];
        const ri = (settings.rehabIssues as string[] | null) || ['hips', 'shoulder', 'back', 'neck'];
        const re = (settings.rehabExercises as string[] | null) || [];

        if (!settings.startDate || !settings.trainDays) {
          await saveSettings({ startDate: sd, trainDays: td });
        }

        const tc = await getCheckin(todayISO);
        const ms = await getManualStatus(todayISO);
        const lt = await getLatestTestResults();

        const vto = ((settings as any).virtualTodayOffset as number | null) || 0;
        const weeklyTemplateFromSettings = (settings as any).weeklyTemplate as WeeklyTemplate | null;
        const weeklyTemplate = weeklyTemplateFromSettings || buildWeeklyTemplate(ss);
        const manualStatus = (ms || 'unknown') as ManualStatus;

        const hasExistingData = allSessions.length > 0 || allCheckins.length > 0;
        const onboardingCompleted = isOnboardingCompleted();

        let sessions = allSessions;
        let checkins = allCheckins;
        let isGuestMode = false;

        if (!hasExistingData && !onboardingCompleted) {
          isGuestMode = true;
          const guestSessions = getGuestSessions();
          const guestCheckins = getGuestCheckins();

          if (guestSessions.length > 0 || guestCheckins.length > 0) {
            sessions = guestSessions;
            checkins = guestCheckins;
          } else {
            const demoData = generateDemoData();
            sessions = demoData.sessions;
            checkins = demoData.checkins;
            saveGuestSessions(sessions);
            saveGuestCheckins(checkins);
            saveGuestSettings(demoData.settings);
          }
        }

        const derived = computeDerived({
          sessions, checkins, startDate: sd, _trainDays: td,
          manualOverride: manualStatus, todayISO,
          checkinTier: ct, virtualTodayOffset: vto, selectedSports: ss, weeklyTemplate,
          rehabIssues: ri, rehabExercises: re,
          profileLevel: (settings.level as any) || 'intermediate',
          profileGoals: (settings.goals as any) || [],
          profileEquipment: settings.equipment ? JSON.parse(settings.equipment as string) : {},
        });

        set({
          todayISO,
          sessions,
          checkins,
          startDate: sd,
          trainDays: td,
          checkinTier: ct,
          selectedGadgets: sg,
          selectedSports: ss,
          rehabIssues: ri,
          rehabExercises: re,
          profileLevel: (settings.level as any) || 'intermediate',
          profileGoals: (settings.goals as any) || [],
          profileEquipment: settings.equipment ? JSON.parse(settings.equipment as string) : {},
          virtualTodayOffset: vto,
          manualOverride: manualStatus,
          weight: tc?.weight ?? 0,
          restHR: tc?.restHR ?? 0,
          hrv: tc?.hrv ?? 0,
          sleepHours: tc?.sleepHours ?? 0,
          hipPain: tc?.hipPain ?? 0,
          shoulderPain: tc?.shoulderPain ?? 0,
          breathing: (tc?.breathing ?? 'good') as BreathingStatus,
          notes: tc?.notes ?? '',
          muscleSoreness: tc?.muscleSoreness ?? 0,
          energy: tc?.energy ?? 0,
          mood: tc?.mood ?? 0,
          sleepQuality: tc?.sleepQuality ?? 0,
          stress: tc?.stress ?? 0,
          testPullUps: lt?.pullUps ?? 0,
          testPushUps: lt?.pushUps ?? 0,
          testPlank: lt?.plankSec ?? 0,
          ...derived,
          weeklyTemplate,
          dataLoaded: true,
          guestMode: isGuestMode,
        });
        setVirtualTodayOffsetHelper(vto);
      } catch (err) {
        console.error('Failed to load data:', err);
        set({ dataLoaded: true, todayISO });
      }
    },

    setCheckinTier: async (v) => {
      const s = get();
      await saveSetting('checkinTier', v);
      const derived = computeDerivedMemo(getDerivedParams(s, { checkinTier: v }));
      set({ checkinTier: v, ...derived });
    },

    setVirtualTodayOffset: async (v) => {
      const s = get();
      await saveSetting('virtualTodayOffset', v);
      setVirtualTodayOffsetHelper(v);
      const derived = computeDerivedMemo(getDerivedParams(s, { virtualTodayOffset: v }));
      set({ virtualTodayOffset: v, ...derived });
    },

    setSelectedGadgets: async (v) => {
      await saveSetting('selectedGadgets', v);
      set({ selectedGadgets: v });
    },

    setSelectedSports: async (v) => {
      await saveSetting('selectedSports', v);
      set({ selectedSports: v });
    },

    setRehabIssues: async (v) => {
      await saveSetting('rehabIssues', v);
      set({ rehabIssues: v });
    },

    setRehabExercises: async (v) => {
      await saveSetting('rehabExercises', v);
      set({ rehabExercises: v });
    },

    setProfileLevel: async (v) => {
      await saveSetting('level', v);
      set({ profileLevel: v });
    },

    setProfileGoals: async (v) => {
      await saveSetting('goals', v);
      set({ profileGoals: v });
    },

    setProfileEquipment: async (v) => {
      await saveSetting('equipment', JSON.stringify(v));
      set({ profileEquipment: v });
    },

    showToast: (message, type = 'success', duration = 2000) => {
      set({ toast: { message, type, visible: true } });
      setTimeout(() => set({ toast: { message: '', type: 'success', visible: false } }), duration);
    },

    clearPendingAchievement: () => set({ pendingAchievement: null }),

    openSettings: () => {
      const { startDate, trainDays, todayISO } = get();
      set({ editStartDate: startDate || todayISO, editTrainDays: trainDays, showSettings: true });
    },

    closeSettings: () => {
      set({ showSettings: false });
    },

    toggleDay: day => {
      const { editTrainDays } = get();
      set({
        editTrainDays: editTrainDays.includes(day)
          ? editTrainDays.filter(d => d !== day)
          : [...editTrainDays, day].sort((a, b) => a - b),
      });
    },

    handleSaveSettings: async () => {
      const s = get();
      const { editStartDate, editTrainDays, guestMode } = s;
      try {
        if (guestMode) {
          saveGuestSettings({ startDate: editStartDate, trainDays: editTrainDays });
          const derived = computeDerivedMemo(getDerivedParams(s, {
            startDate: editStartDate,
            _trainDays: editTrainDays,
          }));
          set({ startDate: editStartDate, trainDays: editTrainDays, showSettings: false, ...derived, showGuestModal: true });
          s.showToast('Настройки сохранены временно');
          return;
        }
        await saveSettings({ startDate: editStartDate, trainDays: editTrainDays });
        const derived = computeDerivedMemo(getDerivedParams(s, {
          startDate: editStartDate,
          _trainDays: editTrainDays,
        }));
        set({ startDate: editStartDate, trainDays: editTrainDays, showSettings: false, ...derived });
        s.showToast('Настройки сохранены');
      } catch (err) {
        console.error('Failed to save settings:', err);
        s.showToast('Ошибка при сохранении настроек', 'error');
      }
    },

    handleSaveCheckin: async () => {
      const s = get();
      const checkin: Checkin = {
        date: s.todayISO,
        sleepHours: s.sleepHours,
        restHR: s.restHR,
        hrv: s.hrv,
        hipPain: s.hipPain,
        shoulderPain: s.shoulderPain,
        breathing: s.breathing,
        weight: s.weight,
        notes: s.notes,
        muscleSoreness: s.muscleSoreness,
        energy: s.energy,
        mood: s.mood,
        sleepQuality: s.sleepQuality,
        stress: s.stress,
        readiness: s.autoReadiness,
        ts: Date.now(),
      };
      try {
        const newCheckins = [...s.checkins.filter(c => c.date !== s.todayISO), checkin];

        if (s.guestMode) {
          saveGuestCheckins(newCheckins);
          const derived = computeDerivedMemo(getDerivedParams(s, { checkins: newCheckins }));
          set({ checkins: newCheckins, ...derived, showGuestModal: true });
          s.showToast('Чек-ин сохранён временно');
          return;
        }

        await saveCheckin(checkin);
        cancelDailyReminder();

        const newAchievements = await checkAchievements(
          s.sessions, newCheckins, s.trainDays, s.startDate
        );

        const derived = computeDerivedMemo(getDerivedParams(s, { checkins: newCheckins }));

        if (newAchievements.length > 0) {
          set({
            checkins: newCheckins, ...derived,
            pendingAchievement: {
              key: newAchievements[0].key,
              name: newAchievements[0].name,
              tier: newAchievements[0].tier,
              icon: newAchievements[0].icon,
            }
          });
        } else {
          set({ checkins: newCheckins, ...derived });
        }

        s.showToast('Чек-ин сохранён');
      } catch (err) {
        console.error('Failed to save checkin:', err);
        s.showToast('Ошибка при сохранении чек-ина', 'error');
      }
    },

    handleManualOverrideChange: async status => {
      const s = get();
      await saveManualStatus(s.todayISO, status);
      const derived = computeDerivedMemo(getDerivedParams(s, { manualOverride: status }));
      set({ manualOverride: status, ...derived });
    },

  handleToggleTraining: async () => {
      const s = get();
      const key = `${s.todayISO}_${s.sessionPlan?.sport || s.sessionPlan?.sessionType || 'unknown'}`;
      const existing = s.sessions.find(sess => sess.key === key);
      let newSessions: Session[];
      if (existing && existing.completed) {
        if (!s.guestMode) await deleteSession(key);
        newSessions = s.sessions.filter(sess => sess.key !== key);
        s.showToast('Тренировка отменена');
      } else {
        const sessionLoad = calculateSessionLoad(s.rpe, s.durationMinutes);

        const plannedSetsMap: Record<string, number> = {};
        if (s.sessionPlan?.exercises) {
          for (const slot of s.sessionPlan.exercises) {
            let ex: { n: string; s: string };
            if (isExercisePool(slot)) {
              const idx = slot.selectedIndex ?? 0;
              const opt = slot.options[Math.max(0, Math.min(idx, slot.options.length - 1))];
              ex = { n: opt.n, s: opt.s };
            } else {
              ex = slot;
            }
            const match = ex.s ? ex.s.match(/(\d+)/) : null;
            const ns = match ? parseInt(match[1], 10) : 3;
            plannedSetsMap[ex.n] = ns;
          }
        }

        const exerciseMap: Record<string, { plannedSets: number; sets: import('../shared/types.js').SetResult[] }> = {};
        for (const sr of s.pendingSetResults) {
          const name = sr.exerciseName || 'unknown';
          if (!exerciseMap[name]) {
            exerciseMap[name] = { plannedSets: plannedSetsMap[name] || 0, sets: [] };
          }
          exerciseMap[name].sets.push(sr);
        }
        const exerciseResults: import('../shared/types.js').ExerciseResult[] = Object.entries(exerciseMap).map(([exerciseName, data]) => {
          const completedSets = data.sets.filter(st => st.completed).length;
          return { exerciseName, plannedSets: data.plannedSets, completedSets, sets: data.sets, completed: completedSets > 0 };
        });
          const hasTestResults = s.testPullUps > 0 || s.testPushUps > 0 || s.testPlank > 0;
          const session: Session = {
            key, date: s.todayISO, type: s.sessionPlan?.sport as Session['type'] || s.sessionPlan?.sessionType as Session['type'] || 'unknown',
            completed: true, readiness: s.autoReadiness, rpe: s.rpe, durationMinutes: s.durationMinutes,
            sessionLoad, hipPain: s.hipPain, shoulderPain: s.shoulderPain, notes: s.sessionNote,
            ...(hasTestResults && { testResults: { pullUps: s.testPullUps, pushUps: s.testPushUps, plankSec: s.testPlank } }),
            mode: s.sessionPlan?.mode || 'full', updatedAt: Date.now(),
          ...(s.pendingApreResults.length > 0 && { apreResults: s.pendingApreResults }),
          ...(exerciseResults.length > 0 && { exerciseResults }),
          ...(s.postSessionFatigue !== undefined && { postSessionFatigue: s.postSessionFatigue }),
          ...(s.postSessionPain !== undefined && { postSessionPain: s.postSessionPain }),
        };
        if (!s.guestMode) await saveSession(session);
        newSessions = [...s.sessions.filter(sess => sess.key !== key), session];
        s.showToast('Тренировка сохранена');
      }

      if (s.guestMode) {
        saveGuestSessions(newSessions);
        const derived = computeDerivedMemo(getDerivedParams(s, { sessions: newSessions }));
        set({
          sessions: newSessions, rpe: 5, sessionNote: '', durationMinutes: 45,
          pendingApreResults: [], pendingSetResults: [],
          postSessionFatigue: undefined as any, postSessionPain: undefined as any,
          ...derived, showGuestModal: true
        });
        return;
      }

      const newAchievements = await checkAchievements(newSessions, s.checkins, s.trainDays, s.startDate);
      const derived = computeDerivedMemo(getDerivedParams(s, { sessions: newSessions }));

      const baseState = {
        sessions: newSessions, rpe: 5, sessionNote: '', durationMinutes: 45,
        pendingApreResults: [], pendingSetResults: [],
        postSessionFatigue: undefined as any, postSessionPain: undefined as any,
      };

      if (newAchievements.length > 0) {
        set({
          ...baseState, ...derived,
          pendingAchievement: {
            key: newAchievements[0].key, name: newAchievements[0].name,
            tier: newAchievements[0].tier, icon: newAchievements[0].icon,
          }
        });
      } else {
        set({ ...baseState, ...derived });
      }
    },

    handleExportData: async () => {
      const s = get();
      await exportData(
        { exportAllData, showToast: s.showToast },
        s.todayISO,
        s.sessions.length,
        s.checkins.length,
      );
    },

    handleImportData: async (file: File) => {
      const s = get();
      const result = await importData(file, {
        exportAllData,
        importAllData,
        getAllSessions,
        getAllCheckins,
        computeDerived,
        showToast: s.showToast,
      }, {
        sessions: s.sessions,
        checkins: s.checkins,
        startDate: s.startDate,
        trainDays: s.trainDays,
        manualOverride: s.manualOverride,
        todayISO: s.todayISO,
        checkinTier: s.checkinTier,
        selectedSports: s.selectedSports,
        weeklyTemplate: s.weeklyTemplate,
        rehabIssues: s.rehabIssues,
        rehabExercises: s.rehabExercises,
        profileLevel: s.profileLevel,
        profileGoals: s.profileGoals,
        profileEquipment: s.profileEquipment,
      });
      set({ sessions: result.sessions, checkins: result.checkins, ...result.derived });
    },

    handleImportHealthSyncCSV: async (csvContent: string) => {
      const s = get();
      try {
        const records = parseHealthSyncCSV(csvContent);
        if (records.length === 0) {
          s.showToast('CSV файл пуст или не содержит данных для импорта', 'error');
          return;
        }
        const allCheckins = await getAllCheckins();
        const result = mergeImportedBiometrics(records, allCheckins);
        for (const c of result.checkins) {
          const orig = allCheckins.find(oc => oc.date === c.date);
          if (!orig) { await saveCheckin(c); }
          else {
            const wasModified = c.sleepHours !== orig.sleepHours || c.restHR !== orig.restHR || c.hrv !== orig.hrv;
            if (wasModified) await saveCheckin(c);
          }
        }
        const [refreshedCheckins, refreshedSessions] = await Promise.all([getAllCheckins(), getAllSessions()]);
        const derived = computeDerivedMemo(getDerivedParams(s, {
          sessions: refreshedSessions,
          checkins: refreshedCheckins,
        }));
        set({ checkins: refreshedCheckins, sessions: refreshedSessions, ...derived });
        s.showToast(`Импорт завершён: обновлено ${result.updated}, пропущено ${result.skipped}`);
      } catch (err) {
        console.error('Health Sync CSV import failed:', err);
        s.showToast('Ошибка при импорте CSV', 'error');
      }
    },

    handleResetAll: () => { set({ showResetConfirm: true }); },
    closeResetConfirm: () => { set({ showResetConfirm: false }); },

    confirmResetData: async () => {
      const s = get();
      try {
        clearDerivedCache();  // Clear memoization cache
        await clearAllData();
        await saveSettings({ startDate: s.todayISO, trainDays: [1, 3, 5] });
        const derived = computeDerived({
          sessions: [], checkins: [], startDate: s.todayISO, _trainDays: [1, 3, 5],
          manualOverride: 'unknown', todayISO: s.todayISO,
          checkinTier: 'medium', virtualTodayOffset: 0,
          selectedSports: s.selectedSports, weeklyTemplate: s.weeklyTemplate,
          rehabIssues: [], rehabExercises: [],
          profileLevel: 'intermediate', profileGoals: [], profileEquipment: {},
        });
        set({ sessions: [], checkins: [], rpe: 5, sessionNote: '', startDate: s.todayISO, trainDays: [1, 3, 5], showResetConfirm: false, pendingAchievement: null, ...derived });
        s.showToast('Все данные удалены');
      } catch (err) {
        console.error('Reset failed:', err);
        s.showToast('Ошибка при сбросе данных', 'error');
      }
    },

    refreshBackupList: async () => {
      try {
        const list = await getBackups();
        set({ backupList: list });
      } catch (err) {
        console.warn('Failed to refresh backup list:', err);
      }
    },

    handleRestoreBackup: async (backupId: number) => {
      const s = get();
      try {
        await restoreFromBackup(backupId);
        const [allSessions, allCheckins] = await Promise.all([getAllSessions(), getAllCheckins()]);
        const derived = computeDerivedMemo(getDerivedParams(s, {
          sessions: allSessions,
          checkins: allCheckins,
        }));
        set({ sessions: allSessions, checkins: allCheckins, ...derived });
        await s.refreshBackupList();
        s.showToast('Данные восстановлены из резервной копии');
      } catch (err) {
        console.error('Restore backup failed:', err);
        s.showToast('Ошибка при восстановлении из резервной копии', 'error');
      }
    },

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
      await activateDemoData(demoData);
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
        weeklyTemplate: {
          days: ['running', 'strength', null, 'running', 'strength', null, 'running'],
          sportOrder: ['running'],
        },
        rehabIssues: [], rehabExercises: [],
        profileLevel: 'intermediate', profileGoals: [], profileEquipment: {},
      });
      setVirtualTodayOffsetHelper(demoOffset);
      set({ ...derived, demoMode: true, dataLoaded: true, trainDays: [1, 3, 5], selectedSports, startDate: allSessions.length > 0 ? allSessions[0].date : formatISO(new Date()), virtualTodayOffset: demoOffset });
    },

    deactivateDemoMode: async () => {
      await deactivateDemoData();
      setVirtualTodayOffsetHelper(0);
      set({ demoMode: false, dataLoaded: true, sessions: [], checkins: [], virtualTodayOffset: 0 });
    },

    setDemoMode: (v: boolean) => { set({ demoMode: v }); },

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
      await activateDemoData(demoData);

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
        ...derived, demoMode: true, dataLoaded: true,
        trainDays: profileConfig.settings.trainDays || [1, 3, 5], selectedSports,
        startDate: allSessions.length > 0 ? allSessions[0].date : formatISO(new Date()),
        virtualTodayOffset: demoOffset, profileLevel, profileGoals: profileConfig.settings.goals as any || [],
        profileEquipment, checkinTier,
      });

      s.showToast(`Демо: ${profileConfig.name} — ${allSessions.length} тренировок, ${allCheckins.length} чек-инов`);
    },

    completeOnboarding: async data => {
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
          checkinTier: tier, virtualTodayOffset: 0, selectedSports, weeklyTemplate,
          rehabIssues: DEFAULT_REHAB_ISSUES, rehabExercises: [],
          profileLevel: 'intermediate', profileGoals, profileEquipment: DEFAULT_EQUIPMENT,
        });

        const newAchievements = await checkAchievements(
          s.sessions, allCheckins, data.trainDays, s.todayISO
        );

        const baseState = {
          trainDays: data.trainDays, startDate: s.todayISO, editTrainDays: data.trainDays,
          editStartDate: s.todayISO, checkinTier: tier, selectedGadgets: data.selectedGadgets || [],
          selectedSports, checkins: allCheckins, ...derived,
          profileLevel: 'intermediate' as FitnessLevel,
          profileGoals,
          profileEquipment: DEFAULT_EQUIPMENT,
          rehabIssues: DEFAULT_REHAB_ISSUES,
          weeklyTemplate,
        };

        if (newAchievements.length > 0) {
          set({
            ...baseState,
            pendingAchievement: {
              key: newAchievements[0].key, name: newAchievements[0].name,
              tier: newAchievements[0].tier, icon: newAchievements[0].icon,
            },
          });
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

    setShowGuestModal: (v: boolean) => set({ showGuestModal: v }),
    setGuestMode: (v: boolean) => set({ guestMode: v }),

    startTracking: () => {
      clearGuestData();
      set({ guestMode: false, sessions: [], checkins: [], showGuestModal: false, startDate: null, trainDays: [1, 3, 5], editStartDate: '', editTrainDays: [1, 3, 5], selectedSports: [], selectedGadgets: [] });
    },

    completeGuestModeOnboarding: async data => {
      const s = get();
      try {
        const tier = data.checkinTier || 'medium';
        const selectedSports = data.selectedSports || [];
        const profileGoals = mapGoalToFitnessGoal(data.selectedGoal);
        const weeklyTemplate = buildWeeklyTemplate(selectedSports);
        const guestSessions = getGuestSessions();
        const guestCheckins = getGuestCheckins();

        // Batch writes: bulkPut is one IndexedDB transaction instead of N
        // sequential puts. 30 sessions + 30 checkins: was 60 round-trips,
        // now 2.
        if (guestSessions.length || guestCheckins.length) {
          const activeDb = getActiveDatabase();
          const writeOps: Promise<unknown>[] = [];
          if (guestSessions.length) writeOps.push(activeDb.sessions.bulkPut(guestSessions));
          if (guestCheckins.length) writeOps.push(activeDb.checkins.bulkPut(guestCheckins));
          await Promise.all(writeOps);
        }

        await saveSettings({
          startDate: makeTodayISO(), trainDays: data.trainDays, checkinTier: tier,
          selectedGadgets: data.selectedGadgets || [], selectedSports,
          rehabIssues: DEFAULT_REHAB_ISSUES, rehabExercises: [],
          level: 'intermediate', goals: profileGoals,
          equipment: JSON.stringify(DEFAULT_EQUIPMENT),
        });

        const [allSessions, allCheckins] = await Promise.all([getAllSessions(), getAllCheckins()]);
        const derived = computeDerived({
          sessions: allSessions, checkins: allCheckins, startDate: makeTodayISO(),
          _trainDays: data.trainDays, manualOverride: 'unknown', todayISO: makeTodayISO(),
          checkinTier: tier, virtualTodayOffset: 0, selectedSports, weeklyTemplate,
          rehabIssues: DEFAULT_REHAB_ISSUES, rehabExercises: [],
          profileLevel: 'intermediate', profileGoals, profileEquipment: DEFAULT_EQUIPMENT,
        });

        const newAchievements = await checkAchievements(
          allSessions, allCheckins, data.trainDays, makeTodayISO()
        );

        clearGuestData();

        const baseState = {
          sessions: allSessions, checkins: allCheckins, trainDays: data.trainDays,
          startDate: makeTodayISO(), editTrainDays: data.trainDays, editStartDate: makeTodayISO(),
          checkinTier: tier, selectedGadgets: data.selectedGadgets || [],
          selectedSports, guestMode: false, showGuestModal: false, ...derived,
          profileLevel: 'intermediate' as FitnessLevel,
          profileGoals,
          profileEquipment: DEFAULT_EQUIPMENT,
          rehabIssues: DEFAULT_REHAB_ISSUES,
          weeklyTemplate,
        };

        if (newAchievements.length > 0) {
          set({
            ...baseState,
            pendingAchievement: {
              key: newAchievements[0].key, name: newAchievements[0].name,
              tier: newAchievements[0].tier, icon: newAchievements[0].icon,
            },
          });
        } else {
          set(baseState);
        }

        markOnboardingCompleted();
        s.showToast('Настройка завершена! Данные сохранены.');
      } catch (err) {
        console.error('Guest mode onboarding completion failed:', err);
        s.showToast('Ошибка при сохранении настроек', 'error');
      }
    },
  };
});
