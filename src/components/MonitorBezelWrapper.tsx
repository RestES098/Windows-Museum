import React from 'react';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const MonitorBezelWrapper: React.FC = () => {
  const era = useSystem((s) => s.era);
  const triggerDegauss = useSystem((s) => s.triggerDegauss);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const bezelEnabled = useRealismStore((s) => s.bezelEnabled);

  if (!bezelEnabled) return null;

  const isCRT = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isLCD = era === 'vista' || era === '7';

  return (
    <div
      data-testid="monitor-bezel-overlay"
      className="fixed inset-0 pointer-events-none select-none hidden md:block"
      style={{ zIndex: Z_LAYERS.dock - 5 }}
    >
      {/* Perimeter Hardware Bezel Frame */}
      <div
        className="w-full h-full box-border transition-all duration-300"
        style={{
          borderTopWidth: isCRT ? '10px' : isLCD ? '7px' : '3px',
          borderLeftWidth: isCRT ? '10px' : isLCD ? '7px' : '3px',
          borderRightWidth: isCRT ? '10px' : isLCD ? '7px' : '3px',
          borderBottomWidth: isCRT ? '22px' : isLCD ? '14px' : '5px',
          borderStyle: 'solid',
          borderColor: isCRT
            ? '#CFC8B6'
            : isLCD
              ? '#111827'
              : '#1E293B',
          boxShadow: isCRT
            ? 'inset 0 0 22px rgba(0,0,0,0.45)'
            : isLCD
              ? 'inset 0 0 12px rgba(56,189,248,0.12)'
              : 'inset 0 0 6px rgba(0,0,0,0.25)',
        }}
      />

      {/* Hardware Chin Strip (Brand Badge + Physical Buttons) */}
      {isCRT && (
        <div className="fixed bottom-0.5 inset-x-0 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-0.5 rounded bg-[#BDB5A2] border border-[#8E8675] shadow text-[9.5px] font-bold text-[#3F3A2E] tracking-wide">
            <span className="uppercase font-mono">CHRONO-VISION CRT</span>
            <button
              type="button"
              data-spotlight-id="bezel-degauss"
              onClick={triggerDegauss}
              className="px-2 py-0.2 rounded bg-[#D8D1C0] hover:bg-white border border-[#7E7766] text-[9px] font-bold cursor-pointer active:translate-y-px"
              title="Trigger physical CRT Degauss coil"
            >
              DEGAUSS
            </button>
            <button
              type="button"
              onClick={() => setShutDownOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-0.2 rounded bg-[#D8D1C0] hover:bg-white border border-[#7E7766] text-[9px] font-bold cursor-pointer"
              title="Hardware Monitor Power / Shutdown"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_5px_#10b981]" />
              POWER
            </button>
          </div>
        </div>
      )}

      {isLCD && (
        <div className="fixed bottom-0.5 left-1/2 -translate-x-1/2 flex items-center gap-2 text-[9px] text-sky-300/80 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_#38bdf8]" />
          <span>AERO WIDE LCD</span>
        </div>
      )}
    </div>
  );
};
