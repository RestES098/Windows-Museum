import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MicrosoftOfficialLogo } from '../components/BrandEmblems';
import { useRealismStore } from '../components/realismStore';
import { useUserProfile } from '../data/eraAvatars';
import { EraIcon } from '../eras/icons';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';

const WINVER_SPECS: Record<
  EraId,
  { title: string; version: string; ram: string; bannerBg: string; copyright: string }
> = {
  '1.0': {
    title: 'Microsoft Windows 1.01',
    version: 'Version 1.01 (MS-DOS Executive Build 1985)',
    ram: '640 KB Conventional Memory',
    bannerBg: 'linear-gradient(90deg, #0000AA, #00AAAA)',
    copyright: '© 1985 Microsoft Corporation.',
  },
  '3.1': {
    title: 'Microsoft Windows 3.1',
    version: 'Version 3.10 (386 Enhanced Mode)',
    ram: '4,096 KB Extended Memory',
    bannerBg: 'linear-gradient(90deg, #000080, #008080)',
    copyright: '© 1985–1992 Microsoft Corporation.',
  },
  '95': {
    title: 'Microsoft Windows 98 Second Edition',
    version: 'Version 4.10.2222 A',
    ram: '64.0 MB RAM',
    bannerBg: 'linear-gradient(90deg, #000080, #1084D0, #5CA4E8)',
    copyright: '© 1981–1999 Microsoft Corporation.',
  },
  xp: {
    title: 'Microsoft Windows XP Professional',
    version: 'Version 5.1 (Build 2600.xpsp_sp3_gdr)',
    ram: '512 MB Physical Memory',
    bannerBg: 'linear-gradient(90deg, #0046C7, #3593FF, #5A7EDC)',
    copyright: '© 1985–2001 Microsoft Corporation.',
  },
  vista: {
    title: 'Windows Vista Ultimate',
    version: 'Version 6.0 (Build 6002: Service Pack 2)',
    ram: '2.00 GB RAM',
    bannerBg: 'linear-gradient(90deg, #041A18, #0D9488, #1E3A8A)',
    copyright: '© 2007 Microsoft Corporation.',
  },
  '7': {
    title: 'Windows 7 Ultimate',
    version: 'Version 6.1 (Build 7601: Service Pack 1)',
    ram: '8.00 GB RAM',
    bannerBg: 'linear-gradient(90deg, #0A3875, #1B7ED6, #69C4FF)',
    copyright: '© 2009 Microsoft Corporation.',
  },
  '8': {
    title: 'Windows 8.1 Pro',
    version: 'Version 6.3 (Build 9600)',
    ram: '8.00 GB RAM',
    bannerBg: 'linear-gradient(90deg, #180052, #008299)',
    copyright: '© 2013 Microsoft Corporation.',
  },
  '10': {
    title: 'Windows 10 Pro',
    version: 'Version 22H2 (OS Build 19045.4291)',
    ram: '16.0 GB RAM',
    bannerBg: 'linear-gradient(90deg, #020814, #0063B1, #00BCF2)',
    copyright: '© Microsoft Corporation.',
  },
  '11': {
    title: 'Windows 11',
    version: 'Version 24H2 (OS Build 26100.2033)',
    ram: '32.0 GB DDR5 RAM',
    bannerBg: 'linear-gradient(90deg, #0B235A, #2563EB, #60A5FA)',
    copyright: '© Microsoft Corporation.',
  },
};

const DXDIAG_SPECS: Record<
  EraId,
  { cpu: string; ram: string; gpu: string; vram: string; dx: string; audio: string }
