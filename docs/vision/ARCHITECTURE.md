# Архитектура фитнес-трекера

> Документ создан на основе анализа `src/**` (32k строк, 100+ файлов).
> Приложение: PWA-фитнес-трекер с чекинами, адаптивным планом тренировок, APRE-авторегуляцией, аналитикой восстановления, достижениями, демо/гостевым режимом, импортом CSV/JSON и локализацией RU/EN.

---

## 1. High-level overview

### 1.1 Что это за продукт
Лёгкий мобильный трекер восстановления и тренировок. По чекинам (сон, ЧСС покоя, HRV, боль, настроение, стресс) считается **Recovery Score** и **readiness** (green/yellow/red), который через APRE-движок **модифицирует сегодняшнюю сессию** (объём, интенсивность, замены). Поддерживает несколько видов спорта, фазы base/build/peak/deload, реабилитационные протоколы, достижения и экспорт данных.

### 1.2 Технологический стек
| Слой | Технология | Зачем |
|---|---|---|
| UI | **React 18** + **TypeScript** + **Vite** | SPA, типизация |
| Стили | **CSS Modules** + дизайн-токены (`design-tokens.css`) | Mobile-first, dark theme |
| State | **Zustand** (slices) | Лёгкий, без бойлерплейта Redux |
| Persistence | **Dexie** (IndexedDB) | Локальное хранилище, быстрее localStorage |
| i18n | **react-i18next** | RU/EN |
| Icons | **lucide-react** | Дерево компонентов |
| PWA | Service Worker + manifest | Офлайн, обновления через `useServiceWorkerUpdate` |
| Тесты | **Vitest** + Testing Library | 50+ test-файлов |
| Стороннее | `@base-ui/react/dialog` (headless модалки) | Доступность из коробки |

### 1.3 Архитектурный стиль
**Слоёный, feature-sliced (FSD-подобный), но с отклонениями:**

```
┌──────────────────────────────────────────────────────────────┐
│                          app.tsx                             │  ← Bootstrap, layout, навигация
├──────────────────────────────────────────────────────────────┤
│  ui/pages/*      ui/components/*                             │  ← Презентация
│      ↑                                                     │
│  usecases/* (exportData, importData)                         │  ← Сценарии (1 use-case = 1 файл)
│      ↑                                                     │
│  store/index.ts  (Zustand: data+session+ui+checkin+demo+    │  ← Оркестратор + derived state
│                derived + orchestrator actions)               │
│      ↑                                                     │
│  domains/* (achievements, analytics, checkin, demo,         │  ← Чистые доменные функции
│            import, notifications, onboarding, profile,        │     (без побочных эффектов, где возможно)
│            recovery, training)                                │
│      ↑                                                     │
│  data/storage.ts (Dexie) + shared/* (types, helpers, i18n,   │  ← Доступ к данным, типы, утилиты
│  hooks, config/constants)                                     │
└──────────────────────────────────────────────────────────────┘
```

### 1.4 Сущности предметной области (минимум)
- **Checkin** — ежедневные биометрические показатели (13 полей)
- **Session** — запись тренировки (тип A/B/C/rest/morning/evening/mobility, RPE, длительность, результаты подходов/APRE, боли, заметки)
- **SessionPlan** — адаптированный план на дату (sport, exercises, mode: full/yellow/minimum/deload)
- **WeeklyTemplate** — скелет недели (7 дней → виды спорта или null)
- **ApreExerciseResult** — итог AMRAP-теста для расчёта RM на следующую неделю
- **UserAchievement** — открытые ачивки
- **ManualStatus** — ручной override readiness (4 состояния)

---

## 2. Component interactions

### 2.1 Главный контейнер — `app.tsx`
Это монолитный корень, в нём живёт:
- **BottomNav** (4 таба: Today / Log / Analytics / Profile)
- **Lazy-loaded pages** (через `React.lazy` + `Suspense` + `SkeletonCard`)
- **Глобальные UI**: `OnboardingWizard`, `GuidedTour`, `AchievementToast`, `UpdateBanner`, `OnlineStatus`, `Toast`, `Modal` (настройки, гостевой режим, подтверждения)
- **Эффекты**: `initApp()` на маунте, чек `isOnboardingCompleted` после загрузки, `showDailyReminder`/`showMondaySummary` по расписанию
- **Demo/Guest баннеры** через `React.createElement('div', ...)` (без JSX в этих местах — чтобы избежать перекомпиляции в dev)

### 2.2 Slices в `store/slices/`
Zustand-стор собирается из 5 «слайсов» + 1 оркестратора:

