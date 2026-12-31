/**
 * Phase 5G-2D: Authentic `DirectX Diagnostic Tool` (`dxdiag.exe`) & `System Information` (`msinfo32.exe`)
 * - `dxdiag`: 4 tabs (`System`, `Display`, `Sound`, `Input`) pulling live era hardware from
 *   `resolveEraHardwareProfile`, legendary **60fps Spinning 3D DirectX Cube (`Test Direct3D`)**
 *   with Direct3D 7/8/9 stages, `Test DirectDraw` bouncing rectangle, mute-safe stereo-panned
 *   `Test DirectSound` tone sweep, and `Save All Information (.txt)` straight to `C:\Documents`.
 * - `msinfo32`: Split-pane hardware/software tree (`System Summary`, `Hardware Resources`,
 *   `Components -> Display / Sound / Storage`, `Software Environment`) + `.nfo`/`.txt` export.
 * - Zero Unicode emojis — crisp inline SVGs & Canvas artwork only.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useUserProfile } from '../data/eraAvatars';
import { resolveEraHardwareProfile } from '../data/eraHardwareRegistry';
import { SIM_REG_PATH, getValue as getKernelValue, useRegistry } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { emitOsNotification } from '../system/EraNotificationToast';
import { getLiveAudioMix } from '../system/systemSettingsStore';
import { createFile as vfsCreateFile } from '../system/vfsStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';

export const DXDIAG_OPEN_EVENT = 'wes:open-dxdiag';
export const MSINFO_OPEN_EVENT = 'wes:open-msinfo32';

export function openDxDiag(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DXDIAG_OPEN_EVENT));
}

export function openMsInfo32(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MSINFO_OPEN_EVENT));
}

function playStereoSoundTest(): void {
  try {
    const mutedVal = getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data;
    if (Number(mutedVal) === 1) return;
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled) return;
    const vol = Math.max(0.02, Math.min(0.3, mix.master * mix.system * 0.25));
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const playStep = (freq: number, pan: number, offset: number) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(gain);
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      osc.start(now);
      osc.stop(now + 0.38);
    };
    playStep(440, -1, 0);
    playStep(554.37, 0, 0.42);
    playStep(659.25, 1, 0.84);
  } catch {
    /* ignore audio errors */
  }
}

export const DxDiagAndSysInfoApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const profile = useUserProfile();

  const [mode, setMode] = useState<'dxdiag' | 'msinfo' | null>(null);
  const [dxTab, setDxTab] = useState<'system' | 'display' | 'sound' | 'input'>('system');
  const [testMode, setTestMode] = useState<'d3d' | 'ddraw' | null>(null);
  const [d3dStage, setD3dStage] = useState<7 | 8 | 9>(9);
  const [msNode, setMsNode] = useState<'summary' | 'resources' | 'display' | 'sound' | 'storage' | 'software'>('summary');
  const [testMsg, setTestMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const win = useWindowDragResize({
    open: Boolean(mode),
    defaultWidth: 680,
    defaultHeight: 490,
    minWidth: 400,
    minHeight: 330,
  });

  const hw = useMemo(() => resolveEraHardwareProfile(era, '98', '8.1'), [era]);

  useEffect(() => {
    const onDx = () => {
      setMode('dxdiag');
      setDxTab('system');
      setTestMode(null);
      setTestMsg('');
      win.bringToFront();
    };
    const onMs = () => {
      setMode('msinfo');
      setMsNode('summary');
      setTestMode(null);
      win.bringToFront();
    };
    window.addEventListener(DXDIAG_OPEN_EVENT, onDx);
    window.addEventListener(MSINFO_OPEN_EVENT, onMs);
    return () => {
      window.removeEventListener(DXDIAG_OPEN_EVENT, onDx);
      window.removeEventListener(MSINFO_OPEN_EVENT, onMs);
    };
  }, [win.bringToFront]);

  // 60fps Spinning 3D DirectX Cube OR Bouncing DirectDraw Square
  useEffect(() => {
    if (!testMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let angX = 0.4;
    let angY = 0.6;
    let bx = 60;
    let by = 60;
    let vx = 3.2;
    let vy = 2.6;

    const verts: Array<[number, number, number]> = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ];
    const faces: Array<{ idx: [number, number, number, number]; col: string; label: string }> = [
      { idx: [0, 1, 2, 3], col: '#0284C7', label: 'DirectX' },
      { idx: [4, 5, 6, 7], col: '#16A34A', label: `D3D ${d3dStage}` },
      { idx: [0, 1, 5, 4], col: '#D97706', label: 'HW T&L' },
      { idx: [2, 3, 7, 6], col: '#7C3AED', label: '3D Test' },
      { idx: [0, 3, 7, 4], col: '#DC2626', label: 'Direct3D' },
      { idx: [1, 2, 6, 5], col: '#0D9488', label: '60 FPS' },
    ];

    const project = (v: [number, number, number], w: number, h: number) => {
      const [x, y, z] = v;
      // Rotate Y then X
      const cosY = Math.cos(angY);
      const sinY = Math.sin(angY);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const cosX = Math.cos(angX);
      const sinX = Math.sin(angX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const dist = 4.2;
      const scale = 195 / (dist - z2);
      return { px: w / 2 + x1 * scale, py: h / 2 + y2 * scale, z: z2 };
    };

    const tick = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, w, h);

      if (testMode === 'ddraw') {
        bx += vx;
        by += vy;
        if (bx < 0 || bx > w - 64) vx = -vx;
        if (by < 0 || by > h - 64) vy = -vy;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, by, 64, 64);
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillText('DirectDraw Surface Bounce Test (Fullscreen Mock)', 12, 22);
      } else {
        angX += 0.018 + (d3dStage === 9 ? 0.01 : 0);
        angY += 0.025 + (d3dStage === 8 ? 0.008 : 0);

        const projected = verts.map((v) => project(v, w, h));
        const sorted = faces
          .map((f) => ({
            ...f,
            pts: f.idx.map((i) => projected[i]),
            avgZ: f.idx.reduce((s, i) => s + projected[i].z, 0) / 4,
          }))
          .sort((a, b) => a.avgZ - b.avgZ);

        for (const f of sorted) {
          ctx.beginPath();
          f.pts.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.px, p.py);
            else ctx.lineTo(p.px, p.py);
          });
          ctx.closePath();
          ctx.fillStyle = f.col;
          ctx.fill();
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 2;
          ctx.stroke();

          const cx = f.pts.reduce((s, p) => s + p.px, 0) / 4;
          const cy = f.pts.reduce((s, p) => s + p.py, 0) / 4;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 11px Tahoma, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(f.label, cx, cy + 4);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillText(`Direct3D ${d3dStage} Hardware-Accelerated Spinning Cube Test`, 12, 22);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [testMode, d3dStage]);

  if (!mode) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const dxVersion =
    era === '95'
      ? 'DirectX 6.1 (4.06.03.0518)'
      : era === 'xp'
        ? 'DirectX 9.0c (4.09.0000.0904)'
        : era === 'vista'
          ? 'DirectX 10'
          : era === '7'
            ? 'DirectX 11'
            : 'DirectX 12 Ultimate';

  const saveReport = () => {
    const ext = mode === 'dxdiag' ? 'DxDiag.txt' : 'System_Info_Export.nfo';
    const content = [
      `Windows Museum · Collector's Edition — ${mode === 'dxdiag' ? 'DirectX Diagnostic Report' : 'MSInfo32 Export'}`,
      `Time: ${new Date().toISOString()}`,
      `Operating System: ${hw.osTitleEn}`,
      `Registered Owner: ${profile.displayName || 'Time Traveler'}`,
      `Processor: ${hw.cpu}`,
      `Memory: ${hw.ram}`,
      `Graphics: ${hw.gpu}`,
      `Audio: ${hw.audio}`,
      `DirectX Version: ${dxVersion}`,
      'Notes: No problems found.',
    ].join('\r\n');
    vfsCreateFile(VFS_IDS.documents, ext, content, 'text');
    emitOsNotification({
      title: isFa ? 'گزارش ذخیره شد' : 'Report Saved',
      body: `C:\\Documents\\${ext}`,
      appName: mode === 'dxdiag' ? 'dxdiag.exe' : 'msinfo32.exe',
      iconKind: 'system',
    });
  };

  return (
    <div
      data-testid={mode === 'dxdiag' ? 'dxdiag-app' : 'msinfo32-app'}
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className={`flex flex-col overflow-hidden shadow-2xl text-xs select-none border ${
        isClassic
          ? 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
          : era === 'xp'
            ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg'
            : 'bg-[#F8FAFC] text-slate-900 border-slate-400 rounded-lg'
      }`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{
          background: isClassic
            ? '#000080'
            : era === 'xp'
              ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
              : 'linear-gradient(180deg, #0369A1 0%, #0C4A6E 100%)',
        }}
      >
        <span>
          {mode === 'dxdiag' ? 'DirectX Diagnostic Tool (dxdiag.exe)' : 'System Information (msinfo32.exe)'}
        </span>
        <button
          type="button"
          onClick={() => {
            setTestMode(null);
            setMode(null);
          }}
          className="w-6 h-5 rounded hover:bg-red-600 flex items-center justify-center cursor-pointer"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
            <path d="M2 2l6 6M8 2L2 8" />
          </svg>
        </button>
      </div>

      {mode === 'dxdiag' ? (
        <div className="flex-1 min-h-0 flex flex-col p-3 gap-2.5 overflow-y-auto">
          <div className="flex gap-1 border-b border-black/15">
            {(['system', 'display', 'sound', 'input'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setDxTab(t)}
                className={`px-3 py-1 capitalize rounded-t border border-b-0 cursor-pointer ${
                  dxTab === t ? 'bg-white border-black/25 font-bold -mb-px pb-[5px]' : 'border-transparent opacity-75'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 bg-white border border-black/20 p-3 space-y-2.5 overflow-y-auto">
            {dxTab === 'system' && (
              <div className="space-y-1.5 font-mono text-[11px]">
                <div>Current Date/Time: {new Date().toLocaleString()}</div>
                <div>Computer Name: RETRO-PC ({profile.displayName || 'Time Traveler'})</div>
                <div>Operating System: {hw.osTitleEn}</div>
                <div>Processor: {hw.cpu}</div>
                <div>Memory: {hw.ram}</div>
                <div>DirectX Version: <strong className="text-[#0369A1]">{dxVersion}</strong></div>
              </div>
            )}

            {dxTab === 'display' && (
              <div className="space-y-3">
                <div className="font-mono text-[11px] space-y-1">
                  <div>Device Name: <strong>{hw.gpu}</strong></div>
                  <div>Approx. Total Memory: {hw.ram}</div>
                  <div>DirectDraw Acceleration: Enabled</div>
                  <div>Direct3D Acceleration: Enabled</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTestMode('d3d');
                      setTestMsg('Running spinning 3D DirectX Cube test...');
                    }}
                    className="px-3 py-1 rounded bg-[#0284C7] text-white font-bold cursor-pointer hover:brightness-110"
                  >
                    Test Direct3D
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestMode('ddraw');
                      setTestMsg('Running DirectDraw bouncing surface test...');
                    }}
                    className="px-3 py-1 rounded bg-slate-700 text-white font-semibold cursor-pointer hover:brightness-110"
                  >
                    Test DirectDraw
                  </button>
                  {testMode === 'd3d' && (
                    <div className="flex items-center gap-1">
                      {([7, 8, 9] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setD3dStage(st)}
                          className={`px-2 py-0.5 rounded border cursor-pointer ${
                            d3dStage === st ? 'bg-amber-400 text-black font-bold' : 'bg-slate-100'
                          }`}
                        >
                          D3D{st}
                        </button>
                      ))}
                    </div>
                  )}
                  {testMode && (
                    <button
                      type="button"
                      onClick={() => setTestMode(null)}
                      className="px-2 py-0.5 rounded border border-slate-400 cursor-pointer"
                    >
                      Stop Test
                    </button>
                  )}
                </div>
                {testMode && (
                  <canvas
                    ref={canvasRef}
                    width={460}
                    height={210}
                    className="w-full max-w-[460px] rounded border-2 border-slate-700 block"
                  />
                )}
              </div>
            )}

            {dxTab === 'sound' && (
              <div className="space-y-3">
                <div className="font-mono text-[11px] space-y-1">
                  <div>Sound Device: <strong>{hw.audio}</strong></div>
                  <div>Hardware Sound Acceleration Level: Full Acceleration</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playStereoSoundTest();
                    setTestMsg('Stereo Left -> Center -> Right tone sweep played.');
                  }}
                  className="px-3 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Test DirectSound
                </button>
                {testMsg && <div className="text-[11px] text-emerald-700 font-semibold">{testMsg}</div>}
              </div>
            )}

            {dxTab === 'input' && (
              <div className="font-mono text-[11px] space-y-1">
                <div>Mouse: HID-compliant Virtual Pointer (Active)</div>
                <div>Keyboard: Standard PS/2 + OSK Virtual Keyboard</div>
                <div>Notes: No problems found.</div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div className="w-48 border-e border-black/15 bg-white p-2 space-y-1 overflow-y-auto shrink-0 text-[11px]">
            {([
              ['summary', 'System Summary'],
              ['resources', 'Hardware Resources'],
              ['display', 'Components > Display'],
              ['sound', 'Components > Sound'],
              ['storage', 'Components > Storage'],
              ['software', 'Software Environment'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMsNode(id)}
                className={`w-full text-start px-2 py-1 rounded cursor-pointer ${
                  msNode === id ? 'bg-[#0067C0] text-white font-semibold' : 'hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex-1 bg-white p-3 overflow-y-auto font-mono text-[11px] space-y-1.5">
            {msNode === 'summary' && (
              <>
                <div className="font-bold text-[#0369A1]">OS Name: {hw.osTitleEn}</div>
                <div>System Name: RETRO-PC</div>
                <div>User Name: {profile.displayName || 'Time Traveler'}</div>
                <div>Processor: {hw.cpu}</div>
                <div>Installed Physical Memory (RAM): {hw.ram}</div>
                <div>DirectX: {dxVersion}</div>
              </>
            )}
            {msNode === 'resources' && (
              <>
                <div>IRQ 00  System timer — OK</div>
                <div>IRQ 01  Standard PS/2 Keyboard — OK</div>
                <div>IRQ 06  Standard floppy disk controller — OK</div>
                <div>IRQ 14  Primary IDE Channel — OK</div>
              </>
            )}
            {msNode === 'display' && (
              <>
                <div>Adapter Description: {hw.gpu}</div>
                <div>Resolution: {typeof window !== 'undefined' ? `${window.innerWidth} x ${window.innerHeight}` : '1280 x 720'}</div>
                <div>Color Depth: 32-bit RGBA</div>
              </>
            )}
            {msNode === 'sound' && (
              <>
                <div>Audio Device: {hw.audio}</div>
                <div>Engine: Web Audio API Polyphonic Studio Synth</div>
              </>
            )}
            {msNode === 'storage' && (
              <>
                <div>Drive C: System Partition (Shared VFS)</div>
                <div>Drive D: Games &amp; Archive Partition</div>
                <div>Drive E: Media Vault Partition</div>
                <div>Drive F: Optical CD/DVD-ROM Drive</div>
                <div>Drive G: Museum Removable USB</div>
              </>
            )}
            {msNode === 'software' && (
              <>
                <div>Shell: Windows Museum · Collector's Edition</div>
                <div>Persistence: localStorage + IndexedDB</div>
                <div>Curator: Hossein Eslami (RestES098)</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-3 py-2 pe-5 border-t border-black/15 bg-black/[0.04] flex items-center justify-between shrink-0 text-[11px]">
        <button
          type="button"
          onClick={saveReport}
          className="px-3 py-1 rounded bg-[#0067C0] text-white font-semibold cursor-pointer"
        >
          {mode === 'dxdiag' ? 'Save All Information...' : 'Export (.nfo / .txt)'}
        </button>
        <button
          type="button"
          onClick={() => {
            setTestMode(null);
            setMode(null);
          }}
          className="px-4 py-1 border border-black/25 rounded bg-white text-black cursor-pointer"
        >
          Exit
        </button>
      </div>

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );
};
