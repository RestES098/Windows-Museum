import React from 'react';
import type { ContextMenuItem } from '../../components/ContextMenu';
import type { EraId, VFSNode } from '../../kernel/types';
import type { DrivePropsTarget } from './ExplorerDriveDialog';
import type { EraStorageSpec } from './explorerDriveMeta';

/**
 * Splits filenames at natural delimiters (`_`, `-`, `.`, spaces) inserting `<wbr />`
 * so long names wrap cleanly WITHOUT breaking mid-word or leaving 1-2 char orphan fragments.
 */
export function renderSmartFilename(name: string): React.ReactNode {
  const parts = name.split(/([_\-. ])/).filter((p) => p.length > 0);
  if (parts.length <= 1) return name;
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const isDelim = part === '_' || part === '-' || part === '.' || part === ' ';
    nodes.push(part);
    if (isDelim && i + 1 < parts.length) {
      const next = parts[i + 1];
      const isLastShortTail = i + 2 >= parts.length && next.length <= 2;
      if (!isLastShortTail) {
        nodes.push(React.createElement('wbr', { key: `w-${i}` }));
      }
    }
  }
  return nodes;
}

export type ExplorerViewMode = 'icons' | 'list' | 'details';

export interface ExplorerController {
  windowId: string;
  era: EraId;
  currentId: string;
  items: VFSNode[];
  nodes: Record<string, VFSNode>;
  selectedId: string | null;
  selectedIds?: string[];
  cutIds?: string[];
  setSelectedId: (id: string | null) => void;
  renamingId: string | null;
  renameDraft: string;
  setRenameDraft: (val: string) => void;
  commitRename: (id: string) => void;
  cancelRename: () => void;
  viewMode: ExplorerViewMode;
  setViewMode: (mode: ExplorerViewMode) => void;
  addressDraft: string;
  setAddressDraft: (val: string) => void;
  handleAddressSubmit: (e: React.FormEvent) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  canBack: boolean;
  canForward: boolean;
  canUp: boolean;
  goBack: () => void;
  goForward: () => void;
  goUp: () => void;
  navigateTo: (folderId: string) => void;
  handleItemOpen: (item: VFSNode) => void;
  isRecycleView: boolean;
  isReadOnlyView: boolean;
  createNewFolder: () => void;
  createNewTextFile: () => void;
  deleteSelected: () => void;
  restoreSelected: () => void;
  emptyRecycle: () => void;
  openContextMenu: (e: React.MouseEvent, target?: VFSNode) => void;
  openDriveContextMenu?: (e: React.MouseEvent, letter: 'A' | 'C' | 'D' | 'E' | 'F' | 'G') => void;
  openSystemProperties: () => void;
  openDisplayProperties: () => void;
  openDialUp: () => void;
  openControlPanel: () => void;
  openProgramsFeatures: () => void;
  startRenameSelected: () => void;
  driveDName: string;
  driveDEmpty: boolean;
  singleClickOpen?: boolean;
  showFileExtensions?: boolean;
  showHiddenFiles?: boolean;
  toggleHiddenFiles?: () => void;
  toggleFileExtensions?: () => void;
  formatLabel?: (name: string, kind: VFSNode['kind']) => string;
  storageSpec?: EraStorageSpec;
  openDriveProperties?: (target: DrivePropsTarget) => void;
  usbInserted?: boolean;
  win9xEdition?: '95' | '98';
  darkMode?: boolean;
  statusText: string;
  ctxMenu: { x: number; y: number; items: ContextMenuItem[] } | null;
  closeContextMenu: () => void;
}

/**
 * Phase 5C-1 / 5M: Lightweight non-hook long-press helper for Explorer item/drive lists
 * so touch users can long-press inside `.map()` loops without violating React hook rules.
 */
export function makeExplorerLongPressProps(
  onTrigger: (clientX: number, clientY: number) => void,
  delayMs = 480,
) {
  let timer: number | null = null;
  let sx = 0;
  let sy = 0;
  let fired = false;

  const clear = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  };

  return {
    onTouchStart: (e: React.TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      fired = false;
      clear();
      timer = window.setTimeout(() => {
        timer = null;
        fired = true;
        try {
          navigator.vibrate?.(12);
        } catch {
          /* ignore */
        }
        onTrigger(sx, sy);
      }, delayMs);
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (timer === null || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (Math.hypot(t.clientX - sx, t.clientY - sy) > 10) clear();
    },
    onTouchEnd: () => {
      clear();
    },
    onTouchCancel: () => {
      clear();
    },
    didFireLongPress: () => {
      const f = fired;
      fired = false;
      return f;
    },
  };
}
