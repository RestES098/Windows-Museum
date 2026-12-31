import { CREATOR_META } from '../config/creatorMeta';
import { resolveEraAvatar, type UserProfileState } from '../data/eraAvatars';
import { ERA_MUSEUM_META } from '../data/featureRegistry';
import type { EraId } from '../kernel/types';

export interface CollectorCardOptions {
  era: EraId;
  win9xEdition?: '95' | '98';
  win8Edition?: '8' | '8.1';
  xpVariant?: 'Luna Blue' | 'Olive Green' | 'Silver';
  profile: UserProfileState;
  unlockedCount: number;
  totalAchievements: number;
  lang: 'fa' | 'en';
}

export const COLLECTOR_CARD_WIDTH = 1800;
export const COLLECTOR_CARD_HEIGHT = 1125;

export function getCollectorCardLabel(
  era: EraId,
  lang: 'fa' | 'en',
  win9xEdition: '95' | '98' = '98',
  win8Edition: '8' | '8.1' = '8.1',
): string {
  const isFa = lang === 'fa';
  switch (era) {
    case '1.0':
      return isFa ? 'پانچ‌کارت فسفری CRT (۱۹۸۵)' : 'Win 1.0 Phosphor Punch-Card';
    case '3.1':
      return isFa ? 'گواهی‌نامه برجسته ۱۶بیتی ProgMan' : 'Win 3.1 Guild Certificate';
    case '95':
      return isFa
        ? win9xEdition === '95'
          ? 'کاور سی‌دی Shareware 95'
          : 'کاور سی‌دی هولوگرافیک 98 SE'
        : win9xEdition === '95'
          ? 'Win 95 Shareware CD Cover'
          : 'Win 98 SE Holographic CD Cover';
    case 'xp':
      return isFa ? 'کارت‌پستال براق Bliss و Luna' : 'Win XP Bliss Collector Postcard';
    case 'vista':
      return isFa ? 'کارت شیشه‌ای Obsidian Aurora' : 'Vista Obsidian Aurora Edition';
    case '7':
      return isFa ? 'لوح کریستالی Aero Glass 7' : 'Win 7 Crystal Aero Plaque';
    case '8':
      return isFa
        ? `پوستر سوئیسی Metro (${win8Edition})`
        : `Win ${win8Edition} Metro Tile Poster`;
    case '10':
      return isFa ? 'پوستر Volumetric Acrylic Hero' : 'Win 10 Acrylic Hero Edition';
    case '11':
    default:
      return isFa ? 'بلیط موزه Fluent 2 Mica' : 'Win 11 Fluent 2 Mica Ticket';
  }
}

function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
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

function hasRtlChars(text: string): boolean {
  return /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(text);
}

function drawMicroNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha = 0.035,
  step = 6,
  seed = 1337,
): void {
  ctx.save();
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let y = 0; y < h; y += step * 2) {
    for (let x = 0; x < w; x += step * 2) {
      if (rand() > 0.62) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  ctx.restore();
}

function drawMiniBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  seedText: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  let hash = 7;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  let cx = x;
  let idx = 0;
  while (cx < x + w - 4) {
    const bit = ((hash >>> (idx % 24)) + idx * 7) % 5;
    const barW = bit === 0 ? 5 : bit === 1 ? 3 : 2;
    ctx.fillRect(cx, y, Math.min(barW, x + w - cx), h);
    cx += barW + (bit % 2 === 0 ? 3 : 4);
    idx++;
  }
  ctx.restore();
}

function drawAuthenticEraLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  era: EraId,
): void {
  ctx.save();
  if (era === '1.0') {
    // Classic asymmetric 4-pane 1985 cyan geometric frame
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = Math.max(3, size * 0.065);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
    ctx.fillRect(x, y, size * 0.36, size * 0.44);
    ctx.strokeRect(x, y, size * 0.36, size * 0.44);
    ctx.fillRect(x + size * 0.44, y, size * 0.56, size * 0.44);
    ctx.strokeRect(x + size * 0.44, y, size * 0.56, size * 0.44);
    ctx.fillRect(x, y + size * 0.52, size * 0.36, size * 0.48);
    ctx.strokeRect(x, y + size * 0.52, size * 0.36, size * 0.48);
    ctx.fillRect(x + size * 0.44, y + size * 0.52, size * 0.56, size * 0.48);
    ctx.strokeRect(x + size * 0.44, y + size * 0.52, size * 0.56, size * 0.48);
  } else if (era === '3.1' || era === '95') {
    // Flying 90s pixel trail + wavy 4-color flag
    const trailColors = ['#000000', '#1E293B', '#475569'];
    const p = size * 0.09;
    ctx.fillStyle = trailColors[0];
    ctx.fillRect(x, y + size * 0.18, p, p);
    ctx.fillRect(x + p * 1.4, y + size * 0.34, p, p);
    ctx.fillRect(x + p * 0.3, y + size * 0.52, p, p);
    ctx.fillRect(x + p * 1.3, y + size * 0.68, p, p);

    const drawFlagPane = (px: number, py: number, pw: number, ph: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px, py + ph * 0.16);
      ctx.quadraticCurveTo(px + pw * 0.5, py - ph * 0.14, px + pw, py + ph * 0.08);
      ctx.lineTo(px + pw, py + ph * 0.92);
      ctx.quadraticCurveTo(px + pw * 0.5, py + ph * 0.72, px, py + ph);
      ctx.closePath();
      ctx.fill();
      if (era === '3.1') {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(1.5, size * 0.03);
        ctx.stroke();
      }
    };
    const fx = x + size * 0.25;
    const fw = size * 0.33;
    const fh = size * 0.34;
    const gap = size * 0.06;
    drawFlagPane(fx, y + size * 0.1, fw, fh, '#E11D48');
    drawFlagPane(fx + fw + gap, y + size * 0.14, fw, fh, '#65A30D');
    drawFlagPane(fx, y + size * 0.1 + fh + gap, fw, fh, '#0284C7');
    drawFlagPane(fx + fw + gap, y + size * 0.14 + fh + gap, fw, fh, '#FACC15');
  } else if (era === 'xp') {
    // Glossy frameless 4-color waving XP flag
    const pane = (px: number, py: number, pw: number, ph: number, c1: string, c2: string) => {
      const g = ctx.createLinearGradient(px, py, px + pw, py + ph);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(px, py + ph * 0.18);
      ctx.quadraticCurveTo(px + pw * 0.5, py - ph * 0.18, px + pw, py + ph * 0.08);
      ctx.lineTo(px + pw - size * 0.04, py + ph * 0.9);
      ctx.quadraticCurveTo(px + pw * 0.45, py + ph * 0.72, px - size * 0.04, py + ph);
      ctx.closePath();
      ctx.fill();
    };
    const fw = size * 0.42;
    const fh = size * 0.39;
    pane(x + size * 0.08, y + size * 0.08, fw, fh, '#FF6B3D', '#DC2626');
    pane(x + size * 0.54, y + size * 0.14, fw, fh, '#9AE630', '#4D7C0F');
    pane(x + size * 0.04, y + size * 0.51, fw, fh, '#60A5FA', '#0284C7');
    pane(x + size * 0.5, y + size * 0.57, fw, fh, '#FDE047', '#EA580C');
  } else if (era === 'vista') {
    // Glossy circular Vista Glass Orb containing 4-color flag
    const cx = x + size / 2;
    const cy = y + size / 2;
    const rad = size * 0.48;
    const orb = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.3, rad * 0.1, cx, cy, rad);
    orb.addColorStop(0, '#5EEAD4');
    orb.addColorStop(0.55, '#0F766E');
    orb.addColorStop(1, '#042F2E');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.stroke();

    const s = size * 0.22;
    const gx = cx - s - 2;
    const gy = cy - s - 2;
    ctx.fillStyle = '#EF4444';
    rrect(ctx, gx, gy, s, s, 3);
    ctx.fill();
    ctx.fillStyle = '#84CC16';
    rrect(ctx, gx + s + 4, gy + 2, s, s, 3);
    ctx.fill();
    ctx.fillStyle = '#0EA5E9';
    rrect(ctx, gx - 2, gy + s + 4, s, s, 3);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    rrect(ctx, gx + s + 2, gy + s + 6, s, s, 3);
    ctx.fill();

    // Specular top dome reflection
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - rad * 0.36, rad * 0.68, rad * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (era === '7') {
    // Radiant glowing Aero Glass flag
    ctx.shadowColor = '#7DD3FC';
    ctx.shadowBlur = size * 0.35;
    const fw = size * 0.42;
    const fh = size * 0.4;
    ctx.fillStyle = '#F43F5E';
    rrect(ctx, x + size * 0.06, y + size * 0.08, fw, fh, 5);
    ctx.fill();
    ctx.fillStyle = '#84CC16';
    rrect(ctx, x + size * 0.53, y + size * 0.12, fw, fh, 5);
    ctx.fill();
    ctx.fillStyle = '#0EA5E9';
    rrect(ctx, x + size * 0.04, y + size * 0.52, fw, fh, 5);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    rrect(ctx, x + size * 0.51, y + size * 0.56, fw, fh, 5);
    ctx.fill();
  } else if (era === '8' || era === '10') {
    // Crisp flat perspective trapezoid quad
    ctx.fillStyle = era === '8' ? '#00ADEF' : '#0078D6';
    const gap = size * 0.07;
    // Left top
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.15);
    ctx.lineTo(x + size * 0.42, y + size * 0.09);
    ctx.lineTo(x + size * 0.42, y + size * 0.5 - gap / 2);
    ctx.lineTo(x, y + size * 0.5 - gap / 2);
    ctx.closePath();
    ctx.fill();
    // Right top
    ctx.beginPath();
    ctx.moveTo(x + size * 0.42 + gap, y + size * 0.08);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size, y + size * 0.5 - gap / 2);
    ctx.lineTo(x + size * 0.42 + gap, y + size * 0.5 - gap / 2);
    ctx.closePath();
    ctx.fill();
    // Left bottom
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.5 + gap / 2);
    ctx.lineTo(x + size * 0.42, y + size * 0.5 + gap / 2);
    ctx.lineTo(x + size * 0.42, y + size * 0.91);
    ctx.lineTo(x, y + size * 0.85);
    ctx.closePath();
    ctx.fill();
    // Right bottom
    ctx.beginPath();
    ctx.moveTo(x + size * 0.42 + gap, y + size * 0.5 + gap / 2);
    ctx.lineTo(x + size, y + size * 0.5 + gap / 2);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x + size * 0.42 + gap, y + size * 0.92);
    ctx.closePath();
    ctx.fill();
  } else {
    // Windows 11 — Symmetrical Fluent 2 gradient 4-square grid
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, '#60CDFF');
    g.addColorStop(0.55, '#0091EA');
    g.addColorStop(1, '#005FB8');
    ctx.fillStyle = g;
    const gap = size * 0.09;
    const p = (size - gap) / 2;
    rrect(ctx, x, y, p, p, 3);
    ctx.fill();
    rrect(ctx, x + p + gap, y, p, p, 3);
    ctx.fill();
    rrect(ctx, x, y + p + gap, p, p, 3);
    ctx.fill();
    rrect(ctx, x + p + gap, y + p + gap, p, p, 3);
    ctx.fill();
  }
  ctx.restore();
}

function drawAvatarPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  era: EraId,
  accent: string,
  avatarLabel: string,
  displayName: string,
): void {
  ctx.save();
  const isCircular = era === '10' || era === '11';
  const isSharp = era === '1.0' || era === '3.1' || era === '95' || era === '8';

  const drawFrame = () => {
    if (isCircular) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    } else {
      rrect(ctx, cx - radius, cy - radius, radius * 2, radius * 2, isSharp ? 6 : 22);
    }
  };

  // Back glow
  if (era === 'vista' || era === '7' || era === '10' || era === '11') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 32;
  }

  const g = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  g.addColorStop(0, accent);
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  drawFrame();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = era === '3.1' || era === '95' ? '#FFFFFF' : 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  drawFrame();
  ctx.stroke();

  // Inner specular curve
  ctx.save();
  drawFrame();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, cy - radius * 0.55, radius * 1.1, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Centered monogram or initial
  const initial = (displayName.trim()[0] || 'W').toUpperCase();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(radius * 0.78)}px "Segoe UI", Tahoma, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, cx, cy + 2);

  // Subtitle pill below portrait
  ctx.font = '700 15px Consolas, monospace';
  const labelW = ctx.measureText(avatarLabel.toUpperCase()).width + 26;
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  rrect(ctx, cx - labelW / 2, cy + radius + 14, labelW, 28, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(avatarLabel.toUpperCase(), cx, cy + radius + 28.5);
  ctx.restore();
}

function drawProgressRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  unlocked: number,
  total: number,
  accent: string,
  trackColor: string,
  textColor: string,
): void {
  ctx.save();
  const pct = Math.max(0, Math.min(1, unlocked / Math.max(1, total)));
  ctx.lineWidth = 9;
  ctx.strokeStyle = trackColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 22px "Segoe UI", sans-serif';
  ctx.fillText(`${unlocked}/${total}`, cx, cy - 2);
  ctx.font = '600 10px Consolas, monospace';
  ctx.globalAlpha = 0.78;
  ctx.fillText('BADGES', cx, cy + 16);
  ctx.restore();
}

/**
 * Strictly handle-only creator signature bar for all exported PNGs.
 * Zero raw URL text displayed anywhere — only crisp vector icons + handles.
 */
export function drawSleekCreatorSignature(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    align?: 'left' | 'right';
    textColor?: string;
    mutedColor?: string;
    pillBg?: string;
    pillBorder?: string;
    showBadge?: boolean;
    scale?: number;
  },
): void {
  const {
    x,
    y,
    align = 'right',
    textColor = '#F8FAFC',
    mutedColor = '#CBD5E1',
    pillBg,
    pillBorder,
    showBadge = false,
    scale = 1,
  } = opts;

  ctx.save();
  const iconS = 20 * scale;
  const gap = 8 * scale;
  const divGap = 14 * scale;
  const fontMain = `700 ${Math.round(15 * scale)}px "Segoe UI", system-ui, sans-serif`;
  const fontHandle = `600 ${Math.round(14.5 * scale)}px Consolas, monospace`;
  const fontBadge = `700 ${Math.round(13 * scale)}px "Segoe UI", system-ui, sans-serif`;

  ctx.font = fontMain;
  const liText = CREATOR_META.linkedinLabel;
  const liW = ctx.measureText(liText).width;

  ctx.font = fontHandle;
  const ghText = CREATOR_META.githubHandle;
  const ghW = ctx.measureText(ghText).width;

  ctx.font = fontBadge;
  const badgeText = CREATOR_META.editionBadgeEn;
  const badgeW = showBadge ? ctx.measureText(badgeText).width + divGap * 2 : 0;

  const totalW = iconS + gap + liW + divGap * 2 + iconS + gap + ghW + badgeW;
  const startX = align === 'right' ? x - totalW : x;
  const midY = y + iconS / 2;

  if (pillBg) {
    const px = 14 * scale;
    const py = 8 * scale;
    ctx.fillStyle = pillBg;
    rrect(ctx, startX - px, y - py, totalW + px * 2, iconS + py * 2, 12 * scale);
    ctx.fill();
    if (pillBorder) {
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = Math.max(1, 1.3 * scale);
      ctx.stroke();
    }
  }

  let cur = startX;

  // 1. Vector LinkedIn Square Icon (#0A66C2)
  ctx.fillStyle = '#0A66C2';
  rrect(ctx, cur, y, iconS, iconS, 4 * scale);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${Math.round(12 * scale)}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('in', cur + iconS / 2, midY + 0.5);
  cur += iconS + gap;

  ctx.textAlign = 'left';
  ctx.fillStyle = textColor;
  ctx.font = fontMain;
  ctx.fillText(liText, cur, midY + 0.5);
  cur += liW + divGap;

  // Hairline divider
  ctx.strokeStyle = mutedColor;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(cur, y + 2 * scale);
  ctx.lineTo(cur, y + iconS - 2 * scale);
  ctx.stroke();
  ctx.globalAlpha = 1;
  cur += divGap;

  // 2. Vector GitHub Octocat silhouette inside dark circle
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(cur + iconS / 2, midY, iconS / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1 * scale;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  const gx = cur + iconS / 2;
  const gy = midY + 0.5 * scale;
  ctx.beginPath();
  ctx.arc(gx, gy + 0.6 * scale, 5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(gx - 4.5 * scale, gy - 2 * scale);
  ctx.lineTo(gx - 3.8 * scale, gy - 5.6 * scale);
  ctx.lineTo(gx - 1.2 * scale, gy - 3.5 * scale);
  ctx.moveTo(gx + 4.5 * scale, gy - 2 * scale);
  ctx.lineTo(gx + 3.8 * scale, gy - 5.6 * scale);
  ctx.lineTo(gx + 1.2 * scale, gy - 3.5 * scale);
  ctx.fill();
  cur += iconS + gap;

  ctx.textAlign = 'left';
  ctx.fillStyle = mutedColor;
  ctx.font = fontHandle;
  ctx.fillText(ghText, cur, midY + 0.5);
  cur += ghW;

  if (showBadge) {
    cur += divGap;
    ctx.strokeStyle = mutedColor;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(cur, y + 2 * scale);
    ctx.lineTo(cur, y + iconS - 2 * scale);
    ctx.stroke();
    ctx.globalAlpha = 1;
    cur += divGap;
    ctx.fillStyle = textColor;
    ctx.font = fontBadge;
    ctx.fillText(badgeText, cur, midY + 0.5);
  }

  ctx.restore();
}

export const drawMuseumCreatorPlate = drawSleekCreatorSignature;
export const drawCanvasCreatorSignature = drawSleekCreatorSignature;

interface CollectorContentPalette {
  text: string;
  muted: string;
  accent: string;
  panelBg: string;
  panelBorder: string;
  ringTrack: string;
  sigText: string;
  sigMuted: string;
}

function drawCardBodyAndFooter(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    footerY: number;
    eraTitle: string;
    eraSub: string;
    cpu: string;
    ram: string;
    build: string;
    serial: string;
    profile: UserProfileState;
    unlockedCount: number;
    totalAchievements: number;
    palette: CollectorContentPalette;
    sigRightX: number;
    era: EraId;
  },
): void {
  const {
    x,
    y,
    w,
    footerY,
    eraTitle,
    eraSub,
    cpu,
    ram,
    build,
    serial,
    profile,
    unlockedCount,
    totalAchievements,
    palette,
    sigRightX,
    era,
  } = opts;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Era Title + Subtitle
  ctx.fillStyle = palette.text;
  ctx.font = era === '8' ? '300 72px "Segoe UI", sans-serif' : '800 62px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(eraTitle, x, y);

  ctx.fillStyle = palette.accent;
  ctx.font = era === '1.0' ? '700 22px Consolas, monospace' : '600 23px "Segoe UI", Consolas, monospace';
  ctx.fillText(eraSub, x, y + (era === '8' ? 84 : 74));

  // Main Collector Identity Panel
  const panelY = y + 128;
  const panelH = profile.bio.trim() ? 310 : 230;
  ctx.fillStyle = palette.panelBg;
  ctx.strokeStyle = palette.panelBorder;
  ctx.lineWidth = 2;
  rrect(ctx, x, panelY, w, panelH, era === '1.0' || era === '3.1' || era === '8' ? 4 : 18);
  ctx.fill();
  ctx.stroke();

  // Top 3 telemetry columns
  const col1 = x + 36;
  const col2 = x + w * 0.34;
  const col3 = x + w * 0.65;

  ctx.fillStyle = palette.muted;
  ctx.font = '700 14px Consolas, monospace';
  ctx.fillText('COLLECTOR NAME', col1, panelY + 28);
  ctx.fillText('COMPUTER HOST', col2, panelY + 28);
  ctx.fillText('ARCHIVE BUILD', col3, panelY + 28);

  const nameStr = (profile.displayName || 'Explorer').slice(0, 22);
  ctx.fillStyle = palette.text;
  ctx.font = '700 32px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(nameStr, col1, panelY + 54);
  ctx.font = '700 28px Consolas, monospace';
  ctx.fillText((profile.computerName || 'RETRO-PC').slice(0, 14), col2, panelY + 58);
  ctx.fillStyle = palette.accent;
  ctx.font = '700 24px Consolas, monospace';
  ctx.fillText(build, col3, panelY + 60);

  // Subtle horizontal divider
  ctx.strokeStyle = palette.panelBorder;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 32, panelY + 122);
  ctx.lineTo(x + w - 32, panelY + 122);
  ctx.stroke();

  // Hardware spec row + Progress ring
  ctx.fillStyle = palette.muted;
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText('HISTORICAL CPU', col1, panelY + 144);
  ctx.fillText('MEMORY SPEC', col2, panelY + 144);

  ctx.fillStyle = palette.text;
  ctx.font = '600 22px "Segoe UI", Consolas, monospace';
  ctx.fillText(cpu, col1, panelY + 168);
  ctx.fillText(ram, col2, panelY + 168);

  drawProgressRing(
    ctx,
    x + w - 82,
    panelY + 174,
    38,
    unlockedCount,
    totalAchievements,
    palette.accent,
    palette.ringTrack,
    palette.text,
  );

  // Favorite Memory Quote (RTL/LTR aware!)
  if (profile.bio.trim()) {
    const bioY = panelY + 230;
    ctx.strokeStyle = palette.panelBorder;
    ctx.beginPath();
    ctx.moveTo(x + 32, bioY - 12);
    ctx.lineTo(x + w - 32, bioY - 12);
    ctx.stroke();

    const bio = profile.bio.trim().slice(0, 74);
    const bioIsRtl = hasRtlChars(bio);
    ctx.fillStyle = palette.muted;
    ctx.font = '700 12px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FAVORITE WINDOWS MEMORY', col1, bioY + 2);

    ctx.fillStyle = palette.text;
    ctx.font = 'italic 24px "Segoe UI", Tahoma, sans-serif';
    if (bioIsRtl) {
      ctx.textAlign = 'right';
      ctx.fillText(`«${bio}»`, x + w - 36, bioY + 28);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText(`“${bio}”`, col1, bioY + 28);
    }
  }

  // Serial + Mini Barcode (bottom left)
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.muted;
  ctx.font = '700 16px Consolas, monospace';
  ctx.fillText(serial, x, footerY - 22);
  drawMiniBarcode(ctx, x, footerY + 4, 210, 22, palette.muted, serial);

  // Official edition label + handle-only LinkedIn & GitHub signature (bottom right, generous padding!)
  drawSleekCreatorSignature(ctx, {
    x: sigRightX,
    y: footerY + 2,
    align: 'right',
    textColor: palette.sigText,
    mutedColor: palette.sigMuted,
    showBadge: true,
    scale: 1.08,
  });

  ctx.restore();
}

