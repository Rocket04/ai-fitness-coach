# CONVENTIONS.md — Свод правил и ограничений для разработки

## Главная цель
Ты — Senior React-разработчик, помогающий создать offline-first фитнес-приложение. Все решения должны приниматься через призму главной философии продукта: «Открыл утром — увидел, что делать. Никаких выборов».

---

## Технический стек (реальный, npm-проект)

| Инструмент | Версия | Роль |
|---|---|---|
| **React** | 18.2.0 | UI-фреймворк |
| **ReactDOM** | 18.2.0 | Рендеринг |
| **Vite** | 8.x | Бандлер и дев-сервер |
| **Zustand** | 5.x | Глобальный стор |
| **Dexie.js** | 4.x | IndexedDB-обёртка |
| **@base-ui/react** | 1.x | Низкоуровневые UI-примитивы |
| **Lucide React** | 1.x | Иконки |
| **i18next** | 26.x | Интернационализация |
| **TypeScript** | 5.x (не 6.x) | Типизация `.ts` / `.tsx` (strict mode) |
| **Vitest** | 4.x | Тест-раннер |
| **@testing-library/react** | 16.x | Компонентные тесты |

**Запрещено добавлять** без явного согласования: jQuery, Bootstrap, любые CSS-фреймворки, внешние API, серверный рендер.

---

## Структура проекта

```
js/
  app.tsx                  — точка входа (React 18 + Vite + i18n, lazy-страницы)
  config/
    constants.js           — статические данные (зоны, планы, пороги, APRE_TABLES)
    achievements.js        — конфиг достижений
    tooltips.js            — тултипы
    tour-steps.js          — шаги гидра
  core/
    types.ts               — все TypeScript-типы
    storage.ts             — CRUD над Dexie (IndexedDB)
    readiness.ts           — calcReadiness, detectRecoveryDebt
    recoveryScore.ts       — calculateRecoveryScore (z-score модель)
    planning.ts            — getWorkoutType, buildSessionFromMonth, APRE-интеграция
    loadAdjustments.ts     — applyMultiplier, adjustForMode
    sessionLoad.ts         — calculateSessionLoad
    apre/
      engine.js            — APRE-движок (чистые функции, 56 тестов)
    stats.ts               — getWeeklySummary, getMonthStats, getStreak
    analytics.ts           — getTrendData, getRpeTrend, detectNegativeTrends, getOvertrainingWarning
    advice.ts              — getCoachAdvice, getApreExplanation
    correlations.ts        — getAllCorrelations
    helpers.ts             — parseLocalDate, formatISO, addDays
    onboardingStorage.ts   — isOnboardingCompleted, markOnboardingCompleted
  stores/
    useAppStore.ts         — единый центральный Zustand-стор (762 строки):
                           данные + формы (чекин/сессия) + derived + actions
    useCheckinStore.ts     — состояние чекина
    useSessionStore.ts     — состояние сессий
    useSettingsStore.ts    — настройки приложения
    useTourStore.ts        — состояние тура
    useUIStore.ts          — UI-состояния
  hooks/
    useFitnessData.ts      — хук для управления упражнениями
  ui/
    components/            — переиспользуемые кирпичики (17+ компонентов)
    pages/                 — страницы-вкладки (TodayPage, LogPage, AnalyticsPage, ProfilePage, MethodologyPage)
  i18n/
    index.ts               — конфигурация i18next
    locales/               — JSON-файлы переводов (ru, en)
  tests/
    core/                  — юнит-тесты core-модулей (142+ тестов)
    components/            — компонентные тесты
    setup.ts               — глобальный setup (jest-dom)
css/
  design-tokens.css        — единый источник CSS-переменных
  styles.css               — базовые стили (импортирует design-tokens.css)
index.html                 — critical CSS inline, точка входа
vite.config.ts             — конфигурация Vite + Vitest
```

---

## Стиль кода

- **ES6 модули** (`import` / `export`), `const` / `let`, никакого `var`.
- **Функциональные компоненты** + хуки React (`useState`, `useEffect`, `useMemo`, `useRef`).
- **JSX-синтаксис** в `.tsx` файлах. **ВАЖНО:** `TodayPage.jsx` использует `React.createElement` (legacy code, не расширять).
- Компоненты: `PascalCase` → `TodayPage.jsx`, `EmptyState.jsx`.
- Утилиты и модули: `camelCase` → `storage.ts`, `helpers.ts`.
- Комментарии: на русском, кратко, только для сложной логики.
- Максимум: функция — 40 строк, файл — 300 строк (страницы — исключение).

---

## Правила работы со стором (Zustand)

**Один вызов хука на компонент.** Деструктурируй всё нужное за один раз:

```tsx
// ПРАВИЛЬНО
const { sessions, readiness, handleSaveCheckin } = useAppStore();

// НЕПРАВИЛЬНО — двойная подписка, лишние ре-рендеры
const state = useAppStore();
const dispatch = useAppStore();
```

- **Derived state** (`recoveryScore`, `sessionPlan`, `trendData*`) живёт в `useAppStore` — не пересчитывай в компонентах.
- **Форм-состояние** чекина и сессии хранится прямо в `useAppStore`, не в локальном `useState`, чтобы не терять данные при смене вкладки.
- `_recompute()` — внутренний метод стора, вызывается только внутри стора после мутации данных.

