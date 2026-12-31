import React, { useEffect, useRef, useState } from 'react';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { type ScreensaverMode, useRealismStore } from './realismStore';

const IDLE_MS = 60_000;
const GRACE_MS = 400;

// Procedural 11x11 solvable maze generator for Win 95/98 3D Maze screensaver
function generateMaze3D(size = 11): { grid: number[][]; startX: number; startY: number; goalX: number; goalY: number } {
  const grid = Array.from({ length: size }, () => Array<number>(size).fill(1));
  const carve = (x: number, y: number) => {
    grid[y][x] = 0;
    const dirs = [
      [0, -2],
      [2, 0],
      [0, 2],
      [-2, 0],
    ];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && grid[ny][nx] === 1) {
        grid[y + dy / 2][x + dx / 2] = 0;
        carve(nx, ny);
      }
    }
  };
  carve(1, 1);
  // Open 1 extra loop to make corridors lively
  if (grid[5] && grid[5][5] === 1) grid[5][5] = 0;
  return { grid, startX: 1, startY: 1, goalX: size - 2, goalY: size - 2 };
}

function buildBrickTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (!g) return c;
  // Mortar background
  g.fillStyle = '#B8B2A6';
  g.fillRect(0, 0, 64, 64);
  const brickColors = ['#9B3022', '#A83828', '#8F291D', '#B04230', '#7E2419'];
  for (let row = 0; row < 4; row++) {
    const y = row * 16;
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 3; col++) {
      const x = col * 32 + offset;
      g.fillStyle = brickColors[(row * 3 + col + 4) % brickColors.length];
      g.fillRect(x + 2, y + 2, 28, 12);
      g.fillStyle = 'rgba(255,210,180,0.12)';
      g.fillRect(x + 2, y + 2, 28, 3);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x + 2, y + 12, 28, 2);
    }
  }
  return c;
}

