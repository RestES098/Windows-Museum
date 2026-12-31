import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from './system';
import { useWindowManager } from './windowManager';

export interface AltTabState {
  open: boolean;
  windowIds: string[];
  selectedIndex: number;
}

export function useGlobalHotkeys(): AltTabState & { cancelAltTab: () => void } {
  const [altTab, setAltTab] = useState<AltTabState>({
    open: false,
    windowIds: [],
    selectedIndex: 0,
  });
  const altTabRef = useRef(altTab);
  altTabRef.current = altTab;

  useEffect(() => {
    let shiftTimes: number[] = [];

    const isEditable = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const wm = useWindowManager.getState();
      const sys = useSystem.getState();
      const real = useRealismStore.getState();

      // 5x rapid Shift -> Sticky Keys Easter Egg
      if (e.key === 'Shift' && !e.repeat) {
        const now = Date.now();
        shiftTimes = [...shiftTimes.filter((t) => now - t < 2500), now];
        if (shiftTimes.length >= 5) {
          shiftTimes = [];
          try {
            soundEngine.playStickyKeysChirp();
          } catch {
            /* audio unavailable */
          }
          real.setStickyKeysOpen(true);
        }
      }

      // Alt+Q or Alt+W -> Vista/7 Flip 3D (Alt+Q) or Era Window Switcher
      if (e.altKey && !e.ctrlKey && (e.key.toLowerCase() === 'w' || e.key.toLowerCase() === 'q')) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key.toLowerCase() === 'q' && (sys.era === 'vista' || sys.era === '7')) {
          sys.toggleFlip3D();
          return;
        }
        const ordered = [...wm.windows].sort((a, b) => b.z - a.z).map((w) => w.id);
        if (ordered.length === 0) return;
        if (!real.switcherOpen) {
          real.setSwitcher({
            open: true,
            ids: ordered,
            index: ordered.length > 1 ? 1 : 0,
          });
        } else {
          real.setSwitcher({
            open: true,
            index:
              (real.switcherIndex + (e.shiftKey ? -1 : 1) + real.switcherIds.length) %
              Math.max(1, real.switcherIds.length),
          });
        }
        return;
      }

      // Alt+R -> Era Run Dialog
      if (e.altKey && !e.ctrlKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        e.stopPropagation();
        real.setRunOpen(true);
        return;
      }

      // Ctrl+Shift+Esc -> Era Task Manager
      if (e.ctrlKey && e.shiftKey && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        real.setTaskMgrOpen(true);
        return;
      }

      // Alt+T -> Era Task Manager
      if (e.altKey && !e.ctrlKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        e.stopPropagation();
        real.setTaskMgrOpen(true);
        return;
      }

      // Alt+L -> Era Lock Screen
      if (e.altKey && !e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        e.stopPropagation();
        real.setLockOpen(true);
        return;
      }

      // Alt+Tab or Alt+` (Backquote) -> Task Switcher
      if (e.altKey && !e.ctrlKey && (e.key === 'Tab' || e.code === 'Backquote')) {
        e.preventDefault();
        e.stopPropagation();
        const prev = altTabRef.current;
        const ordered = [...wm.windows].sort((a, b) => b.z - a.z).map((w) => w.id);
        if (ordered.length === 0) return;
        const next: AltTabState = !prev.open
          ? { open: true, windowIds: ordered, selectedIndex: ordered.length > 1 ? 1 : 0 }
          : {
              ...prev,
              selectedIndex:
                (prev.selectedIndex + (e.shiftKey ? -1 : 1) + prev.windowIds.length) %
                prev.windowIds.length,
            };
        altTabRef.current = next;
        setAltTab(next);
        return;
      }

      // Ctrl+Shift+Tab or Ctrl+Alt+F -> Vista/7 Flip 3D
      if (
        (e.ctrlKey && e.shiftKey && e.key === 'Tab') ||
        (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'f')
      ) {
        if (sys.era === 'vista' || sys.era === '7' || sys.flip3DOpen) {
          e.preventDefault();
          e.stopPropagation();
          sys.toggleFlip3D();
          return;
        }
      }

      if (e.key === 'F5' && !isEditable(e.target)) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('winsim:desktop-refresh'));
        return;
      }

      if (e.key === 'Escape') {
        if (real.switcherOpen) {
          real.setSwitcher({ open: false });
          return;
        }
        if (altTabRef.current.open) {
          const closed = { open: false, windowIds: [], selectedIndex: 0 };
          altTabRef.current = closed;
          setAltTab(closed);
          return;
        }
        if (sys.flip3DOpen) {
          sys.setFlip3DOpen(false);
          return;
        }
        if (sys.startOpen) {
          sys.setStartOpen(false);
          return;
        }
        return;
      }

      if (isEditable(e.target)) return;

      // Ctrl+R or Ctrl+Alt+R -> Run dialog
      if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        e.stopPropagation();
        wm.open('run');
        return;
      }

      // Ctrl+Shift+T or Ctrl+Alt+H -> Toggle Chrono-Hypervisor Dock
      if (
        (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 't') ||
        (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'h')
      ) {
        e.preventDefault();
        e.stopPropagation();
        sys.toggleDock();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        const real = useRealismStore.getState();
        if (real.switcherOpen) {
          const targetId = real.switcherIds[real.switcherIndex];
          real.setSwitcher({ open: false });
          if (targetId) useWindowManager.getState().restore(targetId);
        }
        const prev = altTabRef.current;
        if (!prev.open) return;
        const targetId = prev.windowIds[prev.selectedIndex];
        const closed = { open: false, windowIds: [], selectedIndex: 0 };
        altTabRef.current = closed;
        setAltTab(closed);
        if (targetId) {
          useWindowManager.getState().restore(targetId);
        }
      }
    };

    const onBlur = () => {
      if (useRealismStore.getState().switcherOpen) {
        useRealismStore.getState().setSwitcher({ open: false });
      }
      if (altTabRef.current.open) {
        const closed = { open: false, windowIds: [], selectedIndex: 0 };
        altTabRef.current = closed;
        setAltTab(closed);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return {
    ...altTab,
    cancelAltTab: () => {
      const closed = { open: false, windowIds: [], selectedIndex: 0 };
      altTabRef.current = closed;
      setAltTab(closed);
    },
  };
}
