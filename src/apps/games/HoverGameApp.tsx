/**
 * Phase 5G-2B: Authentic `Hover! 1995` (Windows 95 CD-ROM Classic — `F:\FUNSTUFF\HOVER.EXE`)
 * - 60fps HTML5 Canvas pseudo-3D raycasted perspective arena with checkered marble/brick walls,
 *   distance fog shading, rear-view mirror HUD, mini-radar map, 3 Blue Flags to capture,
 *   3 Red Flags defended from patrolling AI Drone hovercrafts, bounce walls & jump-boost pads!
 * - Smooth WASD / Arrow steering + touch controls for mobile/compact screens
 * - Mute-safe Web Audio SFX + persistent High Score via `arcadeScoresStore.ts`
 * - Zero Unicode emojis — crisp inline SVGs & Canvas artwork only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useWindowDragResize } from '../../system/windowStackStore';
import {
  playArcadeSfx,
  recordHoverWin,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

export const HOVER_OPEN_EVENT = 'wes:open-hover-game';

export function openHoverGame(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(HOVER_OPEN_EVENT));
}

// 12x12 arena grid: 1 = brick wall, 2 = marble pillar, 3 = boost pad, 0 = floor
const MAP: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 2, 0, 0, 0, 3, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 1],
  [1, 0, 0, 0, 3, 0, 0, 0, 0, 2, 0, 1],
  [1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 2, 0, 0, 0, 1, 0, 0, 3, 0, 0, 1],
  [1, 0, 0, 3, 0, 0, 0, 1, 0, 0, 2, 1],
  [1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 0, 2, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1],
  [1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const MAP_SIZE = MAP.length;

interface FlagEntity {
  id: string;
  x: number;
  y: number;
  team: 'blue' | 'red';
  taken: boolean;
}

interface DroneEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function makeInitialFlags(): FlagEntity[] {
  return [
    { id: 'b1', x: 9.5, y: 2.5, team: 'blue', taken: false },
    { id: 'b2', x: 2.5, y: 9.5, team: 'blue', taken: false },
    { id: 'b3', x: 9.5, y: 9.5, team: 'blue', taken: false },
    { id: 'r1', x: 1.8, y: 4.5, team: 'red', taken: false },
    { id: 'r2', x: 6.5, y: 1.8, team: 'red', taken: false },
    { id: 'r3', x: 6.5, y: 10.2, team: 'red', taken: false },
  ];
}

function isWall(gx: number, gy: number): boolean {
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  if (ix < 0 || iy < 0 || ix >= MAP_SIZE || iy >= MAP_SIZE) return true;
  return MAP[iy][ix] === 1 || MAP[iy][ix] === 2;
}

export const HoverGameApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [open, setOpen] = useState(false);
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [blueLeft, setBlueLeft] = useState(3);
  const [redLeft, setRedLeft] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [speedKph, setSpeedKph] = useState(0);
  const [score, setScore] = useState(0);
  const [boostFlash, setBoostFlash] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const stateRef = useRef({
    px: 1.6,
    py: 1.6,
    angle: 0.45,
    vx: 0,
    vy: 0,
    flags: makeInitialFlags(),
    drones: [
      { x: 8.5, y: 5.5, vx: 0.018, vy: 0.013 },
      { x: 4.5, y: 8.5, vx: -0.015, vy: 0.016 },
    ] as DroneEntity[],
    startedAt: 0,
    score: 0,
    ended: false,
    lastBumpAt: 0,
  });

  const resetGame = () => {
    stateRef.current = {
      px: 1.6,
      py: 1.6,
      angle: 0.45,
      vx: 0,
      vy: 0,
      flags: makeInitialFlags(),
      drones: [
        { x: 8.5, y: 5.5, vx: 0.018, vy: 0.013 },
        { x: 4.5, y: 8.5, vx: -0.015, vy: 0.016 },
      ],
      startedAt: performance.now(),
      score: 0,
      ended: false,
      lastBumpAt: 0,
    };
    setBlueLeft(3);
    setRedLeft(3);
    setElapsed(0);
    setScore(0);
    setSpeedKph(0);
    setGameState('playing');
  };

  const win = useWindowDragResize({
    open,
    defaultWidth: 620,
    defaultHeight: 468,
    minWidth: 360,
    minHeight: 320,
  });

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      resetGame();
      win.bringToFront();
    };
    window.addEventListener(HOVER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(HOVER_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      keysRef.current = {};
    };
  }, [open]);

  // 60fps Pseudo-3D Raycasted Perspective Loop + Rear-View Mirror + Mini-Radar
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTs = performance.now();

    const renderView = (
      x0: number,
      y0: number,
      vw: number,
      vh: number,
      camAngle: number,
      isMirror: boolean,
    ) => {
      const st = stateRef.current;
      const fov = isMirror ? 1.25 : 1.05;
      const cols = isMirror ? 64 : 150;
      const colW = vw / cols;
      const zBuf: number[] = new Array(cols).fill(999);

      // Sky & checkered floor bands
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, vw, vh);
      ctx.clip();

      const skyGrad = ctx.createLinearGradient(0, y0, 0, y0 + vh / 2);
      skyGrad.addColorStop(0, '#0F172A');
      skyGrad.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(x0, y0, vw, vh / 2);

      const floorGrad = ctx.createLinearGradient(0, y0 + vh / 2, 0, y0 + vh);
      floorGrad.addColorStop(0, '#1E293B');
      floorGrad.addColorStop(1, '#334155');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(x0, y0 + vh / 2, vw, vh / 2);

      // Subtle floor distance stripes
      for (let s = 1; s < 7; s++) {
        const sy = y0 + vh / 2 + (s * s * vh) / 95;
        ctx.fillStyle = s % 2 === 0 ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.18)';
        ctx.fillRect(x0, sy, vw, Math.max(2, s * 1.8));
      }

      // Raycast walls
      for (let i = 0; i < cols; i++) {
        const u = i / cols - 0.5;
        const rayAngle = camAngle + (isMirror ? -u * fov : u * fov);
        const rdx = Math.cos(rayAngle);
        const rdy = Math.sin(rayAngle);

        let dist = 0.05;
        let hitType = 0;
        let hitX = 0;
        let hitY = 0;
        while (dist < 14) {
          const tx = st.px + rdx * dist;
          const ty = st.py + rdy * dist;
          const ix = Math.floor(tx);
          const iy = Math.floor(ty);
          if (ix < 0 || iy < 0 || ix >= MAP_SIZE || iy >= MAP_SIZE) {
            hitType = 1;
            break;
          }
          const cell = MAP[iy][ix];
          if (cell === 1 || cell === 2) {
            hitType = cell;
            hitX = tx;
            hitY = ty;
            break;
          }
          dist += 0.045;
        }
        const corr = dist * Math.cos(rayAngle - camAngle);
        zBuf[i] = Math.max(0.2, corr);
        const wallH = Math.min(vh * 1.4, (vh * 0.92) / zBuf[i]);
        const shade = Math.max(0.18, 1 - zBuf[i] / 12);
        const texStripe = Math.floor((hitX + hitY) * 4) % 2 === 0;
        if (hitType === 1) {
          ctx.fillStyle = texStripe
            ? `rgba(${Math.round(190 * shade)}, ${Math.round(78 * shade)}, ${Math.round(58 * shade)}, 1)`
            : `rgba(${Math.round(145 * shade)}, ${Math.round(58 * shade)}, ${Math.round(48 * shade)}, 1)`;
        } else {
          ctx.fillStyle = texStripe
            ? `rgba(${Math.round(195 * shade)}, ${Math.round(215 * shade)}, ${Math.round(235 * shade)}, 1)`
            : `rgba(${Math.round(125 * shade)}, ${Math.round(150 * shade)}, ${Math.round(180 * shade)}, 1)`;
        }
        ctx.fillRect(x0 + i * colW, y0 + (vh - wallH) / 2, colW + 0.8, wallH);
      }

      // Sprite projection helper (Flags + Drones)
      const sprites: Array<{ x: number; y: number; kind: 'blue' | 'red' | 'drone' }> = [];
      for (const f of st.flags) {
        if (!f.taken) sprites.push({ x: f.x, y: f.y, kind: f.team });
      }
      for (const d of st.drones) {
        sprites.push({ x: d.x, y: d.y, kind: 'drone' });
      }
      sprites.sort((a, b) => {
        const da = (a.x - st.px) ** 2 + (a.y - st.py) ** 2;
        const db = (b.x - st.px) ** 2 + (b.y - st.py) ** 2;
        return db - da;
      });

      for (const sp of sprites) {
        const dx = sp.x - st.px;
        const dy = sp.y - st.py;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.2 || dist > 12) continue;
        let rel = Math.atan2(dy, dx) - camAngle;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        if (Math.abs(rel) > fov * 0.65) continue;

        const screenRatio = (isMirror ? -rel : rel) / fov + 0.5;
        const colIdx = Math.floor(screenRatio * cols);
        if (colIdx >= 0 && colIdx < cols && dist > zBuf[colIdx] + 0.15) continue;

        const sx = x0 + screenRatio * vw;
        const size = Math.min(vh * 0.72, (vh * 0.62) / dist);
        const sy = y0 + vh / 2;

        if (sp.kind === 'drone') {
          ctx.fillStyle = '#B91C1C';
          ctx.beginPath();
          ctx.ellipse(sx, sy + size * 0.16, size * 0.36, size * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.ellipse(sx, sy + size * 0.06, size * 0.2, size * 0.12, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = Math.max(1.5, size * 0.04);
          ctx.beginPath();
          ctx.moveTo(sx, sy + size * 0.42);
          ctx.lineTo(sx, sy - size * 0.36);
          ctx.stroke();
          ctx.fillStyle = sp.kind === 'blue' ? '#38BDF8' : '#EF4444';
          ctx.beginPath();
          ctx.moveTo(sx, sy - size * 0.36);
          ctx.lineTo(sx + size * 0.32, sy - size * 0.2);
          ctx.lineTo(sx, sy - size * 0.04);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;

      if (!st.ended) {
        const k = keysRef.current;
        const turnSpeed = 2.65;
        if (k.arrowleft || k.a) st.angle -= turnSpeed * dt;
        if (k.arrowright || k.d) st.angle += turnSpeed * dt;

        const accel = 4.2;
        if (k.arrowup || k.w) {
          st.vx += Math.cos(st.angle) * accel * dt;
          st.vy += Math.sin(st.angle) * accel * dt;
        }
        if (k.arrowdown || k.s) {
          st.vx -= Math.cos(st.angle) * accel * 0.72 * dt;
          st.vy -= Math.sin(st.angle) * accel * 0.72 * dt;
        }

        // Hovercraft inertia & bounce walls
        const friction = Math.pow(0.24, dt);
        st.vx *= friction;
        st.vy *= friction;

        const nx = st.px + st.vx * dt * 1.45;
        const ny = st.py + st.vy * dt * 1.45;
        if (!isWall(nx, st.py)) st.px = nx;
        else {
          st.vx = -st.vx * 0.65;
          if (now - st.lastBumpAt > 240) {
            playArcadeSfx('hover-bump');
            st.lastBumpAt = now;
          }
        }
        if (!isWall(st.px, ny)) st.py = ny;
        else {
          st.vy = -st.vy * 0.65;
          if (now - st.lastBumpAt > 240) {
            playArcadeSfx('hover-bump');
            st.lastBumpAt = now;
          }
        }

        // Boost pad check
        if (MAP[Math.floor(st.py)]?.[Math.floor(st.px)] === 3) {
          st.vx += Math.cos(st.angle) * 2.4 * dt;
          st.vy += Math.sin(st.angle) * 2.4 * dt;
          setBoostFlash(true);
        } else {
          setBoostFlash(false);
        }

        // AI Drones patrol & chase nearby Red flags
        for (const d of st.drones) {
          const rx = d.x + d.vx * dt * 60;
          const ry = d.y + d.vy * dt * 60;
          if (isWall(rx, d.y)) d.vx = -d.vx;
          else d.x = rx;
          if (isWall(d.x, ry)) d.vy = -d.vy;
          else d.y = ry;

          for (const f of st.flags) {
            if (!f.taken && f.team === 'red' && Math.hypot(d.x - f.x, d.y - f.y) < 0.68) {
              f.taken = true;
              playArcadeSfx('hover-bump');
            }
          }
        }

        // Player captures Blue flags
        for (const f of st.flags) {
          if (!f.taken && f.team === 'blue' && Math.hypot(st.px - f.x, st.py - f.y) < 0.72) {
            f.taken = true;
            st.score += 500;
            playArcadeSfx('hover-flag');
          }
        }

        const bLeft = st.flags.filter((f) => f.team === 'blue' && !f.taken).length;
        const rLeft = st.flags.filter((f) => f.team === 'red' && !f.taken).length;
        const sec = Math.floor((now - st.startedAt) / 1000);
        setBlueLeft(bLeft);
        setRedLeft(rLeft);
        setElapsed(sec);
        setSpeedKph(Math.round(Math.hypot(st.vx, st.vy) * 42));
        setScore(st.score + bLeft * 0);

        if (bLeft === 0) {
          st.ended = true;
          const finalScore = Math.max(500, 3000 - sec * 25 + rLeft * 400);
          st.score = finalScore;
          setScore(finalScore);
          setGameState('won');
          playArcadeSfx('win');
          recordHoverWin(finalScore, sec);
        } else if (rLeft === 0) {
          st.ended = true;
          setGameState('lost');
          playArcadeSfx('boom');
        }
      }

      // Draw Main Pseudo-3D Viewport
      renderView(0, 0, canvas.width, canvas.height, st.angle, false);

      // Draw Rear-View Mirror HUD at top-center
      const mw = 176;
      const mh = 54;
      const mx = (canvas.width - mw) / 2;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(mx - 3, 6, mw + 6, mh + 6);
      renderView(mx, 9, mw, mh, st.angle + Math.PI, true);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.strokeRect(mx - 2, 7, mw + 4, mh + 4);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('REAR VIEW', mx + 62, 72);

      // Draw Mini-Radar Map (bottom-right)
      const cellPx = 8;
      const rw = MAP_SIZE * cellPx;
      const rx0 = canvas.width - rw - 10;
      const ry0 = canvas.height - rw - 10;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
      ctx.fillRect(rx0 - 2, ry0 - 2, rw + 4, rw + 4);
      for (let gy = 0; gy < MAP_SIZE; gy++) {
        for (let gx = 0; gx < MAP_SIZE; gx++) {
          const c = MAP[gy][gx];
          ctx.fillStyle = c === 1 ? '#991B1B' : c === 2 ? '#64748B' : c === 3 ? '#F59E0B' : '#0F172A';
          ctx.fillRect(rx0 + gx * cellPx, ry0 + gy * cellPx, cellPx - 1, cellPx - 1);
        }
      }
      for (const f of st.flags) {
        if (f.taken) continue;
        ctx.fillStyle = f.team === 'blue' ? '#38BDF8' : '#EF4444';
        ctx.fillRect(rx0 + f.x * cellPx - 2, ry0 + f.y * cellPx - 2, 4, 4);
      }
      for (const d of st.drones) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(rx0 + d.x * cellPx, ry0 + d.y * cellPx, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(rx0 + st.px * cellPx, ry0 + st.py * cellPx, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  const holdKey = (key: string, down: boolean) => {
    keysRef.current[key] = down;
  };

  return (
    <div
      data-testid="hover-game-app"
      style={{ ...win.windowStyle, height: 'auto', maxHeight: 'calc(100dvh - 108px)' }}
      onPointerDown={win.bringToFront}
      className="bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-2xl select-none text-xs text-black flex flex-col overflow-hidden"
    >
      <div
        onPointerDown={win.startDrag}
        className="px-2.5 py-1 bg-[#000080] text-white font-bold flex items-center justify-between cursor-move"
      >
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <ellipse cx="8" cy="10" rx="6.5" ry="3.6" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1" />
              <ellipse cx="8" cy="7.5" rx="3.4" ry="2.1" fill="#FACC15" />
            </svg>
            <span>Hover! 1995 — Windows 95 CD-ROM Classic</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-1.5 bg-[#C0C0C0] text-black border border-black font-bold cursor-pointer"
          >
            x
          </button>
        </div>

        {/* HUD Bar */}
        <div className="px-2.5 py-1 bg-[#D4D0C8] border-b border-black flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="font-bold text-[#0369A1]">BLUE FLAGS: {3 - blueLeft}/3</span>
          <span className="font-bold text-[#B91C1C]">RED LEFT: {redLeft}/3</span>
          <span>SPD: {speedKph} KPH {boostFlash ? 'BOOST!' : ''}</span>
          <span>TIME: {elapsed}s</span>
          <span>SCORE: {score}</span>
          {scores.hover.bestScore > 0 && (
            <span className="text-[#166534] font-bold">BEST: {scores.hover.bestScore}</span>
          )}
        </div>

        {/* Canvas Arena */}
        <div className="relative bg-black p-1">
          <canvas
            ref={canvasRef}
            width={600}
            height={360}
            className="w-full h-auto block border border-slate-700"
          />
          {gameState !== 'playing' && (
            <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center gap-3 text-white p-4 text-center">
              <div className={`text-2xl font-black ${gameState === 'won' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {gameState === 'won'
                  ? isFa ? 'پیروزی! تمام پرچم‌های آبی جمع شدند' : 'VICTORY! All Blue Flags Captured!'
                  : isFa ? 'باخت! ربات‌های قرمز پرچم‌های شما را گرفتند' : 'DEFEAT! Drone Bots Grabbed Your Red Flags!'}
              </div>
              <div className="font-mono text-sm">
                Score: {score} · Time: {elapsed}s
              </div>
              <button
                type="button"
                onClick={resetGame}
                className="px-4 py-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white border border-white font-bold cursor-pointer"
              >
                {isFa ? 'بازی مجدد' : 'Play Again'}
              </button>
            </div>
          )}
        </div>

        {/* Footer / Mobile Touch Controls */}
        <div className="px-2.5 py-1.5 bg-[#D4D0C8] border-t border-black flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
          <span className="font-mono">Controls: WASD / Arrow Keys · Grab all 3 Blue Flags!</span>
          <div className="flex items-center gap-1">
            {([
              ['arrowleft', 'L'],
              ['arrowup', 'F'],
              ['arrowdown', 'B'],
              ['arrowright', 'R'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onPointerDown={() => holdKey(key, true)}
                onPointerUp={() => holdKey(key, false)}
                onPointerLeave={() => holdKey(key, false)}
                className="w-7 h-6 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={resetGame}
              className="ml-1 px-2.5 h-6 bg-[#000080] text-white border border-black font-bold cursor-pointer"
            >
              Restart
            </button>
          </div>
        </div>
      </div>
  );
};