function buildSmileyBrickTexture(base: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (!g) return c;
  g.drawImage(base, 0, 0);
  // Classic 1995 OpenGL Maze smiley wall decal
  g.fillStyle = '#FACC15';
  g.beginPath();
  g.arc(32, 32, 16, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#78350F';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = '#111827';
  g.beginPath();
  g.arc(26, 27, 2.5, 0, Math.PI * 2);
  g.arc(38, 27, 2.5, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(32, 33, 9, 0.2, Math.PI - 0.2);
  g.strokeStyle = '#111827';
  g.lineWidth = 2;
  g.stroke();
  return c;
}

export const EraScreensaver: React.FC = () => {
  const era = useSystem((s) => s.era);
  const booting = useSystem((s) => s.booting);
  const bsodOpen = useSystem((s) => s.bsodOpen);
  const screensaverOpen = useRealismStore((s) => s.screensaverOpen);
  const screensaverOpenedAt = useRealismStore((s) => s.screensaverOpenedAt);
  const screensaverMode = useRealismStore((s) => s.screensaverMode);
  const setScreensaverMode = useRealismStore((s) => s.setScreensaverMode);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const closeScreensaver = useRealismStore((s) => s.closeScreensaver);
  const lockOpen = useRealismStore((s) => s.lockOpen);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [now, setNow] = useState(() => new Date());
  const [forcedMode, setForcedMode] = useState<ScreensaverMode | null>(null);
  const [text3dValue, setText3dValue] = useState('Windows Museum');
  const openMouseRef = useRef<{ x: number; y: number } | null>(null);

  const activeMode: ScreensaverMode =
    forcedMode ?? (era === 'vista' || era === '7' ? 'bubbles' : screensaverMode);
  const useCanvasMode = forcedMode !== null || (era !== '8' && era !== '10' && era !== '11');

  // Direct launcher event from `.scr` files or `Run: maze3d`
  useEffect(() => {
    const onLaunch = (e: Event) => {
      const mode = (e as CustomEvent<{ mode?: ScreensaverMode }>).detail?.mode ?? 'maze3d';
      setForcedMode(mode);
      setScreensaverMode(mode);
      openScreensaver();
    };
    window.addEventListener('wes:launch-screensaver', onLaunch);
    return () => window.removeEventListener('wes:launch-screensaver', onLaunch);
  }, [openScreensaver, setScreensaverMode]);

  useEffect(() => {
    if (!screensaverOpen) setForcedMode(null);
  }, [screensaverOpen]);

  // 60-second idle tracker inside OS viewport
  useEffect(() => {
    let timer = 0;
    const resetTimer = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const sys = useSystem.getState();
        const real = useRealismStore.getState();
        const welcomeOpen = Boolean(document.querySelector('[data-std-cursor="true"][role="dialog"]'));
        if (!sys.booting && !sys.bsodOpen && !real.lockOpen && !welcomeOpen && !real.screensaverOpen) {
          openScreensaver();
        }
      }, IDLE_MS);
    };

    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      if (timer) window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [openScreensaver]);

  // Dismiss on interaction (with grace period & >12px move threshold, ignoring control bar)
  useEffect(() => {
    if (!screensaverOpen) {
      openMouseRef.current = null;
      return;
    }
    const onMove = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('[data-ss-control="true"]')) return;
      if (Date.now() - screensaverOpenedAt <= GRACE_MS) return;
      if (!openMouseRef.current) {
        openMouseRef.current = { x: e.clientX, y: e.clientY };
        return;
      }
      if (Math.hypot(e.clientX - openMouseRef.current.x, e.clientY - openMouseRef.current.y) > 12) {
        closeScreensaver();
      }
    };
    const onDismiss = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('[data-ss-control="true"]')) return;
      if (Date.now() - screensaverOpenedAt > 150) {
        closeScreensaver();
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('pointerdown', onDismiss, true);
    window.addEventListener('keydown', onDismiss, true);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('pointerdown', onDismiss, true);
      window.removeEventListener('keydown', onDismiss, true);
    };
  }, [screensaverOpen, screensaverOpenedAt, closeScreensaver]);

  // Update clock for 8 / 10 / 11 ambient screensaver
  useEffect(() => {
    if (!screensaverOpen) return;
    if (useCanvasMode) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [screensaverOpen, useCanvasMode]);

  // Canvas simulations for 1.0..95 (Starfield / Mystify / 3D Pipes / 3D Maze), XP (Bouncing logo), Vista/7 (Aero Bubbles)
  useEffect(() => {
    if (!screensaverOpen) return;
    if (!useCanvasMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;

    if (activeMode === 'maze3d') {
      // Authentic 60fps Win 95/98 OpenGL 3D Maze Raycaster
      const brickTex = buildBrickTexture();
      const smileyTex = buildSmileyBrickTexture(brickTex);
      let maze = generateMaze3D(11);
      // Place smiley decal on an interior brick
      const smileyCell = { x: 4, y: 3 };
      const polyPos = { x: 5.5, y: 5.5 };
      if (maze.grid[5]?.[5] === 1) {
        polyPos.x = 3.5;
        polyPos.y = 3.5;
      }

      // 0 = East (+x), 1 = South (+y), 2 = West (-x), 3 = North (-y)
      const dirVec = [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 0, y: -1 },
      ];
      let cellX = maze.startX;
      let cellY = maze.startY;
      let facing = 0;
      let camX = cellX + 0.5;
      let camY = cellY + 0.5;
      let camAngle = 0;
      let targetAngle = 0;
      let targetCellX = cellX;
      let targetCellY = cellY;
      let state: 'walk' | 'turn' | 'win' = 'turn';
      let winTimer = 0;
      let spin = 0;

      const isOpen = (gx: number, gy: number) =>
        gy >= 0 && gy < maze.grid.length && gx >= 0 && gx < maze.grid[0].length && maze.grid[gy][gx] === 0;

      const chooseNextMove = () => {
        if (cellX === maze.goalX && cellY === maze.goalY) {
          state = 'win';
          winTimer = 2.0;
          return;
        }
        // Left-hand wall follower (authentic OpenGL 3D Maze solver)
        const order = [(facing + 3) % 4, facing, (facing + 1) % 4, (facing + 2) % 4];
        for (const d of order) {
          const nx = cellX + dirVec[d].x;
          const ny = cellY + dirVec[d].y;
          if (isOpen(nx, ny)) {
            if (d === facing) {
              targetCellX = nx;
              targetCellY = ny;
              state = 'walk';
            } else {
              let diff = d - facing;
              if (diff > 2) diff -= 4;
              if (diff < -2) diff += 4;
              facing = d;
              targetAngle = camAngle + diff * (Math.PI / 2);
              state = 'turn';
            }
            return;
          }
        }
      };

      chooseNextMove();
      let lastTs = performance.now();

      const drawMazeFrame = (ts: number) => {
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        spin += dt * 1.9;

        if (state === 'turn') {
          const diff = targetAngle - camAngle;
          const step = dt * 3.1;
          if (Math.abs(diff) <= step) {
            camAngle = targetAngle;
            const nx = cellX + dirVec[facing].x;
            const ny = cellY + dirVec[facing].y;
            if (isOpen(nx, ny)) {
              targetCellX = nx;
              targetCellY = ny;
              state = 'walk';
            } else {
              chooseNextMove();
            }
          } else {
            camAngle += Math.sign(diff) * step;
          }
        } else if (state === 'walk') {
          const tx = targetCellX + 0.5;
          const ty = targetCellY + 0.5;
          const dx = tx - camX;
          const dy = ty - camY;
          const dist = Math.hypot(dx, dy);
          const speed = dt * 1.65;
          if (dist <= speed) {
            camX = tx;
            camY = ty;
            cellX = targetCellX;
            cellY = targetCellY;
            chooseNextMove();
          } else {
            camX += (dx / dist) * speed;
            camY += (dy / dist) * speed;
          }
        } else {
          winTimer -= dt;
          camAngle += dt * 1.6;
          if (winTimer <= 0) {
            maze = generateMaze3D(11);
            cellX = maze.startX;
            cellY = maze.startY;
            camX = cellX + 0.5;
            camY = cellY + 0.5;
            facing = 0;
            camAngle = 0;
            targetAngle = 0;
            chooseNextMove();
          }
        }

        const w = canvas.width;
        const h = canvas.height;
        const halfH = h / 2;

        // Stippled ceiling & warm wood floor
        const ceilGrad = ctx.createLinearGradient(0, 0, 0, halfH);
        ceilGrad.addColorStop(0, '#1E293B');
        ceilGrad.addColorStop(1, '#334155');
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, w, halfH);

        const floorGrad = ctx.createLinearGradient(0, halfH, 0, h);
        floorGrad.addColorStop(0, '#3F2D1C');
        floorGrad.addColorStop(1, '#855A32');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, halfH, w, halfH);

        const dirX = Math.cos(camAngle);
        const dirY = Math.sin(camAngle);
        const fovScale = 0.66;
        const planeX = -dirY * fovScale;
        const planeY = dirX * fovScale;

        const stripW = w > 1200 ? 4 : 3;
        const cols = Math.ceil(w / stripW);
        const zBuffer = new Float32Array(cols);

        for (let i = 0; i < cols; i++) {
          const cameraX = (2 * i) / cols - 1;
          const rayDirX = dirX + planeX * cameraX;
          const rayDirY = dirY + planeY * cameraX;

          let mapX = Math.floor(camX);
          let mapY = Math.floor(camY);
          const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
          const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);
          let stepX = 0;
          let stepY = 0;
          let sideDistX = 0;
          let sideDistY = 0;

          if (rayDirX < 0) {
            stepX = -1;
            sideDistX = (camX - mapX) * deltaDistX;
          } else {
            stepX = 1;
            sideDistX = (mapX + 1.0 - camX) * deltaDistX;
          }
          if (rayDirY < 0) {
            stepY = -1;
            sideDistY = (camY - mapY) * deltaDistY;
          } else {
            stepY = 1;
            sideDistY = (mapY + 1.0 - camY) * deltaDistY;
          }

          let hit = 0;
          let side = 0;
          let guard = 0;
          while (!hit && guard < 28) {
            guard++;
            if (sideDistX < sideDistY) {
              sideDistX += deltaDistX;
              mapX += stepX;
              side = 0;
            } else {
              sideDistY += deltaDistY;
              mapY += stepY;
              side = 1;
            }
            if (mapY < 0 || mapY >= maze.grid.length || mapX < 0 || mapX >= maze.grid[0].length || maze.grid[mapY][mapX] > 0) {
              hit = 1;
            }
          }

          const perpDist = Math.max(0.15, side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY);
          zBuffer[i] = perpDist;
          const lineH = Math.min(h * 2.2, h / perpDist);
          const drawStart = halfH - lineH / 2;

          let wallX = side === 0 ? camY + perpDist * rayDirY : camX + perpDist * rayDirX;
          wallX -= Math.floor(wallX);
          const texX = Math.max(0, Math.min(63, Math.floor(wallX * 64)));
          const tex = mapX === smileyCell.x && mapY === smileyCell.y ? smileyTex : brickTex;

          ctx.drawImage(tex, texX, 0, 1, 64, i * stripW, drawStart, stripW + 0.5, lineH);
          const shade = Math.min(0.75, perpDist * 0.08 + (side === 1 ? 0.22 : 0));
          ctx.fillStyle = `rgba(10,8,6,${shade.toFixed(2)})`;
          ctx.fillRect(i * stripW, drawStart, stripW + 0.5, lineH);
        }

        // Helper to project floating sprites (OpenGL Polyhedron & Golden Goal Trophy)
        const drawSprite = (sx: number, sy: number, drawFn: (cx: number, cy: number, size: number) => void) => {
          const rx = sx - camX;
          const ry = sy - camY;
          const invDet = 1.0 / (planeX * dirY - dirX * planeY);
          const transformX = invDet * (dirY * rx - dirX * ry);
          const transformY = invDet * (-planeY * rx + planeX * ry);
          if (transformY <= 0.25) return;
          const screenX = (w / 2) * (1 + transformX / transformY);
          const size = Math.min(h * 0.7, h / transformY);
          const colIdx = Math.floor(screenX / stripW);
          if (colIdx < 0 || colIdx >= cols || transformY > zBuffer[colIdx] + 0.2) return;
          drawFn(screenX, halfH, size);
        };

        // Rotating OpenGL faceted polyhedron
        drawSprite(polyPos.x, polyPos.y, (cx, cy, size) => {
          const r = size * 0.22;
          const bob = Math.sin(spin * 2) * r * 0.25;
          ctx.save();
          ctx.translate(cx, cy + bob);
          ctx.rotate(spin * 0.8);
          ctx.fillStyle = 'rgba(56,189,248,0.82)';
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r * 0.85;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-r, 0);
          ctx.lineTo(0, -r * 0.85);
          ctx.lineTo(r, 0);
          ctx.stroke();
          ctx.restore();
        });

        // Gleaming Golden Trophy at goal cell
        drawSprite(maze.goalX + 0.5, maze.goalY + 0.5, (cx, cy, size) => {
          const r = size * 0.24;
          const bob = Math.sin(spin * 3) * r * 0.16;
          ctx.save();
          ctx.translate(cx, cy + bob);
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#854D0E';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -r * 0.2, r * 0.65, 0, Math.PI, false);
          ctx.lineTo(-r * 0.65, -r * 0.75);
          ctx.lineTo(r * 0.65, -r * 0.75);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillRect(-r * 0.18, r * 0.42, r * 0.36, r * 0.36);
          ctx.fillRect(-r * 0.48, r * 0.74, r * 0.96, r * 0.22);
          ctx.restore();
        });

        // Subtle retro OpenGL corner HUD
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fillRect(14, 14, 210, 28);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillText(state === 'win' ? 'MAZE SOLVED! NEW MAZE...' : 'OPENGL 3D MAZE (1995)', 24, 32);

        raf = requestAnimationFrame(drawMazeFrame);
      };
      raf = requestAnimationFrame(drawMazeFrame);
    } else if (activeMode === 'bubbles') {
      // Iridescent 3D Aero Glass Bubbles spawning from bottom-left transparently over live desktop
      const bubbles = Array.from({ length: 18 }, (_, i) => {
        const r = 24 + (i % 5) * 11 + Math.random() * 14;
        return {
          x: i < 6 ? r + 20 + i * 18 : r + Math.random() * Math.max(200, canvas.width - 2 * r),
          y: i < 6 ? canvas.height - r - 20 - (i % 3) * 14 : r + Math.random() * Math.max(200, canvas.height - 2 * r),
          vx: (i < 6 ? 1.8 : Math.random() - 0.5) * 2.3,
          vy: (i < 6 ? -1.7 : Math.random() - 0.5) * 2.3,
          r,
          hue: (i * 42) % 360,
        };
      });

      const drawBubbles = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < bubbles.length; i++) {
          const b = bubbles[i];
          b.x += b.vx;
          b.y += b.vy;
          b.hue = (b.hue + 0.3) % 360;
          if (b.x - b.r < 0) {
            b.x = b.r;
            b.vx = Math.abs(b.vx);
          } else if (b.x + b.r > canvas.width) {
            b.x = canvas.width - b.r;
            b.vx = -Math.abs(b.vx);
          }
          if (b.y - b.r < 0) {
            b.y = b.r;
            b.vy = Math.abs(b.vy);
          } else if (b.y + b.r > canvas.height) {
            b.y = canvas.height - b.r;
            b.vy = -Math.abs(b.vy);
          }
          for (let j = i + 1; j < bubbles.length; j++) {
            const o = bubbles[j];
            const dx = o.x - b.x;
            const dy = o.y - b.y;
            const dist = Math.hypot(dx, dy);
            const minD = b.r + o.r;
            if (dist > 0 && dist < minD) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = (minD - dist) * 0.5;
              b.x -= nx * overlap;
              b.y -= ny * overlap;
              o.x += nx * overlap;
              o.y += ny * overlap;
              const dvx = b.vx - o.vx;
              const dvy = b.vy - o.vy;
              const dot = dvx * nx + dvy * ny;
              if (dot > 0) {
                b.vx -= dot * nx;
                b.vy -= dot * ny;
                o.vx += dot * nx;
                o.vy += dot * ny;
              }
            }
          }

          const grad = ctx.createRadialGradient(
            b.x - b.r * 0.32,
            b.y - b.r * 0.32,
            b.r * 0.1,
            b.x,
            b.y,
            b.r,
          );
          grad.addColorStop(0, 'rgba(255,255,255,0.45)');
          grad.addColorStop(0.55, `hsla(${b.hue}, 85%, 72%, 0.14)`);
          grad.addColorStop(0.88, `hsla(${(b.hue + 90) % 360}, 90%, 75%, 0.42)`);
          grad.addColorStop(1, 'rgba(255,255,255,0.65)');

          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(
            b.x - b.r * 0.38,
            b.y - b.r * 0.38,
            b.r * 0.22,
            b.r * 0.11,
            -Math.PI / 4,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fill();
        }
        raf = requestAnimationFrame(drawBubbles);
      };
      raf = requestAnimationFrame(drawBubbles);
    } else if (activeMode === 'ribbons') {
      // Sweeping translucent 3D Aero glass light-ribbons twisting smoothly across obsidian space
      const ribbons = [
        { hue: 195, phase: 0.0, speed: 0.012, amp: 0.34, hist: [] as Array<{ x1: number; y1: number; x2: number; y2: number }> },
        { hue: 280, phase: 2.1, speed: 0.014, amp: 0.38, hist: [] as Array<{ x1: number; y1: number; x2: number; y2: number }> },
        { hue: 155, phase: 4.2, speed: 0.011, amp: 0.32, hist: [] as Array<{ x1: number; y1: number; x2: number; y2: number }> },
        { hue: 35, phase: 1.3, speed: 0.015, amp: 0.3, hist: [] as Array<{ x1: number; y1: number; x2: number; y2: number }> },
      ];
      let t = 0;
      const drawRibbons = () => {
        t += 1;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const rx = canvas.width * 0.44;
        const ry = canvas.height * 0.42;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const r of ribbons) {
          const a = t * r.speed + r.phase;
          const b = t * r.speed * 1.43 + r.phase;
          const x1 = cx + Math.sin(a) * rx;
          const y1 = cy + Math.cos(b) * ry * r.amp * 2.4;
          const x2 = cx + Math.cos(a * 0.85) * rx * 0.82;
          const y2 = cy + Math.sin(b * 1.15) * ry;
          r.hist.push({ x1, y1, x2, y2 });
          if (r.hist.length > 42) r.hist.shift();
          r.hue = (r.hue + 0.25) % 360;

          r.hist.forEach((seg, idx) => {
            const alpha = ((idx + 1) / r.hist.length) * 0.28;
            ctx.strokeStyle = `hsla(${(r.hue + idx * 1.4) % 360}, 95%, 64%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.quadraticCurveTo(cx + Math.sin(a + idx * 0.05) * 90, cy + Math.cos(b) * 70, seg.x2, seg.y2);
            ctx.stroke();
          });
        }
        ctx.restore();
        raf = requestAnimationFrame(drawRibbons);
      };
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      raf = requestAnimationFrame(drawRibbons);
    } else if (activeMode === 'text3d') {
      // Extruded 3D Text with authentic 1995/98 "volcano" Pacific Northwest Easter Egg
      const VOLCANOES = [
        'St. Helens',
        'Rainier',
        'Hood',
        'Baker',
        'Shasta',
        'Garibaldi',
        'Mazama',
        'Lassen',
        'Adams',
      ];
      const isVolcano = text3dValue.trim().toLowerCase() === 'volcano';
      let t = 0;
      const drawText3D = () => {
        t += 0.018;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const label = isVolcano
          ? VOLCANOES[Math.floor((t * 1000) / 3500) % VOLCANOES.length]
          : text3dValue.trim() || 'Windows Museum';
        const cx = canvas.width / 2 + Math.sin(t * 0.65) * Math.min(180, canvas.width * 0.14);
        const cy = canvas.height / 2 + Math.cos(t * 0.85) * Math.min(110, canvas.height * 0.12);
        const scaleX = 0.72 + Math.cos(t * 1.15) * 0.36;
        const tilt = Math.sin(t * 0.7) * 0.16;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.scale(scaleX, 1);
        const fontSize = Math.max(42, Math.min(96, Math.floor(canvas.width / 12)));
        ctx.font = `900 ${fontSize}px "Segoe UI", Tahoma, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 3D extrusion layers
        const depth = 16;
        for (let d = depth; d >= 1; d--) {
          const dx = d * Math.sin(t * 1.15) * 1.25;
          const dy = d * 0.65;
          if (isVolcano) {
            const g = Math.max(20, 140 - d * 7);
            ctx.fillStyle = `rgb(220, ${g}, 12)`;
          } else {
            const lum = Math.max(35, 190 - d * 9);
            ctx.fillStyle = `rgb(${lum - 20}, ${lum}, ${Math.min(255, lum + 45)})`;
          }
          ctx.fillText(label, dx, dy);
        }

        // Front specular face
        const fg = ctx.createLinearGradient(0, -fontSize / 2, 0, fontSize / 2);
        if (isVolcano) {
          fg.addColorStop(0, '#FEF08A');
          fg.addColorStop(0.5, '#F97316');
          fg.addColorStop(1, '#B91C1C');
        } else {
          fg.addColorStop(0, '#FFFFFF');
          fg.addColorStop(0.45, '#7DD3FC');
          fg.addColorStop(1, '#1D4ED8');
        }
        ctx.fillStyle = fg;
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.5;
        ctx.fillText(label, 0, 0);
        ctx.strokeText(label, 0, 0);
        ctx.restore();

        if (isVolcano) {
          ctx.fillStyle = 'rgba(253,224,71,0.75)';
          ctx.font = 'bold 12px "Courier New", monospace';
          ctx.fillText('VOLCANO EASTER EGG ACTIVE (CASCADE RANGE)', 18, 28);
        }

        raf = requestAnimationFrame(drawText3D);
      };
      raf = requestAnimationFrame(drawText3D);
    } else if (activeMode === 'flowerbox') {
      // Classic 1995 OpenGL 3D Flower Box morphing cube <-> spiky geometric star flower
      const verts: Array<[number, number, number]> = [];
      const quads: Array<{ idx: [number, number, number, number]; hue: number }> = [];
      const N = 4;
      const faces = [
        { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], hue: 205 },
        { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], hue: 345 },
        { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], hue: 135 },
        { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], hue: 45 },
        { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], hue: 280 },
        { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], hue: 18 },
      ];
      for (const f of faces) {
        const base = verts.length;
        for (let iy = 0; iy <= N; iy++) {
          for (let ix = 0; ix <= N; ix++) {
            const s = (ix / N) * 2 - 1;
            const tt = (iy / N) * 2 - 1;
            verts.push([
              f.n[0] + f.u[0] * s + f.v[0] * tt,
              f.n[1] + f.u[1] * s + f.v[1] * tt,
              f.n[2] + f.u[2] * s + f.v[2] * tt,
            ]);
          }
        }
        for (let iy = 0; iy < N; iy++) {
          for (let ix = 0; ix < N; ix++) {
            const a = base + iy * (N + 1) + ix;
            const b = a + 1;
            const c = a + N + 2;
            const d = a + N + 1;
            quads.push({ idx: [a, b, c, d], hue: f.hue + (ix + iy) * 8 });
          }
        }
      }

      let t = 0;
      const drawFlowerBox = () => {
        t += 0.022;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const bloom = Math.sin(t * 0.9); // -1..+1 morph between puffy sphere and spiky star-flower
        const ax = t * 0.65;
        const ay = t * 0.92;
        const cx = canvas.width / 2 + Math.sin(t * 0.35) * Math.min(120, canvas.width * 0.1);
        const cy = canvas.height / 2 + Math.cos(t * 0.42) * Math.min(80, canvas.height * 0.08);
        const scale = Math.min(canvas.width, canvas.height) * 0.24;

        const transformed = verts.map(([vx, vy, vz]) => {
          const r = Math.hypot(vx, vy, vz);
          const spike = 1 + bloom * (0.52 * (r - 1.25));
          const x0 = vx * spike;
          const y0 = vy * spike;
          const z0 = vz * spike;
          // Rotate Y
          const x1 = x0 * Math.cos(ay) + z0 * Math.sin(ay);
          const z1 = -x0 * Math.sin(ay) + z0 * Math.cos(ay);
          // Rotate X
          const y2 = y0 * Math.cos(ax) - z1 * Math.sin(ax);
          const z2 = y0 * Math.sin(ax) + z1 * Math.cos(ax);
          const p = 4.6 / (4.6 + z2);
          return { sx: cx + x1 * scale * p, sy: cy + y2 * scale * p, z: z2 };
        });

        const sorted = quads
          .map((q) => {
            const pts = q.idx.map((i) => transformed[i]);
            const avgZ = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
            return { pts, avgZ, hue: (q.hue + t * 18) % 360 };
          })
          .sort((a, b) => b.avgZ - a.avgZ);

        for (const q of sorted) {
          const shade = Math.max(28, Math.min(72, Math.round(54 - q.avgZ * 14)));
          ctx.beginPath();
          ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
          ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
          ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
          ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
          ctx.closePath();
          ctx.fillStyle = `hsl(${q.hue}, 82%, ${shade}%)`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        raf = requestAnimationFrame(drawFlowerBox);
      };
      raf = requestAnimationFrame(drawFlowerBox);
    } else if (activeMode === 'pipes') {
      // Iconic 3D Pipes Simulation + Occasional Teapot Joint Easter Egg
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const grid = 28;
      const palette = ['#38BDF8', '#EF4444', '#22C55E', '#FACC15', '#C084FC', '#F97316'];
      let color = palette[0];
      let px = Math.floor(canvas.width / 2 / grid) * grid;
      let py = Math.floor(canvas.height / 2 / grid) * grid;
      const dirs = [
        { dx: grid, dy: 0 },
        { dx: -grid, dy: 0 },
        { dx: 0, dy: grid },
        { dx: 0, dy: -grid },
      ];
      let dir = dirs[0];
      let steps = 0;

      const drawTeapot = (tx: number, ty: number) => {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.ellipse(0, 3, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(-5, -7, 10, 4);
        ctx.beginPath();
        ctx.arc(0, -8, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(11, 2);
        ctx.lineTo(17, -4);
        ctx.stroke();
        ctx.restore();
      };

      const stepTimer = window.setInterval(() => {
        steps++;
        if (steps > 220) {
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          steps = 0;
        }
        if (Math.random() < 0.32) {
          dir = dirs[Math.floor(Math.random() * dirs.length)];
          // Shiny elbow sphere or rare Teapot joint!
          if (Math.random() < 0.14) {
            drawTeapot(px, py);
          } else {
            const g = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, 9);
            g.addColorStop(0, '#FFFFFF');
            g.addColorStop(0.5, color);
            g.addColorStop(1, '#0F172A');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        let nx = px + dir.dx;
        let ny = py + dir.dy;
        if (nx < grid || nx > canvas.width - grid || ny < grid || ny > canvas.height - grid) {
          nx = Math.floor((Math.random() * (canvas.width - 2 * grid) + grid) / grid) * grid;
          ny = Math.floor((Math.random() * (canvas.height - 2 * grid) + grid) / grid) * grid;
          color = palette[Math.floor(Math.random() * palette.length)];
        } else {
          ctx.strokeStyle = color;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(nx, ny);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px - 2, py - 2);
          ctx.lineTo(nx - 2, ny - 2);
          ctx.stroke();
        }
        px = nx;
        py = ny;
      }, 65);

      return () => {
        window.clearInterval(stepTimer);
        window.removeEventListener('resize', resize);
      };
    } else if (activeMode === 'mystify') {
      // Mystify Your Mind wireframe polygons
      const makePoly = (color: string) => ({
        color,
        pts: Array.from({ length: 4 }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.2),
          vy: (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.2),
        })),
        trail: [] as Array<Array<{ x: number; y: number }>>,
      });
      const polys = [makePoly('#38BDF8'), makePoly('#F43F5E')];

      const drawMystify = () => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (const p of polys) {
          for (const pt of p.pts) {
            pt.x += pt.vx;
            pt.y += pt.vy;
            if (pt.x <= 0 || pt.x >= canvas.width) pt.vx = -pt.vx;
            if (pt.y <= 0 || pt.y >= canvas.height) pt.vy = -pt.vy;
          }
          p.trail.push(p.pts.map((pt) => ({ x: pt.x, y: pt.y })));
          if (p.trail.length > 10) p.trail.shift();

          p.trail.forEach((snap, idx) => {
            ctx.beginPath();
            snap.forEach((pt, i) => {
              if (i === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.closePath();
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = (idx + 1) / p.trail.length;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          });
          ctx.globalAlpha = 1;
        }
        raf = requestAnimationFrame(drawMystify);
      };
      raf = requestAnimationFrame(drawMystify);
    } else {
      // Classic 3D Starfield Simulation
      const stars = Array.from({ length: 180 }, () => ({
        x: (Math.random() - 0.5) * 1600,
        y: (Math.random() - 0.5) * 1000,
        z: Math.random() * 1000 + 50,
      }));

      const drawStars = () => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;

        for (const s of stars) {
          s.z -= 7.5;
          if (s.z <= 1) {
            s.x = (Math.random() - 0.5) * 1600;
            s.y = (Math.random() - 0.5) * 1000;
            s.z = 1000;
          }
          const k = 320 / s.z;
          const sx = cx + s.x * k;
          const sy = cy + s.y * k;
          if (sx >= 0 && sx <= canvas.width && sy >= 0 && sy <= canvas.height) {
            const size = Math.max(1, (1 - s.z / 1000) * 3.2);
            const bright = Math.min(255, Math.floor((1 - s.z / 1000) * 255));
            ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
            ctx.fillRect(sx, sy, size, size);
          }
        }
        raf = requestAnimationFrame(drawStars);
      };
      raf = requestAnimationFrame(drawStars);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [screensaverOpen, era, activeMode, forcedMode, useCanvasMode, text3dValue]);

  if (!screensaverOpen || booting || bsodOpen || lockOpen) return null;

  const isTransparent = useCanvasMode && activeMode === 'bubbles';

  return (
    <div
      data-testid="era-screensaver"
      className="fixed inset-0 select-none overflow-hidden"
      style={{
        zIndex: Z_LAYERS.screensaver,
        pointerEvents: 'auto',
      }}
    >
      {!useCanvasMode ? (
        <div
          className="w-full h-full flex flex-col items-start justify-end p-10 sm:p-14 text-white"
          style={{
            background:
              era === '8'
                ? 'linear-gradient(135deg, #004E64 0%, #008299 55%, #002C3E 100%)'
                : 'radial-gradient(circle at 70% 30%, #0F294A 0%, #050914 75%)',
          }}
        >
          <div className="text-6xl sm:text-7xl font-extralight tracking-tight tabular-nums">
            {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div className="text-xl sm:text-2xl font-light text-white/80 mt-1">
            {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <div className="text-xs text-white/45 mt-4">Move mouse or press any key to resume</div>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
          style={{
            background: isTransparent ? 'transparent' : '#000000',
          }}
        />
      )}

      {useCanvasMode && (
        <div
          data-ss-control="true"
          className="fixed bottom-4 right-4 left-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
        >
          {activeMode === 'text3d' ? (
            <label className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-black/80 border border-white/25 text-xs text-white">
              <span className="opacity-75">3D Text:</span>
              <input
                type="text"
                value={text3dValue}
                onChange={(e) => setText3dValue(e.target.value)}
                placeholder='Type "volcano"'
                className="w-36 px-2 py-0.5 rounded bg-slate-900 border border-sky-400/50 text-white outline-none text-xs"
              />
            </label>
          ) : (
            <span />
          )}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/75 border border-white/25 text-[11px] text-white">
            <span className="opacity-70 me-1">Mode:</span>
            {([
              ['bubbles', 'Bubbles'],
              ['ribbons', 'Ribbons'],
              ['text3d', '3D Text'],
              ['flowerbox', '3D Flower Box'],
              ['maze3d', '3D Maze'],
              ['pipes', '3D Pipes'],
              ['starfield', 'Starfield'],
              ['mystify', 'Mystify'],
            ] as const).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setForcedMode(m);
                  setScreensaverMode(m);
                }}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  activeMode === m ? 'bg-sky-500 text-white font-semibold' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