| Slice | Файл | Что хранит |
|---|---|---|
| **CheckinSlice** | `domains/checkin/checkinSlice.ts` | Поля формы чекина (weight, restHR, hrv, sleepHours, energy, mood, ...) |
| **SessionSlice** | `slices/sessionSlice.ts` | Поля формы сессии (rpe, durationMinutes, testPullUps, pendingApreResults, pendingSetResults) |
| **UiSlice** | `slices/uiSlice.ts` | `activeTab`, `showSettings`, модалки, `manualOverride`, `weeklyTemplate`, `toast` |
| **DataSlice** | `slices/dataSlice.ts` | `sessions`, `checkins`, `dataLoaded`, settings, `virtualTodayOffset`, `rehabIssues`, профиль |
| **DemoSlice** | `domains/demo/demoSlice.ts` | `demoMode`, `guestMode`, `showGuestModal` |
| **DerivedState** | `computeDerived.ts` | **Не slice, а чистая функция** — считает `recoveryScore`, `sessionPlan`, `trendData*`, `weeklyAverages`, `correlations` и т.п. |
| **OrchestratorActions** | inline в `store/index.ts` | Все действия: `initApp`, `handleSaveCheckin`, `handleToggleTraining`, `handleExportData`, `handleImportData`, `activateDemoMode`, `completeOnboarding`, ... |

### 2.3 Жизненный цикл одной операции (пример: сохранение чекина)
```
UI (CheckinForm.jsx) 
  └─→ useAppStore().handleSaveCheckin()
        ├─→ saveCheckin() в data/storage.ts (Dexie put)
        ├─→ cancelDailyReminder() (notifications)
        ├─→ checkAchievements() → getAllStreaks() → bulkAdd в Dexie
        ├─→ computeDerived()  ← ЧИСТАЯ, пересчитывает ВСЁ
        └─→ set({ checkins, ...derived, pendingAchievement? })
              ↓
        Zustand-подписчики перерисовываются (TodayPage, LogPage, AnalyticsPage)
```

### 2.4 Кто с кем взаимодействует
```
                    ┌─────────────────┐
                    │   app.tsx       │
                    └────────┬────────┘
                             │ useAppStore()
            ┌────────────────┼────────────────┐
            ▼                ▼                ▼
        TodayPage         LogPage         ProfilePage
            │                │                │
            └─ все читают готовый derived state ─┘
                             │
                             ▼
              ┌──────────────────────────┐
              │      useAppStore         │
              │  (Zustand + 5 slices)    │
              └────────────┬─────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
          computeDerived  orchestrator  Dexie
              │            actions     (storage.ts)
              ▼            │
        domains/* (чистые) │
        - recovery        │
        - analytics       │
        - training        │
        - achievements    │
              │
              ▼
        shared/types, helpers, constants, hooks
```

### 2.5 Lazy-loading и ErrorBoundary
- Страницы грузятся через `React.lazy` + `Suspense` + `SkeletonCard` (мобильный фолбэк)
- Каждая страница обёрнута в `ErrorBoundary` с кнопкой `RefreshCw` «Повторить»
- Skeleton показывается, пока `!dataLoaded` (во время `initApp()`)

### 2.6 Демо-режим: изоляция БД
`storage.ts` держит две Dexie-БД одновременно:
- **`FitnessAppDB`** — основная (пользовательские данные)
- **`SmartFitnessCoachDemo`** — демо

`getActiveDatabase()` возвращает ту, что активна. Состояние режима хранится в module-level переменной `_demoMode` + флаг в `localStorage`.

---

## 3. Data flow diagrams

### 3.1 Поток данных чекина → адаптация тренировки

```
┌──────────────┐
│  Пользователь│
└──────┬───────┘
       │ вводит sleep, HRV, боль, настроение
       ▼
┌──────────────────────────┐
│ CheckinForm.jsx (UI)     │
│ - локальный state,       │
│ - useAppStore() setters  │
└──────┬───────────────────┘
       │ handleSaveCheckin()
       ▼
┌──────────────────────────────────────┐
│ orchestrator (store/index.ts)        │
│  1. saveCheckin(checkin)             │
│  2. cancelDailyReminder()            │
│  3. checkAchievements()              │
│  4. computeDerived({...})            │
└──────┬───────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────┐
│ computeDerived (чистая функция)      │
│                                      │
│  recoveryScore  ← recoveryScore.ts   │
│  readiness      ← readiness.ts       │
│  recoveryDebt   ← readiness.ts       │
│  scoreLast30Avg                       │
│  phase/week     ← planning.ts        │
│  sessionPlan    ← planning.ts:       │
│     getAdaptedSessionForDate(         │
│       todayISO, sports,              │
│       startDate, template,           │
│       readiness, recoveryDebt,       │
│       totalWeek, multiplier,         │
│       lastApreSession,               │
│       rehabIssues, ...               │
│     ) → { session, modifications }   │
│  weeklyPlan     ← weeklyPlan.ts      │
│  trendData7/30  ← analytics.ts       │
│  rpeTrend       ← analytics.ts       │
│  weeklyAverages ← analytics.ts       │
│  trendWarnings  ← analytics.ts       │
│  overtrainingWarning                 │
│  correlations   ← correlations.ts    │
│  coachAdvice    ← advice.ts          │
│  streak         ← stats.ts           │
└──────┬───────────────────────────────┘
       │ set({ ...derived })
       ▼
┌──────────────────────────────────────┐
│ Zustand store (in-memory)            │
│ ↓ subscribers re-render              │
└──────┬───────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────┐
│ TodayPage (читает readiness,        │
│ sessionPlan, planModifications,     │
│ overtrainingWarning, streak)        │
│ → рендерит ring, exercises, advice  │
└──────────────────────────────────────┘
```