> = {
  '1.0': { cpu: 'Intel 8088 4.77 MHz', ram: '640 KB', gpu: 'IBM CGA / Hercules Graphics', vram: '16 KB', dx: 'N/A (GDI 1.0)', audio: 'PC Speaker (8253 PIT)' },
  '3.1': { cpu: 'Intel 80386DX 33 MHz', ram: '4 MB', gpu: 'Tseng ET4000 SVGA', vram: '1 MB', dx: 'WinG 1.0', audio: 'Sound Blaster 16 FM' },
  '95': { cpu: 'Intel Pentium 133 MHz', ram: '16 MB EDO RAM', gpu: 'S3 Trio64V+ PCI', vram: '2 MB', dx: 'DirectX 6.1', audio: 'Sound Blaster AWE32' },
  xp: { cpu: 'Intel Pentium 4 2.40 GHz', ram: '512 MB DDR', gpu: 'NVIDIA GeForce FX 5200', vram: '128 MB', dx: 'DirectX 9.0c', audio: 'Realtek AC97 Audio' },
  vista: { cpu: 'Intel Core 2 Duo E6600', ram: '2048 MB DDR2', gpu: 'NVIDIA GeForce 8800 GT', vram: '512 MB', dx: 'DirectX 10.0', audio: 'Realtek HD Audio' },
  '7': { cpu: 'Intel Core i5-2500K 3.30 GHz', ram: '8192 MB DDR3', gpu: 'NVIDIA GeForce GTX 560 Ti', vram: '1024 MB', dx: 'DirectX 11.0', audio: 'Realtek HD Audio (WASAPI)' },
  '8': { cpu: 'Intel Core i5-3570K 3.40 GHz', ram: '8192 MB DDR3', gpu: 'AMD Radeon HD 7950', vram: '3072 MB', dx: 'DirectX 11.2', audio: 'Windows Sonic Audio' },
  '10': { cpu: 'Intel Core i7-9700K 3.60 GHz', ram: '16384 MB DDR4', gpu: 'NVIDIA GeForce RTX 2070', vram: '8192 MB', dx: 'DirectX 12', audio: 'Spatial Audio HD' },
  '11': { cpu: 'Intel Core Ultra 9 185H', ram: '32768 MB DDR5', gpu: 'NVIDIA GeForce RTX 4080', vram: '16384 MB', dx: 'DirectX 12 Ultimate', audio: 'Spatial Procedural Audio' },
};

