import type {
  Session,
  Checkin,
  ManualStatus,
  WeeklyTemplate,
  FitnessLevel,
  FitnessGoal,
  Equipment,
  ToastType,
} from '../../shared/types.js';
import type { CheckinTier } from '../../domains/recovery/recoveryScore.js';
import type { ComputeDerivedParams, DerivedState } from '../../store/computeDerived.js';

interface ImportDataDeps {
  exportAllData: () => Promise<unknown>;
  importAllData: (data: unknown) => Promise<void>;
  getAllSessions: () => Promise<Session[]>;
  getAllCheckins: () => Promise<Checkin[]>;
  computeDerived: (params: ComputeDerivedParams) => DerivedState;
  showToast: (message: string, type?: ToastType) => void;
}

interface ImportDataState {
  sessions: Session[];
  checkins: Checkin[];
  startDate: string | null;
  trainDays: number[];
  manualOverride: ManualStatus;
  todayISO: string;
  checkinTier: CheckinTier;
  selectedSports: string[];
  weeklyTemplate: WeeklyTemplate;
  rehabIssues: string[];
  rehabExercises: string[];
  profileLevel: FitnessLevel;
  profileGoals: FitnessGoal[];
  profileEquipment: Equipment;
}

interface ImportDataResult {
  sessions: Session[];
  checkins: Checkin[];
  derived: DerivedState;
}

export async function importData(
  file: File,
  deps: ImportDataDeps,
  state: ImportDataState,
): Promise<ImportDataResult> {
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('Файл слишком большой (макс. 5 МБ)');
    if (!file.name.endsWith('.json') && file.type !== 'application/json') throw new Error('Ожидается файл JSON');

    const text = await file.text();
    if (!text.trim()) throw new Error('Файл пуст');

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Невалидный JSON: проверьте синтаксис файла');
    }

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Некорректный формат: ожидался объект с данными');
    }

    const obj = data as Record<string, unknown>;
    if (typeof obj.version === 'number' && obj.version > 3) {
      throw new Error(`Неподдерживаемая версия экспорта: ${obj.version}. Обновите приложение.`);
    }

    const hasExistingData = state.sessions.length > 0 || state.checkins.length > 0;
    if (hasExistingData) {
      try {
        const backup = await deps.exportAllData();
        const backupKey = `fitness-backup-before-import-${Date.now()}`;
        localStorage.setItem(backupKey, JSON.stringify(backup));
        const backupKeys = Object.keys(localStorage).filter(k => k.startsWith('fitness-backup-')).sort();
        while (backupKeys.length > 5) {
          const key = backupKeys.shift();
          if (key) localStorage.removeItem(key);
        }
      } catch (backupErr) {
        console.warn('Failed to create backup before import:', backupErr);
      }
    }

    await deps.importAllData(data);

    const [allSessions, allCheckins] = await Promise.all([
      deps.getAllSessions(),
      deps.getAllCheckins(),
    ]);

    const derived = deps.computeDerived({
      sessions: allSessions,
      checkins: allCheckins,
      startDate: state.startDate,
      _trainDays: state.trainDays,
      manualOverride: state.manualOverride,
      todayISO: state.todayISO,
      checkinTier: state.checkinTier,
      virtualTodayOffset: 0,
      selectedSports: state.selectedSports,
      weeklyTemplate: state.weeklyTemplate,
      rehabIssues: state.rehabIssues,
      rehabExercises: state.rehabExercises,
      profileLevel: state.profileLevel,
      profileGoals: state.profileGoals,
      profileEquipment: state.profileEquipment,
    });

    deps.showToast(`Данные импортированы: ${allSessions.length} тренировок, ${allCheckins.length} чек-инов`);

    return { sessions: allSessions, checkins: allCheckins, derived };
  } catch (err) {
    console.error('Import failed:', err);
    const msg = err instanceof Error ? err.message : 'Не удалось импортировать файл. Проверьте формат JSON.';
    deps.showToast(msg, 'error');
    throw err;
  }
}
