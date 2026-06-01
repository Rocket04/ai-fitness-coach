import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock localStorage (follows pattern from js/tests/core/storage.test.ts)
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  get length() { return 0; },
  key: vi.fn(),
};
vi.stubGlobal('localStorage', localStorageMock);

// Import after mocking localStorage
const mod = await import('../onboardingStorage.js');
const { isOnboardingCompleted, markOnboardingCompleted, resetOnboardingStatus } = mod;

describe('onboardingStorage', () => {
  beforeEach(() => {
    localStorageMock.getItem.mockReset();
    localStorageMock.setItem.mockReset();
    localStorageMock.removeItem.mockReset();
    localStorageMock.clear.mockReset();
  });

  it('returns false when no onboarding state exists', () => {
    localStorageMock.getItem.mockReturnValue(null);
    expect(isOnboardingCompleted()).toBe(false);
  });

  it('returns false when localStorage has corrupted data', () => {
    localStorageMock.getItem.mockReturnValue('{invalid-json}');
    expect(isOnboardingCompleted()).toBe(false);
  });

  it('returns true after markOnboardingCompleted is called', () => {
    markOnboardingCompleted();
    expect(localStorageMock.setItem).toHaveBeenCalled();
    const callArg = localStorageMock.setItem.mock.calls[0][1];
    const saved = JSON.parse(callArg);
    expect(saved.completed).toBe(true);
  });

  it('persists completedAt timestamp', () => {
    markOnboardingCompleted();
    const callArg = localStorageMock.setItem.mock.calls[0][1];
    const saved = JSON.parse(callArg);
    expect(saved.completedAt).toBeGreaterThan(0);
  });

  it('returns false after resetOnboardingStatus', () => {
    localStorageMock.getItem.mockReturnValue(JSON.stringify({ completed: true, completedAt: Date.now() }));
    expect(isOnboardingCompleted()).toBe(true);

    resetOnboardingStatus();
    localStorageMock.getItem.mockReturnValue(JSON.stringify({ completed: false, completedAt: null }));
    expect(isOnboardingCompleted()).toBe(false);
  });

  it('clears completedAt after reset', () => {
    resetOnboardingStatus();
    const callArg = localStorageMock.setItem.mock.calls[0][1];
    const saved = JSON.parse(callArg);
    expect(saved.completed).toBe(false);
    expect(saved.completedAt).toBeNull();
  });

  it('handles localStorage setItem throwing', () => {
    localStorageMock.setItem.mockImplementation(() => { throw new Error('quota exceeded'); });
    expect(() => markOnboardingCompleted()).not.toThrow();
  });

  it('handles localStorage getItem throwing', () => {
    localStorageMock.getItem.mockImplementation(() => { throw new Error('storage error'); });
    expect(isOnboardingCompleted()).toBe(false);
  });
});
