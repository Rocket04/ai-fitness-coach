# Smart Fitness Coach — Architecture Document

*168 source files · TypeScript/React PWA · Fully client-side · No backend*

---

## 1. High-Level Overview

Smart Fitness Coach — это автономный прогрессивный веб-приложение (PWA), работающий полностью на стороне клиента. Нет сервера, нет API, нет аккаунтов. Все данные хранятся в IndexedDB браузера через Dexie.js.

### Стек

| Слой | Технология |
|---|---|
| UI | React 18 (lazy + Suspense), JSX/TSX mix |
| Состояние | Zustand (один монолитный стор) |
| Хранилище | Dexie.js → IndexedDB |
| Стили | CSS Modules + дизайн-токены |
| Интернационализация | i18next (RU/EN, частичная) |
| Тестирование | Vitest + React Testing Library |
| PWA | Service Worker (SW update detection) |
| Сборка | Vite (предположительно) |

### Режимы работы

Приложение запускается в одном из трёх режимов:

```
Новый пользователь → Гостевой режим (sessionStorage + demо-данные)
                         ↓ «Начать трекинг» + онбординг
Реальный режим (IndexedDB, постоянные данные)

Разработчик/демо → Демо-режим (отдельная DB: SmartFitnessCoachDemo)
```

---

## 2. Структура директорий

```
src/
├── app.tsx                    # Точка входа, навигация, модалы верхнего уровня
├── store/
│   ├── index.ts               # Монолитный Zustand стор (~1000 строк)
│   ├── computeDerived.ts      # Чистая функция всей производной логики
│   └── slices/
│       ├── dataSlice.ts       # sessions, checkins, флаги загрузки
│       ├── sessionSlice.ts    # Состояние формы тренировки
│       ├── checkinSlice.ts    # Состояние формы чек-ина
│       └── uiSlice.ts         # UI-состояние (табы, модалы)
├── data/
│   └── storage.ts             # Dexie wrapper: CRUD + demo DB + бэкапы
├── domains/
│   ├── training/
│   │   ├── apre/engine.js     # APRE движок (pure JS, не TS!)
│   │   ├── planning/          # Планирование тренировок
│   │   └── plans/             # 8 спортивных модулей
│   ├── recovery/
│   │   ├── recoveryScore.ts   # Recovery Score 0–100
│   │   ├── readiness.ts       # Зелёный/жёлтый/красный статус
│   │   └── advice.ts          # Рекомендации тренера
│   ├── analytics/             # Тренды, корреляции, предупреждения
│   ├── achievements/          # Система достижений
│   ├── checkin/               # Валидация чек-ина
│   ├── demo/                  # Генерация демо-данных
│   ├── import/                # CSV + JSON импорт/экспорт
│   ├── onboarding/            # localStorage флаги онбординга
│   ├── notifications/         # Push-уведомления
│   └── profile/               # База упражнений, реабилитация
├── ui/
│   ├── pages/                 # 13 страниц (TodayPage, LogPage, …)
│   └── components/            # ~30 компонентов
└── shared/
    ├── types.ts               # Все TypeScript типы
    ├── helpers.ts             # Утилиты дат
    ├── config/                # APRE таблицы, константы, тур
    ├── hooks/                 # useFitnessData, SW update, online
    └── i18n/                  # Локализация RU/EN
```

---

## 3. Компонентные взаимодействия

### Архитектурные слои

```
┌─────────────────────────────────────────────────────────┐
│                    UI Layer (React)                      │
│  TodayPage  LogPage  AnalyticsPage  ProfilePage  …      │
│           ↕ useAppStore()                               │
├─────────────────────────────────────────────────────────┤
│               Store Layer (Zustand)                      │
│  store/index.ts — оркестратор всех действий             │
│  computeDerived() — вся производная логика              │
├─────────────────────────────────────────────────────────┤
│              Domain Layer (pure functions)               │
│  recovery/  training/  analytics/  achievements/  …     │
├─────────────────────────────────────────────────────────┤
│               Data Layer (Dexie/IndexedDB)               │
│  storage.ts → FitnessAppDB / SmartFitnessCoachDemo      │
└─────────────────────────────────────────────────────────┘
```

### Zustand стор: слои внутри

`store/index.ts` собирает 5 слайсов и добавляет «оркестратор»:

