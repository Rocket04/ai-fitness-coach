// js/core/onboardingStorage.ts
// Persistence layer for onboarding completion status.
// Separated from Zustand store to survive full app remounts (e.g. i18n language switch).

import { getFromStorage, setToStorage } from './helpers.js';

const STORAGE_KEY = 'fitness-tracker-onboarding-v1';

interface OnboardingState {
  completed: boolean;
  completedAt: number | null;
}

export function isOnboardingCompleted(): boolean {
  return getFromStorage<OnboardingState>(STORAGE_KEY, { completed: false, completedAt: null }).completed;
}

export function markOnboardingCompleted() {
  setToStorage(STORAGE_KEY, { completed: true, completedAt: Date.now() });
}

export function resetOnboardingStatus() {
  setToStorage(STORAGE_KEY, { completed: false, completedAt: null });
}
