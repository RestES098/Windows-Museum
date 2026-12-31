import React, { useEffect, useState } from 'react';
import { EraIcon } from '../eras/icons';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const SPECS: Record<
  EraId,
  { os: string; edition: string; cpu: string; ram: string; wei?: string; device: string; sysType: string }
> = {
  '1.0': {
    os: 'Microsoft Windows 1.01',
    edition: 'MS-DOS 3.10 Executive',
    cpu: 'Intel 8088 @ 4.77 MHz',
    ram: '640 KB Conventional',
    device: 'IBM-PC-XT',
    sysType: '16-bit Real Mode Operating Environment',
  },
  '3.1': {
    os: 'Microsoft Windows 3.1',
    edition: '386 Enhanced Mode',
    cpu: 'Intel 80386DX @ 33 MHz',
    ram: '4.00 MB Extended RAM',
    device: 'DESKTOP-386',
    sysType: '16-bit / 386 Protected Mode',
  },
  '95': {
    os: 'Microsoft Windows 98',
    edition: 'Second Edition 4.10.2222 A',
    cpu: 'Intel Pentium II @ 350 MHz',
    ram: '64.0 MB RAM',
    device: 'WIN98-TOWER',
    sysType: '32-bit Hybrid Architecture',
  },
  xp: {
    os: 'Microsoft Windows XP',
    edition: 'Professional • Service Pack 3',
    cpu: 'Intel Pentium 4 @ 2.40 GHz',
    ram: '512 MB of RAM',
    device: 'XP-WORKSTATION',
    sysType: '32-bit x86 Operating System',
  },
  vista: {
    os: 'Windows Vista Ultimate',
    edition: 'Service Pack 2',
    cpu: 'Intel Core 2 Duo E6600 @ 2.40 GHz',
    ram: '2.00 GB RAM',
    wei: '4.8',
    device: 'VISTA-AERO-PC',
    sysType: '64-bit Operating System',
  },
  '7': {
    os: 'Windows 7 Ultimate',
    edition: 'Service Pack 1',
    cpu: 'Intel Core i5-2500K @ 3.30 GHz',
    ram: '4.00 GB RAM',
    wei: '5.9',
    device: 'WIN7-ULTIMATE',
    sysType: '64-bit Operating System',
  },
  '8': {
    os: 'Windows 8.1 Pro',
    edition: 'Build 9600',
    cpu: 'Intel Core i5-4570 @ 3.20 GHz',
    ram: '8.00 GB RAM',
    device: 'METRO-SURFACE',
    sysType: '64-bit Operating System, x64-based processor',
  },
  '10': {
    os: 'Windows 10 Pro',
    edition: 'Version 22H2 (OS Build 19045)',
    cpu: 'Intel Core i7-10700K @ 3.80 GHz',
    ram: '16.0 GB RAM',
    device: 'DESKTOP-TEMPORAL',
    sysType: '64-bit operating system, x64-based processor',
  },
  '11': {
    os: 'Windows 11 Pro',
    edition: 'Version 24H2 (OS Build 26100)',
    cpu: 'Intel Core Ultra 7 155H @ 3.80 GHz',
    ram: '32.0 GB RAM',
    device: 'FLUENT-WORKSTATION',
    sysType: '64-bit operating system, x64-based processor',
  },
};

