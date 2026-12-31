import React from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const CRTOverlay: React.FC = () => {
  const era = useSystem((s) => s.era);
  const [crtBezel, setCrtBezel] = useSimSetting<number>('CRTBezel', 0);
  const [curvature] = useSimSetting<number>('CRTCurvature', 1);
  const [scanlines] = useSimSetting<number>('CRTScanlines', 1);
  const degaussing = useSystem((s) => s.degaussing);
  const triggerDegauss = useSystem((s) => s.triggerDegauss);

  if (crtBezel !== 1) return null;

  const handleDegauss = () => {
    soundEngine.playDegauss();
    triggerDegauss();
  };

  const podBottom = ERA_CONFIG[era].taskbar.height + 8;

  return (
    <div
      data-testid="crt-overlay"
      className="fixed inset-0 pointer-events-none select-none"
      style={{ zIndex: Z_LAYERS.crtBezel }}
    >
      {/* Scanlines mesh */}
      {scanlines === 1 && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.15) 0px, rgba(0, 0, 0, 0.15) 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}

      {/* Subtle glass tube curvature vignette */}
      {curvature === 1 && (
        <div
          className="absolute inset-0"
          style={{
            boxShadow:
              'inset 0 0 56px rgba(0, 0, 0, 0.48), inset 0 0 12px rgba(0, 0, 0, 0.65)',
            borderRadius: '14px',
          }}
        />
      )}

      {/* Slim Non-Occluding Beige Retro CRT Rim (never covers Taskbar or Start button) */}
      <div
        className="absolute inset-0"
        style={{
          border: '4px solid #C8C2B2',
          boxShadow: 'inset 0 0 0 1.5px #4A463D',
        }}
      />

      {/* Physical Monitor Hardware Control Pod (docked cleanly above Taskbar) */}
      <div
        className="fixed right-3 flex items-center gap-2.5 px-2.5 py-1 rounded-md bg-[#CFC9B9]/95 border-2 border-[#7A7465] shadow-xl pointer-events-auto text-[10px] font-sans text-stone-900"
        style={{ bottom: podBottom }}
      >
        <span className="font-bold tracking-wider opacity-85 hidden sm:inline">
          MULTISYNC CRT-98
        </span>

        <button
          type="button"
          data-testid="crt-degauss-btn"
          disabled={degaussing}
          onClick={handleDegauss}
          className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 active:translate-y-px text-amber-200 font-bold border border-stone-950 shadow cursor-pointer"
          title="Trigger Electromagnetic CRT Degauss Coil"
        >
          DEGAUSS
        </button>

        <button
          type="button"
          onClick={() => setCrtBezel(0)}
          className="px-1.5 py-0.5 rounded bg-stone-200 hover:bg-white text-stone-900 border border-stone-600 cursor-pointer"
          title="Turn Off CRT Monitor Bezel"
        >
          CRT Off
        </button>

        <span
          title="CRT Power LED"
          className="w-2.5 h-2.5 rounded-full bg-lime-400 border border-lime-800 shadow-[0_0_8px_#84cc16]"
        />
      </div>
    </div>
  );
};
