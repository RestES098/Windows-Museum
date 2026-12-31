import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { EraIcon } from '../eras/icons';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const WINVER_INFO: Record<EraId, { title: string; version: string; build: string; ram: string; banner: string }> = {
  '1.0': {
    title: 'Microsoft Windows 1.01',
    version: 'Version 1.01 (MS-DOS Executive)',
    build: 'Build 101 • 16-bit Real Mode',
    ram: '640 KB Conventional Memory',
    banner: 'linear-gradient(90deg, #0000AA, #00AAAA)',
  },
  '3.1': {
    title: 'Microsoft Windows 3.1',
    version: 'Version 3.10 (386 Enhanced Mode)',
    build: 'Build 103 • Program Manager',
    ram: '4,096 KB Extended Memory',
    banner: 'linear-gradient(90deg, #008080, #000080)',
  },
  '95': {
    title: 'Microsoft Windows 98',
    version: 'Second Edition 4.10.2222 A',
    build: 'Build 2222 • 32-bit Hybrid Kernel',
    ram: '64.0 MB RAM',
    banner: 'linear-gradient(90deg, #000080, #1084D0)',
  },
  xp: {
    title: 'Microsoft Windows XP',
    version: 'Version 5.1 (Build 2600.xpsp_sp3)',
    build: 'Service Pack 3 • Professional',
    ram: '512 MB RAM',
    banner: 'linear-gradient(90deg, #003399, #3B77EB)',
  },
  vista: {
    title: 'Windows Vista Ultimate',
    version: 'Version 6.0 (Build 6002: Service Pack 2)',
    build: 'Desktop Window Manager Aero',
    ram: '2.00 GB RAM',
    banner: 'linear-gradient(90deg, #0A3A36, #14B8A6)',
  },
  '7': {
    title: 'Windows 7 Ultimate',
    version: 'Version 6.1 (Build 7601: Service Pack 1)',
    build: 'Aero Glass Compositor',
    ram: '4.00 GB RAM',
    banner: 'linear-gradient(90deg, #0A3875, #38BDF8)',
  },
  '8': {
    title: 'Windows 8.1 Pro',
    version: 'Version 6.3 (Build 9600)',
    build: 'Modern Metro Shell',
    ram: '8.00 GB RAM',
    banner: 'linear-gradient(90deg, #1E0954, #00ABA9)',
  },
  '10': {
    title: 'Windows 10 Pro',
    version: 'Version 22H2 (OS Build 19045.4651)',
    build: 'Universal Windows Platform',
    ram: '16.0 GB RAM',
    banner: 'linear-gradient(90deg, #020814, #0078D4)',
  },
  '11': {
    title: 'Windows 11 Pro',
    version: 'Version 24H2 (OS Build 26100.1742)',
    build: 'Fluent 2 Mica Compositor',
    ram: '32.0 GB RAM',
    banner: 'linear-gradient(90deg, #0B235A, #38BDF8)',
  },
};