### 3.2 Импорт CSV (Health Sync)

```
FileReader(file.text())
   │
   ▼
parseHealthSyncCSV(text)
   │  - определяет разделитель (`,` / `;` / `\t`)
   │  - маппит заголовки (EN/RU/Huawei)
   │  - нормализует дату (ISO, DD.MM.YYYY, MM/DD/YYYY, YYYYMMDD, YYYY.MM.DD)
   │  - конвертирует sleep: минуты→часы, секунды→часы
   │  - агрегирует несколько записей за день
   ▼
mergeImportedBiometrics(records, existing)
   │  - для каждой даты: заполняет ТОЛЬКО пустые поля (не перезаписывает)
   │  - возвращает { checkins, updated, skipped, errors }
   ▼
для каждого checkin: saveCheckin() (Dexie put)
   │
   ▼
getAllCheckins + getAllSessions
   │
   ▼
computeDerived(...) → set({...})
   │
   ▼
UI обновляется: импортированные данные видны сразу
```

### 3.3 APRE — авто-прогрессия веса

```
Тренировка (WorkoutMode.jsx)
   │
   │ для упражнения с isApre=true:
   │ пользователь делает set3 AMRAP (фиксированный вес) → repsA
   │ пользователь делает set4 AMRAP (−10%)          → repsB
   │
   ▼
engine.js (computeNextRM(weight, repsA, repsB, protocol))
   │  - 6-point APRE: %1RM = (4 × repsA) / (40 + 2×repsB)
   │  - 3-point:      %1RM = 100 / (48.5 + 0.7×repsB)
   │  - nextRM = weight / (%1RM / 100)
   ▼
updateApreResult({ exerciseName, nextRM, lastSet3Reps, lastSet4Reps, ... })
   │  - в pendingApreResults
   ▼
handleToggleTraining() сохраняет session.apreResults[]
   │
   ▼
Следующий getSessionForDate → getLastSessionByType(sessions, sport)
   │  - берёт последний apreResult для этого упражнения
   │  - подставляет currentRM в шаблон плана
   ▼
Упражнение в следующей тренировке имеет обновлённый вес
```

### 3.4 Поток достижений
```
saveCheckin/saveSession
   │
   ▼
checkAchievements(sessions, checkins, trainDays, startDate)
   │
   │ getAllStreaks() ← checkin/training/green streaks
   │ ACHIEVEMENTS (конфиг) — каждая ачивка имеет test()
   │
   ▼
Для каждой незакрытой ачивки: test() === true?
   │ да → добавить в newAchievements
   ▼
saveUnlockedAchievements() → bulkAdd в Dexie
   │
   ▼
Возврат newAchievements → pendingAchievement → AchievementToast
```

### 3.5 Связь tiers
`tier` (light/medium/full) — выбирается на онбординге по гаджетам:
- `manual` → light (только субъективные поля)
- `smart_watch` → medium (+ ЧСС покоя)
- `hrv_monitor` → full (+ HRV)

`tier` влияет на:
- поля в Checkin (light без HRV)
- вес `recoveryScore` (recoveryScore.ts)
- список полей в форме

---

## 4. Design decisions and rationale

### 4.1 Почему Zustand, а не Redux
**Решение:** `useAppStore` через `create()` (Zustand v4).
**Аргументация:** проект маленький по логике (1 команда, 1 продакт), нужна минимум-бюрократия. Zustand даёт:
- прямые сеттеры в компонентах (`useAppStore(s => s.setRpe)(8)`)
- без `actions/reducers/constants`
- slices-pattern по файлам
- ~5 КБ на клиенте
**Компромисс:** нет middleware (devtools, persist), нет строгой типизации actions вне слайсов.

### 4.2 Почему Dexie (IndexedDB), а не localStorage
**Решение:** Dexie с 5 таблицами (`sessions`, `checkins`, `settings`, `achievements`, `backups`).
**Аргументация:** 
- Ожидается 1000+ записей чекинов/сессий за год — localStorage не справится (лимит 5–10 МБ, синхронный).
- Dexie даёт индексы (`date`, `type`), `bulkPut` (важно для импорта), транзакции.
- `bulkPut` в одной транзакции vs 60 отдельных `put` — реальная разница в перформансе при импорте.
**Компромисс:** API сложнее; `async/await` пронизывает код.

