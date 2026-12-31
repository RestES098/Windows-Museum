/**
 * Phase 6A-2C: High-DPI 60fps Bespoke Living Mini-OS Cinema Canvas Engine
 * - Renders a distinct, choreographed animated miniature desktop for ALL 9 Windows eras
 *   (`1.0` through `11`), reacting live to every preview toggle (`Teal|Amber CRT`,
 *   `Default|Hot Dog`, `95|98 SE`, all 5 `XP` themes, `Aurora|Obsidian`,
 *   `Harmony|Sapphire`, `8.0|8.1`, `Light|Dark`, and `DEGAUSS`).
 * - Strict performance hygiene: DPR clamped <= 2, ResizeObserver, visibilitychange pause,
 *   full RAF cancellation on unmount / !isActive / pause, and single static frame under
 *   `reducedMotion`.
 * - Interactive click ripples styled per era + double-click enter callback.
 * - Zero Unicode emojis, zero raw dingbats, zero raw URLs.
 */
import React, { useEffect, useRef } from 'react';
import type { EraId } from '../../kernel/types';
import type { Win31ColorSchemeOption } from '../../system/systemSettingsStore';

export interface EraLiveCinemaCanvasProps {
  era: EraId;
  win9xEdition: '95' | '98';
  win8Edition: '8' | '8.1';
  xpVariant: string;
  darkMode: boolean;
  win31Scheme: Win31ColorSchemeOption;
  crtPhosphor: 'teal' | 'amber';
  vistaTint: 'aurora' | 'obsidian';
  win7Tint: 'harmony' | 'sapphire';
  clockLabel: string;
  isPlaying: boolean;
  isActive: boolean;
  reducedMotion: boolean;
  degaussSeq: number;
  accentHex: string;
  onDoubleClickEnter?: () => void;
}

interface RippleState {
  x: number;
  y: number;
  born: number;
  era: EraId;
}

interface SceneRenderState {
  era: EraId;
  win9xEdition: '95' | '98';
  win8Edition: '8' | '8.1';
  xpVariant: string;
  darkMode: boolean;
  win31Scheme: Win31ColorSchemeOption;
  crtPhosphor: 'teal' | 'amber';
  vistaTint: 'aurora' | 'obsidian';
  win7Tint: 'harmony' | 'sapphire';
  clockLabel: string;
  accentHex: string;
}

const STATIC_SHOWCASE_T = 4.2;
const RIPPLE_LIFE_MS = 650;
const DEGAUSS_LIFE_MS = 700;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawMiniWinFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: [string, string, string, string],
  skew = 0,
): void {
  const gap = Math.max(1, size * 0.1);
  const p = (size - gap) / 2;
  ctx.save();
  ctx.translate(x, y);
  if (skew !== 0) ctx.transform(1, skew, 0, 1, 0, 0);
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, p, p);
  ctx.fillStyle = colors[1];
  ctx.fillRect(p + gap, 0, p, p);
  ctx.fillStyle = colors[2];
  ctx.fillRect(0, p + gap, p, p);
  ctx.fillStyle = colors[3];
  ctx.fillRect(p + gap, p + gap, p, p);
  ctx.restore();
}

function drawClockHands(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  t: number,
  hourColor: string,
  minColor: string,
  secColor: string,
): void {
  const now = new Date();
  const sec = (now.getSeconds() + (t % 60) * 0.25) % 60;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  // Hour hand
  const hAng = (hr / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = hourColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hAng) * radius * 0.5, cy + Math.sin(hAng) * radius * 0.5);
  ctx.stroke();

  // Minute hand
  const mAng = (min / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = minColor;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mAng) * radius * 0.72, cy + Math.sin(mAng) * radius * 0.72);
  ctx.stroke();

  // Second hand
  const sAng = (sec / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = secColor;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sAng) * radius * 0.82, cy + Math.sin(sAng) * radius * 0.82);
  ctx.stroke();

  ctx.fillStyle = hourColor;
  ctx.beginPath();
  ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawWin1Scene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const amber = s.crtPhosphor === 'amber';
  const bg = amber ? '#140B00' : '#008080';
  const winBg = amber ? '#1C1000' : '#FFFFFF';
  const barActive = amber ? '#FFB000' : '#0000AA';
  const barText = amber ? '#140B00' : '#FFFFFF';
  const barIdle = amber ? '#7A4B00' : '#000000';
  const menuBg = amber ? '#2A1700' : '#D4D0C8';
  const ink = amber ? '#FFD166' : '#111111';
  const line = amber ? '#FFB000' : '#000000';
  const trayH = 20;
  const mainH = h - trayH;
  const leftW = Math.round(w * 0.56);
  const rightW = w - leftW;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Left Tiled Window: MS-DOS Executive
  ctx.fillStyle = winBg;
  ctx.fillRect(0, 0, leftW, mainH);
  ctx.fillStyle = barActive;
  ctx.fillRect(0, 0, leftW, 16);
  ctx.fillStyle = barText;
  ctx.font = 'bold 9px monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('MS-DOS Executive', 6, 8);
  ctx.fillText('=', leftW - 12, 8);

  // Menu strip
  ctx.fillStyle = menuBg;
  ctx.fillRect(0, 16, leftW, 13);
  ctx.fillStyle = ink;
  ctx.font = '8px monospace';
  ctx.fillText('File   View   Special', 6, 22.5);
  ctx.fillStyle = line;
  ctx.fillRect(0, 29, leftW, 1);

  // Drive & blinking C:\> WIN typing loop
  ctx.fillStyle = amber ? '#FFB000' : '#0000AA';
  ctx.font = 'bold 8.5px monospace';
  ctx.fillText('A:  [C:]  D:', 7, 40);

  const cmdStages = ['C:\\> ', 'C:\\> W', 'C:\\> WI', 'C:\\> WIN', 'C:\\> WIN', 'C:\\> WIN.COM'];
  const stageIdx = Math.floor(t * 2.1) % cmdStages.length;
  const cursorOn = Math.floor(t * 4) % 2 === 0;
  ctx.fillStyle = amber ? '#261400' : '#F1F5F9';
  ctx.fillRect(6, 48, leftW - 12, 14);
  ctx.strokeStyle = amber ? '#FFB000' : '#94A3B8';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(6, 48, leftW - 12, 14);
  ctx.fillStyle = amber ? '#FFE194' : '#0F172A';
  ctx.font = 'bold 8px monospace';
  const promptText = cmdStages[stageIdx] + (cursorOn ? '_' : '');
  ctx.fillText(promptText, 10, 55.5);

  // Classic 2-column file list with subtle roving selection bar
  const files = [
    'CALC.EXE', 'NOTEPAD.EXE',
    'CLOCK.EXE', 'PAINT.EXE',
    'REVERSI.EXE', 'WRITE.EXE',
    'CARDFILE.EXE', 'WIN.INI',
    'TERMINAL.EXE', 'README.TXT',
  ];
  const activeFile = Math.floor(t * 1.1) % files.length;
  ctx.font = '7.5px monospace';
  for (let i = 0; i < files.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const fx = 7 + col * Math.floor((leftW - 14) / 2);
    const fy = 72 + row * 14;
    if (fy > mainH - 10) break;
    if (i === activeFile) {
      ctx.fillStyle = amber ? '#FFB000' : '#0000AA';
      ctx.fillRect(fx - 2, fy - 6, Math.floor((leftW - 18) / 2), 12);
      ctx.fillStyle = amber ? '#140B00' : '#FFFFFF';
    } else {
      ctx.fillStyle = ink;
    }
    ctx.fillText(files[i], fx, fy);
  }

  // Right Pane Top: Live Analog Clock
  const clockH = Math.round(mainH * 0.44);
  ctx.fillStyle = winBg;
  ctx.fillRect(leftW, 0, rightW, clockH);
  ctx.fillStyle = barIdle;
  ctx.fillRect(leftW, 0, rightW, 14);
  ctx.fillStyle = amber ? '#FFF0C2' : '#FFFFFF';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('Clock', leftW + 6, 7);

  const cx = leftW + rightW / 2;
  const cy = 14 + (clockH - 14) / 2;
  const cr = Math.min(rightW, clockH - 18) * 0.4;
  ctx.fillStyle = amber ? '#261400' : '#F8FAFC';
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    ctx.fillStyle = line;
    ctx.fillRect(cx + Math.cos(ang) * (cr - 2.6) - 0.7, cy + Math.sin(ang) * (cr - 2.6) - 0.7, 1.4, 1.4);
  }
  drawClockHands(ctx, cx, cy, cr, t, ink, ink, amber ? '#FFE066' : '#DC2626');

  // Right Pane Bottom: Mini 8x8 Reversi with smoothly flipping turns
  const revY = clockH;
  const revH = mainH - clockH;
  ctx.fillStyle = amber ? '#120900' : '#E2E8F0';
  ctx.fillRect(leftW, revY, rightW, revH);
  ctx.fillStyle = barIdle;
  ctx.fillRect(leftW, revY, rightW, 14);
  ctx.fillStyle = amber ? '#FFF0C2' : '#FFFFFF';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('Reversi 8x8', leftW + 6, revY + 7);

  const boardSize = Math.min(rightW - 18, revH - 22);
  const bx = Math.round(leftW + (rightW - boardSize) / 2);
  const by = Math.round(revY + 14 + (revH - 14 - boardSize) / 2);
  const cell = boardSize / 8;
  ctx.fillStyle = amber ? '#2B1800' : '#00A859';
  ctx.fillRect(bx, by, boardSize, boardSize);
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.6;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(bx + i * cell, by);
    ctx.lineTo(bx + i * cell, by + boardSize);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by + i * cell);
    ctx.lineTo(bx + boardSize, by + i * cell);
    ctx.stroke();
  }

  const flipTargets: Array<[number, number, number]> = [
    [3, 3, 0], [3, 4, 1], [4, 3, 1], [4, 4, 0],
    [2, 3, 2], [2, 4, 3], [5, 3, 4], [5, 4, 5],
    [3, 2, 6], [4, 5, 7],
  ];
  const cycle = t % 6;
  for (const [r, c, idx] of flipTargets) {
    const px = bx + (c + 0.5) * cell;
    const py = by + (r + 0.5) * cell;
    let isWhite = (r + c) % 2 === 0;
    let scaleX = 1;
    if (idx >= 4) {
      const flipStart = 0.6 + (idx - 4) * 0.85;
      const dt = cycle - flipStart;
      if (dt > 0 && dt < 0.7) {
        const ang = (dt / 0.7) * Math.PI;
        scaleX = Math.max(0.15, Math.abs(Math.cos(ang)));
        isWhite = dt > 0.35 ? !isWhite : isWhite;
      } else if (dt >= 0.7) {
        isWhite = !isWhite;
      }
    } else if (idx === 1 && cycle > 1.8 && cycle < 2.5) {
      scaleX = Math.max(0.15, Math.abs(Math.cos(((cycle - 1.8) / 0.7) * Math.PI)));
      isWhite = cycle > 2.15;
    }
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scaleX, 1);
    ctx.fillStyle = amber
      ? isWhite ? '#FFCE54' : '#4D2C00'
      : isWhite ? '#FFFFFF' : '#111111';
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.8, cell * 0.36), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Tiling Dividers
  ctx.fillStyle = line;
  ctx.fillRect(leftW - 1, 0, 2, mainH);
  ctx.fillRect(leftW, clockH - 1, rightW, 2);

  // Bottom Icon Tray
  ctx.fillStyle = amber ? '#221200' : '#C0C0C0';
  ctx.fillRect(0, mainH, w, trayH);
  ctx.fillStyle = line;
  ctx.fillRect(0, mainH, w, 1);
  const trayItems = ['CLOCK', 'CALC', 'TERM'];
  ctx.font = 'bold 7.5px monospace';
  trayItems.forEach((lbl, idx) => {
    const ix = 6 + idx * 42;
    ctx.fillStyle = amber ? '#140B00' : '#FFFFFF';
    ctx.fillRect(ix, mainH + 4, 37, 12);
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(ix, mainH + 4, 37, 12);
    ctx.fillStyle = amber ? '#FFB000' : '#000000';
    ctx.fillText(lbl, ix + 5, mainH + 10.5);
  });
  ctx.fillStyle = amber ? '#FFD470' : '#000000';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(s.clockLabel, w - 34, mainH + 10.5);

  // Subtle CRT phosphor sweep beam
  const sweepY = (t * 48) % (h + 40) - 20;
  const sweepGrad = ctx.createLinearGradient(0, sweepY - 18, 0, sweepY + 18);
  sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sweepGrad.addColorStop(0.5, amber ? 'rgba(255,176,0,0.16)' : 'rgba(125,249,255,0.14)');
  sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(0, sweepY - 18, w, 36);
}

