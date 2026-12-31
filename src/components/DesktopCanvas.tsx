import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { BaselineIconKind } from '../eras/baseline/icons';
import { ERA_WALLPAPERS } from '../eras/wallpapers';
import { openNode } from '../kernel/commands';
import {
  GridPos,
  computeDesktopLayout,
  getCellDimensions,
  getDesktopMaxRows,
  getSystemDesktopIcons,
  isSystemDesktopId,
  systemIdToVfsId,
} from '../kernel/desktopStore';
import { useDesktopStore } from '../kernel/desktopStore';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { IconSizeVariant, type AppId, VFSNode } from '../kernel/types';
import { VFS_IDS, getChildren, getDisplayName, getNodeSizeBytes, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { emitOsNotification } from '../system/EraNotificationToast';
import { useFileClipboard } from '../system/fileClipboard';
import {
  getShellVerbsForTarget,
  openFilePropertiesDialog,
  openShellActionModal,
  type ShellVerb,
  togglePinStart,
  togglePinTaskbar,
  useShellPins,
} from '../system/shellVerbRegistry';
import { useSystemSettings } from '../system/systemSettingsStore';
import {
  copyNodes,
  exportNodeToRealPc,
  getVfsPath,
  importRealFiles,
  isImageNode,
  openImageViewer,
  rotateImageNode,
  setCustomWallpaperDataUrl,
  VFS_ROOT_E_ID,
} from '../system/vfsStore';
import { EraContextMenu } from '../shell/EraContextMenu';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { ShellContextMenu } from './ShellContextMenu';
import { DesktopIcon } from './DesktopIcon';
import { useRealismStore } from './realismStore';
import { openRetroMessenger } from '../apps/RetroMessengerApp';

interface DesktopItem {
  id: string;
  label: string;
  iconKind: BaselineIconKind;
  isSystem: boolean;
  vfsNode?: VFSNode;
}

export const DesktopCanvas: React.FC = () => {
  const era = useSystem((s) => s.era);
  const nodes = useVFS((s) => s.nodes);
  const createFolder = useVFS((s) => s.createFolder);
  const createFile = useVFS((s) => s.createFile);
  const renameVFS = useVFS((s) => s.rename);
  const moveVFS = useVFS((s) => s.move);
  const recycleVFS = useVFS((s) => s.recycle);
  const removeForeverVFS = useVFS((s) => s.removeForever);
  const emptyRecycleBin = useVFS((s) => s.emptyRecycleBin);

  const clipboardMode = useFileClipboard((s) => s.mode);
  const clipboardIds = useFileClipboard((s) => s.itemIds);
  const setClipboardCopy = useFileClipboard((s) => s.setCopy);
  const setClipboardCut = useFileClipboard((s) => s.setCut);
  const pasteClipboardInto = useFileClipboard((s) => s.pasteInto);
  const recordUndo = useFileClipboard((s) => s.recordUndo);

  const positions = useDesktopStore((s) => s.positions);
  const selection = useDesktopStore((s) => s.selection);
  const sortBy = useDesktopStore((s) => s.sortBy);
  const renamingId = useDesktopStore((s) => s.renamingId);
  const setSelection = useDesktopStore((s) => s.setSelection);
  const toggleSelect = useDesktopStore((s) => s.toggleSelect);
  const clearSelection = useDesktopStore((s) => s.clearSelection);
  const setPosition = useDesktopStore((s) => s.setPosition);
  const setSortBy = useDesktopStore((s) => s.setSortBy);
  const setRenamingId = useDesktopStore((s) => s.setRenamingId);
  const resetPositions = useDesktopStore((s) => s.resetPositions);

  const [, setIconSize] = useSimSetting<IconSizeVariant>('DesktopIconSize', 'medium');
  const { settings: sysSettings, update: updateSys } = useSystemSettings();
  const iconSize: IconSizeVariant = sysSettings.desktopIconSize;
  const [autoArrange, setAutoArrange] = useSimSetting<number>('AutoArrange', 0);
  const [activeWallpaper, setActiveWallpaper] = useEraSetting(era, 'ActiveWallpaper', 'default');
  const [themeVariant] = useEraSetting(era, 'ThemeVariant', 'Default');
  const [, setCustomWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const isLightWin11 =
    era === '11' &&
    (activeWallpaper === 'bloom-light' ||
      (activeWallpaper === 'default' && themeVariant !== 'Dark'));

  const [vpHeight, setVpHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800,
  );
  const [dockTopOffset, setDockTopOffset] = useState(108);
  const [fileDragOver, setFileDragOver] = useState(false);

  useEffect(() => {
    const measureDock = () => {
      const dock = document.querySelector<HTMLElement>('[data-testid="chrono-dock"]');
      if (!dock) {
        setDockTopOffset(20);
        return;
      }
      const rect = dock.getBoundingClientRect();
      setDockTopOffset(rect.height > 12 ? Math.max(20, Math.round(rect.bottom + 12)) : 20);
    };
    measureDock();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureDock) : null;
    const dockEl = document.querySelector('[data-testid="chrono-dock"]');
    if (ro && dockEl) ro.observe(dockEl);
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(measureDock) : null;
    if (mo && document.body) mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', measureDock);
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measureDock);
    };
  }, [era]);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [dragState, setDragState] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [dropHoverId, setDropHoverId] = useState<string | null>(null);
  const [permDeleteIds, setPermDeleteIds] = useState<string[]>([]);
  const pins = useShellPins();
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null);
  const [shellMenu, setShellMenu] = useState<{
    x: number;
    y: number;
    item: DesktopItem;
    expanded: boolean;
  } | null>(null);
  const [desktopMenu, setDesktopMenu] = useState<{ x: number; y: number } | null>(null);
  const [refreshPulse, setRefreshPulse] = useState(false);
  const lang = useRealismStore((s) => s.lang);
  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });
  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const on9x = (ev: Event) => {
      const next = (ev as CustomEvent<'95' | '98'>).detail;
      if (next === '95' || next === '98') setWin9xEdition(next);
    };
    const on8 = (ev: Event) => {
      const next = (ev as CustomEvent<'8' | '8.1'>).detail;
      if (next === '8' || next === '8.1') setWin8Edition(next);
    };
    window.addEventListener('wes:win9x-edition', on9x);
    window.addEventListener('wes:win8-edition', on8);
    return () => {
      window.removeEventListener('wes:win9x-edition', on9x);
      window.removeEventListener('wes:win8-edition', on8);
    };
  }, []);

  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const setGadgetsVisible = useRealismStore((s) => s.setGadgetsVisible);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const recycleConfirmOpen = useRealismStore((s) => s.recycleConfirmOpen);
  const setRecycleConfirmOpen = useRealismStore((s) => s.setRecycleConfirmOpen);
  const setFileCopyOpen = useRealismStore((s) => s.setFileCopyOpen);
  const setFreezeGlitchOpen = useRealismStore((s) => s.setFreezeGlitchOpen);

  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`wes.wallpaper.${era}`);
      if (saved && saved !== activeWallpaper) {
        const list = ERA_WALLPAPERS[era] ?? [];
        if (list.some((w) => w.id === saved)) {
          setActiveWallpaper(saved);
        }
      }
    } catch {
      /* storage unavailable */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [era]);

  useEffect(() => {
    const onResize = () => setVpHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const cell = getCellDimensions(iconSize);
  const maxRows = getDesktopMaxRows(Math.max(220, vpHeight - dockTopOffset), era, cell.h);
  const recycleEmpty = getChildren(nodes, VFS_IDS.recycle, era).length === 0;

  const items = useMemo<DesktopItem[]>(() => {
    const sysIds = getSystemDesktopIcons(era).filter((sid) => {
      if (sid === 'sys:computer' && !sysSettings.showThisPc) return false;
      if (sid === 'sys:recycle' && (era === '1.0' || era === '3.1' || !sysSettings.showRecycleBin)) return false;
      return true;
    });
    const sysItems: DesktopItem[] = sysIds.map((sid) => {
      if (sid === 'sys:computer') {
        const label =
          era === '8'
            ? win8Edition === '8'
              ? 'Computer'
              : 'This PC'
            : ERA_CONFIG[era].folderAliases.computer;
        return {
          id: sid,
          label,
          iconKind: 'computer',
          isSystem: true,
        };
      }
      if (sid === 'sys:documents') {
        const docsBase = ERA_CONFIG[era].folderAliases.documents.split('\\').pop() ?? 'My Documents';
        const label = era === '95' && win9xEdition === '95' ? 'My Briefcase' : docsBase;
        return {
          id: sid,
          label,
          iconKind: 'documents',
          isSystem: true,
        };
      }
      return {
        id: sid,
        label: ERA_CONFIG[era].folderAliases.recycle,
        iconKind: recycleEmpty ? 'recycle-empty' : 'recycle-full',
        isSystem: true,
      };
    });

    const desktopChildren = getChildren(nodes, VFS_IDS.desktop, era).sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      switch (sortBy) {
        case 'size':
          return getNodeSizeBytes(nodes, b.id) - getNodeSizeBytes(nodes, a.id);
        case 'type':
          return (a.fileType ?? a.kind).localeCompare(b.fileType ?? b.kind);
        case 'modified':
          return b.modifiedAt - a.modifiedAt;
        case 'name':
        default:
          return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      }
    });

    const vfsItems: DesktopItem[] = desktopChildren.map((node) => {
      let iconKind: BaselineIconKind = 'text';
      if (node.kind === 'folder') iconKind = 'folder';
      else if (node.fileType === 'exe') iconKind = 'exe';
      else if (node.fileType === 'image') iconKind = 'image';
      else if (node.fileType === 'system') iconKind = 'system';
      const baseLabel = getDisplayName(node, era);
      const label =
        sysSettings.showFileExtensions || node.kind !== 'file'
          ? baseLabel
          : baseLabel.replace(/\.(txt|exe|sys|ini|bmp|mid|rar|bat|cfg)$/i, '');
      return {
        id: node.id,
        label,
        iconKind,
        isSystem: false,
        vfsNode: node,
      };
    });

    const extraShortcuts: DesktopItem[] = [];
    if (era === '3.1' || era === '95' || era === 'xp') {
      extraShortcuts.push({
        id: 'v:minesweeper',
        label: 'Minesweeper',
        iconKind: 'minesweeper',
        isSystem: true,
      });
    }
    if (era === 'xp' || era === 'vista' || era === '7') {
      extraShortcuts.push({
        id: 'v:messenger',
        label: 'Classic Messenger 2005',
        iconKind: 'yahoo',
        isSystem: true,
      });
    }
    if ((era === '95' && win9xEdition === '98') || era === 'xp' || era === '7') {
      extraShortcuts.push(
        {
          id: 'v:winamp',
          label: 'Winamp 2.91',
          iconKind: 'winamp',
          isSystem: true,
        },
        {
          id: 'v:archive',
          label: 'Project_Backup_Final_v9.rar',
          iconKind: 'archive',
          isSystem: true,
        },
      );
    }
    if ((era === '95' && win9xEdition === '98') || era === 'xp') {
      extraShortcuts.push({
        id: 'v:cdburner',
        label: 'CD Burning ROM',
        iconKind: 'cdburner',
        isSystem: true,
      });
    }

    if (sysSettings.showControlPanelIcon && era !== '1.0') {
      extraShortcuts.push({
        id: 'sys:controlpanel',
        label: era === '10' || era === '11' ? 'Settings' : 'Control Panel',
        iconKind: 'settings',
        isSystem: true,
      });
    }
    if (sysSettings.showNetworkIcon && era !== '1.0' && era !== '3.1') {
      extraShortcuts.push({
        id: 'sys:network',
        label: era === '95' ? 'Network Neighborhood' : 'Network',
        iconKind: 'system',
        isSystem: true,
      });
    }

    return [...sysItems, ...extraShortcuts, ...vfsItems];
  }, [
    era,
    win9xEdition,
    win8Edition,
    nodes,
    recycleEmpty,
    sortBy,
    sysSettings.showThisPc,
    sysSettings.showRecycleBin,
    sysSettings.showControlPanelIcon,
    sysSettings.showNetworkIcon,
    sysSettings.showFileExtensions,
  ]);

  const layout = useMemo(() => {
    return computeDesktopLayout(
      items.map((i) => i.id),
      positions,
      autoArrange === 1,
      maxRows,
    );
  }, [items, positions, autoArrange, maxRows]);

  const openItemById = useCallback(
    (itemId: string) => {
      if (itemId === 'sys:recycle') {
        useRealismStore.getState().setRecycleBinOpen(true);
        return;
      }
      if (itemId === 'sys:controlpanel') {
        useWindowManager.getState().open('controlpanel');
        return;
      }
      if (itemId === 'sys:network') {
        useWindowManager.getState().open('controlpanel', { initialSection: 'network' }, { w: 860, h: 580 });
        return;
      }
      if (itemId === 'v:archive') {
        useRealismStore.getState().setArchiveTrialOpen(true);
        return;
      }
      if (itemId === 'v:winamp') {
        useWindowManager.getState().open('winamp');
        return;
      }
      if (itemId === 'v:cdburner') {
        useWindowManager.getState().open('cdburner');
        return;
      }
      if (itemId === 'v:messenger' || itemId === 'v:yahoo') {
        openRetroMessenger();
        return;
      }
      if (itemId === 'v:minesweeper') {
        useWindowManager.getState().open('minesweeper');
        return;
      }
      if (isSystemDesktopId(itemId)) {
        const vfsId = systemIdToVfsId(itemId);
        useWindowManager.getState().open('explorer', { folderId: vfsId });
        return;
      }
      const node = nodes[itemId];
      if (node && isImageNode(node)) {
        openImageViewer(node.id);
        return;
      }
      if (
        node &&
        node.kind === 'file' &&
        (node.name.toLowerCase().endsWith('.bat') || node.name.toLowerCase().endsWith('.cmd'))
      ) {
        useWindowManager.getState().open('terminal', { initialScriptPath: getVfsPath(node.id, era) });
        return;
      }
      if (node) openNode(node);
    },
    [nodes, era],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (permDeleteIds.length > 0) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setPermDeleteIds([]);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          for (const id of permDeleteIds) removeForeverVFS(id);
          setPermDeleteIds([]);
          clearSelection();
          try {
            soundEngine.playRecycleCrunch();
          } catch {
            /* ignore */
          }
        }
        return;
      }
      // Only handle desktop shortcuts when no window is focused
      if (useWindowManager.getState().activeId) return;
      if (selection.length === 0) return;

      if (e.key === 'F2' && selection.length === 1) {
        const id = selection[0];
        if (!isSystemDesktopId(id)) {
          e.preventDefault();
          setRenamingId(id);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        for (const id of selection) openItemById(id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection, permDeleteIds, removeForeverVFS, clearSelection, setRenamingId, openItemById]);

  const promptMoveToRecycle = useCallback(
    (ids: string[]) => {
      const deletable = ids.filter((id) => !isSystemDesktopId(id));
      if (deletable.length === 0) return;
      const isFa = useRealismStore.getState().lang === 'fa';
      const firstLabel =
        deletable.length === 1
          ? items.find((i) => i.id === deletable[0])?.label ?? 'item'
          : `${deletable.length} items`;
      void useWindowManager
        .getState()
        .showMessageBox({
          title: isFa ? 'تأیید حذف فایل' : 'Confirm File Delete',
          message:
            deletable.length === 1
              ? isFa
                ? `آیا مطمئن هستید که «${firstLabel}» به سطل زباله منتقل شود؟`
                : `Are you sure you want to move '${firstLabel}' to the Recycle Bin?`
              : isFa
                ? `آیا مطمئن هستید که این ${deletable.length} مورد به سطل زباله منتقل شوند؟`
                : `Are you sure you want to move these ${deletable.length} items to the Recycle Bin?`,
          icon: 'warning',
          buttons: ['Yes', 'No'],
        })
        .then((choice) => {
          if (choice === 'Yes') {
            recordUndo({ kind: 'delete', ids: deletable });
            for (const id of deletable) recycleVFS(id);
            clearSelection();
            try {
              soundEngine.playRecycleCrunch();
            } catch {
              /* ignore */
            }
          }
        });
    },
    [items, recordUndo, recycleVFS, clearSelection],
  );

  useEffect(() => {
    const onSelectAll = () => setSelection(items.map((i) => i.id));
    const onDelete = () => promptMoveToRecycle(selection);
    const onPermDelete = () => {
      const deletable = selection.filter((id) => !isSystemDesktopId(id));
      if (deletable.length > 0) setPermDeleteIds(deletable);
    };
    const onCopy = () => {
      const copyable = selection.filter((id) => !isSystemDesktopId(id));
      if (copyable.length > 0) setClipboardCopy(copyable);
    };
    const onCut = () => {
      const cuttable = selection.filter((id) => !isSystemDesktopId(id));
      if (cuttable.length > 0) setClipboardCut(cuttable);
    };
    const onPaste = () => {
      const created = pasteClipboardInto(VFS_IDS.desktop);
      if (created.length > 0) setSelection(created);
    };
    const onNewFolder = () => {
      const created = createFolder(VFS_IDS.desktop, ERA_CONFIG[era].newFolderName);
      recordUndo({ kind: 'create', ids: [created.id] });
      setSelection([created.id]);
      setRenamingId(created.id);
    };
    const onArrow = (ev: Event) => {
      const dir = (ev as CustomEvent<{ direction: string }>).detail?.direction;
      if (!dir || items.length === 0) return;
      const curId = selection[0];
      if (!curId || !layout[curId]) {
        setSelection([items[0].id]);
        return;
      }
      const cur = layout[curId];
      let best: { id: string; score: number } | null = null;
      for (const candidate of items) {
        if (candidate.id === curId) continue;
        const pos = layout[candidate.id];
        if (!pos) continue;
        const dc = pos.col - cur.col;
        const dr = pos.row - cur.row;
        const matches =
          (dir === 'ArrowUp' && dr < 0) ||
          (dir === 'ArrowDown' && dr > 0) ||
          (dir === 'ArrowLeft' && dc < 0) ||
          (dir === 'ArrowRight' && dc > 0);
        if (!matches) continue;
        const primary = dir === 'ArrowUp' || dir === 'ArrowDown' ? Math.abs(dr) : Math.abs(dc);
        const secondary = dir === 'ArrowUp' || dir === 'ArrowDown' ? Math.abs(dc) : Math.abs(dr);
        const score = primary * 100 + secondary;
        if (!best || score < best.score) best = { id: candidate.id, score };
      }
      if (best) setSelection([best.id]);
    };

    window.addEventListener('winsim:desktop-select-all', onSelectAll);
    window.addEventListener('winsim:desktop-delete', onDelete);
    window.addEventListener('winsim:desktop-perm-delete', onPermDelete);
    window.addEventListener('winsim:desktop-copy', onCopy);
    window.addEventListener('winsim:desktop-cut', onCut);
    window.addEventListener('winsim:desktop-paste', onPaste);
    window.addEventListener('winsim:desktop-new-folder', onNewFolder);
    window.addEventListener('winsim:desktop-arrow', onArrow);
    return () => {
      window.removeEventListener('winsim:desktop-select-all', onSelectAll);
      window.removeEventListener('winsim:desktop-delete', onDelete);
      window.removeEventListener('winsim:desktop-perm-delete', onPermDelete);
      window.removeEventListener('winsim:desktop-copy', onCopy);
      window.removeEventListener('winsim:desktop-cut', onCut);
      window.removeEventListener('winsim:desktop-paste', onPaste);
      window.removeEventListener('winsim:desktop-new-folder', onNewFolder);
      window.removeEventListener('winsim:desktop-arrow', onArrow);
    };
  }, [
    items,
    selection,
    layout,
    era,
    promptMoveToRecycle,
    setSelection,
    setClipboardCopy,
    setClipboardCut,
    pasteClipboardInto,
    createFolder,
    recordUndo,
    setRenamingId,
  ]);

  const gridToPixel = (pos: GridPos) => ({
    x: 10 + pos.col * cell.w,
    y: dockTopOffset + pos.row * cell.h,
  });

  const pixelToGrid = (px: number, py: number): GridPos => ({
    col: Math.max(0, Math.floor((px - 10) / cell.w)),
    row: Math.max(0, Math.min(maxRows - 1, Math.floor((py - dockTopOffset) / cell.h))),
  });

  const wasDraggingRef = useRef(false);

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (sysSettings.mouseSwapButtons && e.button === 0 && e.target === canvasRef.current) {
      e.preventDefault();
      setCtxMenu(null);
      setDesktopMenu({ x: e.clientX, y: e.clientY });
      return;
    }
    const primaryBtn = sysSettings.mouseSwapButtons ? 2 : 0;
    if (e.button !== primaryBtn) return;
    if (e.target !== canvasRef.current) return;
    setCtxMenu(null);
    setDesktopMenu(null);
    setRenamingId(null);
    useWindowManager.setState({ activeId: null });

    const additive = e.ctrlKey || e.shiftKey;
    const baseSelection = additive ? [...selection] : [];
    if (!additive) clearSelection();

    const startX = e.clientX;
    const startY = e.clientY;
    const el = canvasRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const rx = Math.min(startX, ev.clientX);
      const ry = Math.min(startY, ev.clientY);
      const rw = Math.abs(ev.clientX - startX);
      const rh = Math.abs(ev.clientY - startY);
      if (rw > 3 || rh > 3) {
        setMarquee({ x: rx, y: ry, w: rw, h: rh });
        const hitIds: string[] = [];
        for (const item of items) {
          const gp = layout[item.id];
          if (!gp) continue;
          const p = gridToPixel(gp);
          const overlaps =
            p.x < rx + rw &&
            p.x + cell.w > rx &&
            p.y < ry + rh &&
            p.y + cell.h > ry;
          if (overlaps) hitIds.push(item.id);
        }
        const merged = Array.from(new Set([...baseSelection, ...hitIds]));
        setSelection(merged);
      }
    };

    const onUp = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      try {
        el.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
      setMarquee(null);
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
  };

  const onIconPointerDown = (item: DesktopItem) => (e: React.PointerEvent<HTMLDivElement>) => {
    wasDraggingRef.current = false;
    if (sysSettings.mouseSwapButtons && e.button === 0 && renamingId !== item.id) {
      e.preventDefault();
      e.stopPropagation();
      openIconContextMenu(item)(e as unknown as React.MouseEvent<HTMLDivElement>);
      return;
    }
    const primaryBtn = sysSettings.mouseSwapButtons ? 2 : 0;
    if (e.button !== primaryBtn || renamingId === item.id) return;
    e.stopPropagation();
    if (sysSettings.mouseSwapButtons && sysSettings.singleClickOpen) {
      openItemById(item.id);
    }
    setCtxMenu(null);
    setDesktopMenu(null);
    useWindowManager.setState({ activeId: null });

    if (e.ctrlKey || e.shiftKey) {
      toggleSelect(item.id);
    } else if (!selection.includes(item.id)) {
      setSelection([item.id]);
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const el = e.currentTarget;
    let dragging = false;

    const resolveDrop = (clientX: number, clientY: number) => {
      const curPos = layout[item.id];
      if (!curPos) return null;
      const startPix = gridToPixel(curPos);
      const dropCenterX = startPix.x + cell.w / 2 + (clientX - startX);
      const dropCenterY = startPix.y + cell.h / 2 + (clientY - startY);
      const targetCell = pixelToGrid(dropCenterX, dropCenterY);
      const cursorCell = pixelToGrid(clientX, clientY);
      const findAt = (c: GridPos) =>
        items.find((other) => {
          if (other.id === item.id) return false;
          const op = layout[other.id];
          return op && op.col === c.col && op.row === c.row;
        });
      const candidate = findAt(cursorCell) ?? findAt(targetCell);
      const validDropTarget =
        candidate &&
        !item.isSystem &&
        (candidate.id === 'sys:recycle' ||
          candidate.id === 'sys:documents' ||
          candidate.vfsNode?.kind === 'folder')
          ? candidate
          : null;
      return { curPos, targetCell, findAt, validDropTarget };
    };

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 5) {
        dragging = true;
        wasDraggingRef.current = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      if (dragging) {
        setDragState({ id: item.id, dx, dy });
        const hit = resolveDrop(ev.clientX, ev.clientY);
        setDropHoverId(hit?.validDropTarget ? hit.validDropTarget.id : null);
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (dragging) {
        try {
          el.releasePointerCapture(ev.pointerId);
        } catch {
          // ignore
        }
      }
      setDragState(null);
      setDropHoverId(null);
      if (!dragging) return;

      const resolved = resolveDrop(ev.clientX, ev.clientY);
      if (!resolved) return;
      const { curPos, targetCell, findAt, validDropTarget } = resolved;

      if (validDropTarget && !item.isSystem) {
        if (validDropTarget.id === 'sys:recycle') {
          recordUndo({ kind: 'delete', ids: [item.id] });
          recycleVFS(item.id);
          clearSelection();
          try {
            soundEngine.playRecycleCrunch();
          } catch {
            /* ignore */
          }
          return;
        }
        const targetFolderId =
          validDropTarget.id === 'sys:documents'
            ? VFS_IDS.documents
            : validDropTarget.vfsNode?.id;
        if (targetFolderId) {
          recordUndo({
            kind: 'move',
            moves: [
              {
                id: item.id,
                oldParentId: item.vfsNode?.parentId ?? VFS_IDS.desktop,
                newParentId: targetFolderId,
              },
            ],
          });
          moveVFS(item.id, targetFolderId);
          try {
            soundEngine.playExplorerClick();
          } catch {
            /* ignore */
          }
          return;
        }
      }

      const occupant = findAt(targetCell);
      if (autoArrange === 0) {
        setPosition(item.id, targetCell, occupant?.id, curPos);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const openDesktopContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (sysSettings.mouseSwapButtons) return;
    if (e.target !== canvasRef.current) return;
    setCtxMenu(null);
    setDesktopMenu({ x: e.clientX, y: e.clientY });
  };

  const effectiveWallpaper =
    era === '8' && activeWallpaper === 'default'
      ? win8Edition === '8.1'
        ? 'lines'
        : 'daisy'
      : activeWallpaper;

  const cycleEraWallpaper = () => {
    const list = ERA_WALLPAPERS[era] ?? [];
    if (list.length === 0) return;
    const idx = list.findIndex((w) => w.id === effectiveWallpaper);
    const next = list[(idx + 1) % list.length];
    setCustomWallpaper('');
    setActiveWallpaper(next.id);
    try {
      localStorage.setItem(`wes.wallpaper.${era}`, next.id);
    } catch {
      /* storage unavailable */
    }
  };

  const triggerRefreshBlink = useCallback(() => {
    setRefreshPulse(true);
    window.setTimeout(() => setRefreshPulse(false), 110);
  }, []);

  useEffect(() => {
    const onRefresh = () => triggerRefreshBlink();
    window.addEventListener('winsim:desktop-refresh', onRefresh);
    return () => window.removeEventListener('winsim:desktop-refresh', onRefresh);
  }, [triggerRefreshBlink]);

  const currentWallpaperLabel =
    (ERA_WALLPAPERS[era] ?? []).find((w) => w.id === effectiveWallpaper)?.label ?? 'Default';

  const openIconContextMenu = (item: DesktopItem) => (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (sysSettings.mouseSwapButtons && e.type === 'contextmenu') return;
    setDesktopMenu(null);
    setCtxMenu(null);
    setSelection([item.id]);
    setShellMenu({ x: e.clientX, y: e.clientY, item, expanded: false });
  };

  useEffect(() => {
    const onShiftF10 = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.key !== 'F10') return;
      if (useWindowManager.getState().activeId !== null) return;
      if (selection.length === 0) return;
      const target = items.find((i) => i.id === selection[0]);
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      setShellMenu({
        x: 110,
        y: Math.max(120, dockTopOffset + 40),
        item: target,
        expanded: false,
      });
    };
    window.addEventListener('keydown', onShiftF10);
    return () => window.removeEventListener('keydown', onShiftF10);
  }, [selection, items, dockTopOffset]);

  const getDesktopItemVerbs = (item: DesktopItem, expanded: boolean): ShellVerb[] => {
    if (item.id === 'sys:recycle') {
      return [
        { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
        {
          id: 'empty-recycle',
          labelEn: 'Empty Recycle Bin',
          labelFa: 'خالی کردن سطل زباله',
          disabled: recycleEmpty,
          separatorBefore: true,
          iconKind: 'delete',
        },
        { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
      ];
    }
    if (item.id.startsWith('v:')) {
      const appId = item.id.slice(2) as AppId;
      return [
        { id: 'open', labelEn: 'Open', labelFa: 'اجرا', bold: true, iconKind: 'open' },
        ...(era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11'
          ? [{ id: 'run-admin', labelEn: 'Run as administrator', labelFa: 'اجرا با دسترسی مدیر', uacShield: true, iconKind: 'shield' as const }]
          : []),
        {
          id: 'pin-start',
          labelEn: pins.pinnedStartApps.includes(appId) ? 'Unpin from Start' : 'Pin to Start',
          labelFa: pins.pinnedStartApps.includes(appId) ? 'برداشتن از Start' : 'سنجاق به Start',
          iconKind: 'pin',
        },
        {
          id: 'pin-taskbar',
          labelEn: pins.pinnedTaskbarApps.includes(appId) ? 'Unpin from taskbar' : 'Pin to taskbar',
          labelFa: pins.pinnedTaskbarApps.includes(appId) ? 'برداشتن از نوار وظیفه' : 'سنجاق به نوار وظیفه',
          iconKind: 'pin',
        },
        { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
      ];
    }
    if (item.vfsNode) {
      return getShellVerbsForTarget(
        {
          kind: item.vfsNode.kind === 'folder' ? 'folder' : 'file',
          node: item.vfsNode,
          isSystem: item.isSystem,
          isPinnedStart: pins.pinnedStartApps.includes(
            ((item.vfsNode.props?.appId as AppId | undefined) ?? 'explorer') as AppId,
          ),
          isPinnedTaskbar: pins.pinnedTaskbarApps.includes(
            ((item.vfsNode.props?.appId as AppId | undefined) ?? 'explorer') as AppId,
          ),
        },
        era,
        expanded,
      );
    }
    return [
      { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
      ...(era === '11'
        ? [{ id: 'open-new-tab', labelEn: 'Open in new window', labelFa: 'باز کردن در پنجره جدید', iconKind: 'open' as const }]
        : []),
      { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
    ];
  };

  const handleDesktopVerbAction = (item: DesktopItem, verbId: string) => {
    const isFa = useRealismStore.getState().lang === 'fa';
    const wm = useWindowManager.getState();
    const vfsId = isSystemDesktopId(item.id) ? systemIdToVfsId(item.id) : item.id;
    const node = item.vfsNode ?? nodes[vfsId];
    const targetAppId = item.id.startsWith('v:')
      ? (item.id.slice(2) as AppId)
      : ((node?.props?.appId as AppId | undefined) ?? 'explorer');

    switch (verbId) {
      case 'open':
        openItemById(item.id);
        break;
      case 'open-new-tab':
        wm.open('explorer', { folderId: vfsId, forceNewWindow: true });
        break;
      case 'empty-recycle':
        setRecycleConfirmOpen(true);
        break;
      case 'run':
        wm.open('terminal', { initialScriptPath: getVfsPath(vfsId, era) });
        break;
      case 'run-admin':
        useSystem.getState().setUACRequest({
          appId: node?.kind === 'file' ? 'terminal' : targetAppId,
          props: node?.kind === 'file' ? { initialScriptPath: getVfsPath(vfsId, era), uacApproved: true } : { uacApproved: true },
        });
        break;
      case 'edit':
      case 'openwith-notepad':
        wm.open('notepad', { fileId: vfsId });
        break;
      case 'openwith-viewer':
        openImageViewer(vfsId);
        break;
      case 'openwith-browser':
      case 'open-browser':
        wm.open('browser', { url: 'http://info.cern.ch' });
        break;
      case 'openwith-terminal':
      case 'inspect-terminal':
        wm.open('terminal', { initialCommand: `type "${getVfsPath(vfsId, era)}"` });
        break;
      case 'open-terminal':
        wm.open('terminal', { initialCwd: vfsId });
        break;
      case 'openwith-dialog':
        openShellActionModal({ kind: 'open-with', nodeId: vfsId });
        break;
      case 'set-wallpaper': {
        const raw = node?.content ?? '';
        const dataUrl = raw.startsWith('data:image/')
          ? raw
          : raw.trim().startsWith('<svg')
            ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`
            : '';
        if (dataUrl) {
          setCustomWallpaperDataUrl(dataUrl);
          emitOsNotification({
            title: isFa ? 'پس‌زمینه به‌روز شد' : 'Desktop background updated',
            body: item.label,
            appName: 'Personalization',
            iconKind: 'system',
          });
        }
        break;
      }
      case 'rotate-right':
        void rotateImageNode(vfsId, 90);
        break;
      case 'rotate-left':
        void rotateImageNode(vfsId, -90);
        break;
      case 'print':
        openShellActionModal({ kind: 'print-preview', nodeId: vfsId });
        break;
      case 'send-desktop':
        copyNodes([vfsId], VFS_IDS.desktop);
        break;
      case 'send-documents':
        copyNodes([vfsId], VFS_IDS.documents);
        break;
      case 'send-usb':
        copyNodes([vfsId], VFS_ROOT_E_ID);
        break;
      case 'send-mail':
        wm.open('browser', { url: 'http://www.hotmail.com' });
        break;
      case 'cut':
        if (!item.isSystem) setClipboardCut([item.id]);
        break;
      case 'copy':
        if (!item.isSystem) setClipboardCopy([item.id]);
        break;
      case 'export':
        exportNodeToRealPc(vfsId);
        break;
      case 'rename':
        if (!item.isSystem) setRenamingId(item.id);
        break;
      case 'delete':
        if (!item.isSystem) promptMoveToRecycle([item.id]);
        break;
      case 'pin-start':
        togglePinStart(targetAppId);
        break;
      case 'pin-taskbar':
        togglePinTaskbar(targetAppId);
        break;
      case 'compat':
        openFilePropertiesDialog(vfsId, 'compatibility');
        break;
      case 'properties':
        openFilePropertiesDialog(vfsId, 'general');
        break;
    }
  };

  return (
    <div
      ref={canvasRef}
      data-testid="desktop-canvas"
      className="absolute inset-0 overflow-hidden"
      style={{
        zIndex: Z_LAYERS.desktop,
      }}
      onPointerDown={onCanvasPointerDown}
      onContextMenu={openDesktopContextMenu}
      onDragOver={(e) => {
        if (e.dataTransfer?.types.includes('Files')) {
          e.preventDefault();
          setFileDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setFileDragOver(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        setFileDragOver(false);
        const isFa = useRealismStore.getState().lang === 'fa';
        void importRealFiles(VFS_IDS.desktop, e.dataTransfer.files, isFa);
      }}
    >
      {fileDragOver && (
        <div className="pointer-events-none fixed inset-6 z-[9990] rounded-2xl border-2 border-dashed border-sky-400 bg-sky-950/35 backdrop-blur-sm flex items-center justify-center">
          <div className="px-5 py-3 rounded-xl bg-slate-950/92 border border-sky-400/50 text-white text-sm font-bold shadow-2xl">
            {useRealismStore.getState().lang === 'fa'
              ? 'فایل را اینجا رها کنید تا روی دسکتاپ ذخیره شود'
              : 'Drop files to import onto Desktop (C:\\Desktop)'}
          </div>
        </div>
      )}
      <div
        className="contents"
        style={{
          visibility: refreshPulse || !sysSettings.showDesktopIconsMaster ? 'hidden' : 'visible',
        }}
      >
        {items.map((item) => {
          const gp = layout[item.id] ?? { col: 0, row: 0 };
          const pix = gridToPixel(gp);
          const offset = dragState?.id === item.id ? { dx: dragState.dx, dy: dragState.dy } : null;
          return (
            <DesktopIcon
              key={item.id}
              id={item.id}
              label={item.label}
              iconKind={item.iconKind}
              era={era}
              vfsNode={item.vfsNode}
              populated={
                item.vfsNode?.kind === 'folder'
                  ? Object.values(nodes).some((n) => n.parentId === item.vfsNode?.id)
                  : false
              }
              x={pix.x}
              y={pix.y}
              w={cell.w}
              h={cell.h}
              sizeVariant={iconSize}
              selected={selection.includes(item.id)}
              renaming={renamingId === item.id}
              cutGhosted={clipboardMode === 'cut' && clipboardIds.includes(item.id)}
              dropTargetActive={dropHoverId === item.id}
              singleClickOpen={sysSettings.singleClickOpen}
              lightSurface={isLightWin11}
              dragOffset={offset}
              onPointerDown={onIconPointerDown(item)}
              onSingleClick={() => {
                if (!wasDraggingRef.current && !sysSettings.mouseSwapButtons) {
                  openItemById(item.id);
                }
              }}
              onDoubleClick={() => openItemById(item.id)}
              onContextMenu={openIconContextMenu(item)}
              onCommitRename={(nextName) => {
                setRenamingId(null);
                if (nextName.trim() === item.label) return;
                const oldName = item.vfsNode?.name ?? item.label;
                const res = renameVFS(item.id, nextName);
                if (!res.error) {
                  recordUndo({ kind: 'rename', id: item.id, oldName, newName: nextName.trim() });
                } else {
                  void useWindowManager.getState().showMessageBox({
                    title: 'Rename',
                    message: res.error,
                    icon: 'error',
                    buttons: ['OK'],
                  });
                }
              }}
              onCancelRename={() => setRenamingId(null)}
            />
          );
        })}
      </div>

      {marquee && (
        <div
          className="fixed pointer-events-none"
          style={{
            left: marquee.x,
            top: marquee.y,
            width: marquee.w,
            height: marquee.h,
            border:
              era === '1.0' || era === '3.1' || era === '95'
                ? '1px dotted rgba(255,255,255,0.95)'
                : era === 'xp'
                  ? '1px solid #316AC5'
                  : era === 'vista' || era === '7'
                    ? '1px solid #3399FF'
                    : '1px solid #0078D4',
            background:
              era === '1.0' || era === '3.1' || era === '95'
                ? 'transparent'
                : era === 'xp'
                  ? 'rgba(49, 106, 197, 0.25)'
                  : era === 'vista' || era === '7'
                    ? 'rgba(51, 153, 255, 0.24)'
                    : 'rgba(0, 120, 212, 0.22)',
            zIndex: 60,
          }}
        />
      )}

      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          items={ctxMenu.items}
          onClose={() => setCtxMenu(null)}
        />
      )}

      {shellMenu && (
        <ShellContextMenu
          x={shellMenu.x}
          y={shellMenu.y}
          era={era}
          isFa={lang === 'fa'}
          expanded={shellMenu.expanded}
          onToggleExpand={() =>
            setShellMenu((cur) => (cur ? { ...cur, expanded: !cur.expanded } : null))
          }
          verbs={getDesktopItemVerbs(shellMenu.item, shellMenu.expanded)}
          onAction={(verbId) => handleDesktopVerbAction(shellMenu.item, verbId)}
          onClose={() => setShellMenu(null)}
        />
      )}

      {desktopMenu && (
        <EraContextMenu
          x={desktopMenu.x}
          y={desktopMenu.y}
          era={era}
          iconSize={iconSize}
          autoArrange={autoArrange === 1}
          showDesktopIcons={sysSettings.showDesktopIconsMaster}
          onToggleShowDesktopIcons={() =>
            updateSys({ showDesktopIconsMaster: !sysSettings.showDesktopIconsMaster })
          }
          currentWallpaperLabel={currentWallpaperLabel}
          personalizeLabel={ERA_CONFIG[era].desktopMenuLabel}
          onClose={() => setDesktopMenu(null)}
          onRefresh={triggerRefreshBlink}
          onCycleWallpaper={cycleEraWallpaper}
          onNewTextDocument={() => {
            const created = createFile(VFS_IDS.desktop, 'New Text Document.txt', '', 'text');
            recordUndo({ kind: 'create', ids: [created.id] });
            setSelection([created.id]);
            setRenamingId(created.id);
          }}
          onNewFolder={() => {
            const created = createFolder(VFS_IDS.desktop, ERA_CONFIG[era].newFolderName);
            recordUndo({ kind: 'create', ids: [created.id] });
            setSelection([created.id]);
            setRenamingId(created.id);
          }}
          canPaste={clipboardIds.length > 0}
          onPaste={() => {
            const created = pasteClipboardInto(VFS_IDS.desktop);
            if (created.length > 0) setSelection(created);
          }}
          onSortByName={() => {
            setSortBy('name');
            resetPositions();
          }}
          onResetLayout={resetPositions}
          onSetIconSize={(nextSize) => {
            setIconSize(nextSize);
            updateSys({ desktopIconSize: nextSize });
          }}
          onToggleAutoArrange={() => {
            const next = autoArrange === 1 ? 0 : 1;
            setAutoArrange(next);
            if (next === 1) resetPositions();
          }}
          onOpenTerminal={() => useWindowManager.getState().open('terminal')}
          onOpenPersonalize={() => setPersonalizeOpen(true)}
          onPreviewScreensaver={openScreensaver}
          onSimulateFileCopy={() => setFileCopyOpen(true)}
          onSimulateFreezeGlitch={() => setFreezeGlitchOpen(true)}
          gadgetsVisible={gadgetsVisible}
          onToggleGadgets={() => setGadgetsVisible(!gadgetsVisible)}
          win9xEdition={win9xEdition}
          win98ChannelBar={sysSettings.win98ChannelBar}
          onToggleWin98ChannelBar={() =>
            updateSys({ win98ChannelBar: !sysSettings.win98ChannelBar })
          }
        />
      )}

      {recycleConfirmOpen && (
        <div
          data-testid="recycle-confirm-dialog"
          className="fixed inset-0 bg-black/40 flex items-center justify-center"
          style={{ zIndex: Z_LAYERS.flyout + 20 }}
          onPointerDown={() => setRecycleConfirmOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="wm-window !static w-[370px] max-w-[92vw] text-xs"
          >
            <div
              className="wm-titlebar h-7"
              style={{ background: 'var(--title-active-bg)', color: 'var(--title-active-fg)' }}
            >
              <span className="font-semibold px-1">Confirm Multiple File Delete</span>
              <button
                type="button"
                onClick={() => setRecycleConfirmOpen(false)}
                className="win-btn !p-0 w-5 h-5 inline-flex items-center justify-center"
              >
                ×
              </button>
            </div>
            <div className="wm-body p-4 gap-4">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M12 3L2.2 20h19.6L12 3Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1.6" strokeLinejoin="round" />
  <rect x="11" y="9" width="2" height="6" rx="1" fill="#422006" />
  <circle cx="12" cy="17.2" r="1.2" fill="#422006" />
</svg>
                <span>
                  Are you sure you want to permanently delete these items from the Recycle Bin?
                </span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    emptyRecycleBin();
                    setRecycleConfirmOpen(false);
                    try {
                      soundEngine.playPaperCrumple();
                    } catch {
                      /* audio unavailable */
                    }
                  }}
                  className="win-btn min-w-[70px] font-semibold"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setRecycleConfirmOpen(false)}
                  className="win-btn min-w-[70px]"
                >
                  No
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {permDeleteIds.length > 0 && (
        <div
          data-testid="perm-delete-confirm-dialog"
          className="fixed inset-0 bg-black/45 flex items-center justify-center"
          style={{ zIndex: Z_LAYERS.flyout + 25 }}
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
          onPointerDown={() => setPermDeleteIds([])}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="wm-window !static w-[390px] max-w-[92vw] text-xs"
          >
            <div
              className="wm-titlebar h-7"
              style={{ background: 'var(--title-active-bg)', color: 'var(--title-active-fg)' }}
            >
              <span className="font-semibold px-1">
                {lang === 'fa' ? 'حذف دائمی (Delete File)' : 'Delete File'}
              </span>
              <button
                type="button"
                onClick={() => setPermDeleteIds([])}
                className="win-btn !p-0 w-5 h-5 inline-flex items-center justify-center"
              >
                ×
              </button>
            </div>
            <div className="wm-body p-4 gap-4">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M12 3L2.2 20h19.6L12 3Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1.6" strokeLinejoin="round" />
  <rect x="11" y="9" width="2" height="6" rx="1" fill="#422006" />
  <circle cx="12" cy="17.2" r="1.2" fill="#422006" />
</svg>
                <span>
                  {lang === 'fa'
                    ? permDeleteIds.length === 1
                      ? `آیا مطمئنید می‌خواهید «${items.find((i) => i.id === permDeleteIds[0])?.label ?? 'فایل'}» را برای همیشه حذف کنید؟ این مورد به سطل زباله نمی‌رود.`
                      : `آیا مطمئنید می‌خواهید این ${permDeleteIds.length} مورد را برای همیشه حذف کنید؟`
                    : permDeleteIds.length === 1
                      ? `Are you sure you want to permanently delete '${items.find((i) => i.id === permDeleteIds[0])?.label ?? 'this item'}'?`
                      : `Are you sure you want to permanently delete these ${permDeleteIds.length} items?`}
                </span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    for (const id of permDeleteIds) removeForeverVFS(id);
                    setPermDeleteIds([]);
                    clearSelection();
                    try {
                      soundEngine.playRecycleCrunch();
                    } catch {
                      /* ignore */
                    }
                  }}
                  className="win-btn min-w-[74px] font-semibold"
                >
                  {lang === 'fa' ? 'بله، حذف دائمی' : 'Yes'}
                </button>
                <button
                  type="button"
                  onClick={() => setPermDeleteIds([])}
                  className="win-btn min-w-[70px]"
                >
                  {lang === 'fa' ? 'خیر' : 'No'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
