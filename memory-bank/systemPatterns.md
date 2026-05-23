# System Patterns

## Архитектурные слои

```
UI Layer       → React 18 + TypeScript + JSX
                js/ui/pages/*, js/ui/components/*
Store Layer    → Zustand (js/stores/useAppStore.ts + useCheckinStore.ts, useSessionStore.ts, useSettingsStore.ts, useTourStore.ts, useUIStore.ts)
                — единый источник правды
Domain Layer   → js/core/*.ts (чистые функции, без React/Dexie)
Storage Layer  → Dexie/IndexedDB (все данные локально)
```

## Ключевые паттерны

### 1. Store Pattern
`js/stores/useAppStore.ts` использует `computeDerived()` для пересчёта всех производных значений после каждой мутации. См. PROJECT_CONTEXT.md §4.

Дополнительные сторы:
- `useCheckinStore.ts` — состояние чекина (формы, валидация)
- `useSessionStore.ts` — состояние сессий (RPE, длительность, APRE-результаты)
- `useSettingsStore.ts` — настройки приложения
- `useTourStore.ts` — состояние гидр-тура
- `useUIStore.ts` — UI-состояния (модальные окна, loading)

### 2. Модульная структура
`js/core/` разделён на:
- `apre/engine.js` — логика APRE (applyApre, calcApreSets, calcNextWeekRM)
- `readiness.ts` — вычисление готовности
- `recoveryScore.ts` — Recovery Score алгоритм
- `planning.ts` — планирование тренировок
- `storage.ts` — Dexie CRUD операции
- `stats.ts` — статистика (getWeeklySummary, getMonthStats, getStreak)
- `analytics.ts` — аналитика и тренды
- `advice.ts` — AI-советы тренера
- `correlations.ts` — корреляционный анализ
- `sessionLoad.ts` — расчёт нагрузки
- `loadAdjustments.ts` — корректировки нагрузки
- `helpers.ts` — утилиты даты

### 3. Поток данных
Действие пользователя → store dispatch → Dexie persist → computeDerived → UI обновление

### 4. APRE-движок
Модуль `js/core/apre/engine.js` реализует:
- `calcApreSets` — генерация подходов по протоколу (3, 6, 10)
- `applyApre` — применение результатов AMRAP к следующей неделе
- `calcNextWeekRM` — расчёт нового RM на основе reps-in-reserve

### 5. i18n архитектура
- `js/i18n/index.ts` — конфигурация i18next с lazy loading
- `js/i18n/locales/ru.json` — русские переводы
- `js/i18n/locales/en.json` — английские переводы
- Поддержка: `ru` (fallback), `en`