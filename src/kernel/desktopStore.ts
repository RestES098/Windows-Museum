import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ERA_CONFIG } from './eraConfig';
import { EraId, IconSizeVariant, SortField } from './types';
import { VFS_IDS } from './vfs';

export interface GridPos {
  col: number;
  row: number;
}

export function getCellDimensions(size: IconSizeVariant): { w: number; h: number } {
  switch (size) {
    case 'small':
      return { w: 78, h: 68 };
    case 'large':
      return { w: 108, h: 114 };
    case 'medium':
    default:
      return { w: 94, h: 92 };
  }
}

export function getSystemDesktopIcons(era: EraId): string[] {
  if (era === '1.0') {
    return ['sys:computer'];
  }
  if (era === '95' || era === 'xp') {
    return ['sys:computer', 'sys:documents', 'sys:recycle'];
  }
  return ['sys:computer', 'sys:recycle'];
}

export function computeDesktopLayout(
  itemIds: string[],
  positions: Record<string, GridPos>,
  autoArrange: boolean,
  maxRows: number,
): Record<string, GridPos> {
  const rowsPerCol = Math.max(1, maxRows);
  const result: Record<string, GridPos> = {};
  const occupied = new Set<string>();

  const keyOf = (col: number, row: number) => `${col},${row}`;

  if (!autoArrange) {
    for (const id of itemIds) {
      const saved = positions[id];
      if (saved && saved.col >= 0 && saved.row >= 0 && saved.row < rowsPerCol) {
        const k = keyOf(saved.col, saved.row);
        if (!occupied.has(k)) {
          result[id] = saved;
          occupied.add(k);
        }
      }
    }
  }

  let cursorCol = 0;
  let cursorRow = 0;
  for (const id of itemIds) {
    if (result[id]) continue;
    while (occupied.has(keyOf(cursorCol, cursorRow))) {
      cursorRow++;
      if (cursorRow >= rowsPerCol) {
        cursorRow = 0;
        cursorCol++;
      }
    }
    result[id] = { col: cursorCol, row: cursorRow };
    occupied.add(keyOf(cursorCol, cursorRow));
  }

  return result;
}

export function getDesktopMaxRows(viewportHeight: number, era: EraId, cellH: number): number {
  const taskbarH = ERA_CONFIG[era].taskbar.height;
  const usable = Math.max(cellH, viewportHeight - taskbarH - 20);
  return Math.max(1, Math.floor(usable / cellH));
}

export function isSystemDesktopId(id: string): boolean {
  return id === 'sys:computer' || id === 'sys:recycle' || id === 'sys:documents';
}

export function systemIdToVfsId(id: string): string {
  if (id === 'sys:computer') return VFS_IDS.computer;
  if (id === 'sys:recycle') return VFS_IDS.recycle;
  if (id === 'sys:documents') return VFS_IDS.documents;
  return id;
}

interface DesktopStore {
  positions: Record<string, GridPos>;
  selection: string[];
  sortBy: SortField;
  renamingId: string | null;
  setSelection: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  setPosition: (id: string, pos: GridPos, swapWithId?: string, prevPos?: GridPos) => void;
  setSortBy: (sortBy: SortField) => void;
  setRenamingId: (id: string | null) => void;
  resetPositions: () => void;
}

export const useDesktopStore = create<DesktopStore>()(
  persist(
    (set) => ({
      positions: {},
      selection: [],
      sortBy: 'name',
      renamingId: null,
      setSelection: (selection) => set({ selection }),
      toggleSelect: (id) =>
        set((s) => ({
          selection: s.selection.includes(id)
            ? s.selection.filter((x) => x !== id)
            : [...s.selection, id],
        })),
      clearSelection: () => set({ selection: [] }),
      setPosition: (id, pos, swapWithId, prevPos) =>
        set((s) => {
          const next = { ...s.positions, [id]: pos };
          if (swapWithId && prevPos) {
            next[swapWithId] = prevPos;
          }
          return { positions: next };
        }),
      setSortBy: (sortBy) => set({ sortBy }),
      setRenamingId: (renamingId) => set({ renamingId }),
      resetPositions: () => set({ positions: {} }),
    }),
    {
      name: 'winsim-desktop',
      version: 1,
      partialize: (s) => ({
        positions: s.positions,
        sortBy: s.sortBy,
      }),
    },
  ),
);
