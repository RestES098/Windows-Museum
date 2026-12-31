import React, { useCallback, useEffect, useState } from 'react';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';
import { BiosBootSpeed, BiosClockOption, useRealismStore } from './realismStore';

const CLOCKS: BiosClockOption[] = ['350 MHz', '667 MHz', '4.2 GHz'];

export const EraBiosUtility: React.FC = () => {
  const open = useRealismStore((s) => s.biosOpen);
  const setOpen = useRealismStore((s) => s.setBiosOpen);
  const hwAcousticsEnabled = useRealismStore((s) => s.hwAcousticsEnabled);
  const setHwAcousticsEnabled = useRealismStore((s) => s.setHwAcousticsEnabled);
  const biosCpuClock = useRealismStore((s) => s.biosCpuClock);
  const setBiosCpuClock = useRealismStore((s) => s.setBiosCpuClock);
  const biosBootSpeed = useRealismStore((s) => s.biosBootSpeed);
  const setBiosBootSpeed = useRealismStore((s) => s.setBiosBootSpeed);
  const biosDefaultEra = useRealismStore((s) => s.biosDefaultEra);
  const setBiosDefaultEra = useRealismStore((s) => s.setBiosDefaultEra);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [crtBezel, setCrtBezel] = useSimSetting<number>('CRTBezel', 0);

  const [cursor, setCursor] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    if (open) {
      unlockAchievement('bios-hacker');
      setConfirmExit(false);
    }
  }, [open, unlockAchievement]);

  const toggleItem = useCallback(
    (idx: number) => {
      if (idx === 0) {
        setCrtBezel(crtBezel === 1 ? 0 : 1);
      } else if (idx === 1) {
        setHwAcousticsEnabled(!hwAcousticsEnabled);
      } else if (idx === 2) {
        const next = CLOCKS[(CLOCKS.indexOf(biosCpuClock) + 1) % CLOCKS.length];
        setBiosCpuClock(next);
      } else if (idx === 3) {
        const next = ERA_ORDER[(ERA_ORDER.indexOf(biosDefaultEra) + 1) % ERA_ORDER.length];
        setBiosDefaultEra(next);
      } else if (idx === 4) {
        const next: BiosBootSpeed = biosBootSpeed === 'Authentic' ? 'Fast' : 'Authentic';
        setBiosBootSpeed(next);
      } else if (idx === 5) {
        setConfirmExit(true);
      }
    },
    [
      crtBezel,
      setCrtBezel,
      hwAcousticsEnabled,
      setHwAcousticsEnabled,
      biosCpuClock,
      setBiosCpuClock,
      biosDefaultEra,
      setBiosDefaultEra,
      biosBootSpeed,
      setBiosBootSpeed,
    ],
  );

  const saveAndReboot = useCallback(() => {
    setConfirmExit(false);
    setOpen(false);
    useSystem.setState({ authenticBoot: true, booting: biosDefaultEra });
  }, [setOpen, biosDefaultEra]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (confirmExit) {
        if (e.key.toLowerCase() === 'y' || e.key === 'Enter') saveAndReboot();
        else if (e.key.toLowerCase() === 'n' || e.key === 'Escape') setConfirmExit(false);
        return;
      }
      if (e.key === 'ArrowUp') setCursor((c) => (c + 5) % 6);
      else if (e.key === 'ArrowDown') setCursor((c) => (c + 1) % 6);
      else if (e.key === 'Enter' || e.key === ' ') toggleItem(cursor);
      else if (e.key === 'F10') setConfirmExit(true);
      else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, confirmExit, cursor, toggleItem, saveAndReboot, setOpen]);

  if (!open) return null;

  const rows = [
    { label: 'CRT Monitor Curvature & Scanlines', val: crtBezel === 1 ? 'Enabled' : 'Disabled' },
    { label: '90s Hardware Acoustics (Fan / Keys)', val: hwAcousticsEnabled ? 'Enabled' : 'Disabled' },
    { label: 'CPU Clock Display (Turbo)', val: biosCpuClock },
    { label: 'Default Boot Era', val: `Windows ${biosDefaultEra.toUpperCase()}` },
    { label: 'Boot Animation Speed', val: biosBootSpeed },
    { label: 'Save & Exit Setup (F10)', val: 'Reboot OS' },
  ];

  return (
    <div
      data-testid="era-bios-utility"
      className="fixed inset-0 bg-[#0000AA] text-white font-mono text-xs sm:text-sm p-4 sm:p-8 flex flex-col justify-between select-none"
      style={{ zIndex: Z_LAYERS.boot + 20 }}
    >
      <div className="max-w-3xl mx-auto w-full space-y-4">
        <div className="text-center border-b-2 border-[#FFFF55] pb-2 text-[#FFFF55] font-bold">
          CMOS Setup Utility - Copyright (C) 1985-1998 Temporal Award BIOS
        </div>

        <div className="border-2 border-double border-white p-4 space-y-2">
          {rows.map((r, idx) => {
            const active = idx === cursor;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => {
                  setCursor(idx);
                  toggleItem(idx);
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer ${
                  active ? 'bg-[#AA0000] text-[#FFFF55] font-bold' : 'text-[#FFFF55] hover:bg-white/10'
                }`}
              >
                <span>{r.label}</span>
                <span className="text-white">[{r.val}]</span>
              </button>
            );
          })}
        </div>

        <div className="border border-white/60 p-3 text-xs text-cyan-200">
          Hint: Click any row or use ↑/↓ + Enter to toggle live simulator hardware settings. Press F10 to save &amp;
          reboot through the boot sequence.
        </div>
      </div>

      <div className="max-w-3xl mx-auto w-full border-t border-white/60 pt-2 flex flex-wrap justify-between gap-2 text-xs text-[#FFFF55]">
        <span>↑↓:Select Item   Enter/Click:Change   F10:Save &amp; Exit   ESC:Quit</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => setConfirmExit(true)} className="px-3 py-1 bg-[#AA0000] text-white cursor-pointer font-bold">
            F10: Save &amp; Exit
          </button>
          <button type="button" onClick={() => setOpen(false)} className="px-3 py-1 bg-[#AAAAAA] text-black cursor-pointer font-bold">
            ESC: Exit
          </button>
        </div>
      </div>

      {confirmExit && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center">
          <div className="bg-[#AA0000] border-2 border-white p-5 text-center space-y-4 shadow-2xl">
            <div className="text-[#FFFF55] font-bold">SAVE to CMOS and EXIT (Y/N)?</div>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={saveAndReboot} className="px-4 py-1 bg-white text-black font-bold cursor-pointer">
                Y (Save &amp; Reboot)
              </button>
              <button type="button" onClick={() => setConfirmExit(false)} className="px-4 py-1 bg-[#AAAAAA] text-black font-bold cursor-pointer">
                N (Cancel)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