function drawWin31Scene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const hot = s.win31Scheme === 'hotdog';
  const plasma = s.win31Scheme === 'plasma';
  const fluor = s.win31Scheme === 'fluorescent';
  const desktopBg = hot ? '#FF0000' : plasma ? '#4C1D95' : fluor ? '#1A2E05' : '#008080';
  const winBg = hot ? '#FFFF00' : '#FFFFFF';
  const titleBg = hot ? '#000000' : plasma ? '#7E22CE' : fluor ? '#65A30D' : '#000080';
  const frameBg = hot ? '#FF0000' : '#C0C0C0';
  const ink = '#000000';

  ctx.fillStyle = desktopBg;
  ctx.fillRect(0, 0, w, h);

  // Program Manager shell window
  const mx = 16;
  const my = 10;
  const mw = w - 32;
  const mh = h - 20;
  ctx.fillStyle = frameBg;
  ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);
  ctx.fillStyle = winBg;
  ctx.fillRect(mx, my, mw, mh);

  // Title bar
  ctx.fillStyle = titleBg;
  ctx.fillRect(mx, my, mw, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 9px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Program Manager', mx + 18, my + 8);
  ctx.fillStyle = '#C0C0C0';
  ctx.fillRect(mx + 2, my + 2, 12, 12);
  ctx.fillStyle = '#000000';
  ctx.fillRect(mx + 5, my + 7, 6, 2);

  // Menu bar
  ctx.fillStyle = '#C0C0C0';
  ctx.fillRect(mx, my + 16, mw, 13);
  ctx.fillStyle = ink;
  ctx.font = '8px sans-serif';
  ctx.fillText('File   Options   Window   Help', mx + 6, my + 22.5);
  ctx.fillStyle = ink;
  ctx.fillRect(mx, my + 29, mw, 1);

  // Gliding MDI child window 1: Main
  const g1x = mx + 10 + Math.sin(t * 0.7) * 5;
  const g1y = my + 38 + Math.cos(t * 0.9) * 3;
  const g1w = Math.round(mw * 0.56);
  const g1h = mh - 50;
  ctx.fillStyle = hot ? '#FFFF00' : '#FFFFFF';
  ctx.fillRect(g1x, g1y, g1w, g1h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(g1x, g1y, g1w, g1h);
  ctx.fillStyle = titleBg;
  ctx.fillRect(g1x, g1y, g1w, 13);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText('Main', g1x + 6, g1y + 6.5);

  const mainIcons = [
    { lbl: 'FileMgr', c: '#D97706' },
    { lbl: 'Control', c: '#0284C7' },
    { lbl: 'Write', c: '#2563EB' },
    { lbl: 'Paint', c: '#DC2626' },
    { lbl: 'MS-DOS', c: '#111827' },
    { lbl: 'Clock', c: '#0D9488' },
  ];
  const hoverIdx = Math.floor(t * 0.95) % mainIcons.length;
  mainIcons.forEach((ic, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const ix = g1x + 14 + col * Math.floor((g1w - 28) / 3);
    const iy = g1y + 24 + row * 38;
    if (idx === hoverIdx) {
      ctx.fillStyle = hot ? '#000000' : '#000080';
      ctx.fillRect(ix - 6, iy - 3, 36, 30);
    }
    ctx.fillStyle = ic.c;
    ctx.fillRect(ix + 2, iy, 18, 14);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(ix + 2, iy, 18, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ix + 4, iy + 2, 14, 3);
    ctx.fillStyle = idx === hoverIdx ? '#FFFFFF' : ink;
    ctx.font = '6.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ic.lbl, ix + 11, iy + 21);
    ctx.textAlign = 'left';
  });

  // Mini Flying Windows starfield preview box in top-right MDI window
  const g2x = g1x + g1w + 8;
  const g2w = Math.max(66, mx + mw - g2x - 8);
  const g2y = my + 40;
  const g2h = g1h - 6;
  if (g2w > 46) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(g2x, g2y, g2w, g2h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(g2x, g2y, g2w, g2h);
    ctx.fillStyle = hot ? '#000000' : '#475569';
    ctx.fillRect(g2x, g2y, g2w, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 7px sans-serif';
    ctx.fillText('Scr: Stars', g2x + 5, g2y + 6.5);

    const scx = g2x + g2w / 2;
    const scy = g2y + 13 + (g2h - 13) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(g2x + 1, g2y + 13, g2w - 2, g2h - 14);
    ctx.clip();
    const flagPalette: [string, string, string, string][] = [
      ['#EF4444', '#22C55E', '#3B82F6', '#EAB308'],
      ['#38BDF8', '#A78BFA', '#34D399', '#F472B6'],
    ];
    for (let i = 0; i < 12; i++) {
      const progress = ((t * 0.65 + i * 0.17) % 1);
      const ang = i * 2.39996;
      const dist = progress * Math.max(g2w, g2h) * 0.62;
      const fx = scx + Math.cos(ang) * dist;
      const fy = scy + Math.sin(ang) * dist;
      const fSize = 2.5 + progress * 9;
      drawMiniWinFlag(ctx, fx - fSize / 2, fy - fSize / 2, fSize, flagPalette[i % 2]);
    }
    ctx.restore();
  }

  // Crisp gliding pixel arrow cursor targeting active icon
  const tCol = hoverIdx % 3;
  const tRow = Math.floor(hoverIdx / 3);
  const cxTarget = g1x + 24 + tCol * Math.floor((g1w - 28) / 3) + Math.sin(t * 2.4) * 5;
  const cyTarget = g1y + 30 + tRow * 38 + Math.cos(t * 1.9) * 3;
  ctx.save();
  ctx.translate(cxTarget, cyTarget);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 12);
  ctx.lineTo(3.2, 9.2);
  ctx.lineTo(5.8, 13.5);
  ctx.lineTo(7.4, 12.6);
  ctx.lineTo(4.9, 8.4);
  ctx.lineTo(8.8, 8.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWin9xScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const is98 = s.win9xEdition === '98';
  const tbH = 22;
  const deskH = h - tbH;

  if (is98) {
    const grad = ctx.createLinearGradient(0, 0, 0, deskH);
    grad.addColorStop(0, '#1B4B8A');
    grad.addColorStop(0.58, '#4E92DF');
    grad.addColorStop(1, '#107D82');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, deskH);

    // Drifting clouds
    const drawCloud = (bx: number, by: number, rx: number, ry: number, op: number) => {
      const cx = ((bx + t * 14) % (w + rx * 2.4)) - rx * 1.2;
      ctx.fillStyle = `rgba(255,255,255,${op})`;
      ctx.beginPath();
      ctx.ellipse(cx, by, rx, ry, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - rx * 0.45, by + ry * 0.2, rx * 0.6, ry * 0.7, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.48, by + ry * 0.16, rx * 0.56, ry * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(50, 26, 36, 10, 0.36);
    drawCloud(210, 18, 42, 11, 0.32);
    drawCloud(135, 48, 28, 8, 0.24);
  } else {
    ctx.fillStyle = '#008080';
    ctx.fillRect(0, 0, w, deskH);
  }

  // Left Window: My Computer with sweeping 3D storage pie
  const mcX = 12;
  const mcY = 12;
  const mcW = Math.round(w * 0.46);
  const mcH = deskH - 24;
  ctx.fillStyle = '#C0C0C0';
  ctx.fillRect(mcX, mcY, mcW, mcH);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1;
  ctx.strokeRect(mcX, mcY, mcW, mcH);
  ctx.fillStyle = '#000000';
  ctx.fillRect(mcX + 1, mcY + mcH, mcW, 1);
  ctx.fillRect(mcX + mcW, mcY + 1, 1, mcH);

  const mcBar = is98 ? ctx.createLinearGradient(mcX, 0, mcX + mcW, 0) : '#000080';
  if (typeof mcBar !== 'string') {
    mcBar.addColorStop(0, '#000080');
    mcBar.addColorStop(1, '#1084D0');
  }
  ctx.fillStyle = mcBar;
  ctx.fillRect(mcX + 2, mcY + 2, mcW - 4, 14);
  if (is98) {
    const segW = (mcW - 4) / 4;
    ['#EF4444', '#22C55E', '#3B82F6', '#EAB308'].forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.fillRect(mcX + 2 + idx * segW, mcY + 16, segW, 2.5);
    });
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 8px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(is98 ? 'My Computer (98 SE)' : 'My Computer (95)', mcX + 6, mcY + 9);

  // White interior
  const inY = mcY + (is98 ? 20 : 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(mcX + 4, inY, mcW - 8, mcH - (inY - mcY) - 4);
  ctx.strokeStyle = '#64748B';
  ctx.strokeRect(mcX + 4, inY, mcW - 8, mcH - (inY - mcY) - 4);

  // Animated 3D Storage Pie Chart
  const pieCx = mcX + mcW * 0.5;
  const pieCy = inY + (mcH - (inY - mcY) - 34) * 0.48;
  const rx = Math.min(34, mcW * 0.25);
  const ry = rx * 0.58;
  const usedRatio = 0.54 + Math.sin(t * 0.85) * 0.14;
  const endAng = usedRatio * Math.PI * 2;
  // Side depth extrusion
  ctx.fillStyle = '#1E40AF';
  ctx.beginPath();
  ctx.ellipse(pieCx, pieCy + 7, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#BE185D';
  ctx.beginPath();
  ctx.moveTo(pieCx, pieCy + 7);
  ctx.ellipse(pieCx, pieCy + 7, rx, ry, 0, 0, Math.min(Math.PI, endAng));
  ctx.closePath();
  ctx.fill();
  // Top face
  ctx.fillStyle = '#3B82F6';
  ctx.beginPath();
  ctx.ellipse(pieCx, pieCy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EC4899';
  ctx.beginPath();
  ctx.moveTo(pieCx, pieCy);
  ctx.ellipse(pieCx, pieCy, rx, ry, 0, 0, endAng);
  ctx.closePath();
  ctx.fill();

  const usedPct = Math.round(usedRatio * 100);
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 7.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`C: ${usedPct}% Used`, pieCx, inY + mcH - (inY - mcY) - 20);
  ctx.fillStyle = '#475569';
  ctx.font = '6.5px monospace';
  ctx.fillText(is98 ? 'FAT32 · IE5 · USB' : 'FAT16 · IE4', pieCx, inY + mcH - (inY - mcY) - 10);
  ctx.textAlign = 'left';

  // Top-Right Window: Miniature Disk Defragmenter compacting clusters live
  const dfX = mcX + mcW + 10;
  const dfW = w - dfX - 10;
  const dfY = 12;
  const dfH = Math.round(deskH * 0.56);
  ctx.fillStyle = '#C0C0C0';
  ctx.fillRect(dfX, dfY, dfW, dfH);
  ctx.strokeStyle = '#FFFFFF';
  ctx.strokeRect(dfX, dfY, dfW, dfH);
  ctx.fillStyle = '#000080';
  ctx.fillRect(dfX + 2, dfY + 2, dfW - 4, 13);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText('Disk Defragmenter', dfX + 5, dfY + 8.5);

  const gx = dfX + 6;
  const gy = dfY + 19;
  const gw = dfW - 12;
  const gh = dfH - 25;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(gx, gy, gw, gh);
  const cols = 14;
  const rows = 5;
  const cw = (gw - 4) / cols;
  const ch = (gh - 4) / rows;
  const totalCells = cols * rows;
  const progressCells = Math.floor((t * 11) % (totalCells + 10));
  for (let i = 0; i < totalCells; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    let color = '#E2E8F0';
    if (i < progressCells) {
      color = '#0000AA';
    } else if (i === progressCells) {
      color = '#22C55E';
    } else if (i === progressCells + 1) {
      color = '#EF4444';
    } else if ((i * 7 + 3) % 5 === 0) {
      color = '#DC2626';
    } else if ((i * 3 + 1) % 4 === 0) {
      color = '#2563EB';
    } else if ((i * 5) % 6 === 0) {
      color = '#0EA5E9';
    }
    ctx.fillStyle = color;
    ctx.fillRect(gx + 2 + col * cw + 0.5, gy + 2 + row * ch + 0.5, Math.max(2, cw - 1.4), Math.max(2, ch - 1.4));
  }

  // Bottom-Right: Mini Winamp 2.91 Spectrum Deck
  const waY = dfY + dfH + 6;
  const waH = deskH - waY - 10;
  ctx.fillStyle = '#18181B';
  ctx.fillRect(dfX, waY, dfW, waH);
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 1;
  ctx.strokeRect(dfX, waY, dfW, waH);
  ctx.fillStyle = '#27272A';
  ctx.fillRect(dfX + 1, waY + 1, dfW - 2, 10);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText('WINAMP 2.91', dfX + 5, waY + 6.5);

  const eqX = dfX + 6;
  const eqW = dfW - 12;
  const eqY = waY + 14;
  const eqH = Math.max(10, waH - 19);
  ctx.fillStyle = '#050508';
  ctx.fillRect(eqX, eqY, eqW, eqH);
  const bands = 12;
  const bw = (eqW - (bands - 1) * 1.5) / bands;
  for (let i = 0; i < bands; i++) {
    const lv = clamp(
      0.22 + Math.abs(Math.sin(t * 7.4 + i * 0.7)) * 0.56 + Math.abs(Math.cos(t * 4.2 - i * 0.45)) * 0.25,
      0.15,
      1,
    );
    const barH = Math.round(lv * (eqH - 2));
    const bx = eqX + i * (bw + 1.5);
    const g = ctx.createLinearGradient(0, eqY + eqH, 0, eqY);
    g.addColorStop(0, '#22C55E');
    g.addColorStop(0.65, '#FACC15');
    g.addColorStop(1, '#EF4444');
    ctx.fillStyle = g;
    ctx.fillRect(bx, eqY + eqH - 1 - barH, bw, barH);
  }

  // Beveled Taskbar
  ctx.fillStyle = '#C0C0C0';
  ctx.fillRect(0, deskH, w, tbH);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, deskH, w, 1.5);
  ctx.fillStyle = '#C0C0C0';
  ctx.fillRect(4, deskH + 3, 44, tbH - 6);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.strokeRect(4, deskH + 3, 44, tbH - 6);
  drawMiniWinFlag(ctx, 8, deskH + 6, 9, ['#EF4444', '#22C55E', '#3B82F6', '#EAB308'], -0.15);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 8.5px sans-serif';
  ctx.fillText('Start', 20, deskH + tbH / 2 + 0.5);

  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(54, deskH + 4, 42, tbH - 8);
  ctx.strokeStyle = '#64748B';
  ctx.strokeRect(54, deskH + 4, 42, tbH - 8);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 7px monospace';
  ctx.fillText(is98 ? '98 SE' : 'Win 95', 60, deskH + tbH / 2 + 0.5);

  ctx.strokeStyle = '#64748B';
  ctx.strokeRect(w - 40, deskH + 3, 36, tbH - 6);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 34, deskH + tbH / 2 + 0.5);
}

function drawXpScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const palettes: Record<string, { bar: string[]; title: string[]; pane: string; start: string[]; classic?: boolean; lightTitle?: boolean }> = {
    'Luna Blue': { bar: ['#3169C6', '#1E52B7', '#1941A5'], title: ['#2A7AE4', '#0A53D0', '#003CB5'], pane: '#6D8DF0', start: ['#5EB757', '#368D2E'] },
    'Olive Green': { bar: ['#9CAF62', '#7B8F45', '#5F7032'], title: ['#A8BA6E', '#869A4B', '#6E813B'], pane: '#BBC893', start: ['#C76832', '#9E4A1D'] },
    Silver: { bar: ['#E2E5EE', '#B4BAC9', '#8E95A8'], title: ['#ECEEF5', '#C2C7D6', '#9DA3B5'], pane: '#D6DAE4', start: ['#62B45A', '#3B8834'], lightTitle: true },
    Royale: { bar: ['#4E86D8', '#2457B3', '#10327D'], title: ['#5A96EB', '#2660C2', '#133B8F'], pane: '#628AD6', start: ['#6CD164', '#2D8A24'] },
    'Windows Classic': { bar: ['#D4D0C8', '#C0BCB3', '#B8B4AC'], title: ['#0A246A', '#3A6EA5', '#A6CAF0'], pane: '#ECE9D8', start: ['#D4D0C8', '#B8B4AC'], classic: true },
  };
  const pal = palettes[s.xpVariant] ?? palettes['Luna Blue'];
  const tbH = 22;
  const deskH = h - tbH;

  // Bliss Sky + Drifting Clouds
  const sky = ctx.createLinearGradient(0, 0, 0, deskH * 0.72);
  sky.addColorStop(0, '#1B5AD8');
  sky.addColorStop(0.65, '#72B4FA');
  sky.addColorStop(1, '#DCEEFF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, deskH);

  const cloud = (bx: number, by: number, rx: number, ry: number, spd: number) => {
    const cx = ((bx + t * spd) % (w + rx * 2.5)) - rx * 1.25;
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.ellipse(cx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - rx * 0.42, by + 3, rx * 0.56, ry * 0.65, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + rx * 0.46, by + 2, rx * 0.58, ry * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  cloud(48, 22, 34, 9, 10);
  cloud(210, 16, 40, 10, 7.5);
  cloud(130, 38, 25, 7, 13);

  // Rolling Bliss green hills
  ctx.fillStyle = '#5EB92E';
  ctx.beginPath();
  ctx.moveTo(0, deskH * 0.68);
  ctx.quadraticCurveTo(w * 0.3, deskH * 0.4, w * 0.62, deskH * 0.68);
  ctx.quadraticCurveTo(w * 0.85, deskH * 0.84, w, deskH * 0.56);
  ctx.lineTo(w, deskH);
  ctx.lineTo(0, deskH);
  ctx.closePath();
  ctx.fill();

  const hill = ctx.createLinearGradient(0, deskH * 0.55, w, deskH);
  hill.addColorStop(0, '#96DF42');
  hill.addColorStop(1, '#36871A');
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, deskH * 0.78);
  ctx.quadraticCurveTo(w * 0.42, deskH * 0.46, w * 0.78, deskH * 0.78);
  ctx.quadraticCurveTo(w * 0.92, deskH * 0.88, w, deskH * 0.68);
  ctx.lineTo(w, deskH);
  ctx.lineTo(0, deskH);
  ctx.closePath();
  ctx.fill();

  // Center-Left Luna Explorer Window with animated golden Rover
  const wx = 14;
  const wy = 16;
  const ww = Math.round(w * 0.62);
  const wh = deskH - 30;
  ctx.save();
  roundRectPath(ctx, wx, wy, ww, wh, pal.classic ? 0 : 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = pal.classic ? '#000000' : pal.title[1];
  ctx.lineWidth = pal.classic ? 1.5 : 1.8;
  ctx.stroke();
  ctx.clip();

  const tGrad = ctx.createLinearGradient(wx, wy, wx, wy + 18);
  tGrad.addColorStop(0, pal.title[0]);
  tGrad.addColorStop(0.55, pal.title[1]);
  tGrad.addColorStop(1, pal.title[2]);
  ctx.fillStyle = tGrad;
  ctx.fillRect(wx, wy, ww, 18);
  ctx.fillStyle = pal.lightTitle ? '#0F172A' : '#FFFFFF';
  ctx.font = 'bold 8.5px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`My Computer · ${s.xpVariant}`, wx + 8, wy + 9);

  // Red close button
  ctx.fillStyle = pal.classic ? '#C0C0C0' : '#E04343';
  ctx.fillRect(wx + ww - 14, wy + 4, 10, 10);
  ctx.fillStyle = pal.classic ? '#000000' : '#FFFFFF';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText('x', wx + ww - 11, wy + 9.2);

  // Left task pane
  const paneW = 68;
  ctx.fillStyle = pal.pane;
  ctx.fillRect(wx, wy + 18, paneW, wh - 18);

  // Animated Canvas Golden Rover (wagging tail, bounce, blink, speech bubble!)
  const rx = wx + paneW * 0.52;
  const bounce = Math.abs(Math.sin(t * 4.5)) * 3.5;
  const ry = wy + wh - 24 - bounce;
  const wag = Math.sin(t * 14) * 5;
  // Tail
  ctx.strokeStyle = '#C27803';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rx + 8, ry + 5);
  ctx.lineTo(rx + 15 + wag * 0.7, ry - 4);
  ctx.stroke();
  // Body & legs
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(rx, ry + 6, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D97706';
  ctx.fillRect(rx - 7, ry + 11, 3.5, 6);
  ctx.fillRect(rx + 3.5, ry + 11, 3.5, 6);
  // Head & floppy ears
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(rx - 2, ry - 4, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.ellipse(rx - 10, ry - 2, 3, 5.5, 0.25, 0, Math.PI * 2);
  ctx.ellipse(rx + 6, ry - 2, 3, 5.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Blinking eyes & nose
  const blink = (t % 3.2) > 3.04;
  ctx.fillStyle = '#111827';
  if (blink) {
    ctx.fillRect(rx - 6.5, ry - 5, 3, 1);
    ctx.fillRect(rx + 0.5, ry - 5, 3, 1);
  } else {
    ctx.beginPath();
    ctx.arc(rx - 5, ry - 5, 1.3, 0, Math.PI * 2);
    ctx.arc(rx + 2, ry - 5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(rx - 1.5, ry - 1.5, 2.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Red collar
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(rx - 7, ry + 2.5, 11, 2.3);
  // Pulsing Woof bubble
  const bubAlpha = 0.72 + Math.sin(t * 2.8) * 0.25;
  ctx.save();
  ctx.globalAlpha = bubAlpha;
  roundRectPath(ctx, wx + 8, wy + 26, 50, 15, 4);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = '#78350F';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Woof! Find?', wx + 33, wy + 34);
  ctx.textAlign = 'left';
  ctx.restore();

  // Right side drives inside Explorer
  const drvX = wx + paneW + 10;
  const drvLabels = [
    { lbl: 'Local Disk (C:)', c: '#3B82F6', pct: 0.62 },
    { lbl: 'Shared VFS (D:)', c: '#10B981', pct: 0.38 },
    { lbl: 'CD-ROM (F:)', c: '#F59E0B', pct: 0.8 },
  ];
  drvLabels.forEach((d, idx) => {
    const dy = wy + 30 + idx * 24;
    ctx.fillStyle = d.c;
    roundRectPath(ctx, drvX, dy, 16, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.fillText(d.lbl, drvX + 21, dy + 4);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(drvX + 21, dy + 9, Math.max(36, ww - paneW - 40), 4);
    ctx.fillStyle = d.c;
    ctx.fillRect(drvX + 21, dy + 9, Math.max(12, (ww - paneW - 40) * d.pct), 4);
  });
  ctx.restore();

  // Right Mini WMP 10 Capsule Visualizer
  const mpX = wx + ww + 10;
  const mpW = w - mpX - 10;
  const mpY = 26;
  const mpH = Math.min(82, deskH - 42);
  if (mpW > 56) {
    roundRectPath(ctx, mpX, mpY, mpW, mpH, 10);
    const mpGrad = ctx.createLinearGradient(mpX, mpY, mpX, mpY + mpH);
    mpGrad.addColorStop(0, '#1E3A8A');
    mpGrad.addColorStop(1, '#050814');
    ctx.fillStyle = mpGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(147,197,253,0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#BAE6FD';
    ctx.font = 'bold 7px sans-serif';
    ctx.fillText('WMP 10 · Live', mpX + 8, mpY + 10);

    const bars = 10;
    const vx = mpX + 7;
    const vw = mpW - 14;
    const vb = mpY + mpH - 12;
    const vh = mpH - 30;
    const bw = (vw - (bars - 1) * 1.5) / bars;
    for (let i = 0; i < bars; i++) {
      const lv = clamp(0.2 + Math.abs(Math.sin(t * 6.4 + i * 0.65)) * 0.62 + Math.abs(Math.cos(t * 3.1 + i)) * 0.2, 0.14, 1);
      const bh = lv * vh;
      const g = ctx.createLinearGradient(0, vb, 0, vb - vh);
      g.addColorStop(0, '#0EA5E9');
      g.addColorStop(1, '#34D399');
      ctx.fillStyle = g;
      ctx.fillRect(vx + i * (bw + 1.5), vb - bh, bw, bh);
    }
  }

  // Glossy XP Taskbar
  const tbGrad = ctx.createLinearGradient(0, deskH, 0, h);
  tbGrad.addColorStop(0, pal.bar[0]);
  tbGrad.addColorStop(0.5, pal.bar[1]);
  tbGrad.addColorStop(1, pal.bar[2]);
  ctx.fillStyle = tbGrad;
  ctx.fillRect(0, deskH, w, tbH);

  ctx.save();
  roundRectPath(ctx, -4, deskH, 58, tbH, pal.classic ? 0 : 10);
  const stGrad = ctx.createLinearGradient(0, deskH, 0, h);
  stGrad.addColorStop(0, pal.start[0]);
  stGrad.addColorStop(1, pal.start[1]);
  ctx.fillStyle = stGrad;
  ctx.fill();
  ctx.restore();
  drawMiniWinFlag(ctx, 8, deskH + 6, 10, ['#F97316', '#84CC16', '#38BDF8', '#FACC15'], -0.1);
  ctx.fillStyle = pal.classic ? '#000000' : '#FFFFFF';
  ctx.font = pal.classic ? 'bold 9px sans-serif' : 'italic bold 9.5px sans-serif';
  ctx.fillText('start', 22, deskH + tbH / 2 + 0.5);

  // Tray clock
  ctx.fillStyle = pal.classic ? '#C0C0C0' : 'rgba(14,116,144,0.45)';
  ctx.fillRect(w - 42, deskH + 1, 42, tbH - 1);
  ctx.fillStyle = pal.classic ? '#000000' : '#FFFFFF';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 33, deskH + tbH / 2 + 0.5);
}

function drawVistaScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const obs = s.vistaTint === 'obsidian';
  const tbH = 22;
  const deskH = h - tbH;

  const bg = ctx.createLinearGradient(0, 0, w, deskH);
  if (obs) {
    bg.addColorStop(0, '#02050A');
    bg.addColorStop(0.55, '#0F172A');
    bg.addColorStop(1, '#1E293B');
  } else {
    bg.addColorStop(0, '#021218');
    bg.addColorStop(0.5, '#065F46');
    bg.addColorStop(1, '#0C4A6E');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, deskH);

  // Flowing DreamScene Aurora Silk Ribbons
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    const yBase = deskH * (0.34 + r * 0.16);
    ctx.moveTo(-10, yBase);
    for (let x = -10; x <= w + 10; x += 18) {
      const y =
        yBase +
        Math.sin(x * 0.015 + t * (1.1 + r * 0.25) + r * 1.4) * 20 +
        Math.cos(x * 0.008 - t * 0.65 + r) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 10, deskH);
    ctx.lineTo(-10, deskH);
    ctx.closePath();
    ctx.fillStyle = obs
      ? `rgba(148,163,184,${0.08 + r * 0.03})`
      : r === 0
        ? 'rgba(45,212,191,0.22)'
        : r === 1
          ? 'rgba(56,189,248,0.18)'
          : 'rgba(16,185,129,0.22)';
    ctx.fill();
  }

  // 7 Iridescent 3D Soap Bubbles drifting & bouncing gently
  for (let i = 0; i < 7; i++) {
    const rad = 6 + (i % 3) * 3.8;
    const xPhase = t * (0.42 + (i % 3) * 0.14) + i * 1.1;
    const yPhase = t * (0.36 + (i % 4) * 0.09) + i * 1.7;
    const bx = 24 + ((Math.sin(xPhase) + 1) / 2) * (w - 92);
    const by = 18 + ((Math.cos(yPhase) + 1) / 2) * (deskH - 36);
    const grad = ctx.createRadialGradient(bx - rad * 0.3, by - rad * 0.3, 1, bx, by, rad);
    grad.addColorStop(0, 'rgba(255,255,255,0.45)');
    grad.addColorStop(0.6, obs ? 'rgba(203,213,225,0.14)' : 'rgba(94,234,212,0.18)');
    grad.addColorStop(1, obs ? 'rgba(255,255,255,0.48)' : 'rgba(167,139,250,0.48)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = obs ? 'rgba(226,232,240,0.55)' : 'rgba(153,246,228,0.68)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(bx - rad * 0.35, by - rad * 0.35, rad * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frosted Aero Glass Window with sweeping specular light streak
  const wx = 18;
  const wy = 22;
  const ww = w - 84;
  const wh = deskH - 42;
  ctx.save();
  roundRectPath(ctx, wx, wy, ww, wh, 8);
  ctx.fillStyle = obs ? 'rgba(15,23,42,0.65)' : 'rgba(4,28,36,0.56)';
  ctx.fill();
  ctx.strokeStyle = obs ? 'rgba(226,232,240,0.52)' : 'rgba(153,246,228,0.62)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.clip();

  // Title bar
  const titleG = ctx.createLinearGradient(wx, wy, wx, wy + 18);
  titleG.addColorStop(0, 'rgba(255,255,255,0.34)');
  titleG.addColorStop(1, obs ? 'rgba(15,23,42,0.65)' : 'rgba(15,118,110,0.5)');
  ctx.fillStyle = titleG;
  ctx.fillRect(wx, wy, ww, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 8.5px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Aero Glass · ${obs ? 'Obsidian' : 'Aurora'}`, wx + 9, wy + 9);

  // Content card
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(wx + 4, wy + 20, ww - 8, wh - 24);
  ctx.fillStyle = obs ? '#334155' : '#0F766E';
  ctx.fillRect(wx + 12, wy + 30, ww * 0.56, 7);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(wx + 12, wy + 42, ww * 0.42, 6);
  ctx.fillStyle = obs ? '#1E293B' : '#0D9488';
  roundRectPath(ctx, wx + 12, wy + 55, 96, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText('DreamScene · Tinker', wx + 19, wy + 63.5);

  // Diagonal specular sheen sweeping periodically
  const sx = wx - 60 + ((t * 58) % (ww + 160));
  const sheen = ctx.createLinearGradient(sx, wy, sx + 48, wy + wh);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(wx, wy, ww, wh);
  ctx.restore();

  // Right Glass Sidebar with Live Ticking Analog Clock
  const sbW = 54;
  const sbX = w - sbW;
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.fillRect(sbX, 0, sbW, deskH);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sbX, 0);
  ctx.lineTo(sbX, deskH);
  ctx.stroke();

  const clCx = sbX + sbW / 2;
  const clCy = 36;
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  ctx.strokeStyle = obs ? 'rgba(203,213,225,0.75)' : 'rgba(94,234,212,0.82)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(clCx, clCy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawClockHands(ctx, clCx, clCy, 16, t, '#FFFFFF', obs ? '#CBD5E1' : '#5EEAD4', '#FB7185');

  ctx.fillStyle = obs ? '#E2E8F0' : '#99F6E4';
  ctx.font = 'bold 6.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SIDEBAR', clCx, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRectPath(ctx, sbX + 8, 78, sbW - 16, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 8px sans-serif';
  ctx.fillText('22 C', clCx, 91);
  ctx.textAlign = 'left';

  // Obsidian Vista Taskbar + Breathing Start Orb
  ctx.fillStyle = 'rgba(3,8,16,0.92)';
  ctx.fillRect(0, deskH, w, tbH);
  ctx.strokeStyle = obs ? 'rgba(203,213,225,0.38)' : 'rgba(94,234,212,0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, deskH);
  ctx.lineTo(w, deskH);
  ctx.stroke();

  const glow = 6 + Math.sin(t * 2.6) * 4;
  ctx.save();
  ctx.shadowColor = obs ? '#CBD5E1' : '#2DD4BF';
  ctx.shadowBlur = glow;
  const orb = ctx.createRadialGradient(16, deskH + 8, 1, 16, deskH + tbH / 2, 9);
  orb.addColorStop(0, '#FFFFFF');
  orb.addColorStop(0.45, obs ? '#94A3B8' : '#14B8A6');
  orb.addColorStop(1, obs ? '#0F172A' : '#0369A1');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(16, deskH + tbH / 2, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawMiniWinFlag(ctx, 12.2, deskH + tbH / 2 - 3.8, 7.6, ['#F97316', '#84CC16', '#38BDF8', '#FACC15']);

  ctx.fillStyle = obs ? '#E2E8F0' : '#99F6E4';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 34, deskH + tbH / 2 + 0.5);
}

function drawWin7Scene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const sap = s.win7Tint === 'sapphire';
  const tbH = 24;
  const deskH = h - tbH;

  const bg = ctx.createLinearGradient(0, 0, w, deskH);
  if (sap) {
    bg.addColorStop(0, '#03112E');
    bg.addColorStop(0.55, '#1D4ED8');
    bg.addColorStop(1, '#60A5FA');
  } else {
    bg.addColorStop(0, '#072856');
    bg.addColorStop(0.55, '#0284C7');
    bg.addColorStop(1, '#38BDF8');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, deskH);

  // Harmony waves
  ctx.strokeStyle = 'rgba(224,242,254,0.52)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 14) {
    const y = deskH * 0.56 + Math.sin(x * 0.018 + t * 0.9) * 18;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Rising crystal bokeh circles
  for (let i = 0; i < 10; i++) {
    const bx = ((i * 39 + 18) % w);
    const by = deskH - (((t * (12 + (i % 4) * 5) + i * 26) % (deskH + 24)) - 12);
    const br = 4 + (i % 4) * 3.2;
    ctx.fillStyle = `rgba(224,242,254,${0.08 + (i % 3) * 0.05})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated Aero Snap Demonstration (glide right -> glowing 50% outline -> snap -> hold -> restore)
  const cyc = (t % 7.5) / 7.5;
  let snapPreview = 0;
  let wx = 34;
  let wy = 24;
  let ww = Math.round(w * 0.48);
  let wh = deskH - 46;
  if (cyc < 0.3) {
    const p = cyc / 0.3;
    const ease = p * p * (3 - 2 * p);
    wx = 34 + ease * (w - ww - 40);
    if (p > 0.65) snapPreview = (p - 0.65) / 0.35;
  } else if (cyc < 0.72) {
    wx = w / 2 + 2;
    wy = 2;
    ww = w / 2 - 4;
    wh = deskH - 4;
    snapPreview = cyc < 0.38 ? 1 - (cyc - 0.3) / 0.08 : 0;
  } else {
    const p = (cyc - 0.72) / 0.28;
    const ease = p * p * (3 - 2 * p);
    wx = (w / 2 + 2) + (34 - (w / 2 + 2)) * ease;
    wy = 2 + (24 - 2) * ease;
    ww = (w / 2 - 4) + (w * 0.48 - (w / 2 - 4)) * ease;
    wh = (deskH - 4) + ((deskH - 46) - (deskH - 4)) * ease;
  }

  if (snapPreview > 0.02) {
    ctx.save();
    ctx.globalAlpha = snapPreview;
    roundRectPath(ctx, w / 2 + 3, 3, w / 2 - 6, deskH - 6, 8);
    ctx.fillStyle = 'rgba(224,242,254,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // CPU Meter Gauge Gadget (top-left)
  const gx = 30;
  const gy = 30;
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.strokeStyle = 'rgba(224,242,254,0.68)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(gx, gy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const cpuPct = 0.28 + Math.abs(Math.sin(t * 1.4)) * 0.46;
  const nAng = Math.PI * 0.75 + cpuPct * Math.PI * 1.5;
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx, gy, 13, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + Math.cos(nAng) * 11, gy + Math.sin(nAng) * 11);
  ctx.stroke();
  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(cpuPct * 100)}%`, gx, gy + 11);
  ctx.textAlign = 'left';

  // Floating Aero Window
  ctx.save();
  roundRectPath(ctx, wx, wy, ww, wh, 7);
  ctx.fillStyle = sap ? 'rgba(30,58,138,0.34)' : 'rgba(186,230,253,0.28)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.36)';
  ctx.fillRect(wx, wy, ww, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 8px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Libraries · Aero Snap', wx + 7, wy + 8);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillRect(wx + 4, wy + 18, ww - 8, wh - 22);
  ctx.fillStyle = sap ? '#DBEAFE' : '#E0F2FE';
  ctx.fillRect(wx + 10, wy + 26, Math.max(24, (ww - 26) / 2), 20);
  ctx.fillRect(wx + 16 + (ww - 26) / 2, wy + 26, Math.max(24, (ww - 26) / 2), 20);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 6.5px sans-serif';
  ctx.fillText('Chess 3D', wx + 14, wy + 36);
  ctx.fillText('Purble', wx + 20 + (ww - 26) / 2, wy + 36);
  ctx.restore();

  // Superbar
  ctx.fillStyle = sap ? 'rgba(15,23,58,0.84)' : 'rgba(7,46,84,0.8)';
  ctx.fillRect(0, deskH, w, tbH);
  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.beginPath();
  ctx.moveTo(0, deskH);
  ctx.lineTo(w, deskH);
  ctx.stroke();

  const orb = ctx.createRadialGradient(17, deskH + 9, 1, 17, deskH + tbH / 2, 10);
  orb.addColorStop(0, '#FFFFFF');
  orb.addColorStop(0.5, '#38BDF8');
  orb.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(17, deskH + tbH / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  drawMiniWinFlag(ctx, 13, deskH + tbH / 2 - 4, 8, ['#F97316', '#84CC16', '#38BDF8', '#FACC15']);

  // Shimmering pinned Superbar tiles
  const tiles = ['#38BDF8', '#F59E0B', '#34D399'];
  tiles.forEach((col, idx) => {
    const tx = 36 + idx * 24;
    const pulse = 0.25 + Math.max(0, Math.sin(t * 2.2 - idx * 0.9)) * 0.35;
    roundRectPath(ctx, tx, deskH + 3, 19, tbH - 6, 3);
    ctx.fillStyle = `rgba(255,255,255,${pulse})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(tx + 5, deskH + 7, 9, 9);
  });

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 34, deskH + tbH / 2 + 0.5);
}

function drawWin8Scene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const is81 = s.win8Edition === '8.1';
  const tbH = 20;
  const deskH = h - tbH;

  // Strict 0px corners everywhere!
  const bg = ctx.createLinearGradient(0, 0, w, deskH);
  if (is81) {
    bg.addColorStop(0, '#1E1B4B');
    bg.addColorStop(0.55, '#312E81');
    bg.addColorStop(1, '#0C4A6E');
  } else {
    bg.addColorStop(0, '#073B4C');
    bg.addColorStop(1, '#0E4F6E');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, deskH);

  // Subtle diagonal rib lines in 8.1
  if (is81) {
    ctx.strokeStyle = 'rgba(56,189,248,0.14)';
    ctx.lineWidth = 4;
    for (let x = -deskH; x < w + deskH; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, deskH);
      ctx.lineTo(x + deskH * 0.6, 0);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 10px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Start · ${is81 ? 'Windows 8.1' : 'Windows 8.0'}`, 14, 16);

  // Staggered 3D perspective-flipping Live Tiles (fillRect only)
  const padX = 14;
  const gap = 5;
  const cols = 4;
  const tileW = (w - padX * 2 - 42 - gap * (cols - 1)) / cols;
  const tileH = 44;
  const row0Y = 30;
  const row1Y = row0Y + tileH + gap;

  const drawFlipTile = (
    x: number,
    y: number,
    tw: number,
    th: number,
    phase: number,
    frontBg: string,
    backBg: string,
    frontDraw: () => void,
    backDraw: () => void,
  ) => {
    const cyc = (t * 0.52 + phase) % 3.4;
    let scaleY = 1;
    let flipped = false;
    if (cyc > 2.6 && cyc < 3.4) {
      const p = (cyc - 2.6) / 0.8;
      const cos = Math.cos(p * Math.PI);
      scaleY = Math.max(0.06, Math.abs(cos));
      flipped = p > 0.5;
    }
    ctx.save();
    ctx.translate(x + tw / 2, y + th / 2);
    ctx.scale(1, scaleY);
    ctx.translate(-(x + tw / 2), -(y + th / 2));
    ctx.fillStyle = flipped ? backBg : frontBg;
    ctx.fillRect(x, y, tw, th);
    if (flipped) backDraw();
    else frontDraw();
    ctx.restore();
  };

  // Row 0: Mail (wide), Store, Photos
  drawFlipTile(
    padX, row0Y, tileW * 2 + gap, tileH, 0.2, '#0078D7', '#005A9E',
    () => {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(padX + 8, row0Y + 9, 18, 12);
      ctx.beginPath();
      ctx.moveTo(padX + 8, row0Y + 9);
      ctx.lineTo(padX + 17, row0Y + 16);
      ctx.lineTo(padX + 26, row0Y + 9);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('Mail · 3 unread', padX + 8, row0Y + 34);
    },
    () => {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.fillText('Hossein Eslami', padX + 8, row0Y + 16);
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '6.5px sans-serif';
      ctx.fillText("Collector's Ed.", padX + 8, row0Y + 30);
    },
  );
  drawFlipTile(
    padX + (tileW + gap) * 2, row0Y, tileW, tileH, 1.1, '#008299', '#0E7490',
    () => {
      const sx = padX + (tileW + gap) * 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(sx + 8, row0Y + 10, 12, 11);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.fillText('Store', sx + 8, row0Y + 34);
    },
    () => {
      const sx = padX + (tileW + gap) * 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('12', sx + 8, row0Y + 18);
      ctx.font = '6.5px sans-serif';
      ctx.fillText('Updates', sx + 8, row0Y + 33);
    },
  );
  drawFlipTile(
    padX + (tileW + gap) * 3, row0Y, tileW, tileH, 2.0, '#D24726', '#9A3412',
    () => {
      const px = padX + (tileW + gap) * 3;
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(px + tileW - 14, row0Y + 7, 7, 7);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.fillText('Photos', px + 8, row0Y + 34);
    },
    () => {
      const px = padX + (tileW + gap) * 3;
      ctx.fillStyle = '#FDBA74';
      ctx.fillRect(px, row0Y, tileW, tileH / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 7px sans-serif';
      ctx.fillText('Gallery', px + 8, row0Y + 34);
    },
  );

  // Row 1: Desktop, Weather (wide), IE 11
  ctx.fillStyle = '#008A00';
  ctx.fillRect(padX, row1Y, tileW, tileH);
  ctx.fillStyle = '#065F46';
  ctx.fillRect(padX + 6, row1Y + 8, tileW - 12, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText('Desktop', padX + 8, row1Y + 34);

  drawFlipTile(
    padX + tileW + gap, row1Y, tileW * 2 + gap, tileH, 0.7, '#6A00FF', '#4C1D95',
    () => {
      const wx = padX + tileW + gap;
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(wx + tileW * 1.5, row1Y + 18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('22 C', wx + 8, row1Y + 18);
      ctx.font = '7px sans-serif';
      ctx.fillText('Clear Sky', wx + 8, row1Y + 34);
    },
    () => {
      const wx = padX + tileW + gap;
      ctx.fillStyle = '#E0F2FE';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('19 C', wx + 8, row1Y + 18);
      ctx.font = '7px sans-serif';
      ctx.fillText('Evening Breeze', wx + 8, row1Y + 34);
    },
  );

  ctx.fillStyle = '#00ADEF';
  ctx.fillRect(padX + (tileW + gap) * 3, row1Y, tileW, tileH);
  ctx.fillStyle = '#082F49';
  ctx.font = 'bold 14px serif';
  ctx.fillText('e', padX + (tileW + gap) * 3 + 10, row1Y + 17);
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText('IE 11', padX + (tileW + gap) * 3 + 8, row1Y + 34);

  // Sliding black Charms Bar on right edge
  const charmSlide = Math.sin(t * 0.9) > -0.15 ? clamp((Math.sin(t * 0.9) + 0.15) * 1.8, 0, 1) : 0;
  const chW = 30;
  const chX = w - chW * charmSlide;
  ctx.fillStyle = '#050508';
  ctx.fillRect(chX, 0, chW, deskH);
  ctx.fillStyle = '#00ADEF';
  ctx.fillRect(chX, 0, 2, deskH);
  const charmLabels = ['S', '>', 'W', 'D', '*'];
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 8.5px monospace';
  ctx.textAlign = 'center';
  charmLabels.forEach((lbl, idx) => {
    ctx.fillText(lbl, chX + chW / 2, 22 + idx * 24);
  });
  ctx.textAlign = 'left';

  // Bottom bar (0px corners)
  ctx.fillStyle = '#0E121B';
  ctx.fillRect(0, deskH, w, tbH);
  ctx.fillStyle = '#00ADEF';
  ctx.fillRect(0, deskH, w, 1.5);
  if (is81) {
    drawMiniWinFlag(ctx, 8, deskH + 5, 10, ['#00ADEF', '#00ADEF', '#00ADEF', '#00ADEF']);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.fillText('Start Returns (8.1)', 22, deskH + tbH / 2 + 0.5);
  } else {
    ctx.fillStyle = '#22D3EE';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.fillText('Hot Corner (8.0)', 10, deskH + tbH / 2 + 0.5);
  }
  ctx.fillStyle = '#67E8F9';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 34, deskH + tbH / 2 + 0.5);
}

function drawWin10Scene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const dark = s.darkMode;
  const tbH = 22;
  const deskH = h - tbH;

  const bg = ctx.createLinearGradient(0, 0, w, deskH);
  if (dark) {
    bg.addColorStop(0, '#040B18');
    bg.addColorStop(0.58, '#0B2552');
    bg.addColorStop(1, '#0078D6');
  } else {
    bg.addColorStop(0, '#0E4B8F');
    bg.addColorStop(0.55, '#1976D2');
    bg.addColorStop(1, '#60A5FA');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, deskH);

  // Sweeping volumetric Hero light beams behind right-side perspective logo
  const beamShift = Math.sin(t * 0.7) * 14;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.56, deskH * 0.42);
  ctx.lineTo(w + 20, -10 + beamShift);
  ctx.lineTo(w + 20, deskH * 0.65 + beamShift);
  ctx.closePath();
  ctx.fillStyle = 'rgba(186,230,253,0.18)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.62, deskH * 0.48);
  ctx.lineTo(w + 20, deskH * 0.25 - beamShift);
  ctx.lineTo(w + 20, deskH + 10);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56,189,248,0.16)';
  ctx.fill();
  ctx.restore();

  // Perspective Windows 10 4-pane glass emblem
  ctx.save();
  ctx.fillStyle = dark ? 'rgba(96,165,250,0.52)' : 'rgba(224,242,254,0.72)';
  ctx.beginPath();
  ctx.moveTo(w * 0.62, 24);
  ctx.lineTo(w * 0.77, 17);
  ctx.lineTo(w * 0.77, 56);
  ctx.lineTo(w * 0.62, 56);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.79, 16);
  ctx.lineTo(w * 0.96, 8);
  ctx.lineTo(w * 0.96, 56);
  ctx.lineTo(w * 0.79, 56);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.62, 60);
  ctx.lineTo(w * 0.77, 60);
  ctx.lineTo(w * 0.77, 94);
  ctx.lineTo(w * 0.62, 86);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.79, 60);
  ctx.lineTo(w * 0.96, 60);
  ctx.lineTo(w * 0.96, 102);
  ctx.lineTo(w * 0.79, 95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Left Fluent Acrylic Start Panel with subtly breathing tiles
  const sx = 12;
  const sy = 22;
  const sw = Math.round(w * 0.44);
  const sh = deskH - 26;
  ctx.fillStyle = dark ? 'rgba(15,23,42,0.86)' : 'rgba(248,250,252,0.88)';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx, sy, sw, sh);
  ctx.fillStyle = dark ? '#F1F5F9' : '#0F172A';
  ctx.font = 'bold 7.5px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Fluent Acrylic · ${dark ? 'Dark' : 'Light'}`, sx + 7, sy + 10);

  const tileColors = ['#0078D7', '#008299', '#7C3AED', '#0284C7', '#10B981', '#0EA5E9'];
  const tw = (sw - 18) / 3;
  tileColors.forEach((c, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const breath = 0.78 + Math.sin(t * 2.1 + idx * 0.8) * 0.18;
    ctx.save();
    ctx.globalAlpha = breath;
    ctx.fillStyle = c;
    ctx.fillRect(sx + 6 + col * (tw + 3), sy + 20 + row * 28, tw, 24);
    ctx.restore();
  });

  // Mini Translucent PowerShell Terminal streaming live telemetry waves
  const tx = sx + sw + 10;
  const tw2 = w - tx - 10;
  const ty = 64;
  const th = deskH - ty - 10;
  if (tw2 > 68 && th > 46) {
    ctx.fillStyle = 'rgba(2,18,46,0.86)';
    ctx.fillRect(tx, ty, tw2, th);
    ctx.strokeStyle = 'rgba(56,189,248,0.58)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx, ty, tw2, th);
    ctx.fillStyle = '#012456';
    ctx.fillRect(tx + 1, ty + 1, tw2 - 2, 12);
    ctx.fillStyle = '#BAE6FD';
    ctx.font = 'bold 6.5px monospace';
    ctx.fillText('PS C:\\> telemetry', tx + 5, ty + 7);

    // Live cyan/emerald telemetry wave
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const px = tx + 5 + (i / 24) * (tw2 - 10);
      const py = ty + 28 + Math.sin(t * 5.2 + i * 0.55) * 7 + Math.cos(t * 2.6 - i * 0.3) * 3;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.font = '6.5px monospace';
    const pct = 18 + Math.round(Math.abs(Math.sin(t * 1.1)) * 62);
    ctx.fillText(`VFS OK · CPU ${pct}%`, tx + 5, ty + th - 10);
  }

  // Taskbar
  ctx.fillStyle = dark ? 'rgba(10,14,24,0.92)' : 'rgba(226,232,240,0.92)';
  ctx.fillRect(0, deskH, w, tbH);
  drawMiniWinFlag(ctx, 9, deskH + 6, 10, dark ? ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'] : ['#0078D4', '#0078D4', '#0078D4', '#0078D4']);
  ctx.fillStyle = dark ? '#1E293B' : '#FFFFFF';
  ctx.fillRect(26, deskH + 4, 72, tbH - 8);
  ctx.fillStyle = dark ? '#94A3B8' : '#475569';
  ctx.font = '6.5px sans-serif';
  ctx.fillText('Type to search', 32, deskH + tbH / 2 + 0.5);

  ctx.fillStyle = dark ? '#BAE6FD' : '#0F172A';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 34, deskH + tbH / 2 + 0.5);
}

function drawWin11Scene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  const dark = s.darkMode;
  const tbH = 24;
  const deskH = h - tbH;

  const bg = ctx.createLinearGradient(0, 0, w, deskH);
  if (dark) {
    bg.addColorStop(0, '#070C1D');
    bg.addColorStop(0.52, '#10204A');
    bg.addColorStop(1, '#0C3A5E');
  } else {
    bg.addColorStop(0, '#DBEAFE');
    bg.addColorStop(0.55, '#BFDBFE');
    bg.addColorStop(1, '#93C5FD');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, deskH);

  // Silky undulating Windows 11 Bloom petals
  const cx = w * 0.5;
  const cy = deskH * 0.62;
  const petals = [
    { rx: 92, ry: 42, phase: 0, rot: -0.25, c: dark ? 'rgba(37,99,235,0.44)' : 'rgba(59,130,246,0.42)' },
    { rx: 72, ry: 34, phase: 1.4, rot: 0.3, c: dark ? 'rgba(129,140,248,0.42)' : 'rgba(37,99,235,0.34)' },
    { rx: 60, ry: 28, phase: 2.8, rot: -0.5, c: dark ? 'rgba(96,205,255,0.44)' : 'rgba(96,165,250,0.48)' },
    { rx: 40, ry: 20, phase: 4.1, rot: 0.12, c: dark ? 'rgba(224,242,254,0.36)' : 'rgba(255,255,255,0.62)' },
  ];
  petals.forEach((p) => {
    ctx.save();
    ctx.translate(cx + Math.sin(t * 0.8 + p.phase) * 8, cy + Math.cos(t * 0.6 + p.phase) * 5);
    ctx.rotate(p.rot + Math.sin(t * 0.55 + p.phase) * 0.12);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.rx, p.ry + Math.sin(t * 1.1 + p.phase) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Floating rounded Fluent 2 Mica window with tabs & glowing Snap Layouts flyout
  const wx = 28;
  const wy = 20;
  const ww = w - 56;
  const wh = deskH - 40;
  ctx.save();
  roundRectPath(ctx, wx, wy, ww, wh, 10);
  ctx.fillStyle = dark ? 'rgba(20,28,46,0.82)' : 'rgba(255,255,255,0.82)';
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.clip();

  // Tab strip
  ctx.fillStyle = dark ? 'rgba(15,23,42,0.7)' : 'rgba(226,232,240,0.65)';
  ctx.fillRect(wx, wy, ww, 18);
  roundRectPath(ctx, wx + 8, wy + 3, 46, 15, 4);
  ctx.fillStyle = dark ? 'rgba(30,41,59,0.95)' : '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = dark ? '#F1F5F9' : '#0F172A';
  ctx.font = 'bold 7px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Home', wx + 18, wy + 10.5);
  ctx.fillStyle = dark ? '#94A3B8' : '#475569';
  ctx.fillText('Gallery', wx + 62, wy + 10.5);
  ctx.fillText('Mica · 24H2', wx + ww - 58, wy + 10.5);

  // Content Bento cards
  const cardGap = 6;
  const cw = (ww - 24 - cardGap * 2) / 3;
  const cards = [
    { title: 'Snap Layouts', c: '#38BDF8' },
    { title: 'Copilot AI', c: '#818CF8' },
    { title: 'Ctrl+K Hub', c: '#34D399' },
  ];
  cards.forEach((card, idx) => {
    const cx2 = wx + 12 + idx * (cw + cardGap);
    roundRectPath(ctx, cx2, wy + 28, cw, wh - 40, 6);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(241,245,249,0.9)';
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(148,163,184,0.35)';
    ctx.stroke();
    ctx.fillStyle = card.c;
    roundRectPath(ctx, cx2 + 7, wy + 35, cw * 0.52, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = dark ? '#E2E8F0' : '#0F172A';
    ctx.font = 'bold 6.5px sans-serif';
    ctx.fillText(card.title, cx2 + 7, wy + wh - 24);
  });

  // Glowing Floating Snap Layouts Flyout (top-right inside window)
  const flW = 64;
  const flH = 34;
  const flX = wx + ww - flW - 8;
  const flY = wy + 18;
  roundRectPath(ctx, flX, flY, flW, flH, 6);
  ctx.fillStyle = dark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)';
  ctx.fill();
  ctx.strokeStyle = '#60CDFF';
  ctx.lineWidth = 1;
  ctx.stroke();
  const activeSnap = Math.floor(t * 1.1) % 3;
  const drawMiniSnap = (ox: number, oy: number, rects: Array<[number, number, number, number]>, hi: boolean) => {
    rects.forEach(([rx, ry, rw, rh], ri) => {
      ctx.fillStyle = hi && ri === 0 ? '#38BDF8' : dark ? 'rgba(255,255,255,0.22)' : 'rgba(100,116,139,0.32)';
      ctx.fillRect(ox + rx, oy + ry, rw, rh);
    });
  };
  drawMiniSnap(flX + 5, flY + 8, [[0, 0, 7, 18], [9, 0, 7, 18]], activeSnap === 0);
  drawMiniSnap(flX + 24, flY + 8, [[0, 0, 10, 18], [12, 0, 4, 18]], activeSnap === 1);
  drawMiniSnap(flX + 43, flY + 8, [[0, 0, 7, 8], [9, 0, 7, 8], [0, 10, 7, 8], [9, 10, 7, 8]], activeSnap === 2);
  ctx.restore();

  // Centered Frosted Taskbar + gently lifting icons + Copilot Aura
  ctx.fillStyle = dark ? 'rgba(15,23,42,0.8)' : 'rgba(241,245,249,0.82)';
  ctx.fillRect(0, deskH, w, tbH);
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, deskH);
  ctx.lineTo(w, deskH);
  ctx.stroke();

  const iconColors = ['#60CDFF', '#FBBF24', '#38BDF8', '#818CF8', '#34D399'];
  const startX = w / 2 - (iconColors.length * 18) / 2;
  iconColors.forEach((c, idx) => {
    const lift = Math.max(0, Math.sin(t * 2.6 - idx * 0.7)) * 2.5;
    const ix = startX + idx * 18;
    const iy = deskH + 6 - lift;
    if (idx === 0) {
      drawMiniWinFlag(ctx, ix + 1, iy + 1, 10, ['#60CDFF', '#38BDF8', '#0EA5E9', '#2563EB']);
    } else if (idx === 3) {
      const aura = ctx.createRadialGradient(ix + 6, iy + 6, 1, ix + 6, iy + 6, 10);
      aura.addColorStop(0, 'rgba(129,140,248,0.95)');
      aura.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(ix + 6, iy + 6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ix + 6, iy + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      roundRectPath(ctx, ix + 1, iy + 1, 10, 10, 2.5);
      ctx.fillStyle = c;
      ctx.fill();
    }
  });

  ctx.fillStyle = dark ? '#CBD5E1' : '#334155';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText('22 C', 8, deskH + tbH / 2 + 0.5);
  ctx.fillStyle = dark ? '#E2E8F0' : '#0F172A';
  ctx.font = 'bold 7.5px monospace';
  ctx.fillText(s.clockLabel, w - 34, deskH + tbH / 2 + 0.5);
}

function drawEraScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, s: SceneRenderState): void {
  switch (s.era) {
    case '1.0':
      drawWin1Scene(ctx, w, h, t, s);
      break;
    case '3.1':
      drawWin31Scene(ctx, w, h, t, s);
      break;
    case '95':
      drawWin9xScene(ctx, w, h, t, s);
      break;
    case 'xp':
      drawXpScene(ctx, w, h, t, s);
      break;
    case 'vista':
      drawVistaScene(ctx, w, h, t, s);
      break;
    case '7':
      drawWin7Scene(ctx, w, h, t, s);
      break;
    case '8':
      drawWin8Scene(ctx, w, h, t, s);
      break;
    case '10':
      drawWin10Scene(ctx, w, h, t, s);
      break;
    case '11':
    default:
      drawWin11Scene(ctx, w, h, t, s);
      break;
  }
}

function drawRipples(ctx: CanvasRenderingContext2D, ripples: RippleState[], now: number, accentHex: string): void {
  for (const rp of ripples) {
    const p = (now - rp.born) / RIPPLE_LIFE_MS;
    if (p < 0 || p > 1) continue;
    const ease = 1 - Math.pow(1 - p, 2);
    const alpha = 1 - p;
    ctx.save();
    if (rp.era === '1.0' || rp.era === '3.1') {
      const r = 4 + ease * 34;
      ctx.strokeStyle = rp.era === '1.0' ? `rgba(255,215,0,${alpha})` : `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rp.x - r - 4, rp.y);
      ctx.lineTo(rp.x + r + 4, rp.y);
      ctx.moveTo(rp.x, rp.y - r - 4);
      ctx.lineTo(rp.x, rp.y + r + 4);
      ctx.globalAlpha = alpha * 0.55;
      ctx.stroke();
    } else if (rp.era === '95') {
      const sz = 6 + ease * 42;
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(rp.x - sz / 2, rp.y - sz / 2, sz, sz);
      ctx.strokeStyle = `rgba(0,0,128,${alpha * 0.7})`;
      ctx.strokeRect(rp.x - sz / 2 - 2, rp.y - sz / 2 - 2, sz + 4, sz + 4);
    } else if (rp.era === '8') {
      const sz = 8 + ease * 56;
      ctx.strokeStyle = `rgba(0,173,239,${alpha})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(rp.x - sz / 2, rp.y - sz / 2, sz, sz);
    } else if (rp.era === 'vista' || rp.era === '7') {
      const r1 = 6 + ease * 44;
      const r2 = 2 + ease * 26;
      ctx.strokeStyle = `rgba(186,230,253,${alpha * 0.9})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.75})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const r = 6 + ease * 48;
      const grad = ctx.createRadialGradient(rp.x, rp.y, 1, rp.x, rp.y, r);
      grad.addColorStop(0, `rgba(255,255,255,${alpha * 0.35})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentHex;
      ctx.globalAlpha = alpha * 0.8;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export const EraLiveCinemaCanvas: React.FC<EraLiveCinemaCanvasProps> = ({
  era,
  win9xEdition,
  win8Edition,
  xpVariant,
  darkMode,
  win31Scheme,
  crtPhosphor,
  vistaTint,
  win7Tint,
  clockLabel,
  isPlaying,
  isActive,
  reducedMotion,
  degaussSeq,
  accentHex,
  onDoubleClickEnter,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 320, h: 172 });
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(performance.now());
  const ripplesRef = useRef<RippleState[]>([]);
  const degaussStartRef = useRef<number>(-1);
  const lastDegaussSeqRef = useRef<number>(degaussSeq);
  const scheduleLoopRef = useRef<() => void>(() => {});

  const propsRef = useRef({
    era,
    win9xEdition,
    win8Edition,
    xpVariant,
    darkMode,
    win31Scheme,
    crtPhosphor,
    vistaTint,
    win7Tint,
    clockLabel,
    isPlaying,
    isActive,
    reducedMotion,
    accentHex,
  });
  propsRef.current = {
    era,
    win9xEdition,
    win8Edition,
    xpVariant,
    darkMode,
    win31Scheme,
    crtPhosphor,
    vistaTint,
    win7Tint,
    clockLabel,
    isPlaying,
    isActive,
    reducedMotion,
    accentHex,
  };

  useEffect(() => {
    if (degaussSeq > 0 && degaussSeq !== lastDegaussSeqRef.current) {
      lastDegaussSeqRef.current = degaussSeq;
      if (!reducedMotion) {
        degaussStartRef.current = performance.now();
        scheduleLoopRef.current();
      }
    }
  }, [degaussSeq, reducedMotion]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width || 320));
      const h = Math.max(90, Math.round(rect.height || 172));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w, h };
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
    };

    const renderFrame = (now: number) => {
      const p = propsRef.current;
      const { w, h } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const t = p.isPlaying ? (now - startTimeRef.current) / 1000 : STATIC_SHOWCASE_T;

      // Prune expired ripples
      ripplesRef.current = ripplesRef.current.filter((r) => now - r.born < RIPPLE_LIFE_MS);
      const dgElapsed = degaussStartRef.current >= 0 ? now - degaussStartRef.current : -1;
      const dgActive = dgElapsed >= 0 && dgElapsed < DEGAUSS_LIFE_MS;

      if (dgActive && !p.reducedMotion) {
        if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas');
        const off = offscreenRef.current;
        if (off.width !== canvas.width || off.height !== canvas.height) {
          off.width = canvas.width;
          off.height = canvas.height;
        }
        const octx = off.getContext('2d');
        if (octx) {
          octx.setTransform(dpr, 0, 0, dpr, 0, 0);
          octx.clearRect(0, 0, w, h);
          drawEraScene(octx, w, h, t, p);
          drawRipples(octx, ripplesRef.current, now, p.accentHex);

          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const amp = (1 - dgElapsed / DEGAUSS_LIFE_MS) * 14 * dpr;
          const slices = 22;
          const sh = canvas.height / slices;
          for (let i = 0; i < slices; i++) {
            const dx = Math.sin(dgElapsed * 0.045 + i * 0.72) * amp;
            ctx.drawImage(off, 0, i * sh, canvas.width, sh + 1, dx, i * sh, canvas.width, sh + 1);
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          return;
        }
      }

      if (!dgActive) degaussStartRef.current = -1;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawEraScene(ctx, w, h, t, p);
      if (ripplesRef.current.length > 0) {
        drawRipples(ctx, ripplesRef.current, now, p.accentHex);
      }
    };

    const stopLoop = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const tick = (now: number) => {
      rafRef.current = null;
      const p = propsRef.current;
      if (!p.isActive || document.hidden) return;
      renderFrame(now);
      const dgAlive = degaussStartRef.current >= 0 && now - degaussStartRef.current < DEGAUSS_LIFE_MS;
      const needMore = p.isPlaying || ripplesRef.current.length > 0 || dgAlive;
      if (needMore) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    const scheduleLoop = () => {
      const p = propsRef.current;
      if (!p.isActive || document.hidden) {
        stopLoop();
        return;
      }
      renderFrame(performance.now());
      const now = performance.now();
      const dgAlive = degaussStartRef.current >= 0 && now - degaussStartRef.current < DEGAUSS_LIFE_MS;
      if ((p.isPlaying || ripplesRef.current.length > 0 || dgAlive) && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    scheduleLoopRef.current = scheduleLoop;

    resizeCanvas();
    scheduleLoop();

    const ro = new ResizeObserver(() => {
      resizeCanvas();
      renderFrame(performance.now());
    });
    ro.observe(wrap);

    const onVis = () => {
      if (document.hidden) stopLoop();
      else scheduleLoop();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      stopLoop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Re-draw immediately and start/stop loop whenever visual/playback props change
  useEffect(() => {
    scheduleLoopRef.current();
  }, [
    era,
    win9xEdition,
    win8Edition,
    xpVariant,
    darkMode,
    win31Scheme,
    crtPhosphor,
    vistaTint,
    win7Tint,
    clockLabel,
    isPlaying,
    isActive,
    reducedMotion,
    accentHex,
  ]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (!reducedMotion) {
      ripplesRef.current = [
        ...ripplesRef.current.slice(-7),
        { x, y, born: performance.now(), era },
      ];
      scheduleLoopRef.current();
    }
  };

  return (
    <div
      ref={wrapRef}
      data-testid={`diorama-canvas-${era}`}
      onClick={handleClick}
      onDoubleClick={() => onDoubleClickEnter?.()}
      className="relative w-full h-full cursor-pointer select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />
    </div>
  );
};
