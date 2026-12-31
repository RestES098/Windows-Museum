/**
 * Phase 6B-4: Hybrid WebGL2 GLSL + High-DPI Sculpted Foreground Cinema Canvas
 * - Bottom Layer: `IntroWebGLRenderer` (real-time GPU shaders for ALL 10 eras + ACES Filmic
 *   tone mapping, 9-tap separable GPU bloom, chromatic aberration, anamorphic flares & warp tunnel).
 * - Top Layer: Transparent native-DPR Canvas2D rendering razor-sharp sculpted hero emblems
 *   and frosted-glass museum artifacts with zero overlaps even when GPU scales dynamically.
 * - Zero-crash graceful fallback to pure Canvas2D atmospheres if WebGL2 unavailable,
 *   context lost, or Reduced Motion is active.
 * - Fixes ALL audited screenshot defects:
 *   * Win 11: spacious `Search museum...` <-> `Ctrl+K` (>=28px gap), caption below Explorer, safe Copilot lane.
 *   * Win 95/98: clean `Hover! 1995` glass card (zero arrow/text overlap), generous `Start` gap below flag.
 *   * Win 8.1: `Skype` orb strictly outside Metro tile wall + crisp 5-icon `Charms Bar` vector glyphs.
 *   * Win 10: diagonal-aligned backlit glass window synced with GPU diagonal Hero shafts.
 *   * Win XP: sculpted multi-tone `Talking Rover`, neon `3D Space Pinball` arcade table, silky flag sheen.
 * - Zero external assets, zero Unicode emojis, zero raw dingbats, zero dead code.
 */
import React, { useEffect, useRef } from 'react';
import {
  ACT_TRANSITION_TIMES,
  INTRO_ACTS,
  TOTAL_INTRO_DURATION,
  clamp,
  easeInOutCubic,
  easeInOutQuart,
  easeOutExpo,
  getActBlendWeight,
  lerp,
  smoothstep,
} from './introActsData';
import type { HardwareProfileSnapshot, IntroHardwareProfiler, TierRenderConfig } from './IntroHardwareProfiler';
import { TIER_CONFIGS } from './IntroHardwareProfiler';
import { IntroWebGLRenderer } from './IntroWebGLRenderer';

export interface IntroCinemaCanvasProps {
  timeRef: React.MutableRefObject<number>;
  dissolveProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  isPaused?: boolean;
  staticTimeSec?: number;
  profiler?: IntroHardwareProfiler;
  qualityTick?: number;
  onRegisterDraw?: (drawFn: (nowMs: number) => void) => void;
  onProfileChange?: (snapshot: HardwareProfileSnapshot) => void;
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
  visible: boolean;
}

function project3D(
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  fov = 560,
): ProjectedPoint {
  const denom = fov + z;
  if (denom <= 20) return { x: cx, y: cy, scale: 0, visible: false };
  const scale = fov / denom;
  return { x: cx + x * scale, y: cy + y * scale, scale, visible: true };
}

type MetroGlyph =
  | 'mail'
  | 'weather'
  | 'photos'
  | 'store'
  | 'calendar'
  | 'music'
  | 'ie'
  | 'desktop'
  | 'maps'
  | 'news'
  | 'people'
  | 'video'
  | 'camera'
  | 'xbox';

const METRO_TILES_14: Array<{
  col: number;
  row: number;
  color: string;
  backColor: string;
  glyph: MetroGlyph;
  phase: number;
}> = [
  { col: 0, row: 0, color: '#0078D7', backColor: '#005A9E', glyph: 'mail', phase: 0.1 },
  { col: 1, row: 0, color: '#008299', backColor: '#0E7490', glyph: 'store', phase: 0.65 },
  { col: 2, row: 0, color: '#D24726', backColor: '#9A3412', glyph: 'photos', phase: 1.2 },
  { col: 3, row: 0, color: '#EC4899', backColor: '#BE185D', glyph: 'music', phase: 1.75 },
  { col: 4, row: 0, color: '#6A00FF', backColor: '#4C1D95', glyph: 'video', phase: 2.3 },
  { col: 5, row: 0, color: '#008A00', backColor: '#065F46', glyph: 'maps', phase: 0.4 },
  { col: 6, row: 0, color: '#F59E0B', backColor: '#B45309', glyph: 'news', phase: 1.9 },
  { col: 0, row: 1, color: '#008A00', backColor: '#047857', glyph: 'desktop', phase: 0.9 },
  { col: 1, row: 1, color: '#5133AB', backColor: '#3B0764', glyph: 'weather', phase: 1.45 },
  { col: 2, row: 1, color: '#D97706', backColor: '#92400E', glyph: 'calendar', phase: 2.0 },
  { col: 3, row: 1, color: '#00ADEF', backColor: '#0369A1', glyph: 'ie', phase: 2.55 },
  { col: 4, row: 1, color: '#DC2626', backColor: '#991B1B', glyph: 'camera', phase: 0.5 },
  { col: 5, row: 1, color: '#0891B2', backColor: '#155E75', glyph: 'people', phase: 1.1 },
  { col: 6, row: 1, color: '#16A34A', backColor: '#166534', glyph: 'xbox', phase: 2.15 },
];

const FLYING_FLAGS = Array.from({ length: 34 }, (_, i) => ({
  angle: i * 2.399963,
  offset: hash01(i * 17 + 5),
  paletteIdx: i % 2,
  speed: 0.34 + hash01(i * 23 + 9) * 0.2,
}));

const SOAP_BUBBLES = Array.from({ length: 14 }, (_, i) => ({
  u: 0.06 + hash01(i * 19 + 4) * 0.88,
  v: hash01(i * 23 + 6),
  r: 8 + (i % 4) * 7,
  spd: 14 + (i % 5) * 6,
  ph: i * 1.1,
}));

const WARP_STREAKS_FALLBACK = Array.from({ length: 64 }, (_, i) => ({
  angle: (i / 64) * Math.PI * 2 + (hash01(i * 13 + 1) - 0.5) * 0.08,
  speed: 0.65 + hash01(i * 31 + 2) * 0.95,
  width: 1.1 + hash01(i * 47 + 4) * 2.2,
  seed: hash01(i * 61 + 8),
  color: i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#FDE68A' : '#60CDFF',
}));

const NINE_ERA_HALO_COLORS = [
  '#22D3EE',
  '#2DD4BF',
  '#3B82F6',
  '#4ADE80',
  '#10B981',
  '#38BDF8',
  '#A855F7',
  '#0EA5E9',
  '#60CDFF',
] as const;

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rad <= 0.2) {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    return;
  }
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

/** Frosted dark-glass exhibition frame with delicate 1px Fresnel rim & dedicated bottom caption strip. */
function drawArtifactPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  caption: string,
  accentHex: string,
  radius = 10,
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.52)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = 'rgba(6,12,28,0.72)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(224,242,254,0.28)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Subtle top accent glint
  ctx.strokeStyle = `${accentHex}88`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + radius, y + 0.6);
  ctx.lineTo(x + w - radius, y + 0.6);
  ctx.stroke();

  if (caption) {
    ctx.fillStyle = '#F1F5F9';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillText(caption, x + w / 2, y + h - 9.5);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }
  ctx.restore();
}

function drawFourPaneMini(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: [string, string, string, string],
  gapRatio = 0.12,
): void {
  const g = size * gapRatio;
  const p = (size - g) / 2;
  ctx.fillStyle = colors[0];
  ctx.fillRect(x, y, p, p);
  ctx.fillStyle = colors[1];
  ctx.fillRect(x + p + g, y, p, p);
  ctx.fillStyle = colors[2];
  ctx.fillRect(x, y + p + g, p, p);
  ctx.fillStyle = colors[3];
  ctx.fillRect(x + p + g, y + p + g, p, p);
}

function drawCardSuit(
  ctx: CanvasRenderingContext2D,
  suit: 'spade' | 'heart' | 'diamond' | 'club',
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (suit === 'heart') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.9);
    ctx.bezierCurveTo(-r * 1.15, r * 0.1, -r * 0.95, -r * 0.95, 0, -r * 0.32);
    ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.15, r * 0.1, 0, r * 0.9);
    ctx.fill();
  } else if (suit === 'diamond') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r * 0.95);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
  } else if (suit === 'spade') {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.bezierCurveTo(r * 1.05, -r * 0.05, r * 0.9, r * 0.65, 0, r * 0.3);
    ctx.bezierCurveTo(-r * 0.9, r * 0.65, -r * 1.05, -r * 0.05, 0, -r * 0.95);
    ctx.fill();
    ctx.fillRect(-r * 0.16, r * 0.25, r * 0.32, r * 0.62);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, -r * 0.35, r * 0.36, 0, Math.PI * 2);
    ctx.arc(-r * 0.36, r * 0.12, r * 0.34, 0, Math.PI * 2);
    ctx.arc(r * 0.36, r * 0.12, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.14, r * 0.22, r * 0.28, r * 0.62);
  }
  ctx.restore();
}

function drawPerspectiveBevelWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  skewY: number,
  title: string,
  mode: 'win31' | 'aero',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, skewY, 0, 1, 0, 0);

  if (mode === 'win31') {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3);
    ctx.fillStyle = '#000080';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, -w / 2 + 8, -h / 2 + 10.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-w / 2 + 4, -h / 2 + 20, w - 8, h - 24);
    const cols = ['#0284C7', '#D97706', '#DC2626', '#059669'];
    for (let i = 0; i < 4; i++) {
      const ix = -w / 2 + 14 + (i % 2) * (w * 0.42);
      const iy = -h / 2 + 28 + Math.floor(i / 2) * 28;
      ctx.fillStyle = cols[i];
      ctx.fillRect(ix, iy, 16, 12);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(ix, iy, 16, 12);
      ctx.fillStyle = '#334155';
      ctx.fillRect(ix - 2, iy + 15, 22, 3);
    }
  } else {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = 'rgba(224,242,254,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,242,254,0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    roundRectPath(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, 18, 7);
    const tg = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 + 18);
    tg.addColorStop(0, 'rgba(255,255,255,0.44)');
    tg.addColorStop(1, 'rgba(56,189,248,0.18)');
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, -w / 2 + 9, -h / 2 + 10);
    ctx.fillStyle = 'rgba(239,68,68,0.9)';
    ctx.fillRect(w / 2 - 20, -h / 2 + 4, 14, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fillRect(-w / 2 + 5, -h / 2 + 21, w - 10, h - 26);
    ctx.fillStyle = 'rgba(14,116,144,0.45)';
    ctx.fillRect(-w / 2 + 12, -h / 2 + 30, w * 0.56, 6);
    ctx.fillStyle = 'rgba(148,163,184,0.5)';
    ctx.fillRect(-w / 2 + 12, -h / 2 + 41, w * 0.4, 5);
    ctx.fillRect(-w / 2 + 12, -h / 2 + 51, w * 0.65, 5);
    ctx.fillStyle = 'rgba(56,189,248,0.32)';
    ctx.fillRect(-w / 2 + 12, -h / 2 + 63, w * 0.34, Math.max(8, h - 92));
  }
  ctx.restore();
}

function drawMetroGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: MetroGlyph,
  cx: number,
  cy: number,
  sz: number,
): void {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (glyph) {
    case 'mail':
      ctx.strokeRect(cx - sz * 0.55, cy - sz * 0.36, sz * 1.1, sz * 0.72);
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.55, cy - sz * 0.36);
      ctx.lineTo(cx, cy + sz * 0.08);
      ctx.lineTo(cx + sz * 0.55, cy - sz * 0.36);
      ctx.stroke();
      break;
    case 'weather':
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx - sz * 0.25, cy - sz * 0.14, sz * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx + sz * 0.12, cy + sz * 0.1, sz * 0.26, 0, Math.PI * 2);
      ctx.arc(cx - sz * 0.1, cy + sz * 0.16, sz * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'photos':
      ctx.strokeRect(cx - sz * 0.45, cy - sz * 0.36, sz * 0.9, sz * 0.72);
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.35, cy + sz * 0.28);
      ctx.lineTo(cx - sz * 0.05, cy - sz * 0.04);
      ctx.lineTo(cx + sz * 0.32, cy + sz * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + sz * 0.18, cy - sz * 0.12, sz * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'store':
      ctx.strokeRect(cx - sz * 0.38, cy - sz * 0.18, sz * 0.76, sz * 0.56);
      ctx.beginPath();
      ctx.arc(cx, cy - sz * 0.18, sz * 0.2, Math.PI, 0);
      ctx.stroke();
      break;
    case 'calendar':
      ctx.strokeRect(cx - sz * 0.4, cy - sz * 0.34, sz * 0.8, sz * 0.72);
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.4, cy - sz * 0.12);
      ctx.lineTo(cx + sz * 0.4, cy - sz * 0.12);
      ctx.stroke();
      ctx.fillRect(cx - sz * 0.16, cy + sz * 0.04, sz * 0.16, sz * 0.16);
      break;
    case 'music':
      ctx.beginPath();
      ctx.arc(cx - sz * 0.2, cy + sz * 0.2, sz * 0.15, 0, Math.PI * 2);
      ctx.arc(cx + sz * 0.26, cy + sz * 0.1, sz * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.06, cy + sz * 0.18);
      ctx.lineTo(cx - sz * 0.06, cy - sz * 0.34);
      ctx.lineTo(cx + sz * 0.4, cy - sz * 0.42);
      ctx.lineTo(cx + sz * 0.4, cy + sz * 0.08);
      ctx.stroke();
      break;
    case 'ie':
      ctx.font = `bold ${Math.round(sz * 1.15)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('e', cx, cy + 1);
      break;
    case 'desktop':
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(cx - sz * 0.48, cy - sz * 0.34, sz * 0.96, sz * 0.56);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - sz * 0.48, cy + sz * 0.22, sz * 0.96, sz * 0.14);
      break;
    case 'maps':
      ctx.beginPath();
      ctx.arc(cx, cy - sz * 0.12, sz * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.18, cy + sz * 0.06);
      ctx.lineTo(cx, cy + sz * 0.42);
      ctx.lineTo(cx + sz * 0.18, cy + sz * 0.06);
      ctx.stroke();
      break;
    case 'news':
      ctx.strokeRect(cx - sz * 0.42, cy - sz * 0.34, sz * 0.84, sz * 0.68);
      ctx.fillRect(cx - sz * 0.28, cy - sz * 0.18, sz * 0.56, sz * 0.14);
      ctx.fillRect(cx - sz * 0.28, cy + sz * 0.04, sz * 0.26, sz * 0.16);
      ctx.fillRect(cx + sz * 0.04, cy + sz * 0.04, sz * 0.24, sz * 0.06);
      break;
    case 'people':
      ctx.beginPath();
      ctx.arc(cx, cy - sz * 0.2, sz * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy + sz * 0.42, sz * 0.4, Math.PI, 0);
      ctx.fill();
      break;
    case 'video':
      ctx.strokeRect(cx - sz * 0.44, cy - sz * 0.32, sz * 0.88, sz * 0.64);
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.12, cy - sz * 0.16);
      ctx.lineTo(cx + sz * 0.2, cy);
      ctx.lineTo(cx - sz * 0.12, cy + sz * 0.16);
      ctx.closePath();
      ctx.fill();
      break;
    case 'camera':
      ctx.strokeRect(cx - sz * 0.46, cy - sz * 0.26, sz * 0.92, sz * 0.58);
      ctx.beginPath();
      ctx.arc(cx, cy + sz * 0.03, sz * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(cx - sz * 0.18, cy - sz * 0.4, sz * 0.36, sz * 0.14);
      break;
    case 'xbox':
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.24, cy - sz * 0.24);
      ctx.quadraticCurveTo(cx, cy, cx + sz * 0.24, cy + sz * 0.24);
      ctx.moveTo(cx + sz * 0.24, cy - sz * 0.24);
      ctx.quadraticCurveTo(cx, cy, cx - sz * 0.24, cy + sz * 0.24);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

/** Crisp Canvas2D fallback backdrop renderer (used only when WebGL2 unavailable / context lost / Reduced Motion). */
function drawCanvas2DFallbackBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  actIdx: number,
  alpha: number,
  t: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const palettes: Array<[string, string, string]> = [
    ['#042E38', '#03121E', '#050815'],
    ['#041B25', '#07404E', '#050815'],
    ['#0C2B63', '#1D6FC9', '#050815'],
    ['#1246A3', '#52A8F9', '#0F3D13'],
    ['#021218', '#064E3B', '#050815'],
    ['#041438', '#0284C7', '#050815'],
    ['#090D2E', '#1E1B4B', '#050815'],
    ['#040B1A', '#0B2E6B', '#050815'],
    ['#1B3A86', '#0B163A', '#050815'],
    ['#142C66', '#070D20', '#050815'],
  ];
  const [c0, c1, c2] = palettes[clamp(actIdx, 0, 9)];
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.34, 16, w * 0.5, h * 0.48, Math.max(w, h) * 0.78);
  grad.addColorStop(0, c0);
  grad.addColorStop(0.55, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Seamless rich Canvas2D silhouettes matching WebGL2 worlds during Frame-0 & 300ms crossfade
  if (actIdx === 0) {
    const horY = h * 0.58;
    ctx.strokeStyle = 'rgba(20,235,199,0.28)';
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 28, horY);
      ctx.lineTo(w * 0.5 + i * 165, h);
      ctx.stroke();
    }
    for (let j = 0; j < 6; j++) {
      const yy = horY + Math.pow((j + 0.5) / 6, 1.8) * (h - horY);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    }
    const hg = ctx.createLinearGradient(0, horY - 24, 0, horY + 24);
    hg.addColorStop(0, 'rgba(34,211,238,0)');
    hg.addColorStop(0.5, 'rgba(34,211,238,0.28)');
    hg.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, horY - 24, w, 48);
  } else if (actIdx === 3) {
    ctx.fillStyle = '#2E7D32';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.66);
    ctx.quadraticCurveTo(w * 0.3, h * 0.52, w * 0.65, h * 0.64);
    ctx.quadraticCurveTo(w * 0.85, h * 0.72, w, h * 0.58);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F3D13';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.5, h * 0.68, w, h * 0.76);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else if (actIdx === 4) {
    const aur = ctx.createLinearGradient(0, h * 0.14, w, h * 0.6);
    aur.addColorStop(0, 'rgba(16,185,129,0)');
    aur.addColorStop(0.35, 'rgba(16,185,129,0.28)');
    aur.addColorStop(0.7, 'rgba(56,189,248,0.22)');
    aur.addColorStop(1, 'rgba(129,140,248,0)');
    ctx.fillStyle = aur;
    ctx.fillRect(0, h * 0.12, w, h * 0.48);
  } else if (actIdx === 5) {
    // Win 7 sapphire harmony ribbons fallback
    const rib = ctx.createLinearGradient(0, h * 0.25, w, h * 0.65);
    rib.addColorStop(0, 'rgba(56,189,248,0)');
    rib.addColorStop(0.5, 'rgba(56,189,248,0.28)');
    rib.addColorStop(1, 'rgba(129,140,248,0)');
    ctx.fillStyle = rib;
    ctx.fillRect(0, h * 0.2, w, h * 0.45);
  } else if (actIdx === 6) {
    // Win 8.1 curved violet ribs fallback
    ctx.strokeStyle = 'rgba(168,85,247,0.24)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const yBase = h * (0.24 + i * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.quadraticCurveTo(w * 0.5, yBase + Math.sin(t + i) * 18, w, yBase - 14);
      ctx.stroke();
    }
  } else if (actIdx === 7) {
    // Win 10 diagonal cyan Hero light cone fallback
    const heroG = ctx.createLinearGradient(w * 0.42, h * 0.3, w * 0.96, h * 0.56);
    heroG.addColorStop(0, 'rgba(186,230,253,0.34)');
    heroG.addColorStop(0.55, 'rgba(14,165,233,0.18)');
    heroG.addColorStop(1, 'rgba(14,165,233,0)');
    ctx.fillStyle = heroG;
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.22);
    ctx.lineTo(w * 0.98, h * 0.44);
    ctx.lineTo(w * 0.94, h * 0.68);
    ctx.lineTo(w * 0.42, h * 0.38);
    ctx.closePath();
    ctx.fill();
  } else if (actIdx === 8) {
    const cx = w * 0.5;
    const cy = h * 0.34;
    const r = Math.min(w, h) * 0.32;
    const silk = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.08, cx, cy, r);
    silk.addColorStop(0, '#60CDFF');
    silk.addColorStop(0.45, '#1D4ED8');
    silk.addColorStop(0.85, '#1E1B4B');
    silk.addColorStop(1, 'rgba(5,8,21,0)');
    ctx.fillStyle = silk;
    ctx.beginPath();
    ctx.arc(cx, cy, r + Math.sin(t) * 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (actIdx === 9) {
    // Finale upper radial prism glow fallback
    const pg = ctx.createRadialGradient(w * 0.5, h * 0.265, 10, w * 0.5, h * 0.265, Math.min(w, h) * 0.34);
    pg.addColorStop(0, 'rgba(56,189,248,0.3)');
    pg.addColorStop(0.55, 'rgba(251,191,36,0.12)');
    pg.addColorStop(1, 'rgba(5,8,21,0)');
    ctx.fillStyle = pg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

// =========================================================================
// FOREGROUND HERO EMBLEMS & FROSTED GLASS MUSEUM ARTIFACTS (ALL 10 ACTS)
// =========================================================================

function drawAct1Win1Fg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t, 0, 5.5);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 5.5));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.7;
  const cy = (isNarrow ? h * 0.29 : h * 0.34) + py * 0.5;

  ctx.save();
  ctx.globalAlpha = alpha;

  const artEnter = easeOutExpo(clamp((lt - 0.45) / 1.0, 0, 1));
  if (!isNarrow) {
    // Left: MS-DOS Executive Holographic Terminal
    const lp = project3D(-Math.min(310, w * 0.26), 14 + Math.sin(lt * 1.1) * 5, 30 - artEnter * 30, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(lp.x, lp.y);
    ctx.scale(lp.scale, lp.scale);
    ctx.transform(1, 0.06, 0, 1, 0, 0);
    drawArtifactPlate(ctx, -104, -58, 208, 126, 'MS-DOS EXECUTIVE · 1985', '#22D3EE', 8);
    ctx.fillStyle = 'rgba(34,211,238,0.22)';
    ctx.fillRect(-96, -50, 192, 16);
    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('A:\\> SYSTEM INIT', -88, -39);
    const lines = ['C:\\> WIN', '640K RAM OK', 'REVERSI.EXE  CLOCK.EXE', 'WRITE.EXE    CALC.EXE'];
    lines.forEach((ln, li) => {
      if (Math.floor(lt * 2.5) < li) return;
      ctx.fillStyle = li === 0 ? '#6EE7B7' : '#BAE6FD';
      ctx.font = '9px monospace';
      ctx.fillText(ln, -88, -18 + li * 15);
    });
    if (Math.floor(lt * 4) % 2 === 0) {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-88, 39, 7, 9);
    }
    ctx.restore();

    // Right-top: Animated 8x8 Reversi 1985 board
    const rEnter = easeOutExpo(clamp((lt - 0.7) / 1.0, 0, 1));
    const rp = project3D(Math.min(295, w * 0.25), -44 + Math.cos(lt * 1.0) * 5, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(rp.x, rp.y);
    ctx.scale(rp.scale, rp.scale);
    drawArtifactPlate(ctx, -56, -54, 112, 114, 'REVERSI 1985', '#10B981', 10);
    const bs = 78;
    ctx.fillStyle = '#065F46';
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-bs / 2, -bs / 2 - 4, bs, bs);
    ctx.strokeRect(-bs / 2, -bs / 2 - 4, bs, bs);
    const cell = bs / 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 0.7;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(-bs / 2 + i * cell, -bs / 2 - 4);
      ctx.lineTo(-bs / 2 + i * cell, bs / 2 - 4);
      ctx.moveTo(-bs / 2, -bs / 2 - 4 + i * cell);
      ctx.lineTo(bs / 2, -bs / 2 - 4 + i * cell);
      ctx.stroke();
    }
    const discs: Array<[number, number, number]> = [
      [3, 3, 0], [4, 4, 0], [3, 4, 1], [4, 3, 1],
      [2, 3, 1], [5, 4, 0], [3, 2, 0], [4, 5, 1],
    ];
    discs.forEach(([dc, dr, base], di) => {
      const flip = di >= 4 ? Math.abs(Math.cos(lt * 1.8 + di * 0.7)) : 1;
      const isWhite = (di >= 4 && Math.sin(lt * 1.8 + di * 0.7) > 0 ? 1 - base : base) === 1;
      ctx.save();
      ctx.translate(-bs / 2 + (dc + 0.5) * cell, -bs / 2 - 4 + (dr + 0.5) * cell);
      ctx.scale(Math.max(0.12, flip), 1);
      ctx.fillStyle = isWhite ? '#F8FAFC' : '#020617';
      ctx.beginPath();
      ctx.arc(0, 0, cell * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isWhite ? '#94A3B8' : '#38BDF8';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    // Right-bottom: Live ticking CLOCK.EXE
    const cp = project3D(Math.min(295, w * 0.25), 62 + Math.sin(lt * 1.2) * 4, 50 - rEnter * 50, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(cp.x, cp.y);
    ctx.scale(cp.scale, cp.scale);
    drawArtifactPlate(ctx, -44, -40, 88, 86, 'CLOCK.EXE', '#22D3EE', 10);
    const cr = 25;
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(Math.cos(a) * (cr - 5) - 1, -6 + Math.sin(a) * (cr - 5) - 1, 2, 2);
    }
    const secA = -Math.PI / 2 + Math.floor(lt * 3) * (Math.PI / 30) * 2;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(-Math.PI / 2 + 2.3) * 12, -6 + Math.sin(-Math.PI / 2 + 2.3) * 12);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(-Math.PI / 2 + 0.9 + lt * 0.14) * 17, -6 + Math.sin(-Math.PI / 2 + 0.9 + lt * 0.14) * 17);
    ctx.stroke();
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(secA) * 19, -6 + Math.sin(secA) * 19);
    ctx.stroke();
    ctx.restore();
  }

  // Hero Emblem: Asymmetric 1985 Windows 1.0 4-Pane Frame
  const pReveal = easeOutExpo(clamp((lt - 0.35) / 1.35, 0, 1));
  const fw = Math.min(w, h) * (isNarrow ? 0.36 : 0.29) * lerp(0.55, 1, pReveal) * dolly;
  const fh = fw * 0.88;
  const splitX = -fw / 2 + fw * 0.38;
  const splitY = -fh / 2 + fh * 0.46;
  const gap = Math.max(4, fw * 0.044);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha * pReveal;
  ctx.shadowColor = '#22D3EE';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = 'rgba(125,211,252,0.75)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-fw / 2 - 8, -fh / 2 - 8, fw + 16, fh + 16);
  const panes: Array<[number, number, number, number, string]> = [
    [-fw / 2, -fh / 2, splitX - (-fw / 2) - gap / 2, splitY - (-fh / 2) - gap / 2, '#00A4EF'],
    [splitX + gap / 2, -fh / 2, fw / 2 - (splitX + gap / 2), splitY - (-fh / 2) - gap / 2, '#22D3EE'],
    [-fw / 2, splitY + gap / 2, splitX - (-fw / 2) - gap / 2, fh / 2 - (splitY + gap / 2), '#06B6D4'],
    [splitX + gap / 2, splitY + gap / 2, fw / 2 - (splitX + gap / 2), fh / 2 - (splitY + gap / 2), '#10B981'],
  ];
  panes.forEach(([x0, y0, pw, ph, c]) => {
    const g = ctx.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
    g.addColorStop(0, c);
    g.addColorStop(1, '#083344');
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, pw, ph);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, y0, pw, ph);
  });
  ctx.restore();

  ctx.restore();
}

function drawAct2Win31Fg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
  particleMult: number,
): void {
  const lt = clamp(t - 5.5, 0, 5.5);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 5.5));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.8;
  const cy = (isNarrow ? h * 0.29 : h * 0.34) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Crisp Flying Windows 3D star-streaks
  const palette: [string, string, string, string][] = [
    ['#EF4444', '#22C55E', '#3B82F6', '#EAB308'],
    ['#38BDF8', '#2DD4BF', '#A78BFA', '#F472B6'],
  ];
  const fCount = Math.max(8, Math.round(FLYING_FLAGS.length * particleMult));
  for (let i = 0; i < fCount; i++) {
    const f = FLYING_FLAGS[i];
    const d = (lt * f.speed + f.offset) % 1;
    const prevD = Math.max(0, d - 0.07);
    const r = Math.pow(d, 1.55) * Math.max(w, h) * 0.62;
    const pr = Math.pow(prevD, 1.55) * Math.max(w, h) * 0.62;
    const fx = cx + Math.cos(f.angle) * r;
    const fy = cy + Math.sin(f.angle) * r * 0.64;
    const a = smoothstep(0.08, 0.25, d) * (1 - smoothstep(0.84, 1, d));
    ctx.save();
    ctx.globalAlpha = alpha * a * 0.7;
    ctx.strokeStyle = 'rgba(125,211,252,0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(f.angle) * pr, cy + Math.sin(f.angle) * pr * 0.64);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    const sz = 4 + d * 15;
    drawFourPaneMini(ctx, fx - sz / 2, fy - sz / 2, sz, palette[f.paletteIdx], 0.14);
    ctx.restore();
  }

  const artEnter = easeOutExpo(clamp((lt - 0.45) / 1.0, 0, 1));
  if (!isNarrow) {
    // Left: Cascading Program Manager MDI windows
    const lp = project3D(-Math.min(295, w * 0.25), 14 + Math.sin(lt * 0.9) * 5, 30 - artEnter * 30, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    drawPerspectiveBevelWindow(ctx, lp.x - 10, lp.y - 12, 152 * lp.scale, 94 * lp.scale, 0.07, 'Accessories', 'win31');
    drawPerspectiveBevelWindow(ctx, lp.x + 8, lp.y + 8, 160 * lp.scale, 100 * lp.scale, 0.07, 'Program Manager', 'win31');
    ctx.restore();

    // Right-top: Frosted-framed Minesweeper grid
    const rEnter = easeOutExpo(clamp((lt - 0.7) / 1.0, 0, 1));
    const mp = project3D(Math.min(295, w * 0.25), -44 + Math.cos(lt * 0.9) * 5, 40 - rEnter * 40, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(mp.x, mp.y);
    ctx.scale(mp.scale, mp.scale);
    drawArtifactPlate(ctx, -56, -62, 112, 128, 'MINESWEEPER', '#2DD4BF', 10);
    const mw = 84;
    const mh = 96;
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(-mw / 2, -mh / 2 - 4, mw, mh);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-mw / 2 + 1, -mh / 2 - 3, mw - 2, mh - 2);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -mh / 2 + 8, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-3.2, -mh / 2 + 5.5, 1.8, 1.8);
    ctx.fillRect(1.4, -mh / 2 + 5.5, 1.8, 1.8);
    ctx.beginPath();
    ctx.arc(0, -mh / 2 + 8.5, 3.6, 0.2, Math.PI - 0.2);
    ctx.stroke();
    const labels = ['1', '2', '', 'F', '', '3', '1', '', '1', '2', '2', '', '', '', '1', 'F'];
    const lCols: Record<string, string> = { '1': '#0000FF', '2': '#008000', '3': '#FF0000' };
    const cs = 17.5;
    const gx0 = -cs * 2;
    const gy0 = -mh / 2 + 20;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = labels[r * 4 + c];
        const x0 = gx0 + c * cs;
        const y0 = gy0 + r * cs;
        ctx.fillStyle = val === '' || val === 'F' ? '#D1D5DB' : '#E2E8F0';
        ctx.fillRect(x0 + 1, y0 + 1, cs - 2, cs - 2);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(x0 + 1, y0 + 1, cs - 2, cs - 2);
        if (val === 'F') {
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.moveTo(x0 + 7.5, y0 + 3.5);
          ctx.lineTo(x0 + 13, y0 + 6.8);
          ctx.lineTo(x0 + 7.5, y0 + 10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(x0 + 6.5, y0 + 3.5, 1.3, 10);
        } else if (val) {
          ctx.fillStyle = lCols[val] ?? '#0F172A';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, x0 + cs / 2, y0 + cs / 2 + 0.5);
        }
      }
    }
    ctx.restore();

    // Right-bottom: Solitaire Ace cards inside frosted glass plate
    const sp = project3D(Math.min(295, w * 0.25), 68 + Math.sin(lt * 1.1) * 4, 48 - rEnter * 48, cx, cy);
    const suits: Array<'spade' | 'heart' | 'diamond' | 'club'> = ['spade', 'heart', 'diamond', 'club'];
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(sp.x, sp.y);
    ctx.scale(sp.scale, sp.scale);
    drawArtifactPlate(ctx, -64, -36, 128, 78, 'SOLITAIRE', '#60A5FA', 10);
    suits.forEach((suit, si) => {
      ctx.save();
      ctx.translate((si - 1.5) * (15 + Math.sin(lt * 1.4) * 2), -6 + Math.abs(si - 1.5) * 3);
      ctx.rotate((si - 1.5) * 0.14);
      roundRectPath(ctx, -14, -20, 28, 40, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = suit === 'heart' || suit === 'diamond' ? '#DC2626' : '#0F172A';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('A', -11, -11);
      drawCardSuit(ctx, suit, 0, 3, 6.5);
      ctx.restore();
    });
    ctx.restore();
  }

  // Hero Emblem: Waving Win 3.1 4-Color Flag
  const sz = Math.min(w, h) * (isNarrow ? 0.25 : 0.215) * dolly;
  ctx.save();
  ctx.translate(cx + sz * 0.08, cy);
  ctx.transform(1, -0.09 + Math.sin(lt * 2.2) * 0.025, 0, 1, 0, 0);
  const tailCols = ['#F25022', '#00A4EF', '#7FBA00', '#FFB900'];
  for (let i = 0; i < 12; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const tx = -sz * 0.56 - (3 - col) * sz * 0.13 + Math.sin(lt * 3.1 + i) * 3;
    const ty = -sz * 0.42 + row * sz * 0.23;
    const ps = sz * (0.055 + col * 0.022);
    ctx.fillStyle = tailCols[row];
    ctx.fillRect(tx, ty, ps, ps);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(tx, ty, ps, ps);
  }
  const g = sz * 0.09;
  const p = (sz - g) / 2;
  ctx.shadowColor = '#2DD4BF';
  ctx.shadowBlur = 22;
  (
    [
      [-sz / 2, -sz / 2, '#F25022'],
      [g / 2, -sz / 2, '#7FBA00'],
      [-sz / 2, g / 2, '#00A4EF'],
      [g / 2, g / 2, '#FFB900'],
    ] as Array<[number, number, string]>
  ).forEach(([fx, fy, c]) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 4);
    ctx.quadraticCurveTo(fx + p * 0.5, fy - 5, fx + p, fy + 3);
    ctx.lineTo(fx + p, fy + p + 3);
    ctx.quadraticCurveTo(fx + p * 0.5, fy + p - 5, fx, fy + p + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  });
  ctx.restore();

  ctx.restore();
}

function drawAct3Win9xFg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t - 11.0, 0, 6.0);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 6.0));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.85;
  const cy = (isNarrow ? h * 0.27 : h * 0.31) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Defrag cluster ribbon at horizon
  const barY = h * 0.58;
  const cols = isNarrow ? 26 : 42;
  const cellW = Math.min(w * 0.82, 760) / cols;
  const bx0 = (w - cellW * cols) / 2;
  for (let i = 0; i < cols; i++) {
    const comp = i < ((lt * 8) % (cols + 8));
    ctx.fillStyle = comp ? '#2563EB' : (i * 7) % 5 === 0 ? '#EF4444' : (i * 3) % 4 === 0 ? '#FACC15' : '#22C55E';
    ctx.globalAlpha = alpha * (comp ? 0.68 : 0.42);
    ctx.fillRect(bx0 + i * cellW + 1, barY, cellW - 2, 4.5);
  }
  ctx.globalAlpha = alpha;

  // FIX BUG 2: Generous vertical clearance (>=28px clear air) between 95/98 flag & embossed Start button!
  const startEnter = easeOutExpo(clamp((lt - 0.35) / 0.85, 0, 1));
  ctx.save();
  ctx.globalAlpha = alpha * startEnter;
  ctx.translate(cx, cy + (isNarrow ? 82 : 108));
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 14;
  roundRectPath(ctx, -48, -14, 96, 28, 3);
  ctx.fillStyle = '#D4D0C8';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.strokeRect(-47.5, -13.5, 95, 27);
  drawFourPaneMini(ctx, -38, -7, 14, ['#F25022', '#7FBA00', '#00A4EF', '#FFB900'], 0.14);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Start', -16, 0.5);
  ctx.restore();

  const artEnter = easeOutExpo(clamp((lt - 0.52) / 1.0, 0, 1));
  if (!isNarrow) {
    // Left-top: My Computer 3D Extruded Pink/Blue Storage Pie inside frosted medallion
    const pp = project3D(-Math.min(300, w * 0.25), -44 + Math.sin(lt * 1.1) * 5, 36 - artEnter * 36, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(pp.x, pp.y);
    ctx.scale(pp.scale, pp.scale);
    drawArtifactPlate(ctx, -60, -40, 120, 86, 'DRIVE C: 3D PIE', '#3B82F6', 10);
    ctx.fillStyle = '#7E22CE';
    ctx.beginPath();
    ctx.ellipse(0, 6, 38, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.ellipse(0, 6, 38, 17, 0, -Math.PI * 0.5, Math.PI * 0.72);
    ctx.fill();
    ctx.fillStyle = '#FF00FF';
    ctx.beginPath();
    ctx.ellipse(0, -4, 38, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.ellipse(0, -4, 38, 17, 0, -Math.PI * 0.5, Math.PI * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -4, 38, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Left-bottom: Winamp 2.91 12-band EQ deck
    const wp = project3D(-Math.min(300, w * 0.25), 58 + Math.cos(lt * 1.1) * 4, 42 - artEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(wp.x, wp.y);
    ctx.scale(wp.scale, wp.scale);
    drawArtifactPlate(ctx, -68, -32, 136, 70, 'WINAMP 2.91', '#22C55E', 10);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-58, -23, 116, 12);
    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('128KBPS · STEREO EQ', -54, -15);
    for (let bi = 0; bi < 12; bi++) {
      const hFrac = 0.22 + Math.abs(Math.sin(lt * 7.2 + bi * 0.65)) * 0.78;
      const segs = Math.ceil(hFrac * 5);
      for (let sg = 0; sg < segs; sg++) {
        ctx.fillStyle = sg >= 4 ? '#EF4444' : sg >= 2 ? '#FACC15' : '#22C55E';
        ctx.fillRect(-54 + bi * 9.2, 13 - sg * 4.5, 6.8, 3.2);
      }
    }
    ctx.restore();

    // Right-top: ICQ 98b 8-petal emerald/red flower medallion
    const rEnter = easeOutExpo(clamp((lt - 0.72) / 1.0, 0, 1));
    const ip = project3D(Math.min(295, w * 0.25), -44 + Math.cos(lt * 1.2) * 5, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(ip.x, ip.y);
    ctx.scale(ip.scale, ip.scale);
    drawArtifactPlate(ctx, -56, -40, 112, 86, 'ICQ 98b · UH-OH!', '#22C55E', 10);
    for (let pi = 0; pi < 8; pi++) {
      const a = (pi / 8) * Math.PI * 2 + lt * 0.4;
      ctx.fillStyle = pi === 5 ? '#EF4444' : '#22C55E';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14, -6 + Math.sin(a) * 14, 8.5, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -6, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // FIX BUG 2: Hover! 1995 card with artwork cleanly in top region, label strictly below!
    const hp = project3D(Math.min(295, w * 0.25), 58 + Math.sin(lt * 1.1) * 4, 48 - rEnter * 48, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(hp.x, hp.y);
    ctx.scale(hp.scale, hp.scale);
    drawArtifactPlate(ctx, -64, -36, 128, 76, 'HOVER! 1995', '#FACC15', 10);
    // Checkered maze arena strictly inside y: -26..+14
    for (let c = 0; c < 6; c++) {
      ctx.fillStyle = c % 2 === 0 ? '#1E3A8A' : '#38BDF8';
      ctx.fillRect(-52 + c * 17.3, -2, 17.3, 14);
    }
    // Floating yellow target flag strictly centered at y: -22..-4
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-1, -24, 2.5, 22);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(1.5, -24);
    ctx.lineTo(18, -17);
    ctx.lineTo(1.5, -10);
    ctx.closePath();
    ctx.fill();
    // Glowing mini bumper puck sliding left/right along arena
    const puckX = Math.sin(lt * 2.4) * 32;
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.ellipse(puckX, 5, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Hero Emblem: Classic Waving 95/98 4-Color Flag
  const sz = Math.min(w, h) * (isNarrow ? 0.24 : 0.205) * dolly;
  ctx.save();
  ctx.translate(cx + sz * 0.08, cy);
  ctx.transform(1, -0.1 + Math.sin(lt * 2.3) * 0.025, 0, 1, 0, 0);
  const trailC = ['#F25022', '#00A4EF', '#7FBA00', '#FFB900'];
  for (let i = 0; i < 12; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const ps = sz * (0.048 + col * 0.023);
    ctx.fillStyle = trailC[row];
    ctx.fillRect(
      -sz * 0.6 - (3 - col) * sz * 0.135 + Math.sin(lt * 3.8 + i) * 3.5,
      -sz * 0.4 + row * sz * 0.22,
      ps,
      ps,
    );
  }
  const g = sz * 0.095;
  const p = (sz - g) / 2;
  ctx.shadowColor = '#60A5FA';
  ctx.shadowBlur = 24;
  (
    [
      [-sz / 2, -sz / 2, '#FF5C33', '#B91C1C'],
      [g / 2, -sz / 2, '#9BE010', '#3F6212'],
      [-sz / 2, g / 2, '#38BDF8', '#0369A1'],
      [g / 2, g / 2, '#FDE047', '#CA8A04'],
    ] as Array<[number, number, string, string]>
  ).forEach(([fx, fy, c1, c2]) => {
    const pg = ctx.createLinearGradient(fx, fy, fx + p, fy + p);
    pg.addColorStop(0, c1);
    pg.addColorStop(1, c2);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 5);
    ctx.bezierCurveTo(fx + p * 0.35, fy - 7, fx + p * 0.65, fy + 9, fx + p, fy - 2);
    ctx.lineTo(fx + p, fy + p - 2);
    ctx.bezierCurveTo(fx + p * 0.65, fy + p + 9, fx + p * 0.35, fy + p - 7, fx, fy + p + 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });
  ctx.restore();

  ctx.restore();
}

function drawAct4XpFg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t - 17.0, 0, 6.5);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 6.5));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.85;
  const cy = (isNarrow ? h * 0.28 : h * 0.33) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  const artEnter = easeOutExpo(clamp((lt - 0.5) / 1.0, 0, 1));
  if (!isNarrow) {
    // FIX BUG 5: Sculpted multi-tone cinema-grade Talking Rover companion!
    const rp = project3D(-Math.min(300, w * 0.25), 14 + Math.sin(lt * 2.1) * 4, 34 - artEnter * 34, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.98;
    ctx.translate(rp.x, rp.y);
    ctx.scale(rp.scale, rp.scale);
    drawArtifactPlate(ctx, -64, -64, 128, 134, 'TALKING ROVER', '#FACC15', 14);
    // Warm golden backlight halo inside plate
    const halo = ctx.createRadialGradient(0, -10, 6, 0, -6, 48);
    halo.addColorStop(0, 'rgba(253,224,71,0.34)');
    halo.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -6, 48, 0, Math.PI * 2);
    ctx.fill();
    // Wagging shaded tail
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, 18);
    ctx.quadraticCurveTo(-38, 4 + Math.sin(lt * 10) * 9, -40, -10 + Math.sin(lt * 10) * 7);
    ctx.stroke();
    // Shaded golden body
    const bodyG = ctx.createRadialGradient(-6, 12, 4, 0, 20, 28);
    bodyG.addColorStop(0, '#FDE68A');
    bodyG.addColorStop(0.65, '#F59E0B');
    bodyG.addColorStop(1, '#92400E');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(0, 19, 21, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Soft cream chest tuft
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.ellipse(0, 20, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red leather collar + gold tag
    roundRectPath(ctx, -15, 0, 30, 6.5, 3);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 9.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Animated floppy ears with shaded depth
    const earSwing = Math.sin(lt * 3.8) * 0.08;
    const earG = ctx.createLinearGradient(0, -28, 0, 4);
    earG.addColorStop(0, '#D97706');
    earG.addColorStop(1, '#78350F');
    ctx.fillStyle = earG;
    ctx.save();
    ctx.translate(-19, -18);
    ctx.rotate(0.28 + earSwing);
    ctx.beginPath();
    ctx.ellipse(0, 10, 7.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(19, -18);
    ctx.rotate(-0.28 - earSwing);
    ctx.beginPath();
    ctx.ellipse(0, 10, 7.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Sculpted head
    const headG = ctx.createRadialGradient(-6, -24, 3, 0, -16, 22);
    headG.addColorStop(0, '#FEF08A');
    headG.addColorStop(0.58, '#FBBF24');
    headG.addColorStop(1, '#B45309');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.arc(0, -16, 20, 0, Math.PI * 2);
    ctx.fill();
    // Cream snout muzzle
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.ellipse(0, -9, 10.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Expressive eyes with catchlights
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-7.5, -20, 3.2, 0, Math.PI * 2);
    ctx.arc(7.5, -20, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6.4, -21.2, 1.15, 0, Math.PI * 2);
    ctx.arc(8.6, -21.2, 1.15, 0, Math.PI * 2);
    ctx.fill();
    // Glossy nose + happy smile
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(0, -11, 4.6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -8.5, 6.2, 0.25, Math.PI - 0.25);
    ctx.stroke();
    // Sleek speech bubble
    roundRectPath(ctx, -4, -56, 62, 20, 8);
    ctx.fillStyle = 'rgba(255,253,238,0.95)';
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Search XP?', 27, -46);
    ctx.restore();

    // FIX BUG 5: Detailed Neon 3D Space Pinball Arcade Table!
    const rEnter = easeOutExpo(clamp((lt - 0.7) / 1.0, 0, 1));
    const pp = project3D(Math.min(295, w * 0.25), -38 + Math.cos(lt * 1.1) * 4, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.98;
    ctx.translate(pp.x, pp.y);
    ctx.scale(pp.scale, pp.scale);
    drawArtifactPlate(ctx, -64, -68, 128, 140, '3D SPACE PINBALL', '#A855F7', 12);
    ctx.save();
    ctx.translate(0, -6);
    ctx.transform(1, -0.06, -0.14, 0.95, 0, 0);
    roundRectPath(ctx, -46, -52, 92, 102, 7);
    const tblG = ctx.createLinearGradient(-46, -52, 46, 50);
    tblG.addColorStop(0, '#090B2A');
    tblG.addColorStop(0.55, '#191452');
    tblG.addColorStop(1, '#090B24');
    ctx.fillStyle = tblG;
    ctx.fill();
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2;
    ctx.stroke();
    // LED score display strip
    ctx.fillStyle = '#020617';
    ctx.fillRect(-38, -46, 76, 12);
    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 7.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('1,240,500', 0, -37.5);
    // Glowing lane rails & right plunger chute
    ctx.strokeStyle = 'rgba(56,189,248,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(35, -30);
    ctx.lineTo(35, 42);
    ctx.moveTo(-36, -24);
    ctx.quadraticCurveTo(-38, 14, -22, 34);
    ctx.moveTo(28, -24);
    ctx.quadraticCurveTo(30, 14, 14, 34);
    ctx.stroke();
    // 3 multi-ring illuminated bumpers
    const bumpers: Array<[number, number, string, string]> = [
      [-16, -14, '#F472B6', '#831843'],
      [14, -10, '#38BDF8', '#0C4A6E'],
      [-1, 8, '#FACC15', '#78350F'],
    ];
    bumpers.forEach(([bx, by, bc, bd], bi) => {
      const pulse = 1 + Math.abs(Math.sin(lt * 6 + bi * 1.4)) * 0.16;
      ctx.fillStyle = bd;
      ctx.beginPath();
      ctx.arc(bx, by, 10 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bc;
      ctx.beginPath();
      ctx.arc(bx, by, 6.2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });
    // Animated dual flippers
    const fSwing = Math.sin(lt * 5.2) > 0.65 ? -0.35 : 0;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 34);
    ctx.lineTo(-4, 41 + fSwing * 14);
    ctx.moveTo(14, 34);
    ctx.lineTo(-2 + 6, 41 + fSwing * 14);
    ctx.stroke();
    // Silver ball + luminous trail
    const ballT = (lt * 1.65) % 1;
    for (let ti = 3; ti >= 0; ti--) {
      const bt = Math.max(0, ballT - ti * 0.035);
      const bx = -2 + Math.sin(bt * Math.PI * 2) * 24;
      const by = -4 + Math.cos(bt * Math.PI * 2) * 26;
      ctx.fillStyle = ti === 0 ? '#FFFFFF' : `rgba(125,211,252,${0.32 - ti * 0.08})`;
      ctx.beginPath();
      ctx.arc(bx, by, ti === 0 ? 4.4 : 3.2 - ti * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    // Right-bottom: WMP 10 orb + Yahoo! 7.0 spark pill
    const wp = project3D(Math.min(295, w * 0.25), 68 + Math.sin(lt * 1.2) * 4, 46 - rEnter * 46, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(wp.x, wp.y);
    ctx.scale(wp.scale, wp.scale);
    drawArtifactPlate(ctx, -62, -32, 124, 68, 'WMP 10 · YAHOO! 7', '#38BDF8', 10);
    const og = ctx.createRadialGradient(-28, -10, 2, -24, -4, 19);
    og.addColorStop(0, '#FFFFFF');
    og.addColorStop(0.35, '#38BDF8');
    og.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(-24, -4, 16 + Math.sin(lt * 5) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-28, -10);
    ctx.lineTo(-16, -4);
    ctx.lineTo(-28, 2);
    ctx.closePath();
    ctx.fill();
    roundRectPath(ctx, 8, -16, 42, 24, 7);
    ctx.fillStyle = '#7E22CE';
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 12px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Y!', 29, -4);
    ctx.restore();
  }

  // Hero Emblem: Billowing 3D XP Luna Flag with SILKY diagonal specular sheen (zero harsh white dots!)
  const sz = Math.min(w, h) * (isNarrow ? 0.25 : 0.22) * dolly;
  ctx.save();
  ctx.translate(cx, cy);
  const g = sz * 0.095;
  const p = (sz - g) / 2;
  ctx.shadowColor = 'rgba(255,255,255,0.65)';
  ctx.shadowBlur = 18;
  (
    [
      [-sz / 2, -sz / 2, '#FF6B4A', '#DC2626'],
      [g / 2, -sz / 2, '#A3E635', '#4D7C0F'],
      [-sz / 2, g / 2, '#38BDF8', '#1D4ED8'],
      [g / 2, g / 2, '#FDE047', '#D97706'],
    ] as Array<[number, number, string, string]>
  ).forEach(([fx, fy, c1, c2]) => {
    const wave = Math.sin(lt * 2.2) * 3.2;
    const pathPane = () => {
      ctx.beginPath();
      ctx.moveTo(fx, fy + 6 + wave * 0.4);
      ctx.bezierCurveTo(fx + p * 0.4, fy - 9 + wave, fx + p * 0.7, fy + 9 - wave, fx + p, fy - 4 - wave * 0.4);
      ctx.lineTo(fx + p, fy + p - 4 - wave * 0.4);
      ctx.bezierCurveTo(fx + p * 0.7, fy + p + 9 - wave, fx + p * 0.4, fy + p - 9 + wave, fx, fy + p + 6 + wave * 0.4);
      ctx.closePath();
    };
    const grad = ctx.createLinearGradient(fx, fy, fx + p, fy + p);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    pathPane();
    ctx.fill();

    // Silky diagonal translucent glass reflection band
    ctx.save();
    pathPane();
    ctx.clip();
    const sheen = ctx.createLinearGradient(fx, fy, fx + p * 0.9, fy + p * 0.9);
    sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(0.36, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(0.62, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(fx - 6, fy - 14, p + 12, p + 28);
    ctx.restore();
  });
  ctx.restore();

  ctx.restore();
}

function drawAct5VistaFg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
  particleMult: number,
): void {
  const lt = clamp(t - 23.5, 0, 6.0);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 6.0));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.85;
  const cy = (isNarrow ? h * 0.29 : h * 0.34) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  const bCount = Math.max(5, Math.round(SOAP_BUBBLES.length * particleMult));
  for (let i = 0; i < bCount; i++) {
    const b = SOAP_BUBBLES[i];
    const bx = b.u * w + Math.sin(lt * 0.52 + b.ph) * 26;
    const by = h - (((lt * b.spd + b.v * h) % (h + 60)) - 30);
    const rg = ctx.createRadialGradient(bx - b.r * 0.35, by - b.r * 0.35, 1, bx, by, b.r);
    rg.addColorStop(0, 'rgba(255,255,255,0.34)');
    rg.addColorStop(0.68, 'rgba(94,234,212,0.12)');
    rg.addColorStop(1, 'rgba(192,132,252,0.42)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(bx, by, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,242,254,0.48)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.arc(bx - b.r * 0.34, by - b.r * 0.34, b.r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  const artEnter = easeOutExpo(clamp((lt - 0.5) / 1.0, 0, 1));
  if (!isNarrow) {
    // Left-top: Flip 3D Aero Glass windows
    const fp = project3D(-Math.min(295, w * 0.25), -38 + Math.sin(lt * 0.9) * 5, 34 - artEnter * 34, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.95;
    drawPerspectiveBevelWindow(ctx, fp.x - 14, fp.y - 10, 134 * fp.scale, 84 * fp.scale, 0.11, 'DreamScene', 'aero');
    drawPerspectiveBevelWindow(ctx, fp.x + 12, fp.y + 8, 146 * fp.scale, 90 * fp.scale, 0.11, 'Windows Vista · Aero', 'aero');
    ctx.restore();

    // Left-bottom: Microsoft Tinker 2.5D isometric robot plate
    const tp = project3D(-Math.min(290, w * 0.24), 66 + Math.cos(lt * 1.1) * 4, 46 - artEnter * 46, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(tp.x, tp.y);
    ctx.scale(tp.scale, tp.scale);
    drawArtifactPlate(ctx, -56, -42, 112, 84, 'TINKER 2.5D', '#2DD4BF', 10);
    ctx.fillStyle = 'rgba(13,148,136,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(34, 4);
    ctx.lineTo(0, 18);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#99F6E4';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    roundRectPath(ctx, -10, -24, 20, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-5.5, -17, 3.5, 3.5);
    ctx.fillRect(2, -17, 3.5, 3.5);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, -31, 3 + Math.sin(lt * 6) * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right-top: Chess Titans 3D glass plate
    const rEnter = easeOutExpo(clamp((lt - 0.7) / 1.0, 0, 1));
    const cp = project3D(Math.min(295, w * 0.25), -40 + Math.cos(lt * 1.0) * 5, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(cp.x, cp.y);
    ctx.scale(cp.scale, cp.scale);
    drawArtifactPlate(ctx, -58, -50, 116, 102, 'CHESS TITANS 3D', '#2DD4BF', 10);
    ctx.save();
    ctx.transform(1, -0.1, -0.22, 0.52, 0, 14);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(224,242,254,0.72)' : 'rgba(15,118,110,0.72)';
        ctx.fillRect(-38 + c * 19, -38 + r * 19, 19, 19);
      }
    }
    ctx.restore();
    const kg = ctx.createLinearGradient(-12, -38, 14, 14);
    kg.addColorStop(0, '#FFFFFF');
    kg.addColorStop(0.5, '#99F6E4');
    kg.addColorStop(1, '#0F766E');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.moveTo(-11, 12);
    ctx.lineTo(-9, -6);
    ctx.lineTo(-14, -24);
    ctx.lineTo(-2, -34);
    ctx.lineTo(12, -22);
    ctx.lineTo(5, -12);
    ctx.lineTo(9, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Right-bottom: Frosted Sidebar glass clock
    const sp = project3D(Math.min(295, w * 0.25), 62 + Math.sin(lt * 1.1) * 4, 48 - rEnter * 48, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.94;
    ctx.translate(sp.x, sp.y);
    ctx.scale(sp.scale, sp.scale);
    drawArtifactPlate(ctx, -44, -40, 88, 86, 'SIDEBAR CLOCK', '#10B981', 10);
    ctx.fillStyle = 'rgba(240,253,250,0.9)';
    ctx.beginPath();
    ctx.arc(0, -6, 22, 0, Math.PI * 2);
    ctx.fill();
    const sa = -Math.PI / 2 + lt * 1.3;
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(0.4) * 12, -6 + Math.sin(0.4) * 12);
    ctx.stroke();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(sa) * 17, -6 + Math.sin(sa) * 17);
    ctx.stroke();
    ctx.restore();
  }

  // Hero Emblem: Vista Emerald-Obsidian Glass Start Orb
  const orbR = Math.min(w, h) * (isNarrow ? 0.135 : 0.12) * dolly;
  ctx.save();
  ctx.translate(cx, cy);
  const sphere = ctx.createRadialGradient(-orbR * 0.25, -orbR * 0.35, 2, 0, 0, orbR);
  sphere.addColorStop(0, '#0D9488');
  sphere.addColorStop(0.65, '#07243D');
  sphere.addColorStop(1, '#020B16');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, Math.PI * 2);
  ctx.fill();
  const fs = orbR * 0.88;
  ctx.save();
  ctx.transform(1, -0.07, 0, 1, 0, 0);
  drawFourPaneMini(ctx, -fs / 2, -fs / 2, fs, ['#F97316', '#84CC16', '#38BDF8', '#FACC15'], 0.11);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, -orbR * 0.42, orbR * 0.72, orbR * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(153,246,228,0.9)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawAct6Win7Fg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t - 29.5, 0, 6.0);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 6.0));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.85;
  const cy = (isNarrow ? h * 0.29 : h * 0.34) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  const artEnter = easeOutExpo(clamp((lt - 0.48) / 1.0, 0, 1));
  if (!isNarrow) {
    // Left-top: Aero Snap 50% glass plate
    const ap = project3D(-Math.min(295, w * 0.25), -40 + Math.sin(lt * 1.0) * 5, 36 - artEnter * 36, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(ap.x, ap.y);
    ctx.scale(ap.scale, ap.scale);
    drawArtifactPlate(ctx, -68, -42, 136, 86, 'AERO SNAP 50%', '#38BDF8', 10);
    roundRectPath(ctx, -58, -32, 116, 54, 4);
    ctx.strokeStyle = 'rgba(186,230,253,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const snapW = lerp(30, 56, (Math.sin(lt * 1.9) + 1) * 0.5);
    ctx.fillStyle = 'rgba(56,189,248,0.34)';
    ctx.fillRect(-56, -30, snapW, 50);
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-56, -30, snapW, 50);
    ctx.restore();

    // Left-bottom: Purble Place frosted cake plate
    const pp = project3D(-Math.min(290, w * 0.24), 62 + Math.cos(lt * 1.1) * 4, 46 - artEnter * 46, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(pp.x, pp.y);
    ctx.scale(pp.scale, pp.scale);
    drawArtifactPlate(ctx, -56, -38, 112, 78, 'PURBLE PLACE', '#F472B6', 10);
    ctx.fillStyle = '#9D174D';
    roundRectPath(ctx, -28, -4, 56, 17, 4);
    ctx.fill();
    ctx.fillStyle = '#FBCFE8';
    roundRectPath(ctx, -24, -18, 48, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(0, -22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right-top: Mahjong Titans + MSN 2009 glass plate
    const rEnter = easeOutExpo(clamp((lt - 0.72) / 1.0, 0, 1));
    const mp = project3D(Math.min(295, w * 0.25), -40 + Math.cos(lt * 1.0) * 5, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(mp.x, mp.y);
    ctx.scale(mp.scale, mp.scale);
    drawArtifactPlate(ctx, -64, -42, 128, 88, 'MAHJONG · MSN', '#818CF8', 10);
    for (let li = 0; li < 3; li++) {
      const ox = -18 + li * 13;
      const oy = (1 - li) * 6 - 4;
      ctx.fillStyle = '#047857';
      ctx.fillRect(ox - 13, oy - 16, 26, 32);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(ox - 13, oy - 19, 26, 30);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(ox - 13, oy - 19, 26, 30);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(ox, oy - 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(34, -12, 7, 11, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(44, -12, 7, 11, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right-bottom: CPU Meter glass dial plate
    const cp = project3D(Math.min(295, w * 0.25), 62 + Math.sin(lt * 1.1) * 4, 48 - rEnter * 48, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(cp.x, cp.y);
    ctx.scale(cp.scale, cp.scale);
    drawArtifactPlate(ctx, -46, -40, 92, 86, 'CPU METER', '#38BDF8', 10);
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.beginPath();
    ctx.arc(0, -6, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.85)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const loadAngle = -Math.PI * 0.8 + (0.35 + Math.abs(Math.sin(lt * 1.5)) * 0.52) * Math.PI * 1.45;
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(loadAngle) * 16, -6 + Math.sin(loadAngle) * 16);
    ctx.stroke();
    ctx.restore();
  }

  // Hero Emblem: Win 7 Sapphire Start Orb
  const orbR = Math.min(w, h) * (isNarrow ? 0.135 : 0.12) * dolly;
  ctx.save();
  ctx.translate(cx, cy);
  const sphere = ctx.createRadialGradient(-orbR * 0.25, -orbR * 0.35, 2, 0, 0, orbR);
  sphere.addColorStop(0, '#38BDF8');
  sphere.addColorStop(0.55, '#0369A1');
  sphere.addColorStop(1, '#082F49');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, Math.PI * 2);
  ctx.fill();
  const fs = orbR * 0.9;
  ctx.save();
  ctx.transform(1, -0.07, 0, 1, 0, 0);
  drawFourPaneMini(ctx, -fs / 2, -fs / 2, fs, ['#F97316', '#84CC16', '#38BDF8', '#FACC15'], 0.1);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.46)';
  ctx.beginPath();
  ctx.ellipse(0, -orbR * 0.42, orbR * 0.72, orbR * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186,230,253,0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawAct7Win8Fg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t - 35.5, 0, 5.5);
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.75;
  const cy = (isNarrow ? h * 0.3 : h * 0.31) + py * 0.5;

  ctx.save();
  ctx.globalAlpha = alpha;

  const cols = isNarrow ? 4 : 7;
  const rows = 2;
  const tw = Math.min(isNarrow ? 64 : 84, (w * 0.74) / cols);
  const th = tw * 0.78;
  const gap = isNarrow ? 6 : 9;
  const gridW = cols * tw + (cols - 1) * gap;
  const glideX = lerp(-20, 20, easeInOutCubic(lt / 5.5));

  ctx.save();
  ctx.translate(cx + glideX, cy);
  ctx.transform(1, -0.065 + Math.sin(lt * 0.7) * 0.012, -0.05, 0.96, 0, 0);
  const visibleTiles = isNarrow ? METRO_TILES_14.slice(0, 8) : METRO_TILES_14;
  visibleTiles.forEach((tile, idx) => {
    const col = isNarrow ? idx % 4 : tile.col;
    const row = isNarrow ? Math.floor(idx / 4) : tile.row;
    const tx = -gridW / 2 + col * (tw + gap) + tw / 2;
    const ty = (row - (rows - 1) * 0.5) * (th + gap);

    const wave = (lt * 1.15 - col * 0.24 - row * 0.16 + tile.phase) % 2.8;
    let scaleY = 1;
    let flipped = false;
    if (wave > 1.75 && wave < 2.65) {
      const p = (wave - 1.75) / 0.9;
      scaleY = Math.max(0.08, Math.abs(Math.cos(p * Math.PI)));
      flipped = p > 0.5;
    }

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(1, scaleY);
    ctx.fillStyle = flipped ? tile.backColor : tile.color;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-tw / 2, -th / 2, tw, th);
    drawMetroGlyph(ctx, tile.glyph, 0, -2, Math.min(tw, th) * 0.42);
    ctx.restore();
  });
  ctx.restore();

  // FIX BUG 3: Skype call-ring orb placed strictly in dedicated lower-left open lane (zero Metro overlap!)
  if (!isNarrow) {
    const skx = Math.max(82, cx - Math.min(340, w * 0.28));
    const sky = Math.min(h * 0.53, cy + th + 62);
    for (let r = 0; r < 3; r++) {
      const pr = (lt * 0.72 + r * 0.33) % 1;
      ctx.strokeStyle = `rgba(0,175,240,${(1 - pr) * 0.65})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(skx, sky, 17 + pr * 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#00AFF0';
    ctx.beginPath();
    ctx.arc(skx, sky, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', skx, sky + 1);
    ctx.fillStyle = '#BAE6FD';
    ctx.font = 'bold 7.5px monospace';
    ctx.fillText('SKYPE CALL', skx, sky + 29);
  }

  // Enriched Right-Edge Charms Bar with crisp Search, Share, Start, Devices, Settings vector glyphs
  const charmSlide = easeOutExpo(clamp((lt - 0.55) / 1.0, 0, 1));
  const cw = isNarrow ? 34 : 46;
  const cxBar = w - cw * charmSlide;
  const cy0 = h * 0.14;
  const ch = h * 0.44;
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,32,0.9)';
  ctx.fillRect(cxBar, cy0, cw, ch);
  ctx.strokeStyle = 'rgba(0,173,239,0.6)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(cxBar, cy0, cw, ch);
  for (let i = 0; i < 5; i++) {
    const icx = cxBar + cw / 2;
    const icy = cy0 + ch * ((i + 0.5) / 5);
    ctx.strokeStyle = i === 2 ? '#00ADEF' : '#E2E8F0';
    ctx.fillStyle = i === 2 ? '#00ADEF' : '#E2E8F0';
    ctx.lineWidth = 1.4;
    if (i === 0) {
      // Search magnifier
      ctx.beginPath();
      ctx.arc(icx - 1.5, icy - 1.5, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(icx + 2, icy + 2);
      ctx.lineTo(icx + 6.5, icy + 6.5);
      ctx.stroke();
    } else if (i === 1) {
      // Share 3-node graph
      ctx.beginPath();
      ctx.moveTo(icx - 4, icy);
      ctx.lineTo(icx + 4, icy - 4.5);
      ctx.moveTo(icx - 4, icy);
      ctx.lineTo(icx + 4, icy + 4.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(icx - 4, icy, 2, 0, Math.PI * 2);
      ctx.arc(icx + 4, icy - 4.5, 2, 0, Math.PI * 2);
      ctx.arc(icx + 4, icy + 4.5, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (i === 2) {
      // Start logo
      drawFourPaneMini(ctx, icx - 7, icy - 7, 14, ['#00ADEF', '#00ADEF', '#00ADEF', '#00ADEF'], 0.14);
    } else if (i === 3) {
      // Devices monitor
      ctx.strokeRect(icx - 6.5, icy - 5, 13, 8.5);
      ctx.beginPath();
      ctx.moveTo(icx - 3, icy + 5.5);
      ctx.lineTo(icx + 3, icy + 5.5);
      ctx.stroke();
    } else {
      // Settings gear
      ctx.beginPath();
      ctx.arc(icx, icy, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      for (let ti = 0; ti < 8; ti++) {
        const a = (ti / 8) * Math.PI * 2;
        ctx.fillRect(icx + Math.cos(a) * 5.8 - 1, icy + Math.sin(a) * 5.8 - 1, 2, 2);
      }
    }
  }
  ctx.restore();

  ctx.restore();
}

function drawAct8Win10Fg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t - 41.0, 0, 5.5);
  const dolly = lerp(0.95, 1.04, easeInOutCubic(lt / 5.5));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.85;
  const cy = (isNarrow ? h * 0.29 : h * 0.33) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  const artEnter = easeOutExpo(clamp((lt - 0.45) / 1.0, 0, 1));
  if (!isNarrow) {
    // Left: Frosted Acrylic Windows Terminal
    const tp = project3D(-Math.min(300, w * 0.25), 10 + Math.sin(lt * 1.0) * 5, 36 - artEnter * 36, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.96;
    ctx.translate(tp.x, tp.y);
    ctx.scale(tp.scale, tp.scale);
    ctx.transform(1, 0.06, 0, 1, 0, 0);
    drawArtifactPlate(ctx, -100, -56, 200, 118, 'WINDOWS TERMINAL · ACRYLIC', '#0EA5E9', 8);
    ctx.fillStyle = 'rgba(30,41,59,0.92)';
    ctx.fillRect(-94, -50, 188, 16);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PS C:\\Museum> _', -86, -39);
    const cmds = ['Get-Era -Name "Win10"', 'HeroShafts: DIAGONAL', 'AcrylicDWM: ONLINE', 'VFS: C:/ D:/ E:/'];
    cmds.forEach((ln, li) => {
      if (Math.floor(lt * 2.3) < li) return;
      ctx.fillStyle = li === 0 ? '#7DD3FC' : '#6EE7B7';
      ctx.font = '8.5px monospace';
      ctx.fillText(ln, -86, -18 + li * 15);
    });
    ctx.restore();

    // Right-top: Layered Virtual Desktops depth cards
    const rEnter = easeOutExpo(clamp((lt - 0.72) / 1.0, 0, 1));
    const vp = project3D(Math.min(295, w * 0.25), -42 + Math.cos(lt * 1.0) * 5, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(vp.x, vp.y);
    ctx.scale(vp.scale, vp.scale);
    drawArtifactPlate(ctx, -64, -40, 128, 86, 'VIRTUAL DESKTOPS', '#38BDF8', 10);
    for (let di = 2; di >= 0; di--) {
      roundRectPath(ctx, -40 + di * 12, -20 - di * 6, 68, 38, 4);
      ctx.fillStyle = di === 0 ? 'rgba(14,165,233,0.48)' : 'rgba(15,23,42,0.78)';
      ctx.fill();
      ctx.strokeStyle = di === 0 ? '#7DD3FC' : 'rgba(148,163,184,0.6)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();

    // Right-bottom: Faceted Windows Defender shield
    const dp = project3D(Math.min(295, w * 0.25), 62 + Math.sin(lt * 1.2) * 4, 48 - rEnter * 48, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.96;
    ctx.translate(dp.x, dp.y);
    ctx.scale(dp.scale, dp.scale);
    drawArtifactPlate(ctx, -52, -40, 104, 86, 'DEFENDER SHIELD', '#0EA5E9', 10);
    const pulseR = 20 + ((lt * 18) % 14);
    ctx.strokeStyle = `rgba(56,189,248,${1 - ((lt * 18) % 14) / 14})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -6, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(19, -20);
    ctx.lineTo(16, 4);
    ctx.lineTo(0, 18);
    ctx.lineTo(-16, 4);
    ctx.lineTo(-19, -20);
    ctx.closePath();
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.lineTo(-2, 1);
    ctx.lineTo(8, -11);
    ctx.stroke();
    ctx.restore();
  }

  // FIX BUG 4: Perspective Win 10 translucent glass window aligned with diagonal GPU Hero shafts
  const sz = Math.min(w, h) * (isNarrow ? 0.25 : 0.22) * dolly;
  ctx.save();
  ctx.translate(cx - (isNarrow ? 0 : 12), cy);
  ctx.transform(1, -0.2, 0, 1, 0, 0);
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 28;
  const g = sz * 0.088;
  const p = (sz - g) / 2;
  (
    [
      [-sz / 2, -sz / 2],
      [g / 2, -sz / 2],
      [-sz / 2, g / 2],
      [g / 2, g / 2],
    ] as Array<[number, number]>
  ).forEach(([fx, fy]) => {
    const pg = ctx.createLinearGradient(fx, fy, fx + p, fy + p);
    pg.addColorStop(0, 'rgba(224,242,254,0.92)');
    pg.addColorStop(0.55, 'rgba(56,189,248,0.68)');
    pg.addColorStop(1, 'rgba(2,132,199,0.52)');
    ctx.fillStyle = pg;
    ctx.fillRect(fx, fy, p, p);
    ctx.strokeStyle = 'rgba(224,242,254,0.85)';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(fx, fy, p, p);
  });
  ctx.restore();

  ctx.restore();
}

function drawAct9Win11Fg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
): void {
  const lt = clamp(t - 46.5, 0, 6.5);
  const dolly = lerp(0.95, 1.05, easeInOutCubic(lt / 6.5));
  const isNarrow = w < 640;
  const cx = w * 0.5 + px * 0.85;
  const cy = (isNarrow ? h * 0.29 : h * 0.34) + py * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;

  const artEnter = easeOutExpo(clamp((lt - 0.5) / 1.0, 0, 1));
  if (!isNarrow) {
    // FIX BUG 1: Tabbed File Explorer card with caption cleanly BELOW the card (never cramped inside!)
    const ep = project3D(-Math.min(315, w * 0.265), -44 + Math.sin(lt * 0.9) * 4, 36 - artEnter * 36, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.97;
    ctx.translate(ep.x, ep.y);
    ctx.scale(ep.scale, ep.scale);
    drawArtifactPlate(ctx, -84, -44, 168, 96, 'TABBED EXPLORER', '#60CDFF', 10);
    roundRectPath(ctx, -74, -36, 56, 16, 5);
    ctx.fillStyle = 'rgba(56,189,248,0.28)';
    ctx.fill();
    roundRectPath(ctx, -14, -36, 48, 16, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('This PC', -60, -28);
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Gallery', -4, -28);
    roundRectPath(ctx, -72, -12, 38, 34, 5);
    ctx.fillStyle = 'rgba(96,205,255,0.45)';
    ctx.fill();
    roundRectPath(ctx, -26, -12, 38, 34, 5);
    ctx.fillStyle = 'rgba(129,140,248,0.4)';
    ctx.fill();
    roundRectPath(ctx, 20, -12, 38, 34, 5);
    ctx.fillStyle = 'rgba(52,211,153,0.4)';
    ctx.fill();
    ctx.restore();

    // Left-bottom: Snap Layouts 4-zone grid
    const slp = project3D(-Math.min(305, w * 0.255), 62 + Math.cos(lt * 1.1) * 4, 46 - artEnter * 46, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * artEnter * 0.97;
    ctx.translate(slp.x, slp.y);
    ctx.scale(slp.scale, slp.scale);
    drawArtifactPlate(ctx, -56, -34, 112, 74, 'SNAP LAYOUTS', '#818CF8', 10);
    const activeZone = Math.floor(lt * 1.4) % 4;
    const zones: Array<[number, number, number, number]> = [
      [-44, -24, 41, 18],
      [3, -24, 41, 18],
      [-44, -1, 41, 18],
      [3, -1, 41, 18],
    ];
    zones.forEach(([zx, zy, zw, zh], zi) => {
      roundRectPath(ctx, zx, zy, zw, zh, 3);
      ctx.fillStyle = zi === activeZone ? '#38BDF8' : 'rgba(224,242,254,0.22)';
      ctx.fill();
    });
    ctx.restore();

    // FIX BUG 1: Wide frosted Ctrl+K Spotlight pill (218px wide, >=28px clear gap between text & Ctrl+K badge!)
    const rEnter = easeOutExpo(clamp((lt - 0.72) / 1.0, 0, 1));
    const skp = project3D(Math.min(312, w * 0.265), -42 + Math.cos(lt * 0.95) * 4, 42 - rEnter * 42, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.98;
    ctx.translate(skp.x, skp.y);
    ctx.scale(skp.scale, skp.scale);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 16;
    roundRectPath(ctx, -109, -19, 218, 38, 19);
    ctx.fillStyle = 'rgba(10,16,34,0.86)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(96,205,255,0.72)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Search magnifier left-aligned at -90
    ctx.strokeStyle = '#60CDFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-90, -1, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-86, 3);
    ctx.lineTo(-82.5, 6.5);
    ctx.stroke();
    // Text left-aligned at -72 (ends around +22 -> >=30px gap before badge at +54!)
    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Search museum...', -72, 0.5);
    // Right-aligned Ctrl+K badge strictly inside +54..+100
    roundRectPath(ctx, 54, -10, 46, 20, 6);
    ctx.fillStyle = 'rgba(56,189,248,0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Ctrl+K', 77, 0.5);
    ctx.restore();

    // FIX BUG 1: Copilot aurora orb cleanly in lower-right open safe lane outside GPU Bloom silhouette
    const cop = project3D(Math.min(315, w * 0.27), 66 + Math.sin(lt * 1.1) * 4, 48 - rEnter * 48, cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * rEnter * 0.98;
    ctx.translate(cop.x, cop.y);
    ctx.scale(cop.scale, cop.scale);
    drawArtifactPlate(ctx, -46, -40, 92, 84, 'COPILOT', '#818CF8', 12);
    const cg = ctx.createRadialGradient(-8, -14, 2, 0, -6, 24);
    cg.addColorStop(0, '#FFFFFF');
    cg.addColorStop(0.32, '#60CDFF');
    cg.addColorStop(0.68, '#818CF8');
    cg.addColorStop(1, '#EC4899');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -6, 19 + Math.sin(lt * 2.8) * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-4, -6, 8.5, 5, -0.5 + Math.sin(lt * 1.5) * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted Fluent 2 Frosted Mica 4-Pane Glass Crest in front (GPU renders the 3D folded silk Bloom behind!)
  const sz = Math.min(w, h) * (isNarrow ? 0.2 : 0.17) * dolly;
  const g = sz * 0.09;
  const pane = (sz - g) / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = '#60CDFF';
  ctx.shadowBlur = 24;
  (
    [
      [-sz / 2, -sz / 2],
      [g / 2, -sz / 2],
      [-sz / 2, g / 2],
      [g / 2, g / 2],
    ] as Array<[number, number]>
  ).forEach(([fx, fy]) => {
    roundRectPath(ctx, fx, fy, pane, pane, 5);
    const pg = ctx.createLinearGradient(fx, fy, fx + pane, fy + pane);
    pg.addColorStop(0, 'rgba(240,249,255,0.95)');
    pg.addColorStop(0.5, 'rgba(96,205,255,0.86)');
    pg.addColorStop(1, 'rgba(37,99,235,0.92)');
    ctx.fillStyle = pg;
    ctx.fill();
  });
  ctx.restore();

  ctx.restore();
}

function drawAct10FinaleFg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  alpha: number,
  px: number,
  py: number,
  warpProgress: number,
): void {
  const lt = Math.max(0, t - 53.0);
  const ignite = easeOutExpo(clamp((lt - 0.55) / 1.3, 0, 1));
  if (ignite <= 0.01) return;

  const isNarrow = w < 640;
  // Strictly bounded in upper focal zone so ZERO orbital ring/dot touches text below!
  const cx = w * 0.5 + px * 0.45;
  const cy = (isNarrow ? h * 0.22 : h * 0.265) + py * 0.28;
  const ringR = Math.min(w * 0.22, h * 0.125);

  ctx.save();
  ctx.globalAlpha = alpha * ignite * (1 - smoothstep(0.15, 0.72, warpProgress));
  ctx.strokeStyle = 'rgba(96,205,255,0.48)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251,191,36,0.36)';
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, ringR + 9, -lt * 0.22, Math.PI * 2 - lt * 0.22);
  ctx.stroke();
  ctx.setLineDash([]);

  NINE_ERA_HALO_COLORS.forEach((col, i) => {
    const ang = (i / NINE_ERA_HALO_COLORS.length) * Math.PI * 2 + lt * 0.34 - Math.PI / 2;
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * ringR, cy + Math.sin(ang) * ringR, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Sculpted 3D Prismatic Collector's Crest (rushes toward camera on warp!)
  const warpZoom = warpProgress > 0.001 ? 1 + easeInOutQuart(warpProgress) * 1.85 : 1;
  const sz = Math.min(w, h) * (isNarrow ? 0.145 : 0.135) * lerp(0.55, 1, ignite) * warpZoom;
  const g = sz * 0.1;
  const pane = (sz - g) / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha * ignite * (1 - smoothstep(0.62, 1, warpProgress));
  ctx.shadowColor = '#60CDFF';
  ctx.shadowBlur = 28;
  (
    [
      [-sz / 2, -sz / 2, '#F25022', '#B91C1C'],
      [g / 2, -sz / 2, '#7FBA00', '#3F6212'],
      [-sz / 2, g / 2, '#00A4EF', '#0369A1'],
      [g / 2, g / 2, '#FFB900', '#B45309'],
    ] as Array<[number, number, string, string]>
  ).forEach(([fx, fy, c1, c2]) => {
    const pg = ctx.createLinearGradient(fx, fy, fx + pane, fy + pane);
    pg.addColorStop(0, c1);
    pg.addColorStop(1, c2);
    ctx.fillStyle = pg;
    ctx.fillRect(fx, fy, pane, pane);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(fx, fy, pane, pane * 0.44);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(fx, fy, pane, pane);
  });
  ctx.restore();
}

function drawCanvas2DWarpFallback(ctx: CanvasRenderingContext2D, w: number, h: number, p: number): void {
  const cx = w * 0.5;
  const cy = h * 0.27;
  const maxR = Math.hypot(w, h) * 0.72;
  const ease = easeInOutQuart(p);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(125,211,252,${(1 - smoothstep(0.55, 1, p)) * 0.8})`;
  ctx.lineWidth = 2 + (1 - p) * 9;
  ctx.beginPath();
  ctx.arc(cx, cy, 22 + ease * maxR * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  for (const st of WARP_STREAKS_FALLBACK) {
    const d = (0.04 + st.seed * 0.18 + ease * st.speed * 0.65) * maxR;
    const len = (0.06 + ease * 0.26) * maxR * st.speed;
    ctx.strokeStyle = st.color;
    ctx.globalAlpha = smoothstep(0, 0.18, p) * (1 - smoothstep(0.68, 1, p)) * 0.82;
    ctx.lineWidth = st.width;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(st.angle) * d, cy + Math.sin(st.angle) * d);
    ctx.lineTo(cx + Math.cos(st.angle) * (d + len), cy + Math.sin(st.angle) * (d + len));
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = `rgba(5,8,21,${smoothstep(0.45, 1, p)})`;
  ctx.fillRect(0, 0, w, h);
}

function drawForegroundAct(
  idx: number,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  wt: number,
  px: number,
  py: number,
  particleMult: number,
  warpP: number,
): void {
  switch (idx) {
    case 0:
      drawAct1Win1Fg(ctx, w, h, t, wt, px, py);
      break;
    case 1:
      drawAct2Win31Fg(ctx, w, h, t, wt, px, py, particleMult);
      break;
    case 2:
      drawAct3Win9xFg(ctx, w, h, t, wt, px, py);
      break;
    case 3:
      drawAct4XpFg(ctx, w, h, t, wt, px, py);
      break;
    case 4:
      drawAct5VistaFg(ctx, w, h, t, wt, px, py, particleMult);
      break;
    case 5:
      drawAct6Win7Fg(ctx, w, h, t, wt, px, py);
      break;
    case 6:
      drawAct7Win8Fg(ctx, w, h, t, wt, px, py);
      break;
    case 7:
      drawAct8Win10Fg(ctx, w, h, t, wt, px, py);
      break;
    case 8:
      drawAct9Win11Fg(ctx, w, h, t, wt, px, py);
      break;
    case 9:
      drawAct10FinaleFg(ctx, w, h, t, wt, px, py, warpP);
      break;
    default:
      break;
  }
}

export const IntroCinemaCanvas: React.FC<IntroCinemaCanvasProps> = ({
  timeRef,
  dissolveProgressRef,
  reducedMotion,
  isPaused = false,
  staticTimeSec,
  profiler,
  qualityTick,
  onRegisterDraw,
  onProfileChange,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerSmoothRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const drawRef = useRef<(nowMs: number) => void>(() => {});
  const glRef = useRef<IntroWebGLRenderer | null>(null);
  const glLostRef = useRef<boolean>(false);
  const glReadyAtRef = useRef<number | null>(null);

  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const staticSecRef = useRef(staticTimeSec);
  staticSecRef.current = staticTimeSec;
  const profilerRef = useRef(profiler);
  profilerRef.current = profiler;
  const onRegisterDrawRef = useRef(onRegisterDraw);
  onRegisterDrawRef.current = onRegisterDraw;
  const onProfileChangeRef = useRef(onProfileChange);
  onProfileChangeRef.current = onProfileChange;

  useEffect(() => {
    const wrap = wrapRef.current;
    const glCanvas = glCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!wrap || !glCanvas || !fgCanvas) return;
    const ctx = fgCanvas.getContext('2d');
    if (!ctx) return;

    const isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    let disposed = false;
    let initRaf1: number | null = null;
    let initRaf2: number | null = null;
    let glRenderer: IntroWebGLRenderer | null = null;
    let lastGlOpacity: -1 | 0 | 1 = 0;
    glCanvas.style.opacity = '0';
    glReadyAtRef.current = null;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const w = Math.max(200, Math.round(r.width || window.innerWidth || 1280));
      const h = Math.max(200, Math.round(r.height || window.innerHeight || 720));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w, h };

      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (fgCanvas.width !== pw || fgCanvas.height !== ph) {
        fgCanvas.width = pw;
        fgCanvas.height = ph;
      }

      const cfg: TierRenderConfig = profilerRef.current?.getSnapshot().config ?? TIER_CONFIGS.cinema;
      glRenderer?.resize(w, h, cfg.shaderScale, cfg.maxDpr, cfg.enableGpuBloom);
    };

    const drawFrame = (nowMs: number) => {
      const { w, h } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const t = clamp(
        reducedRef.current && staticSecRef.current !== undefined
          ? staticSecRef.current
          : timeRef.current,
        0,
        TOTAL_INTRO_DURATION,
      );
      const warpP = clamp(dissolveProgressRef.current, 0, 1);

      // Update live rolling EMA hardware governor (only counts active non-reduced frames!)
      if (profilerRef.current && !reducedRef.current) {
        const res = profilerRef.current.recordFrame(nowMs, !document.hidden && !isPausedRef.current);
        if (res.changed) {
          glRenderer?.resize(
            w,
            h,
            res.snapshot.config.shaderScale,
            res.snapshot.config.maxDpr,
            res.snapshot.config.enableGpuBloom,
          );
          onProfileChangeRef.current?.(res.snapshot);
        }
      }

      const cfg: TierRenderConfig = profilerRef.current?.getSnapshot().config ?? TIER_CONFIGS.cinema;

      if (!reducedRef.current && !isCoarse) {
        pointerSmoothRef.current.x = lerp(pointerSmoothRef.current.x, pointerTargetRef.current.x, 0.08);
        pointerSmoothRef.current.y = lerp(pointerSmoothRef.current.y, pointerTargetRef.current.y, 0.08);
      } else {
        pointerSmoothRef.current.x = 0;
        pointerSmoothRef.current.y = 0;
      }

      const px = pointerSmoothRef.current.x;
      const py = pointerSmoothRef.current.y;

      // Determine top 2 overlapping acts for WebGL2 GPU blend
      let actA = 0;
      let wA = -1;
      let actB = 0;
      let wB = 0;
      for (let i = 0; i < INTRO_ACTS.length; i++) {
        const wt = getActBlendWeight(t, INTRO_ACTS[i]);
        if (wt > wA) {
          actB = actA;
          wB = Math.max(0, wA);
          actA = i;
          wA = wt;
        } else if (wt > wB) {
          actB = i;
          wB = wt;
        }
      }
      const blendB = wA + wB > 0.001 && wB > 0.004 ? clamp(wB / (wA + wB), 0, 1) : 0;

      // Compute anamorphic transition lens flare strength across all 9 act boundaries
      let flareStrength = 0;
      if (!reducedRef.current) {
        for (const mark of ACT_TRANSITION_TIMES) {
          const d = Math.abs(t - mark);
          if (d < 0.5) {
            const s = Math.pow(1 - d / 0.5, 2);
            if (s > flareStrength) flareStrength = s;
          }
        }
      }

      // Layer 1: Non-blocking async WebGL2 GLSL ES 3.00 GPU Cinema Engine
      const useWebGL =
        !reducedRef.current &&
        glRenderer !== null &&
        glRenderer.isReady() &&
        !glLostRef.current &&
        cfg.tier !== 'canvas2d';

      let gpuRendered = false;
      if (useWebGL && glRenderer) {
        const actReady = glRenderer.pollAndEnsure(actA, blendB > 0.004 ? actB : actA, t, cfg.enableGpuBloom);
        if (actReady) {
          gpuRendered = glRenderer.render({
            timeSec: t,
            warpProgress: warpP,
            pointerX: px,
            pointerY: py,
            actA,
            actB,
            blendB,
            flareStrength,
            config: cfg,
          });
        } else {
          glReadyAtRef.current = null;
        }
      }

      let glFade = 0;
      if (gpuRendered) {
        if (glReadyAtRef.current === null) {
          glReadyAtRef.current = nowMs;
        }
        glFade = clamp((nowMs - glReadyAtRef.current) / 300, 0, 1);
        if (lastGlOpacity !== 1) {
          glCanvas.style.opacity = '1';
          lastGlOpacity = 1;
        }
      } else if (lastGlOpacity !== 0) {
        glCanvas.style.opacity = '0';
        lastGlOpacity = 0;
      }

      // Layer 2: Instant Frame-0 Canvas2D backdrop (smooth 300ms crossfade out!) + High-DPI emblems/artifacts
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (gpuRendered) {
        ctx.clearRect(0, 0, w, h);
        if (glFade < 0.995) {
          ctx.save();
          ctx.globalAlpha = 1 - glFade;
          ctx.fillStyle = '#050815';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < INTRO_ACTS.length; i++) {
            const wt = getActBlendWeight(t, INTRO_ACTS[i]);
            if (wt > 0.005) drawCanvas2DFallbackBackdrop(ctx, w, h, i, wt * (1 - glFade), t);
          }
          ctx.restore();
        }
      } else {
        ctx.fillStyle = '#050815';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < INTRO_ACTS.length; i++) {
          const wt = getActBlendWeight(t, INTRO_ACTS[i]);
          if (wt > 0.005) drawCanvas2DFallbackBackdrop(ctx, w, h, i, wt, t);
        }
      }

      // Hide emblems smoothly during final half of warp tunnel (zero-GC indexed loop)
      const fgAlphaScale = 1 - smoothstep(0.55, 0.92, warpP);
      if (fgAlphaScale > 0.005) {
        for (let i = 0; i < INTRO_ACTS.length; i++) {
          const wt = getActBlendWeight(t, INTRO_ACTS[i]) * fgAlphaScale;
          if (wt > 0.005) {
            drawForegroundAct(i, ctx, w, h, t, wt, px, py, cfg.particleMultiplier, warpP);
          }
        }
      }

      // Fallback-only horizon glow, vignette & warp streaks (WebGL2 handles them on GPU!)
      if (!gpuRendered) {
        if (t < 52.9) {
          const horGrad = ctx.createLinearGradient(0, 0, w, 0);
          horGrad.addColorStop(0, 'rgba(96,205,255,0)');
          horGrad.addColorStop(0.5, 'rgba(186,230,253,0.34)');
          horGrad.addColorStop(1, 'rgba(96,205,255,0)');
          ctx.fillStyle = horGrad;
          ctx.fillRect(0, h * 0.6, w, 1);
        }
        const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
        vig.addColorStop(0, 'rgba(5,8,21,0)');
        vig.addColorStop(1, 'rgba(5,8,21,0.7)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
        if (warpP > 0.001) {
          if (reducedRef.current) {
            ctx.fillStyle = `rgba(5,8,21,${easeInOutCubic(warpP)})`;
            ctx.fillRect(0, 0, w, h);
          } else {
            drawCanvas2DWarpFallback(ctx, w, h, warpP);
          }
        }
      } else if (t < 52.9) {
        const horGrad = ctx.createLinearGradient(0, 0, w, 0);
        horGrad.addColorStop(0, 'rgba(96,205,255,0)');
        horGrad.addColorStop(0.5, 'rgba(186,230,253,0.3)');
        horGrad.addColorStop(1, 'rgba(96,205,255,0)');
        ctx.fillStyle = horGrad;
        ctx.fillRect(0, h * 0.6, w, 1);
      }
    };

    drawRef.current = drawFrame;
    onRegisterDrawRef.current?.(drawFrame);

    const onMove = (e: PointerEvent) => {
      if (isCoarse || reducedRef.current) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerTargetRef.current.x = nx * 18;
      pointerTargetRef.current.y = ny * 14;
    };

    // Paint Frame 0 IMMEDIATELY via fast Canvas2D so intro opens with 0ms UI freeze!
    resize();
    drawFrame(performance.now());

    // Defer WebGL2 context creation & async shader kick by 2 RAFs so browser paints Frame 0 first
    const initWebGLAsync = () => {
      if (disposed || reducedRef.current) return;
      const initialBackend = profilerRef.current?.getSnapshot().backend ?? 'webgl2';
      if (initialBackend !== 'webgl2') {
        glLostRef.current = true;
        return;
      }

      let initAct = 0;
      const curT = clamp(timeRef.current, 0, TOTAL_INTRO_DURATION);
      for (let i = INTRO_ACTS.length - 1; i >= 0; i--) {
        if (curT >= INTRO_ACTS[i].startSec) {
          initAct = i;
          break;
        }
      }

      const created = IntroWebGLRenderer.createAsync(
        glCanvas,
        initAct,
        () => {
          glLostRef.current = true;
          glReadyAtRef.current = null;
          const snap = profilerRef.current?.markWebGLFallback(true);
          if (snap) onProfileChangeRef.current?.(snap);
        },
        () => {
          glLostRef.current = false;
          glReadyAtRef.current = null;
          const snap = profilerRef.current?.markWebGLFallback(false);
          if (snap) onProfileChangeRef.current?.(snap);
          const { w, h } = sizeRef.current;
          const cfg = snap?.config ?? TIER_CONFIGS.cinema;
          created?.resize(w, h, cfg.shaderScale, cfg.maxDpr, cfg.enableGpuBloom);
        },
      );

      if (!created) {
        glLostRef.current = true;
        const snap = profilerRef.current?.markWebGLFallback(true);
        if (snap) onProfileChangeRef.current?.(snap);
        return;
      }

      glRenderer = created;
      glRef.current = created;
      const snap = profilerRef.current?.attachWebGLContext(created.getContext());
      if (snap) onProfileChangeRef.current?.(snap);
      const { w, h } = sizeRef.current;
      const cfg = snap?.config ?? TIER_CONFIGS.cinema;
      created.resize(w, h, cfg.shaderScale, cfg.maxDpr, cfg.enableGpuBloom);
    };

    initRaf1 = window.requestAnimationFrame(() => {
      initRaf1 = null;
      initRaf2 = window.requestAnimationFrame(() => {
        initRaf2 = null;
        initWebGLAsync();
      });
    });

    const ro = new ResizeObserver(() => {
      resize();
      drawFrame(performance.now());
    });
    ro.observe(wrap);
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      disposed = true;
      if (initRaf1 !== null) window.cancelAnimationFrame(initRaf1);
      if (initRaf2 !== null) window.cancelAnimationFrame(initRaf2);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      if (glRenderer) {
        glRenderer.dispose();
        if (glRef.current === glRenderer) glRef.current = null;
      }
    };
  }, [timeRef, dissolveProgressRef]);

  // Immediately apply quality-tier changes & Reduced Motion switches
  useEffect(() => {
    if (reducedMotion) glReadyAtRef.current = null;
    const glRenderer = glRef.current;
    const { w, h } = sizeRef.current;
    const cfg = profilerRef.current?.getSnapshot().config ?? TIER_CONFIGS.cinema;
    glRenderer?.resize(w, h, cfg.shaderScale, cfg.maxDpr, cfg.enableGpuBloom);
    drawRef.current(performance.now());
  }, [reducedMotion, staticTimeSec, qualityTick]);

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-[#050815]">
      <canvas ref={glCanvasRef} className="absolute inset-0 block w-full h-full" aria-hidden="true" />
      <canvas ref={fgCanvasRef} className="absolute inset-0 block w-full h-full" aria-hidden="true" />
    </div>
  );
};
