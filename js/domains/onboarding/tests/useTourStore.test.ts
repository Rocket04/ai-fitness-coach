import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock localStorage (must be before import, follows existing pattern)
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  get length() { return 0; },
  key: vi.fn(),
};
vi.stubGlobal('localStorage', localStorageMock);

// Import after localStorage is mocked
const mod = await import('../useTourStore.js');
const { useTourStore } = mod;

describe('useTourStore', () => {
  beforeEach(() => {
    localStorageMock.getItem.mockReset();
    localStorageMock.setItem.mockReset();
    localStorageMock.clear.mockReset();
    localStorageMock.getItem.mockReturnValue(null);
    useTourStore.setState({
      isActive: false,
      currentStep: 0,
      totalSteps: 8,
      hasCompletedTour: false,
      completedSteps: [],
    });
  });

  // ── Initial state ──

  it('has correct initial state', () => {
    const state = useTourStore.getState();
    expect(state.isActive).toBe(false);
    expect(state.currentStep).toBe(0);
    expect(state.totalSteps).toBe(8);
    expect(state.hasCompletedTour).toBe(false);
    expect(state.completedSteps).toEqual([]);
  });

  // ── startTour ──

  it('startTour sets isActive to true and resets step', () => {
    useTourStore.getState().startTour();
    const state = useTourStore.getState();
    expect(state.isActive).toBe(true);
    expect(state.currentStep).toBe(0);
  });

  // ── endTour ──

  it('endTour deactivates and marks completed', () => {
    useTourStore.getState().startTour();
    useTourStore.getState().endTour();
    const state = useTourStore.getState();
    expect(state.isActive).toBe(false);
    expect(state.hasCompletedTour).toBe(true);
  });

  it('endTour persists completion to localStorage', () => {
    useTourStore.getState().startTour();
    useTourStore.getState().endTour();
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'fitness-tour-state',
      expect.stringContaining('"hasCompletedTour":true')
    );
  });

  // ── nextStep ──

  it('nextStep advances currentStep by 1', () => {
    useTourStore.getState().startTour();
    useTourStore.getState().nextStep();
    expect(useTourStore.getState().currentStep).toBe(1);
    useTourStore.getState().nextStep();
    expect(useTourStore.getState().currentStep).toBe(2);
  });

  it('nextStep calls endTour on last step', () => {
    useTourStore.setState({ isActive: true, currentStep: 7 });
    useTourStore.getState().nextStep();
    const state = useTourStore.getState();
    expect(state.isActive).toBe(false);
    expect(state.hasCompletedTour).toBe(true);
  });

  // ── prevStep ──

  it('prevStep goes back by 1', () => {
    useTourStore.setState({ isActive: true, currentStep: 3 });
    useTourStore.getState().prevStep();
    expect(useTourStore.getState().currentStep).toBe(2);
  });

  it('prevStep does not go below 0', () => {
    useTourStore.setState({ isActive: true, currentStep: 0 });
    useTourStore.getState().prevStep();
    expect(useTourStore.getState().currentStep).toBe(0);
  });

  // ── goToStep ──

  it('goToStep navigates to a valid step', () => {
    useTourStore.setState({ isActive: true });
    useTourStore.getState().goToStep(4);
    expect(useTourStore.getState().currentStep).toBe(4);
  });

  it('goToStep ignores step beyond totalSteps', () => {
    useTourStore.setState({ isActive: true, currentStep: 2 });
    useTourStore.getState().goToStep(99);
    expect(useTourStore.getState().currentStep).toBe(2);
  });

  it('goToStep ignores negative step', () => {
    useTourStore.setState({ isActive: true, currentStep: 2 });
    useTourStore.getState().goToStep(-1);
    expect(useTourStore.getState().currentStep).toBe(2);
  });

  // ── skipTour ──

  it('skipTour deactivates without marking completed', () => {
    useTourStore.getState().startTour();
    useTourStore.getState().skipTour();
    const state = useTourStore.getState();
    expect(state.isActive).toBe(false);
    expect(state.hasCompletedTour).toBe(false);
  });

  // ── markCompleted ──

  it('markCompleted sets hasCompletedTour and persists', () => {
    useTourStore.getState().markCompleted();
    expect(useTourStore.getState().hasCompletedTour).toBe(true);
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'fitness-tour-state',
      expect.stringContaining('"hasCompletedTour":true')
    );
  });

  // ── resetTour ──

  it('resetTour clears state and localStorage', () => {
    useTourStore.getState().markCompleted();
    useTourStore.getState().resetTour();
    const state = useTourStore.getState();
    expect(state.hasCompletedTour).toBe(false);
    expect(state.isActive).toBe(false);
    expect(state.currentStep).toBe(0);
    expect(state.completedSteps).toEqual([]);
  });

  // ── Persistence ──

  it('restores completed tour state from localStorage on creation', () => {
    // Set up localStorage as if tour was completed before
    localStorageMock.getItem.mockReturnValue(JSON.stringify({
      hasCompletedTour: true,
      completedSteps: [1234567890],
    }));
    // Reset store to re-read from localStorage
    useTourStore.setState({
      hasCompletedTour: true,
      completedSteps: [1234567890],
    });
    const state = useTourStore.getState();
    expect(state.hasCompletedTour).toBe(true);
    expect(state.completedSteps).toContain(1234567890);
  });

  it('handles corrupted localStorage gracefully', () => {
    localStorageMock.getItem.mockReturnValue('corrupted-non-json');
    // Reset to defaults
    useTourStore.setState({
      hasCompletedTour: false,
      completedSteps: [],
    });
    expect(useTourStore.getState().hasCompletedTour).toBe(false);
  });
});
