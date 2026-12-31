import React from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';

export const SafeModeOverlay: React.FC = () => {
  const era = useSystem((s) => s.era);
  const safeMode = useSystem((s) => s.safeMode);
  const rebootNormalMode = useSystem((s) => s.rebootNormalMode);

  if (!safeMode) return null;

  const cfg = ERA_CONFIG[era];
  const bottomOffset = cfg.taskbar.height + 6;

  return (
    <div
      data-testid="safe-mode-overlay"
      className="fixed inset-0 pointer-events-none font-mono text-xs text-white select-none"
      style={{ zIndex: 4 }}
    >
      {/* 4 Pinned Corner "Safe Mode" Labels */}
      <div data-testid="safemode-corner-tl" className="fixed top-1.5 left-2 font-bold opacity-90">
        Safe Mode
      </div>
      <div data-testid="safemode-corner-tr" className="fixed top-1.5 right-2 font-bold opacity-90">
        Safe Mode
      </div>
      <div
        data-testid="safemode-corner-bl"
        className="fixed left-2 font-bold opacity-90"
        style={{ bottom: bottomOffset }}
      >
        Safe Mode
      </div>
      <div
        data-testid="safemode-corner-br"
        className="fixed right-2 font-bold opacity-90"
        style={{ bottom: bottomOffset }}
      >
        Safe Mode
      </div>

      {/* Bottom-Center Build Diagnostic String + 1-Click Reboot to Normal Mode (never overlaps top ChronoDock) */}
      <div
        className="fixed left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-auto bg-neutral-900/95 border border-white/35 px-3 py-1 rounded shadow-lg whitespace-nowrap"
        style={{ bottom: bottomOffset }}
      >
        <span className="text-[11px] text-neutral-200">
          Microsoft (R) {cfg.label} ({cfg.versionText}) — VGA Safe Mode
        </span>
        <button
          type="button"
          data-testid="safemode-reboot-normal"
          onClick={rebootNormalMode}
          className="px-2 py-0.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-sm text-[10px] cursor-pointer"
        >
          ↻ Reboot to Normal Mode
        </button>
      </div>
    </div>
  );
};
