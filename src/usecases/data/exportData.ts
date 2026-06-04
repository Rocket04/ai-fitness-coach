import type { ToastType } from '../../shared/types.js';

interface ExportDataDeps {
  exportAllData: () => Promise<unknown>;
  showToast: (message: string, type?: ToastType) => void;
}

export async function exportData(
  deps: ExportDataDeps,
  todayISO: string,
  sessionCount: number,
  checkinCount: number,
): Promise<void> {
  try {
    const data = await deps.exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitness-export-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
    deps.showToast(`Экспортировано: ${sessionCount} тренировок, ${checkinCount} чек-инов`);
  } catch (err) {
    console.error('Export failed:', err);
    deps.showToast('Ошибка при экспорте данных', 'error');
  }
}