---

## Правила i18n (i18next)

- **Ключи переводов** — camelCase, точечная нотация: `exercise.set`, `exercise.amrap`, `exercise.recoveryBanner.red`
- **JSON-структура** — плоская или вложенная по функциональным модулям (`exercise.*`, `nav.*`, `today.*`)
- **Хук:** `const { t } = useTranslation()` — вызывать в каждом компоненте, не проксировать через пропсы
- **Интерполяция:** `t('exercise.nextWeekProgress', { value: '100 кг', reason: '+5 кг за 12 повт.' })`
- **Языки:** `ru` (fallback), `en` — оба должны иметь полный набор ключей
- **Добавление фичи** → сразу добавить ключи в `js/i18n/locales/ru.json` и `en.json`

---

## Правила APRE (Autoregulatory Progressive Resistance Exercise)

- **APRE-движок** — чистые функции в `js/core/apre/engine.js`, без React/Dexie-зависимостей
- **Ключевые функции:**
  - `calcApreSets()` — вычисляет веса 4 сетов на основе currentRM и recoveryScore
  - `calcNextWeekRM()` — расчёт RM для следующей недели по результатам set4
  - `applyApre()` — корректировки по таблицам (APRE_3, APRE_6, APRE_10)
  - `annotateExercisesWithApre()` — помечает силовые упражнения в плане как APRE
- **Калистеника:** вместо кг используется `calisthenicLevel` (1–5) с прогрессиями
- **UI:** `ExerciseCard.jsx` — 4-сетовый режим, RecoveryBanner, ввод AMRAP-повторений
- **Хранение:** результаты APRE сохраняются в `Session.apreResults` (тип `ApreExerciseResult[]`)
- **Тесты:** 56 тестов в `js/tests/core/apre.test.ts` — обязательно зелёные

---

## Правила типизации

- Все новые типы — в `js/core/types.ts`.
- Запрещены `any` в доменных модулях (`js/core/`). Допустимы временно в `useAppStore.ts` с комментарием `// TODO: типизировать`.
- `unknown` в интерфейсах стора должен быть заменён конкретным типом до мерджа фичи.
- `AppState` в `types.ts` должен оставаться синхронизированным с интерфейсом `AppStore` в `useAppStore.ts`.

---

## Правила CSS и дизайн-системы

- **Единый источник токенов:** `css/design-tokens.css`. Не объявлять одни и те же переменные повторно в `styles.css`.
- **Mobile-first:** `max-width: 500px`, интерактивные элементы ≥ 44×44px.
- Тёмная тема — всегда, без медиа-запросов (продукт изначально тёмный).
- Кнопки: `btn-accent` — основное действие, `btn` — вторичное, `btn-red` — деструктивное.
- Анимации: ≤ 150 мс (`--animation-fast`). Длиннее — только с явным обоснованием.
- CSS-классы по **BEM** для компонентов: `.empty-state__icon`, `.card__title`.
- Inline-стили допустимы только для динамических значений (цвет статуса, анимация).

---

## Тесты

**Скрипты:**
```bash
npm test                  # запуск всех тестов
npm run test:watch        # watch-режим
npm run test:coverage     # покрытие (v8)
```

**Структура:**
- `js/tests/core/` — юнит-тесты чистых функций из `js/core/` (142+ тестов)
- `js/tests/components/` — компонентные тесты через `@testing-library/react`
- `js/tests/setup.ts` — глобальный импорт `@testing-library/jest-dom`

**Покрытие:**
- `apre.test.ts` — 56 тестов на APRE-движок
- `readiness.test.ts`, `planning.test.ts`, `stats.test.ts` — core-логика
- `EmptyState.test.tsx`, `StatBox.test.tsx` — компоненты

**Правила:**
- Новая доменная функция → тест в `js/tests/core/`
- Новый компонент с нетривиальной логикой → тест в `js/tests/components/`
- Не удалять и не ослаблять существующие тесты без явной причины.
- Цель: `tsc --noEmit` + `vite build` + все тесты — зелёные после каждого изменения.

**SSL-нота (Windows):** `npm install` может требовать префикс:
```bash
node --use-system-ca $(which npm) install
```
`@testing-library/dom` устанавливается отдельно с `--legacy-peer-deps`.

---

## Категорически запрещено

- **Хранить данные в `localStorage`** — только служебные настройки (например, i18n язык). Все пользовательские данные — в IndexedDB (Dexie).
- **Использовать эмодзи как иконки** — только Lucide React (`import { Home } from 'lucide-react'`).
- **Использовать `React.createElement` в новом коде** — только JSX в `.tsx`/`.jsx` файлах. **Исключение:** `TodayPage.jsx` использует React.createElement (legacy, не расширять).
- Делать запросы к внешним API без явного согласования.
- Удалять или радикально менять логику Recovery Score / APRE без явного запроса.
- Писать неадаптивные элементы (фиксированная ширина без `max-width`, отсутствие `box-sizing`).
- Использовать `window.confirm` в новом коде — заменять на `Modal` с подтверждением.
- Добавлять новые npm-зависимости без обоснования (принцип: «одна функция — не повод»).