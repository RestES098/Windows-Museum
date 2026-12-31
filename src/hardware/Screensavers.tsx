import React, { useEffect, useRef } from 'react';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const Screensavers: React.FC = () => {
  const active = useSystem((s) => s.activeScreensaver);
  const stopScreensaver = useSystem((s) => s.stopScreensaver);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const mountedAt = performance.now();
    let startPos: { x: number; y: number } | null = null;

    const dismiss = () => {
      if (performance.now() - mountedAt < 450) return;
      stopScreensaver();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (performance.now() - mountedAt < 450) return;
      if (!startPos) {
        startPos = { x: e.clientX, y: e.clientY };
        return;
      }
      if (Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y) > 14) {
        stopScreensaver();
      }
    };

    window.addEventListener('keydown', dismiss, true);
    window.addEventListener('pointerdown', dismiss, true);
    window.addEventListener('mousemove', onMouseMove, true);
    return () => {
      window.removeEventListener('keydown', dismiss, true);
      window.removeEventListener('pointerdown', dismiss, true);
      window.removeEventListener('mousemove', onMouseMove, true);
    };
  }, [active, stopScreensaver]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const syncSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    let raf = 0;

    // 1. 3D Starfield Simulation
    const stars = Array.from({ length: 220 }, () => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1200,
      z: Math.random() * 1000 + 10,
    }));

    // 2. Mystify Bouncing Polygons
    const polys = [0, 1].map((idx) => ({
      hue: idx * 160,
      pts: Array.from({ length: 4 }, () => ({
        x: 100 + Math.random() * (canvas.width - 200),
        y: 100 + Math.random() * (canvas.height - 200),
        vx: (Math.random() * 3 + 2) * (Math.random() < 0.5 ? -1 : 1),
        vy: (Math.random() * 3 + 2) * (Math.random() < 0.5 ? -1 : 1),
      })),
      history: [] as Array<Array<{ x: number; y: number }>>,
    }));

    // 3. Bouncing Windows Flag Logo
    const logo = {
      x: Math.max(40, canvas.width * 0.3),
      y: Math.max(40, canvas.height * 0.3),
      vx: 3.4,
      vy: 2.7,
      w: 120,
      h: 96,
      hue: 0,
    };

    const tick = () => {
      const w = canvas.width;
      const h = canvas.height;

      if (active === 'starfield') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;

        for (const s of stars) {
          const prevZ = s.z;
          s.z -= 10;
          if (s.z <= 5) {
            s.x = (Math.random() - 0.5) * 1600;
            s.y = (Math.random() - 0.5) * 1200;
            s.z = 1000;
            continue;
          }
          const sx = cx + (s.x / s.z) * 420;
          const sy = cy + (s.y / s.z) * 420;
          const px = cx + (s.x / prevZ) * 420;
          const py = cy + (s.y / prevZ) * 420;
          const size = Math.max(1, (1 - s.z / 1000) * 3.5);

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = size;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
      } else if (active === 'mystify') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);

        for (const poly of polys) {
          poly.hue = (poly.hue + 0.7) % 360;
          for (const p of poly.pts) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x <= 0 || p.x >= w) p.vx *= -1;
            if (p.y <= 0 || p.y >= h) p.vy *= -1;
          }
          poly.history.push(poly.pts.map((p) => ({ x: p.x, y: p.y })));
          if (poly.history.length > 9) poly.history.shift();

          poly.history.forEach((snap, idx) => {
            const alpha = (idx + 1) / poly.history.length;
            ctx.strokeStyle = `hsla(${poly.hue}, 90%, 60%, ${alpha})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            snap.forEach((pt, i) => {
              if (i === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.closePath();
            ctx.stroke();
          });
        }
      } else {
        // Bouncing Windows Logo
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);

        logo.x += logo.vx;
        logo.y += logo.vy;
        if (logo.x <= 0 || logo.x + logo.w >= w) {
          logo.vx *= -1;
          logo.hue = (logo.hue + 67) % 360;
        }
        if (logo.y <= 0 || logo.y + logo.h >= h) {
          logo.vy *= -1;
          logo.hue = (logo.hue + 67) % 360;
        }

        const panes = [
          { dx: 16, dy: 8, color: '#F25022' },
          { dx: 62, dy: 8, color: '#7FBA00' },
          { dx: 16, dy: 48, color: '#00A4EF' },
          { dx: 62, dy: 48, color: '#FFB900' },
        ];
        for (const p of panes) {
          ctx.fillStyle = p.color;
          ctx.fillRect(logo.x + p.dx, logo.y + p.dy, 38, 34);
        }
        ctx.fillStyle = `hsl(${logo.hue}, 90%, 78%)`;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Microsoft Windows', logo.x + logo.w / 2, logo.y + 94);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncSize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      data-testid={`screensaver-${active}`}
      className="fixed inset-0 bg-black cursor-none select-none"
      style={{ zIndex: Z_LAYERS.screensaver }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="fixed bottom-3 right-4 text-[11px] font-mono text-white/45 pointer-events-none">
        Screensaver ({active}) — Move mouse or press any key to wake
      </div>
    </div>
  );
};
