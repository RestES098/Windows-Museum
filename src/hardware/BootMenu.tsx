import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

const BOOT_OPTIONS = [
  { id: 'safe', label: 'Safe Mode', desc: 'Load minimal VGA drivers without wallpaper, Aero Glass, or startup extras.' },
  { id: 'safecmd', label: 'Safe Mode with Command Prompt', desc: 'Start Windows in Safe Mode and immediately open the VFS Command Shell.' },
  { id: 'normal', label: 'Start Windows Normally', desc: 'Boot into full color desktop shell with active theme, wallpapers, and audio.' },
] as const;

export const BootMenu: React.FC = () => {
  const era = useSystem((s) => s.era);
  const bootMenuOpen = useSystem((s) => s.bootMenuOpen);
  const bootIntoSafeMode = useSystem((s) => s.bootIntoSafeMode);
  const rebootNormalMode = useSystem((s) => s.rebootNormalMode);
  const open = useWindowManager((s) => s.open);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedIdxRef = useRef(0);
  const [countdown, setCountdown] = useState(25);

  selectedIdxRef.current = selectedIdx;

  const executeChoice = useCallback(
    (idx: number) => {
      const opt = BOOT_OPTIONS[idx] ?? BOOT_OPTIONS[2];
      if (opt.id === 'safe') {
        bootIntoSafeMode();
      } else if (opt.id === 'safecmd') {
        bootIntoSafeMode();
        open('terminal');
      } else {
        rebootNormalMode();
      }
    },
    [bootIntoSafeMode, open, rebootNormalMode],
  );

  useEffect(() => {
    if (!bootMenuOpen) {
      setSelectedIdx(0);
      setCountdown(25);
      return;
    }

    const interval = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          window.clearInterval(interval);
          executeChoice(selectedIdxRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + BOOT_OPTIONS.length) % BOOT_OPTIONS.length);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % BOOT_OPTIONS.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeChoice(selectedIdxRef.current);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [bootMenuOpen, executeChoice]);

  if (!bootMenuOpen) return null;

  const cfg = ERA_CONFIG[era];

  return (
    <div
      data-testid="windows-boot-menu"
      className="fixed inset-0 bg-black text-neutral-200 font-mono text-xs sm:text-sm p-8 sm:p-12 flex flex-col justify-between select-none"
      style={{ zIndex: Z_LAYERS.bootMenu }}
    >
      <div className="max-w-2xl space-y-6">
        <div className="bg-neutral-300 text-black font-bold px-3 py-1 text-center">
          Windows Advanced Boot Options — {cfg.label}
        </div>

        <p className="leading-relaxed text-neutral-300">
          We apologize for the inconvenience, but Windows did not start successfully. A recent
          hardware or software change (or manual kernel stop) might have caused this.
        </p>

        <div className="space-y-1.5 pl-4">
          {BOOT_OPTIONS.map((opt, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={opt.id}
                type="button"
                data-boot-option={opt.id}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => executeChoice(idx)}
                className={`block w-full max-w-md text-left px-3 py-1.5 cursor-pointer ${
                  active ? 'bg-neutral-200 text-black font-bold' : 'text-neutral-200 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-neutral-700 text-neutral-400">
          Description: {BOOT_OPTIONS[selectedIdx].desc}
        </div>
      </div>

      <div className="max-w-2xl flex items-center justify-between text-neutral-400 pt-4 border-t border-neutral-800">
        <span>Use the UP and DOWN arrow keys to move the highlight to your choice, or click an option.</span>
        <span>Seconds until Windows starts: {countdown}</span>
      </div>
    </div>
  );
};