### 4.3 Почему `computeDerived` — чистая функция, а не подписки
**Решение:** после каждой мутации вызываем `computeDerived({...params})` и кладём результат в store.
**Аргументация:**
- Деривация сложная: readiness + recovery + план + тренды + корреляции — много перекрёстных зависимостей.
- Чистая функция детерминирована, легко тестируется (50+ unit-тестов на аналитику).
- Избегаем «реактивных гор» с `useMemo`/`useEffect`.
**Компромисс:** O(n) пересчёт всех производных даже на 1 чих. При 1000 чекинов это ~5 мс (терпимо).

### 4.4 Почему три вида персистентности (Dexie + localStorage + sessionStorage)
- **Dexie** — основные данные
- **localStorage** — мелкие настройки (`username`, `fitness-tracker-demo-mode`, `NOTIFY_ENABLED_KEY`, ручные бэкапы перед импортом)
- **sessionStorage** — гостевой режим (живёт до закрытия вкладки)
**Аргументация:** «гость» — это try-before-you-buy, его данные не должны остаться на устройстве.

### 4.5 Почему Slices + `create<T>((set, get) => ({...}))`
**Решение:** `create<AppStore>((set, get) => { const a = createCheckinSlice(set, get); ...; return { ...a, ...b, ..., ...initialDerived, initApp, ... } })`
**Аргументация:** логическое разделение без жёсткой модульности. `set` — общий мутатор.
**Компромисс:** при росте становится тесно — все действия видят `get()`.

### 4.6 Почему APRE, а не фиксированная прогрессия
**Решение:** встроенный 3/6/10-point APRE engine (`training/apre/engine.js`).
**Аргументация:** APRE — доказательный метод (Mann et al., 2010), адаптирует вес по реальной производительности, а не по % от недели. Учитывает calisthenics (уровни 1–5 + weight-based).

### 4.7 Почему readiness влияет на план
**Решение:** `applyReadinessToSession(session, readiness, recoveryDebt, week, ...)` — добавляет `mode: 'yellow' | 'minimum' | 'deload'`, модификации подходов.
**Аргументация:** это и есть УТП продукта — не просто «трекер», а «адаптивный тренер». Зелёный = full, жёлтый = -1 подход, красный = minimum, deload = режим разгрузки.

### 4.8 Почему Web-App only, не нативная
**Решение:** PWA с Service Worker, без React Native/Capacitor.
**Аргументация:** (1) один код для всех платформ; (2) Health Connect / Apple Health доступны через приложения-мосты (Health Sync, Garmin Connect), которые умеют экспортировать CSV; (3) автор фокусируется на логике, а не на UI-обёртке.

### 4.9 Почему i18n через i18next, а не просто два словаря
**Решение:** `useTranslation()`, ключи `nav.today`, `profile.rehab.hips`, ...
**Аргументация:** 2 языка × 100+ ключей, нужно избегать хардкода «Да/Нет», упростить перевод контрибьюторов.

### 4.10 Почему dev-tools скрыты за 7-тапом
**Решение:** `handleVersionTap` — 7 нажатий по версии открывают Demo, Date Offset, Profile.
**Аргументация:** пользователю не нужны эти ручки, но они нужны для отладки/QA/демо-показа.

---

## 5. System constraints and limitations

### 5.1 Технические ограничения
| # | Ограничение | Где болит |
|---|---|---|
| C1 | **localStorage лимит 5–10 МБ** — бэкапы перед импортом кладутся туда целиком | `importData.ts:24`, `activateDemoMode` |
| C2 | **IndexedDB не индексируется по composite keys** — поиск «последний apreResult для exerciseName» через `.find()` (O(n)) | `getLastSessionByType` |
| C3 | **Нет синхронизации между устройствами** — данные только локально | весь data-слой |
| C4 | **Service Worker только для офлайна и обновлений** — нет push-уведомлений на сервере | `useServiceWorkerUpdate` |
| C5 | **`computeDerived` пересчитывает ВСЁ на каждое изменение** | каждый action |
| C6 | **Тесты в Vitest + jsdom** — реальный Dexie замокан, тесты не проверяют миграции | `data/tests/storage.test.ts` |
| C7 | **Нет CI в репо** (по составу файлов) | — |
| C8 | **TypeScript 5, но много `as any` кастов** | `store/index.ts` (например, `(settings as any).virtualTodayOffset`) |
| C9 | **2 формы в разных языках (ru, en)** — нет автоматической генерации | `shared/i18n/locales/{en,ru}.json` |
| C10 | **MAX бэкапов = 10, MAX ручных = 5** | `BACKUP_RETENTION`, `importData` |

