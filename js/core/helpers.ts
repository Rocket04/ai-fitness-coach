// js/core/helpers.ts
// Чистые утилиты для работы с датами и форматированием

/**
 * Парсит ISO-строку "YYYY-MM-DD" в Date с полднём (12:00).
 */
export function parseLocalDate(str: string | null): Date | null {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/**
 * Форматирует Date в ISO-строку "YYYY-MM-DD".
 */
export function formatISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * Прибавляет дни к дате (возвращает новый экземпляр).
 */
export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * Возвращает понедельник недели, в которую входит date.
 */
export function mondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.getFullYear(), d.getMonth(), diff, 12, 0, 0, 0);
}

/**
 * Разница в неделях между start (включительно) и target.
 * Нумерация с 1 (первая неделя = 1).
 */
export function weekDiff(start: Date, target: Date): number {
  return Math.floor((mondayOfWeek(target).getTime() - mondayOfWeek(start).getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;
}

/**
 * Локализованная метка даты для отображения (например "пн, 6 янв.").
 */
export function dateLabel(date: Date): string {
  return date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * Ограничивает число в диапазоне [min, max].
 */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Безопасный JSON.parse с fallback-значением.
 */
export function safeJSONParse<T>(raw: unknown, fallback: T): T {
  try { return raw ? JSON.parse(String(raw)) : fallback; } catch { return fallback; }
}

/**
 * Generic localStorage getter with type safety and fallback.
 */
export function getFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Generic localStorage setter with error handling.
 */
export function setToStorage<T>(key: string, value: T): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore localStorage errors
  }
}
