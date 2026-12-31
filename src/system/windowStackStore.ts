import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Z_LAYERS } from '../kernel/zLayers';

const STACK_MIN = Z_LAYERS.windowBase;
const STACK_MAX = Z_LAYERS.windowMax - 10;

let globalTopZ = STACK_MIN;
let globalOpenCascade = 0;

/**
 * Unified monotonic z-index allocator shared by WindowManager windows and all standalone apps.
 * Bounded strictly inside [Z_LAYERS.windowBase, Z_LAYERS.windowMax - 10] so Taskbar, Start Menu,
 * Flyouts, Context Menus, ChronoDock, and UAC always stay unobstructed above normal windows.
 */
export function claimTopZIndex(): number {
  if (globalTopZ >= STACK_MAX) {
    globalTopZ = STACK_MIN + 20;
  }
  globalTopZ += 1;
  return globalTopZ;
}

export function getTopZIndex(): number {
  return globalTopZ;
}

export function resetWindowStack(): void {
  globalTopZ = STACK_MIN;
  globalOpenCascade = 0;
}

export interface WindowDragResizeOptions {
  open: boolean;
  defaultWidth: number;
  defaultHeight: number;
  minWidth?: number;
  minHeight?: number;
  minTopClearance?: number;
  bottomClearance?: number;
}

export interface WindowDragResizeResult {
  zIndex: number;
  bringToFront: () => void;
  pos: { x: number; y: number };
  size: { w: number; h: number };
  maximized: boolean;
  toggleMaximize: () => void;
  startDrag: (e: React.PointerEvent) => void;
  startResize: (e: React.PointerEvent, edge?: 'se' | 'e' | 's') => void;
  windowStyle: React.CSSProperties;
}

function getSafeViewport(): { vw: number; vh: number } {
  if (typeof window === 'undefined') return { vw: 1280, vh: 800 };
  return { vw: Math.max(320, window.innerWidth), vh: Math.max(320, window.innerHeight) };
}

function computeInitialRect(
  defaultWidth: number,
  defaultHeight: number,
  minWidth: number,
  minHeight: number,
  minTopClearance: number,
  bottomClearance: number,
): { x: number; y: number; w: number; h: number } {
  const { vw, vh } = getSafeViewport();
  const maxW = Math.max(minWidth, vw - 16);
  const maxH = Math.max(minHeight, vh - minTopClearance - bottomClearance);
  const w = Math.round(Math.min(defaultWidth, maxW));
  const h = Math.round(Math.min(defaultHeight, maxH));
  const cascade = (globalOpenCascade % 5) * 20;
  globalOpenCascade += 1;
  const baseX = Math.round((vw - w) / 2) + (cascade - 20);
  const baseY = Math.round(minTopClearance + Math.max(0, (vh - minTopClearance - bottomClearance - h) / 2)) + (cascade - 20);
  const x = Math.max(8, Math.min(baseX, Math.max(8, vw - w - 8)));
  const y = Math.max(minTopClearance, Math.min(baseY, Math.max(minTopClearance, vh - bottomClearance - 48)));
  return { x, y, w, h };
}