### 5.2 Функциональные ограничения
| # | Ограничение | Что нельзя |
|---|---|---|
| F1 | **Только 8 видов спорта в планах** (running, strength, cycling, mobility, swimming, calisthenics, yoga, stretching, walking) | Добавить бокс/скалолазание = новый файл в `training/plans/` |
| F2 | **Фазы фиксированы 4-недельным циклом** | Нельзя задать кастомный мезоцикл |
| F3 | **APRE только для силовых/calisthenics** | Не работает для бега/плавания |
| F4 | **Нет мульти-юзерного режима** | Один профиль = одна БД |
| F5 | **Гостевой режим стирает данные при выходе** | Не сохраняется «превью» |
| F6 | **Импорт CSV поддерживает только 3 поля** (sleep, RHR, HRV) | Pain/stress/mood — нет |
| F7 | **«Скоро» в Profile → 'profile.integration.comingSoon'** | Garmin/Apple Health/Google Fit не работают |
| F8 | **5-шаговый OnboardingWizard** — нет возможности пропустить и потом вернуться | Только «с начала» |
| F9 | **Нет undo для удаления сессии** | Восстановление только из бэкапа |
| F10 | **PDF/печать отчётов** — нет | Аналитика только в UI |

### 5.3 Проблемы качества (по коду)
- `AchievementsPage.css` существует, а `AchievementsPage.jsx` НЕ существует (комментарий: «Orphaned: page does not exist yet»). Это мёртвый код.
- `getCheckin(todayISO)` дублируется по `getAllCheckins().find(...)` — потенциальная рассинхронизация.
- `manualOverride` хранится в settings с префиксом `status_${date}` — строка-ключ, легко ошибиться.
- `weeklyTemplate` дефолтится в 2 местах: `uiSlice.ts` и `createDataSlice` → риск рассинхрона.
- `Demo` и `Guest` — два разных режима, реализованы по-разному: demoDexie vs sessionStorage. Логика «как вернуться в обычный режим» не очевидна.
- `void _trainDays` — параметр принимается, но игнорируется (warning комплиятора подавлен).

---

## 6. Suggested improvements (постепенные)

### 6.1 Быстрые победы (1–2 дня)
1. **Удалить `AchievementsPage.css`** — мёртвый код, не вводит в заблуждение.
2. **Слить `uiSlice` дефолты** в одно место (например, константы в `shared/config`), устранить дублирование.
3. **Поправить типы**: заменить `as any` касты в `store/index.ts` на `as Settings | null` или распарсить заранее.
4. **Добавить ESLint-правило** `@typescript-eslint/no-explicit-any` (если ещё не включено).
5. **`getLastSessionByType`** — добавить индекс `[sport+date]` или хотя бы кэш `Map<sport, Session>`.

### 6.2 Среднесрочно (1–2 недели)
6. **Web Worker для `computeDerived`** — UI не блокируется при больших данных (1000+ чек-инов).
7. **Селекторы Zustand с шallow-сравнением** — уменьшить ре-рендеры TodayPage, когда меняется не то поле.
8. **Persist store в IndexedDB** через `zustand/middleware` (или минимальный сериализатор) — для быстрого первого рендера пока грузится Dexie.
9. **Schema migrations для Dexie** — `db.version(4)` с апгрейдом для будущих полей `Session.postSessionFatigue` (уже добавлено, но миграции нет).
10. **CI**: GitHub Actions — `pnpm vitest run && pnpm tsc --noEmit && pnpm vite build`.
11. **E2E тесты** на Playwright (3-5 ключевых сценариев: онбординг → чекин → тренировка → достижение).
12. **Виртуализация списков** в LogPage/AnalyticsPage (если >500 записей).
13. **Расширить CSV-импорт** — добавить weight, bodyFat, muscleSoreness.

### 6.3 Долгосрочно (1–3 месяца)
14. **Backend sync** — опциональный облачный бэкап (Firebase / Supabase / собственный Go-сервис).
15. **Web Bluetooth / WebHID** для прямого чтения пульсометров (минуя Health Connect).
16. **Workbox** вместо самописного SW — нормальный precache, background sync.
17. **i18n Crowdin/POEditor** workflow — публикация словарей для волонтеров.
18. **A/B-тесты для формул readiness** — собрать анонимные метрики и подобрать коэффициенты.
19. **Accessibility audit** (axe-core) — `Modal.tsx` уже хорош, но `WorkoutMode.module.css` ещё проверять.
20. **Tauri/Capacitor-обёртка** — если нужны нативные фичи (HealthKit, Widget).

---

## 7. Weaknesses (честный разбор)

