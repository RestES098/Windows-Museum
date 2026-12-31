/**
 * Phase 5F-2B-Ultra: 60fps Live 3D Aero Crystal Prism WEI Benchmark Canvas
 * - High-DPI HTML5 Canvas (dpr <= 2) with guaranteed cancelAnimationFrame cleanup.
 * - Real 3D software-projected rotating Aero Crystal Octahedron + specular particles.
 * - Live measured FPS counter across 5 authentic WEI stages.
 * - Drives Win 7 Superbar glowing green progress bar live while running!
 * - Zero Unicode emojis or dingbats.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRealismStore } from './realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { logOsEvent } from '../system/osEventLogStore';
import { getLiveAudioMix, setTaskbarProgress } from '../system/systemSettingsStore';

export const WEI_BENCHMARK_OPEN_EVENT = 'wes:open-wei-benchmark';

export function openWeiBenchmark(targetEra?: 'vista' | '7'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(WEI_BENCHMARK_OPEN_EVENT, { detail: targetEra }));
}

const STAGES = [
  'Assessing CPU (Calculations per second)',
  'Assessing Memory (Operations per second)',
  'Assessing Desktop performance for Windows Aero',
  'Assessing 3D business and gaming graphics',
  'Assessing Primary hard disk transfer rate',
];

function playWeiDoneChime(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled || mix.master <= 0 || mix.system <= 0) return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.0001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.06 * mix.master * mix.system, now + i * 0.06 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.35);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.38);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 900);
  } catch {
    /* ignore */
  }
}

