/**
 * Phase 5M: Precision Touch Long-Press Hook
 * - Triggers `onLongPress(clientX, clientY)` after `delayMs` (default 480ms).
 * - Cancels cleanly when finger moves > `moveThresholdPx` (default 10px) so normal scrolling never misfires.
 * - Suppresses the phantom click that mobile browsers emit right after a long-press.
 * - Calls subtle haptic `navigator.vibrate?.(12)` when supported.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export interface UseLongPressOptions {
  delayMs?: number;
  moveThresholdPx?: number;
  disabled?: boolean;
}

export interface LongPressHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onTouchCancel: () => void;
  consumeLongPressClick: () => boolean;
  isHolding: boolean;
}

export function useLongPress(
  onLongPress: (clientX: number, clientY: number) => void,
  options: UseLongPressOptions = {},
): LongPressHandlers {
  const { delayMs = 480, moveThresholdPx = 10, disabled = false } = options;
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const triggeredRef = useRef(false);
  const [isHolding, setIsHolding] = useState(false);

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startRef.current = null;
    setIsHolding(false);
  }, []);

  useEffect(() => clear, [clear]);

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || e.touches.length !== 1) return;
      const t = e.touches[0];
      triggeredRef.current = false;
      startRef.current = { x: t.clientX, y: t.clientY };
      setIsHolding(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        triggeredRef.current = true;
        setIsHolding(false);
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(12);
          }
        } catch {
          /* ignore */
        }
        onLongPress(t.clientX, t.clientY);
      }, delayMs);
    },
    [disabled, delayMs, onLongPress],
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!startRef.current || e.touches.length !== 1) {
        clear();
        return;
      }
      const t = e.touches[0];
      const dist = Math.hypot(t.clientX - startRef.current.x, t.clientY - startRef.current.y);
      if (dist > moveThresholdPx) {
        clear();
      }
    },
    [moveThresholdPx, clear],
  );

  const onTouchEnd = useCallback(() => {
    clear();
  }, [clear]);

  const onTouchCancel = useCallback(() => {
    clear();
  }, [clear]);

  const consumeLongPressClick = useCallback(() => {
    if (!triggeredRef.current) return false;
    triggeredRef.current = false;
    return true;
  }, []);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
    consumeLongPressClick,
    isHolding,
  };
}