### 7.1 Архитектурные слабости
1. **`computeDerived` — God function**. Принимает 12 параметров, возвращает 30+ полей, дёргает 9 доменных модулей. Любое изменение в одном домене может сломать derivation chain. Тестируется хорошо, но сопровождать тяжело.
2. **Сторы свалены в один `create<AppStore>`**. `checkin/session/ui/data/demo` слайсы + derived + orchestrator = ~800 строк в одном `store/index.ts`. Если бы был `createCheckinStore` / `createSessionStore` отдельными Zustand-сторами с подписками, разделение было бы явнее.
3. **Domain-модули не полностью pure** — некоторые (achievements, demo) вызывают `getActiveDatabase()` напрямую, что не позволяет их тестировать в полной изоляции (хотя мокается в тестах).
4. **`_trainDays` принимается и игнорируется** — лишний параметр, который создаёт иллюзию, что-то делает.
5. **Гостевой и демо-режим — разные паттерны**. Гость: sessionStorage + ручное копирование в Dexie. Демо: отдельная Dexie-БД + module-state. Логика `showGuestModal`, `guestMode` живёт отдельно от `demoMode`. Это сбивает с толку.
6. **`Settings` интерфейс** в `shared/types.ts` (плоский) vs в storage (key-value с JSON.stringify) — два представления одного. Любое новое поле = правки в обоих.
7. **Нет единого слоя ошибок**. Где-то `console.error + showToast`, где-то throw, где-то тихо проглатывается (`catch { /* ignore */ }` в `getGuestSessions`).
8. **Демо-данные зашиты в `demoData.ts`** — генерируются программно. Это плюс (живые данные), но нет возможности загрузить свой демо-сценарий.

### 7.2 UX-слабости
9. **«Coming soon» в Profile** — три интеграции (Garmin/Apple/Google Fit), которые не работают. Это вводит в заблуждение.
10. **Нет «назад» из AchievementsPage** (она открывается как модалка, но не имеет явной кнопки back).
11. **`OnboardingWizard`** — нельзя прервать и продолжить завтра.
12. **WorkoutMode** — нет подтверждения «выхода без сохранения» при случайном нажатии back.
13. **CSV-импорт: 5 МБ лимит** без понятной обратной связи, что делать с большим файлом.

### 7.3 Качество кода
14. **Смешение `.ts` и `.jsx`**. Многие компоненты в `.jsx` без типизации, при этом есть `css-modules.d.ts`. Половина проекта — статически типизирована, половина — нет. Это усложняет рефакторинг.
15. **`as any` в `store/index.ts`** минимум 8 раз.
16. **`void _trainDays`** — код-сюрприз.
17. **`_demoMode` и `_demoDb` — module-level mutable state**. Любой сброс сбрасывает ссылку — рискованно при hot-reload и в тестах.
18. **`.jsx` файлы импортируют `.ts` через `.js`** (Vite/TS-конвенция), но не все IDE это понимают одинаково.
19. **Inline styles в JSX** в десятках мест (`style={{ display: 'flex', gap: '4px' }}`). Трудно поддерживать, конфликтует с дизайн-токенами.
20. **Дублирование форматов дат** — `formatISO(today)` живёт в 5 файлах.
21. **Magic-числа**: `BACKUP_RETENTION = 10`, `setInterval(2000)` для тоста, `streak / 7` для бонуса — без выноса в константы.

### 7.4 Тестовые слабости
22. **Тесты на структуру, а не на поведение**. Много `it('stores X in Y')` — это test-implementation, а не test-contract.
23. **Нет property-based тестов** (fast-check) для формул readiness, recovery, APRE.
24. **Нет snapshot-тестов** для графиков (TrendChart, HeatmapGrid).
25. **Моки Dexie не покрывают миграции** (db.version(3) никогда не вызывается в тестах).
26. **`useAppStore` тесты** проверяют только, что `set/updateApreResult` работают, но не реальные сценарии «пользователь прошёл онбординг → видит TodayPage».

### 7.5 Продуктовые слабости
27. **Нет объяснения, что такое Recovery Score и APRE** для нового пользователя. Tooltip есть, но он скрыт в `HelpIcon.jsx` (надо проверить, активен ли).
28. **Streak — счётчик дней подряд чекинов**, но не учитывает «пропуск одного дня» (как Duolingo).
29. **Нет социального слоя** — пользователь один, не с кем сравнить (но это может быть и плюсом — приватность).
30. **Нет модели подписки** — приложение бесплатно, нет понимания, как монетизировать.

---

## 8. Radical change — пересборка с нуля (если бы начинал заново)

> **Мой честный вердикт:** текущий код — рабочий MVP, но написан «в режиме накопления фич» без рефакторинг-пауз. Это нормально для прототипа. **Переписывать с нуля НЕ нужно**, если цель — выпустить v1.0. Нужно провести 2–3 недели **структурного рефакторинга** (см. п. 8.4). Полная пересборка оправдана только при изменении продукта (см. 8.1).

### 8.1 Если менять цели продукта
**Сейчас это «умный тренер для себя».** Если хочется реальной ценности, нужно выбрать **одну** из гипотез и сфокусироваться:

