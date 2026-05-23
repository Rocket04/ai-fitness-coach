// js/stores/useTourStore.ts
// State management for the guided tour feature

import { create } from 'zustand';
import { getFromStorage, setToStorage } from '../core/helpers.js';

const TOUR_STORAGE_KEY = 'fitness-tour-state-v2';

interface TourStorage {
  hasCompletedTour: boolean;
  completedSteps: number[];
}

export interface TourState {
  // Tour visibility
  isActive: boolean;
  currentStep: number;
  totalSteps: number;
  
  // Completion tracking
  hasCompletedTour: boolean;
  completedSteps: number[];
  
  // Actions
  startTour: () => void;
  endTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
  skipTour: () => void;
  markCompleted: () => void;
  resetTour: () => void;
}

export const useTourStore = create<TourState>((set, get) => {
  const savedState = getFromStorage<TourStorage>(TOUR_STORAGE_KEY, { hasCompletedTour: false, completedSteps: [] });
  
  return {
    // Initial state
    isActive: false,
    currentStep: 0,
    totalSteps: 8,
    hasCompletedTour: savedState.hasCompletedTour,
    completedSteps: savedState.completedSteps,
    
    // Start the tour
    startTour: () => {
      set({ isActive: true, currentStep: 0 });
    },
    
    // End the tour
    endTour: () => {
      set({ isActive: false });
      get().markCompleted();
    },
    
    // Go to next step
    nextStep: () => {
      const { currentStep, totalSteps } = get();
      if (currentStep < totalSteps - 1) {
        set({ currentStep: currentStep + 1 });
      } else {
        get().endTour();
      }
    },
    
    // Go to previous step
    prevStep: () => {
      const { currentStep } = get();
      if (currentStep > 0) {
        set({ currentStep: currentStep - 1 });
      }
    },
    
    // Jump to specific step
    goToStep: (step: number) => {
      const { totalSteps } = get();
      if (step >= 0 && step < totalSteps) {
        set({ currentStep: step });
      }
    },
    
    // Skip the tour
    skipTour: () => {
      set({ isActive: false });
      // Don't mark as completed if skipped
    },
    
    // Mark tour as completed
    markCompleted: () => {
      const { completedSteps } = get();
      const newState: TourStorage = {
        hasCompletedTour: true,
        completedSteps: [...new Set([...completedSteps, Date.now()])],
      };
      set({ hasCompletedTour: true, completedSteps: newState.completedSteps });
      setToStorage(TOUR_STORAGE_KEY, newState);
    },
    
    // Reset tour state (for testing)
    resetTour: () => {
      const newState: TourStorage = {
        hasCompletedTour: false,
        completedSteps: [],
      };
      set({ hasCompletedTour: false, completedSteps: [], isActive: false, currentStep: 0 });
      setToStorage(TOUR_STORAGE_KEY, newState);
    },
  };
});