export const EraSystemDialogs: React.FC<{
  win9xEdition?: '95' | '98';
  win8Edition?: '8' | '8.1';
}> = ({
  win9xEdition = '98',
  win8Edition = '8.1',
}) => {
  const era = useSystem((s) => s.era);
  const triggerBSOD = useSystem((s) => s.triggerBSOD);

  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const userProfile = useUserProfile();
  const userName = userProfile.displayName;
  const computerName = userProfile.computerName;

  const winverOpen = useRealismStore((s) => s.winverOpen);
  const setWinverOpen = useRealismStore((s) => s.setWinverOpen);
  const dxdiagOpen = useRealismStore((s) => s.dxdiagOpen);
  const setDxdiagOpen = useRealismStore((s) => s.setDxdiagOpen);
  const illegalOpOpen = useRealismStore((s) => s.illegalOpOpen);
  const setIllegalOpOpen = useRealismStore((s) => s.setIllegalOpOpen);

  const [dxTab, setDxTab] = useState<'system' | 'display' | 'sound'>('system');
  const [illegalDetails, setIllegalDetails] = useState(false);

  useEffect(() => {
    if (!winverOpen && !dxdiagOpen && !illegalOpOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWinverOpen(false);
        setDxdiagOpen(false);
        setIllegalOpOpen(false);
      } else if (e.key === 'Enter' && winverOpen && !dxdiagOpen && !illegalOpOpen) {
        e.preventDefault();
        setWinverOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [winverOpen, dxdiagOpen, illegalOpOpen, setWinverOpen, setDxdiagOpen, setIllegalOpOpen]);

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const frameClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-slate-900/88 text-white border border-white/60 rounded-xl shadow-2xl backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/94 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  const ver =
    era === '95' && win9xEdition === '95'
      ? {
          title: 'Microsoft Windows 95',
          version: 'Version 4.00.950',
          ram: '16.0 MB RAM',
          bannerBg: 'linear-gradient(90deg, #000080, #008080)',
          copyright: '© 1981–1995 Microsoft Corporation.',
        }
      : era === '8' && win8Edition === '8'
        ? {
            title: 'Windows 8',
            version: 'Version 6.2 (Build 9200)',
            ram: '8.00 GB RAM',
            bannerBg: 'linear-gradient(90deg, #008299, #00ADEF)',
            copyright: '© 2012 Microsoft Corporation.',
          }
        : WINVER_SPECS[era];
  const dx =
    era === '95' && win9xEdition === '98'
      ? {
          cpu: 'Intel Pentium II 350 MHz',
          ram: '64 MB SDRAM',
          gpu: '3dfx Voodoo2 / S3 Savage',
          vram: '16 MB',
          dx: 'DirectX 6.1',
          audio: 'Sound Blaster Live! Value',
        }
      : era === '95'
        ? {
            cpu: 'Intel Pentium 133 MHz',
            ram: '16 MB EDO RAM',
            gpu: 'S3 Trio64V+ PCI',
            vram: '2 MB',
            dx: 'DirectX 3.0a',
            audio: 'Sound Blaster AWE32',
          }
        : era === '8' && win8Edition === '8'
          ? {
              cpu: 'Intel Core i5-3570K 3.40 GHz',
              ram: '8192 MB DDR3',
              gpu: 'AMD Radeon HD 7950 (IE 10)',
              vram: '3072 MB',
              dx: 'DirectX 11.1',
              audio: 'Windows Sonic Audio',
            }
          : era === '8'
            ? {
                cpu: 'Intel Core i5-3570K 3.40 GHz',
                ram: '8192 MB DDR3',
                gpu: 'AMD Radeon HD 7950 (IE 11)',
                vram: '3072 MB',
                dx: 'DirectX 11.2',
                audio: 'Windows Sonic Audio',
              }
            : DXDIAG_SPECS[era];

  return (
    <>
      {/* 1. Authentic 9-Era winver ("About Windows") */}
      {winverOpen && (
        <div
          data-testid="era-winver-dialog"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 bg-black/40 flex items-center justify-center p-2"
          style={{ zIndex: Z_LAYERS.flyout + 18 }}
          onPointerDown={() => setWinverOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`w-[430px] max-w-[95vw] overflow-hidden text-xs select-none ${frameClass}`}
          >
            <div
              className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
              style={{ background: isClassic ? '#000080' : ver.bannerBg }}
            >
              <span>{isFa ? 'درباره ویندوز (About Windows)' : 'About Windows'}</span>
              <button
                type="button"
                onClick={() => setWinverOpen(false)}
                className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
              >
                ×
              </button>
            </div>

            {/* Era Header Banner */}
            <div
              className="px-5 py-5 text-white flex items-center gap-3.5"
              style={{ background: ver.bannerBg }}
            >
              <EraIcon kind="winver" size={44} era={era} />
              <div>
                <div className="text-lg font-bold tracking-tight leading-tight">{ver.title}</div>
                <div className="text-[11px] opacity-90 mt-0.5">{ver.version}</div>
              </div>
            </div>

            <div className="p-4 space-y-3 leading-relaxed">
              <div className="text-[11px] opacity-90 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <MicrosoftOfficialLogo size={16} className="shrink-0" />
                  <span>{ver.copyright}</span>
                </div>
                <div className="text-[10px] opacity-75">
                  {isFa
                    ? '© Microsoft Corporation — کلیه حقوق محفوظ است · شبیه‌سازی آموزشی موزه'
                    : '© Microsoft Corporation. All rights reserved. · Educational Museum Simulation'}
                </div>
                <div className="mt-1">
                  {isFa
                    ? `این محصول تحت مجوز Temporal Hypervisor برای کاربر «${userName}» ثبت شده است.`
                    : `This product is licensed under the Temporal Hypervisor Simulation to: ${userName}`}
                </div>
              </div>

              <div className="p-2.5 rounded bg-black/10 border border-current/15 text-[11px] flex items-center justify-between">
                <span>{isFa ? 'حافظه فیزیکی در دسترس:' : 'Physical memory available:'}</span>
                <span className="font-mono font-bold">{ver.ram}</span>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setWinverOpen(false)}
                  className="min-w-[80px] px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                >
                  {isFa ? 'تأیید (OK)' : 'OK'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Authentic 9-Era dxdiag Hardware Diagnostics */}
      {dxdiagOpen && (
        <div
          data-testid="era-dxdiag-dialog"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-2"
          style={{ zIndex: Z_LAYERS.flyout + 18 }}
          onPointerDown={() => setDxdiagOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`w-[500px] max-w-[96vw] overflow-hidden text-xs select-none ${frameClass}`}
          >
            <div
              className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
              style={{ background: isClassic ? '#000080' : ver.bannerBg }}
            >
              <span>{isFa ? 'ابزار عیب‌یابی سخت‌افزار (DirectX Diagnostic Tool)' : 'DirectX Diagnostic Tool (dxdiag)'}</span>
              <button
                type="button"
                onClick={() => setDxdiagOpen(false)}
                className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
              >
                ×
              </button>
            </div>

            <div className="px-3 pt-2 flex gap-1.5 border-b border-current/15">
              {(
                [
                  ['system', isFa ? 'سیستم (System)' : 'System'],
                  ['display', isFa ? 'گرافیک (Display)' : 'Display'],
                  ['sound', isFa ? 'صدا (Sound)' : 'Sound'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDxTab(id)}
                  className={`px-3 py-1 rounded-t border border-b-0 cursor-pointer font-semibold ${
                    dxTab === id
                      ? isClassic || isXP
                        ? 'bg-white text-black border-neutral-400 -mb-px'
                        : 'bg-sky-600/30 text-sky-200 border-sky-400/50 -mb-px'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-3">
              {dxTab === 'system' && (
                <div className="space-y-1.5 font-mono text-[11px] p-3 rounded bg-black/10 border border-current/15">
                  <div><b>OS:</b> {ver.title} ({ver.version})</div>
                  <div><b>Computer Name:</b> {computerName}</div>
                  <div><b>Registered User:</b> {userName}</div>
                  <div><b>Processor:</b> {dx.cpu}</div>
                  <div><b>Memory:</b> {dx.ram}</div>
                  <div><b>DirectX Version:</b> {dx.dx}</div>
                  <div><b>Hypervisor:</b> 9-Era Temporal Engine Collector's Edition</div>
                </div>
              )}

              {dxTab === 'display' && (
                <div className="space-y-1.5 font-mono text-[11px] p-3 rounded bg-black/10 border border-current/15">
                  <div><b>Adapter:</b> {dx.gpu}</div>
                  <div><b>Approx. Total Memory:</b> {dx.vram}</div>
                  <div><b>DirectDraw Acceleration:</b> Enabled</div>
                  <div><b>Direct3D Acceleration:</b> Enabled (Procedural WebGL/Canvas)</div>
                </div>
              )}

              {dxTab === 'sound' && (
                <div className="space-y-2 font-mono text-[11px] p-3 rounded bg-black/10 border border-current/15">
                  <div><b>Audio Device:</b> {dx.audio}</div>
                  <div><b>Synthesizer:</b> Microsoft Polyphonic Web Audio Engine</div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playStartupChime(era);
                    }}
                    className="mt-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-semibold cursor-pointer"
                  >
                    {isFa ? 'تست صدای این نسل' : 'Test Era Audio'}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-current/15">
                <button
                  type="button"
                  onClick={() => {
                    setDxdiagOpen(false);
                    triggerBSOD();
                  }}
                  className="px-3 py-1.5 rounded bg-red-600/20 hover:bg-red-600/35 border border-red-500/45 text-red-600 dark:text-red-300 font-semibold cursor-pointer"
                >
                  {isFa ? 'تست صفحه آبی (Test BSOD)' : 'Test BSOD'}
                </button>
                <button
                  type="button"
                  onClick={() => setDxdiagOpen(false)}
                  className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                >
                  {isFa ? 'خروج' : 'Exit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Classic Windows 95/98 "Illegal Operation" Dialog with expandable hex Details */}
      {illegalOpOpen && (
        <div
          data-testid="era-illegal-op-dialog"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 bg-black/35 flex items-center justify-center p-2"
          style={{ zIndex: Z_LAYERS.flyout + 20 }}
          onPointerDown={() => setIllegalOpOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="w-[410px] max-w-[94vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-xs select-none"
          >
            <div className="flex items-center justify-between px-2.5 py-1 bg-[#000080] text-white font-bold">
              <span>Explorer</span>
              <button
                type="button"
                onClick={() => setIllegalOpOpen(false)}
                className="w-4 h-4 bg-[#C0C0C0] text-black border border-black flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M7.5 12h9" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" /></svg>
                <div className="space-y-1">
                  <div className="font-semibold">
                    {isFa
                      ? 'این برنامه یک عملیات غیرمجاز انجام داده و بسته خواهد شد.'
                      : 'This program has performed an illegal operation and will be shut down.'}
                  </div>
                  <div className="opacity-80">
                    {isFa
                      ? 'اگر مشکل ادامه داشت، با سازنده برنامه تماس بگیرید.'
                      : 'If the problem persists, contact the program vendor.'}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIllegalOpOpen(false)}
                  className="min-w-[74px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
                >
                  {isFa ? 'بستن' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => setIllegalDetails((d) => !d)}
                  className="min-w-[82px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                >
                  {illegalDetails ? (isFa ? 'جزئیات <<' : 'Details <<') : isFa ? 'جزئیات >>' : 'Details >>'}
                </button>
              </div>

              {illegalDetails && (
                <pre
                  dir="ltr"
                  className="p-2 bg-white border border-neutral-500 text-[10px] font-mono overflow-x-auto leading-tight"
                >
{`EXPLORER caused an invalid page fault in
module KERNEL32.DLL at 0167:bff9db61.
Registers:
EAX=00000000 CS=0167 EIP=bff9db61 EFLGS=00010246
EBX=0059fe28 SS=016f ESP=0059fde4 EBP=0059fe08
Bytes at CS:EIP:
8b 08 50 ff 51 08 85 c0 74 09 8b 4d fc 89 45 f8`}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