```
useAppStore = {
  ...DataSlice        (sessions, checkins, dataLoaded, profileFields)
  ...SessionSlice     (rpe, durationMinutes, pendingSetResults, apreResults)
  ...CheckinSlice     (sleepHours, hrv, restHR, mood, energy, …)
  ...UiSlice          (activeTab, showSettings, toast, showReset, …)
  ...DemoSlice        (demoMode)
  ...DerivedState     (sessionPlan, recoveryScore, trendData*, …)
  + OrchestratorActions (initApp, handleSaveCheckin, handleToggleTraining, …)
}
```

### Навигация

Нет React Router. Таб-навигация через `activeTab: number` (0–4):

```
0 → TodayPage
1 → LogPage
2 → AnalyticsPage
3 → ProfilePage (или AchievementsPage если showAchievements=true)
4 → MethodologyPage
```

`BottomNav` рендерится только первые 4 пункта. `MethodologyPage` открывается изнутри `ProfilePage`.

---

## 4. Data Flow

### Жизненный цикл запуска

```
DOMContentLoaded
  └─ ReactDOM.createRoot().render(<App/>)
       └─ useEffect → initApp()
            ├─ Dexie.open()
            ├─ getAllSessions() + getAllCheckins() + getSettings()  ← Promise.all
            ├─ getCheckin(today) + getManualStatus(today) + getLatestTestResults()
            ├─ Determine mode: guestMode / realMode
            └─ computeDerived({ sessions, checkins, settings, … })
                 └─ set({ …allState, dataLoaded: true })
```

### Сохранение чек-ина

```
User fills form
  └─ handleSaveCheckin()
       ├─ Build Checkin object from store fields
       ├─ saveCheckin(checkin) → IndexedDB
       ├─ cancelDailyReminder()
       ├─ checkAchievements(sessions, newCheckins, …) → новые достижения?
       ├─ computeDerived({ …, checkins: newCheckins })
       └─ set({ checkins: newCheckins, ...derived, pendingAchievement? })
```

### Сохранение тренировки

```
User logs session
  └─ handleToggleTraining()
       ├─ Build Session object (key, rpe, duration, apreResults, exerciseResults)
       ├─ saveSession(session) → IndexedDB
       ├─ checkAchievements(newSessions, checkins, …)
       ├─ computeDerived({ sessions: newSessions, … })
       └─ set({ sessions: newSessions, ...derived, pendingAchievement? })
```

### computeDerived — что вычисляется каждый раз

```
computeDerived(params) → DerivedState

  Входные данные:
    sessions[], checkins[], startDate, trainDays, manualOverride,
    todayISO, checkinTier, selectedSports, weeklyTemplate,
    rehabIssues, profileLevel, profileGoals, profileEquipment

  Что вычисляется:
    ├─ calcReadiness(lastCheckin) → autoReadiness (green/yellow/red)
    ├─ calculateRecoveryScore(checkin, allCheckins, tier) → 0–100
    ├─ detectRecoveryDebt(last3Checkins) → boolean
    ├─ getCurrentPhaseAndWeek(startDate) → phase, weekInPhase, totalWeek
    ├─ calculateWeeklyCompletionRate(sessions) → adherenceMultiplier
    ├─ getAdaptedSessionForDate(today, …) → sessionPlan
    ├─ getAdaptedSessionForDate(tomorrow, …) → tomorrowPlan
    ├─ buildWeeklyPlanDays(monday, …) → WeeklyPlan
    ├─ getWeeklySummary / getMonthStats / getStreak
    ├─ getTrendData(7) + getTrendData(30)
    ├─ getRpeTrend(7) + getRpeTrend(30)
    ├─ getWeeklyAverages / detectNegativeTrends / getOvertrainingWarning
    └─ getAllCorrelations(checkins, tier)
```

**Важно:** `computeDerived` вызывается синхронно при каждом мутирующем действии. При 50+ сессиях и 60+ чек-инах это ~20 вычислений за один `set()`.

---

## 5. Ключевые алгоритмы

### Recovery Score (0–100)

Взвешенная z-score модель с тремя уровнями:

```
Full tier:   HRV×0.4 + Sleep×0.3 + RHR×0.1 + Subjective×0.2
Medium tier: Sleep×0.3 + RHR×0.3 + Subjective×0.4
Light tier:  Subjective×1.0

Baseline: скользящее среднее за 14 дней
Z-score → score [0..10] → финальный score = sum(component×weight)/weightSum×10
```

### APRE Engine

Autoregulatory Progressive Resistance Exercise (Mann et al., 2010):

