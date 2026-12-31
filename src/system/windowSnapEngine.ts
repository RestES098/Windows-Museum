/**
 * Phase 5A: Microsoft-grade Window Multitasking Physics Engine.
 * Supports drag-to-edge Aero Snap (7–11 + Vista), 4-corner quadrant snap (10/11),
 * Windows 11 Snap Layouts geometry, and Aero Shake horizontal reversal detection.
 */
import type { EraId, Rect, SnapLayoutId, SnapZone } from '../kernel/types';
import { layoutSlots, snapBounds, type ViewportSize } from '../kernel/geometry';

export const SNAP_EDGE_LEFT_PX = 18;
export const SNAP_EDGE_RIGHT_PX = 18;
export const SNAP_EDGE_TOP_PX = 14;
export const SNAP_CORNER_PX = 28;
export const MAX_VIRTUAL_DESKTOPS = 3;

export function supportsAeroSnap(era: EraId): boolean {
  return era === '7' || era === '8' || era === '10' || era === '11';
}

export function supportsCornerSnap(era: EraId): boolean {
  return era === '10' || era === '11';
}

export function supportsAeroShake(era: EraId): boolean {
  return era === '7' || era === '8' || era === '10' || era === '11';
}

export function supportsVirtualDesktops(era: EraId): boolean {
  return era === '10' || era === '11';
}

/**
 * Detects the active snap zone from pointer coordinates.
 * Win 10/11 add 4-corner quadrant snapping within 28px of screen corners.
 */
export function detectEdgeSnapZone(
  px: number,
  py: number,
  viewport: ViewportSize,
  era: EraId,
): SnapZone | null {
  if (!supportsAeroSnap(era)) return null;
  if (px < 0 || py < 0 || px > viewport.w || py > viewport.h) return null;

  if (supportsCornerSnap(era)) {
    const nearLeft = px <= SNAP_CORNER_PX;
    const nearRight = px >= viewport.w - SNAP_CORNER_PX;
    const nearTop = py <= SNAP_CORNER_PX;
    const nearBottom = py >= viewport.h - SNAP_CORNER_PX;

    if (nearLeft && nearTop) return 'top-left';
    if (nearRight && nearTop) return 'top-right';
    if (nearLeft && nearBottom) return 'bottom-left';
    if (nearRight && nearBottom) return 'bottom-right';
  }

  if (py <= SNAP_EDGE_TOP_PX) return 'top';
  if (px <= SNAP_EDGE_LEFT_PX) return 'left';
  if (px >= viewport.w - SNAP_EDGE_RIGHT_PX) return 'right';
  return null;
}

export function computeExtendedSnapBounds(zone: SnapZone, area: Rect): Rect {
  return snapBounds(zone, area);
}

export interface SnapLayoutMeta {
  id: SnapLayoutId;
  labelEn: string;
  labelFa: string;
  gridClass: string;
  slotClasses: string[];
}

export const SNAP_LAYOUT_DEFS: SnapLayoutMeta[] = [
  {
    id: '50-50',
    labelEn: '50 / 50 Split',
    labelFa: 'تقسیم مساوی ۵۰/۵۰',
    gridClass: 'grid-cols-2 grid-rows-1',
    slotClasses: ['', ''],
  },
  {
    id: '66-33',
    labelEn: '66 / 33 Split',
    labelFa: 'نامتقارن ۶۶/۳۳',
    gridClass: 'grid-cols-3 grid-rows-1',
    slotClasses: ['col-span-2', 'col-span-1'],
  },
  {
    id: '3col',
    labelEn: '3-Column Equal',
    labelFa: 'چیدمان ۳ ستونه',
    gridClass: 'grid-cols-3 grid-rows-1',
    slotClasses: ['', '', ''],
  },
  {
    id: '4quad',
    labelEn: '4-Quadrant Grid',
    labelFa: 'شبکه ۴گانه ۲×۲',
    gridClass: 'grid-cols-2 grid-rows-2',
    slotClasses: ['', '', '', ''],
  },
];

export function computeWin11LayoutSlots(layoutId: SnapLayoutId, area: Rect): Rect[] {
  return layoutSlots(layoutId, area);
}

export interface AeroShakeDetector {
  /** Feed pointer X coordinates during titlebar drag. Returns true on the exact frame Shake triggers. */
  push: (clientX: number, timestampMs?: number) => boolean;
  reset: () => void;
}

/**
 * Detects authentic Windows Aero Shake:
 * >= 3 horizontal direction reversals within 650ms, each swing >= 28px.
 */
export function createAeroShakeDetector(initialX: number): AeroShakeDetector {
  let anchorX = initialX;
  let lastDir = 0;
  let reversals: number[] = [];
  let triggered = false;

  return {
    push(clientX: number, timestampMs = Date.now()) {
      if (triggered) return false;
      const dx = clientX - anchorX;
      if (Math.abs(dx) < 28) return false;

      const dir = dx > 0 ? 1 : -1;
      if (lastDir !== 0 && dir !== lastDir) {
        reversals = [...reversals.filter((t) => timestampMs - t <= 650), timestampMs];
        if (reversals.length >= 3) {
          triggered = true;
          return true;
        }
      }
      lastDir = dir;
      anchorX = clientX;
      return false;
    },
    reset() {
      lastDir = 0;
      reversals = [];
      triggered = false;
    },
  };
}
