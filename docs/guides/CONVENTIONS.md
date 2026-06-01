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
| **TypeScript** | 6.x | Строгая типизация (strict mode) |
| **Zustand** | 5.x | Глобальный стор (единый) |
| **Dexie.js** | 4.x | IndexedDB-обёртка |
| **@base-ui/react** | 1.5 | UI-примитивы (Collapsible, Dialog) |
| **Lucide React** | 1.16 | Иконки |
| **react-i18next** | 17.x | Интернационализация (ru/en) |
| **Vitest** | 4.x | Тест-раннер |
| **@testing-library/react** | 16.x | Компонентные тесты |
| **Workbox** | 7.x | Service Worker / PWA |

**Запрещено добавлять** без явного согласования: jQuery, Bootstrap, Tailwind, любые CSS-фреймворки, Redux, React Context для глобального стейта, внешние API, серверный рендер.

---

## Структура проекта

```
js/
├── app.tsx                    # Точка входа, layout, lazy pages
├── domains/                   # 10 модулей предметной области
│   ├── training/              # planning, APRE, session, plans (8 спортов)
│   ├── recovery/              # recoveryScore, readiness, advice
│   ├── checkin/               # checkinSlice, validation
│   ├── analytics/             # analytics, stats, streak, correlations
│   ├── profile/               # exerciseDatabase, rehabProtocol
│   ├── achievements/          # achievements, badges
│   ├── import/                # csvParser, importSchemas, mergeImportedData
│   ├── demo/                  # demoData, demoSlice
│   ├── onboarding/            # onboardingStorage, useTourStore
│   └── notifications/         # notifications (push API)
├── shared/                    # Общий слой
│   ├── types.ts               # Все TypeScript-типы
│   ├── helpers.ts             # Утилиты дат
│   ├── config/                # constants, achievements, tour-steps
│   ├── hooks/                 # useOnlineStatus
│   ├── i18n/                  # react-i18next (ru/en)
│   └── ui/                    # UI-примитивы (modal, collapse)
├── data/
│   └── storage.ts             # Dexie CRUD (IndexedDB)
├── stores/
│   ├── index.ts               # orchestrator store + slices
│   └── slices/                # checkin, session, ui, data, demo
├── core/                      # Re-export мосты (legacy, backward compat)
├── config/                    # Re-export мосты (legacy, backward compat)
├── hooks/                     # Re-export мосты (legacy, backward compat)
├── ui/
│   ├── pages/                 # 6 страниц-вкладок
│   └── components/            # 30+ переиспользуемых компонентов
└── tests/                     # Тесты (Vitest)
    ├── setup.ts
    ├── core/                  # Юнит-тесты
    ├── components/            # Компонентные тесты
    ├── stores/                # Тесты сторов
    └── ui/                    # Интеграционные тесты страниц
```

### Ключевые паттерны

1. **computeDerived() extension**: При добавлении новых полей в computeDerived() необходимо обновить ВЫЗОВЫ в 10+ местах. Используйте Python bulk replacement scripts.

2. **Zustand store fields**: interface → initial state → computeDerived signature → all call sites → initApp → setter action.

3. **Exercise filtering chain**: rehab (avoidIf) → profile (level/sets, goal/reps, equipment) → readiness (mode) → APRE.

4. **Sport plan modules**: Каждый `js/domains/training/plans/{sport}.ts` экспортирует `{SportKey}PlanModule` с 4 фазами. Регистрируется в `SPORT_MODULES` в `js/domains/training/planning/planning.ts`.

5. **TodayPage.jsx**: Использует `React.createElement` + emoji, НЕ JSX/Lucide. Это legacy-code, не расширять.

6. **Сохранение данных**: Для сохранения настроек используйте `saveSetting(key, value)` из `js/data/storage.ts`. Для реабилитации/профиля — отдельные setter-actions в store.

7. **write_file line endings**: `write_file` создаёт LF line endings. Для TS/JS файлов нормализуйте в CRLF (иначе TSC может выдавать ошибки на Windows).