```
Set 1: 50% RM (readonly)
Set 2: 75% RM (readonly)
Set 3: 100% RM → AMRAP → lookup table → set4Adjust
Set 4: RM + set4Adjust → AMRAP → lookup table → nextWeekRM

Протоколы: APRE_3 / APRE_6 / APRE_10
Единицы: кг (шаг 2.5) / lbs (шаг 5)
Recovery < 40% → уменьшение effectiveRM на 10% для текущей тренировки
```

### Training Planning

4-фазная периодизация (4-недельные циклы):

```
Week % 4:
  1–3 → фаза по циклу (base → build → peak → base → …)
  4   → deload (всегда)

WeeklyTemplate.days[DOW] → sport
SPORT_MODULES[sport].phases[phase](weekInPhase) → сессии
adaptExerciseForProfile(exercise, level, goals, equipment)
filterExercisesForRehab(exercises, rehabIssues) → финальный план
```

---

## 6. Дизайн-решения и их обоснование

### 6.1 Один Zustand стор вместо нескольких

**Зачем:** все derived-вычисления требуют одновременного доступа к `sessions`, `checkins`, профилю — держать это в одном месте удобно.
**Цена:** файл `store/index.ts` разросся до ~1000 строк, в нём смешаны оркестрация, персистенция и UI-состояние.

### 6.2 computeDerived как чистая функция

**Зачем:** единственный источник истины для всего производного состояния, легко тестировать.
**Цена:** пересчитывается при каждом `set()`, включая мелкие UI-события (изменение поля формы).

### 6.3 Dual IndexedDB (demo / real)

**Зачем:** демо не загрязняет реальные данные пользователя.
**Цена:** `_db()` функция + `_demoMode` флаг + глобальные переменные `_demoDb` — сложность, трудно тестировать.

### 6.4 Гостевой режим через sessionStorage

**Зачем:** позволить попробовать приложение без онбординга.
**Цена:** ручная синхронизация 3 ключей (`guest-sessions`, `guest-checkins`, `guest-settings`), сложная миграция в реальный IndexedDB, дублирование логики сохранения везде.

### 6.5 APRE engine в JavaScript (не TypeScript)

**Зачем:** предположительно исторический код, перенесённый из более раннего прототипа.
**Цена:** нет типов на границе TS/JS, импорты `annotateExercisesWithApre` возвращают `any`.

### 6.6 Таб-навигация через индекс

**Зачем:** простота, не нужен router.
**Цена:** нет deep-linking, кнопка «назад» браузера не работает, URL всегда `/`, история навигации не сохраняется.

---

## 7. Ограничения и технический долг

### Архитектурные

| Проблема | Влияние | Серьёзность |
|---|---|---|
| `computeDerived` пересчитывается на каждое изменение | Медленно на больших данных | 🔴 Высокая |
| `store/index.ts` ~1000 строк, всё в одном месте | Сложно поддерживать | 🟡 Средняя |
| Нет URL-роутинга | UX: «назад» не работает | 🟡 Средняя |
| APRE engine в `.js` без типов | Потенциальные баги, сложно рефакторить | 🟡 Средняя |
| Гостевой режим: 3 ключа в sessionStorage + ручная синхронизация | Хрупко, дублирование кода | 🟡 Средняя |
| `manualStatus` хранится в таблице `settings` как `status_YYYY-MM-DD` | Таблица настроек используется как operational storage | 🟡 Средняя |
| Смешанный JSX/TSX (большинство компонентов `.jsx`) | Нет типов в UI | 🟢 Низкая |

### Функциональные ограничения

- **Нет синхронизации между устройствами** — данные только в IndexedDB текущего браузера
- **Нет серверного бэкапа** — только JSON-экспорт вручную
- **i18n неполная** — часть строк захардкожена в JSX на русском (`Главное меню`, `Ошибка загрузки` и т.д.)
- **Нет PIN/пароля** — любой с доступом к браузеру видит данные
- **Demo DB не чистится после deactivate** — только `clear()`, сама БД остаётся в браузере

### Производительность

- `computeDerived` при 100+ checkins выполняет: 4 массовые фильтрации, несколько `sort()`, 2×`getTrendData`, `getAllCorrelations`, `buildWeeklyPlanDays` — всё синхронно
- `checkAchievements` при каждом сохранении читает все достижения из IndexedDB
- `getAllSessions()` + `getAllCheckins()` при каждом restore/import — полный scan без пагинации

