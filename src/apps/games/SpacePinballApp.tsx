/**
 * Phase 5E-1.5: AAA `3D Space Pinball — Space Cadet` (`pinball.exe`)
 * - Preserves 100% of the rock-solid 4-substep rigid-body physics (dt <= 0.033s)
 * - High-DPI Canvas (`dpr <= 2`) perspective Space Cadet playfield:
 *   brushed steel side rails, corner rivets, deep-space nebula & neon starship deck emblem,
 *   12-segment center Mission Light Ring, translucent ramp lanes & animated chevrons,
 *   coiled steel plunger spring, 3D domed Pop Bumpers with shockwaves & spark particles,
 *   3D chrome steel ball with soft table drop shadow & fading motion trail, and glass glare.
 * - Dark-metallic Space Cadet right-hand Mission Control Console with inline-SVG Rank Insignia,
 *   7-segment amber LED SCORE readout, 10-bar vertical Fuel Gauge LEDs, 3-orb Ball indicator,
 *   and glowing red TILT alarm lamp.
 * - Zero Unicode emojis; strict `cancelAnimationFrame` cleanup on unmount.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppSpecificIcon } from '../../components/AppSpecificIcons';
import { useRealismStore } from '../../components/realismStore';
import { Z_LAYERS } from '../../kernel/zLayers';
import {
  playArcadeSfx,
  recordPinballScore,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

export const PINBALL_OPEN_EVENT = 'wes:open-pinball';

export function openSpacePinball(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PINBALL_OPEN_EVENT));
}

function getRank(score: number): string {
  if (score >= 25000) return 'Admiral';
  if (score >= 15000) return 'Captain';
  if (score >= 8000) return 'Lieutenant';
  if (score >= 3000) return 'Ensign';
  return 'Cadet';
}

const RankInsigniaSvg: React.FC<{ rank: string }> = ({ rank }) => {
  const chevrons =
    rank === 'Admiral' ? 5 : rank === 'Captain' ? 4 : rank === 'Lieutenant' ? 3 : rank === 'Ensign' ? 2 : 1;
  const color =
    rank === 'Admiral' ? '#FDE047' : rank === 'Captain' ? '#38BDF8' : rank === 'Lieutenant' ? '#A78BFA' : rank === 'Ensign' ? '#34D399' : '#94A3B8';
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
      <polygon points="18,2 32,9 32,25 18,34 4,25 4,9" fill="#0F172A" stroke={color} strokeWidth="2" />
      <polygon points="18,5.5 28.5,11 28.5,23.5 18,30.2 7.5,23.5 7.5,11" fill="#1E293B" />
      {Array.from({ length: Math.min(3, chevrons) }).map((_, i) => {
        const y = 24 - i * 5;
        return (
          <polyline
            key={i}
            points={`11,${y} 18,${y - 4.5} 25,${y}`}
            fill="none"
            stroke={color}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      {chevrons >= 4 && (
        <polygon points="18,7 19.3,10.2 22.8,10.4 20.1,12.5 21,15.8 18,14 15,15.8 15.9,12.5 13.2,10.4 16.7,10.2" fill={color} />
      )}
    </svg>
  );
};

interface Bumper {
  x: number;
  y: number;
  r: number;
  flash: number;
  color: string;
}

interface DropTarget {
  x: number;
  y: number;
  w: number;
  h: number;
  down: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  color: string;
}

interface PinballSim {
  bx: number;
  by: number;
  vx: number;
  vy: number;
  inChute: boolean;
  ballNum: number;
  score: number;
  multiplier: number;
  plungerPower: number;
  charging: boolean;
  leftUp: boolean;
  rightUp: boolean;
  leftAng: number;
  rightAng: number;
  nudgeCount: number;
  nudgeDecay: number;
  tilt: boolean;
  shakeX: number;
  gameOver: boolean;
  missionBanner: string;
  bumpers: Bumper[];
  targets: DropTarget[];
  lanesLit: [boolean, boolean, boolean];
  ballTrail: Array<{ x: number; y: number }>;
  particles: SparkParticle[];
  shockwaves: Shockwave[];
  fuel: number;
  animTime: number;
}

const TABLE_W = 340;
const TABLE_H = 540;
const BALL_R = 8;

function makeSim(): PinballSim {
  return {
    bx: 318,
    by: 472,
    vx: 0,
    vy: 0,
    inChute: true,
    ballNum: 1,
    score: 0,
    multiplier: 1,
    plungerPower: 0,
    charging: false,
    leftUp: false,
    rightUp: false,
    leftAng: 0.42,
    rightAng: Math.PI - 0.42,
    nudgeCount: 0,
    nudgeDecay: 0,
    tilt: false,
    shakeX: 0,
    gameOver: false,
    missionBanner: 'HOLD SPACE TO LAUNCH',
    bumpers: [
      { x: 118, y: 158, r: 22, flash: 0, color: '#38BDF8' },
      { x: 196, y: 148, r: 22, flash: 0, color: '#C084FC' },
      { x: 158, y: 218, r: 20, flash: 0, color: '#FB923C' },
    ],
    targets: [
      { x: 40, y: 210, w: 12, h: 28, down: false },
      { x: 40, y: 248, w: 12, h: 28, down: false },
      { x: 40, y: 286, w: 12, h: 28, down: false },
    ],
    lanesLit: [false, false, false],
    ballTrail: [],
    particles: [],
    shockwaves: [],
    fuel: 100,
    animTime: 0,
  };
}

function spawnImpact(s: PinballSim, x: number, y: number, color: string, count = 12): void {
  if (s.shockwaves.length < 12) {
    s.shockwaves.push({ x, y, r: 10, maxR: 54, life: 1, color });
  }
  for (let i = 0; i < count; i++) {
    if (s.particles.length >= 90) break;
    const ang = Math.random() * Math.PI * 2;
    const spd = 70 + Math.random() * 195;
    s.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.36 + Math.random() * 0.28,
      maxLife: 0.64,
      color: i % 3 === 0 ? '#FFFFFF' : color,
      size: 1.6 + Math.random() * 2.1,
    });
  }
}

function resetBallToChute(s: PinballSim): void {
  s.bx = 318;
  s.by = 472;
  s.vx = 0;
  s.vy = 0;
  s.inChute = true;
  s.plungerPower = 0;
  s.tilt = false;
  s.nudgeCount = 0;
  s.ballTrail = [];
  s.fuel = 100;
}

function collideSegment(
  s: PinballSim,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  restitution: number,
  extraImpulse = 0,
): boolean {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((s.bx - ax) * abx + (s.by - ay) * aby) / abLenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = s.bx - cx;
  const dy = s.by - cy;
  const dist = Math.hypot(dx, dy);
  if (dist < BALL_R && dist > 0.0001) {
    const nx = dx / dist;
    const ny = dy / dist;
    s.bx = cx + nx * BALL_R;
    s.by = cy + ny * BALL_R;
    const vn = s.vx * nx + s.vy * ny;
    if (vn < 0) {
      s.vx -= (1 + restitution) * vn * nx;
      s.vy -= (1 + restitution) * vn * ny;
    }
    if (extraImpulse > 0) {
      s.vx += nx * extraImpulse;
      s.vy += ny * extraImpulse;
    }
    return true;
  }
  return false;
}

export const SpacePinballSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<PinballSim>(makeSim());
  const [hud, setHud] = useState({
    score: 0,
    ball: 1,
    rank: 'Cadet',
    mult: 1,
    fuel: 100,
    tilt: false,
    gameOver: false,
    banner: 'HOLD SPACE TO LAUNCH',
  });

  const resetGame = () => {
    simRef.current = makeSim();
    setHud({
      score: 0,
      ball: 1,
      rank: 'Cadet',
      mult: 1,
      fuel: 100,
      tilt: false,
      gameOver: false,
      banner: 'HOLD SPACE TO LAUNCH',
    });
  };

  const triggerLaunchStart = () => {
    simRef.current.charging = true;
  };
  const triggerLaunchRelease = () => {
    const s = simRef.current;
    if (s.inChute && s.charging) {
      const pwr = Math.max(0.42, s.plungerPower);
      s.vy = -(720 + pwr * 420);
      s.vx = -22;
      s.missionBanner = 'LAUNCH!';
      spawnImpact(s, s.bx, s.by + 8, '#FACC15', 14);
      playArcadeSfx('pinball-launch');
    }
    s.charging = false;
    s.plungerPower = 0;
  };

  const triggerNudge = () => {
    const s = simRef.current;
    if (s.tilt || s.gameOver || s.inChute) return;
    s.nudgeCount++;
    s.nudgeDecay = 3.0;
    s.shakeX = (Math.random() < 0.5 ? -1 : 1) * 7;
    s.vx += (Math.random() - 0.5) * 200;
    s.vy -= 90;
    if (s.nudgeCount >= 3) {
      s.tilt = true;
      s.leftUp = false;
      s.rightUp = false;
      s.missionBanner = 'TILT! FLIPPERS LOCKED';
      spawnImpact(s, 158, 280, '#EF4444', 18);
      playArcadeSfx('pinball-tilt');
    } else {
      s.missionBanner = `DANGER! (${s.nudgeCount}/3)`;
      playArcadeSfx('pinball-bumper');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(TABLE_W * dpr);
    canvas.height = Math.round(TABLE_H * dpr);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const s = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'z' || e.key === 'Z') {
        if (!s.tilt) {
          s.leftUp = true;
          playArcadeSfx('pinball-flipper');
        }
      }
      if (e.key === 'ArrowRight' || e.key === '/') {
        if (!s.tilt) {
          s.rightUp = true;
          playArcadeSfx('pinball-flipper');
        }
      }
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (s.inChute) triggerLaunchStart();
      }
      if (e.key === 'x' || e.key === 'X' || e.key === 'Shift') {
        triggerNudge();
      }
      if (e.key === 'r' || e.key === 'R' || e.key === 'F2') resetGame();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'z' || e.key === 'Z') s.leftUp = false;
      if (e.key === 'ArrowRight' || e.key === '/') s.rightUp = false;
      if (e.key === ' ' || e.key === 'ArrowDown') triggerLaunchRelease();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const stars = Array.from({ length: 68 }, (_, i) => ({
      x: (i * 73 + 11) % (TABLE_W - 24) + 12,
      y: (i * 129 + 19) % (TABLE_H - 24) + 12,
      s: (i % 3) * 0.7 + 0.8,
      tw: i * 0.9,
    }));

    const loop = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(0.033, Math.max(0.001, rawDt));
      const s = simRef.current;
      s.animTime += dt;

      if (s.charging && s.inChute) {
        s.plungerPower = Math.min(1, s.plungerPower + dt * 1.15);
      }
      if (s.nudgeDecay > 0) {
        s.nudgeDecay = Math.max(0, s.nudgeDecay - dt);
        if (s.nudgeDecay === 0) s.nudgeCount = 0;
      }
      if (!s.inChute && !s.gameOver) {
        s.fuel = Math.max(0, s.fuel - dt * 2.2);
      }
      s.shakeX *= 0.82;

      const subSteps = 4;
      const hdt = dt / subSteps;

      if (!s.gameOver) {
        for (let step = 0; step < subSteps; step++) {
          const lTarget = s.leftUp ? -0.45 : 0.42;
          const rTarget = s.rightUp ? Math.PI + 0.45 : Math.PI - 0.42;
          const lPrev = s.leftAng;
          const rPrev = s.rightAng;
          s.leftAng += (lTarget - s.leftAng) * Math.min(1, hdt * 28);
          s.rightAng += (rTarget - s.rightAng) * Math.min(1, hdt * 28);
          const lSpeed = Math.abs(s.leftAng - lPrev) / hdt;
          const rSpeed = Math.abs(s.rightAng - rPrev) / hdt;

          s.vy += 690 * hdt;
          s.bx += s.vx * hdt;
          s.by += s.vy * hdt;

          if (s.bx < 16 + BALL_R) { s.bx = 16 + BALL_R; s.vx = Math.abs(s.vx) * 0.72; }
          if (s.bx > TABLE_W - 10 - BALL_R) { s.bx = TABLE_W - 10 - BALL_R; s.vx = -Math.abs(s.vx) * 0.72; }
          if (s.by < 22 + BALL_R) { s.by = 22 + BALL_R; s.vy = Math.abs(s.vy) * 0.65; }

          if (s.by < 90 && s.bx > 265) {
            const ang = Math.atan2(s.by - 88, s.bx - 260);
            if (Math.hypot(s.bx - 260, s.by - 88) > 62) {
              s.vx -= Math.cos(ang) * 45;
              s.vy += Math.abs(Math.sin(ang)) * 30;
            }
          }

          if (s.by > 105) {
            if (s.inChute && s.bx < 298) s.inChute = false;
            if (!s.inChute && s.bx > 298 - BALL_R) {
              s.bx = 298 - BALL_R;
              s.vx = -Math.abs(s.vx) * 0.7;
            }
            if (s.inChute && s.bx < 306 + BALL_R) {
              s.bx = 306 + BALL_R;
              s.vx = Math.abs(s.vx) * 0.5;
            }
          }

          if (s.inChute && s.by > 474) {
            s.by = 474;
            s.vy = 0;
            s.vx *= 0.8;
          }

          if (s.bx > 30 && s.bx < 78 && s.by > 72 && s.by < 92 && s.vy < -180) {
            s.score += 500 * s.multiplier;
            s.fuel = Math.min(100, s.fuel + 35);
            s.missionBanner = `HYPERSPACE RAMP +${500 * s.multiplier}`;
            spawnImpact(s, 54, 82, '#FACC15', 16);
            playArcadeSfx('ski-jump');
          }

          if (collideSegment(s, 54, 378, 96, 434, 0.95, 220)) {
            s.score += 50 * s.multiplier;
            spawnImpact(s, s.bx, s.by, '#38BDF8', 8);
            playArcadeSfx('pinball-bumper');
          }
          if (collideSegment(s, 256, 378, 214, 434, 0.95, 220)) {
            s.score += 50 * s.multiplier;
            spawnImpact(s, s.bx, s.by, '#C084FC', 8);
            playArcadeSfx('pinball-bumper');
          }

          collideSegment(s, 18, 425, 102, 476, 0.45);
          collideSegment(s, 294, 425, 210, 476, 0.45);

          const fl = 58;
          const lpx = 102;
          const lpy = 476;
          const ltx = lpx + Math.cos(s.leftAng) * fl;
          const lty = lpy + Math.sin(s.leftAng) * fl;
          if (collideSegment(s, lpx, lpy, ltx, lty, 0.65, s.leftUp && lSpeed > 2 ? 390 : 0)) {
            if (s.leftUp && lSpeed > 2) {
              s.vy -= 260;
              s.vx += (s.bx - lpx) * 1.4;
              spawnImpact(s, s.bx, s.by, '#7DD3FC', 6);
            }
          }
          const rpx = 210;
          const rpy = 476;
          const rtx = rpx + Math.cos(s.rightAng) * fl;
          const rty = rpy + Math.sin(s.rightAng) * fl;
          if (collideSegment(s, rpx, rpy, rtx, rty, 0.65, s.rightUp && rSpeed > 2 ? 390 : 0)) {
            if (s.rightUp && rSpeed > 2) {
              s.vy -= 260;
              s.vx += (s.bx - rpx) * 1.4;
              spawnImpact(s, s.bx, s.by, '#7DD3FC', 6);
            }
          }

          for (const bmp of s.bumpers) {
            if (bmp.flash > 0) bmp.flash = Math.max(0, bmp.flash - hdt * 4);
            const dx = s.bx - bmp.x;
            const dy = s.by - bmp.y;
            const d = Math.hypot(dx, dy);
            const minD = bmp.r + BALL_R;
            if (d < minD && d > 0.001) {
              const nx = dx / d;
              const ny = dy / d;
              s.bx = bmp.x + nx * minD;
              s.by = bmp.y + ny * minD;
              s.vx = nx * 430;
              s.vy = ny * 430;
              bmp.flash = 1;
              s.score += 100 * s.multiplier;
              s.fuel = Math.min(100, s.fuel + 8);
              s.missionBanner = `BUMPER +${100 * s.multiplier}`;
              spawnImpact(s, bmp.x + nx * bmp.r, bmp.y + ny * bmp.r, bmp.color, 14);
              playArcadeSfx('pinball-bumper');
            }
          }

          for (const tgt of s.targets) {
            if (tgt.down) continue;
            if (s.bx + BALL_R > tgt.x && s.bx - BALL_R < tgt.x + tgt.w && s.by + BALL_R > tgt.y && s.by - BALL_R < tgt.y + tgt.h) {
              tgt.down = true;
              s.vx = Math.abs(s.vx) + 180;
              s.score += 250 * s.multiplier;
              s.fuel = Math.min(100, s.fuel + 18);
              spawnImpact(s, tgt.x + tgt.w, tgt.y + tgt.h / 2, '#F43F5E', 10);
              playArcadeSfx('flag');
              if (s.targets.every((t) => t.down)) {
                s.multiplier = Math.min(8, s.multiplier + 1);
                s.targets.forEach((t) => { t.down = false; });
                s.missionBanner = `MULTIPLIER ${s.multiplier}X!`;
                spawnImpact(s, 158, 280, '#FACC15', 22);
                playArcadeSfx('win');
              }
            }
          }

          for (let li = 0; li < 3; li++) {
            const lx = 112 + li * 42;
            if (Math.abs(s.bx - lx) < 12 && Math.abs(s.by - 68) < 12 && !s.lanesLit[li]) {
              s.lanesLit[li] = true;
              s.score += 150 * s.multiplier;
              s.fuel = Math.min(100, s.fuel + 15);
              spawnImpact(s, lx, 68, '#22C55E', 8);
              if (s.lanesLit.every(Boolean)) {
                s.lanesLit = [false, false, false];
                s.multiplier = Math.min(8, s.multiplier + 1);
                s.missionBanner = `LANES COMPLETE ${s.multiplier}X!`;
              }
            }
          }

          const spd = Math.hypot(s.vx, s.vy);
          if (spd > 980) {
            s.vx = (s.vx / spd) * 980;
            s.vy = (s.vy / spd) * 980;
          }

          if (s.by > TABLE_H + 18) {
            if (s.ballNum >= 3) {
              s.gameOver = true;
              const rank = getRank(s.score);
              recordPinballScore(s.score, rank);
              s.missionBanner = `GAME OVER - ${rank.toUpperCase()}`;
              playArcadeSfx('boom');
            } else {
              s.ballNum++;
              s.missionBanner = `BALL ${s.ballNum} READY - HOLD SPACE`;
              resetBallToChute(s);
            }
            break;
          }
        }
      }

      // Record motion trail
      if (Math.hypot(s.vx, s.vy) > 95 && !s.gameOver) {
        s.ballTrail.push({ x: s.bx, y: s.by });
        if (s.ballTrail.length > 10) s.ballTrail.shift();
      } else if (s.ballTrail.length > 0) {
        s.ballTrail.shift();
      }

      // Update particles & shockwaves
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.life -= dt * 2.8;
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 10);
        if (sw.life <= 0) s.shockwaves.splice(i, 1);
      }

      // --- HIGH-DPI AAA SPACE CADET RENDER ---
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      ctx.translate(s.shakeX, 0);

      // Deep-space cosmic deck backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, TABLE_H);
      grad.addColorStop(0, '#05091B');
      grad.addColorStop(0.38, '#0E173B');
      grad.addColorStop(0.75, '#13163B');
      grad.addColorStop(1, '#050814');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, TABLE_W, TABLE_H);

      // Nebula glows
      const neb1 = ctx.createRadialGradient(90, 175, 10, 90, 175, 140);
      neb1.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      neb1.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, TABLE_W, TABLE_H);

      const neb2 = ctx.createRadialGradient(230, 260, 8, 230, 260, 130);
      neb2.addColorStop(0, 'rgba(192, 132, 252, 0.22)');
      neb2.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, TABLE_W, TABLE_H);

      // Twinkling stars
      stars.forEach((st) => {
        ctx.globalAlpha = 0.28 + (Math.sin(s.animTime * 2.1 + st.tw) * 0.5 + 0.5) * 0.65;
        ctx.fillStyle = st.tw % 3 > 1.5 ? '#BAE6FD' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.s, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Painted neon Space Cadet Starship Hull Emblem in deck center
      ctx.save();
      ctx.translate(156, 316);
      ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.fillStyle = 'rgba(30,58,138,0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(28, -14);
      ctx.lineTo(54, 18);
      ctx.lineTo(22, 12);
      ctx.lineTo(14, 48);
      ctx.lineTo(0, 34);
      ctx.lineTo(-14, 48);
      ctx.lineTo(-22, 12);
      ctx.lineTo(-54, 18);
      ctx.lineTo(-28, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing magenta cockpit stripe
      ctx.strokeStyle = 'rgba(232,121,249,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(10, 10);
      ctx.lineTo(0, 26);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // 12-Segment Mission Light Ring around center deck
      const litSegments = Math.min(12, Math.floor((s.score / 1200) % 13) + (s.multiplier > 1 ? 1 : 0));
      for (let seg = 0; seg < 12; seg++) {
        const a0 = (seg / 12) * Math.PI * 2 - Math.PI / 2;
        const a1 = a0 + (Math.PI * 2) / 12 - 0.14;
        const isLit = seg < litSegments || (seg === Math.floor(s.animTime * 6) % 12);
        ctx.strokeStyle = isLit ? (seg % 2 === 0 ? '#38BDF8' : '#FACC15') : 'rgba(148,163,184,0.22)';
        ctx.lineWidth = isLit ? 6 : 4;
        ctx.beginPath();
        ctx.arc(156, 316, 44, a0, a1);
        ctx.stroke();
      }

      // Metallic outer frame & riveted side rails
      const railGrad = ctx.createLinearGradient(0, 0, 14, 0);
      railGrad.addColorStop(0, '#334155');
      railGrad.addColorStop(0.5, '#CBD5E1');
      railGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = railGrad;
      ctx.fillRect(0, 0, 12, TABLE_H);
      ctx.fillRect(TABLE_W - 10, 0, 10, TABLE_H);
      ctx.fillStyle = '#475569';
      for (let ry = 40; ry < TABLE_H; ry += 72) {
        ctx.beginPath();
        ctx.arc(6, ry, 2.2, 0, Math.PI * 2);
        ctx.arc(TABLE_W - 5, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Translucent Hyper-Space Ramp plastic lane + animated chevrons
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(28, 66, 52, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('RAMP', 42, 83);
      for (let ci = 0; ci < 3; ci++) {
        const cy = 128 + ci * 14;
        const pulse = Math.sin(s.animTime * 6 + ci * 1.1) > 0;
        ctx.strokeStyle = pulse ? '#FDE047' : 'rgba(250,204,21,0.28)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(46, cy + 5);
        ctx.lineTo(54, cy);
        ctx.lineTo(62, cy + 5);
        ctx.stroke();
      }

      // Chute divider rail & glowing neon trims
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(300, 104);
      ctx.lineTo(300, TABLE_H);
      ctx.stroke();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(300, 104);
      ctx.lineTo(300, TABLE_H);
      ctx.stroke();

      // Guide rails toward flippers
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(16, 425);
      ctx.lineTo(102, 476);
      ctx.moveTo(294, 425);
      ctx.lineTo(210, 476);
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(16, 425);
      ctx.lineTo(102, 476);
      ctx.moveTo(294, 425);
      ctx.lineTo(210, 476);
      ctx.stroke();

      // Top curved deflector arch
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(255, 86, 68, -Math.PI * 0.48, 0.08);
      ctx.stroke();

      // Upper Rollover Lanes with animated chevrons
      s.lanesLit.forEach((lit, li) => {
        const lx = 112 + li * 42;
        if (lit) {
          ctx.fillStyle = 'rgba(34,197,94,0.35)';
          ctx.beginPath();
          ctx.arc(lx, 68, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lit ? '#4ADE80' : '#1E293B';
        ctx.beginPath();
        ctx.arc(lx, 68, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lit ? '#FFFFFF' : '#64748B';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Drop Targets (3D neon bars)
      for (const tgt of s.targets) {
        ctx.fillStyle = tgt.down ? '#1E293B' : '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(tgt.x, tgt.y, tgt.w, tgt.h, 3);
        ctx.fill();
        ctx.strokeStyle = tgt.down ? '#334155' : '#FECDD3';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (!tgt.down) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(tgt.x + 2, tgt.y + 3, 2, tgt.h - 6);
        }
      }

      // Twin Neon Slingshots
      const drawSlingshot = (pts: [number, number][], stroke: string) => {
        ctx.fillStyle = 'rgba(30,41,59,0.92)';
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawSlingshot([[54, 378], [96, 434], [54, 434]], '#38BDF8');
      drawSlingshot([[256, 378], [214, 434], [256, 434]], '#C084FC');

      // Shockwave rings
      for (const sw of s.shockwaves) {
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.life * 0.72);
        ctx.lineWidth = 2.6 * sw.life;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3D Domed Pop Bumpers
      for (const bmp of s.bumpers) {
        const boost = bmp.flash * 4;
        const glow = ctx.createRadialGradient(bmp.x, bmp.y, bmp.r * 0.3, bmp.x, bmp.y, bmp.r + 16 + boost);
        glow.addColorStop(0, bmp.color);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.3 + bmp.flash * 0.55;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r + 16 + boost, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        const cap = ctx.createRadialGradient(bmp.x - 5, bmp.y - 6, 2, bmp.x, bmp.y, bmp.r + boost);
        cap.addColorStop(0, '#FFFFFF');
        cap.addColorStop(0.35, bmp.flash > 0 ? '#FEF08A' : bmp.color);
        cap.addColorStop(1, '#0F172A');
        ctx.fillStyle = cap;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r + boost, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bmp.color;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic Coiled Steel Plunger Spring
      const springTop = 482 + s.plungerPower * 28;
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(309, springTop, 18, 12, 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const coils = 6;
      const springBot = TABLE_H - 6;
      for (let c = 0; c <= coils; c++) {
        const y = springTop + 12 + ((springBot - (springTop + 12)) * c) / coils;
        const x = c % 2 === 0 ? 311 : 325;
        if (c === 0) ctx.moveTo(318, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // 3D Metallic Flippers with cyan rim glow
      const drawFlipper = (px: number, py: number, ang: number) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(58, -1);
        ctx.lineTo(58, 7);
        ctx.lineTo(0, 10);
        ctx.closePath();
        ctx.fill();

        const fg = ctx.createLinearGradient(0, -8, 0, 8);
        fg.addColorStop(0, s.tilt ? '#94A3B8' : '#FFFFFF');
        fg.addColorStop(0.5, s.tilt ? '#64748B' : '#CBD5E1');
        fg.addColorStop(1, s.tilt ? '#334155' : '#475569');
        ctx.fillStyle = fg;
        ctx.strokeStyle = s.tilt ? '#475569' : '#38BDF8';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(58, -4);
        ctx.lineTo(58, 4);
        ctx.lineTo(0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawFlipper(102, 476, s.leftAng);
      drawFlipper(210, 476, s.rightAng);

      // Motion trail behind chrome ball
      s.ballTrail.forEach((pt, idx) => {
        const frac = (idx + 1) / s.ballTrail.length;
        ctx.fillStyle = `rgba(125, 211, 252, ${frac * 0.28})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * (0.4 + frac * 0.55), 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft table drop shadow + 3D Chrome Steel Ball
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.arc(s.bx + 3, s.by + 4, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      const bg = ctx.createRadialGradient(s.bx - 2.6, s.by - 2.8, 0.8, s.bx, s.by, BALL_R);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.35, '#E2E8F0');
      bg.addColorStop(0.75, '#64748B');
      bg.addColorStop(1, '#1E293B');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(s.bx, s.by, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s.bx - 2.6, s.by - 2.8, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Spark particle bursts
      for (const p of s.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Subtle diagonal glass glare sheen over table
      const glare = ctx.createLinearGradient(0, 0, TABLE_W, TABLE_H * 0.65);
      glare.addColorStop(0, 'rgba(255,255,255,0.08)');
      glare.addColorStop(0.28, 'rgba(255,255,255,0.015)');
      glare.addColorStop(0.45, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = glare;
      ctx.fillRect(0, 0, TABLE_W, TABLE_H);

      ctx.restore();

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        setHud({
          score: s.score,
          ball: s.ballNum,
          rank: getRank(s.score),
          mult: s.multiplier,
          fuel: Math.round(s.fuel),
          tilt: s.tilt,
          gameOver: s.gameOver,
          banner: s.missionBanner,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const litFuelBars = Math.round(hud.fuel / 10);

  return (
    <div data-testid="space-pinball-surface" className="flex-1 min-h-0 flex flex-col bg-[#050814] text-slate-100 text-xs select-none overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-center gap-3 p-2 overflow-auto">
        <canvas
          ref={canvasRef}
          className="rounded-lg border-2 border-slate-500 shadow-[0_0_28px_rgba(56,189,248,0.28)] max-h-full w-auto"
          style={{ maxWidth: '100%', height: compact ? 360 : 500, aspectRatio: `${TABLE_W} / ${TABLE_H}` }}
        />

        {/* Dark-Metallic Space Cadet Mission Control Console */}
        {!compact && (
          <div
            className="w-52 shrink-0 rounded-xl p-3 space-y-2.5 font-mono border-2 border-slate-600 shadow-2xl"
            style={{
              background: 'linear-gradient(180deg, #1E2433 0%, #0E121B 100%)',
            }}
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
              <span className="text-sky-300 font-black tracking-wider text-[11px]">SPACE CADET</span>
              <span
                className={`px-2 py-0.5 rounded text-[9px] font-black border ${
                  hud.tilt
                    ? 'bg-red-600 border-red-300 text-white animate-pulse shadow-[0_0_10px_#EF4444]'
                    : 'bg-slate-900 border-slate-700 text-slate-500'
                }`}
              >
                TILT
              </span>
            </div>

            <div className="bg-black border-2 border-amber-500/60 rounded-lg p-2 text-right shadow-inner">
              <div className="text-[9px] text-amber-500/85 tracking-widest">SCORE</div>
              <div className="text-xl font-black text-amber-400 tabular-nums drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]">
                {hud.score.toLocaleString()}
              </div>
            </div>

            {/* Rank Insignia & Fuel Gauge */}
            <div className="grid grid-cols-[1fr_auto] gap-2 items-center bg-black/55 border border-white/10 rounded-lg p-2">
              <div className="flex items-center gap-2 min-w-0">
                <RankInsigniaSvg rank={hud.rank} />
                <div className="min-w-0">
                  <div className="text-[8.5px] text-slate-400">RANK</div>
                  <div className="text-[11px] font-bold text-purple-300 truncate">{hud.rank}</div>
                  <div className="text-[9.5px] text-emerald-300 font-bold">MULT {hud.mult}X</div>
                </div>
              </div>
              {/* Vertical 10-bar Fuel Gauge */}
              <div className="flex flex-col items-center gap-[2px]" title={`Fuel ${hud.fuel}%`}>
                {Array.from({ length: 10 }).map((_, i) => {
                  const barNum = 10 - i;
                  const on = barNum <= litFuelBars;
                  const col = barNum <= 3 ? '#EF4444' : barNum <= 6 ? '#FACC15' : '#22C55E';
                  return (
                    <span
                      key={i}
                      className="w-4 h-[4px] rounded-[1px]"
                      style={{ background: on ? col : '#1E293B', boxShadow: on ? `0 0 4px ${col}` : 'none' }}
                    />
                  );
                })}
                <span className="text-[7.5px] text-slate-400 pt-0.5">FUEL</span>
              </div>
            </div>

            {/* Ball-in-Play 3-Chrome-Orb Glass Indicator */}
            <div className="bg-black/55 border border-white/10 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[9px] text-slate-400">BALLS</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((b) => {
                  const active = b >= hud.ball && !hud.gameOver;
                  return (
                    <span
                      key={b}
                      className="w-3.5 h-3.5 rounded-full border border-slate-500"
                      style={{
                        background: active
                          ? 'radial-gradient(circle at 35% 30%, #FFFFFF, #CBD5E1 48%, #475569 100%)'
                          : '#1E293B',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="bg-black/55 border border-white/10 rounded-lg p-2 flex justify-between items-center text-[10.5px]">
              <span className="text-slate-400">HIGH</span>
              <span className="font-bold text-amber-300 tabular-nums">{scores.pinball.highScore.toLocaleString()}</span>
            </div>

            <div
              className={`p-1.5 rounded border text-center text-[9.5px] font-bold leading-snug ${
                hud.tilt
                  ? 'bg-rose-700 border-rose-400 text-white'
                  : 'bg-[#041C13] border-emerald-500/45 text-emerald-300'
              }`}
            >
              {hud.banner}
            </div>

            <div className="text-[9px] opacity-75 leading-relaxed space-y-0.5">
              <div>Z / Left: Left Flipper</div>
              <div>/ / Right: Right Flipper</div>
              <div>Hold Space: Launch</div>
              <div>X / Shift: Nudge (3=Tilt)</div>
            </div>
            <button
              type="button"
              onClick={resetGame}
              className="w-full py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer border border-sky-400/50"
            >
              {isFa ? 'بازی جدید' : 'New Game'}
            </button>
          </div>
        )}
      </div>

      {/* Touch Controls Bar */}
      <div className="shrink-0 grid grid-cols-4 gap-1 p-2 bg-[#0B1224] border-t border-white/12">
        <button
          type="button"
          onPointerDown={() => { if (!simRef.current.tilt) { simRef.current.leftUp = true; playArcadeSfx('pinball-flipper'); } }}
          onPointerUp={() => { simRef.current.leftUp = false; }}
          onPointerLeave={() => { simRef.current.leftUp = false; }}
          className="min-h-[44px] rounded-lg bg-sky-600 active:bg-sky-400 text-white font-bold text-[11px] cursor-pointer"
        >
          &lt; {isFa ? 'چپ' : 'LEFT'}
        </button>
        <button
          type="button"
          onPointerDown={triggerLaunchStart}
          onPointerUp={triggerLaunchRelease}
          onPointerLeave={triggerLaunchRelease}
          className="min-h-[44px] rounded-lg bg-amber-400 active:bg-amber-300 text-slate-950 font-bold text-[10.5px] cursor-pointer"
        >
          {isFa ? 'پرتاب' : 'LAUNCH'}
        </button>
        <button
          type="button"
          onClick={triggerNudge}
          className="min-h-[44px] rounded-lg bg-rose-600/85 active:bg-rose-500 text-white font-bold text-[10.5px] cursor-pointer"
        >
          {isFa ? 'تکان' : 'NUDGE'}
        </button>
        <button
          type="button"
          onPointerDown={() => { if (!simRef.current.tilt) { simRef.current.rightUp = true; playArcadeSfx('pinball-flipper'); } }}
          onPointerUp={() => { simRef.current.rightUp = false; }}
          onPointerLeave={() => { simRef.current.rightUp = false; }}
          className="min-h-[44px] rounded-lg bg-sky-600 active:bg-sky-400 text-white font-bold text-[11px] cursor-pointer"
        >
          {isFa ? 'راست' : 'RIGHT'} &gt;
        </button>
      </div>
    </div>
  );
};

export const SpacePinballApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(PINBALL_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(PINBALL_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  return (
    <div
      data-testid="space-pinball-app"
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 35 }}
    >
      <div className="pointer-events-auto flex flex-col w-[630px] max-w-[97vw] h-[615px] max-h-[90dvh] overflow-hidden border-2 border-[#0054E3] bg-[#0B1224] rounded-t-md shadow-2xl">
        <div
          className="px-3 py-1.5 flex items-center justify-between text-xs font-bold text-white select-none shrink-0"
          style={{ background: 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)' }}
        >
          <span className="flex items-center gap-2">
            <AppSpecificIcon id="pinball" size={16} era="xp" />
            <span>{isFa ? 'پینبال فضایی سه‌بعدی (3D Space Pinball)' : '3D Pinball — Space Cadet'}</span>
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-6 h-6 flex items-center justify-center hover:bg-red-600 rounded cursor-pointer"
          >
            x
          </button>
        </div>
        <SpacePinballSurface />
      </div>
    </div>
  );
};
