/**
 * Phase 5A-F1: Global Live OS Effects & Runtime Enforcement Layer
 * Zero Unicode emojis — pure React, Canvas, CSS rules & inline SVGs only!
 * Wires:
 * 1. Real SVG Data-URI Cursors (large, dark, inverted)
 * 2. Live UI Scale (html font-size), High Contrast, Reduced Motion & ClearType smoothing
 * 3. Energy Saver subtle display dimmer
 * 4. Era-Styled 15-Second Resolution Keep / Revert Confirmation Dialog
 * 5. Global Idle Canvas Screen Saver Runner (4 procedural animations + 5s Test trigger + Resume-to-Logon)
 * 6. Live Xbox Game Bar / Performance FPS HUD (Alt + G) with real rAF FPS counter & CPU/GPU/RAM bars
 */
import React, { useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import type { EraId } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSystemSettings } from './systemSettingsStore';

const CURSOR_LARGE_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24"><path d="M3 2L3 20L8.2 15.2L11.8 22L14.6 20.6L11 13.8L18 13.2Z" fill="#FFFFFF" stroke="#000000" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
)}") 4 3, auto`;

const CURSOR_DARK_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M3 2L3 20L8.2 15.2L11.8 22L14.6 20.6L11 13.8L18 13.2Z" fill="#0B0F19" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
)}") 3 2, auto`;

const CURSOR_INVERTED_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24"><path d="M3 2L3 20L8.2 15.2L11.8 22L14.6 20.6L11 13.8L18 13.2Z" fill="#00F5FF" stroke="#FFFF00" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
)}") 3 2, auto`;

export function getPowerPerfFactor(powerPlan: string, energySaver: boolean, gameMode: boolean): number {
  let factor = 1.0;
  if (powerPlan === 'saver') factor = 0.68;
  else if (powerPlan === 'high') factor = 1.24;
  else if (powerPlan === 'ultimate') factor = 1.42;
  if (energySaver) factor *= 0.82;
  if (gameMode) factor *= 1.08;
  return factor;
}