---

## 8. Выявленные слабые стороны

### 1. Монстр-стор

`store/index.ts` нарушает принцип единственной ответственности. Он одновременно:
- оркестрирует бизнес-логику
- управляет персистенцией
- держит UI-состояние
- содержит guest-mode логику
- управляет demo-режимом

Любое изменение в одном домене требует понимания всего файла.

### 2. computeDerived без мемоизации

```typescript
// Вызывается при КАЖДОМ set():
const derived = computeDerived({ sessions, checkins, ... });
set({ someField: value, ...derived }); // ← 20+ функций пересчитываются
```

Изменение поля ввода (`rpe`, `sleepHours`) запускает полный пересчёт трендов, планов, корреляций. Это заметно при 50+ записях.

### 3. Отсутствие инвариантности типов на Storage-уровне

```typescript
// В storage.ts:
export async function getSettings() {
  // возвращает Record<string, unknown> — нет гарантий типов
  return { startDate: map.startDate ?? null, ... };
}

// В store/index.ts:
const settings = rawSettings as any; // ← as any!
const sd = (settings.startDate as string | null) || todayISO;
```

Если что-то поломается в IndexedDB — рантайм-ошибка, компилятор не предупредит.

### 4. Дублирование логики computeDerived

`computeDerived` вызывается с идентичными параметрами в ~15 местах в `store/index.ts`. Каждый обработчик вручную перечисляет все поля:

```typescript
const derived = computeDerived({
  sessions: s.sessions, checkins: s.checkins, startDate: s.startDate,
  _trainDays: s.trainDays, manualOverride: s.manualOverride,
  todayISO: s.todayISO, checkinTier: s.checkinTier,
  virtualTodayOffset: s.virtualTodayOffset, selectedSports: s.selectedSports,
  weeklyTemplate: s.weeklyTemplate, rehabIssues: s.rehabIssues,
  rehabExercises: s.rehabExercises, profileLevel: s.profileLevel,
  profileGoals: s.profileGoals, profileEquipment: s.profileEquipment,
});
```

Если добавить новое поле — нужно обновить все 15 мест. Это сделали не везде (часть вызовов не передаёт `virtualTodayOffset`, что даёт баг).

### 5. AchievementsPage вшит в логику рендеринга app.tsx

```typescript
// В app.tsx:
if (i === 3 && showAchievements) {
  return <AchievementsPage onBack={...} />;
}
```

Страница достижений не имеет своего места в навигации — она перекрывает ProfilePage по флагу. Это ломает концептуальную модель навигации.

### 6. Settings table как key-value blob

```
settings table:
  key: 'startDate'       value: '2025-01-15'
  key: 'trainDays'       value: '[1,2,3,4,5]'
  key: 'status_2025-06-01' value: '"green"'   ← operational data!
  key: 'status_2025-06-02' value: '"yellow"'
  ...
```

Таблица `settings` используется одновременно для конфигурации и для ежедневных operational данных. Grow со временем.

---

## 9. Предлагаемые улучшения

### Быстрые (без архитектурного переписывания)

**9.1 Вынести computeDerived-параметры в хелпер**
```typescript
function getDerivedParams(s: AppStore): ComputeDerivedParams {
  return {
    sessions: s.sessions, checkins: s.checkins, startDate: s.startDate,
    _trainDays: s.trainDays, manualOverride: s.manualOverride,
    todayISO: s.todayISO, checkinTier: s.checkinTier,
    virtualTodayOffset: s.virtualTodayOffset, selectedSports: s.selectedSports,
    weeklyTemplate: s.weeklyTemplate, rehabIssues: s.rehabIssues,
    rehabExercises: s.rehabExercises, profileLevel: s.profileLevel,
    profileGoals: s.profileGoals, profileEquipment: s.profileEquipment,
  };
}
// Использование везде: computeDerived(getDerivedParams(get()))
```

**9.2 Мемоизация computeDerived**
```typescript
// Только пересчитывать если изменились sessions/checkins/profile,
// но НЕ при изменении rpe/sleepHours/ui-полей
const derivedCache = { params: null, result: null };
function computeDerivedMemo(params) {
  if (shallowEqualArrays(params.sessions, derivedCache.params?.sessions) &&
      shallowEqualArrays(params.checkins, derivedCache.params?.checkins)) {
    return derivedCache.result;
  }
  derivedCache.result = computeDerived(params);
  derivedCache.params = params;
  return derivedCache.result;
}
```

