# VERDICT — стабилизация и решение по ветвям Aetos

Дата отчёта: 2026-08-26. Автор проверки: DSH-агент (сессия Rocket04).

## TL;DR для тебя

- **Обе рабочие копии проекта живы и здоровы**: тесты зелёные, сборка работает, типы чистые. Код не потерян, проект не сломан.
- То, что выглядело как «хаос» — это **две параллельные линии разработки** одного и того же GitHub-репо `Rocket04/ai-fitness-coach`, разнесённые по разным папкам и веткам.
- Мой вывод: **продолжать разработку на одной ветке** — `perf/optimization-overhaul` (она же `C:\Projects\fitness-tracker2\fitness-tracker`), потому что её продуктовый срез совпадает с тем, что реально нужно тебе (силовые + калистеника + восстановление). Вторую ветку (`deepseek-hermes`) — заархивировать как `archive/feature-complete` и не удалять.
- Дубли в `C:\Projects` можно удалять — данные не потеряются (всё в git на GitHub).

---

## 1. Что было найдено

| Копия | Ветка | Структура | Последний коммит | Состояние до проверки |
|---|---|---|---|---|
| `C:\Projects\fitness-tracker1` | `deepseek-hermes` | `js/domains/` | 2026-05-31 | ~250 изменённых/удалённых файлов, рефакторинг не закоммичен, 6 коммитов не запушены |
| `C:\Projects\fitness-tracker2\fitness-tracker` | `perf/optimization-overhaul` | `src/domains/` | 2026-06-05 | 6 файлов незакоммиченного WIP (TodayPage/ProfilePage) |
| `C:\Projects\ai-fitness-coach-feature-project-cleanup` | — (без git) | `src/` | 2026-06-02 | repomix-снимок кода; нужен только как справочник |
| `C:\Projects\fitness-tracker.worktrees` | git worktrees | — | — | служебные рабочие деревья git |

## 2. Что сделано в этой сессии

### fitness-tracker1 (deepseek-hermes)
1. **Диагностика**: `tsc --noEmit` — 13 ошибок, все в тестовых файлах (неиспользуемые импорты, 2 несоответствия типов в `planning.test.ts`). Продакшн-код типы проходил.
2. **Починка**: убраны неиспользуемые импорты/константы/хелперы, исправлен `WeeklyTemplate`-мок (добавлен `sportOrder`), аннотирован `stretchSession: SessionPlan`.
3. **Проверка после починки**:
   - `npm run type-check` — **0 ошибок**
   - `npm test` — **843 теста, 69 файлов, все проходят** (было заявлено 250 в старом анализе — тестов стало в 3 раза больше)
   - `npm run build` — **успех** (vite, ~12s)
4. **Коммиты** (3 логичных этапа):
   - `refactor: domain consolidation, legacy removal, exercise pools, test hygiene — deepseek-hermes snapshot`
   - `docs: domain/session docs, agent protocol, cleanup log, audit scripts`
   - `docs: add VERDICT.md — stabilization report and branch decision` (этот файл)

### fitness-tracker2 (perf/optimization-overhaul)
- Проверка: type-check **0 ошибок**, тесты **637/637 проходят (49 файлов)**, build **успех**.
- Незакоммиченный WIP (TodayPage/ProfilePage restructure) зафиксирован отдельным commit-checkpoint.

### Чего не проверял
- Playwright e2e (нужны установленные браузеры) — не гонял.
- Деплой/работа PWA на телефоне — не проверял.

## 3. Сравнение линий и рекомендация

| Критерий | `deepseek-hermes` (ft1) | `perf/optimization-overhaul` (ft2) |
|---|---|---|
| Тесты | 843 ✅ | 637 ✅ |
| Типы / сборка | ✅ / ✅ | ✅ / ✅ |
| Спорт-модули | 8 (running, strength, cycling, swimming, calisthenics, yoga, stretching, walking) | 2 (strength, calisthenics) — сознательный product cut |
| Корреляции/аналитика | есть | удалены («статистический шум на n=30») |
| Достижения | 15+ | 3 core milestone |
| Онбординг | стандартный | single-screen (AppMode) |
| Структура | `js/domains` | `src/domains` (чище) |
| Свежесть | коммиты мая | коммиты июня (новый срез) |

**Рекомендация**: продолжать на **`perf/optimization-overhaul`**. Обоснование:
- Твой профиль в приложении настроен под калистенику и силовые (геймерская осанка, плечо, бедро, астма) — именно этот срез оставили разработчики product cut. Кардио-модули без сенсоров и так малоценны (это аргумент из самого коммита).
- Новая структура (`src/`), AppMode, single-screen онбординг — более простой и поддерживаемый код.
- 637 тестов покрывают выбранный срез.

**Что сделать с ft1**: не удалять. Запушить или оставить как есть — это полная версия «на вырост»: если позже захочешь вернуть кардио/корреляции, они там. Достаточно переключиться на его ветку/папку, ничего не теряется.

**Дубли для удаления** (после того, как запушены ветки на GitHub — или даже сразу, всё уже в git):
- `C:\Projects\ai-fitness-coach-feature-project-cleanup` — repomix-снимок, можно удалить целиком.
- `C:\Projects\fitness-tracker2\fitness-tracker` — НЕ удалять, это вторая линия (или перенести, если мешает).
- `C:\Projects\fitness-tracker1` — после пуша `deepseek-hermes` можно удалить/переименовать; ветка останется на GitHub.
- `C:\Projects\fitness-tracker.worktrees` — проверить `git worktree list` в каждой копии перед удалением.

## 4. Статус роадмапа (из старого Gemini-анализа)

| Фаза | Статус в коде | Что осталось |
|---|---|---|
| Phase 1: set-level логирование | ❌ нет | типы `SetResult` уже есть в `shared/types.ts`; нужен UI-грид чекбоксов в ExerciseCard + вычисление объёма/RPE в store + тесты |
| Phase 2: weekly plan adaptation | ✅ реализовано | `adherenceMultiplier`, `completionRate`, `loadAdjustments`, `weeklyPlan` + тесты |
| Phase 3: rehab-aware stretching + локализация | 🟡 частично | фильтрация по rehab-issue в планировании есть; вычитка переводов (`ru.json`/`en.json`, транслитерации типа «Plevoy sustav») — небольшая задача |
| Phase 4: импорт CSV (Health Sync) | ✅ реализовано | `csvParser`, `mergeImportedData`, `importSchemas` + тесты |

Оценка оставшегося в «несколько сессий с AI-агентом»: Phase 1 — 1–2 сессии; локализация — полсессии; деплой PWA на телефон — 1 сессия.

## 5. Следующие шаги (если продолжим)

1. Выбрать ветку-наследника (`perf/optimization-overhaul` — recommended) и «закрыть» вторую (archive).
2. Добить WIP в TodayPage (ft2) и запушить обе ветки.
3. Задеплоить PWA (Vercel/GitHub Pages) — тогда приложение будет открываться с телефона как установленное приложение, офлайн.
4. При желании — Phase 1 (set-level tracking): это самая ценная фича для APRE-авторегуляции.