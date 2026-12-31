import { CREATOR_META } from '../config/creatorMeta';
import { drawCanvasCreatorSignature } from '../system/CollectorCardExporter';
import { ACHIEVEMENT_DEFS, useRealismStore } from './realismStore';

export function getNostalgiaRank(count: number): { en: string; fa: string } {
  if (count >= 13) return { en: 'Grandmaster of Windows History', fa: 'استاد اعظم تاریخ ویندوز' };
  if (count >= 8) return { en: 'Systems Architect', fa: 'معمار سیستم‌های عامل' };
  if (count >= 4) return { en: '90s Power User', fa: 'کاربر حرفه‌ای دهه ۹۰' };
  return { en: 'Curious Visitor', fa: 'بازدیدکننده کنجکاو' };
}

export function downloadNostalgiaPassportPng(): void {
  const state = useRealismStore.getState();
  const unlocked = state.unlockedAchievements;
  const visitedCount = state.visitedEras.length;
  const rank = getNostalgiaRank(unlocked.length);

  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Classic Win 98/XP Teal outer backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 900, 520);
  bgGrad.addColorStop(0, '#042A2B');
  bgGrad.addColorStop(1, '#0A192F');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 900, 520);

  // Retro window frame
  const wx = 34;
  const wy = 28;
  const ww = 832;
  const wh = 464;
  ctx.fillStyle = '#ECE9D8';
  ctx.fillRect(wx, wy, ww, wh);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.strokeStyle = '#0054E3';
  ctx.lineWidth = 3;
  ctx.strokeRect(wx + 2, wy + 2, ww - 4, wh - 4);

  // Classic XP Blue Titlebar
  const titleGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy);
  titleGrad.addColorStop(0, '#0054E3');
  titleGrad.addColorStop(0.65, '#2989F3');
  titleGrad.addColorStop(1, '#0038A8');
  ctx.fillStyle = titleGrad;
  ctx.fillRect(wx + 3, wy + 3, ww - 6, 44);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px Tahoma, Segoe UI, sans-serif';
  ctx.fillText(`Nostalgia Passport — ${CREATOR_META.editionBadgeEn}`, wx + 20, wy + 32);

  // Fake window buttons
  ctx.fillStyle = '#D94336';
  ctx.fillRect(wx + ww - 38, wy + 10, 26, 26);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(wx + ww - 38, wy + 10, 26, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('×', wx + ww - 30, wy + 29);

  // Avatar card left
  ctx.fillStyle = '#D6DFF7';
  ctx.fillRect(wx + 28, wy + 68, 220, 270);
  ctx.strokeStyle = '#7BA2E7';
  ctx.lineWidth = 2;
  ctx.strokeRect(wx + 28, wy + 68, 220, 270);

  // Stylized avatar tile
  const avGrad = ctx.createLinearGradient(wx + 78, wy + 92, wx + 198, wy + 212);
  avGrad.addColorStop(0, '#38BDF8');
  avGrad.addColorStop(1, '#2563EB');
  ctx.fillStyle = avGrad;
  ctx.fillRect(wx + 78, wy + 92, 120, 120);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.strokeRect(wx + 78, wy + 92, 120, 120);

  const AVATAR_GLYPH: Record<string, string> = {
    duck: 'DK',
    knight: 'KN',
    frog: 'FR',
    soccer: 'SC',
    guitar: 'GT',
    astronaut: 'AS',
    skateboard: 'SK',
    cat: 'CT',
    dog: 'DG',
    butterfly: 'BF',
    sunflower: 'SF',
  };
  ctx.font = '60px Segoe UI Emoji, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(AVATAR_GLYPH[state.userAvatarId] ?? 'KN', wx + 138, wy + 172);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px Tahoma, sans-serif';
  ctx.fillText(state.userName || 'Time Traveler', wx + 138, wy + 252);

  ctx.fillStyle = '#0054E3';
  ctx.font = 'bold 13px Tahoma, sans-serif';
  ctx.fillText(rank.en, wx + 138, wy + 280);

  ctx.fillStyle = '#475569';
  ctx.font = '12px Tahoma, sans-serif';
  ctx.fillText(`Eras Explored: ${visitedCount} / 9`, wx + 138, wy + 312);

  // Right stats & badges
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 24px Tahoma, sans-serif';
  ctx.fillText('Official Time-Traveler Certificate', wx + 278, wy + 102);

  ctx.fillStyle = '#334155';
  ctx.font = '15px Tahoma, sans-serif';
  ctx.fillText(
    `Achievements Unlocked: ${unlocked.length} of ${ACHIEVEMENT_DEFS.length}`,
    wx + 278,
    wy + 134,
  );

  // Badge grid (4x4)
  ACHIEVEMENT_DEFS.forEach((a, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const bx = wx + 278 + col * 134;
    const by = wy + 158 + row * 46;
    const done = unlocked.includes(a.id);

    ctx.fillStyle = done ? '#FEF3C7' : '#E2E8F0';
    ctx.fillRect(bx, by, 126, 38);
    ctx.strokeStyle = done ? '#F59E0B' : '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, 126, 38);

    ctx.fillStyle = done ? '#0F172A' : '#94A3B8';
    ctx.font = '13px Segoe UI Emoji, sans-serif';
    ctx.fillText(a.icon, bx + 8, by + 24);
    ctx.font = done ? 'bold 11px Tahoma, sans-serif' : '11px Tahoma, sans-serif';
    const shortTitle = a.title.length > 14 ? `${a.title.slice(0, 13)}…` : a.title;
    ctx.fillText(shortTitle, bx + 30, by + 23);
  });

  // Footer strip
  ctx.fillStyle = '#DFDAC8';
  ctx.fillRect(wx + 28, wy + 362, ww - 56, 74);
  ctx.strokeStyle = '#ACA899';
  ctx.lineWidth = 1;
  ctx.strokeRect(wx + 28, wy + 362, ww - 56, 74);

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 14px Tahoma, sans-serif';
  ctx.fillText(CREATOR_META.fullTitleEn, wx + 46, wy + 394);
  ctx.fillStyle = '#475569';
  ctx.font = '12px Tahoma, sans-serif';
  ctx.fillText(CREATOR_META.editionBadgeEn, wx + 46, wy + 416);

  drawCanvasCreatorSignature(ctx, {
    x: wx + ww - 46,
    y: wy + 392,
    align: 'right',
    textColor: '#0F172A',
    mutedColor: '#1E3A8A',
  });

  const link = document.createElement('a');
  link.download = 'windows-evolution-nostalgia-passport.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
