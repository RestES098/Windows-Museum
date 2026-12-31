import { CREATOR_META } from '../config/creatorMeta';
import { ERA_CONFIG } from '../kernel/eraConfig';
import type { EraId } from '../kernel/types';
import { drawSleekCreatorSignature } from './CollectorCardExporter';

function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadTextFile(filename: string, content: string): void {
  const safeName = filename.toLowerCase().endsWith('.txt') ? filename : `${filename}.txt`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, safeName);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function paintWallpaperOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  era: EraId,
  wallpaperId: string,
  variant = 'Default',
): void {
  ctx.save();
  if (era === '1.0') {
    ctx.fillStyle = wallpaperId === 'royal' ? '#0000AA' : wallpaperId === 'amber' ? '#2B1800' : '#00AAAA';
    ctx.fillRect(0, 0, w, h);
    if (wallpaperId === 'royal') {
      ctx.fillStyle = '#55FFFF';
      for (let x = 0; x < w; x += 24) {
        for (let y = 0; y < h; y += 24) ctx.fillRect(x, y, 2, 2);
      }
    }
  } else if (era === '3.1') {
    ctx.fillStyle = wallpaperId === 'marble' ? '#475569' : '#C0C0C0';
    ctx.fillRect(0, 0, w, h);
  } else if (era === '95') {
    if (wallpaperId === 'clouds') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1D63B8');
      g.addColorStop(0.6, '#5CA4E8');
      g.addColorStop(1, '#BBE0FA');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      const drawCloud = (cx: number, cy: number, rx: number, ry: number) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(w * 0.22, h * 0.28, w * 0.14, h * 0.08);
      drawCloud(w * 0.3, h * 0.25, w * 0.1, h * 0.09);
      drawCloud(w * 0.72, h * 0.23, w * 0.16, h * 0.09);
      drawCloud(w * 0.5, h * 0.58, w * 0.22, h * 0.1);
    } else if (wallpaperId === 'midnight-grid') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#05081A');
      g.addColorStop(0.54, '#0F2942');
      g.addColorStop(1, '#04121E');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.54);
      ctx.lineTo(w, h * 0.54);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(6,182,212,0.45)';
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * (w * 0.05), h * 0.54);
        ctx.lineTo(w / 2 + i * (w * 0.18), h);
        ctx.stroke();
      }
    } else if (wallpaperId === 'golden-tiles') {
      ctx.fillStyle = '#785A28';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      const step = Math.max(48, Math.round(w / 20));
      for (let x = 0; x < w; x += step) {
        for (let y = 0; y < h; y += step) {
          ctx.fillStyle = '#B48A3E';
          ctx.beginPath();
          ctx.moveTo(x + step / 2, y + 4);
          ctx.lineTo(x + step - 4, y + step / 2);
          ctx.lineTo(x + step / 2, y + step - 4);
          ctx.lineTo(x + 4, y + step / 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = wallpaperId === 'circuit' ? '#0B3B2E' : '#008080';
      ctx.fillRect(0, 0, w, h);
    }
  } else if (era === 'xp') {
    if (wallpaperId === 'azul') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#023E8A');
      g.addColorStop(0.55, '#0096C7');
      g.addColorStop(0.58, '#0077B6');
      g.addColorStop(1, '#03045E');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (wallpaperId === 'autumn') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#7C2D12');
      g.addColorStop(0.5, '#D97706');
      g.addColorStop(1, '#451A03');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (wallpaperId === 'ascent') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0F172A');
      g.addColorStop(0.55, '#1E3A8A');
      g.addColorStop(1, '#0284C7');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(w * 0.76, h * 0.22, w * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.8);
      ctx.lineTo(w * 0.3, h * 0.45);
      ctx.lineTo(w * 0.65, h * 0.36);
      ctx.lineTo(w, h * 0.72);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    } else if (wallpaperId === 'red-moon-desert') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1E1B4B');
      g.addColorStop(0.5, '#7C2D12');
      g.addColorStop(1, '#C2410C');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.28, w * 0.07, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bliss
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
      sky.addColorStop(0, '#1E5FD8');
      sky.addColorStop(0.55, '#4F96F2');
      sky.addColorStop(1, '#9BD0FF');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(w * 0.22, h * 0.28, w * 0.13, h * 0.07, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.72, h * 0.24, w * 0.16, h * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      const hillBack = ctx.createLinearGradient(0, h * 0.45, 0, h);
      hillBack.addColorStop(0, '#65B83B');
      hillBack.addColorStop(1, '#286A14');
      ctx.fillStyle = hillBack;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.quadraticCurveTo(w * 0.35, h * 0.46, w * 0.72, h * 0.6);
      ctx.quadraticCurveTo(w * 0.88, h * 0.66, w, h * 0.56);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      const hillFront = ctx.createLinearGradient(0, h * 0.55, w, h);
      hillFront.addColorStop(0, '#84D442');
      hillFront.addColorStop(0.55, '#4EA32A');
      hillFront.addColorStop(1, '#286A14');
      ctx.fillStyle = hillFront;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.57);
      ctx.quadraticCurveTo(w * 0.35, h * 0.52, w * 0.62, h * 0.67);
      ctx.quadraticCurveTo(w * 0.82, h * 0.74, w, h * 0.68);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (era === 'vista' || era === '7') {
    const resolved = wallpaperId === 'default' ? (era === 'vista' ? 'aurora' : 'harmony') : wallpaperId;
    if (resolved === 'aurora') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#041A18');
      g.addColorStop(0.5, '#0A3A36');
      g.addColorStop(1, '#051329');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const r1 = ctx.createLinearGradient(0, h, w, 0);
      r1.addColorStop(0, 'rgba(16,185,129,0.08)');
      r1.addColorStop(0.5, 'rgba(52,211,153,0.58)');
      r1.addColorStop(1, 'rgba(167,243,208,0.12)');
      ctx.fillStyle = r1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.85);
      ctx.bezierCurveTo(w * 0.25, h * 0.6, w * 0.45, h * 0.2, w, h * 0.12);
      ctx.lineTo(w, h * 0.42);
      ctx.bezierCurveTo(w * 0.5, h * 0.48, w * 0.25, h * 0.85, 0, h);
      ctx.closePath();
      ctx.fill();
    } else if (resolved === 'nature-dew') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#064E3B');
      g.addColorStop(0.5, '#10B981');
      g.addColorStop(1, '#022C22');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (resolved === 'deep-ocean') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0284C7');
      g.addColorStop(0.5, '#0369A1');
      g.addColorStop(1, '#020617');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      const rg = ctx.createRadialGradient(w * 0.55, h * 0.48, w * 0.04, w * 0.55, h * 0.48, w * 0.65);
      rg.addColorStop(0, '#69C4FF');
      rg.addColorStop(0.45, '#1B7ED6');
      rg.addColorStop(1, '#0A3875');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
      // Glowing 4-pane Win 7 flag
      const cx = w * 0.5;
      const cy = h * 0.48;
      const s = Math.min(w, h) * 0.085;
      const colors = ['#F25022', '#7FBA00', '#00A4EF', '#FFB900'];
      const offs = [[-1.1, -1.1], [0.1, -1.1], [-1.1, 0.1], [0.1, 0.1]];
      offs.forEach(([ox, oy], i) => {
        ctx.fillStyle = colors[i];
        ctx.fillRect(cx + ox * s, cy + oy * s, s * 0.92, s * 0.92);
      });
    }
  } else if (era === '8') {
    ctx.fillStyle = wallpaperId === 'lines' ? '#D97706' : wallpaperId === 'teal' ? '#1E0954' : '#00ABA9';
    ctx.fillRect(0, 0, w, h);
  } else if (era === '10') {
    const isLight = wallpaperId === 'fluent-light' || (wallpaperId === 'default' && variant === 'Light');
    const rg = ctx.createRadialGradient(w * 0.7, h * 0.48, 20, w * 0.7, h * 0.48, w * 0.6);
    if (isLight) {
      rg.addColorStop(0, '#CFE8FF');
      rg.addColorStop(1, '#3B97F2');
    } else {
      rg.addColorStop(0, '#00BCF2');
      rg.addColorStop(0.4, '#0063B1');
      rg.addColorStop(1, '#020814');
    }
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Win 11 Bloom / Sunset
    if (wallpaperId === 'sunset-ribbon' || wallpaperId === 'glow') {
      const rg = ctx.createRadialGradient(w * 0.42, h * 0.58, 30, w * 0.42, h * 0.58, w * 0.65);
      rg.addColorStop(0, '#F97316');
      rg.addColorStop(0.45, '#9333EA');
      rg.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    } else {
      const isDark = wallpaperId === 'bloom-dark' ? true : wallpaperId === 'bloom-light' ? false : variant === 'Dark';
      const rg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.65);
      rg.addColorStop(0, isDark ? '#0B235A' : '#EBF4FF');
      rg.addColorStop(0.55, isDark ? '#051029' : '#CBE2FE');
      rg.addColorStop(1, isDark ? '#02050D' : '#9DC5FA');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      const drawPetal = (x: number, y: number, rx: number, ry: number, rot: number, col: string) => {
        ctx.save();
        ctx.rotate((rot * Math.PI) / 180);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawPetal(-w * 0.08, -h * 0.08, w * 0.16, h * 0.17, -28, isDark ? 'rgba(37,99,235,0.88)' : 'rgba(59,130,246,0.88)');
      drawPetal(w * 0.08, -h * 0.08, w * 0.16, h * 0.17, 28, isDark ? 'rgba(29,78,216,0.86)' : 'rgba(37,99,235,0.86)');
      drawPetal(-w * 0.1, h * 0.08, w * 0.15, h * 0.16, 22, isDark ? 'rgba(56,189,248,0.68)' : 'rgba(96,165,250,0.75)');
      drawPetal(w * 0.1, h * 0.08, w * 0.15, h * 0.16, -22, isDark ? 'rgba(59,130,246,0.78)' : 'rgba(37,99,235,0.78)');
      ctx.restore();
    }
  }
  ctx.restore();
}

