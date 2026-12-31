import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const BSOD: React.FC = () => {
  const era = useSystem((s) => s.era);
  const bsodOpen = useSystem((s) => s.bsodOpen);
  const proceedToBootMenu = useSystem((s) => s.proceedToBootMenu);
  const [dumpPct, setDumpPct] = useState(0);

  useEffect(() => {
    if (!bsodOpen) {
      setDumpPct(0);
      return;
    }

    soundEngine.playError();
    const mountedAt = performance.now();

    const pctTimer = window.setInterval(() => {
      setDumpPct((p) => (p >= 100 ? 100 : p + 15));
    }, 280);

    const onKeyDown = (e: KeyboardEvent) => {
      if (performance.now() - mountedAt < 220) return;
      e.preventDefault();
      e.stopPropagation();
      proceedToBootMenu();
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearInterval(pctTimer);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [bsodOpen, proceedToBootMenu]);

  if (!bsodOpen) return null;

  const isClassic9x = era === '1.0' || era === '3.1' || era === '95';
  const isModernSad = era === '8' || era === '10' || era === '11';

  // Modern Cerulean :( BSOD (Windows 8 / 10 / 11)
  if (isModernSad) {
    return (
      <div
        data-testid="bsod-screen"
        onClick={proceedToBootMenu}
        className="fixed inset-0 bg-[#0078D7] text-white flex flex-col justify-center px-16 sm:px-28 select-none cursor-pointer"
        style={{
          zIndex: Z_LAYERS.bsod,
          fontFamily: '"Segoe UI Light", "Segoe UI", sans-serif',
        }}
      >
        <div className="max-w-2xl space-y-6">
          <div className="text-8xl font-light leading-none">:(</div>
          <div className="text-2xl font-light leading-snug">
            Your PC ran into a problem and needs to restart. We're just collecting some error info,
            and then you can choose boot options.
          </div>
          <div className="text-xl font-light">{Math.min(100, dumpPct)}% complete</div>

          <div className="flex items-center gap-5 pt-4">
            {/* Crisp Bespoke Inline SVG QR Code */}
            <svg
              width="86"
              height="86"
              viewBox="0 0 29 29"
              className="bg-white p-1.5 shrink-0"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <rect width="29" height="29" fill="#FFFFFF" />
              <path
                fill="#0078D7"
                d="M1,1 h7 v7 h-7 z M2,2 v5 h5 v-5 z M3,3 h3 v3 h-3 z
                   M21,1 h7 v7 h-7 z M22,2 v5 h5 v-5 z M23,3 h3 v3 h-3 z
                   M1,21 h7 v7 h-7 z M2,22 v5 h5 v-5 z M3,23 h3 v3 h-3 z
                   M10,2 h2 v2 h-2 z M14,1 h3 v2 h-3 z M11,5 h4 v2 h-4 z
                   M17,5 h2 v3 h-2 z M10,9 h3 v3 h-3 z M15,10 h4 v2 h-4 z
                   M2,11 h5 v2 h-5 z M5,15 h3 v3 h-3 z M11,14 h3 v4 h-3 z
                   M16,15 h2 v2 h-2 z M20,11 h3 v3 h-3 z M25,12 h3 v4 h-3 z
                   M10,21 h2 v4 h-2 z M14,20 h4 v2 h-4 z M15,24 h3 v3 h-3 z
                   M20,20 h3 v3 h-3 z M24,22 h4 v2 h-4 z M21,25 h5 v3 h-5 z"
              />
            </svg>

            <div className="text-xs space-y-1.5 opacity-95">
              <div>For more information about this issue and possible fixes, press any key or click to open Windows Boot Options.</div>
              <div>If you call a support person, give them this info:</div>
              <div className="font-semibold">Stop code: CRITICAL_PROCESS_DIED</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Classic 95 / 98 Royal Blue #0000AA Fatal Exception 0E Screen
  if (isClassic9x) {
    return (
      <div
        data-testid="bsod-screen"
        onClick={proceedToBootMenu}
        className="fixed inset-0 bg-[#0000AA] text-white flex flex-col items-center justify-center px-10 font-mono text-sm select-none cursor-pointer"
        style={{ zIndex: Z_LAYERS.bsod }}
      >
        <div className="max-w-xl w-full space-y-6">
          <div className="flex justify-center">
            <span className="px-3 py-0.5 bg-[#C0C0C0] text-[#0000AA] font-bold tracking-wider">
              Windows
            </span>
          </div>

          <p className="leading-relaxed">
            A fatal exception 0E has occurred at 0028:C0011E36 in VXD VMM(01) +
            00010E36. The current application will be terminated.
          </p>

          <div className="space-y-1 leading-relaxed">
            <div>*  Press any key to terminate the current application.</div>
            <div>
              *  Press CTRL+ALT+DEL again to restart your computer. You will
              lose any unsaved information in all applications.
            </div>
          </div>

          <div className="text-center pt-4">
            Press any key to continue _
          </div>
        </div>
      </div>
    );
  }

  // Windows XP / Vista / 7 Technical IRQL_NOT_LESS_OR_EQUAL Hex Dump
  return (
    <div
      data-testid="bsod-screen"
      onClick={proceedToBootMenu}
      className="fixed inset-0 bg-[#000084] text-white p-8 sm:p-12 font-mono text-xs sm:text-sm leading-relaxed select-none cursor-pointer overflow-auto"
      style={{ zIndex: Z_LAYERS.bsod }}
    >
      <div className="max-w-3xl space-y-4">
        <p>
          A problem has been detected and Windows has been shut down to prevent damage
          to your computer.
        </p>
        <p className="font-bold">IRQL_NOT_LESS_OR_EQUAL</p>
        <p>
          If this is the first time you've seen this Stop error screen,
          press any key or click anywhere to open Windows Advanced Boot Options.
        </p>
        <p>
          Check to make sure any new hardware or software is properly installed.
          If problems continue, disable or remove any newly installed hardware
          or software. Disable BIOS memory options such as caching or shadowing.
        </p>
        <p>Technical information:</p>
        <p className="font-bold">
          *** STOP: 0x0000000A (0x0000001C, 0x00000002, 0x00000000, 0x804E5A1B)
        </p>
        <p>
          ***  WIN32K.SYS - Address BF800000 base at BF800000, DateStamp 3d6de5e5
        </p>
        <p className="pt-2 text-neutral-200">
          Beginning dump of physical memory... Physical memory dump complete.
          Press any key to launch Windows Boot Options Menu...
        </p>
      </div>
    </div>
  );
};