export function useWindowDragResize({
  open,
  defaultWidth,
  defaultHeight,
  minWidth = 280,
  minHeight = 180,
  minTopClearance = 60,
  bottomClearance = 48,
}: WindowDragResizeOptions): WindowDragResizeResult {
  const [zIndex, setZIndex] = useState<number>(() => (open ? claimTopZIndex() : STACK_MIN));
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number }>(() =>
    computeInitialRect(defaultWidth, defaultHeight, minWidth, minHeight, minTopClearance, bottomClearance),
  );
  const [maximized, setMaximized] = useState(false);
  const restoreRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setZIndex(claimTopZIndex());
      setMaximized(false);
      restoreRectRef.current = null;
      setRect(
        computeInitialRect(defaultWidth, defaultHeight, minWidth, minHeight, minTopClearance, bottomClearance),
      );
    }
    wasOpenRef.current = open;
  }, [open, defaultWidth, defaultHeight, minWidth, minHeight, minTopClearance, bottomClearance]);

  const bringToFront = useCallback(() => {
    setZIndex(claimTopZIndex());
  }, []);

  const toggleMaximize = useCallback(() => {
    bringToFront();
    setMaximized((prev) => {
      if (prev) {
        if (restoreRectRef.current) {
          setRect(restoreRectRef.current);
        }
        return false;
      }
      restoreRectRef.current = rect;
      const { vw, vh } = getSafeViewport();
      setRect({
        x: 6,
        y: minTopClearance,
        w: Math.max(minWidth, vw - 12),
        h: Math.max(minHeight, vh - minTopClearance - bottomClearance),
      });
      return true;
    });
  }, [bringToFront, rect, minTopClearance, bottomClearance, minWidth, minHeight]);

  const startDrag = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input, select, textarea, a, [data-no-drag="true"]')) return;
      e.preventDefault();
      bringToFront();

      const startX = e.clientX;
      const startY = e.clientY;
      const originX = rect.x;
      const originY = rect.y;
      const originW = rect.w;
      const wasMax = maximized;

      const prevSelect = document.body.style.userSelect;
      document.body.style.userSelect = 'none';

      const onMove = (ev: PointerEvent) => {
        const { vw, vh } = getSafeViewport();
        let nextX = originX + (ev.clientX - startX);
        let nextY = originY + (ev.clientY - startY);
        if (wasMax && restoreRectRef.current) {
          const rw = restoreRectRef.current.w;
          const rh = restoreRectRef.current.h;
          setMaximized(false);
          nextX = Math.max(8, Math.min(ev.clientX - rw / 2, Math.max(8, vw - 120)));
          nextY = Math.max(minTopClearance - 4, Math.min(ev.clientY - 14, Math.max(minTopClearance - 4, vh - 56)));
          setRect({ x: Math.round(nextX), y: Math.round(nextY), w: rw, h: rh });
          return;
        }
        nextX = Math.max(120 - originW, Math.min(nextX, vw - 120));
        nextY = Math.max(minTopClearance - 4, Math.min(nextY, vh - 48));
        setRect((cur) => ({ ...cur, x: Math.round(nextX), y: Math.round(nextY) }));
      };

      const onUp = () => {
        document.body.style.userSelect = prevSelect;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [bringToFront, rect, maximized, minTopClearance],
  );

  const startResize = useCallback(
    (e: React.PointerEvent, edge: 'se' | 'e' | 's' = 'se') => {
      if (e.button !== 0 || maximized) return;
      e.preventDefault();
      e.stopPropagation();
      bringToFront();

      const startX = e.clientX;
      const startY = e.clientY;
      const originW = rect.w;
      const originH = rect.h;
      const originLeft = rect.x;
      const originTop = rect.y;

      const prevSelect = document.body.style.userSelect;
      document.body.style.userSelect = 'none';

      const onMove = (ev: PointerEvent) => {
        const { vw, vh } = getSafeViewport();
        const nextW =
          edge === 's'
            ? originW
            : Math.max(minWidth, Math.min(originW + (ev.clientX - startX), vw - originLeft - 6));
        const nextH =
          edge === 'e'
            ? originH
            : Math.max(minHeight, Math.min(originH + (ev.clientY - startY), vh - originTop - 42));
        setRect((cur) => ({ ...cur, w: Math.round(nextW), h: Math.round(nextH) }));
      };

      const onUp = () => {
        document.body.style.userSelect = prevSelect;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [bringToFront, maximized, rect, minWidth, minHeight],
  );

  const windowStyle: React.CSSProperties = {
    position: 'fixed',
    left: rect.x,
    top: rect.y,
    width: rect.w,
    height: rect.h,
    zIndex,
  };

  return {
    zIndex,
    bringToFront,
    pos: { x: rect.x, y: rect.y },
    size: { w: rect.w, h: rect.h },
    maximized,
    toggleMaximize,
    startDrag,
    startResize,
    windowStyle,
  };
}

export const StandaloneWindowResizeGrip: React.FC<{
  onPointerDown: (e: React.PointerEvent, edge?: 'se' | 'e' | 's') => void;
  light?: boolean;
}> = ({ onPointerDown, light = false }) =>
  React.createElement(
    'div',
    {
      'data-no-drag': 'true',
      onPointerDown: (e: React.PointerEvent) => onPointerDown(e, 'se'),
      title: 'Resize',
      style: {
        position: 'absolute',
        right: 1,
        bottom: 1,
        width: 15,
        height: 15,
        cursor: 'nwse-resize',
        zIndex: 5,
        touchAction: 'none',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        padding: 2,
      },
    },
    React.createElement(
      'svg',
      { width: 11, height: 11, viewBox: '0 0 11 11', 'aria-hidden': true },
      React.createElement('path', {
        d: 'M10 1L1 10M10 4.5L4.5 10M10 8L8 10',
        stroke: light ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.5)',
        strokeWidth: 1.2,
        strokeLinecap: 'round',
      }),
    ),
  );
