// src/store/slices/dataActions.ts
// Data management: import/export, reset, backup/restore

import { computeDerivedMemo, clearDerivedCache } from '../derivedMemoization.js';
import type { ComputeDerivedParams } from '../computeDerived.js';
import { computeDerived } from '../computeDerived.js';
import {
  exportAllData, importAllData, getAllSessions, getAllCheckins,
  clearAllData, saveSettings, restoreFromBackup, saveCheckin,
} from '../../data/storage.js';
import { exportData } from '../../usecases/data/exportData.js';
import { importData } from '../../usecases/data/importData.js';
import { parseHealthSyncCSV } from '../../domains/import/csvParser.js';
import { mergeImportedBiometrics } from '../../domains/import/mergeImportedData.js';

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

export interface DataActions {
  handleExportData: () => Promise<void>;
  handleImportData: (file: File) => Promise<void>;
  handleImportHealthSyncCSV: (csvContent: string) => Promise<void>;
  handleResetAll: () => void;
  closeResetConfirm: () => void;
  confirmResetData: () => Promise<void>;
  handleRestoreBackup: (backupId: number) => Promise<void>;
}

export function createDataActions(
  set: (state: any) => void,
  get: () => any
): DataActions {
  return {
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
        clearDerivedCache();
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
  };
}