export const EraSystemPropertiesDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.systemPropsOpen);
  const setOpen = useRealismStore((s) => s.setSystemPropsOpen);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const accentColor = useRealismStore((s) => s.accentColor);

  const [tab, setTab] = useState<'general' | 'hardware' | 'advanced' | 'perf'>('general');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab('general');
    setCopied(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const spec = SPECS[era];
  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';

  // Classic 95 / 98 / XP Tabbed System Properties
  if (isClassic || isXP) {
    return (
      <div
        data-testid="era-system-properties"
        className="fixed inset-0 bg-black/35 flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.flyout + 14 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`w-[420px] max-w-[94vw] text-xs select-none ${
            isXP
              ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
              : 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
          }`}
        >
          <div
            className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
            style={{
              background: isXP
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 14%, #0054E3 90%)'
                : 'linear-gradient(90deg, #000080, #1084D0)',
            }}
          >
            <span>System Properties</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-5 h-5 flex items-center justify-center bg-red-600/80 hover:bg-red-600 text-white cursor-pointer rounded-xs"
            >
              ×
            </button>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="flex gap-1 border-b border-neutral-400">
              {(
                [
                  ['general', 'General'],
                  ['hardware', 'Hardware'],
                  ['advanced', 'Advanced'],
                  ['perf', 'Performance'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-2.5 py-1 border border-b-0 rounded-t cursor-pointer ${
                    tab === id
                      ? 'bg-white/85 border-neutral-500 font-semibold -mb-px pb-1.5'
                      : 'bg-black/5 border-neutral-400 text-neutral-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'general' && (
              <div className="flex items-start gap-4 py-2">
                <div className="w-28 flex flex-col items-center gap-2 shrink-0 pt-1">
                  <EraIcon kind="computer" size={58} era={era} />
                  <EraIcon kind="winver" size={26} era={era} />
                </div>
                <div className="space-y-2.5 flex-1">
                  <div>
                    <div className="font-semibold">System:</div>
                    <div className="pl-2 font-medium">{spec.os}</div>
                    <div className="pl-2 text-neutral-700">{spec.edition}</div>
                  </div>
                  <div>
                    <div className="font-semibold">Registered to:</div>
                    <div className="pl-2">Time Traveler</div>
                    <div className="pl-2 text-neutral-700">Temporal Hypervisor OEM</div>
                  </div>
                  <div>
                    <div className="font-semibold">Computer:</div>
                    <div className="pl-2">{spec.cpu}</div>
                    <div className="pl-2">{spec.ram}</div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'hardware' && (
              <div className="space-y-2.5 py-2">
                <div className="p-2.5 bg-white border border-neutral-400 space-y-1.5">
                  <div className="font-semibold">Installed Devices</div>
                  <div>• Display Adapter: Temporal SVGA / Aero Bridge</div>
                  <div>• Disk Drives: Local Disk (C:), Data (D:)</div>
                  <div>• Sound Controller: Procedural WebAudio Synth</div>
                  <div>• Modem: 56k Dial-Up Temporal Adapter</div>
                </div>
              </div>
            )}

            {tab === 'advanced' && (
              <div className="space-y-2 py-2">
                <div className="p-2.5 bg-white border border-neutral-400 space-y-1">
                  <div className="font-semibold">Startup and Recovery</div>
                  <div className="text-neutral-700">Boot Animations: Enabled via Chrono-Hypervisor</div>
                  <div className="text-neutral-700">Virtual Memory: Shared Time-Travel VFS</div>
                </div>
              </div>
            )}

            {tab === 'perf' && (
              <div className="space-y-2 py-2">
                <div className="p-2.5 bg-white border border-neutral-400 space-y-1">
                  <div className="font-semibold">Performance Status</div>
                  <div>Memory: {spec.ram} (100% Optimal)</div>
                  <div>System Resources: 92% free</div>
                  <div>File System: 32-bit Time-Travel VFS</div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-black/15">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[76px] px-3 py-1 bg-[#E1E1E1] border border-neutral-600 font-semibold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Vista / Windows 7 Control Panel System Page with Windows Experience Index
  if (isAero) {
    return (
      <div
        data-testid="era-system-properties"
        className="fixed inset-0 bg-black/40 flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.flyout + 14 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[540px] max-w-[95vw] rounded-lg border border-white/75 bg-white/95 text-slate-900 shadow-2xl backdrop-blur-xl overflow-hidden text-xs select-none"
        >
          <div
            className="flex items-center justify-between px-4 py-2 text-white font-semibold"
            style={{
              background:
                era === 'vista'
                  ? 'linear-gradient(180deg, #256468 0%, #0F4043 50%, #1F5E62 100%)'
                  : 'linear-gradient(180deg, #1E5799 0%, #2989D8 50%, #207CCA 100%)',
            }}
          >
            <span>Control Panel → System and Security → System</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-6 h-5 rounded bg-red-600/85 hover:bg-red-600 text-white cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-lg font-semibold text-[#003399]">{spec.os}</div>
                <div className="text-slate-600">{spec.edition}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">© Temporal Hypervisor Simulation</div>
              </div>
              <EraIcon kind="winver" size={52} era={era} />
            </div>

            <div className="grid grid-cols-[150px_1fr] gap-y-2 items-center">
              <span className="text-slate-500">Rating:</span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-[#0078D7] text-white font-bold text-sm shadow-inner">
                  {spec.wei ?? '5.9'}
                </span>
                <span className="text-[#0066CC] font-medium">Windows Experience Index</span>
              </div>

              <span className="text-slate-500">Processor:</span>
              <span className="font-medium">{spec.cpu}</span>

              <span className="text-slate-500">Installed memory (RAM):</span>
              <span className="font-medium">{spec.ram}</span>

              <span className="text-slate-500">System type:</span>
              <span className="font-medium">{spec.sysType}</span>

              <span className="text-slate-500">Computer name:</span>
              <span className="font-medium">{spec.device}</span>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 rounded border border-sky-700 bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Windows 8 / 10 / 11 Settings -> System -> About
  return (
    <div
      data-testid="era-system-properties"
      className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center"
      style={{ zIndex: Z_LAYERS.flyout + 14 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[500px] max-w-[95vw] overflow-hidden text-xs select-none shadow-2xl border ${
          darkMode === 1
            ? 'bg-slate-900/95 text-slate-100 border-white/15'
            : 'bg-white/95 text-slate-900 border-black/15'
        } ${era === '11' ? 'rounded-2xl' : 'rounded-sm'}`}
      >
        <div className="px-5 py-3.5 border-b border-current/10 flex items-center justify-between">
          <span className="text-sm font-semibold">Settings → System → About</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-7 h-7 rounded-md hover:bg-current/10 cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-current/10 bg-current/[0.04]">
            <EraIcon kind="winver" size={40} era={era} />
            <div>
              <div className="text-base font-semibold">{spec.os}</div>
              <div className="text-[11px] opacity-70">{spec.edition}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-current/10 bg-current/[0.03] space-y-2">
            <div className="font-semibold text-[13px] mb-1">Device specifications</div>
            <div className="grid grid-cols-[135px_1fr] gap-y-1.5">
              <span className="opacity-65">Device name</span>
              <span className="font-medium">{spec.device}</span>
              <span className="opacity-65">Processor</span>
              <span className="font-medium">{spec.cpu}</span>
              <span className="opacity-65">Installed RAM</span>
              <span className="font-medium">{spec.ram}</span>
              <span className="opacity-65">System type</span>
              <span className="font-medium">{spec.sysType}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(
                  `${spec.os} (${spec.edition}) | ${spec.cpu} | ${spec.ram}`,
                );
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="px-3.5 py-1.5 rounded-lg border border-current/20 hover:bg-current/10 cursor-pointer font-medium"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-1.5 rounded-lg text-white font-semibold cursor-pointer"
              style={{ background: accentColor }}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
