import React, { useState } from 'react';
import { EraIcon } from '../eras/icons';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

export const ShutDownModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const shutDownOpen = useSystem((s) => s.shutDownOpen);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const [poweredOff, setPoweredOff] = useState(false);
  const [win95Choice, setWin95Choice] = useState<'shutdown' | 'restart' | 'dos'>('shutdown');

  if (!shutDownOpen && !poweredOff) return null;

  const cfg = ERA_CONFIG[era];

  const triggerRestart = () => {
    setShutDownOpen(false);
    // Trigger authentic boot animation for current era
    useSystem.setState({ booting: era });
  };

  const triggerPowerOff = () => {
    setShutDownOpen(false);
    useWindowManager.setState({ windows: [], activeId: null });
    setPoweredOff(true);
  };

  if (poweredOff) {
    const isClassic = era === '1.0' || era === '3.1' || era === '95';
    return (
      <div
        data-testid="powered-off-screen"
        className="fixed inset-0 bg-black flex flex-col items-center justify-center gap-6 select-none"
        style={{ zIndex: Z_LAYERS.boot }}
      >
        <div
          className="text-2xl font-bold tracking-wide text-center px-4"
          style={{ color: isClassic ? '#FF8C00' : '#94A3B8', fontFamily: isClassic ? 'monospace' : 'sans-serif' }}
        >
          {isClassic
            ? 'It is now safe to turn off your computer.'
            : 'System Powered Off (Temporal Hypervisor Standby)'}
        </div>
        <button
          type="button"
          onClick={() => {
            setPoweredOff(false);
            useSystem.setState({ booting: era });
          }}
          className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-lg cursor-pointer"
        >
          ⏻ Power On Computer
        </button>
      </div>
    );
  }

  // Windows XP Iconic "Turn Off Computer" 3-button blue banner modal
  if (era === 'xp') {
    return (
      <div
        data-testid="shutdown-modal"
        className="fixed inset-0 bg-black/55 backdrop-grayscale flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.shutDown }}
        onPointerDown={() => setShutDownOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[360px] rounded-md overflow-hidden shadow-2xl border-2 border-[#003399] text-white"
          style={{ fontFamily: 'Tahoma, sans-serif' }}
        >
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#003399]">
            <span className="text-base font-semibold">Turn Off Computer</span>
            <EraIcon kind="winver" size={22} />
          </div>
          <div
            className="flex items-center justify-around py-7 px-6"
            style={{ background: 'linear-gradient(90deg, #3B6ED5 0%, #5B8CE8 50%, #3B6ED5 100%)' }}
          >
            <button
              type="button"
              onClick={() => setShutDownOpen(false)}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-9 h-9 rounded bg-amber-500 group-hover:brightness-110 border border-white/70 shadow flex items-center justify-center font-bold">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>
              </span>
              <span className="text-xs font-medium">Stand By</span>
            </button>
            <button
              type="button"
              onClick={triggerPowerOff}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-9 h-9 rounded bg-[#D93829] group-hover:brightness-110 border border-white/70 shadow flex items-center justify-center font-bold">
                ⏻
              </span>
              <span className="text-xs font-medium">Turn Off</span>
            </button>
            <button
              type="button"
              onClick={triggerRestart}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-9 h-9 rounded bg-[#2EA83B] group-hover:brightness-110 border border-white/70 shadow flex items-center justify-center font-bold">
                ↻
              </span>
              <span className="text-xs font-medium">Restart</span>
            </button>
          </div>
          <div className="flex justify-end px-4 py-2 bg-[#003399]">
            <button
              type="button"
              onClick={() => setShutDownOpen(false)}
              className="px-3 py-0.5 text-xs bg-[#ECE9D8] text-black rounded-sm border border-black/40 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Windows 95/98 Classic Radio Button Shut Down Dialog (and universal dialog for other eras)
  return (
    <div
      data-testid="shutdown-modal"
      className="fixed inset-0 bg-black/45 flex items-center justify-center"
      style={{ zIndex: Z_LAYERS.shutDown }}
      onPointerDown={() => setShutDownOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="wm-window !static w-[360px]"
      >
        <div className="wm-titlebar h-7" style={{ background: 'var(--title-active-bg)', color: 'var(--title-active-fg)' }}>
          <span className="font-semibold text-xs px-1">Shut Down {cfg.label}</span>
          <button
            type="button"
            onClick={() => setShutDownOpen(false)}
            className="win-btn !p-0 w-5 h-5 inline-flex items-center justify-center"
          >
            ×
          </button>
        </div>
        <div className="wm-body p-4 gap-4 text-xs">
          <div className="flex items-start gap-3">
            <EraIcon kind="computer" size={32} className="shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="font-semibold">What do you want the computer to do?</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="shutdown-mode"
                  checked={win95Choice === 'shutdown'}
                  onChange={() => setWin95Choice('shutdown')}
                />
                <span>Shut down</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="shutdown-mode"
                  checked={win95Choice === 'restart'}
                  onChange={() => setWin95Choice('restart')}
                />
                <span>Restart</span>
              </label>
              {era === '95' && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="shutdown-mode"
                    checked={win95Choice === 'dos'}
                    onChange={() => setWin95Choice('dos')}
                  />
                  <span>Restart in MS-DOS / Windows 1.0 Executive mode</span>
                </label>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-black/15">
            <button
              type="button"
              onClick={() => {
                if (win95Choice === 'restart') triggerRestart();
                else if (win95Choice === 'dos') {
                  setShutDownOpen(false);
                  useSystem.getState().switchEra('1.0');
                } else triggerPowerOff();
              }}
              className="win-btn min-w-[74px] font-semibold"
            >
              OK
            </button>
            <button
              type="button"
              onClick={() => setShutDownOpen(false)}
              className="win-btn min-w-[74px]"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