export function downloadWallpaperPng(era: EraId, wallpaperId: string, variant = 'Default'): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  paintWallpaperOnCanvas(ctx, 1920, 1080, era, wallpaperId, variant);
  drawSleekCreatorSignature(ctx, {
    x: 1864,
    y: 1028,
    align: 'right',
    textColor: '#F8FAFC',
    mutedColor: '#E2E8F0',
    pillBg: 'rgba(7, 11, 20, 0.62)',
    pillBorder: 'rgba(255, 255, 255, 0.24)',
    showBadge: true,
    scale: 1,
  });
  triggerDownload(canvas.toDataURL('image/png'), `windows-${era}-${wallpaperId}-1080p.png`);
}

export function downloadDesktopSnapshotPng(opts: {
  era: EraId;
  wallpaperId: string;
  variant?: string;
  openWindows: string[];
  userName: string;
  lang: 'fa' | 'en';
}): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cfg = ERA_CONFIG[opts.era];
  const isRetroBezel = opts.era === '1.0' || opts.era === '3.1' || opts.era === '95' || opts.era === 'xp';

  // Outer museum frame backdrop
  const bg = ctx.createLinearGradient(0, 0, 1200, 900);
  bg.addColorStop(0, '#070B14');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 900);

  // Header badge
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px Segoe UI, Tahoma, sans-serif';
  ctx.fillText(`Windows OS Evolution Simulator — ${cfg.label} (${cfg.year})`, 60, 62);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '16px Segoe UI, Tahoma, sans-serif';
  ctx.fillText(`Explorer: ${opts.userName} • ${new Date().toLocaleDateString()} • 100% Procedural WebOS`, 60, 90);

  // Monitor Bezel
  ctx.fillStyle = isRetroBezel ? '#D6D3CE' : '#1E293B';
  ctx.beginPath();
  ctx.roundRect(60, 115, 1080, 680, isRetroBezel ? 24 : 18);
  ctx.fill();
  ctx.strokeStyle = isRetroBezel ? '#808080' : '#38BDF8';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner Desktop Screen
  ctx.save();
  ctx.beginPath();
  ctx.rect(96, 150, 1008, 595);
  ctx.clip();
  ctx.translate(96, 150);
  paintWallpaperOnCanvas(ctx, 1008, 595, opts.era, opts.wallpaperId, opts.variant);

  // Stylized active window card inside snapshot
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(190, 95, 620, 340);
  ctx.fillStyle = isRetroBezel ? '#000080' : '#0078D4';
  ctx.fillRect(190, 95, 620, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px Segoe UI, Tahoma, sans-serif';
  ctx.fillText(`${cfg.label} — Nostalgia Snapshot`, 206, 118);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 18px Segoe UI, Tahoma, sans-serif';
  ctx.fillText(`Active Era: ${cfg.label} (${cfg.year})`, 216, 175);
  ctx.font = '15px Segoe UI, Tahoma, sans-serif';
  ctx.fillStyle = '#334155';
  const appSummary =
    opts.openWindows.length > 0
      ? `Running Apps: ${opts.openWindows.slice(0, 5).join(', ')}`
      : 'Clean Desktop • Ready to Explore 40 Years of Computing';
  ctx.fillText(appSummary, 216, 215);
  ctx.fillText(CREATOR_META.editionBadgeEn, 216, 255);

  // Taskbar strip
  ctx.fillStyle = isRetroBezel ? '#C0C0C0' : 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(0, 555, 1008, 40);
  ctx.fillStyle = opts.era === 'xp' ? '#3C9D2F' : '#0078D4';
  ctx.fillRect(8, 561, 86, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px Segoe UI, sans-serif';
  ctx.fillText('Start', 32, 580);
  ctx.restore();

  // Bottom museum footer
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '15px Segoe UI, Tahoma, sans-serif';
  ctx.fillText(CREATOR_META.fullTitleEn, 60, 845);
  drawSleekCreatorSignature(ctx, {
    x: 1140,
    y: 830,
    align: 'right',
    textColor: '#F8FAFC',
    mutedColor: '#CBD5E1',
    showBadge: true,
    scale: 0.92,
  });

  triggerDownload(canvas.toDataURL('image/png'), `windows-${opts.era}-snapshot.png`);
}

export function downloadBsodPng(era: EraId): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isModern = era === '8' || era === '10' || era === '11';

  if (isModern) {
    ctx.fillStyle = era === '11' ? '#0B2249' : '#0078D7';
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '300 180px Segoe UI, sans-serif';
    ctx.fillText(':(', 220, 310);
    ctx.font = '300 44px Segoe UI, sans-serif';
    ctx.fillText('Your PC ran into a problem and needs to restart.', 220, 420);
    ctx.fillText("We're just collecting some error info, and then we'll restart for you.", 220, 480);
    ctx.font = '300 38px Segoe UI, sans-serif';
    ctx.fillText('100% complete', 220, 570);

    // Procedural QR code block
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(220, 640, 180, 180);
    ctx.fillStyle = era === '11' ? '#0B2249' : '#0078D7';
    const cells = [
      [1, 1, 5, 5], [11, 1, 5, 5], [1, 11, 5, 5],
      [7, 2, 2, 2], [8, 6, 3, 2], [7, 10, 4, 3],
      [12, 8, 3, 4], [10, 13, 4, 2], [3, 8, 3, 2],
    ];
    cells.forEach(([x, y, cw, ch]) => ctx.fillRect(220 + x * 10, 640 + y * 10, cw * 10, ch * 10));

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '26px Segoe UI, sans-serif';
    ctx.fillText('For more information about this issue and possible fixes, visit windows.com/stopcode', 430, 700);
    ctx.font = 'bold 28px Segoe UI, sans-serif';
    ctx.fillText('Stop code: CRITICAL_PROCESS_DIED', 430, 765);
  } else if (isClassic) {
    ctx.fillStyle = '#0000AA';
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(850, 240, 220, 48);
    ctx.fillStyle = '#0000AA';
    ctx.font = 'bold 34px Consolas, Courier New, monospace';
    ctx.fillText('Windows', 892, 276);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '30px Consolas, Courier New, monospace';
    ctx.fillText(
      era === '95'
        ? 'A fatal exception 0E has occurred at 0028:C0011E36 in VXD VMM(01) + 00010E36.'
        : 'Windows — A fatal error has occurred in the current session.',
      260,
      400,
    );
    ctx.fillText('The current application will be terminated.', 260, 455);
    ctx.fillText('*  Press any key to terminate the current application.', 260, 545);
    ctx.fillText('*  Press CTRL+ALT+DEL again to restart your computer.', 260, 600);
    ctx.fillText('Press any key to continue _', 730, 740);
  } else {
    ctx.fillStyle = '#000084';
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '28px Consolas, Courier New, monospace';
    const lines = [
      'A problem has been detected and Windows has been shut down to prevent damage',
      'to your computer.',
      '',
      'IRQL_NOT_LESS_OR_EQUAL',
      '',
      'If this is the first time you have seen this Stop error screen,',
      'restart your computer. If this screen appears again, follow these steps:',
      '',
      'Technical information:',
      '*** STOP: 0x0000000A (0x00000016, 0x00000002, 0x00000000, 0x804E3B92)',
      '',
      'Beginning dump of physical memory',
      'Physical memory dump complete: 100%',
    ];
    lines.forEach((line, idx) => ctx.fillText(line, 120, 140 + idx * 52));
  }

  drawSleekCreatorSignature(ctx, {
    x: 1860,
    y: 1020,
    align: 'right',
    textColor: '#F8FAFC',
    mutedColor: '#BAE6FD',
    pillBg: 'rgba(0, 0, 0, 0.36)',
    pillBorder: 'rgba(255, 255, 255, 0.24)',
    showBadge: true,
    scale: 1,
  });

  triggerDownload(canvas.toDataURL('image/png'), `windows-${era}-bsod-1080p.png`);
}
