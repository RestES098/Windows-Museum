import { ERA_CONFIG } from './eraConfig';
import { EraId, Rect, SnapLayoutId, SnapZone } from './types';

export interface ViewportSize {
  w: number;
  h: number;
}

export function workArea(viewport: ViewportSize, era: EraId): Rect {
  const cfg = ERA_CONFIG[era];
  const h = Math.max(100, viewport.h - cfg.taskbar.height);
  return { x: 0, y: 0, w: Math.max(200, viewport.w), h };
}

export function clampWindow(
  rect: Rect,
  viewport: ViewportSize,
  era: EraId = '95',
): Rect {
  const cfg = ERA_CONFIG[era];
  const area = workArea(viewport, era);
  const titleH = cfg.titlebarHeight;
  const minVisibleX = Math.min(40, rect.w);

  const minX = -rect.w + minVisibleX;
  const maxX = area.w - minVisibleX;
  const x = Math.max(minX, Math.min(maxX, rect.x));

  const maxY = Math.max(0, area.h - titleH);
  const y = Math.max(0, Math.min(maxY, rect.y));

  return {
    x: Math.round(x),
    y: Math.round(y),
    w: Math.round(rect.w),
    h: Math.round(rect.h),
  };
}

export function snapZoneAt(
  px: number,
  py: number,
  viewport: ViewportSize,
): SnapZone | null {
  const edge = 8;
  if (py <= edge && py >= 0) return 'top';
  if (px <= edge && px >= 0) return 'left';
  if (px >= viewport.w - edge && px <= viewport.w) return 'right';
  return null;
}

export function snapBounds(zone: SnapZone, area: Rect): Rect {
  if (zone === 'top') {
    return { x: area.x, y: area.y, w: area.w, h: area.h };
  }
  const halfW = Math.floor(area.w / 2);
  const halfH = Math.floor(area.h / 2);
  if (zone === 'left') {
    return { x: area.x, y: area.y, w: halfW, h: area.h };
  }
  if (zone === 'right') {
    return { x: area.x + halfW, y: area.y, w: area.w - halfW, h: area.h };
  }
  if (zone === 'top-left') {
    return { x: area.x, y: area.y, w: halfW, h: halfH };
  }
  if (zone === 'top-right') {
    return { x: area.x + halfW, y: area.y, w: area.w - halfW, h: halfH };
  }
  if (zone === 'bottom-left') {
    return { x: area.x, y: area.y + halfH, w: halfW, h: area.h - halfH };
  }
  return {
    x: area.x + halfW,
    y: area.y + halfH,
    w: area.w - halfW,
    h: area.h - halfH,
  };
}

export function layoutSlots(layoutId: SnapLayoutId, area: Rect): Rect[] {
  switch (layoutId) {
    case '50-50': {
      const w1 = Math.floor(area.w / 2);
      const w2 = area.w - w1;
      return [
        { x: area.x, y: area.y, w: w1, h: area.h },
        { x: area.x + w1, y: area.y, w: w2, h: area.h },
      ];
    }
    case '66-33': {
      const w1 = Math.floor((area.w * 2) / 3);
      const w2 = area.w - w1;
      return [
        { x: area.x, y: area.y, w: w1, h: area.h },
        { x: area.x + w1, y: area.y, w: w2, h: area.h },
      ];
    }
    case '3col': {
      const w1 = Math.floor(area.w / 3);
      const w2 = Math.floor(area.w / 3);
      const w3 = area.w - w1 - w2;
      return [
        { x: area.x, y: area.y, w: w1, h: area.h },
        { x: area.x + w1, y: area.y, w: w2, h: area.h },
        { x: area.x + w1 + w2, y: area.y, w: w3, h: area.h },
      ];
    }
    case '4quad': {
      const w1 = Math.floor(area.w / 2);
      const w2 = area.w - w1;
      const h1 = Math.floor(area.h / 2);
      const h2 = area.h - h1;
      return [
        { x: area.x, y: area.y, w: w1, h: h1 },
        { x: area.x + w1, y: area.y, w: w2, h: h1 },
        { x: area.x, y: area.y + h1, w: w1, h: h2 },
        { x: area.x + w1, y: area.y + h1, w: w2, h: h2 },
      ];
    }
  }
}

export function computeTiling(
  ids: string[],
  area: Rect,
  ratio: number,
): Record<string, Rect> {
  const result: Record<string, Rect> = {};
  const n = ids.length;
  if (n === 0) return result;

  if (n === 1) {
    result[ids[0]] = { x: area.x, y: area.y, w: area.w, h: area.h };
    return result;
  }

  const clampedRatio = Math.max(0.2, Math.min(0.8, ratio));
  const leftW = Math.round(area.w * clampedRatio);
  const rightW = area.w - leftW;

  result[ids[0]] = { x: area.x, y: area.y, w: leftW, h: area.h };

  if (n === 2) {
    result[ids[1]] = { x: area.x + leftW, y: area.y, w: rightW, h: area.h };
    return result;
  }

  const rightIds = ids.slice(1);
  const rows = rightIds.length;
  const baseRowH = Math.floor(area.h / rows);
  let curY = area.y;

  for (let i = 0; i < rows; i++) {
    const isLast = i === rows - 1;
    const h = isLast ? area.y + area.h - curY : baseRowH;
    result[rightIds[i]] = {
      x: area.x + leftW,
      y: curY,
      w: rightW,
      h,
    };
    curY += h;
  }

  return result;
}