export const LiveOsEffectsLayer: React.FC<{
  era: EraId;
  onLockScreen?: () => void;
}> = ({ era, onLockScreen }) => {
  const {
    settings,
    update,
    pendingResolution,
    keepResolutionChange,
    revertResolutionChange,
    gameBarOpen,
    setGameBarOpen,
    toggleGameBar,
    idleScreensaverTestNonce,
  } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');

  // 1. Dynamic Global Stylesheet (Cursors, UI Scale, High Contrast, Reduced Motion, ClearType)
  useEffect(() => {
    const id = 'win-sim-live-os-effects';
    let styleEl = document.getElementById(id) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = id;
      document.head.appendChild(styleEl);
    }

    const rules: string[] = [];

    if (settings.cursorStyle === 'large') {
      rules.push(`html, body, #root, button, a, div { cursor: ${CURSOR_LARGE_URI} !important; }`);
    } else if (settings.cursorStyle === 'dark') {
      rules.push(`html, body, #root, button, a, div { cursor: ${CURSOR_DARK_URI} !important; }`);
    } else if (settings.cursorStyle === 'inverted') {
      rules.push(`html, body, #root, button, a, div { cursor: ${CURSOR_INVERTED_URI} !important; }`);
    }

    if (settings.uiScale !== 100) {
      const px = Math.round(16 * (settings.uiScale / 100) * 100) / 100;
      rules.push(`html { font-size: ${px}px; }`);
    }

    if (settings.highContrast) {
      rules.push(
        `[data-testid="desktop-canvas"] { filter: contrast(1.22) saturate(1.15); }`,
        `[data-window-frame], [data-testid="era-task-manager"] > div { outline: 2px solid #FFFF00 !important; }`,
      );
    }

    if (settings.reducedMotion) {
      rules.push(
        `*, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }`,
      );
    }

    if (settings.clearTypeLevel === 1) {
      rules.push(`body { -webkit-font-smoothing: none; text-rendering: optimizeSpeed; }`);
    } else if (settings.clearTypeLevel === 2) {
      rules.push(`body { -webkit-font-smoothing: auto; text-rendering: auto; }`);
    } else if (settings.clearTypeLevel === 3) {
      rules.push(`body { -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }`);
    } else {
      rules.push(
        `body { -webkit-font-smoothing: subpixel-antialiased; text-rendering: geometricPrecision; text-shadow: 0 0 0.25px currentColor; }`,
      );
    }

    styleEl.textContent = rules.join('\n');
    return () => {
      // Keep style element alive while mounted; only clear on unmount
      if (styleEl) styleEl.textContent = '';
    };
  }, [
    settings.cursorStyle,
    settings.uiScale,
    settings.highContrast,
    settings.reducedMotion,
    settings.clearTypeLevel,
  ]);

  // 2. Global Alt + G shortcut for Xbox Game Bar / Performance FPS HUD
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        toggleGameBar();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleGameBar]);

  // 3. Global Idle Screen Saver Runner + 5-Second Test Countdown
  const [saverActive, setSaverActive] = useState(false);
  const [testCountdown, setTestCountdown] = useState<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const wakeAnchorRef = useRef<{ x: number; y: number } | null>(null);
  const armUntilRef = useRef<number>(0);
  const saverCanvasRef = useRef<HTMLCanvasElement>(null);
  const prevNonceRef = useRef<number>(idleScreensaverTestNonce);

  useEffect(() => {
    if (idleScreensaverTestNonce === prevNonceRef.current) return;
    prevNonceRef.current = idleScreensaverTestNonce;
    if (settings.screenSaver === 'none') {
      update({ screenSaver: 'starfield' });
    }
    armUntilRef.current = Date.now() + 400;
    setTestCountdown(5);
  }, [idleScreensaverTestNonce, settings.screenSaver, update]);

  useEffect(() => {
    if (testCountdown === null) return;
    if (testCountdown <= 0) {
      setTestCountdown(null);
      wakeAnchorRef.current = null;
      armUntilRef.current = Date.now() + 400;
      setSaverActive(true);
      return;
    }
    const t = window.setTimeout(() => setTestCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(t);
  }, [testCountdown]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (Date.now() < armUntilRef.current) return;
      if (saverActive) {
        if (!wakeAnchorRef.current) {
          wakeAnchorRef.current = { x: e.clientX, y: e.clientY };
          return;
        }
        const dist = Math.hypot(e.clientX - wakeAnchorRef.current.x, e.clientY - wakeAnchorRef.current.y);
        if (dist > 14) {
          setSaverActive(false);
          lastActivityRef.current = Date.now();
          if (settings.screenSaverOnResumeLogon) {
            onLockScreen?.();
          }
        }
        return;
      }
      lastActivityRef.current = Date.now();
    };
    const onKey = () => {
      if (Date.now() < armUntilRef.current) return;
      if (saverActive) {
        setSaverActive(false);
        lastActivityRef.current = Date.now();
        if (settings.screenSaverOnResumeLogon) {
          onLockScreen?.();
        }
        return;
      }
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onKey);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onKey);
    };
  }, [saverActive, settings.screenSaverOnResumeLogon, onLockScreen]);

  useEffect(() => {
    if (settings.screenSaver === 'none' || saverActive) return;
    const waitMs = Math.max(1, settings.screenSaverWaitMin) * 60_000;
    const id = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= waitMs) {
        wakeAnchorRef.current = null;
        setSaverActive(true);
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [settings.screenSaver, settings.screenSaverWaitMin, saverActive]);

  // Procedural Canvas Animation for the active Screen Saver
  useEffect(() => {
    if (!saverActive) return;
    const canvas = saverCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const mode = settings.screenSaver === 'none' ? 'starfield' : settings.screenSaver;
    let rafId = 0;

    // Starfield / Flying Windows data
    const stars = Array.from({ length: 120 }, () => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random(),
      c: ['#EF4444', '#22C55E', '#3B82F6', '#FACC15'][Math.floor(Math.random() * 4)],
    }));

    // Mystify vertices
    const polyA = Array.from({ length: 4 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
    }));
    const polyB = Array.from({ length: 4 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
    }));

    // Pipes walker
    let px = canvas.width / 2;
    let py = canvas.height / 2;
    let pdir = 0;
    let pcolor = '#22D3EE';
    const pcolors = ['#22D3EE', '#A855F7', '#F59E0B', '#22C55E', '#F43F5E'];

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (mode === 'starfield' || mode === 'flying_windows') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(0, 0, w, h);
        for (const s of stars) {
          s.z -= 0.014;
          if (s.z <= 0.02) {
            s.x = (Math.random() - 0.5) * 2;
            s.y = (Math.random() - 0.5) * 2;
            s.z = 1;
          }
          const sx = w / 2 + (s.x / s.z) * (w * 0.45);
          const sy = h / 2 + (s.y / s.z) * (h * 0.45);
          const sz = Math.max(1.5, (1 - s.z) * (mode === 'flying_windows' ? 22 : 5));
          if (mode === 'flying_windows') {
            ctx.fillStyle = s.c;
            ctx.fillRect(sx, sy, sz * 0.45, sz * 0.45);
            ctx.fillRect(sx + sz * 0.52, sy, sz * 0.45, sz * 0.45);
            ctx.fillRect(sx, sy + sz * 0.52, sz * 0.45, sz * 0.45);
            ctx.fillRect(sx + sz * 0.52, sy + sz * 0.52, sz * 0.45, sz * 0.45);
          } else {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(sx, sy, sz, sz);
          }
        }
      } else if (mode === 'mystify') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.fillRect(0, 0, w, h);
        const stepPoly = (pts: typeof polyA, col: string) => {
          ctx.beginPath();
          pts.forEach((p, idx) => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > w) p.vx *= -1;
            if (p.y < 0 || p.y > h) p.vy *= -1;
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.closePath();
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.stroke();
        };
        stepPoly(polyA, '#38BDF8');
        stepPoly(polyB, '#F472B6');
      } else {
        // Pipes
        ctx.fillStyle = 'rgba(0, 0, 0, 0.015)';
        ctx.fillRect(0, 0, w, h);
        if (Math.random() < 0.09) {
          pdir = Math.floor(Math.random() * 4);
          if (Math.random() < 0.25) {
            pcolor = pcolors[Math.floor(Math.random() * pcolors.length)];
          }
        }
        const nx = px + (pdir === 0 ? 12 : pdir === 1 ? -12 : 0);
        const ny = py + (pdir === 2 ? 12 : pdir === 3 ? -12 : 0);
        ctx.strokeStyle = pcolor;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        px = nx < 20 || nx > w - 20 ? w / 2 : nx;
        py = ny < 20 || ny > h - 20 ? h / 2 : ny;
      }
      rafId = window.requestAnimationFrame(draw);
    };
    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [saverActive, settings.screenSaver]);

  // 4. Real rAF FPS counter for Game Bar HUD
  const [fps, setFps] = useState(60);
  const [fpsHistory, setFpsHistory] = useState<number[]>(() => Array(24).fill(60));
  useEffect(() => {
    if (!gameBarOpen) return;
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();
    const tick = (now: number) => {
      frames += 1;
      const dt = now - lastSample;
      if (dt >= 500) {
        const curFps = Math.max(1, Math.min(240, Math.round((frames * 1000) / dt)));
        setFps(curFps);
        setFpsHistory((h) => [...h.slice(1), curFps]);
        frames = 0;
        lastSample = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [gameBarOpen]);

  const perfFactor = getPowerPerfFactor(settings.powerPlan, settings.energySaver, settings.gameMode);
  const simCpuPct = Math.min(98, Math.max(6, Math.round(14 * perfFactor + (fps % 7))));
  const simGpuPct = Math.min(96, Math.max(8, Math.round(22 * perfFactor + (fps % 9))));
  const simRamPct = settings.gameMode ? 44 : 52;
  const cpuGhz = (2.1 * perfFactor).toFixed(2);

  // Era-authentic Resolution dialog styling
  const resDialogCls =
    era === '1.0' || era === '3.1' || era === '95'
      ? 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] rounded-none shadow-2xl'
      : era === 'xp'
        ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
        : era === 'vista' || era === '7'
          ? 'bg-[#F0F7FD]/95 text-slate-900 border border-[#7DA2CE] rounded-xl backdrop-blur-xl shadow-2xl'
          : era === '8'
            ? 'bg-white text-slate-900 border-2 border-[#0072C6] rounded-none shadow-2xl'
            : era === '10'
              ? 'bg-[#1F1F1F] text-white border border-white/20 rounded-sm shadow-2xl'
              : 'bg-[#202020]/95 text-white border border-white/15 rounded-2xl backdrop-blur-2xl shadow-2xl';

  return (
    <>
      {/* Subtle Energy Saver Display Dimmer */}
      {settings.energySaver && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{
            backgroundColor: 'rgba(0,0,0,0.09)',
            zIndex: Z_LAYERS.dock - 5,
          }}
        />
      )}

      {/* 5-Second Screen Saver Test Countdown Pill */}
      {testCountdown !== null && !saverActive && (
        <div
          data-testid="screensaver-test-pill"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-slate-950/92 text-white border border-sky-400/50 shadow-2xl flex items-center gap-2.5 text-xs font-medium"
          style={{ zIndex: Z_LAYERS.uac + 15 }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" aria-hidden="true">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </svg>
          <span>
            {isFa
              ? `محافظ صفحه (${settings.screenSaver}) تا ${testCountdown} ثانیه دیگر اجرا می‌شود...`
              : `Screen saver (${settings.screenSaver}) starting in ${testCountdown}s...`}
          </span>
          <button
            type="button"
            onClick={() => setTestCountdown(null)}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            {isFa ? 'لغو' : 'Cancel'}
          </button>
        </div>
      )}

      {/* 15-Second Resolution Keep / Revert Modal */}
      {pendingResolution && (
        <div
          data-testid="resolution-revert-dialog"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-3"
          style={{ zIndex: Z_LAYERS.uac + 20 }}
        >
          <div className={`w-[420px] max-w-[94vw] overflow-hidden text-xs ${resDialogCls}`}>
            <div className="px-4 py-2.5 bg-[#005A9E] text-white font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <path d="M8 21h8M12 17v4" />
                </svg>
                {isFa ? 'تنظیمات نمایشگر' : 'Display Settings'}
              </span>
              <span className="font-mono text-[11px] opacity-90">{pendingResolution.secondsLeft}s</span>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-sm font-medium leading-relaxed">
                {isFa
                  ? `آیا می‌خواهید تنظیمات جدید صفحه‌نمایش (${pendingResolution.next}) حفظ شود؟`
                  : `Do you want to keep these display settings (${pendingResolution.next})?`}
              </p>
              <p className="opacity-75 text-[11px]">
                {isFa
                  ? `در غیر این صورت تا ${pendingResolution.secondsLeft} ثانیه دیگر به وضوح قبلی (${pendingResolution.previous}) بازگردانده می‌شود.`
                  : `Reverting to previous resolution (${pendingResolution.previous}) in ${pendingResolution.secondsLeft} seconds.`}
              </p>
              <div className="h-1.5 rounded-full bg-black/15 overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all duration-1000 linear"
                  style={{ width: `${(pendingResolution.secondsLeft / 15) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  data-testid="resolution-keep-btn"
                  onClick={keepResolutionChange}
                  className="px-3.5 py-1.5 rounded bg-[#0078D4] hover:bg-[#106EBE] text-white font-semibold cursor-pointer"
                >
                  {isFa ? 'حفظ تغییرات' : 'Keep changes'}
                </button>
                <button
                  type="button"
                  data-testid="resolution-revert-btn"
                  onClick={revertResolutionChange}
                  className="px-3.5 py-1.5 rounded border border-current/25 hover:bg-black/10 font-medium cursor-pointer"
                >
                  {isFa ? 'بازگردانی' : 'Revert'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Xbox Game Bar / Performance FPS HUD (Alt + G) */}
      {gameBarOpen && (
        <div
          data-testid="game-bar-hud"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed top-12 right-4 w-[285px] max-w-[92vw] rounded-2xl bg-[#111827]/90 text-white border border-white/20 backdrop-blur-2xl shadow-2xl p-3.5 space-y-3 select-none"
          style={{ zIndex: Z_LAYERS.uac - 40 }}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" aria-hidden="true">
                <rect x="2" y="6" width="20" height="12" rx="4" />
                <path d="M7 12h4M9 10v4M15.5 11h.01M18 13h.01" />
              </svg>
              <div>
                <div className="text-xs font-bold leading-none">
                  {isFa ? 'نوار بازی و عملکرد (Alt+G)' : 'Game Bar · Performance'}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {isFa ? `طرح توان: ${settings.powerPlan}` : `Power: ${settings.powerPlan}`} · {cpuGhz} GHz
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGameBarOpen(false)}
              className="w-6 h-6 rounded-md hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
              aria-label={isFa ? 'بستن' : 'Close'}
            >
              ×
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">FPS</div>
              <div className="text-2xl font-mono font-bold text-emerald-400 leading-none">{fps}</div>
            </div>
            <svg width="160" height="36" viewBox="0 0 160 36" className="bg-black/40 rounded border border-white/10">
              <polyline
                fill="none"
                stroke="#34D399"
                strokeWidth="2"
                points={fpsHistory
                  .map((v, i) => {
                    const x = (i / (fpsHistory.length - 1)) * 156 + 2;
                    const y = 33 - (Math.min(120, v) / 120) * 28;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            </svg>
          </div>

          <div className="space-y-2 text-[11px]">
            {[
              { label: 'CPU', val: simCpuPct, color: 'bg-sky-400' },
              { label: 'GPU', val: simGpuPct, color: 'bg-violet-400' },
              { label: 'RAM', val: simRamPct, color: 'bg-amber-400' },
            ].map((bar) => (
              <div key={bar.label} className="space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-medium">{bar.label}</span>
                  <span className="font-mono text-white">{bar.val}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className={`h-full ${bar.color} transition-all duration-300`} style={{ width: `${bar.val}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1 border-t border-white/10 space-y-2 text-[11px]">
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-300">{isFa ? 'صدای اصلی' : 'Master Vol'}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.volMaster}
                onChange={(e) => update({ volMaster: Number(e.target.value) })}
                className="w-28 accent-sky-400 cursor-pointer"
              />
              <span className="font-mono w-7 text-end">{settings.volMaster}%</span>
            </label>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => update({ gameMode: !settings.gameMode })}
                className={`flex-1 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                  settings.gameMode
                    ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                {isFa ? `حالت بازی: ${settings.gameMode ? 'روشن' : 'خاموش'}` : `Game Mode: ${settings.gameMode ? 'ON' : 'OFF'}`}
              </button>
              <button
                type="button"
                onClick={() => update({ doNotDisturb: !settings.doNotDisturb })}
                className={`flex-1 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                  settings.doNotDisturb
                    ? 'bg-sky-500/25 border-sky-400/50 text-sky-200'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                {isFa ? `DND: ${settings.doNotDisturb ? 'روشن' : 'خاموش'}` : `DND: ${settings.doNotDisturb ? 'ON' : 'OFF'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Idle Screen Saver Fullscreen Canvas Overlay */}
      {saverActive && (
        <div
          data-testid="global-screensaver-overlay"
          className="fixed inset-0 bg-black cursor-none"
          style={{ zIndex: Z_LAYERS.screensaver }}
          onClick={() => {
            setSaverActive(false);
            lastActivityRef.current = Date.now();
            if (settings.screenSaverOnResumeLogon) {
              onLockScreen?.();
            }
          }}
        >
          <canvas ref={saverCanvasRef} className="w-full h-full block" />
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 text-[11px] text-white/50 font-mono pointer-events-none">
            {isFa
              ? 'برای خروج ماوس را حرکت دهید یا کلیدی را فشار دهید'
              : 'Move mouse or press any key to exit screensaver'}
          </div>
        </div>
      )}
    </>
  );
};
