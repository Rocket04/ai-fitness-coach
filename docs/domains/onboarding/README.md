# Onboarding Domain

Onboarding wizard persistence and guided tour state.

## Files

| File | Description |
|------|-------------|
| `onboardingStorage.ts` | localStorage wrapper — onboarding completion status |
| `useTourStore.ts` | Zustand store — guided tour state (8 steps, persistence) |

## Key Functions

- `isOnboardingCompleted()` / `markOnboardingCompleted()` — localStorage helpers
- Tour step tracking, navigation, reset

## Coverage

- Onboarding storage: 9.09% stmts
- Tour store: 0% stmts — **needs tests**
