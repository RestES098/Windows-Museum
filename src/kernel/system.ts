import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { microsoftAudioEngine } from '../audio/microsoftAudioEngine';
import { useRegistry } from './registry';
import { AppId, EraId } from './types';

export type ScreensaverId = 'starfield' | 'mystify' | 'logo';

export interface UACPendingRequest {
  appId: AppId;
  props?: Record<string, unknown>;
}

interface SystemStore {
  era: EraId;
  authenticBoot: boolean;
  xray: boolean;
  dockAutoHide: boolean;
  booting: EraId | null;
  dockVisible: boolean;
  startOpen: boolean;
  flip3DOpen: boolean;
  shutDownOpen: boolean;
  bsodOpen: boolean;
  bootMenuOpen: boolean;
  safeMode: boolean;
  activeScreensaver: ScreensaverId | null;
  uacRequest: UACPendingRequest | null;
  dialUpOpen: boolean;
  degaussing: boolean;
  aeroPeek: 'desktop' | string | null;
  switchEra: (target: EraId) => void;
  finishBoot: () => void;
  setAuthenticBoot: (val: boolean) => void;
  setXray: (val: boolean) => void;
  setDockAutoHide: (val: boolean) => void;
  setDockVisible: (val: boolean) => void;
  toggleDock: () => void;
  setStartOpen: (open: boolean) => void;
  toggleStart: () => void;
  setFlip3DOpen: (open: boolean) => void;
  toggleFlip3D: () => void;
  setShutDownOpen: (open: boolean) => void;
  triggerBSOD: () => void;
  proceedToBootMenu: () => void;
  bootIntoSafeMode: () => void;
  rebootNormalMode: () => void;
  startScreensaver: (id: ScreensaverId) => void;
  stopScreensaver: () => void;
  setUACRequest: (req: UACPendingRequest | null) => void;
  setDialUpOpen: (open: boolean) => void;
  triggerDegauss: () => void;
  setAeroPeek: (target: 'desktop' | string | null) => void;
}

export const useSystem = create<SystemStore>()(
  persist(
    (set, get) => ({
      era: '95',
      authenticBoot: false,
      xray: false,
      dockAutoHide: false,
      booting: null,
      dockVisible: true,
      startOpen: false,
      flip3DOpen: false,
      shutDownOpen: false,
      bsodOpen: false,
      bootMenuOpen: false,
      safeMode: false,
      activeScreensaver: null,
      uacRequest: null,
      dialUpOpen: false,
      degaussing: false,
      aeroPeek: null,
      switchEra: (target) => {
        if (target === get().era && !get().booting) return;
        set({
          startOpen: false,
          flip3DOpen: false,
          shutDownOpen: false,
          bsodOpen: false,
          bootMenuOpen: false,
          uacRequest: null,
          aeroPeek: null,
        });
        if (get().authenticBoot) {
          set({ booting: target });
        } else {
          useRegistry.getState().syncEraMetadata(target);
          set({ era: target, booting: null });
          try {
            microsoftAudioEngine.playStartupChime(target);
          } catch {
            /* audio unavailable */
          }
        }
      },
      finishBoot: () => {
        const target = get().booting;
        if (!target) return;
        useRegistry.getState().syncEraMetadata(target);
        set({
          era: target,
          booting: null,
          startOpen: false,
          flip3DOpen: false,
          shutDownOpen: false,
          aeroPeek: null,
        });
      },
      setAuthenticBoot: (authenticBoot) => set({ authenticBoot }),
      setXray: (xray) => set({ xray }),
      setDockAutoHide: (dockAutoHide) => set({ dockAutoHide }),
      setDockVisible: (dockVisible) => set({ dockVisible }),
      toggleDock: () => set((s) => ({ dockVisible: !s.dockVisible })),
      setStartOpen: (startOpen) => set({ startOpen }),
      toggleStart: () => set((s) => ({ startOpen: !s.startOpen })),
      setFlip3DOpen: (flip3DOpen) => set({ flip3DOpen, startOpen: false }),
      toggleFlip3D: () => set((s) => ({ flip3DOpen: !s.flip3DOpen, startOpen: false })),
      setShutDownOpen: (shutDownOpen) => set({ shutDownOpen, startOpen: false }),
      triggerBSOD: () =>
        set({
          bsodOpen: true,
          bootMenuOpen: false,
          startOpen: false,
          flip3DOpen: false,
          uacRequest: null,
        }),
      proceedToBootMenu: () => set({ bsodOpen: false, bootMenuOpen: true }),
      bootIntoSafeMode: () =>
        set({
          bsodOpen: false,
          bootMenuOpen: false,
          safeMode: true,
          startOpen: false,
        }),
      rebootNormalMode: () => {
        const cur = get().era;
        set({
          bsodOpen: false,
          bootMenuOpen: false,
          safeMode: false,
          booting: cur,
        });
      },
      startScreensaver: (id) => set({ activeScreensaver: id, startOpen: false }),
      stopScreensaver: () => set({ activeScreensaver: null }),
      setUACRequest: (uacRequest) => set({ uacRequest, startOpen: false }),
      setDialUpOpen: (dialUpOpen) => set({ dialUpOpen }),
      triggerDegauss: () => {
        if (get().degaussing) return;
        set({ degaussing: true });
        window.setTimeout(() => {
          set({ degaussing: false });
        }, 720);
      },
      setAeroPeek: (aeroPeek) => set({ aeroPeek }),
    }),
    {
      name: 'winsim-system',
      version: 1,
      partialize: (state) => ({
        era: state.era,
        authenticBoot: state.authenticBoot,
        xray: state.xray,
        dockAutoHide: state.dockAutoHide,
      }),
    },
  ),
);
