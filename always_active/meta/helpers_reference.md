# Helpers Reference

**Source:** `src/shared/helpers.ts` (103 lines)

## Date Utilities

| Function | Description |
|----------|-------------|
| `parseLocalDate(str)` | `"YYYY-MM-DD"` → `Date` at 12:00 noon |
| `formatISO(date)` | `Date` → `"YYYY-MM-DD"` |
| `addDays(date, n)` | Returns new Date shifted by n days |
| `mondayOfWeek(date)` | Returns Monday of the week containing `date` |
| `weekDiff(start, target)` | Week number difference (1-indexed) |
| `dateLabel(date)` | Russian locale short date label |

## Virtual Date Offset (Demo Mode)

| Function | Purpose |
|----------|---------|
| `setVirtualTodayOffset(n)` | Sets offset for demo mode (prevents time-traveling UI) |
| `getVirtualTodayOffset()` | Returns current offset |
| `getAppDate()` | `new Date()` offset by virtual offset — THIS is the canonical "today" |
| `getAppDateSync(offset)` | `new Date()` offset by explicit parameter |

## General Utilities

| Function | Description |
|----------|-------------|
| `clamp(n, min, max)` | Numeric clamping |
| `safeJSONParse(raw, fallback)` | Safe JSON parse with fallback value |

## Validation

**Source:** `src/domains/checkin/validation.ts`

| Function | Description |
|----------|-------------|
| `validate(fields)` | Sleep 1-16h, RHR 30-120, HRV 10-200ms, weight 30-300kg, scales 1-5. Also soft-warns if HRV > 0 && HRV < 20. |

## i18n

**Source:** `src/shared/i18n/index.ts`

- Framework: i18next + react-i18next + LanguageDetector
- Languages: ru (primary), en (secondary)
- Fallback: ru
- Locale files: `src/shared/i18n/locales/{ru,en}.json`
