import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ERA_TOKENS } from '../eras';
import { EraIcon } from '../eras/icons';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const BootTransition: React.FC = () => {
  const booting = useSystem((s) => s.booting);
  const finishBoot = useSystem((s) => s.finishBoot);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!booting) {
      setProgress(0);
      return;
    }
    soundEngine.playStartupChime(booting);
    setProgress(8);
    const start = performance.now();
    const duration = 1650;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        finishBoot();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [booting, finishBoot]);

  if (!booting) return null;

  const cfg = ERA_CONFIG[booting];
  const font = ERA_TOKENS[booting]['--font'];

  // Era 1.0 / 3.1: BIOS POST Memory Check + MS-DOS C:\>WIN.COM Boot
  if (booting === '1.0' || booting === '3.1') {
    const memKb = Math.min(640, Math.round((progress / 65) * 640));
    return (
      <div
        data-testid="boot-transition"
        className="fixed inset-0 bg-black text-neutral-200 font-mono text-sm p-10 flex flex-col justify-between select-none"
        style={{ zIndex: Z_LAYERS.boot }}
      >
        <div className="space-y-2">
          <div className="text-white font-bold">ROM BIOS (C) 1985-1992 TEMPORAL SYSTEMS INC.</div>
          <div>Base Memory Test: {memKb}K OK</div>
          {progress > 35 && <div>HIMEM.SYS Extended Memory Manager Installed.</div>}
          {progress > 55 && (
            <div className="pt-3 text-emerald-400">
              C:\&gt;WIN.COM{'\n'}
              <div>Loading {cfg.label} ({cfg.versionText})...</div>
            </div>
          )}
        </div>
        <div className="text-xs text-neutral-500">Press DEL to enter SETUP</div>
      </div>
    );
  }

  // Era XP: Pitch-black screen with XP emblem + 3 scrolling royal-blue capsules
  if (booting === 'xp') {
    const offset = (progress * 2.2) % 180;
    return (
      <div
        data-testid="boot-transition"
        className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center gap-7 select-none"
        style={{ zIndex: Z_LAYERS.boot, fontFamily: 'Tahoma, sans-serif' }}
      >
        <div className="flex items-center gap-3">
          <EraIcon kind="winver" size={52} era="xp" />
          <div>
            <div className="text-xs tracking-widest text-neutral-400">Microsoft</div>
            <div className="text-3xl font-bold tracking-tight">
              Windows <span className="text-orange-500 text-xl align-top font-semibold">XP</span>
            </div>
          </div>
        </div>

        <div className="w-44 h-4 rounded border border-neutral-500 p-0.5 overflow-hidden bg-black relative">
          <div
            className="flex gap-1 absolute top-0.5 bottom-0.5"
            style={{ left: `${offset - 36}px` }}
          >
            <span className="w-3 h-full rounded-[1px] bg-gradient-to-b from-sky-300 to-blue-700" />
            <span className="w-3 h-full rounded-[1px] bg-gradient-to-b from-sky-300 to-blue-700" />
            <span className="w-3 h-full rounded-[1px] bg-gradient-to-b from-sky-300 to-blue-700" />
          </div>
        </div>
      </div>
    );
  }

  // Era 8 / 10 / 11: Modern Black Screen with Blue Emblem + Circular Spinning Dots
  if (booting === '8' || booting === '10' || booting === '11') {
    return (
      <div
        data-testid="boot-transition"
        className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center gap-10 select-none"
        style={{ zIndex: Z_LAYERS.boot, fontFamily: font }}
      >
        <EraIcon kind="winver" size={64} era={booting} />
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          className="animate-spin"
          aria-hidden="true"
        >
          {[0, 45, 90, 135, 180, 225].map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <circle
                key={deg}
                cx={18 + Math.cos(rad) * 13}
                cy={18 + Math.sin(rad) * 13}
                r="2.1"
                fill="#FFFFFF"
                opacity={0.25 + idx * 0.14}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  // Era 95 / Vista / 7: Classic/Aero Animated Ribbon Bar
  return (
    <div
      data-testid="boot-transition"
      className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center gap-6 select-none"
      style={{ zIndex: Z_LAYERS.boot, fontFamily: font }}
    >
      <EraIcon kind="winver" size={54} era={booting} />
      <div className="text-xl font-semibold tracking-wide">
        Starting {cfg.label}…
      </div>
      <div className="w-64 h-3 bg-neutral-900 border border-neutral-600 p-0.5 rounded-sm overflow-hidden">
        <div
          className="h-full transition-none"
          style={{
            width: `${progress}%`,
            background:
              booting === '95'
                ? 'linear-gradient(90deg, #000080, #38BDF8, #000080)'
                : 'linear-gradient(90deg, #10B981, #34D399, #38BDF8)',
          }}
        />
      </div>
      <div className="text-xs text-neutral-400">{cfg.versionText}</div>
    </div>
  );
};
