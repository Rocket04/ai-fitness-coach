# CSS Cleanup Report

## Summary

Performed audit and optimization of `css/styles.css` for the fitness-tracker PWA.

| Metric | Before | After |
|--------|--------|-------|
| File size | ~70KB | ~69KB |
| Lines | 3072 | 3065 |
| Duplicate standalone selectors | 2 | 0 |

## Changes Made

### 1. Fixed Duplicate `.exercise-name` Selector

**Issue:** Two definitions of `.exercise-name` with different styles:

- Line 158-163: `font-weight: 600; font-size: var(--font-size-h3);`
- Line 1026-1030: `font-weight: 500; font-size: 0.95rem; color: var(--text);`

**Resolution:** Removed the first definition (lines 158-163). The second definition after `.exercise-row` is the intended styling for exercise names in the workout UI.

**Context:** Uses in codebase:
- `js/ui/components/ExerciseCard.jsx` - lines 120, 154, 184
- `js/ui/pages/TodayPage.jsx` - line 139
- `js/ui/pages/SessionPlan.jsx` - line 14

### 2. Fixed Duplicate `.modal-close` Reference

**Issue:** `.modal-close` appeared in two places:

- Line 10: Group selector for `-webkit-tap-highlight-color: transparent`
- Line 206-223: Full definition with position, colors, transitions, and hover/active states

**Resolution:** Removed `.modal-close` from the initial group selector since it has its own full definition later in the file. The tap-highlight property is now inherited via the individual selector.

## Unused CSS Classes Analysis

### Potentially Unused Classes (69 identified)

The following classes are defined in CSS but not found in static analysis of JS/JSX files. These may be:
- Legacy classes from previous iterations
- Classes used only in dynamic class names (e.g., template literals)
- Classes intended for future features

**Highest priority for review:**
- `.blue` - color utility, no obvious usage
- `.row`, `.center` - utility classes
- `.mb-md`, `.my-sm`, `.my-xs`, `.p-md`, `.p-xs` - spacing utilities
- `.opacity-transition` - animation utility
- `.today-header__title`, `.today-header__date` - header sub-elements

**Components with potentially unused classes:**
- Onboarding flow: `.onboarding-*` classes
- Balance display: `.balance-item*` classes
- Sparkline charts: `.sparkline-*` classes

**Note on apparent duplicate selectors:** During analysis, 19 additional selectors appeared to have duplicates but were found to be intentional CSS patterns:
- Nested selectors (e.g., `.checkin-history .checkin-row` vs `.checkin-row`)
- Media query overrides (e.g., `.bottom-nav` in `@media (min-width: 768px)`)
- Modifier classes (e.g., `.tab.active`, `.chip.active` are distinct from base classes)
- Contextual overrides (e.g., `.card--quick-actions .card__title` vs `.card__title`)

### Classes Actively Used (Verified in Components)

| Component | Classes Used |
|-----------|-------------|
| ExerciseCard.jsx | exercise-name, exercise-row, exercise-row--apre, exercise-row--test, exercise-row--unconfigured, apre-header, apre-badge, unconfigured-overlay, unconfigured-icon, unconfigured-text |
| TodayPage.jsx | exercise-name, bottom-nav__item, card--quick-actions, quick-action, quick-action-toggle, quick-action__icon, quick-action__label, quick-actions-grid |
| SessionPlan.jsx | exercise, exercise-test, exercise-name, exercise-detail, exercise-note, text-yellow, mr-xs, font-weight-700 |

## Recommendations

### Short Term
1. **Verify unused classes** - Some classes may be used dynamically (e.g., `active`, `disabled` states)
2. **Consider purging** - For production builds, integrate CSS purging via PostCSS or similar tool

### Long Term
1. **Component-scoped CSS** - Consider CSS modules or styled-components for better encapsulation
2. **Design system** - Abstract margin/padding utilities into a consistent spacing system
3. **Critical CSS audit** - Review `index.html` inline CSS for overlap with `styles.css`

## Test Results

```
Test Files  13 passed (13)
Tests       176 passed (176)
```

All tests pass after CSS cleanup.