| Гипотеза | Что строить | Почему |
|---|---|---|
| **A. Rehub Companion** | Только реабилитация (шейный/поясничный/колени) | Рынок $15B+; 80% людей имеют проблемы; чёткие протоколы (Mckenzie, Stuart McGill); меньше конкуренции |
| **B. Adaptive Strength** | Силовая для среднего уровня, APRE+линейная прогрессия, без бега/плавания | Конкретная ниша; интеграция с whoop/garmin уже есть как источник HRV |
| **C. Recovery Coach (Whoop-like)** | Только Recovery, Strain, Sleep — без тренировок | Если не хочется изобретать тренер-план, а только «зеркало» состояния |
| **D. Habit + Light Recovery** | «Чек-ин каждый день» + 3-минутные подсказки | Более низкий порог входа, больше retention |

**Рекомендую: B (Adaptive Strength).** Это самое готовое в коде — APRE engine, силовые планы, ExerciseConfigModal, calisthenics. Бег/плавание можно выпилить, фокус на 1-2 спорта = резкий рост качества.

### 8.2 Цели для пересборки (B — Adaptive Strength)
1. **Один спорт по умолчанию** — пользователь выбирает «силовая / calisthenics / гибрид».
2. **APRE-first experience** — каждый подход в UI = AMRAP-напоминание, расчёт RM идёт фоном, а пользователь видит «следующая неделя: жим 65 кг».
3. **Recovery Score как input, не как feature** — одна большая цифра на главном экране + одно действие («тренироваться / отдыхать / облегчённо»).
4. **Источник HRV** — Garmin/Apple Health через Health Connect, НЕ ручной ввод (это уже мокается).
5. **Социальная петля (опц.)** — 1-2 друга с тем же протоколом, без ленты, только streak-snapshots.

### 8.3 Принципы пересборки
1. **Pure core, thin shell** — все расчёты (recovery, APRE, planning) в pure-модулях без зависимостей от React/Dexie. Сейчас они почти такие, но `getActiveDatabase()` протекает в domains.
2. **Repository pattern** — `data/storage.ts` — единственная точка входа к Dexie. Сейчас домены дёргают его напрямую.
3. **Event-sourcing lite** — все мутации через `applyEvent(state, event)`. Легко откатывать, тестировать, синхронизировать.
4. **Type-safe всё** — никаких `.jsx`. Все компоненты в `.tsx`. Никаких `as any` (strict mode + noUncheckedIndexedAccess).
5. **Один источник правды для derived** — вынести в `core/derive.ts` с явным `DeriveInput` и `DeriveOutput` zod-схемами. Сейчас типы живут в 4 местах.
6. **Feature flags** — каждая новая фича (achievements, correlations, demo) под флагом, не в core-сборке.
7. **Bundle-budget** — максимум 250 КБ JS на main page, разделённый код по роутам (есть, но без лимита).
8. **Server-side optional** — оставить PWA-first, но вынести `sync` в отдельный модуль с чётким API.

### 8.4 Что бы я НЕ переписывал, а отрефакторил (план на 2–3 недели)
| # | Действие | Файл/область | Время |
|---|---|---|---|
| 1 | Удалить `AchievementsPage.css` (мёртвый) | `ui/pages/AchievementsPage.css` | 5 мин |
| 2 | Заменить `as any` в `store/index.ts` на типизированные помощники | `store/index.ts` | 3 ч |
| 3 | Ввести `core/derive.ts` — перенести `computeDerived` из `store/computeDerived.ts`, сделать `zod`-валидируемый вход | новый файл + перенос | 4 ч |
| 4 | Заменить module-level `_demoMode` на Zustand-store-расширение | `data/storage.ts` | 4 ч |
| 5 | Слить дефолты `weeklyTemplate` в `shared/config/constants.ts` | `uiSlice.ts`, `dataSlice.ts` | 1 ч |
| 6 | Объединить `guestMode` и `demoMode` в один enum `AppMode` | `store/slices/*` | 6 ч |
| 7 | Repository pattern для Dexie — скрыть `Dexie.Table` за `SessionsRepo`, `CheckinsRepo` | новый `data/repos/*` | 6 ч |
| 8 | Миграция Dexie v3 → v4 (добавить `testResults?` индекс) | `data/storage.ts` | 2 ч |
| 9 | Vitest + fast-check для APRE engine | `domains/training/apre/engine.test.ts` | 3 ч |
| 10 | Playwright E2E: онбординг → чекин → тренировка → ачивка | `e2e/` | 1 день |
| 11 | CI: lint + typecheck + test + build | `.github/workflows/ci.yml` | 2 ч |
| 12 | Bundle-analyzer, лимиты на размер | `vite.config.ts` | 2 ч |

**После этого код станет**:
- Тип-безопасный на 100% (`tsc --noEmit` чисто)
- С E2E-тестами (3 ключевых сценария)
- С feature-flags для экспериментов
- С backend-готовой абстракцией (через `SyncAdapter` интерфейс)
- Без мёртвого кода