**9.3 Перенести manualStatus в отдельную таблицу**
```typescript
db.version(4).stores({
  sessions: 'key, date, type',
  checkins: 'date',
  settings: 'key',
  achievements: '++id, achievementKey, earnedAt',
  backups: '++id, createdAt',
  dailyStatus: 'date', // ← новая таблица для manual overrides
});
```

**9.4 Перевести APRE engine на TypeScript**
Переименовать `engine.js` → `engine.ts`, добавить типы. Всё равно импортируется через TS-файлы — типы там уже есть в виде JSDoc, это ~2 часа работы.

**9.5 Добавить React Router (или хотя бы URL hash)**
```typescript
// Минимально: hash-навигация
window.location.hash = '#today' | '#log' | '#analytics' | '#profile';
// При загрузке читать hash → activeTab
```

**9.6 Разделить UI-строки от бизнес-строк в i18n**
Все хардкоженные русские строки в JSX вынести в `ru.json`. Тогда приложение реально готово к локализации.

### Средние улучшения

**9.7 Разбить store/index.ts**
- `store/orchestrator/checkinActions.ts` — handleSaveCheckin, setCheckinField
- `store/orchestrator/sessionActions.ts` — handleToggleTraining, setSessionField
- `store/orchestrator/settingsActions.ts` — handleSaveSettings, completeOnboarding
- `store/orchestrator/dataActions.ts` — handleExportData, handleImportData, confirmResetData
- `store/orchestrator/demoActions.ts` — activateDemoMode, deactivateDemoMode
- `store/guestMode.ts` — вся гостевая логика отдельно

**9.8 Typed Settings schema**
```typescript
interface AppSettings {
  startDate: string;
  trainDays: DayOfWeek[];
  checkinTier: CheckinTier;
  selectedGadgets: string[];
  selectedSports: Sport[];
  rehabIssues: RehabIssue[];
  rehabExercises: string[];
  level: FitnessLevel;
  goals: FitnessGoal[];
  equipment: Equipment;
  weeklyTemplate: WeeklyTemplate;
  virtualTodayOffset: number;
}

// Единая функция getTypedSettings(): Promise<AppSettings>
// Единая функция saveTypedSettings(partial: Partial<AppSettings>): Promise<void>
```

---

## 10. Кардинальное изменение: полный рефакторинг

### Диагноз

Текущий проект написан как «один большой файл состояния с обёрткой вокруг IndexedDB». Это работает, но с ростом функциональности становится всё тяжелее. Основные структурные проблемы:

1. **Нет чёткого разделения между «что хранить» и «что вычислять»** — computeDerived смешивает plan-generation, analytics, recovery — три независимых домена.

2. **Нет реактивного data-fetching** — при каждом действии вручную обновляется весь граф зависимостей.

3. **Навигация как целочисленный индекс** — fragile, не масштабируется.

4. **Guest mode как afterthought** — сложная параллельная реализация вместо единого пути.

### Предлагаемая архитектура v2

```
┌──────────────────────────────────────────────────────────────────┐
│                     React Router v6                               │
│  /today  /log  /analytics  /profile  /achievements  /settings    │
└──────────────────┬───────────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────────┐
│              TanStack Query (async server-state)                   │
│  useCheckins()  useSessions()  useSettings()  useProfile()        │
│  Кэш + инвалидация + background refetch                           │
└──────────────────┬───────────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────────┐
│           Zustand stores (синхронный UI-state только)             │
│  useCheckinFormStore()   → поля чек-ин формы                      │
│  useSessionFormStore()   → поля формы тренировки                  │
│  useUIStore()            → activeTab, modals, toast               │
└──────────────────┬───────────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────────┐
│          useMemo / useCallback для derived-вычислений             │
│  useRecovery(checkins) → score, readiness, advice                 │
│  useTrainingPlan(date, profile, sessions) → sessionPlan           │
│  useAnalytics(checkins, sessions) → trends, correlations          │
└──────────────────┬───────────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────────┐
│              IndexedDB (Dexie.js) — единая БД                    │
│  Без demo-режима через вторую БД → demo = флаг + seed-данные      │
└──────────────────────────────────────────────────────────────────┘
```

### Ключевые изменения

#### 1. Разбить computeDerived на 3 независимых хука