export const WeiBenchmarkModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'vista' | '7'>('7');
  const [progress, setProgress] = useState(0);
  const [fps, setFps] = useState(60);
  const [done, setDone] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<'vista' | '7' | undefined>).detail;
      setMode(detail === 'vista' || detail === '7' ? detail : era === 'vista' ? 'vista' : '7');
      setProgress(0);
      progressRef.current = 0;
      setDone(false);
      setOpen(true);
    };
    window.addEventListener(WEI_BENCHMARK_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(WEI_BENCHMARK_OPEN_EVENT, onOpen);
  }, [era]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTaskbarProgress(null);
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  // 60fps 3D Software-Projected Aero Crystal Prism Loop
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 520;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const vertices = [
      [0, -1.25, 0],
      [1, 0, 0],
      [0, 0, 1],
      [-1, 0, 0],
      [0, 0, -1],
      [0, 1.25, 0],
    ];
    const faces = [
      [0, 1, 2],
      [0, 2, 3],
      [0, 3, 4],
      [0, 4, 1],
      [5, 2, 1],
      [5, 3, 2],
      [5, 4, 3],
      [5, 1, 4],
    ];
    const particles = Array.from({ length: 28 }, (_, i) => ({
      angle: (i / 28) * Math.PI * 2,
      radius: 78 + (i % 5) * 14,
      speed: 0.4 + (i % 4) * 0.18,
      yOff: ((i % 7) - 3) * 16,
    }));

    const startTime = performance.now();
    const totalDurationMs = 5500;
    let lastFrame = startTime;
    let frames = 0;
    let fpsTimer = startTime;
    let rafId = 0;
    let completed = false;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / totalDurationMs) * 100);
      progressRef.current = pct;
      setProgress(Math.round(pct));
      setTaskbarProgress({ appId: 'controlpanel', percent: Math.round(pct), state: 'normal' });

      frames++;
      if (now - fpsTimer >= 280) {
        const measured = Math.min(144, Math.max(24, Math.round((frames * 1000) / Math.max(1, now - fpsTimer))));
        setFps(measured);
        frames = 0;
        fpsTimer = now;
      }

      const dt = (now - startTime) * 0.0012;
      lastFrame = now;
      void lastFrame;

      // Background gradient
      const bg = ctx.createRadialGradient(width / 2, height / 2, 16, width / 2, height / 2, 260);
      if (mode === 'vista') {
        bg.addColorStop(0, '#0F766E');
        bg.addColorStop(0.55, '#072C31');
        bg.addColorStop(1, '#020C10');
      } else {
        bg.addColorStop(0, '#0369A1');
        bg.addColorStop(0.55, '#0C2B54');
        bg.addColorStop(1, '#030C1C');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Floor perspective grid
      ctx.strokeStyle = mode === 'vista' ? 'rgba(45, 212, 191, 0.22)' : 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = -5; gx <= 5; gx++) {
        ctx.beginPath();
        ctx.moveTo(width / 2 + gx * 28, height * 0.68);
        ctx.lineTo(width / 2 + gx * 68, height);
        ctx.stroke();
      }

      // Orbiting particles
      for (const p of particles) {
        const px = width / 2 + Math.cos(p.angle + dt * p.speed) * p.radius;
        const pz = Math.sin(p.angle + dt * p.speed);
        const py = height / 2 + p.yOff + pz * 14;
        ctx.fillStyle = mode === 'vista' ? `rgba(153, 246, 228, ${0.25 + (pz + 1) * 0.35})` : `rgba(186, 230, 253, ${0.25 + (pz + 1) * 0.35})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + (pz + 1) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotate & project 3D crystal prism
      const cosY = Math.cos(dt * 1.15);
      const sinY = Math.sin(dt * 1.15);
      const cosX = Math.cos(dt * 0.65);
      const sinX = Math.sin(dt * 0.65);
      const projected = vertices.map(([vx, vy, vz]) => {
        const rx = vx * cosY - vz * sinY;
        const rz = vx * sinY + vz * cosY;
        const ry = vy * cosX - rz * sinX;
        const rz2 = vy * sinX + rz * cosX;
        const scale = 210 / (3.4 + rz2);
        return { x: width / 2 + rx * scale, y: height / 2 + ry * scale - 6, z: rz2 };
      });

      const sortedFaces = faces
        .map((f) => ({
          f,
          depth: (projected[f[0]].z + projected[f[1]].z + projected[f[2]].z) / 3,
        }))
        .sort((a, b) => b.depth - a.depth);

      for (let i = 0; i < sortedFaces.length; i++) {
        const { f, depth } = sortedFaces[i];
        const a = projected[f[0]];
        const b = projected[f[1]];
        const c = projected[f[2]];
        const alpha = Math.max(0.18, Math.min(0.72, 0.52 - depth * 0.2));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.closePath();
        if (pct > 25) {
          ctx.fillStyle =
            mode === 'vista'
              ? i % 2 === 0
                ? `rgba(45, 212, 191, ${alpha})`
                : `rgba(14, 165, 233, ${alpha})`
              : i % 2 === 0
                ? `rgba(56, 189, 248, ${alpha})`
                : `rgba(99, 102, 241, ${alpha})`;
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      if (pct >= 100 && !completed) {
        completed = true;
        setDone(true);
        setTaskbarProgress(null);
        playWeiDoneChime(muted === 1);
        logOsEvent({
          log: 'Application',
          level: 'Information',
          eventId: 1004,
          source: 'WinSAT Assessment',
          message: `Windows Experience Index completed: Base Score ${mode === 'vista' ? '5.9' : '7.9'}.`,
          era: mode,
        });
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      setTaskbarProgress(null);
    };
  }, [open, mode, muted]);

  if (!open || typeof document === 'undefined') return null;

  const isVista = mode === 'vista';
  const stageIdx = Math.min(STAGES.length - 1, Math.floor((progress / 100) * STAGES.length));
  const scores = isVista
    ? [
        ['Processor', '5.9'],
        ['Memory (RAM)', '5.9'],
        ['Aero Graphics', '5.9'],
        ['3D Gaming', '5.9'],
        ['Primary Disk', '5.9'],
      ]
    : [
        ['Processor', '7.9'],
        ['Memory (RAM)', '7.9'],
        ['Aero Graphics', '7.9'],
        ['3D Gaming', '7.9'],
        ['Primary Disk', '7.9'],
      ];

  const modal = (
    <div
      data-testid="wei-benchmark-modal"
      className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      style={{ zIndex: Z_LAYERS.dock + 58, fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="w-[560px] max-w-[96vw] rounded-xl overflow-hidden shadow-2xl border border-white/65 bg-slate-950 text-white"
      >
        <div
          className="px-4 py-2 flex items-center justify-between text-xs font-bold"
          style={{
            background: isVista
              ? 'linear-gradient(180deg, #0F766E 0%, #07332D 100%)'
              : 'linear-gradient(180deg, #38BDF8 0%, #0284C7 60%, #0369A1 100%)',
          }}
        >
          <span>{isVista ? 'Windows Experience Index — Vista Assessment' : 'Windows Experience Index — Win 7 WinSAT'}</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => {
              setTaskbarProgress(null);
              setOpen(false);
            }}
            className="w-6 h-5 rounded bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="relative rounded-lg overflow-hidden border border-white/25">
            <canvas ref={canvasRef} className="w-full h-[220px] block" />
            <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 font-mono text-[10.5px] text-teal-200 border border-white/20">
              {fps} FPS · 3D Aero Prism
            </div>
            {done && (
              <div className="absolute top-2 right-2 px-2.5 py-0.5 rounded bg-emerald-600/90 text-white font-bold text-[11px] border border-emerald-200">
                Base Score: {isVista ? '5.9' : '7.9'}
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-sky-100">{done ? 'Assessment Complete!' : STAGES[stageIdx]}</span>
              <span className="font-mono font-bold text-teal-300">{progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden border border-white/15">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${progress}%`,
                  background: isVista
                    ? 'linear-gradient(90deg, #14B8A6, #5EEAD4)'
                    : 'linear-gradient(90deg, #0284C7, #38BDF8, #4ADE80)',
                }}
              />
            </div>
          </div>

          {done && (
            <div className="grid grid-cols-5 gap-2 pt-1 text-center">
              {scores.map(([label, val]) => (
                <div key={label} className="p-2 rounded-lg bg-white/10 border border-white/20">
                  <div className="text-[9.5px] text-slate-300 truncate">{label}</div>
                  <div className="text-base font-extrabold text-teal-300">{val}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/15 flex justify-end gap-2 bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setTaskbarProgress(null);
              setOpen(false);
            }}
            className="px-4 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
          >
            {done ? 'Close' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
};
