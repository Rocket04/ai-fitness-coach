// js/store/slices/orchestratorSlice.ts
// High-level bootstrap and state orchestration

import type { Session, Checkin } from '../../shared/types.js';
import { formatISO, getAppDateSync } from '../../shared/helpers.js';
import { setVirtualTodayOffset as setVirtualTodayOffsetHelper } from '../../shared/helpers.js';
import { computeDerived } from '../computeDerived.js';
import { init, getAllSessions, getAllCheckins, getSettings, saveSettings, getCheckin, getManualStatus, getLatestTestResults, getBackups } from '../../data/storage.js';
import { isOnboardingCompleted } from '../../domains/onboarding/onboardingStorage.js';
import { loadDemoModeState, setActiveDatabase } from '../../data/storage.js';
import { AppMode } from '../../shared/types/appMode.js';
import { generateDemoData } from '../../domains/demo/demoData.js';
import type { CheckinTier } from '../../domains/recovery/recoveryScore.js';
import type { WeeklyTemplate, BreathingStatus } from '../../shared/types.js';

function makeTodayISO(virtualOffset: number = 0) {
  return formatISO(getAppDateSync(virtualOffset));
}

function buildWeeklyTemplate(sports: string[]): WeeklyTemplate {
  if (sports.length === 0) {
    return buildWeeklyTemplate(['calisthenics', 'running', 'walking', 'stretching']);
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

export interface OrchestratorSlice {
  initApp: () => Promise<void>;
  refreshBackupList: () => Promise<void>;
}

export function createOrchestratorSlice(
  set: (state: any) => void,
  _get: () => any
): OrchestratorSlice {
  return {
    initApp: async () => {
      const todayISO = makeTodayISO();
      try {
        await init();

        // Restore demo mode if it was active from a previous session
        if (loadDemoModeState()) {
          await setActiveDatabase('demo');
        }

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
        const manualStatus = (ms || 'unknown') as 'unknown' | 'red' | 'yellow' | 'green';

        const hasExistingData = allSessions.length > 0 || allCheckins.length > 0;
        const onboardingCompleted = isOnboardingCompleted();

        let sessions: Session[] = allSessions;
        let checkins: Checkin[] = allCheckins;

        if (!hasExistingData && !onboardingCompleted) {
          const demoData = generateDemoData();
          sessions = demoData.sessions;
          checkins = demoData.checkins;
        }

        const derived = computeDerived({
          sessions,
          checkins,
          startDate: sd,
          _trainDays: td,
          manualOverride: manualStatus,
          todayISO,
          checkinTier: ct,
          virtualTodayOffset: vto,
          selectedSports: ss,
          weeklyTemplate,
          rehabIssues: ri,
          rehabExercises: re,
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
          appMode: loadDemoModeState() ? AppMode.DEMO : AppMode.REAL,
        });
        setVirtualTodayOffsetHelper(vto);
      } catch (err) {
        console.error('Failed to load data:', err);
        set({ dataLoaded: true, todayISO });
      }
    },

    refreshBackupList: async () => {
      try {
        const list = await getBackups();
        set({ backupList: list });
      } catch (err) {
        console.error('Failed to refresh backup list:', err);
      }
    },
  };
}
