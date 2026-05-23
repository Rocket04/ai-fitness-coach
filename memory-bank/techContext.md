# Tech Context

## Стек

React 18 + Vite 8 + TypeScript 5 + Zustand 5 + Dexie 4 + @base-ui/react + Lucide React + i18next + Vitest 4

## Ограничения

- **Offline-first PWA** — сервис-воркер в `public/sw.js`, манифест в `public/manifest.json`
- **Локальное хранение** — IndexedDB через Dexie, никаких внешних API
- **Тёмная тема** — дизайн-токены в `css/design-tokens.css`
- **Тесты** — Vitest, 142+ тестов, команда `npm test`

## Конвенции

- Один вызов `useAppStore()` на компонент — деструктурировать нужные значения (см. AGENTS.md)
- **ВАЖНО:** `TodayPage.jsx` и некоторые компоненты используют `React.createElement()` вместо JSX (legacy code, не расширять)
- Никакого `localStorage` для пользовательских данных — только IndexedDB
- API-ключи запрещены в контекстных файлах

## Ключевые файлы

- `js/app.tsx` — точка входа (React.createRoot, BottomNav, lazy-страницы)
- `js/stores/useAppStore.ts` — центральный стор с `computeDerived()` (762 строки)
- `js/core/types.ts` — все TypeScript интерфейсы
- `js/core/storage.ts` — Dexie CRUD операции
- `js/hooks/useFitnessData.ts` — хук для управления упражнениями

## i18n структура

- `js/i18n/index.ts` — конфигурация i18next
- `js/i18n/locales/ru.json` — русские переводы
- `js/i18n/locales/en.json` — английские переводы
- Поддержка: `ru` (fallback), `en`

## Страницы приложения

1. TodayPage — главная (555 строк, React.createElement)
2. LogPage — логирование сессий
3. AnalyticsPage — аналитика и тренды
4. ProfilePage — профиль и настройки
5. MethodologyPage — методология тренировок

## Компоненты (js/ui/components/)

- ExerciseCard.jsx — карточка упражнения с APRE
- ExerciseConfigModal.jsx — модальное окно настроек упражнения
- Collapsible.jsx — сворачиваемый блок
- Modal.jsx — модальное окно
- OnboardingWizard.jsx — мастер онбординга
- GuidedTour.jsx — гид по приложению
- HelpIcon.jsx — иконка справки
- ErrorBoundary.jsx — обработка ошибок
- Skeleton.jsx — скелетоны загрузки
- StatBox.jsx — статистика
- TrendIndicator.jsx — индикатор тренда
- MiniSparkline.jsx — мини-график
- CheckinHistory.jsx — история чекинов
- TomorrowPreview.jsx — превью на завтра
- HeatmapGrid.jsx — тепловая карта
- ReadinessRing.jsx — кольцо готовности
- RecoveryBar.jsx — бар восстановления