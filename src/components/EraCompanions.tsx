import React, { useState } from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const CLIPPY_TIPS = [
  "It looks like you're exploring 40 years of Windows! Try pressing Alt+R and typing 'winver'.",
  'Did you know? Pressing Shift 5 times triggers the classic Sticky Keys chirp!',
  'Files you save in Windows 95 Notepad or Paint travel forward all the way to Windows 11.',
  'Try pressing Alt+T for Task Manager, or Alt+L to lock your workstation.',
  'Need a nostalgic crash? Type "bsod" in Terminal, then boot into Safe Mode!',
];

export const EraCompanions: React.FC = () => {
  const era = useSystem((s) => s.era);
  const clippyOpen = useRealismStore((s) => s.clippyOpen);
  const setClippyOpen = useRealismStore((s) => s.setClippyOpen);

  const [tipIdx, setTipIdx] = useState(0);

  if (era === 'vista' || era === '7') {
    return null;
  }

  // Windows 98 & XP Optional Clippy Assistant
  if (era === '95' || era === 'xp') {
    const bottom = ERA_CONFIG[era].taskbar.height + 10;
    if (!clippyOpen) return null;
    return (
      <>
        {clippyOpen && (
          <div
            data-testid="era-clippy-companion"
            className="fixed right-6 flex flex-col items-end gap-2 select-none"
            style={{ bottom: bottom + 22, zIndex: Z_LAYERS.clippy + 2 }}
          >
            <div className="w-60 p-3 rounded-xl bg-[#FFFFE1] text-black border border-black shadow-[3px_3px_0_rgba(0,0,0,0.3)] text-xs">
              <div className="flex justify-between items-start gap-2">
                <p className="leading-snug">{CLIPPY_TIPS[tipIdx % CLIPPY_TIPS.length]}</p>
                <button
                  type="button"
                  onClick={() => setClippyOpen(false)}
                  className="font-bold cursor-pointer"
                >
                  ×
                </button>
              </div>
              <div className="flex justify-end mt-2">
                <button
                  type="button"
                  onClick={() => setTipIdx((i) => i + 1)}
                  className="px-2 py-0.5 bg-[#E1E1E1] border border-black/40 text-[10px] cursor-pointer"
                >
                  Next tip →
                </button>
              </div>
            </div>
            <svg width="46" height="58" viewBox="0 0 46 58" className="drop-shadow-md">
              <path
                d="M16 42 V16 A8 8 0 0 1 32 16 V40 A11 11 0 0 1 10 40 V19"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="19" cy="19" r="3.5" fill="#FFFFFF" stroke="#000" strokeWidth="1" />
              <circle cx="28" cy="19" r="3.5" fill="#FFFFFF" stroke="#000" strokeWidth="1" />
              <circle cx="19.5" cy="19.5" r="1.4" fill="#000" />
              <circle cx="28.5" cy="19.5" r="1.4" fill="#000" />
              <path d="M15 13 Q19 10 22 13 M25 13 Q29 10 32 13" fill="none" stroke="#1E293B" strokeWidth="1.6" />
            </svg>
          </div>
        )}
      </>
    );
  }

  // Windows 10 & 11 Weather/Widgets live exclusively on the Taskbar pill + WidgetsBoardFlyout
  if (era === '10' || era === '11') {
    return null;
  }

  return null;
};
