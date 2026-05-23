# Progress

## Завершено

- **Архитектура** — Zustand store, Dexie storage, паттерн computeDerived
- **Recovery Score** — алгоритм HRV z-score, модель трёх балансов
- **APRE engine** — 56 тестов в `js/tests/core/apre.test.ts`
- **12-недель программа** — фазы Base → Development → Integration
- **i18n инфраструктура** — ru/en с lazy loading
- **PWA** — manifest, service worker
- **142+ тестов** — core и компоненты, всё зелёное

## В процессе

- Шлифовка SessionLogger (баг с иконками, тесты)
- Обновление AI-документации (memory-bank, CONTEXT.md)
- Исправление 2 expected-to-fail тестов в correlations.test.ts

## Запланировано

- **Фаза 3:** Предиктивная аналитика рисков, геймификация, углублённая корреляция
- **Фаза 4:** Интеграция Apple Health / Google Fit, nutrition guidance, PDF export

## Метрики

- Coverage: 142+ тестов (APRE: 56, readiness: 30+, planning: 20+, stats: 10+, корреляции: 5)
- TypeScript: строгий режим (см. tsconfig.json)
- Build: `npm run build` — производственная сборка Vite

## Тестовое покрытие (актуально на май 2026)

```
js/tests/core/apre.test.ts          — 56 тестов
js/tests/core/readiness.test.ts     — ~30 тестов
js/tests/core/planning.test.ts    — ~20 тестов
js/tests/core/stats.test.ts       — ~10 тестов
js/tests/core/correlations.test.ts — 2 expected-to-fail теста
js/tests/components/*             — EmptyState, Skeleton, StatBox, SessionLogger, ScaleSelector
```