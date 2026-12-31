import { useEffect } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { playSnapPop } from '../browser/retroBrowserAudio';
import { useRealismStore } from '../components/realismStore';
import { SIM_REG_PATH, eraRegPath, getValue, useRegistry } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { useFileClipboard } from '../system/fileClipboard';
import { downloadDesktopSnapshotPng } from '../system/nostalgiaExporter';
import { supportsAeroSnap, supportsVirtualDesktops } from '../system/windowSnapEngine';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

export function useEraKeyboard(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const real = useRealismStore.getState();
      const sys = useSystem.getState();
      const wm = useWindowManager.getState();

      if (e.key === 'F1') {
        e.preventDefault();
        e.stopPropagation();
        real.setShortcutsOpen(!real.shortcutsOpen);
        return;
      }

      if (e.key === 'PrintScreen') {
        e.preventDefault();
        const tree = useRegistry.getState().tree;
        const wp = String(getValue(tree, eraRegPath(sys.era), 'ActiveWallpaper')?.data ?? 'default');
        const variant = String(getValue(tree, eraRegPath(sys.era), 'ThemeVariant')?.data ?? 'Default');
        const openWins = wm.windows.map((w) => w.title);
        window.dispatchEvent(new CustomEvent('winsim:shutter-flash'));
        try {
          soundEngine.playExplorerClick();
        } catch {
          /* ignore */
        }
        downloadDesktopSnapshotPng({
          era: sys.era,
          wallpaperId: wp,
          variant,
          openWindows: openWins,
          userName: real.userName,
          lang: real.lang,
        });
        return;
      }

      if (e.altKey && e.key === 'F4') {
        e.preventDefault();
        e.stopPropagation();
        if (wm.activeId) {
          void wm.close(wm.activeId);
        } else {
          sys.setShutDownOpen(true);
        }
        return;
      }

      // Phase 5A: Ctrl+Alt+Tab -> 9-Era Task Switcher / Win 10-11 Task View
      if (e.ctrlKey && e.altKey && e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        const hasVD = supportsVirtualDesktops(sys.era);
        const ordered = [...wm.windows]
          .filter((w) => !hasVD || (w.virtualDesktopId ?? 1) === wm.activeVirtualDesktop)
          .sort((a, b) => b.z - a.z)
          .map((w) => w.id);
        if (!hasVD && ordered.length === 0) return;
        if (!real.switcherOpen) {
          real.setSwitcher({
            open: true,
            ids: ordered,
            index: ordered.length > 1 ? 1 : 0,
          });
        } else {
          const len = Math.max(1, ordered.length);
          real.setSwitcher({
            open: true,
            ids: ordered,
            index: (real.switcherIndex + (e.shiftKey ? -1 : 1) + len) % len,
          });
        }
        return;
      }

      // Phase 5A: Alt+ArrowLeft/Right/Up/Down -> Active Window Snap Shortcuts
      if (
        !isEditableTarget(e.target) &&
        e.altKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        supportsAeroSnap(sys.era) &&
        wm.activeId &&
        (e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown')
      ) {
        const activeTarget = wm.windows.find((w) => w.id === wm.activeId && !w.minimized);
        if (activeTarget) {
          e.preventDefault();
          e.stopPropagation();
          const isMuted =
            Number(getValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data ?? 0) === 1;
          if (e.key === 'ArrowLeft') {
            wm.snap(activeTarget.id, 'left');
            playSnapPop(isMuted);
          } else if (e.key === 'ArrowRight') {
            wm.snap(activeTarget.id, 'right');
            playSnapPop(isMuted);
          } else if (e.key === 'ArrowUp') {
            wm.snap(activeTarget.id, 'top');
            playSnapPop(isMuted);
          } else if (e.key === 'ArrowDown') {
            if (activeTarget.maximized || activeTarget.snapped) {
              wm.restoreFromSnapOrMax(
                activeTarget.id,
                activeTarget.x + activeTarget.w / 2,
                activeTarget.y + 24,
              );
              playSnapPop(isMuted);
            } else {
              wm.minimize(activeTarget.id);
            }
          }
          return;
        }
      }

      if (isEditableTarget(e.target)) return;

      if (
        real.runOpen ||
        real.taskMgrOpen ||
        real.personalizeOpen ||
        real.mousePropsOpen ||
        real.shortcutsOpen ||
        real.lockOpen ||
        sys.bsodOpen ||
        sys.shutDownOpen
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (e.ctrlKey && !e.shiftKey && !e.altKey && key === 'z') {
        const msg = useFileClipboard.getState().undoLast();
        if (msg) {
          e.preventDefault();
          e.stopPropagation();
          real.pushNotification(
            real.lang === 'fa' ? 'بازگردانی عملیات (Undo)' : 'Undo Action',
            msg,
          );
        }
        return;
      }

      const activeWin = wm.activeId ? wm.windows.find((w) => w.id === wm.activeId) : null;
      const isExplorerActive = activeWin?.appId === 'explorer';
      const isDesktopFocused = !wm.activeId;

      if (!isDesktopFocused && !isExplorerActive) return;

      const emit = (desktopEvt: string, explorerAction: string, extra?: Record<string, unknown>) => {
        e.preventDefault();
        e.stopPropagation();
        if (isExplorerActive && activeWin) {
          window.dispatchEvent(
            new CustomEvent('winsim:explorer-action', {
              detail: { windowId: activeWin.id, action: explorerAction, ...extra },
            }),
          );
        } else {
          window.dispatchEvent(new CustomEvent(desktopEvt, { detail: extra }));
        }
      };

      if (e.ctrlKey && !e.shiftKey && !e.altKey && key === 'a') {
        emit('winsim:desktop-select-all', 'select-all');
      } else if (e.ctrlKey && !e.shiftKey && !e.altKey && key === 'c') {
        emit('winsim:desktop-copy', 'copy');
      } else if (e.ctrlKey && !e.shiftKey && !e.altKey && key === 'x') {
        emit('winsim:desktop-cut', 'cut');
      } else if (e.ctrlKey && !e.shiftKey && !e.altKey && key === 'v') {
        emit('winsim:desktop-paste', 'paste');
      } else if (e.ctrlKey && e.shiftKey && !e.altKey && key === 'n') {
        emit('winsim:desktop-new-folder', 'new-folder');
      } else if (e.key === 'Delete' && e.shiftKey) {
        emit('winsim:desktop-perm-delete', 'perm-delete');
      } else if (e.key === 'Delete' && !e.shiftKey) {
        emit('winsim:desktop-delete', 'delete');
      } else if (e.key === 'F2' && isExplorerActive) {
        emit('winsim:desktop-rename', 'rename');
      } else if (
        isDesktopFocused &&
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        emit('winsim:desktop-arrow', 'arrow', { direction: e.key });
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);
}
