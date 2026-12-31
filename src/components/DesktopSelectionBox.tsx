import React, { useEffect, useState } from 'react';
import { useDesktopStore } from '../kernel/desktopStore';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useVFS, VFS_IDS } from '../kernel/vfs';

interface LassoRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DRAG_THRESHOLD_PX = 4;

const IGNORE_SELECTOR = [
  '[data-desktop-icon]',
  '.wm-window',
  '[role="dialog"]',
  '[role="menu"]',
  'button',
  'input',
  'textarea',
  'select',
  'a',
  '[data-chrono-dock]',
  '[data-taskbar]',
  '[data-std-cursor]',
  '.sim-taskbar',
].join(',');

function getEraLassoStyle(era: EraId): React.CSSProperties {
  switch (era) {
    case '1.0':
      return {
        border: '1px dashed #00E5FF',
        background: 'transparent',
        borderRadius: 0,
      };
    case '3.1':
      return {
        border: '1px dotted #000000',
        boxShadow: '0 0 0 1px rgba(255,255,255,0.45)',
        background: 'transparent',
        borderRadius: 0,
      };
    case '95':
      return {
        border: '1px dotted rgba(255, 255, 255, 0.9)',
        background: 'transparent',
        mixBlendMode: 'difference',
        borderRadius: 0,
      };
    case 'xp':
      return {
        border: '1px solid #316AC5',
        background: 'rgba(49, 106, 197, 0.28)',
        borderRadius: 0,
      };
    case 'vista':
    case '7':
      return {
        border: '1px solid rgba(51, 153, 255, 0.85)',
        background: 'rgba(51, 153, 255, 0.22)',
        borderRadius: 1,
      };
    case '8':
      return {
        border: '1px solid #00ADEF',
        background: 'rgba(0, 173, 239, 0.24)',
        borderRadius: 0,
      };
    case '10':
      return {
        border: '1px solid rgba(56, 189, 248, 0.85)',
        background: 'rgba(0, 120, 212, 0.20)',
        borderRadius: 0,
      };
    case '11':
    default:
      return {
        border: '1px solid rgba(56, 189, 248, 0.85)',
        background: 'rgba(0, 120, 212, 0.20)',
        borderRadius: 2,
      };
  }
}

function buildLabelToDesktopIdMap(era: EraId): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const add = (label: string, id: string) => {
    const key = label.trim().toLowerCase();
    const existing = map.get(key) ?? [];
    if (!existing.includes(id)) existing.push(id);
    map.set(key, existing);
  };

  // System icons across all eras
  add('My Computer', 'sys:computer');
  add('Computer', 'sys:computer');
  add('This PC', 'sys:computer');
  add('MS-DOS Executive', 'sys:computer');
  add('Program Manager', 'sys:computer');
  add('My Documents', 'sys:documents');
  add('Documents', 'sys:documents');
  add('Recycle Bin', 'sys:recycle');
  add('Trash', 'sys:recycle');
  add('سطل زباله', 'sys:recycle');

  // Dynamic VFS children on Desktop
  const nodes = useVFS.getState().nodes;
  for (const node of Object.values(nodes)) {
    if (node.parentId === VFS_IDS.desktop && !node.deletedAt) {
      add(node.name, node.id);
    }
  }
  // Keep unused era param referenced cleanly for future era-specific aliases
  void era;
  return map;
}

export const DesktopSelectionBox: React.FC = () => {
  const era = useSystem((s) => s.era);
  const [rect, setRect] = useState<LassoRect | null>(null);

  useEffect(() => {
    let dragging = false;
    let active = false;
    let startX = 0;
    let startY = 0;
    let baseSelection: string[] = [];

    const setScreenFlag = (on: boolean) => {
      const screen = document.querySelector('.sim-screen');
      if (!screen) return;
      if (on) screen.setAttribute('data-lasso-active', 'true');
      else screen.removeAttribute('data-lasso-active');
    };

    const isEligibleTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      if (target.closest(IGNORE_SELECTOR)) return false;
      // Accept drags strictly on empty desktop surface
      return (
        target.matches('[data-testid="desktop-canvas"]') ||
        target.classList.contains('sim-screen')
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!isEligibleTarget(e.target)) return;

      dragging = true;
      active = false;
      startX = e.clientX;
      startY = e.clientY;
      const additive = e.shiftKey || e.ctrlKey || e.metaKey;
      baseSelection = additive ? [...useDesktopStore.getState().selection] : [];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const rx = Math.min(startX, e.clientX);
      const ry = Math.min(startY, e.clientY);
      const rw = Math.abs(e.clientX - startX);
      const rh = Math.abs(e.clientY - startY);

      if (!active && rw < DRAG_THRESHOLD_PX && rh < DRAG_THRESHOLD_PX) return;

      if (!active) {
        active = true;
        setScreenFlag(true);
      }

      setRect({ x: rx, y: ry, w: rw, h: rh });

      // Live AABB intersection against every rendered desktop icon
      const iconEls = document.querySelectorAll<HTMLElement>('[data-desktop-icon]');
      const labelMap = buildLabelToDesktopIdMap(useSystem.getState().era);
      const hitIds: string[] = [];

      iconEls.forEach((el) => {
        const b = el.getBoundingClientRect();
        const overlaps = b.left < rx + rw && b.right > rx && b.top < ry + rh && b.bottom > ry;
        if (!overlaps) return;

        const explicitId = el.getAttribute('data-desktop-icon-id');
        if (explicitId) {
          hitIds.push(explicitId);
          return;
        }
        const label = (el.getAttribute('data-desktop-icon') ?? '').trim().toLowerCase();
        const mapped = labelMap.get(label);
        if (mapped && mapped.length > 0) {
          for (const id of mapped) {
            if (!hitIds.includes(id)) hitIds.push(id);
          }
        }
      });

      const merged = Array.from(new Set([...baseSelection, ...hitIds]));
      useDesktopStore.getState().setSelection(merged);
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (active) {
        active = false;
        setScreenFlag(false);
        setRect(null);
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('pointerup', endDrag, true);
    window.addEventListener('pointercancel', endDrag, true);

    return () => {
      setScreenFlag(false);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', endDrag, true);
      window.removeEventListener('pointercancel', endDrag, true);
    };
  }, []);

  if (!rect) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="era-desktop-lasso"
      className="fixed pointer-events-none"
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        zIndex: 65,
        ...getEraLassoStyle(era),
      }}
    />
  );
};
