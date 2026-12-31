import React, { useEffect, useState } from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { AppId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

const GENERAL_TIPS = [
  "Did you know? Files saved on C:\\ travel seamlessly from Windows 1.0 (1985) all the way to Windows 11!",
  "Try right-clicking the Desktop to change icon sizes, create folders, or personalize themes.",
  "In Windows Vista, press Ctrl+Alt+F (or click Flip 3D) to spin your open windows in 3D perspective!",
  "In Windows 3.1, open Program Manager -> Options -> Hot Dog Stand for an authentic 1992 retina blast!",
  "Open Command Prompt and type 'matrix' for digital rain, or 'bsod' to test Safe Mode recovery!",
];

function tipForApp(appId: AppId | null): string | null {
  switch (appId) {
    case 'notepad':
      return "It looks like you're writing a note! Press F5 to stamp the current time/date, or Ctrl+S to save across eras.";
    case 'paint':
      return "Painting a masterpiece? Click 'Set as Desktop Wallpaper' to carry your custom art across every Windows era!";
    case 'terminal':
      return "Ah, the command line! Try running 'tree', 'color 0a', 'matrix', or 'echo hello > note.txt'.";
    case 'minesweeper':
      return "Sweeping mines? Your first click is guaranteed 100% safe, and right-clicking places a red flag!";
    case 'regedit':
      return "Careful in the Registry! Mutating keys under HKEY_CURRENT_USER\\Software\\WindowsSim updates the live OS immediately.";
    case 'taskmgr':
      return "Something acting up? Select any running window in Task Manager and click 'End Task' — or toggle 1998 Freeze Trails!";
    default:
      return null;
  }
}

export const Clippy: React.FC = () => {
  const [enabled, setEnabled] = useSimSetting<number>('EnableClippy', 0);
  const era = useSystem((s) => s.era);
  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);

  const [tipIdx, setTipIdx] = useState(0);
  const [customMsg, setCustomMsg] = useState<string | null>(null);
  const [blink, setBlink] = useState(false);

  const activeWin = windows.find((w) => w.id === activeId);
  const activeAppId = activeWin?.appId ?? null;

  useEffect(() => {
    if (enabled !== 1) return;
    const cfg = ERA_CONFIG[era];
    setCustomMsg(`Welcome to ${cfg.label} (${cfg.year})! Need assistance navigating this era?`);
  }, [era, enabled]);

  useEffect(() => {
    if (enabled !== 1 || !activeAppId) return;
    const contextual = tipForApp(activeAppId);
    if (contextual) setCustomMsg(contextual);
  }, [activeAppId, enabled]);

  useEffect(() => {
    if (enabled !== 1) return;
    const t = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 160);
    }, 3800);
    return () => window.clearInterval(t);
  }, [enabled]);

  if (enabled !== 1) return null;

  const message = customMsg ?? GENERAL_TIPS[tipIdx % GENERAL_TIPS.length];
  const bottomOffset = ERA_CONFIG[era].taskbar.height + 14;

  return (
    <div
      data-testid="clippy-companion"
      className="fixed right-5 flex flex-col items-end gap-2 select-none"
      style={{ bottom: bottomOffset, zIndex: Z_LAYERS.clippy }}
    >
      {/* Classic #FFFFCC Office Assistant Speech Balloon */}
      <div className="w-64 p-3 rounded-xl bg-[#FFFFCC] text-black border-2 border-black shadow-xl text-xs space-y-2.5 relative">
        <div className="leading-snug">{message}</div>
        <div className="flex items-center justify-between pt-1 border-t border-black/20">
          <button
            type="button"
            onClick={() => {
              setCustomMsg(null);
              setTipIdx((i) => i + 1);
            }}
            className="px-2 py-0.5 rounded bg-amber-200 hover:bg-amber-300 border border-black/40 font-semibold cursor-pointer text-[11px]"
          >
            Next Tip
          </button>
          <button
            type="button"
            onClick={() => setEnabled(0)}
            className="px-2 py-0.5 rounded bg-white hover:bg-neutral-200 border border-black/40 cursor-pointer text-[11px]"
          >
            Hide Clippy
          </button>
        </div>
      </div>

      {/* Animated SVG Paperclip Character */}
      <div
        onClick={() => {
          setCustomMsg(null);
          setTipIdx((i) => i + 1);
        }}
        title="Click Clippy for another tip"
        className="cursor-pointer transition-transform hover:-translate-y-1 mr-3"
      >
        <svg width="68" height="78" viewBox="0 0 68 78" aria-hidden="true">
          {/* Metallic outer & inner paperclip loops */}
          <path
            d="M22 62 V22 C22 11 46 11 46 22 V58 C46 70 16 70 16 56 V28 C16 20 38 20 38 28 V52"
            fill="none"
            stroke="#334155"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M22 62 V22 C22 11 46 11 46 22 V58 C46 70 16 70 16 56 V28 C16 20 38 20 38 28 V52"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Expressive Eyebrows */}
          <path d="M15 21 Q22 16 28 20" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 20 Q42 16 49 21" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          {/* Eyes */}
          <ellipse cx="22" cy="29" rx="6.5" ry={blink ? 1 : 5.5} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          <ellipse cx="42" cy="29" rx="6.5" ry={blink ? 1 : 5.5} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          {!blink && (
            <>
              <circle cx="23" cy="29" r="2.6" fill="#0F172A" />
              <circle cx="41" cy="29" r="2.6" fill="#0F172A" />
              <circle cx="24" cy="28" r="0.9" fill="#FFFFFF" />
              <circle cx="42" cy="28" r="0.9" fill="#FFFFFF" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
};