export const EraRunDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const runOpen = useRealismStore((s) => s.runOpen);
  const winverOpen = useRealismStore((s) => s.winverOpen);
  const runHistory = useRealismStore((s) => s.runHistory);
  const setRunOpen = useRealismStore((s) => s.setRunOpen);
  const setWinverOpen = useRealismStore((s) => s.setWinverOpen);
  const addRunHistory = useRealismStore((s) => s.addRunHistory);
  const setTaskMgrOpen = useRealismStore((s) => s.setTaskMgrOpen);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const setFileCopyOpen = useRealismStore((s) => s.setFileCopyOpen);
  const setFreezeGlitchOpen = useRealismStore((s) => s.setFreezeGlitchOpen);
  const setBiosOpen = useRealismStore((s) => s.setBiosOpen);
  const setSetupWizardTarget = useRealismStore((s) => s.setSetupWizardTarget);
  const setSearchCompanionOpen = useRealismStore((s) => s.setSearchCompanionOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [cmd, setCmd] = useState('winver');
  const [errorCmd, setErrorCmd] = useState<string | null>(null);

  useEffect(() => {
    if (runOpen) {
      setCmd(runHistory[0] ?? 'winver');
    }
  }, [runOpen, runHistory]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (errorCmd) {
        setErrorCmd(null);
      } else if (winverOpen) {
        setWinverOpen(false);
      } else if (runOpen) {
        setRunOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [errorCmd, winverOpen, runOpen, setWinverOpen, setRunOpen]);

  const executeRun = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cmd.trim();
    const normalized = raw.toLowerCase();
    if (!normalized) return;

    addRunHistory(raw);
    const wm = useWindowManager.getState();

    if (normalized === 'winver') {
      setRunOpen(false);
      setWinverOpen(true);
      unlockAchievement('file-historian');
      return;
    }
    if (normalized === 'yahoo' || normalized === 'ymessenger') {
      setRunOpen(false);
      wm.open('yahoo');
      return;
    }
    if (normalized === 'defrag' || normalized === 'dfrgui') {
      setRunOpen(false);
      wm.open('defrag');
      return;
    }
    if (normalized === 'glitch') {
      setRunOpen(false);
      setFreezeGlitchOpen(true);
      return;
    }
    if (normalized === 'copy') {
      setRunOpen(false);
      setFileCopyOpen(true);
      return;
    }
    if (normalized === 'bios') {
      setRunOpen(false);
      setBiosOpen(true);
      return;
    }
    if (normalized === 'setup') {
      setRunOpen(false);
      setSetupWizardTarget(era);
      return;
    }
    if (normalized === 'search') {
      setRunOpen(false);
      setSearchCompanionOpen(true);
      return;
    }
    if (normalized === 'taskmgr' || normalized === 'taskmgr.exe') {
      setRunOpen(false);
      setTaskMgrOpen(true);
      return;
    }
    if (normalized === 'control' || normalized === 'desk.cpl') {
      setRunOpen(false);
      setPersonalizeOpen(true);
      return;
    }
    if (normalized === 'screensaver') {
      setRunOpen(false);
      openScreensaver();
      return;
    }
    if (normalized === 'notepad' || normalized === 'notepad.exe') {
      setRunOpen(false);
      wm.open('notepad');
      return;
    }
    if (normalized === 'mspaint' || normalized === 'paint' || normalized === 'pbrush') {
      setRunOpen(false);
      wm.open('paint');
      return;
    }
    if (normalized === 'cmd' || normalized === 'terminal' || normalized === 'cmd.exe') {
      setRunOpen(false);
      wm.open('terminal');
      return;
    }
    if (normalized === 'calc' || normalized === 'calc.exe') {
      setRunOpen(false);
      wm.open('calculator');
      return;
    }
    if (normalized === 'regedit' || normalized === 'regedit.exe') {
      setRunOpen(false);
      wm.open('regedit');
      return;
    }
    if (normalized === 'iexplore' || normalized === 'browser') {
      setRunOpen(false);
      wm.open('browser');
      return;
    }

    try {
      soundEngine.playError();
    } catch {
      /* audio unavailable */
    }
    setErrorCmd(raw);
  };

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const frameClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-slate-100/92 text-slate-900 border border-white/80 rounded-lg shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl'
        : isWin11
          ? 'bg-[#F3F3F3] text-slate-900 border border-black/15 rounded-xl shadow-2xl'
          : 'bg-white text-slate-900 border border-neutral-300 shadow-2xl';

  const titlebarStyle: React.CSSProperties = isClassic
    ? { background: '#000080', color: '#FFFFFF' }
    : isXP
      ? { background: 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)', color: '#FFFFFF' }
      : isAero
        ? { background: 'linear-gradient(180deg, rgba(190,224,250,0.9), rgba(140,192,235,0.85))', color: '#0F172A' }
        : { background: '#FFFFFF', color: '#111827', borderBottom: '1px solid #E5E7EB' };

  const info = WINVER_INFO[era];

  return (
    <>
      {runOpen && (
        <div
          data-testid="era-run-dialog"
          className="fixed bottom-12 left-3 w-[380px] max-w-[94vw] text-xs select-none"
          style={{ zIndex: Z_LAYERS.flyout + 10 }}
        >
          <div className={frameClass}>
            <div className="flex items-center justify-between px-2.5 py-1.5 font-semibold" style={titlebarStyle}>
              <span>Run</span>
              <button
                type="button"
                onClick={() => setRunOpen(false)}
                className="w-5 h-5 flex items-center justify-center rounded-xs hover:bg-red-600 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={executeRun} className="p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                {/* Iconic Run Window-Motion SVG */}
                <svg width="34" height="34" viewBox="0 0 36 36" className="shrink-0" aria-hidden="true">
                  <path d="M2 14 H10 M4 19 H12 M2 24 H9" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
                  <rect x="13" y="8" width="20" height="18" rx="2" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="1.8" />
                  <rect x="13" y="8" width="20" height="5" fill="#2563EB" />
                  <rect x="16" y="16" width="14" height="2" fill="#94A3B8" />
                  <rect x="16" y="20" width="9" height="2" fill="#CBD5E1" />
                </svg>
                <p className="leading-snug opacity-90">
                  Type the name of a program, folder, document, or Internet resource, and Windows will open it
                  for you.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="era-run-input" className="font-medium shrink-0">
                  Open:
                </label>
                <div className="flex-1 flex flex-col gap-1">
                  <input
                    id="era-run-input"
                    list="era-run-history"
                    autoFocus
                    value={cmd}
                    onChange={(e) => setCmd(e.target.value)}
                    placeholder="winver, taskmgr, notepad, control, screensaver"
                    className="w-full px-2 py-1 bg-white text-black border border-neutral-500 outline-none focus:border-sky-600 select-text"
                  />
                  <datalist id="era-run-history">
                    {runHistory.map((h) => (
                      <option key={h} value={h} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="submit"
                  className="min-w-[74px] px-3 py-1 border border-neutral-600 bg-[#E1E1E1] hover:bg-[#D4E7FA] text-black font-semibold cursor-pointer"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => setRunOpen(false)}
                  className="min-w-[74px] px-3 py-1 border border-neutral-600 bg-[#E1E1E1] hover:bg-neutral-200 text-black cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {winverOpen && (
        <div
          data-testid="era-winver-dialog"
          className="fixed inset-0 bg-black/35 flex items-center justify-center"
          style={{ zIndex: Z_LAYERS.flyout + 15 }}
          onPointerDown={() => setWinverOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`w-[420px] max-w-[94vw] text-xs select-none overflow-hidden ${frameClass}`}
          >
            <div className="flex items-center justify-between px-3 py-1.5 font-semibold" style={titlebarStyle}>
              <span>About Windows</span>
              <button
                type="button"
                onClick={() => setWinverOpen(false)}
                className="w-5 h-5 flex items-center justify-center rounded-xs hover:bg-red-600 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Era Top Banner */}
            <div
              className="px-5 py-4 text-white flex items-center gap-3.5"
              style={{ background: info.banner }}
            >
              <EraIcon kind="winver" size={44} era={era} />
              <div>
                <div className="text-lg font-bold tracking-tight">{info.title}</div>
                <div className="text-[11px] opacity-85">{info.build}</div>
              </div>
            </div>

            <div className="p-5 space-y-3 leading-relaxed">
              <div className="font-semibold">{info.version}</div>
              <p className="opacity-80">
                Windows OS Evolution Simulator • Temporal Hypervisor Environment.
                <br />
                All eras, apps, and procedural audio synthesized locally in your browser.
              </p>
              <div className="pt-2 border-t border-black/15 flex items-center justify-between text-[11px] opacity-85">
                <span>Memory available to Windows:</span>
                <span className="font-semibold">{info.ram}</span>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setWinverOpen(false)}
                  className="min-w-[78px] px-4 py-1 border border-neutral-600 bg-[#E1E1E1] hover:bg-[#D4E7FA] text-black font-semibold cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {errorCmd && (
        <div
          data-testid="era-run-error"
          className="fixed inset-0 bg-black/35 flex items-center justify-center"
          style={{ zIndex: Z_LAYERS.flyout + 20 }}
        >
          <div className={`w-[390px] max-w-[92vw] text-xs select-none ${frameClass}`}>
            <div className="flex items-center justify-between px-3 py-1.5 font-semibold" style={titlebarStyle}>
              <span>{errorCmd}</span>
              <button
                type="button"
                onClick={() => setErrorCmd(null)}
                className="w-5 h-5 flex items-center justify-center hover:bg-red-600 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-3">
                <svg width="32" height="32" viewBox="0 0 32 32" className="shrink-0" aria-hidden="true">
                  <circle cx="16" cy="16" r="14" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
                  <path d="M10 10 L22 22 M22 10 L10 22" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
                </svg>
                <p className="leading-snug">
                  Windows cannot find &apos;{errorCmd}&apos;. Make sure you typed the name correctly, and then try
                  again.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setErrorCmd(null)}
                  className="min-w-[74px] px-3 py-1 border border-neutral-600 bg-[#E1E1E1] text-black font-semibold cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
