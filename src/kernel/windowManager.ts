import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { APP_META } from './appMeta';
import { ERA_CONFIG } from './eraConfig';
import { clampWindow, snapBounds, workArea } from './geometry';
import { getSystemSettings } from '../system/systemSettingsStore';
import { logOsEvent } from '../system/osEventLogStore';
import { requestUacElevation, shouldPromptUac } from '../system/uacStore';
import { useSystem } from './system';
import {
  FLASH_WINDOW_EVENT,
  getWindowInstancePolicy,
  recordRecentAppItem,
} from '../system/shellVerbRegistry';
import {
  AppId,
  FileDialogOptions,
  FileDialogResult,
  MessageBoxOptions,
  Rect,
  SnapZone,
  WindowState,
} from './types';
import { uid } from './uid';
import { claimTopZIndex } from '../system/windowStackStore';
import { Z_LAYERS } from './zLayers';

const closeGuards = new Map<string, () => Promise<boolean>>();
const msgBoxResolvers = new Map<string, (btn: string) => void>();
const fileDialogResolvers = new Map<string, (res: FileDialogResult) => void>();
const shakeSavedMap = new Map<string, string[]>();

function getWinDesktop(w: WindowState): number {
  return w.virtualDesktopId ?? 1;
}

function getViewport(): { w: number; h: number } {
  if (typeof window === 'undefined') return { w: 1280, h: 800 };
  return { w: window.innerWidth, h: window.innerHeight };
}

function normalizeZ(windows: WindowState[]): { windows: WindowState[]; zTop: number } {
  const sorted = [...windows].sort((a, b) => a.z - b.z);
  const zMap = new Map<string, number>();
  let z = Z_LAYERS.windowBase;
  for (const w of sorted) {
    zMap.set(w.id, z++);
  }
  return {
    windows: windows.map((w) => ({ ...w, z: zMap.get(w.id) ?? w.z })),
    zTop: z,
  };
}

function pickTopActiveId(windows: WindowState[], excludeId?: string, desktopId?: number): string | null {
  let best: WindowState | null = null;
  for (const w of windows) {
    if (w.id === excludeId || w.minimized) continue;
    if (desktopId !== undefined && getWinDesktop(w) !== desktopId) continue;
    if (!best || w.z > best.z) best = w;
  }
  return best ? best.id : null;
}

interface WindowManagerStore {
  windows: WindowState[];
  zTop: number;
  activeId: string | null;
  tileRatio: number;
  activeVirtualDesktop: number;
  virtualDesktops: number[];
  open: (appId: AppId, props?: Record<string, unknown>, customBounds?: Partial<Rect>) => string;
  focus: (id: string) => void;
  close: (id: string) => Promise<boolean>;
  forceClose: (id: string) => void;
  minimize: (id: string) => void;
  minimizeAll: () => void;
  restore: (id: string) => void;
  toggleMaximize: (id: string) => void;
  setBounds: (id: string, rect: Rect) => void;
  snap: (id: string, zone: SnapZone) => void;
  snapToSlot: (id: string, slot: Rect) => void;
  restoreFromSnapOrMax: (id: string, x: number, y: number) => Rect | null;
  aeroShakeToggle: (activeWinId: string) => 'minimized' | 'restored' | 'none';
  createVirtualDesktop: () => number | null;
  switchVirtualDesktop: (desktopId: number) => void;
  moveWindowToDesktop: (id: string, desktopId: number) => void;
  setTitle: (id: string, title: string) => void;
  registerCloseGuard: (id: string, guard: () => Promise<boolean>) => () => void;
  setTileRatio: (ratio: number) => void;
  swapTileOrder: (idA: string, idB: string) => void;
  reclampAll: () => void;
  showMessageBox: (opts: MessageBoxOptions) => Promise<string>;
  resolveMessageBox: (id: string, button: string) => void;
  showFileDialog: (opts: FileDialogOptions) => Promise<FileDialogResult>;
  resolveFileDialog: (id: string, result: FileDialogResult) => void;
}

