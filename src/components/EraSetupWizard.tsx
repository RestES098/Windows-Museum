import React, { useEffect, useState } from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const WIN98_STEPS = [
  'Preparing to run Windows 98 Setup',
  'Collecting information about your computer',
  'Copying Windows 98 files to your computer',
  'Restarting your computer',
  'Setting up hardware and finalizing settings',
];

const XP_STEPS = [
  'Collecting information',
  'Dynamic Update',
  'Preparing installation',
  'Installing Windows',
  'Finalizing installation',
];

const VISTA_7_STEPS = [
  'Copying Windows files',
  'Expanding Windows files',
  'Installing features',
  'Installing updates',
  'Completing installation',
];

export const EraSetupWizard: React.FC = () => {
  const target = useRealismStore((s) => s.setupWizardTarget);
  const setTarget = useRealismStore((s) => s.setSetupWizardTarget);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const switchEra = useSystem((s) => s.switchEra);

  const [pct, setPct] = useState(0);
  const [oobeFlash, setOobeFlash] = useState(false);

  useEffect(() => {
    if (!target) {
      setPct(0);
      setOobeFlash(false);
      return;
    }
    unlockAchievement('os-installer');
    setPct(4);
    const id = window.setInterval(() => {
      setPct((p) => {
        if (p >= 100) return 100;
        return Math.min(100, p + 3);
      });
    }, 240);
    return () => window.clearInterval(id);
  }, [target, unlockAchievement]);

  useEffect(() => {
    if (!target || pct < 100) return;
    if (target === 'xp' && !oobeFlash) {
      setOobeFlash(true);
      const t = window.setTimeout(() => {
        const era = target;
        setTarget(null);
        if (useSystem.getState().era === era) {
          useSystem.setState({ booting: era });
        } else {
          switchEra(era);
        }
      }, 1100);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      const era = target;
      setTarget(null);
      if (useSystem.getState().era === era) {
        useSystem.setState({ booting: era });
      } else {
        switchEra(era);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [target, pct, oobeFlash, setTarget, switchEra]);

  if (!target) return null;

  const finishNow = () => {
    const era = target;
    setTarget(null);
    if (useSystem.getState().era === era) {
      useSystem.setState({ booting: era });
    } else {
      switchEra(era);
    }
  };

  const cancel = () => setTarget(null);
  const cfg = ERA_CONFIG[target];

  // 1.0 / 3.1 Royal Blue MS-DOS Text Setup
  if (target === '1.0' || target === '3.1') {
    const blocks = Math.round((pct / 100) * 24);
    return (
      <div
        data-testid="era-setup-wizard"
        className="fixed inset-0 bg-[#0000AA] text-white font-mono p-6 sm:p-10 flex flex-col justify-between select-none"
        style={{ zIndex: Z_LAYERS.boot + 5 }}
      >
        <div>
          <div className="text-lg font-bold border-b border-white/60 pb-2 mb-6">
            {cfg.label} Setup
          </div>
          <div className="max-w-xl mx-auto border-2 border-double border-white p-6 space-y-4">
            <div className="text-[#FFFF55] font-bold">
              Copying files to C:\WINDOWS... ({Math.round(pct)}%)
            </div>
            <div className="text-[#FFFF55] text-base tracking-widest">
              [{'█'.repeat(blocks)}{'░'.repeat(24 - blocks)}]
            </div>
            {pct > 45 && pct < 80 && (
              <div className="bg-[#AAAAAA] text-black p-3 font-bold">
                Please insert Disk #2 in Drive A: [Press ENTER or click Next]
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-between items-center border-t border-white/60 pt-3 text-xs">
          <span>ENTER=Continue   F3=Exit Setup</span>
          <div className="flex gap-2">
            <button type="button" onClick={finishNow} className="px-3 py-1 bg-[#AAAAAA] text-black font-bold cursor-pointer">
              Next / Finish
            </button>
            <button type="button" onClick={cancel} className="px-3 py-1 bg-[#AAAAAA] text-black cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Windows 95 / 98 Setup
  if (target === '95') {
    const stepIdx = Math.min(4, Math.floor((pct / 100) * 5));
    return (
      <div
        data-testid="era-setup-wizard"
        className="fixed inset-0 text-white flex flex-col justify-between p-6 select-none"
        style={{
          zIndex: Z_LAYERS.boot + 5,
          background: 'linear-gradient(180deg, #0E4DA4 0%, #062152 60%, #000000 100%)',
          fontFamily: '"MS Sans Serif", Tahoma, sans-serif',
        }}
      >
        <div className="text-3xl italic font-bold tracking-tight drop-shadow">
          Windows 98 Setup
        </div>

        <div className="flex flex-col sm:flex-row gap-6 items-center max-w-4xl mx-auto w-full">
          <div className="w-64 space-y-2.5 text-xs">
            {WIN98_STEPS.map((st, idx) => (
              <div key={st} className="flex items-center gap-2">
                <span
                  className={`w-3.5 h-3.5 rounded-xs flex items-center justify-center text-[10px] ${
                    idx < stepIdx
                      ? 'bg-emerald-500 text-black font-bold'
                      : idx === stepIdx
                        ? 'bg-amber-400 text-black font-bold'
                        : 'bg-white/20'
                  }`}
                >
                  {idx < stepIdx ? 'OK' : idx === stepIdx ? '>' : ''}
                </span>
                <span className={idx === stepIdx ? 'font-bold text-amber-300' : 'opacity-85'}>{st}</span>
              </div>
            ))}
          </div>

          <div className="flex-1 bg-[#C0C0C0] text-black border-2 border-white p-6 shadow-2xl space-y-2">
            <div className="text-lg font-bold text-[#000080]">Easier to use, faster, more reliable</div>
            <p className="text-xs leading-relaxed">
              Windows 98 brings tighter Internet integration, FAT32 drive optimization, and smooth plug-and-play
              hardware support to your desktop.
            </p>
          </div>
        </div>

        <div className="bg-[#C0C0C0] text-black p-3 border-2 border-white space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span>Copying Windows 98 files... {Math.round(pct)}%</span>
            <span>Estimated time remaining: {Math.max(1, Math.round((100 - pct) / 5))} minutes</span>
          </div>
          <div className="h-4 bg-white border-2 border-inset border-[#808080] p-0.5">
            <div className="h-full bg-[#000080] transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={finishNow} className="px-3 py-0.5 bg-[#E1E1E1] border border-black text-xs font-semibold cursor-pointer">
              Skip to Desktop
            </button>
            <button type="button" onClick={cancel} className="px-3 py-0.5 bg-[#E1E1E1] border border-black text-xs cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Windows XP Setup + OOBE Flash
  if (target === 'xp') {
    if (oobeFlash) {
      return (
        <div
          data-testid="era-setup-wizard"
          className="fixed inset-0 flex flex-col items-center justify-center text-white select-none"
          style={{
            zIndex: Z_LAYERS.boot + 5,
            background: 'linear-gradient(180deg, #1E57D6 0%, #5B8CE8 55%, #0A246A 100%)',
          }}
        >
          <div className="text-3xl font-bold tracking-tight">Welcome to Microsoft Windows</div>
          <div className="text-sm text-sky-100 mt-2">Applying personal settings...</div>
        </div>
      );
    }

    const stepIdx = Math.min(4, Math.floor((pct / 100) * 5));
    return (
      <div
        data-testid="era-setup-wizard"
        className="fixed inset-0 text-white flex flex-col justify-between p-6 select-none"
        style={{
          zIndex: Z_LAYERS.boot + 5,
          background: 'radial-gradient(circle at 20% 20%, #3B82F6 0%, #0A246A 70%)',
          fontFamily: 'Tahoma, sans-serif',
        }}
      >
        <div className="flex items-center justify-between border-b border-white/25 pb-3">
          <div className="text-2xl font-bold">
            Windows <span className="text-orange-400">XP</span> Setup
          </div>
          <div className="text-xs text-sky-100">
            Setup will complete in approximately: {Math.max(1, Math.round((100 - pct) / 2.5))} minutes
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-8 items-center max-w-4xl mx-auto w-full">
          <div className="w-60 space-y-3 text-xs">
            {XP_STEPS.map((st, idx) => (
              <div key={st} className="flex items-center gap-2.5">
                <span
                  className={`w-3.5 h-3.5 rounded-full border border-white ${
                    idx < stepIdx ? 'bg-emerald-400' : idx === stepIdx ? 'bg-orange-400 animate-pulse' : 'bg-white/20'
                  }`}
                />
                <span className={idx === stepIdx ? 'font-bold text-orange-200' : 'opacity-85'}>{st}</span>
              </div>
            ))}
          </div>

          <div className="flex-1 p-6 rounded-xl bg-white/12 border border-white/30 backdrop-blur-md space-y-2">
            <div className="text-2xl font-bold text-amber-200">An Exciting New Look</div>
            <p className="text-xs text-sky-100 leading-relaxed">
              Microsoft Windows XP brings a fresh Luna interface, streamlined task panes, and rock-solid kernel
              stability for work and play.
            </p>
            <div className="pt-3">
              <div className="h-3 rounded bg-black/30 border border-white/40 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-400 to-lime-300 transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/25 pt-3 text-xs">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={`w-2.5 h-2.5 rounded-xs ${
                  Math.floor(pct / 10) % 5 === i ? 'bg-lime-400' : 'bg-emerald-800'
                }`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={finishNow} className="px-3 py-1 rounded bg-white/20 hover:bg-white/30 cursor-pointer">
              Skip Setup →
            </button>
            <button type="button" onClick={cancel} className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Vista / Windows 7 Translucent Aero Glass Installing Windows Card
  if (target === 'vista' || target === '7') {
    const stepIdx = Math.min(4, Math.floor((pct / 100) * 5));
    return (
      <div
        data-testid="era-setup-wizard"
        className="fixed inset-0 flex items-center justify-center p-4 select-none"
        style={{
          zIndex: Z_LAYERS.boot + 5,
          background:
            target === 'vista'
              ? 'radial-gradient(circle at 50% 45%, #165B63 0%, #041320 100%)'
              : 'radial-gradient(circle at 50% 45%, #38BDF8 0%, #1565C0 52%, #0A2E63 100%)',
        }}
      >
        <div className="w-[460px] max-w-[94vw] rounded-xl border border-white/65 bg-white/90 text-slate-900 shadow-2xl backdrop-blur-xl overflow-hidden text-xs">
          <div className="px-4 py-2.5 bg-gradient-to-b from-[#CBE3F9] to-[#94C5F2] font-semibold flex justify-between">
            <span>Install Windows ({cfg.label})</span>
            <button type="button" onClick={cancel} className="cursor-pointer font-bold">×</button>
          </div>
          <div className="p-5 space-y-3">
            <div className="text-base font-semibold text-[#003399]">Installing Windows...</div>
            <div className="space-y-2 pt-1">
              {VISTA_7_STEPS.map((st, idx) => (
                <div key={st} className="flex items-center gap-2.5">
                  <span className="w-4 text-center font-bold text-emerald-600">
                    {idx < stepIdx ? 'OK' : idx === stepIdx ? '>' : ''}
                  </span>
                  <span className={idx === stepIdx ? 'font-bold text-slate-950' : idx < stepIdx ? 'text-slate-700' : 'text-slate-400'}>
                    {st} {idx === stepIdx ? `(${Math.round(pct)}%)` : ''}
                  </span>
                </div>
              ))}
            </div>
            <div className="h-3 rounded bg-slate-200 border border-slate-300 overflow-hidden mt-3">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={finishNow} className="px-3 py-1 rounded bg-sky-600 text-white font-semibold cursor-pointer">
                Skip to Desktop
              </button>
              <button type="button" onClick={cancel} className="px-3 py-1 rounded border border-slate-300 cursor-pointer">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Windows 8 / 10 Flat Color-Cycling OOBE
  if (target === '8' || target === '10') {
    const phaseText =
      pct < 25
        ? 'Hi'
        : pct < 55
          ? "We're getting everything ready for you"
          : pct < 85
            ? 'This might take several minutes'
            : "Don't turn off your PC";
    const bg = pct < 35 ? '#004E64' : pct < 70 ? '#0078D4' : '#3B1A8C';
    return (
      <div
        data-testid="era-setup-wizard"
        className="fixed inset-0 flex flex-col items-center justify-center text-white transition-colors duration-700 select-none"
        style={{ zIndex: Z_LAYERS.boot + 5, background: bg }}
      >
        <div className="text-3xl sm:text-5xl font-light text-center px-6">{phaseText}</div>
        <div className="mt-8 w-8 h-8 rounded-full border-2 border-white/30 border-t-white animate-spin" />
        <div className="fixed bottom-6 right-6 flex gap-2 text-xs">
          <button type="button" onClick={finishNow} className="px-3 py-1.5 bg-white/15 hover:bg-white/25 cursor-pointer">
            Finish Now →
          </button>
          <button type="button" onClick={cancel} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 cursor-pointer">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Windows 11 Rounded Fluent 2 OOBE Card
  const w11Step =
    pct < 35
      ? 'Is this the right country or region?'
      : pct < 70
        ? 'Checking for updates...'
        : 'Just a moment...';
  return (
    <div
      data-testid="era-setup-wizard"
      className="fixed inset-0 flex items-center justify-center p-4 select-none"
      style={{
        zIndex: Z_LAYERS.boot + 5,
        background: 'radial-gradient(circle at 50% 45%, #1E3A8A 0%, #050914 75%)',
      }}
    >
      <div className="w-[460px] max-w-[94vw] rounded-2xl bg-white text-slate-900 p-7 shadow-2xl space-y-5">
        <div className="flex items-center gap-2 text-sky-600 font-semibold text-sm">
          <span>⊞</span>
          <span>Windows 11 Setup</span>
        </div>
        <div className="text-2xl font-semibold tracking-tight">{w11Step}</div>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <div className="w-5 h-5 rounded-full border-2 border-sky-200 border-t-sky-600 animate-spin shrink-0" />
          <span>Configuring Fluent 2 workspace ({Math.round(pct)}%)</span>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 text-xs">
          <button type="button" onClick={cancel} className="px-4 py-1.5 rounded-lg border border-slate-300 cursor-pointer">
            Cancel
          </button>
          <button type="button" onClick={finishNow} className="px-4 py-1.5 rounded-lg bg-[#0067C0] text-white font-semibold cursor-pointer">
            Next / Finish →
          </button>
        </div>
      </div>
    </div>
  );
};
