/**
 * Phase 5G-2C: Authentic Windows Vista `InkBall` (`InkBall.exe`) Physics Puzzle Game
 * - 60fps High-DPI Canvas engine with rolling glossy colored balls (`red`, `blue`, `green`, `gold`, `grey`),
 *   solid bumper blocks, spawners, and matching colored drain holes.
 * - Freehand mouse/touch drag draws crisp dark ink walls; colliding balls reflect off the segment
 *   normal and break/erase that ink segment cleanly (authentic InkBall rule!).
 * - 5 handcrafted escalating Vista boards + Pause/Restart + Clear Ink + persistent Best Score.
 * - Draggable/resizable Aero crystal-glass window in unified global z-stack (`useWindowDragResize`).
 * - Zero Unicode emojis — crisp inline SVGs & Canvas art only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import {
  playArcadeSfx,
  recordInkBallResult,
  useArcadeScores,
} from '../../system/arcadeScoresStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';

export const INKBALL_OPEN_EVENT = 'wes:open-inkball';

export function openInkBall(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(INKBALL_OPEN_EVENT));
}

type BallColor = 'red' | 'blue' | 'green' | 'gold' | 'grey';

const COLOR_STYLE: Record<BallColor, { fill: string; hi: string; ring: string }> = {
  red: { fill: '#DC2626', hi: '#FCA5A5', ring: '#7F1D1D' },
  blue: { fill: '#2563EB', hi: '#93C5FD', ring: '#1E3A8A' },
  green: { fill: '#16A34A', hi: '#86EFAC', ring: '#14532D' },
  gold: { fill: '#D97706', hi: '#FDE68A', ring: '#78350F' },
  grey: { fill: '#64748B', hi: '#E2E8F0', ring: '#1E293B' },
};

interface HoleDef {
  x: number;
  y: number;
  r: number;
  color: BallColor;
}

interface BlockDef {
  x: number;
  y: number;
  w: number;
  h: number;
  tint?: BallColor;
}

interface LevelDef {
  name: string;
  queue: BallColor[];
  spawn: { x: number; y: number; vx: number; vy: number };
  holes: HoleDef[];
  blocks: BlockDef[];
  speed: number;
}

const BOARD_W = 580;
const BOARD_H = 400;
const BALL_R = 13;

const LEVELS: LevelDef[] = [
  {
    name: '1 — Intro Crossroads',
    queue: ['blue', 'gold', 'blue', 'red'],
    spawn: { x: 290, y: 60, vx: 115, vy: 82 },
    holes: [
      { x: 90, y: 318, r: 22, color: 'blue' },
      { x: 490, y: 318, r: 22, color: 'gold' },
      { x: 490, y: 80, r: 22, color: 'red' },
      { x: 90, y: 80, r: 22, color: 'grey' },
    ],
    blocks: [
      { x: 255, y: 185, w: 70, h: 30 },
    ],
    speed: 1.0,
  },
  {
    name: '2 — Twin Tunnels',
    queue: ['green', 'red', 'blue', 'gold', 'green'],
    spawn: { x: 75, y: 200, vx: 132, vy: -95 },
    holes: [
      { x: 515, y: 78, r: 21, color: 'green' },
      { x: 515, y: 322, r: 21, color: 'red' },
      { x: 300, y: 200, r: 21, color: 'blue' },
      { x: 75, y: 332, r: 21, color: 'gold' },
    ],
    blocks: [
      { x: 190, y: 80, w: 28, h: 100 },
      { x: 190, y: 220, w: 28, h: 100 },
      { x: 382, y: 120, w: 28, h: 160 },
    ],
    speed: 1.1,
  },
  {
    name: '3 — Prism Gauntlet',
    queue: ['gold', 'blue', 'red', 'green', 'grey', 'blue'],
    spawn: { x: 290, y: 200, vx: 140, vy: 102 },
    holes: [
      { x: 76, y: 76, r: 21, color: 'gold' },
      { x: 504, y: 76, r: 21, color: 'blue' },
      { x: 76, y: 324, r: 21, color: 'red' },
      { x: 504, y: 324, r: 21, color: 'green' },
    ],
    blocks: [
      { x: 155, y: 140, w: 46, h: 28, tint: 'gold' },
      { x: 379, y: 140, w: 46, h: 28, tint: 'blue' },
      { x: 155, y: 232, w: 46, h: 28, tint: 'red' },
      { x: 379, y: 232, w: 46, h: 28, tint: 'green' },
    ],
    speed: 1.18,
  },
  {
    name: '4 — Corner Ricochet',
    queue: ['red', 'gold', 'green', 'blue', 'red', 'gold'],
    spawn: { x: 290, y: 54, vx: -145, vy: 112 },
    holes: [
      { x: 84, y: 332, r: 20, color: 'red' },
      { x: 222, y: 332, r: 20, color: 'gold' },
      { x: 358, y: 332, r: 20, color: 'green' },
      { x: 496, y: 332, r: 20, color: 'blue' },
    ],
    blocks: [
      { x: 130, y: 145, w: 80, h: 22 },
      { x: 370, y: 145, w: 80, h: 22 },
      { x: 266, y: 200, w: 48, h: 48 },
    ],
    speed: 1.25,
  },
  {
    name: '5 — Grand Master',
    queue: ['blue', 'red', 'green', 'gold', 'grey', 'red', 'blue'],
    spawn: { x: 64, y: 64, vx: 152, vy: 120 },
    holes: [
      { x: 516, y: 66, r: 20, color: 'blue' },
      { x: 516, y: 334, r: 20, color: 'red' },
      { x: 66, y: 334, r: 20, color: 'green' },
      { x: 290, y: 200, r: 20, color: 'gold' },
    ],
    blocks: [
      { x: 150, y: 95, w: 28, h: 90 },
      { x: 402, y: 95, w: 28, h: 90 },
      { x: 150, y: 225, w: 28, h: 90 },
      { x: 402, y: 225, w: 28, h: 90 },
      { x: 255, y: 74, w: 70, h: 22 },
      { x: 255, y: 304, w: 70, h: 22 },
    ],
    speed: 1.32,
  },
];

interface BallEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BallColor;
}

interface InkSegment {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const InkBallApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [open, setOpen] = useState(false);
  const [levelIdx, setLevelIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [ballsLeft, setBallsLeft] = useState(LEVELS[0].queue.length);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState<'playing' | 'levelup' | 'victory' | 'gameover'>('playing');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballsRef = useRef<BallEntity[]>([]);
  const segmentsRef = useRef<InkSegment[]>([]);
  const queueRef = useRef<BallColor[]>([]);
  const nextSpawnRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const drawingRef = useRef<{ active: boolean; lx: number; ly: number }>({ active: false, lx: 0, ly: 0 });
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const levelIdxRef = useRef(0);
  const pausedRef = useRef(false);
  const statusRef = useRef<'playing' | 'levelup' | 'victory' | 'gameover'>('playing');

  pausedRef.current = paused;
  statusRef.current = status;

  const win = useWindowDragResize({
    open,
    defaultWidth: 632,
    defaultHeight: 548,
    minWidth: 420,
    minHeight: 380,
  });

  const loadLevel = useCallback((idx: number, resetScore = false) => {
    const lv = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, idx))];
    levelIdxRef.current = idx;
    setLevelIdx(idx);
    if (resetScore) {
      scoreRef.current = 0;
      livesRef.current = 3;
      setScore(0);
      setLives(3);
    }
    queueRef.current = [...lv.queue];
    ballsRef.current = [];
    segmentsRef.current = [];
    nextSpawnRef.current = performance.now() + 350;
    setBallsLeft(lv.queue.length);
    setPaused(false);
    setStatus('playing');
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      loadLevel(0, true);
      win.bringToFront();
    };
    window.addEventListener(INKBALL_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(INKBALL_OPEN_EVENT, onOpen);
  }, [loadLevel, win.bringToFront]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTs = performance.now();

    const reflectFromSegment = (b: BallEntity, seg: InkSegment): boolean => {
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) return false;
      const t = Math.max(0, Math.min(1, ((b.x - seg.x1) * dx + (b.y - seg.y1) * dy) / lenSq));
      const cx = seg.x1 + t * dx;
      const cy = seg.y1 + t * dy;
      const distX = b.x - cx;
      const distY = b.y - cy;
      const dist = Math.hypot(distX, distY);
      if (dist > BALL_R + 3.2 || dist < 0.001) return false;

      const nx = distX / dist;
      const ny = distY / dist;
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) {
        b.vx -= 2 * dot * nx;
        b.vy -= 2 * dot * ny;
        b.x = cx + nx * (BALL_R + 4.2);
        b.y = cy + ny * (BALL_R + 4.2);
        playArcadeSfx('ink-bounce');
        return true;
      }
      return false;
    };

    const tick = (ts: number) => {
      const dt = Math.min(0.035, (ts - lastTs) / 1000);
      lastTs = ts;
      const lv = LEVELS[levelIdxRef.current];

      if (!pausedRef.current && statusRef.current === 'playing') {
        // Spawn balls on cadence
        if (queueRef.current.length > 0 && ballsRef.current.length < 2 && ts >= nextSpawnRef.current) {
          const nextColor = queueRef.current.shift()!;
          const jitter = (Math.random() - 0.5) * 32;
          ballsRef.current.push({
            id: nextIdRef.current++,
            x: lv.spawn.x,
            y: lv.spawn.y,
            vx: lv.spawn.vx * lv.speed + jitter,
            vy: lv.spawn.vy * lv.speed,
            color: nextColor,
          });
          nextSpawnRef.current = ts + 2900;
          setBallsLeft(queueRef.current.length + ballsRef.current.length);
        }

        // Integrate balls
        const alive: BallEntity[] = [];
        const brokenSegIds = new Set<number>();

        for (const b of ballsRef.current) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Arena walls
          if (b.x < BALL_R + 6) {
            b.x = BALL_R + 6;
            b.vx = Math.abs(b.vx);
            playArcadeSfx('ink-bounce');
          } else if (b.x > BOARD_W - BALL_R - 6) {
            b.x = BOARD_W - BALL_R - 6;
            b.vx = -Math.abs(b.vx);
            playArcadeSfx('ink-bounce');
          }
          if (b.y < BALL_R + 6) {
            b.y = BALL_R + 6;
            b.vy = Math.abs(b.vy);
            playArcadeSfx('ink-bounce');
          } else if (b.y > BOARD_H - BALL_R - 6) {
            b.y = BOARD_H - BALL_R - 6;
            b.vy = -Math.abs(b.vy);
            playArcadeSfx('ink-bounce');
          }

          // Solid blocks
          for (const blk of lv.blocks) {
            const cx = Math.max(blk.x, Math.min(b.x, blk.x + blk.w));
            const cy = Math.max(blk.y, Math.min(b.y, blk.y + blk.h));
            const dx = b.x - cx;
            const dy = b.y - cy;
            const dist = Math.hypot(dx, dy);
            if (dist < BALL_R && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;
              const dot = b.vx * nx + b.vy * ny;
              if (dot < 0) {
                b.vx -= 2 * dot * nx;
                b.vy -= 2 * dot * ny;
                b.x = cx + nx * (BALL_R + 0.8);
                b.y = cy + ny * (BALL_R + 0.8);
                playArcadeSfx('ink-bounce');
              }
            }
          }

          // Breaking ink segments
          for (const seg of segmentsRef.current) {
            if (brokenSegIds.has(seg.id)) continue;
            if (reflectFromSegment(b, seg)) {
              brokenSegIds.add(seg.id);
              break;
            }
          }

          // Check colored holes
          let sunk = false;
          for (const hole of lv.holes) {
            const dist = Math.hypot(b.x - hole.x, b.y - hole.y);
            if (dist < hole.r - 3) {
              const match = hole.color === b.color || hole.color === 'grey' || b.color === 'grey';
              if (match) {
                scoreRef.current += 100 + levelIdxRef.current * 25;
                setScore(scoreRef.current);
                playArcadeSfx('ink-sink');
              } else {
                livesRef.current -= 1;
                setLives(livesRef.current);
                playArcadeSfx('ink-fail');
                if (livesRef.current <= 0) {
                  statusRef.current = 'gameover';
                  setStatus('gameover');
                  recordInkBallResult(scoreRef.current, levelIdxRef.current + 1);
                }
              }
              sunk = true;
              break;
            }
          }

          if (!sunk) alive.push(b);
        }

        if (brokenSegIds.size > 0) {
          segmentsRef.current = segmentsRef.current.filter((s) => !brokenSegIds.has(s.id));
        }
        ballsRef.current = alive;
        const remaining = queueRef.current.length + ballsRef.current.length;
        setBallsLeft(remaining);

        if (statusRef.current === 'playing' && remaining === 0) {
          if (levelIdxRef.current + 1 < LEVELS.length) {
            scoreRef.current += 250;
            setScore(scoreRef.current);
            statusRef.current = 'levelup';
            setStatus('levelup');
            playArcadeSfx('win');
            recordInkBallResult(scoreRef.current, levelIdxRef.current + 2);
          } else {
            scoreRef.current += 500;
            setScore(scoreRef.current);
            statusRef.current = 'victory';
            setStatus('victory');
            playArcadeSfx('win');
            recordInkBallResult(scoreRef.current, LEVELS.length);
          }
        }
      }

      // Render Vista Glass-Tiled Board
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      const tile = 32;
      for (let y = 0; y < BOARD_H; y += tile) {
        for (let x = 0; x < BOARD_W; x += tile) {
          const alt = ((x / tile) + (y / tile)) % 2 === 0;
          ctx.fillStyle = alt ? '#E2E8F0' : '#D4DEE9';
          ctx.fillRect(x, y, tile, tile);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
        }
      }

      // Outer metallic Vista frame
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, BOARD_W - 10, BOARD_H - 10);

      // Spawner pad
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(lv.spawn.x, lv.spawn.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Drain holes
      for (const h of lv.holes) {
        const cs = COLOR_STYLE[h.color];
        ctx.fillStyle = cs.ring;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r + 4, 0, Math.PI * 2);
        ctx.fill();
        const grad = ctx.createRadialGradient(h.x - 4, h.y - 4, 2, h.x, h.y, h.r);
        grad.addColorStop(0, cs.fill);
        grad.addColorStop(0.65, '#0F172A');
        grad.addColorStop(1, '#020617');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cs.hi;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      // Solid raised bumper blocks
      for (const blk of lv.blocks) {
        ctx.fillStyle = 'rgba(15,23,42,0.22)';
        ctx.fillRect(blk.x + 3, blk.y + 4, blk.w, blk.h);
        const bg = ctx.createLinearGradient(blk.x, blk.y, blk.x, blk.y + blk.h);
        if (blk.tint) {
          bg.addColorStop(0, COLOR_STYLE[blk.tint].hi);
          bg.addColorStop(1, COLOR_STYLE[blk.tint].fill);
        } else {
          bg.addColorStop(0, '#94A3B8');
          bg.addColorStop(1, '#475569');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(blk.x, blk.y, blk.w, blk.h);
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(blk.x, blk.y, blk.w, blk.h);
      }

      // Freehand dark ink bounce walls
      ctx.lineCap = 'round';
      for (const seg of segmentsRef.current) {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1 - 1);
        ctx.lineTo(seg.x2, seg.y2 - 1);
        ctx.stroke();
      }

      // Rolling glossy Vista spheres
      for (const b of ballsRef.current) {
        const cs = COLOR_STYLE[b.color];
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(b.x + 3, b.y + 5, BALL_R, BALL_R * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createRadialGradient(b.x - 4, b.y - 5, 2, b.x, b.y, BALL_R);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.28, cs.hi);
        g.addColorStop(0.75, cs.fill);
        g.addColorStop(1, cs.ring);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  const toBoard = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * BOARD_W,
      y: ((e.clientY - r.top) / r.height) * BOARD_H,
    };
  };

  return (
    <div
      data-testid="inkball-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className="flex flex-col rounded-xl overflow-hidden shadow-2xl border border-sky-200/80 bg-[#0A2540]/92 backdrop-blur-xl ring-1 ring-white/30 text-white select-none"
    >
      {/* Aero Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="h-9 px-3 flex items-center justify-between gap-2 shrink-0 cursor-move border-b border-white/25"
        style={{
          background: 'linear-gradient(180deg, rgba(125,211,252,0.52) 0%, rgba(14,116,144,0.55) 55%, rgba(15,23,42,0.88) 100%)',
        }}
      >
        <div className="flex items-center gap-2 text-xs font-bold">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="5.2" cy="5.5" r="3.4" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
            <circle cx="11.2" cy="9.5" r="3.4" fill="#FACC15" stroke="#FFFFFF" strokeWidth="0.9" />
            <path d="M2 12.5 Q8 15 14.5 5" fill="none" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
          </svg>
          <span>{isFa ? 'اینک‌بال ویستا (InkBall)' : 'InkBall — Windows Vista'}</span>
        </div>
        <div className="flex items-center gap-1" data-no-drag="true">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close InkBall"
            className="w-8 h-5 rounded bg-gradient-to-b from-rose-400 to-rose-700 hover:brightness-110 border border-white/40 flex items-center justify-center cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 12 12" stroke="#FFFFFF" strokeWidth="1.9">
              <path d="M2 2l8 8M10 2L2 10" />
            </svg>
          </button>
        </div>
      </div>

      {/* HUD */}
      <div className="px-3 py-1.5 bg-[#0F172A]/85 border-b border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shrink-0">
        <div className="flex items-center gap-3">
          <span>LVL: {levelIdx + 1}/5</span>
          <span className="text-sky-300 font-bold">SCORE: {score}</span>
          <span className="text-amber-300">BEST: {scores.inkball.bestScore}</span>
          <span className="text-rose-300">LIVES: {lives}</span>
          <span className="text-emerald-300">LEFT: {ballsLeft}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              segmentsRef.current = [];
            }}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            {isFa ? 'پاک کردن خط' : 'Clear Ink'}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            {paused ? (isFa ? 'ادامه' : 'Resume') : isFa ? 'مکث' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={() => loadLevel(0, true)}
            className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 cursor-pointer font-semibold"
          >
            {isFa ? 'جدید' : 'New'}
          </button>
        </div>
      </div>

      {/* Canvas Arena */}
      <div className="flex-1 min-h-0 p-2.5 flex items-center justify-center relative bg-slate-900/60">
        <canvas
          ref={canvasRef}
          width={BOARD_W}
          height={BOARD_H}
          onPointerDown={(e) => {
            if (status !== 'playing' || paused) return;
            const pt = toBoard(e);
            drawingRef.current = { active: true, lx: pt.x, ly: pt.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current.active) return;
            const pt = toBoard(e);
            const dist = Math.hypot(pt.x - drawingRef.current.lx, pt.y - drawingRef.current.ly);
            if (dist >= 10) {
              segmentsRef.current.push({
                id: nextIdRef.current++,
                x1: drawingRef.current.lx,
                y1: drawingRef.current.ly,
                x2: pt.x,
                y2: pt.y,
              });
              if (segmentsRef.current.length > 90) segmentsRef.current.shift();
              drawingRef.current.lx = pt.x;
              drawingRef.current.ly = pt.y;
            }
          }}
          onPointerUp={() => {
            drawingRef.current.active = false;
          }}
          onPointerCancel={() => {
            drawingRef.current.active = false;
          }}
          className="w-full h-full object-contain rounded-lg shadow-inner cursor-crosshair touch-none"
        />

        {status !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <div className="text-lg font-bold text-sky-200">
              {status === 'levelup'
                ? `Level ${levelIdx + 1} Complete!`
                : status === 'victory'
                  ? 'Grand Master Victory!'
                  : 'Game Over'}
            </div>
            <div className="text-xs font-mono text-amber-200">Score: {score}</div>
            <button
              type="button"
              onClick={() => {
                if (status === 'levelup') loadLevel(levelIdx + 1, false);
                else loadLevel(0, true);
              }}
              className="px-4 py-1.5 rounded-md bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs cursor-pointer shadow"
            >
              {status === 'levelup' ? 'Next Level' : 'Play Again'}
            </button>
          </div>
        )}
      </div>

      <div className="px-3 py-1 bg-[#0F172A]/85 border-t border-white/10 text-[10.5px] text-sky-100/80 flex items-center justify-between shrink-0 pe-5">
        <span>{LEVELS[levelIdx].name}</span>
        <span>{isFa ? 'خط بکشید تا توپ‌ها وارد حفره هم‌رنگ شوند!' : 'Draw ink lines to bounce balls into matching holes!'}</span>
      </div>

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light />}
    </div>
  );
};
