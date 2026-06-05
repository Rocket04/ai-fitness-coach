/**
 * useSwipeGesture — touch swipe detection for mobile navigation.
 *
 * Usage:
 *   const { onTouchStart, onTouchEnd } = useSwipeGesture({
 *     onSwipeLeft: () => nextTab(),
 *     onSwipeRight: () => prevTab(),
 *     threshold: 60, // min px to trigger
 *   });
 *   <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>...</div>
 */

import { useRef, useCallback } from 'react';

interface SwipeConfig {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  threshold?: number;
}

export function useSwipeGesture(config: SwipeConfig) {
  const { onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, threshold = 50 } = config;
  const touchStart = useRef<{ x: number; y: number; time: number } | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  }, []);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    const dt = Date.now() - touchStart.current.time;
    touchStart.current = null;

    // Ignore slow drags (>500ms) to avoid accidental swipes during scroll
    if (dt > 500) return;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // Only trigger if horizontal movement dominates
    if (absDx > absDy && absDx > threshold) {
      if (dx > 0) {
        onSwipeRight?.();
      } else {
        onSwipeLeft?.();
      }
    } else if (absDy > absDx && absDy > threshold) {
      if (dy > 0) {
        onSwipeDown?.();
      } else {
        onSwipeUp?.();
      }
    }
  }, [onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, threshold]);

  return { onTouchStart, onTouchEnd };
}
