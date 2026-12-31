import { describe, expect, it } from 'vitest';
import {
  clampWindow,
  computeTiling,
  layoutSlots,
  snapBounds,
  snapZoneAt,
  workArea,
} from './geometry';
import { Rect } from './types';

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

describe('geometry pure math', () => {
  it('computes workArea per era taskbar height', () => {
    expect(workArea({ w: 1280, h: 800 }, '95')).toEqual({ x: 0, y: 0, w: 1280, h: 772 });
    expect(workArea({ w: 1280, h: 800 }, '1.0')).toEqual({ x: 0, y: 0, w: 1280, h: 736 });
    expect(workArea({ w: 1280, h: 800 }, '3.1')).toEqual({ x: 0, y: 0, w: 1280, h: 800 });
  });

  it('clamps windows keeping at least 40px of titlebar visible', () => {
    const vp = { w: 1000, h: 700 };
    const clampedLeft = clampWindow({ x: -500, y: -20, w: 400, h: 300 }, vp, '95');
    expect(clampedLeft.x).toBe(-360);
    expect(clampedLeft.y).toBe(0);

    const clampedBottom = clampWindow({ x: 1200, y: 900, w: 400, h: 300 }, vp, '95');
    expect(clampedBottom.x).toBe(960);
    expect(clampedBottom.y).toBe(700 - 28 - 22);
  });

  it('detects snap zones and computes snap bounds', () => {
    const vp = { w: 1200, h: 800 };
    expect(snapZoneAt(4, 300, vp)).toBe('left');
    expect(snapZoneAt(1196, 300, vp)).toBe('right');
    expect(snapZoneAt(600, 3, vp)).toBe('top');
    expect(snapZoneAt(600, 300, vp)).toBeNull();

    const area = workArea(vp, '7');
    expect(snapBounds('left', area)).toEqual({ x: 0, y: 0, w: 600, h: 760 });
    expect(snapBounds('right', area)).toEqual({ x: 600, y: 0, w: 600, h: 760 });
    expect(snapBounds('top', area)).toEqual(area);
  });

  it('computes layoutSlots with exact area coverage', () => {
    const area: Rect = { x: 0, y: 0, w: 1201, h: 753 };
    for (const id of ['50-50', '66-33', '3col', '4quad'] as const) {
      const slots = layoutSlots(id, area);
      const totalArea = slots.reduce((sum, r) => sum + r.w * r.h, 0);
      expect(totalArea).toBe(area.w * area.h);
      for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
          expect(rectsOverlap(slots[i], slots[j])).toBe(false);
        }
      }
    }
  });

  it('computes Windows 1.0 tiling without overlaps or gaps for n=1..5', () => {
    const area: Rect = { x: 0, y: 0, w: 1280, h: 736 };
    for (let n = 1; n <= 5; n++) {
      const ids = Array.from({ length: n }, (_, i) => `w${i}`);
      const tiles = computeTiling(ids, area, 0.5);
      const rects = ids.map((id) => tiles[id]);
      const sumArea = rects.reduce((acc, r) => acc + r.w * r.h, 0);
      expect(sumArea).toBe(area.w * area.h);
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          expect(rectsOverlap(rects[i], rects[j])).toBe(false);
        }
      }
    }
  });
});
