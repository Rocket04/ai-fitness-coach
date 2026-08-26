# 🏋️ Smart Fitness Coach — Интеллектуальный тренировочный дневник с авторегуляцией

Персональный умный коуч тренировок с научной авторегуляцией нагрузки.
**Полностью бесплатно, без подписки, все данные на устройстве.**

[![PWA Ready](https://img.shields.io/badge/PWA-ready-brightgreen)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)]()
[![Tests](https://img.shields.io/badge/tests-637%20passed%20(49%20files)-brightgreen)]()
[![Live](https://img.shields.io/badge/live-GitHub%20Pages-brightgreen)](https://rocket04.github.io/ai-fitness-coach/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)]()

---

## 💡 Что это?

Приложение, которое **думает за тебя**. Каждое утро ты открываешь его и видишь:

- **Готов ли ты сегодня тренироваться** (Recovery Score 0–100)
- **Что именно делать** — конкретные упражнения, подходы, повторения
- **Почему** — прозрачная научная база под каждым решением

Адаптирует план в реальном времени на основе сна, HRV, пульса, боли, настроения.

**Три уровня чек-ина** (Full / Medium / Light) — приложение адаптируется под твои устройства или работает полностью на субъективных данных.

**Силовые + калистеника** — Strength и Calisthenics, каждый с 12-недельной периодизацией (осознанный product cut; кардио/йога/растяжка убраны из этой ветки).

---

## 🎯 Как это работает?

Каждое утро ты проходишь короткий чек-ин. В зависимости от выбранного уровня:

- **Light** — только субъективные метрики (настроение, боль, энергия, сон)
- **Medium** — RHR + сон + субъективные
- **Full** — HRV + RHR + сон + субъективные

Приложение превращает метрики в **Recovery Score** и конкретный план тренировок на день.

---

## 🧠 Научная база

- **APRE** (Autoregulatory Progressive Resistance Exercise) — нагрузка меняется на основе RPE по таблицам Mann
- **Recovery Score** — тиерированная система: Full (HRV 40% + Sleep 30% + RHR 10% + Subjective 20%), Medium, Light (100% субъективный)
- **Мульти-спорт планы** — Strength + Calisthenics с 12-недельной периодизацией (base → build → peak → deload)
  - `src/domains/training/plans/` — strength.ts, calisthenics.ts
  - Комбинация видов спорта через `combineSportPlans()` с автоматическим разрешением конфликтов
- **Профиль пользователя** — уровень (beginner/intermediate/advanced), цели (hypertrophy/strength/endurance/rehabilitation), инвентарь
- **Реабилитационный фильтр** — автоматическое исключение противопоказанных упражнений, замена на реабилитационные
- **Достижения** — core milestones + streak-трекинг

---

## 📱 Что внутри

- ✅ **Модульные планы тренировок** (беговые + силовые шаблоны)
- ✅ **Три уровня чек-ина** (Light / Medium / Full) с автодетекцией по устройствам
- ✅ **Recovery Score** с цветовой индикацией (🟢🟡🔴)
- ✅ **Онбординг** — выбор видов спорта, устройств, целей
- ✅ **APRE-авторегуляция** нагрузки
- ✅ **Тренды и аналитика** — графики Recovery, HRV, RPE
- ✅ **Achievements** — core milestones, heatmap, streak-счётчик
- ✅ **i18n** — русский/английский (react-i18next)
- ✅ **PWA** — работает офлайн (собственный service worker, без Workbox)
- ✅ **Полная приватность** — все данные локально в IndexedDB (Dexie.js)
- ✅ **TypeScript strict** — полная типизация
- ✅ **Exercise set completion tracking** — non-APRE per-set checkboxes
- ✅ **Weekly completion rate** — adherence-based volume multiplier auto-adjusts next week's load
- ✅ **CSV biometrics import** — Health Sync CSV parser
- ✅ **Rehab-aware stretching** — auto-filters contraindicated exercises
- ✅ **Domain-based architecture** — 8 domain modules (training, recovery → checkin, analytics, profile, achievements, import, demo, onboarding)
- ✅ **Modular Zustand store** — 5 slices + orchestrator pattern
- ✅ **Type-safe codebase** — all `any` types removed from domain logic

---

## 📊 What's New (2026-05-30)

### Architecture Migration Complete
- **Domain-based architecture**: Moved all logic to `js/domains/` (8 modules: training, checkin, analytics, profile, achievements, import, demo, onboarding)
- **Shared layer**: `js/shared/` — types, helpers, config, hooks, i18n, UI primitives
- **Re-export stubs**: `js/core/` and `js/plans/` now serve as backward-compatible re-export bridges — migration path without breaking imports
- **Cleaned up stale directories**: removed `js/plans/` stubs (real files in `js/domains/training/plans/`)

### Code Quality Improvements
- **Removed all `any` types** from domain logic (types.ts, storage.ts, planning.ts, loadAdjustments.ts, stats.ts)
- **Cleaned up 50+ stale files**: removed stale scripts, generated docs, coverage artifacts, old session/plan files
- **Enhanced test coverage**: +51 new unit tests (storage.ts: 25 tests, useAppStore.ts: 26 tests)
- **Current test count**: 724+ tests passing (61 files)

### Security & Config
- **Resolved exposed GitHub PAT** in training plans commit (amended before push)
- **Updated `.gitignore`** to exclude `.kilo/kilo.json` and `.windsurf/`

---

## 🎯 Coverage Gaps (Help Wanted)

| File | Current | Target | Priority |
|------|---------|--------|----------|
| `js/domains/import/importSchemas.ts` | 22% | 80% | high |
| `js/stores/useAppStore.ts` | 24% | 80% | high |
| `js/domains/training/planning/planning.ts` | 54% | 80% | medium |
| `js/domains/analytics/analytics.ts` | 0% | 80% | medium |
| `js/core/advice.ts` | 0% | 80% | medium |

Run `npm test -- --coverage` to see current coverage.

- Данные вводятся вручную; автоматический сбор через Apple Health / Google Fit — в планах
- Алгоритм Recovery Score не прошёл клиническую валидацию, основан на научной гипотезе, тестируется
- Приложение не является медицинским прибором
- Модульные планы (Strength/Running) созданы и подключены к planning.ts |

---

## 🚀 Быстрый старт

```bash
# 1. Склонировать
git clone https://github.com/rocket04/ai-fitness-coach.git
cd ai-fitness-coach

# 2. Установить зависимости
npm install

# 3. Запустить dev-сервер
npm run dev
```

Открой `http://localhost:3000` (или порт, который покажет Vite).

---

## 🌍 Живой деплой (PWA)

**Публичный URL: https://rocket04.github.io/ai-fitness-coach/**

Приложение — offline-first PWA: после первого открытия (нужен интернет) устанавливается
на телефон и дальше работает **полностью без сети** — все данные в IndexedDB на устройстве.

### Установка на телефон

| Устройство | Как установить |
|---|---|
| **Android (Chrome)** | Открой URL → меню ⋮ → **«Установить приложение»** (или «Добавить на главный экран») |
| **iPhone / iPad (Safari)** | Открой URL → «Поделиться» → **«На экран "Домой"»** |
| **Desktop (Chrome / Edge)** | Иконка установки в адресной строке (или меню → «Установить») |

После установки приложение запускается с домашнего экрана в полноэкранном режиме — без браузера.

### Как пользоваться (утренняя рутина ~2 минуты)

1. **Чек-ин** — вкладка «Дневник» → утренний чек-ин: сон, боль, энергия, самочувствие.
   Уровень чек-ина (Light / Medium / Full) определяется автоматически по твоим устройствам.
2. **План дня** — вкладка «Сегодня»: Recovery Score (0–100) и конкретная тренировка
   (упражнения, подходы × повторения) — APRE-авторегуляция выбирает нагрузку по последнему RPE.
3. **Тренировка** — «Начать тренировку»: походовый трекер — отмечай выполненные подходы.
4. **Лог RPE** — после тренировки укажи RPE (6–10) — он скорректирует нагрузку следующей сессии.

Всё это работает **офлайн**: утренний чек-ин в метро или зале без интернета — штатный сценарий.

### Обновление приложения

Новая версия подхватывается автоматически: service worker обновляется в фоне,
при следующем открытии приложение запустит новую версию.

### Проверка работоспособности

```bash
npm run type-check   # TypeScript проверка
npm run lint         # ESLint
npm test             # 637 unit-тестов (Vitest)
npm run build        # Production сборка
node scripts/pwa-verify.mjs  # Проверка живого деплоя: манифест, SW, офлайн
```

### Деплой (для разработчиков)

Сайт хостится на **GitHub Pages** из ветки `gh-pages` (готовый `dist/`):

```bash
npm run build                          # собрать dist
git worktree add ../gh-pages-www gh-pages   # отдельная рабочая копия ветки gh-pages
# скопировать содержимое dist/ в ../gh-pages-www/, затем:
git -C ../gh-pages-www add -A
git -C ../gh-pages-www commit -m "deploy: <version>"
git -C ../gh-pages-www push origin gh-pages
```

Внимание: `dist/`, `.env` и `.kilo/kilo.json` (GitHub PAT) **никогда не коммить** —
они в `.gitignore`, перед каждым пушем проверяй `git status`.

---

## 🛠️ Технологии

| Инструмент | Роль |
|---|---|
| **React 18** | UI-фреймворк |
| **Vite 8** | Бандлер и dev-сервер |
| **TypeScript 6.0** | Строгая типизация |
| **Zustand 5** | Глобальный стейт (единый стор) |
| **Dexie.js 4** | IndexedDB-обёртка |
| **@base-ui/react 1.5** | UI-примитивы (Collapsible, Dialog) |
| **Lucide React** | Иконки |
| **react-i18next** | Интернационализация (ru/en) |
| **Service Worker (свой)** | PWA: кэш-first, офлайн (`public/sw.js`) |
| **Vitest 4** | Unit-тесты + @testing-library/react |
| **Playwright** | E2E-тесты (Chromium, Firefox, Mobile) |

**Никаких:** jQuery, Bootstrap, Tailwind, CSS-фреймворков, Redux, React Context для глобального стейта.

---

## 📂 Структура проекта

```
├── index.html                  # App shell (critical CSS inline, CSP-плагином)
├── public/
│   ├── manifest.json           # PWA-манифест (относительные URL — работает с подпути)
│   ├── sw.js                   # Service Worker: кэш-first, офлайн (свой, не Workbox)
│   ├── sw-register.js          # Регистрация SW (относительный путь)
│   └── icons/                  # Иконки 192×192 / 512×512
├── src/
│   ├── app.tsx                 # Точка входа, навигация, layout
│   ├── store/                  # Zustand: 5 slices + computeDerived + оркестратор
│   ├── domains/                # Модули предметной области (каждый со своими тестами)
│   │   ├── training/           # APRE, планирование, load adjustment, планы (strength, calisthenics)
│   │   ├── checkin/            # Tiered check-in (Light / Medium / Full)
│   │   ├── analytics/          # Тренды, streak
│   │   ├── profile/            # Профиль, инвентарь, реабилитационный фильтр
│   │   ├── achievements/       # Milestone-достижения
│   │   ├── import/             # Импорт CSV (Health Sync)
│   │   ├── demo/               # Demo-режим
│   │   └── onboarding/         # Онбординг
│   ├── shared/                 # types.ts (единый источник), helpers, i18n, UI-примитивы
│   ├── data/                   # storage.ts — Dexie/IndexedDB (guest mode: sessionStorage)
│   ├── ui/                     # Страницы и компоненты (TodayPage, LogPage, WorkoutMode, ...)
│   └── tests/                  # src/tests/** + co-located тесты в src/domains/**/tests
├── scripts/pwa-verify.mjs      # Проверка живого деплоя (манифест, SW, офлайн)
├── e2e/                        # Playwright: tests/, pages/, fixtures/
└── docs/                       # Документация по доменам, гайды, отчёты
```

Подробная архитектура: `docs/vision/ARCHITECTURE.md`, `docs/guides/README_AI_STACK.md`.

---

## 📈 Roadmap

| Фаза | Статус | Описание |
|------|--------|----------|
| Фаза 1 — Фундамент | ✅ 100% | Архитектура, хранилище, стор, APRE, Recovery Score |
| Фаза 2 — Персонализация | ✅ 100% | Модульные планы, онбординг (5 шагов), tiered check-in, геймификация, мульти-спорт |
| Фаза 3 — Адаптивность | ✅ 100% | Виртуальная дата, 30-дневный лента дат с навигацией, Demo Mode, AI-советы |
| Фаза 4 — Экосистема | ⏳ 0% | Apple Health / Google Fit, PDF-отчёты |

Детальная дорожная карта в `docs/rnd-report.md`.

---

## 🤝 Контрибьютинг

Мы рады любым pull request'ам!
Главное правило: **данные пользователя никогда не покидают устройство.**

---

## 📄 Лицензия

MIT — делай что хочешь, только сохрани ссылку на оригинал.

---

**Сделано с 💪 и наукой. Никакой магии, только прозрачные алгоритмы.**