```
js/
├── app.tsx                   # Точка входа, React.createRoot, nav
├── domains/                  # 10 модулей предметной области
│   ├── training/             # planning · APRE · session · 8 sport plans
│   ├── recovery/             # recoveryScore · readiness · advice
│   ├── checkin/              # checkinSlice · validation
│   ├── analytics/            # analytics · stats · streak · correlations
│   ├── profile/              # exerciseDatabase · rehabProtocol
│   ├── achievements/         # achievements
│   ├── import/               # csvParser · importSchemas · mergeImportedData
│   ├── demo/                 # demoData · demoSlice
│   ├── onboarding/           # onboardingStorage · useTourStore
│   └── notifications/        # notifications (push API)
├── shared/                   # Общий слой
│   ├── types.ts              # Все TypeScript-типы
│   ├── helpers.ts            # Утилиты дат
│   ├── config/               # constants, achievements, tour-steps
│   ├── hooks/                # useOnlineStatus
│   ├── i18n/                 # react-i18next (ru/en)
│   └── ui/                   # UI-примитивы (Modal, Collapsible, etc.)
├── data/
│   └── storage.ts            # Dexie CRUD (IndexedDB)
├── stores/                   # Zustand
│   ├── index.ts              # Оркестратор (5 slices + actions)
│   └── slices/               # checkin · session · ui · data · demo
├── core/                     # Re-export мосты (legacy)
├── config/                   # Re-export мосты (legacy)
├── hooks/                    # Re-export мосты (legacy)
├── ui/
│   ├── pages/                # 6 страниц (Today, Log, Analytics, Profile, Methodology, CheckinForm)
│   └── components/           # 30+ компонентов
├── tests/
│   ├── setup.ts              # Глобальный setup
│   ├── core/                 # Юнит-тесты
│   ├── components/           # Компонентные тесты (@testing-library)
│   ├── stores/               # Тесты сторов
│   └── ui/                   # Интеграционные тесты страниц
css/                          # design-tokens.css + styles.css
e2e/                          # Playwright E2E (10 specs, 51 тест)
public/                       # manifest.json, sw.js
```

---

## Стиль кода

- **ES6 модули** (`import` / `export`), `const` / `let`, никакого `var`.
- **Функциональные компоненты** + хуки React (`useState`, `useEffect`, `useMemo`, `useRef`).
- **JSX-синтаксис** в `.jsx` / `.tsx` файлах. `React.createElement` — только в legacy-коде, не расширять.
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
- **Форм-состояние** чек-ина и сессии хранится в соответствующих сторах (`useAppStore`, `useSessionStore`).
- `_recompute()` — внутренний метод стора, вызывается только внутри стора после мутации данных.

---

## Правила типизации

- Все новые типы — в `js/shared/types.ts`.
- Запрещены `any` в доменных модулях (`js/domains/`). Допустимы временно в `useAppStore.ts` с комментарием `// TODO: типизировать`.
- `unknown` в интерфейсах стора должен быть заменён конкретным типом до мерджа фичи.
- `AppState` в `types.ts` должен оставаться синхронизированным с интерфейсом `AppStore` в `useAppStore.ts`.

---

## Правила CSS и дизайн-системы

- **Единый источник токенов:** `css/design-tokens.css`. Не объявлять одни и те же переменные повторно в `styles.css`.
- **Mobile-first:** `max-width: 500px`, интерактивные элементы ≥ 44×44px.
- Тёмная тема — всегда, без медиа-запросов (продукт изначально тёмный).
- Кнопки: `btn-accent` — основное действие, `btn` — вторичное, `btn-green` — позитивное.
- Анимации: ≤ 150 мс (`--transition-fast`). Длиннее — только с явным обоснованием.
- CSS-классы по **BEM** для компонентов: `.empty-state__icon`, `.card__title`.
- Inline-стили допустимы только для динамических значений (цвет статуса, анимация).

---

## Тесты

**Скрипты:**
```bash
npm test                  # запуск всех тестов (783 теста, 67 файлов)
npm run test:watch        # watch-режим
npm run test:coverage     # покрытие (v8)
npm run test:e2e          # E2E (Playwright, 51 spec)
```

**Структура:**
- `js/domains/*/tests/` — юнит-тесты чистых функций (co-located с доменами)
- `js/tests/core/` — legacy юнит-тесты (через re-export мосты)
- `js/tests/components/` — компонентные тесты через `@testing-library/react`
- `js/tests/ui/` — интеграционные тесты страниц
- `js/tests/stores/` — тесты сторов
- `e2e/` — Playwright E2E (Page Object Model)

**Правила:**
- Новая доменная функция → тест в `js/domains/<domain>/tests/`
- Новый компонент с нетривиальной логикой → тест в `js/tests/components/`
- Не удалять и не ослаблять существующие тесты без явной причины.
- Цель: `tsc --noEmit` + `vite build` + все тесты — зелёные после каждого изменения.

---

## Категорически запрещено

- Хранить большие данные в `localStorage` — только настройки и статус онбординга. Все данные — в IndexedDB (Dexie).
- Делать запросы к внешним API без явного согласования.
- Удалять или радикально менять логику Recovery Score / APRE без явного запроса.
- Писать неадаптивные элементы (фиксированная ширина без `max-width`, отсутствие `box-sizing`).
- Использовать `window.confirm` в новом коде — заменять на `Modal` с подтверждением.
- Добавлять новые npm-зависимости без обоснования (принцип: «одна функция — не повод»).
- Использовать Redux или React Context для глобального стейта — только Zustand.

---

## Documentation Update Protocol

After every significant code or feature change, update documentation in this order:

1. **docs/README.md** — Update structure table and links
2. **docs/reference/PROJECT_CONTEXT.md** — Update test counts, features, and phase status
3. **docs/testing/README.md** — Update test inventory and coverage
4. **README.md** — Update test counts, features, and file structure
5. **AGENTS.md** — Update architecture paths if needed
6. **docs/guides/CONVENTIONS.md** — Update structure and conventions