### 8.5 Что точно НЕ делать (anti-recommendations)
- ❌ **«Переписать с нуля на Next.js»** — продукт не требует SSR/SSG, лишний слой.
- ❌ **«Переехать на Redux Toolkit»** — Zustand справляется; переезд даст +1 неделю, 0 ценности.
- ❌ **«Перейти на React Native»** — пользователь пока мобильный-web, RN дороже в 5–10x.
- ❌ **«Добавить AI-чат-тренера»** — это feature-creep, отвлекает от core (адаптивная нагрузка).
- ❌ **«Перенести на TypeScript ORM типа Prisma»** — Dexie уже абстрагирован, лишний слой.
- ❌ **«Разделить на микрофронтенды»** — один разработчик, нет смысла.

### 8.6 Где реальная ценность для пользователя (и что не кодится)
1. **Контент планов** — для каждой спортивной версии есть шаблоны на 12+ недель. Сейчас в коде только `base/build/peak/deload × 4 недели`. Чтобы реально помогать — нужно 3 цикла по 12 недель (36 сессий на sport) = расширение контента.
2. **Coaching-качество формул** — readiness, recovery, APRE — научно-обоснованные, но коэффициенты взяты «из среднего по палате». Калибровка на 50+ реальных пользователях = то, что сделает продукт лучше, чем переписывание кода.
3. **Минимальный онбординг** — сейчас 5 шагов. Если сократить до 1 шага («выбери спорт и нажми старт»), конверсия в первый чекин вырастет в разы.
4. **Возврат после 3+ дней пропуска** — сейчас это просто «streak сбросился». Нужен мягкий re-entry («ты пропустил 3 дня, сегодня — облегчённая»).

---

## Приложение А. Карта файлов по доменам

```
src/
├── app.tsx                          ← Bootstrap, layout, navigation
├── css/                             ← design-tokens.css, styles.css
├── data/
│   ├── storage.ts                   ← Dexie: sessions, checkins, settings, achievements, backups, demo
│   └── tests/                       ← 2 тест-файла
├── domains/
│   ├── achievements/                ← ACHIEVEMENTS config + checkAchievements() + getUnlockedAchievements()
│   ├── analytics/                   ← analytics.ts, correlations.ts, stats.ts, streak.ts, weekReview.ts
│   ├── checkin/                     ← checkinSlice.ts + validation.ts
│   ├── demo/                        ← demoData.ts, demoSlice.ts
│   ├── import/                      ← csvParser, importSchemas, mergeImportedData
│   ├── notifications/               ← showDailyReminder, NOTIFY_ENABLED_KEY
│   ├── onboarding/                  ← OnboardingWizard state, markOnboardingCompleted
│   ├── profile/                     ← exerciseDatabase, rehabProtocol
│   ├── recovery/                    ← advice, readiness, recoveryScore
│   └── training/
│       ├── apre/engine.js           ← 3/6/10-point APRE
│       ├── calisthenicsOnboarding.ts
│       ├── planning/                ← planning, weeklyPlan, loadAdjustments, exercisePool, completionRate
│       ├── plans/                   ← running, strength, calisthenics, cycling, ...
│       ├── session/sessionLoad.ts
│       └── tests/                   ← 8 test-файлов
├── shared/
│   ├── config/                      ← constants.js, achievements.js, tour-steps.js
│   ├── helpers.ts                   ← parseLocalDate, formatISO, addDays, mondayOfWeek
│   ├── hooks/                       ← useFitnessData, useOnlineStatus, useServiceWorkerUpdate
│   ├── i18n/                        ← index.ts + locales/{en,ru}.json
│   ├── types.ts                     ← 250+ строк типов
│   └── tests/
├── store/
│   ├── index.ts                     ← useAppStore (Zustand)
│   ├── computeDerived.ts            ← 270 строк derived state
│   └── slices/                      ← dataSlice, sessionSlice, uiSlice
├── ui/
│   ├── components/                  ← 30+ переиспользуемых компонентов
│   └── pages/                       ← 5 lazy-loaded страниц
└── usecases/
    └── data/                        ← exportData, importData (use-cases)
```

## Приложение Б. Ключевые метрики для трекинга
- `dataLoaded: true` после `initApp()` — точка, после которой можно рендерить страницы.
- `recoveryScore` (0–100) — главная метрика продукта.
- `morningDone / eveningDone / trainingDone` — флаги «сегодня закрыто».
- `streak` — последовательные дни с чекином.
- `pendingAchievement` — если не null, показываем тост.

## Приложение В. Что НЕ входит в этот обзор
- Конкретные численные формулы readiness/recovery/APRE (вынес в отдельный документ по запросу).
- Содержимое `shared/config/achievements.js` (список ачивок) — не показано в выборке.
- `domains/training/plans/*.ts` (8 файлов шаблонов) — генерируются программно, но содержимое не в фокусе архитектуры.
- PWA-манифест, иконки, цвета темы — UI-уровень.

---

*Документ описывает архитектуру по состоянию на `src/` из packed-репрезентации (32k строк). Реальный код может отличаться в деталях.*
