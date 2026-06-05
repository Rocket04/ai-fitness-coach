/**
 * useHaptic — lightweight haptic feedback for mobile PWA
 * Falls back silently on desktop / unsupported devices.
 *
 * Usage:
 *   const haptic = useHaptic();
 *   haptic.light();  // subtle tap
 *   haptic.medium(); // selection change
 *   haptic.heavy();  // confirmation / success
 *   haptic.success(); // celebration (pattern)
 */

type HapticPattern = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

function hasVibration(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator;
}

function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate(pattern);
  } catch {
    // Silently ignore on unsupported devices
  }
}

const PATTERNS: Record<HapticPattern, number | number[]> = {
  light: 10,
  medium: 20,
  heavy: 40,
  success: [15, 50, 15, 50, 30],
  warning: [30, 100, 30],
  error: [50, 50, 50],
};

export function useHaptic() {
  return {
    light: () => vibrate(PATTERNS.light),
    medium: () => vibrate(PATTERNS.medium),
    heavy: () => vibrate(PATTERNS.heavy),
    success: () => vibrate(PATTERNS.success),
    warning: () => vibrate(PATTERNS.warning),
    error: () => vibrate(PATTERNS.error),

    /** Fire haptic if condition is met (convenience) */
    fire: (pattern: HapticPattern) => vibrate(PATTERNS[pattern]),

    /** Check if haptic is available */
    available: hasVibration(),
  };
}