export const useWindowManager = create<WindowManagerStore>((set, get) => ({
  windows: [],
  zTop: Z_LAYERS.windowBase,
  activeId: null,
  tileRatio: 0.5,
  activeVirtualDesktop: 1,
  virtualDesktops: [1, 2],

  open: (appId, props = {}, customBounds) => {
    const meta = APP_META[appId];
    const era = useSystem.getState().era;
    const state = get();

    if (
      (era === 'vista' || era === '7') &&
      (appId === 'regedit' || appId === 'taskmgr') &&
      !props.uacApproved
    ) {
      const decision = shouldPromptUac(era, getSystemSettings(), true);
      if (decision.prompt) {
        requestUacElevation({
          appName: meta.title(era),
          appId,
          publisher: 'Microsoft Windows',
          verified: true,
          commandLine: `C:\\Windows\\System32\\${appId}.exe`,
          isAppChange: true,
          onAllow: () => {
            useWindowManager.getState().open(appId, { ...props, uacApproved: true }, customBounds);
          },
        });
        return 'uac-pending';
      }
    }

    logOsEvent({
      log: 'Application',
      level: 'Information',
      eventId: 1001,
      source: 'Windows Shell',
      message: `Launched application: ${meta.title(era)} (${appId})`,
      era,
    });

    const forceNew = props.forceNewWindow === true;
    const policy = forceNew ? 'multi' : getWindowInstancePolicy(appId, era);
    const isVD = era === '10' || era === '11';

    if (typeof props.title === 'string' && props.title.trim()) {
      recordRecentAppItem(appId, {
        id: `${appId}-${props.title.slice(0, 24)}`,
        label: props.title.slice(0, 42),
        payload: props,
      });
    } else if (typeof props.fileId === 'string') {
      recordRecentAppItem(appId, {
        id: props.fileId,
        label: props.fileId,
        payload: props,
      });
    } else if (typeof props.folderId === 'string') {
      recordRecentAppItem(appId, {
        id: props.folderId,
        label: props.folderId,
        payload: props,
      });
    } else if (typeof props.url === 'string') {
      recordRecentAppItem(appId, {
        id: props.url,
        label: props.url.replace(/^https?:\/\//i, '').slice(0, 38),
        payload: props,
      });
    }

    if (policy === 'tabbed-single') {
      const existing = state.windows.find((w) => w.appId === appId);
      if (existing) {
        set((s) => ({
          activeVirtualDesktop: isVD ? getWinDesktop(existing) : s.activeVirtualDesktop,
          windows: s.windows.map((w) =>
            w.id === existing.id
              ? { ...w, minimized: false, props: { ...w.props, ...props } }
              : w,
          ),
        }));
        get().focus(existing.id);
        if (typeof window !== 'undefined') {
          if (appId === 'notepad') {
            window.dispatchEvent(new CustomEvent('winsim:notepad-open-tab', { detail: props }));
          } else if (appId === 'terminal') {
            window.dispatchEvent(new CustomEvent('winsim:terminal-open-tab', { detail: props }));
          } else if (appId === 'browser') {
            window.dispatchEvent(new CustomEvent('winsim:browser-open-tab', { detail: props }));
          }
          window.dispatchEvent(new CustomEvent(FLASH_WINDOW_EVENT, { detail: { windowId: existing.id } }));
        }
        return existing.id;
      }
    } else if (policy === 'single' || meta.singleton) {
      const existing = state.windows.find((w) => w.appId === appId);
      if (existing) {
        set((s) => ({
          activeVirtualDesktop: isVD ? getWinDesktop(existing) : s.activeVirtualDesktop,
          windows: s.windows.map((w) =>
            w.id === existing.id
              ? { ...w, minimized: false, props: { ...w.props, ...props } }
              : w,
          ),
        }));
        get().focus(existing.id);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(FLASH_WINDOW_EVENT, { detail: { windowId: existing.id } }));
        }
        return existing.id;
      }
    }

    const vp = getViewport();
    const area = workArea(vp, era);
    const eraWinampBounds =
      appId === 'winamp' && !customBounds?.w
        ? era === '1.0' || era === '3.1'
          ? { w: 420, h: 460 }
          : era === '95'
            ? { w: 456, h: 540 }
            : era === 'xp'
              ? { w: 480, h: 560 }
              : era === 'vista' || era === '7'
                ? { w: 740, h: 540 }
                : { w: 720, h: 540 }
        : null;
    const w = Math.min(customBounds?.w ?? eraWinampBounds?.w ?? meta.defaultSize.w, Math.max(meta.minSize.w, area.w - 24));
    const h = Math.min(customBounds?.h ?? eraWinampBounds?.h ?? meta.defaultSize.h, Math.max(meta.minSize.h, area.h - 24));

    const last = state.windows[state.windows.length - 1];
    let x = customBounds?.x ?? (last ? last.x + 24 : Math.max(24, Math.round((area.w - w) / 2)));
    let y = customBounds?.y ?? (last ? last.y + 24 : Math.max(24, Math.round((area.h - h) / 2)));

    if (x + w > area.w - 16 || y + h > area.h - 16) {
      x = 40 + ((state.windows.length * 24) % 160);
      y = 40 + ((state.windows.length * 24) % 120);
    }

    const clamped = clampWindow({ x, y, w, h }, vp, era);
    const id = uid(appId);
    const nextZ = claimTopZIndex();
    const targetDesktop = isVD ? state.activeVirtualDesktop : 1;
    const win: WindowState = {
      id,
      appId,
      title: (typeof props.title === 'string' ? props.title : null) ?? meta.title(era),
      x: clamped.x,
      y: clamped.y,
      w: clamped.w,
      h: clamped.h,
      minimized: false,
      maximized: false,
      z: nextZ,
      snapped: null,
      restoreBounds: null,
      virtualDesktopId: targetDesktop,
      props,
    };

    set((s) => {
      const list = [...s.windows, win];
      if (nextZ > 8950) {
        const normed = normalizeZ(list);
        return { windows: normed.windows, zTop: normed.zTop, activeId: id };
      }
      return { windows: list, zTop: nextZ, activeId: id };
    });

    return id;
  },

  focus: (id) => {
    const era = useSystem.getState().era;
    const isVD = era === '10' || era === '11';
    set((s) => {
      const target = s.windows.find((w) => w.id === id);
      if (!target) return s;
      const nextZ = claimTopZIndex();
      const nextDesk = isVD ? getWinDesktop(target) : s.activeVirtualDesktop;
      const updated = s.windows.map((w) =>
        w.id === id ? { ...w, minimized: false, z: nextZ } : w,
      );
      if (nextZ > 8950) {
        const normed = normalizeZ(updated);
        return { windows: normed.windows, zTop: normed.zTop, activeId: id, activeVirtualDesktop: nextDesk };
      }
      return { windows: updated, zTop: nextZ, activeId: id, activeVirtualDesktop: nextDesk };
    });
  },

  close: async (id) => {
    const guard = closeGuards.get(id);
    if (guard) {
      const allow = await guard();
      if (!allow) return false;
    }
    get().forceClose(id);
    return true;
  },

  forceClose: (id) => {
    closeGuards.delete(id);
    shakeSavedMap.delete(id);
    const msgRes = msgBoxResolvers.get(id);
    if (msgRes) {
      msgBoxResolvers.delete(id);
      msgRes('Cancel');
    }
    const fdRes = fileDialogResolvers.get(id);
    if (fdRes) {
      fileDialogResolvers.delete(id);
      fdRes({ action: 'cancel' });
    }
    set((s) => {
      const remaining = s.windows.filter((w) => w.id !== id);
      const nextActive = s.activeId === id ? pickTopActiveId(remaining) : s.activeId;
      return { windows: remaining, activeId: nextActive };
    });
  },

  minimize: (id) => {
    const era = useSystem.getState().era;
    if (era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11') {
      soundEngine.playWindowSwoosh('down');
    }
    set((s) => {
      const nextWindows = s.windows.map((w) =>
        w.id === id ? { ...w, minimized: true } : w,
      );
      const nextActive = s.activeId === id ? pickTopActiveId(nextWindows, id) : s.activeId;
      return { windows: nextWindows, activeId: nextActive };
    });
  },

  minimizeAll: () => {
    set((s) => ({
      windows: s.windows.map((w) => ({ ...w, minimized: true })),
      activeId: null,
    }));
  },

  restore: (id) => {
    get().focus(id);
  },

  toggleMaximize: (id) => {
    const era = useSystem.getState().era;
    if (!ERA_CONFIG[era].overlap) return;
    if (era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11') {
      soundEngine.playWindowSwoosh('up');
    }
    const area = workArea(getViewport(), era);
    set((s) => ({
      windows: s.windows.map((w) => {
        if (w.id !== id) return w;
        if (w.maximized) {
          const rb = w.restoreBounds ?? { x: 80, y: 80, w: 500, h: 360 };
          return {
            ...w,
            ...rb,
            maximized: false,
            snapped: null,
            restoreBounds: null,
          };
        }
        const restoreBounds: Rect = w.restoreBounds ?? { x: w.x, y: w.y, w: w.w, h: w.h };
        return {
          ...w,
          x: area.x,
          y: area.y,
          w: area.w,
          h: area.h,
          maximized: true,
          snapped: null,
          restoreBounds,
        };
      }),
    }));
    get().focus(id);
  },

  setBounds: (id, rect) => {
    const era = useSystem.getState().era;
    const vp = getViewport();
    const clamped = clampWindow(rect, vp, era);
    set((s) => ({
      windows: s.windows.map((w) =>
        w.id === id ? { ...w, ...clamped } : w,
      ),
    }));
  },

  snap: (id, zone) => {
    const era = useSystem.getState().era;
    if (!ERA_CONFIG[era].snap) return;
    if (zone === 'top') {
      const win = get().windows.find((w) => w.id === id);
      if (win && !win.maximized) {
        get().toggleMaximize(id);
      }
      return;
    }
    const area = workArea(getViewport(), era);
    const target = snapBounds(zone, area);
    set((s) => ({
      windows: s.windows.map((w) => {
        if (w.id !== id) return w;
        const restoreBounds: Rect = w.restoreBounds ?? { x: w.x, y: w.y, w: w.w, h: w.h };
        return {
          ...w,
          ...target,
          maximized: false,
          snapped: zone,
          restoreBounds,
        };
      }),
    }));
    get().focus(id);
  },

  snapToSlot: (id, slot) => {
    set((s) => ({
      windows: s.windows.map((w) => {
        if (w.id !== id) return w;
        const restoreBounds: Rect = w.restoreBounds ?? { x: w.x, y: w.y, w: w.w, h: w.h };
        return {
          ...w,
          x: Math.round(slot.x),
          y: Math.round(slot.y),
          w: Math.round(slot.w),
          h: Math.round(slot.h),
          maximized: false,
          snapped: 'slot',
          restoreBounds,
        };
      }),
    }));
    get().focus(id);
  },

  restoreFromSnapOrMax: (id, pointerX, pointerY) => {
    const win = get().windows.find((w) => w.id === id);
    if (!win || (!win.maximized && !win.snapped)) return null;
    const rb = win.restoreBounds ?? { x: win.x, y: win.y, w: 520, h: 380 };
    const era = useSystem.getState().era;
    const nextRect = clampWindow(
      {
        x: Math.round(pointerX - rb.w / 2),
        y: Math.max(0, Math.round(pointerY - 12)),
        w: rb.w,
        h: rb.h,
      },
      getViewport(),
      era,
    );
    set((s) => ({
      windows: s.windows.map((w) =>
        w.id === id
          ? {
              ...w,
              ...nextRect,
              maximized: false,
              snapped: null,
              restoreBounds: null,
            }
          : w,
      ),
    }));
    return nextRect;
  },

  aeroShakeToggle: (activeWinId) => {
    const era = useSystem.getState().era;
    const isVD = era === '10' || era === '11';
    const state = get();
    const saved = shakeSavedMap.get(activeWinId);
    if (saved && saved.length > 0) {
      shakeSavedMap.delete(activeWinId);
      const validIds = new Set(saved);
      set((s) => ({
        windows: s.windows.map((w) => (validIds.has(w.id) ? { ...w, minimized: false } : w)),
      }));
      get().focus(activeWinId);
      try {
        soundEngine.playWindowSwoosh('up');
      } catch {
        /* ignore */
      }
      return 'restored';
    }
    const toMinimize = state.windows
      .filter((w) => {
        if (w.id === activeWinId || w.minimized) return false;
        if (isVD && getWinDesktop(w) !== state.activeVirtualDesktop) return false;
        return true;
      })
      .map((w) => w.id);
    if (toMinimize.length === 0) return 'none';
    shakeSavedMap.set(activeWinId, toMinimize);
    const minSet = new Set(toMinimize);
    set((s) => ({
      windows: s.windows.map((w) => (minSet.has(w.id) ? { ...w, minimized: true } : w)),
      activeId: activeWinId,
    }));
    try {
      soundEngine.playWindowSwoosh('down');
    } catch {
      /* ignore */
    }
    return 'minimized';
  },

  createVirtualDesktop: () => {
    const s = get();
    if (s.virtualDesktops.length >= 3) return null;
    const nextId = Math.max(...s.virtualDesktops) + 1;
    set({
      virtualDesktops: [...s.virtualDesktops, nextId],
      activeVirtualDesktop: nextId,
      activeId: pickTopActiveId(s.windows, undefined, nextId),
    });
    return nextId;
  },

  switchVirtualDesktop: (desktopId) => {
    set((s) => {
      if (!s.virtualDesktops.includes(desktopId)) return s;
      return {
        activeVirtualDesktop: desktopId,
        activeId: pickTopActiveId(s.windows, undefined, desktopId),
      };
    });
  },

  moveWindowToDesktop: (id, desktopId) => {
    set((s) => {
      if (!s.virtualDesktops.includes(desktopId)) return s;
      const nextWindows = s.windows.map((w) =>
        w.id === id ? { ...w, virtualDesktopId: desktopId } : w,
      );
      const nextActive =
        s.activeId === id && desktopId !== s.activeVirtualDesktop
          ? pickTopActiveId(nextWindows, id, s.activeVirtualDesktop)
          : s.activeId;
      return { windows: nextWindows, activeId: nextActive };
    });
  },

  setTitle: (id, title) => {
    set((s) => ({
      windows: s.windows.map((w) => (w.id === id ? { ...w, title } : w)),
    }));
  },

  registerCloseGuard: (id, guard) => {
    closeGuards.set(id, guard);
    return () => {
      if (closeGuards.get(id) === guard) {
        closeGuards.delete(id);
      }
    };
  },

  setTileRatio: (ratio) => {
    set({ tileRatio: Math.max(0.2, Math.min(0.8, ratio)) });
  },

  swapTileOrder: (idA, idB) => {
    if (idA === idB) return;
    set((s) => {
      const idxA = s.windows.findIndex((w) => w.id === idA);
      const idxB = s.windows.findIndex((w) => w.id === idB);
      if (idxA === -1 || idxB === -1) return s;
      const next = [...s.windows];
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return { windows: next };
    });
  },

  reclampAll: () => {
    const era = useSystem.getState().era;
    const vp = getViewport();
    const area = workArea(vp, era);
    set((s) => ({
      windows: s.windows.map((w) => {
        if (w.maximized) {
          return { ...w, x: area.x, y: area.y, w: area.w, h: area.h };
        }
        if (w.snapped === 'left' || w.snapped === 'right' || w.snapped === 'top-left' || w.snapped === 'top-right' || w.snapped === 'bottom-left' || w.snapped === 'bottom-right') {
          const target = snapBounds(w.snapped, area);
          return { ...w, ...target };
        }
        const clamped = clampWindow({ x: w.x, y: w.y, w: w.w, h: w.h }, vp, era);
        return { ...w, ...clamped };
      }),
    }));
  },

  showMessageBox: (opts) => {
    return new Promise<string>((resolve) => {
      const vp = getViewport();
      const w = 390;
      const h = 175;
      const x = Math.round((vp.w - w) / 2);
      const y = Math.round((vp.h - h) / 2);
      const id = get().open('msgbox', { ...opts, title: opts.title }, { x, y, w, h });
      msgBoxResolvers.set(id, resolve);
    });
  },

  resolveMessageBox: (id, button) => {
    const res = msgBoxResolvers.get(id);
    if (res) {
      msgBoxResolvers.delete(id);
      res(button);
    }
    get().forceClose(id);
  },

  showFileDialog: (opts) => {
    return new Promise<FileDialogResult>((resolve) => {
      const vp = getViewport();
      const w = 510;
      const h = 370;
      const x = Math.round((vp.w - w) / 2);
      const y = Math.round((vp.h - h) / 2);
      const id = get().open(
        'filedialog',
        {
          ...opts,
          title: opts.title ?? (opts.mode === 'save' ? 'Save As' : 'Open'),
        },
        { x, y, w, h },
      );
      fileDialogResolvers.set(id, resolve);
    });
  },

  resolveFileDialog: (id, result) => {
    const res = fileDialogResolvers.get(id);
    if (res) {
      fileDialogResolvers.delete(id);
      res(result);
    }
    get().forceClose(id);
  },
}));