export function renderCollectorCardToCanvas(
  canvas: HTMLCanvasElement,
  opts: CollectorCardOptions,
): void {
  const {
    era,
    win9xEdition = '98',
    win8Edition = '8.1',
    xpVariant = 'Luna Blue',
    profile,
    unlockedCount,
    totalAchievements,
  } = opts;

  const W = COLLECTOR_CARD_WIDTH;
  const H = COLLECTOR_CARD_HEIGHT;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  const meta = ERA_MUSEUM_META[era];
  const avatar = resolveEraAvatar(era, profile.eraAvatars[era]);
  const eraCode =
    era === '95'
      ? win9xEdition === '95'
        ? 'W95'
        : 'W98'
      : era === '8'
        ? win8Edition === '8'
          ? 'W80'
          : 'W81'
        : `W${era.replace('.', '').toUpperCase()}`;
  const serial = `WM-3.0-${eraCode}-${String(unlockedCount).padStart(2, '0')}${String(
    (profile.displayName.length * 37 + 1985) % 99,
  ).padStart(2, '0')}`;

  if (era === '1.0') {
    // 1. Windows 1.0 (1985) — Phosphor IBM/CRT Hardware Punch-Card Pass
    ctx.fillStyle = '#041412';
    ctx.fillRect(0, 0, W, H);

    // Subtle schematic grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    // Phosphor CRT vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.7);
    vig.addColorStop(0, 'rgba(0, 229, 255, 0.08)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);

    // Dot-matrix tractor punch holes along left & right edges
    ctx.fillStyle = '#00E5FF';
    for (let y = 78; y < H - 70; y += 64) {
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(32, y, 10, 0, Math.PI * 2);
      ctx.arc(W - 32, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Double glowing phosphor technical frame
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 56, W - 144, H - 112);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(88, 72, W - 176, H - 144);

    drawAuthenticEraLogo(ctx, 130, 114, 96, '1.0');
    drawAvatarPortrait(ctx, W - 260, 275, 92, '1.0', '#00E5FF', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 130,
      y: 256,
      w: 1120,
      footerY: H - 150,
      eraTitle: 'MICROSOFT WINDOWS 1.01',
      eraSub: 'MS-DOS EXECUTIVE • INTERFACE MANAGER • 1985',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: 'BUILD 1.01',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 128,
      era: '1.0',
      palette: {
        text: '#CCFBF1',
        muted: '#2DD4BF',
        accent: '#00E5FF',
        panelBg: 'rgba(6, 44, 42, 0.58)',
        panelBorder: 'rgba(0, 229, 255, 0.55)',
        ringTrack: 'rgba(0, 229, 255, 0.18)',
        sigText: '#CCFBF1',
        sigMuted: '#5EEAD4',
      },
    });
  } else if (era === '3.1') {
    // 2. Windows 3.1 (1992) — 16-Bit Beveled Museum Guild Certificate
    ctx.fillStyle = '#008080';
    ctx.fillRect(0, 0, W, H);
    drawMicroNoise(ctx, W, H, 0.04, 8, 310);

    // Classic tiled diagonal pattern
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    for (let d = -H; d < W + H; d += 64) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + H, H);
      ctx.stroke();
    }

    // Multi-bevel chiseled dialog frame
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(72, 60, W - 144, H - 120);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 60, W - 144, H - 120);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(76, H - 64);
    ctx.lineTo(76, 64);
    ctx.lineTo(W - 76, 64);
    ctx.stroke();
    ctx.strokeStyle = '#808080';
    ctx.beginPath();
    ctx.moveTo(W - 76, 64);
    ctx.lineTo(W - 76, H - 64);
    ctx.lineTo(76, H - 64);
    ctx.stroke();

    // Royal navy Program Manager header strip
    ctx.fillStyle = '#000080';
    ctx.fillRect(88, 76, W - 176, 74);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Program Manager — 16-Bit Museum Guild Certificate', 114, 113);

    // Classic window control boxes
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(W - 156, 88, 52, 50);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 156, 88, 52, 50);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('▼', W - 141, 115);

    // Embossed gold foil 16-bit ribbon seal
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.moveTo(W - 260, 410);
    ctx.lineTo(W - 300, 540);
    ctx.lineTo(W - 260, 508);
    ctx.lineTo(W - 220, 540);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawAuthenticEraLogo(ctx, 130, 182, 108, '3.1');
    drawAvatarPortrait(ctx, W - 260, 315, 96, '3.1', '#000080', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 130,
      y: 304,
      w: 1120,
      footerY: H - 154,
      eraTitle: 'Microsoft Windows 3.1',
      eraSub: 'JANUS • 386 ENHANCED MODE • WINFILE & MINESWEEPER',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: '3.10.103',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 128,
      era: '3.1',
      palette: {
        text: '#0F172A',
        muted: '#334155',
        accent: '#000080',
        panelBg: '#FFFFFF',
        panelBorder: '#808080',
        ringTrack: '#CBD5E1',
        sigText: '#0F172A',
        sigMuted: '#334155',
      },
    });
  } else if (era === '95') {
    // 3. Windows 95 / 98 SE — Collector Shareware CD-ROM Jewel-Case Edition
    const is98 = win9xEdition === '98';
    if (is98) {
      const g = ctx.createLinearGradient(160, 0, W, H);
      g.addColorStop(0, '#000080');
      g.addColorStop(0.45, '#1084D0');
      g.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = g;
    } else {
      const g = ctx.createLinearGradient(160, 0, W, H);
      g.addColorStop(0, '#005A5A');
      g.addColorStop(0.55, '#008080');
      g.addColorStop(1, '#0F766E');
      ctx.fillStyle = g;
    }
    ctx.fillRect(0, 0, W, H);

    // Sunlit clouds on Win 98 SE
    if (is98) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      const drawCloud = (cx: number, cy: number, rx: number, ry: number) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(680, 180, 220, 75);
      drawCloud(820, 155, 160, 68);
      drawCloud(1250, 220, 260, 82);
    }

    // Ribbed metallic jewel-case spine on the left
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, 156, H);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let sx = 12; sx < 144; sx += 14) {
      ctx.fillRect(sx, 0, 4, H);
    }
    ctx.fillStyle = is98 ? '#1084D0' : '#C0C0C0';
    ctx.fillRect(156, 0, 14, H);

    ctx.save();
    ctx.translate(78, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'center';
    ctx.font = '800 28px Consolas, monospace';
    ctx.fillText(
      is98 ? 'WINDOWS 98 SE  •  COLLECTOR CD-ROM' : 'WINDOWS 95  •  SHAREWARE DISC EDITION',
      0,
      10,
    );
    ctx.restore();

    // Iridescent holographic CD-ROM disc peek
    ctx.save();
    const dcx = W - 210;
    const dcy = 240;
    const dr = 148;
    const discG = ctx.createLinearGradient(dcx - dr, dcy - dr, dcx + dr, dcy + dr);
    discG.addColorStop(0, '#E0F2FE');
    discG.addColorStop(0.28, '#FDE047');
    discG.addColorStop(0.55, '#F472B6');
    discG.addColorStop(0.8, '#38BDF8');
    discG.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = discG;
    ctx.beginPath();
    ctx.arc(dcx, dcy, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(dcx, dcy);
    ctx.arc(dcx, dcy, dr, -0.5, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(dcx, dcy, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dcx, dcy, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Rainbow accent stripe along top edge for 98 SE
    if (is98) {
      const rb = ctx.createLinearGradient(170, 0, W, 0);
      rb.addColorStop(0, '#EF4444');
      rb.addColorStop(0.25, '#FACC15');
      rb.addColorStop(0.5, '#22C55E');
      rb.addColorStop(0.75, '#0EA5E9');
      rb.addColorStop(1, '#A855F7');
      ctx.fillStyle = rb;
      ctx.fillRect(170, 0, W - 170, 12);
    }

    drawAuthenticEraLogo(ctx, 224, 96, 108, '95');
    drawAvatarPortrait(
      ctx,
      W - 210,
      540,
      86,
      '95',
      is98 ? '#1084D0' : '#000080',
      avatar.label,
      profile.displayName,
    );

    drawCardBodyAndFooter(ctx, {
      x: 224,
      y: 256,
      w: 1120,
      footerY: H - 138,
      eraTitle: is98 ? 'Microsoft Windows 98 SE' : 'Microsoft Windows 95',
      eraSub: is98
        ? 'MEMPHIS • QUICK LAUNCH & ACTIVE DESKTOP • 1998'
        : 'CHICAGO • START MENU REVOLUTION • 1995',
      cpu: is98 ? 'Pentium II @ 266 MHz' : 'Pentium @ 133 MHz',
      ram: is98 ? '64 MB SDRAM' : '16 MB EDO RAM',
      build: is98 ? '4.10.2222 A' : '4.00.950',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 82,
      era: '95',
      palette: {
        text: '#FFFFFF',
        muted: '#E2E8F0',
        accent: '#FEF08A',
        panelBg: 'rgba(15, 23, 42, 0.72)',
        panelBorder: 'rgba(255, 255, 255, 0.48)',
        ringTrack: 'rgba(255, 255, 255, 0.22)',
        sigText: '#FFFFFF',
        sigMuted: '#E2E8F0',
      },
    });
  } else if (era === 'xp') {
    // 4. Windows XP (2001) — Iconic Bliss & Luna Glossy Collector Postcard
    const isOlive = xpVariant === 'Olive Green';
    const isSilver = xpVariant === 'Silver';
    const lunaDark = isOlive ? '#5E743C' : isSilver ? '#64748B' : '#0046C7';
    const lunaMid = isOlive ? '#8BA15B' : isSilver ? '#B4BAC9' : '#245DDA';
    const lunaLight = isOlive ? '#B4C67E' : isSilver ? '#E2E8F0' : '#4C8DF6';

    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    sky.addColorStop(0, '#1D56C8');
    sky.addColorStop(0.65, '#60A5FA');
    sky.addColorStop(1, '#DBEAFE');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Volumetric Bliss clouds
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    const cloud = (cx: number, cy: number, rx: number, ry: number) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    cloud(460, 180, 210, 62);
    cloud(620, 165, 160, 52);
    cloud(1280, 145, 240, 68);
    cloud(1440, 168, 150, 44);

    // Layered rolling emerald Bliss hills
    const backHill = ctx.createLinearGradient(0, H * 0.44, 0, H);
    backHill.addColorStop(0, '#84CC16');
    backHill.addColorStop(1, '#15803D');
    ctx.fillStyle = backHill;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.58);
    ctx.bezierCurveTo(W * 0.32, H * 0.36, W * 0.72, H * 0.68, W, H * 0.46);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    const frontHill = ctx.createLinearGradient(0, H * 0.62, 0, H);
    frontHill.addColorStop(0, '#65A30D');
    frontHill.addColorStop(1, '#14532D');
    ctx.fillStyle = frontHill;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.72);
    ctx.bezierCurveTo(W * 0.42, H * 0.56, W * 0.75, H * 0.84, W, H * 0.62);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Glossy rounded Luna outer frame
    ctx.fillStyle = 'rgba(236, 233, 216, 0.9)';
    rrect(ctx, 64, 62, W - 128, H - 124, 28);
    ctx.fill();
    ctx.strokeStyle = lunaDark;
    ctx.lineWidth = 8;
    ctx.stroke();

    // Glossy Luna header bar
    const hdr = ctx.createLinearGradient(68, 66, 68, 176);
    hdr.addColorStop(0, lunaLight);
    hdr.addColorStop(0.45, lunaMid);
    hdr.addColorStop(1, lunaDark);
    ctx.fillStyle = hdr;
    rrect(ctx, 68, 66, W - 136, 108, 22);
    ctx.fill();

    // Iconic glossy green Start-pill accent badge
    const sp = ctx.createLinearGradient(W - 290, 86, W - 290, 152);
    sp.addColorStop(0, '#74E354');
    sp.addColorStop(1, '#1C7C1A');
    ctx.fillStyle = sp;
    rrect(ctx, W - 296, 88, 186, 62, 31);
    ctx.fill();
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'italic 800 30px "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('start', W - 203, 120);

    drawAuthenticEraLogo(ctx, 108, 82, 74, 'xp');
    ctx.textAlign = 'left';
    ctx.fillStyle = isSilver ? '#0F172A' : '#FFFFFF';
    ctx.font = 'bold 34px Tahoma, sans-serif';
    ctx.fillText(`Windows XP Professional — ${xpVariant}`, 202, 120);

    drawAvatarPortrait(ctx, W - 256, 336, 98, 'xp', lunaMid, avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 118,
      y: 236,
      w: 1160,
      footerY: H - 150,
      eraTitle: 'Microsoft Windows XP',
      eraSub: 'WHISTLER • BLISS LUNA & ROVER COMPANION • 2001',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: '5.1.2600 SP3',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 122,
      era: 'xp',
      palette: {
        text: '#0F172A',
        muted: '#334155',
        accent: lunaDark,
        panelBg: '#FFFFFF',
        panelBorder: '#93C5FD',
        ringTrack: '#DBEAFE',
        sigText: '#0F172A',
        sigMuted: '#334155',
      },
    });
  } else if (era === 'vista') {
    // 5. Windows Vista (2007) — Obsidian Aero Aurora Glass Edition
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#040911');
    bg.addColorStop(0.55, '#072227');
    bg.addColorStop(1, '#060D17');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Translucent Aurora light curtains (teal, emerald, gold)
    const curtain = (x1: number, col1: string, col2: string) => {
      const g = ctx.createLinearGradient(x1, 0, x1 + 420, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.45, col1);
      g.addColorStop(0.75, col2);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.bezierCurveTo(x1 + 260, H * 0.3, x1 - 120, H * 0.7, x1 + 320, H);
      ctx.lineTo(x1 + 580, H);
      ctx.bezierCurveTo(x1 + 220, H * 0.65, x1 + 540, H * 0.25, x1 + 280, 0);
      ctx.closePath();
      ctx.fill();
    };
    curtain(240, 'rgba(20, 184, 166, 0.36)', 'rgba(16, 185, 129, 0.14)');
    curtain(860, 'rgba(14, 165, 233, 0.34)', 'rgba(250, 204, 21, 0.16)');

    // Thick refractive glass card panel
    ctx.fillStyle = 'rgba(10, 18, 30, 0.62)';
    rrect(ctx, 64, 58, W - 128, H - 116, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Crisp upper diagonal specular highlight
    ctx.save();
    rrect(ctx, 64, 58, W - 128, H - 116, 26);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.065)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.62, 0);
    ctx.lineTo(W * 0.28, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawAuthenticEraLogo(ctx, 124, 110, 112, 'vista');
    drawAvatarPortrait(ctx, W - 252, 300, 96, 'vista', '#14B8A6', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 124,
      y: 266,
      w: 1140,
      footerY: H - 148,
      eraTitle: 'Windows Vista Ultimate',
      eraSub: 'LONGHORN • OBSIDIAN AERO AURORA & FLIP 3D • 2007',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: '6.0.6002 SP2',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 122,
      era: 'vista',
      palette: {
        text: '#F8FAFC',
        muted: '#94A3B8',
        accent: '#2DD4BF',
        panelBg: 'rgba(6, 18, 28, 0.7)',
        panelBorder: 'rgba(45, 212, 191, 0.42)',
        ringTrack: 'rgba(255, 255, 255, 0.16)',
        sigText: '#F8FAFC',
        sigMuted: '#99F6E4',
      },
    });
  } else if (era === '7') {
    // 6. Windows 7 (2009) — Crystal Aero Frosted Museum Plaque
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#073B85');
    bg.addColorStop(0.5, '#0A6AC8');
    bg.addColorStop(1, '#38BDF8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Sweeping Harmony light ribbons & glowing bokeh orbs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 64;
    ctx.beginPath();
    ctx.moveTo(-60, H * 0.85);
    ctx.bezierCurveTo(W * 0.3, H * 0.36, W * 0.65, H * 0.96, W + 60, H * 0.32);
    ctx.stroke();

    const bokeh = (bx: number, by: number, br: number, a: number) => {
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    };
    bokeh(1440, 190, 96, 0.14);
    bokeh(1580, 310, 52, 0.18);
    bokeh(260, 880, 72, 0.1);

    // Frosted translucent inner crystal frame
    ctx.fillStyle = 'rgba(8, 28, 60, 0.54)';
    rrect(ctx, 64, 58, W - 128, H - 116, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 2;
    rrect(ctx, 74, 68, W - 148, H - 136, 20);
    ctx.stroke();

    drawAuthenticEraLogo(ctx, 126, 112, 106, '7');
    drawAvatarPortrait(ctx, W - 252, 304, 96, '7', '#38BDF8', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 126,
      y: 266,
      w: 1140,
      footerY: H - 148,
      eraTitle: 'Windows 7 Ultimate',
      eraSub: 'VIENNA • CRYSTAL AERO GLASS & SUPERBAR • 2009',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: '6.1.7601 SP1',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 122,
      era: '7',
      palette: {
        text: '#FFFFFF',
        muted: '#BAE6FD',
        accent: '#7DD3FC',
        panelBg: 'rgba(255, 255, 255, 0.13)',
        panelBorder: 'rgba(255, 255, 255, 0.42)',
        ringTrack: 'rgba(255, 255, 255, 0.22)',
        sigText: '#FFFFFF',
        sigMuted: '#BAE6FD',
      },
    });
  } else if (era === '8') {
    // 7. Windows 8 / 8.1 (2012–13) — Bold Architectural Metro Live-Tile Poster
    ctx.fillStyle = '#1E1E1E';
    ctx.fillRect(0, 0, W, H);

    // Swiss-grid flat Metro tiles along right column
    const tilePalette = [
      { x: 1360, y: 60, w: 380, h: 185, c: '#00ADEF', t: win8Edition === '8' ? 'START 8.0' : 'WIN+X 8.1' },
      { x: 1360, y: 265, w: 180, h: 180, c: '#68217A', t: 'METRO' },
      { x: 1560, y: 265, w: 180, h: 180, c: '#008A00', t: 'TILES' },
      { x: 1360, y: 465, w: 380, h: 140, c: '#D83B01', t: `${unlockedCount}/${totalAchievements} ACHIEVED` },
    ];
    for (const tile of tilePalette) {
      ctx.fillStyle = tile.c;
      ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '700 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(tile.t, tile.x + 22, tile.y + tile.h - 20);
    }

    // Crisp left accent stripe
    ctx.fillStyle = '#00ADEF';
    ctx.fillRect(0, 0, 18, H);

    drawAuthenticEraLogo(ctx, 88, 76, 98, '8');
    drawAvatarPortrait(ctx, 1550, 770, 88, '8', '#00ADEF', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 88,
      y: 236,
      w: 1180,
      footerY: H - 122,
      eraTitle: win8Edition === '8' ? 'Windows 8' : 'Windows 8.1 Pro',
      eraSub:
        win8Edition === '8'
          ? 'METRO • HOT-CORNER START SCREEN • 2012'
          : 'BLUE • START BUTTON & WIN+X POWER MENU • 2013',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: win8Edition === '8' ? '6.2.9200' : '6.3.9600',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 64,
      era: '8',
      palette: {
        text: '#FFFFFF',
        muted: '#CBD5E1',
        accent: '#00ADEF',
        panelBg: '#121212',
        panelBorder: '#00ADEF',
        ringTrack: 'rgba(255, 255, 255, 0.16)',
        sigText: '#FFFFFF',
        sigMuted: '#7DD3FC',
      },
    });
  } else if (era === '10') {
    // 8. Windows 10 (2015) — Volumetric Acrylic Hero Beam Edition
    const bg = ctx.createRadialGradient(W * 0.78, H * 0.45, 40, W * 0.78, H * 0.45, W * 0.75);
    bg.addColorStop(0, '#0EA5E9');
    bg.addColorStop(0.28, '#005A9E');
    bg.addColorStop(1, '#07162B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Diagonal Hero light-tunnel beams
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(980, 0);
    ctx.lineTo(1360, 0);
    ctx.lineTo(1040, H);
    ctx.lineTo(740, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath();
    ctx.moveTo(1260, 0);
    ctx.lineTo(1620, 0);
    ctx.lineTo(1320, H);
    ctx.lineTo(1060, H);
    ctx.closePath();
    ctx.fill();

    // Crisp outer Acrylic accent frame
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Top `#0078D4` hairline
    ctx.fillStyle = '#0078D4';
    ctx.fillRect(56, 56, W - 112, 6);

    drawAuthenticEraLogo(ctx, 118, 108, 104, '10');
    drawAvatarPortrait(ctx, W - 256, 304, 98, '10', '#0078D4', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 118,
      y: 266,
      w: 1160,
      footerY: H - 138,
      eraTitle: 'Windows 10 Pro',
      eraSub: 'THRESHOLD • FLUENT ACRYLIC & HYBRID START • 2015',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: '10.0.19045',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: W - 108,
      era: '10',
      palette: {
        text: '#F8FAFC',
        muted: '#94A3B8',
        accent: '#38BDF8',
        panelBg: 'rgba(11, 22, 41, 0.78)',
        panelBorder: 'rgba(56, 189, 248, 0.42)',
        ringTrack: 'rgba(255, 255, 255, 0.16)',
        sigText: '#F8FAFC',
        sigMuted: '#7DD3FC',
      },
    });
  } else {
    // 9. Windows 11 (2021) — Fluent 2 Mica Perforated Museum Ticket
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070B18');
    bg.addColorStop(0.55, '#111F46');
    bg.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Silky procedural Bloom sculpture
    const bloomPetal = (px: number, py: number, rx: number, ry: number, rot: number, col: string) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    bloomPetal(1320, 320, 320, 170, -0.45, 'rgba(96, 205, 255, 0.34)');
    bloomPetal(1480, 420, 290, 160, 0.4, 'rgba(59, 130, 246, 0.32)');
    bloomPetal(1220, 520, 260, 140, 0.15, 'rgba(129, 140, 248, 0.25)');

    drawMicroNoise(ctx, W, H, 0.025, 6, 1124);

    // Rounded Mica museum ticket body
    const tx = 64;
    const ty = 58;
    const tw = W - 128;
    const th = H - 116;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
    rrect(ctx, tx, ty, tw, th, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 205, 255, 0.48)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Authentic semicircular ticket notches along perforated stub line
    const stubX = W - 404;
    ctx.fillStyle = '#0B1228';
    ctx.beginPath();
    ctx.arc(stubX, ty, 24, 0, Math.PI * 2);
    ctx.arc(stubX, ty + th, 24, 0, Math.PI * 2);
    ctx.fill();

    // Perforated dashed stub line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(stubX, ty + 32);
    ctx.lineTo(stubX, ty + th - 32);
    ctx.stroke();
    ctx.setLineDash([]);

    // Stub side content: holographic foil badge + vertical serial
    const foil = ctx.createLinearGradient(stubX + 44, 620, stubX + 296, 730);
    foil.addColorStop(0, '#60CDFF');
    foil.addColorStop(0.5, '#A78BFA');
    foil.addColorStop(1, '#34D399');
    ctx.fillStyle = foil;
    rrect(ctx, stubX + 64, 600, 212, 62, 14);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 18px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MUSEUM PASS', stubX + 170, 632);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 15px Consolas, monospace';
    ctx.fillText('ADMIT ONE • FLUENT 2', stubX + 170, 706);
    ctx.fillStyle = '#60CDFF';
    ctx.fillText(serial, stubX + 170, 738);

    drawMiniBarcode(ctx, stubX + 72, 774, 196, 48, '#CBD5E1', serial);

    drawAuthenticEraLogo(ctx, 124, 108, 104, '11');
    drawAvatarPortrait(ctx, stubX + 170, 326, 98, '11', '#60CDFF', avatar.label, profile.displayName);

    drawCardBodyAndFooter(ctx, {
      x: 124,
      y: 264,
      w: 1120,
      footerY: H - 148,
      eraTitle: 'Windows 11',
      eraSub: 'SUN VALLEY • FLUENT 2 MICA & SNAP LAYOUTS • 2021+',
      cpu: meta.historicalSpecs.cpu,
      ram: meta.historicalSpecs.ram,
      build: '10.0.26100',
      serial,
      profile,
      unlockedCount,
      totalAchievements,
      sigRightX: stubX - 42,
      era: '11',
      palette: {
        text: '#F8FAFC',
        muted: '#94A3B8',
        accent: '#60CDFF',
        panelBg: 'rgba(255, 255, 255, 0.06)',
        panelBorder: 'rgba(96, 205, 255, 0.36)',
        ringTrack: 'rgba(255, 255, 255, 0.16)',
        sigText: '#F8FAFC',
        sigMuted: '#93C5FD',
      },
    });
  }
}

export function downloadEraCollectorCard(opts: CollectorCardOptions): void {
  const canvas = document.createElement('canvas');
  canvas.width = COLLECTOR_CARD_WIDTH;
  canvas.height = COLLECTOR_CARD_HEIGHT;
  renderCollectorCardToCanvas(canvas, opts);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const eraTag =
      opts.era === '95'
        ? opts.win9xEdition === '95'
          ? 'win95'
          : 'win98se'
        : opts.era === '8'
          ? opts.win8Edition === '8'
            ? 'win8'
            : 'win81'
          : `win${opts.era}`;
    a.download = `windows-museum-v3-${eraTag}-collector-card.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
