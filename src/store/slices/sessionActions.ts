// src/store/slices/sessionActions.ts
// Session logging: save workout, complete, delete, APRE tracking

import type { Session, SetResult, ExerciseResult } from '../../shared/types.js';
import { isExercisePool } from '../../shared/types.js';
import { computeDerivedMemo } from '../derivedMemoization.js';
import type { ComputeDerivedParams } from '../computeDerived.js';
import { saveSession, deleteSession } from '../../data/storage.js';
import { checkAchievements } from '../../domains/achievements/achievements.js';
import { calculateSessionLoad } from '../../domains/training/session/sessionLoad.js';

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

export interface SessionActions {
  handleToggleTraining: () => Promise<void>;
}

export function createSessionActions(
  set: (state: any) => void,
  get: () => any
): SessionActions {
  return {
    handleToggleTraining: async () => {
      const s = get();
      const key = `${s.todayISO}_${s.sessionPlan?.sport || s.sessionPlan?.sessionType || 'unknown'}`;
      const existing = s.sessions.find((sess: Session) => sess.key === key);
      let newSessions: Session[];
      if (existing && existing.completed) {
        await deleteSession(key);
        newSessions = s.sessions.filter((sess: Session) => sess.key !== key);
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
        const exerciseMap: Record<string, { plannedSets: number; sets: SetResult[] }> = {};
        for (const sr of s.pendingSetResults) {
          const name = sr.exerciseName || 'unknown';
          if (!exerciseMap[name]) exerciseMap[name] = { plannedSets: plannedSetsMap[name] || 0, sets: [] };
          exerciseMap[name].sets.push(sr);
        }
        const exerciseResults: ExerciseResult[] = Object.entries(exerciseMap).map(([exerciseName, data]) => {
          const completedSets = data.sets.filter((st: SetResult) => st.completed).length;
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
        await saveSession(session);
        newSessions = [...s.sessions.filter((sess: Session) => sess.key !== key), session];
        s.showToast('Тренировка сохранена');
      }
      const newAchievements = await checkAchievements(newSessions, s.checkins, s.trainDays, s.startDate);
      const derived = computeDerivedMemo(getDerivedParams(s, { sessions: newSessions }));
      const baseState = {
        sessions: newSessions, rpe: 5, sessionNote: '', durationMinutes: 45,
        pendingApreResults: [], pendingSetResults: [],
        postSessionFatigue: undefined as any, postSessionPain: undefined as any,
      };
      if (newAchievements.length > 0) {
        set({ ...baseState, ...derived, pendingAchievement: { key: newAchievements[0].key, name: newAchievements[0].name, tier: newAchievements[0].tier, icon: newAchievements[0].icon } });
      } else {
        set({ ...baseState, ...derived });
      }
    },
  };
}