```typescript
// Пересчитывается только при изменении checkins
function useRecovery(checkins: Checkin[], tier: CheckinTier) {
  return useMemo(() => ({
    score: calculateRecoveryScore(checkins[0], checkins, tier),
    readiness: calcReadiness(checkins[0]),
    advice: getCoachAdvice(...),
  }), [checkins, tier]);
}

// Пересчитывается только при изменении sessions или профиля
function useTrainingPlan(date: string, sessions: Session[], profile: UserProfile) {
  return useMemo(() => ({
    sessionPlan: getAdaptedSessionForDate(date, ...),
    weeklyPlan: buildWeeklyPlanDays(...),
  }), [date, sessions, profile]);
}

// Пересчитывается только при изменении checkins/sessions
function useAnalytics(checkins: Checkin[], sessions: Session[]) {
  return useMemo(() => ({
    trends: getTrendData(checkins, 30),
    correlations: getAllCorrelations(checkins),
    warnings: detectNegativeTrends(...),
  }), [checkins, sessions]);
}
```

Вместо 20 пересчётов при изменении `rpe` — 0 пересчётов аналитики.

#### 2. Guest mode: убрать sessionStorage, использовать IndexedDB с флагом

```typescript
// Вместо 3 ключей в sessionStorage:
// Просто использовать ту же IndexedDB, но с флагом isGuest=true в настройках
// При конвертации: markOnboardingCompleted() + снять флаг
// Данные уже в правильном месте
```

#### 3. Полный TypeScript (мигрировать engine.js)

#### 4. Реальный роутер

```typescript
// App.tsx
<Routes>
  <Route path="/" element={<Navigate to="/today" />} />
  <Route path="/today" element={<TodayPage />} />
  <Route path="/log" element={<LogPage />} />
  <Route path="/analytics" element={<AnalyticsPage />} />
  <Route path="/profile" element={<ProfilePage />} />
  <Route path="/profile/achievements" element={<AchievementsPage />} />
  <Route path="/settings" element={<SettingsPage />} />
</Routes>
```

#### 5. Settings как typed schema (не key-value blob)

```typescript
// Одна строка в IndexedDB:
db.version(4).stores({ settings: 'id' }); // single row: id=1

async function getSettings(): Promise<AppSettings> {
  const row = await db.settings.get(1);
  return { ...DEFAULT_SETTINGS, ...row };
}
```

### Что оставить как есть

- **Dexie.js** — хорошо работает, покрыт тестами, не стоит менять
- **Recovery Score алгоритм** — продуманный, с z-score baseline, тесты есть
- **APRE engine логика** — корректная реализация Mann et al., только перевести в TS
- **Domain чистые функции** — хорошо изолированы, легко тестируются
- **Backup система** — полезна, работает корректно
- **CSS Modules + design-tokens** — хорошая система, последовательная
- **Структура тестов** — покрытие есть, vitest

### Оценка трудозатрат

| Изменение | Трудоёмкость | Приоритет |
|---|---|---|
| computeDerived хелпер (getDerivedParams) | 2 часа | 🔴 Сразу |
| Мемоизация derived (кэш по sessions+checkins) | 4 часа | 🔴 Сразу |
| engine.js → engine.ts | 3 часа | 🟡 Скоро |
| i18n полный перевод строк | 1 день | 🟡 Скоро |
| manualStatus → отдельная таблица | 2 часа | 🟡 Скоро |
| React Router добавить | 1 день | 🟡 Скоро |
| Разбить store/index.ts | 2–3 дня | 🟠 Средний |
| Guest mode через IndexedDB | 1 день | 🟠 Средний |
| Полный v2 (TanStack Query + хуки) | 2–3 недели | ⚪ Долгосрочно |

---

## 11. Вывод

Проект написан **не плохо** — есть тесты, есть домен-ориентированная структура, APRE движок правильный, Recovery Score алгоритм нетривиальный. Но есть **один системный паттерн**, который тормозит развитие: всё производное состояние собрано в одну синхронную функцию, которая пересчитывается при каждом чихе.

**Главное, что нужно сделать прямо сейчас:**
1. `getDerivedParams()` хелпер — убрать дублирование 15 копий
2. Мемоизация `computeDerived` по `sessions`/`checkins`
3. `engine.js` → TypeScript

Это дешёвые изменения с большим эффектом на поддерживаемость и производительность. Полный v2 нужен только если приложение будет расти до multi-user или синхронизации — пока этого нет, достаточно точечных улучшений.

---

*Сгенерировано: анализ 168 файлов, 1.1 MB исходного кода*
