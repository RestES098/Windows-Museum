/**
 * Phase 5D-2: Authentic `SkiFree 1991` (`ski32.exe`)
 * - 60fps HTML5 Canvas white snowfield with classic retro HUD (`Time | Dist | Style | Speed`)
 * - Sprites: skier (down/left/right/jump-flip/crashed), green pine trees, bare trees,
 *   stumps, moguls, rainbow jump ramps (+50 Style & air jump), wandering dogs, slalom flags
 * - Controls: Mouse pointer steering, Keyboard (ArrowLeft/ArrowRight/ArrowDown/Space/F/P/R),
 *   and Touch buttons (Left | TURBO | Right)
 * - Iconic `2000m` Abominable Snow Monster (Yeti) chase!
 *   Survive & escape past `2350m` with `F` Turbo Boost to record a Yeti Escape in `arcadeScoresStore`!
 * - Zero leaked requestAnimationFrame loops; zero Unicode emojis.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { Z_LAYERS } from '../../kernel/zLayers';
import {
  playArcadeSfx,
  recordSkiFreeRun,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

export const SKIFREE_OPEN_EVENT = 'wes:open-skifree';

export function openSkiFree(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SKIFREE_OPEN_EVENT));
}

type ObstacleKind = 'pine' | 'bare' | 'stump' | 'mogul' | 'ramp' | 'dog' | 'flag-red' | 'flag-blue';

interface Obstacle {
  x: number;
  y: number;
  kind: ObstacleKind;
  vx?: number;
  hit?: boolean;
}

interface SkiRunState {
  dist: number;
  style: number;
  elapsed: number;
  skierX: number;
  angle: number; // -2..2
  turbo: boolean;
  airTime: number;
  crashTimer: number;
  paused: boolean;
  gameOver: boolean;
  escapedYeti: boolean;
  yetiActive: boolean;
  yetiX: number;
  yetiY: number;
  yetiEatTimer: number;
  obstacles: Obstacle[];
  message: string;
}

function makeInitialRun(width: number): SkiRunState {
  const obstacles: Obstacle[] = [];
  for (let i = 0; i < 24; i++) {
    obstacles.push(spawnObstacle(width, 260 + i * 52));
  }
  return {
    dist: 0,
    style: 0,
    elapsed: 0,
    skierX: width / 2,
    angle: 0,
    turbo: false,
    airTime: 0,
    crashTimer: 0,
    paused: false,
    gameOver: false,
    escapedYeti: false,
    yetiActive: false,
    yetiX: width / 2 + 180,
    yetiY: 100,
    yetiEatTimer: 0,
    obstacles,
    message: '',
  };
}

function spawnObstacle(width: number, y: number): Obstacle {
  const r = Math.random();
  let kind: ObstacleKind = 'pine';
  if (r < 0.36) kind = 'pine';
  else if (r < 0.54) kind = 'bare';
  else if (r < 0.66) kind = 'stump';
  else if (r < 0.77) kind = 'mogul';
  else if (r < 0.86) kind = 'ramp';
  else if (r < 0.92) kind = 'dog';
  else if (r < 0.96) kind = 'flag-red';
  else kind = 'flag-blue';
  return {
    x: 24 + Math.random() * Math.max(200, width - 48),
    y,
    kind,
    vx: kind === 'dog' ? (Math.random() < 0.5 ? -1.4 : 1.4) : 0,
  };
}

function drawSkier(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  airTime: number,
  crashTimer: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (airTime > 0) {
    // Draw ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -Math.sin(Math.min(1, airTime / 0.85) * Math.PI) * 32);
    ctx.rotate((0.85 - airTime) * Math.PI * 2.2);
  }
  if (crashTimer > 0) {
    // Crashed skier sprite
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(12, 8);
    ctx.moveTo(-10, 10);
    ctx.lineTo(14, -4);
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-6, -4, 12, 9);
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(0, -7, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Skis
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-5 + angle * 2, -2);
  ctx.lineTo(-5 + angle * 7, 14);
  ctx.moveTo(5 + angle * 2, -2);
  ctx.lineTo(5 + angle * 7, 14);
  ctx.stroke();

  // Jacket & Scarf
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(-5, -10, 10, 12);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-6, -12, 12, 3);
  // Head
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(0, -16, 4, 0, Math.PI * 2);
  ctx.fill();
  // Hat
  ctx.fillStyle = '#1E3A8A';
  ctx.fillRect(-4, -21, 8, 4);
  // Poles
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-5, -7);
  ctx.lineTo(-12, 2);
  ctx.moveTo(5, -7);
  ctx.lineTo(12, 2);
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle): void {
  const { x, y, kind } = o;
  if (kind === 'pine') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(x - 3, y + 6, 6, 10);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(x, y - 24);
    ctx.lineTo(x - 14, y - 4);
    ctx.lineTo(x + 14, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x - 17, y + 8);
    ctx.lineTo(x + 17, y + 8);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'bare') {
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x, y - 22);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x - 11, y - 18);
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 11, y - 20);
    ctx.stroke();
  } else if (kind === 'stump') {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(x - 7, y - 4, 14, 10);
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mogul') {
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 3, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (kind === 'ramp') {
    const colors = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6'];
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(x - 18, y - 4 + i * 3, 36, 3);
    });
  } else if (kind === 'dog') {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(x - 8, y - 4, 15, 7);
    ctx.fillRect(x + (o.vx && o.vx < 0 ? -11 : 4), y - 8, 7, 6);
    ctx.fillStyle = '#111827';
    ctx.fillRect(x - 7, y + 3, 2, 4);
    ctx.fillRect(x + 4, y + 3, 2, 4);
  } else {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x, y - 16);
    ctx.stroke();
    ctx.fillStyle = kind === 'flag-red' ? '#DC2626' : '#2563EB';
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x + 14, y - 11);
    ctx.lineTo(x, y - 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawYeti(ctx: CanvasRenderingContext2D, x: number, y: number, tick: number): void {
  const wave = Math.sin(tick * 12) * 8;
  ctx.save();
  ctx.translate(x, y);
  // Legs
  ctx.fillStyle = '#6B7280';
  ctx.fillRect(-10, 12, 8, 16);
  ctx.fillRect(2, 12, 8, 16);
  // Torso
  ctx.fillStyle = '#9CA3AF';
  ctx.strokeStyle = '#1F2937';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-14, -14, 28, 28);
  ctx.strokeRect(-14, -14, 28, 28);
  // Flailing arms
  ctx.strokeStyle = '#6B7280';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-26, -18 + wave);
  ctx.moveTo(14, -6);
  ctx.lineTo(26, -18 - wave);
  ctx.stroke();
  // Head & Face
  ctx.fillStyle = '#9CA3AF';
  ctx.fillRect(-9, -27, 18, 14);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-5, -23, 3, 3);
  ctx.fillRect(2, -23, 3, 3);
  ctx.fillStyle = '#111827';
  ctx.fillRect(-5, -18, 10, 3);
  ctx.restore();
}

export const SkiFreeGameSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const runRef = useRef<SkiRunState>(makeInitialRun(compact ? 340 : 680));
  const [hud, setHud] = useState({
    time: 0,
    dist: 0,
    style: 0,
    speed: 0,
    turbo: false,
    paused: false,
    gameOver: false,
    yetiActive: false,
    message: '',
  });
  const [highScoresOpen, setHighScoresOpen] = useState(false);

  const resetRun = () => {
    const w = canvasRef.current?.width ?? (compact ? 340 : 680);
    runRef.current = makeInitialRun(w);
    setHud({
      time: 0,
      dist: 0,
      style: 0,
      speed: 0,
      turbo: false,
      paused: false,
      gameOver: false,
      yetiActive: false,
      message: '',
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === 'f' || e.key === 'F') {
        runRef.current.turbo = !runRef.current.turbo;
      }
      if (e.key === 'p' || e.key === 'P') {
        runRef.current.paused = !runRef.current.paused;
      }
      if (e.key === 'r' || e.key === 'R' || e.key === 'F2') {
        resetRun();
      }
      if (e.key === ' ' && runRef.current.airTime <= 0 && !runRef.current.gameOver) {
        e.preventDefault();
        runRef.current.airTime = 0.72;
        runRef.current.style += 20;
        playArcadeSfx('ski-jump');
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const st = runRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const skierY = Math.round(h * 0.36);

      if (!st.paused && !st.gameOver) {
        st.elapsed += dt;
        if (st.crashTimer > 0) {
          st.crashTimer = Math.max(0, st.crashTimer - dt);
        } else {
          if (keysRef.current.left) st.angle = Math.max(-2, st.angle - dt * 6);
          else if (keysRef.current.right) st.angle = Math.min(2, st.angle + dt * 6);
          else st.angle *= 0.88;

          if (st.airTime > 0) st.airTime = Math.max(0, st.airTime - dt);

          const baseSpeed = st.turbo ? 390 : 210;
          const vertSpeed = baseSpeed * (1 - Math.abs(st.angle) * 0.14);
          st.dist += vertSpeed * dt * 0.24;
          st.skierX = Math.max(20, Math.min(w - 20, st.skierX + st.angle * 155 * dt));

          // Scroll obstacles upward
          for (const o of st.obstacles) {
            o.y -= vertSpeed * dt;
            if (o.kind === 'dog' && o.vx) {
              o.x += o.vx;
              if (o.x < 24 || o.x > w - 24) o.vx *= -1;
            }
            if (o.y < -40) {
              const replacement = spawnObstacle(w, h + 30 + Math.random() * 140);
              o.x = replacement.x;
              o.y = replacement.y;
              o.kind = replacement.kind;
              o.vx = replacement.vx;
              o.hit = false;
            }

            // Collisions
            if (!o.hit && Math.abs(o.x - st.skierX) < 18 && Math.abs(o.y - skierY) < 14) {
              if (o.kind === 'ramp') {
                o.hit = true;
                st.airTime = 0.85;
                st.style += 50;
                playArcadeSfx('ski-jump');
              } else if (o.kind === 'flag-red' || o.kind === 'flag-blue') {
                o.hit = true;
                st.style += 25;
                playArcadeSfx('flag');
              } else if (st.airTime <= 0 && (o.kind === 'pine' || o.kind === 'bare' || o.kind === 'stump' || o.kind === 'dog')) {
                o.hit = true;
                st.crashTimer = 0.85;
                st.turbo = false;
                playArcadeSfx('ski-crash');
              }
            }
          }

          // Iconic 2000m Yeti Chase!
          if (st.dist >= 2000 && !st.yetiActive && !st.escapedYeti) {
            st.yetiActive = true;
            st.yetiX = st.skierX < w / 2 ? w - 40 : 40;
            st.yetiY = skierY - 40;
            st.message = 'YETI! PRESS F FOR TURBO!';
            playArcadeSfx('yeti');
          }

          if (st.yetiActive) {
            const dx = st.skierX - st.yetiX;
            const dy = skierY - st.yetiY;
            const d = Math.hypot(dx, dy) || 1;
            const yetiSpeed = 245;
            st.yetiX += (dx / d) * yetiSpeed * dt;
            st.yetiY += (dy / d) * (st.turbo ? yetiSpeed * 0.45 : yetiSpeed) * dt;

            if (st.turbo && st.dist >= 2350) {
              st.yetiActive = false;
              st.escapedYeti = true;
              st.style += 250;
              st.message = 'YETI ESCAPED! +250 STYLE!';
              recordSkiFreeRun(st.dist, st.style, true);
              playArcadeSfx('win');
            } else if (d < 20 && st.airTime <= 0) {
              st.gameOver = true;
              st.yetiEatTimer = 1;
              st.message = 'YETI GOT YOU! Tip: Press F for Turbo!';
              recordSkiFreeRun(st.dist, st.style, false);
              playArcadeSfx('yeti');
            }
          }
        }
      }

      // Draw crisp #FFFFFF snowfield
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      // Subtle snow grain lines
      ctx.fillStyle = '#CBD5E1';
      for (let i = 0; i < 16; i++) {
        const gx = ((i * 97 + st.skierX * 0.2) % w + w) % w;
        const gy = (((i * 83 - st.dist * 12) % h) + h) % h;
        ctx.fillRect(gx, gy, 3, 2);
      }

      for (const o of st.obstacles) {
        drawObstacle(ctx, o);
      }
      drawSkier(ctx, st.skierX, skierY, st.angle, st.airTime, st.crashTimer);
      if (st.yetiActive || st.gameOver) {
        drawYeti(ctx, st.yetiX, st.yetiY, st.elapsed);
      }

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        setHud({
          time: Math.floor(st.elapsed),
          dist: Math.floor(st.dist),
          style: st.style,
          speed: st.paused || st.gameOver ? 0 : st.turbo ? 120 : 62,
          turbo: st.turbo,
          paused: st.paused,
          gameOver: st.gameOver,
          yetiActive: st.yetiActive,
          message: st.message,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons === 0 && e.pointerType === 'mouse' && compact) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    const diff = relX - runRef.current.skierX;
    runRef.current.angle = Math.max(-2, Math.min(2, diff / 45));
  };

  return (
    <div data-testid="skifree-surface" className="flex-1 min-h-0 flex flex-col bg-[#ECE9D8] text-black text-xs select-none relative">
      {/* Menu Strip */}
      <div className="shrink-0 px-2 py-1 bg-[#C0C0C0] border-b border-[#808080] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={resetRun}
          className={`px-2.5 py-0.5 bg-[#DFDFDF] border border-[#404040] cursor-pointer font-semibold ${compact ? 'min-h-[38px]' : ''}`}
        >
          {isFa ? 'شروع مجدد' : 'New Run (R)'}
        </button>
        <button
          type="button"
          onClick={() => {
            runRef.current.turbo = !runRef.current.turbo;
          }}
          className={`px-2.5 py-0.5 border border-[#404040] cursor-pointer font-bold ${
            hud.turbo ? 'bg-amber-400 text-black' : 'bg-[#DFDFDF]'
          } ${compact ? 'min-h-[38px]' : ''}`}
        >
          {hud.turbo ? 'TURBO: ON (F)' : 'TURBO (F)'}
        </button>
        <button
          type="button"
          onClick={() => {
            runRef.current.paused = !runRef.current.paused;
          }}
          className={`px-2.5 py-0.5 bg-[#DFDFDF] border border-[#404040] cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}
        >
          {hud.paused ? (isFa ? 'ادامه' : 'Resume') : isFa ? 'توقف' : 'Pause'}
        </button>
        <button
          type="button"
          onClick={() => setHighScoresOpen(true)}
          className={`px-2.5 py-0.5 bg-[#DFDFDF] border border-[#404040] cursor-pointer ml-auto ${compact ? 'min-h-[38px]' : ''}`}
        >
          {isFa ? 'رکوردها' : 'High Scores'}
        </button>
      </div>

      {/* Snowfield Canvas + Retro Boxed Top-Right HUD */}
      <div className="flex-1 min-h-0 relative bg-white overflow-hidden">
        <canvas
          ref={canvasRef}
          width={compact ? 340 : 680}
          height={compact ? 360 : 440}
          onPointerMove={handlePointerMove}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Classic SkiFree 1991 Top-Right HUD Box */}
        <div
          dir="ltr"
          className="absolute top-2 right-2 bg-white border-2 border-black px-2 py-1 font-mono text-[10.5px] leading-snug shadow"
        >
          <div>Time: {hud.time}s</div>
          <div>Dist: {hud.dist}m</div>
          <div>Style: {hud.style}</div>
          <div>Speed: {hud.speed} m/s</div>
        </div>

        {hud.message && (
          <div className="absolute top-2 left-2 px-2.5 py-1 bg-rose-600 text-white font-mono text-[11px] font-bold border border-black shadow">
            {hud.message}
          </div>
        )}

        {hud.gameOver && (
          <div className="absolute inset-0 bg-black/35 flex items-center justify-center p-4">
            <div className="bg-white border-2 border-black p-4 shadow-2xl text-center space-y-2.5 max-w-xs">
              <div className="font-mono font-bold text-sm text-rose-700">
                {hud.message || 'RUN OVER'}
              </div>
              <div className="font-mono text-xs">
                Distance: {hud.dist}m · Style: {hud.style}
              </div>
              <button
                type="button"
                onClick={resetRun}
                className="px-4 py-1.5 bg-[#000080] text-white font-bold cursor-pointer"
              >
                {isFa ? 'بازی دوباره' : 'Ski Again'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch Controls Strip (always visible on compact, also usable on desktop) */}
      <div className="shrink-0 grid grid-cols-3 gap-1.5 p-2 bg-[#C0C0C0] border-t border-[#808080]">
        <button
          type="button"
          onPointerDown={() => {
            keysRef.current.left = true;
          }}
          onPointerUp={() => {
            keysRef.current.left = false;
          }}
          onPointerLeave={() => {
            keysRef.current.left = false;
          }}
          className="min-h-[44px] bg-[#DFDFDF] active:bg-white border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold text-sm cursor-pointer"
        >
          &lt; {isFa ? 'چپ' : 'LEFT'}
        </button>
        <button
          type="button"
          onClick={() => {
            runRef.current.turbo = !runRef.current.turbo;
          }}
          className={`min-h-[44px] font-bold text-xs cursor-pointer border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] ${
            hud.turbo ? 'bg-amber-400 text-black' : 'bg-[#DFDFDF] text-black'
          }`}
        >
          {hud.turbo ? 'TURBO ON' : 'TURBO (F)'}
        </button>
        <button
          type="button"
          onPointerDown={() => {
            keysRef.current.right = true;
          }}
          onPointerUp={() => {
            keysRef.current.right = false;
          }}
          onPointerLeave={() => {
            keysRef.current.right = false;
          }}
          className="min-h-[44px] bg-[#DFDFDF] active:bg-white border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold text-sm cursor-pointer"
        >
          {isFa ? 'راست' : 'RIGHT'} &gt;
        </button>
      </div>

      {highScoresOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-30"
          onPointerDown={() => setHighScoresOpen(false)}
        >
          <div
            className="w-72 bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3.5 space-y-2 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold">SkiFree 1991 — High Scores</div>
            <div className="bg-white border border-slate-400 p-2.5 font-mono text-[11px] space-y-1">
              <div>Best Distance: {scores.skifree.bestDistance}m</div>
              <div>Best Style Score: {scores.skifree.bestScore}</div>
              <div>Yeti Escapes: {scores.skifree.yetiEscapes}</div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHighScoresOpen(false)}
                className="px-4 py-1 bg-[#0067C0] text-white font-semibold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SkiFreeApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(SKIFREE_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(SKIFREE_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXp = era === 'xp';
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  return (
    <div
      data-testid="skifree-app"
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 28 }}
    >
      <div
        className={`pointer-events-auto flex flex-col w-[700px] max-w-[97vw] h-[560px] max-h-[88dvh] overflow-hidden shadow-2xl border ${
          isClassic
            ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
            : isXp
              ? 'bg-[#ECE9D8] border-2 border-[#0054E3] rounded-t-md'
              : isDark
                ? `bg-[#1F242D] border-white/15 ${isWin11 ? 'rounded-xl' : ''}`
                : `bg-white border-slate-300 ${isWin11 ? 'rounded-xl' : ''}`
        }`}
      >
        <div
          className="px-3 py-1.5 flex items-center justify-between shrink-0 select-none text-xs font-semibold"
          style={{
            background: isClassic
              ? '#000080'
              : isXp
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : isDark
                  ? '#181C23'
                  : '#E8EEF5',
            color: isClassic || isXp || isDark ? '#FFFFFF' : '#0F172A',
          }}
        >
          <span>{isFa ? 'اسکی کلاسیک ۱۹۹۱ (SkiFree)' : 'SkiFree (ski32.exe)'}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close SkiFree"
            className="w-6 h-6 flex items-center justify-center hover:bg-red-600 hover:text-white rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
        <SkiFreeGameSurface />
      </div>
    </div>
  );
};
