/**
 * Phase 5E-1.5: Cinematic Multimedia `Tour Windows XP` & Upgraded `Welcome to Windows 95 / 98`
 * - `Tour Windows XP`: Authentic 2001 Luna curved deep-blue multimedia stage with animated
 *   floating glossy 4-color flag splash, auto-advancing 5-chapter interactive showcase with
 *   progress ring/bar, live animated 60fps Canvas vignettes, LIVE XP Blue/Olive/Silver
 *   theme switcher, optional dreamy Web Audio ambient synth arpeggio (OFF by default,
 *   strictly honors global Mute & tears down AudioContext cleanly), and 1-click launchers.
 * - `Welcome to Windows 95 / 98`: Distinct 95 vs 98 SE visual styling, animated pulsing
 *   golden lightbulb rays, bespoke mini-illustration SVGs per tip, "What's New" view,
 *   and 1-click live launchers.
 * - Zero Unicode emojis, zero external assets, strict RAF & Audio cleanup on unmount.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppSpecificIcon } from '../components/AppSpecificIcons';
import { useRealismStore } from '../components/realismStore';
import {
  SIM_REG_PATH,
  getValue as getKernelValue,
  useEraSetting,
  useRegistry,
} from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { getLiveAudioMix } from '../system/systemSettingsStore';

export const GUIDED_TOUR_OPEN_EVENT = 'wes:open-guided-tour';

export function openEraGuidedTour(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(GUIDED_TOUR_OPEN_EVENT));
}

function readWin9xEditionSafe(): '95' | '98' {
  try {
    return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
  } catch {
    return '98';
  }
}

interface TipItem {
  id: string;
  en: string;
  fa: string;
  action: string;
  kind: 'pinball' | 'paint' | 'defrag' | 'sound' | 'solitaire' | 'explorer' | 'winamp' | 'archive' | 'cd' | 'terminal';
}

const TIPS_95: TipItem[] = [
  {
    id: 'start95',
    en: 'Click Start -> Programs to explore authentic cascading Accessories, Games, and System Tools folders.',
    fa: 'روی Start -> Programs کلیک کنید تا زیرمنوهای آبشاری Accessories و Games و System Tools را ببینید.',
    action: 'explorer',
    kind: 'explorer',
  },
  {
    id: 'pinball95',
    en: 'Launch 3D Space Pinball from Start -> Games or Run ("pinball") for 60fps Space Cadet physics!',
    fa: 'پینبال فضایی سه‌بعدی را از منوی Games یا Run ("pinball") با فیزیک ۶۰fps اجرا کنید!',
    action: 'pinball',
    kind: 'pinball',
  },
  {
    id: 'sol95',
    en: 'Play Klondike Solitaire with illustrated Royal Court SVG cards and the 60fps Victory Cascade!',
    fa: 'سولیتر کلاسیک را با کارت‌های سلطنتی SVG و آبشار پیروزی ۶۰fps بازی کنید!',
    action: 'solitaire',
    kind: 'solitaire',
  },
  {
    id: 'defrag95',
    en: 'Run Disk Defragmenter to watch the classic 2D cluster grid reorganize with subtle HDD ticks.',
    fa: 'یکپارچه‌ساز دیسک (Defrag) را برای دیدن گرید رنگارنگ سکتورهای هارد اجرا کنید.',
    action: 'defrag',
    kind: 'defrag',
  },
  {
    id: 'paint95',
    en: 'Draw in MS Paint with real flood fill and save .png art straight to your Shared VFS!',
    fa: 'در MS Paint نقاشی بکشید و اثر خود را در سیستم فایل مشترک (VFS) ذخیره کنید.',
    action: 'paint',
    kind: 'paint',
  },
  {
    id: 'snd95',
    en: 'Open Sound Recorder (sndrec32.exe), synthesize a sound clip, and press Reverse!',
    fa: 'در Sound Recorder یک صدا بسازید و افکت معکوس (Reverse) را امتحان کنید!',
    action: 'soundrecorder',
    kind: 'sound',
  },
  {
    id: 'dos95',
    en: 'Type "cmd" or open MS-DOS Prompt to run real VFS commands and .BAT scripts.',
    fa: 'ترمینال MS-DOS را باز کنید و دستورات واقعی روی فایل‌ها و اسکریپت‌های .BAT را اجرا کنید.',
    action: 'terminal',
    kind: 'terminal',
  },
  {
    id: 'expl95',
    en: 'Every file you create on C:\\ stays alive as you time-travel from Windows 1.0 to Windows 11!',
    fa: 'تمام فایل‌هایی که روی درایو C:\\ می‌سازید در سفر زمانی بین ویندوز ۱.۰ تا ۱۱ باقی می‌مانند!',
    action: 'explorer',
    kind: 'explorer',
  },
];

const TIPS_98: TipItem[] = [
  {
    id: 'winamp98',
    en: 'Windows 98 SE debuts Winamp 2.91 with a real 10-band Web Audio Equalizer and FFT visualizer!',
    fa: 'در ویندوز ۹۸ SE می‌توانید Winamp 2.91 را با اکولایزر ۱۰ بانده واقعی اجرا کنید!',
    action: 'winamp',
    kind: 'winamp',
  },
  {
    id: 'archive98',
    en: 'Double-click any .ZIP file to open Archive Studio 3.30 — real IEEE CRC-32 compression inside VFS!',
    fa: 'روی فایل‌های .ZIP دابل‌کلیک کنید تا آرشیوساز واقعی CRC-32 باز شود!',
    action: 'archive',
    kind: 'archive',
  },
  {
    id: 'cd98',
    en: 'Open CD Burning ROM from Multimedia & 90s Classics to craft your own nostalgic optical mix.',
    fa: 'ابزار CD Burning ROM را از شاخه چندرسانه‌ای اجرا کنید و دیسک خاطره‌انگیز خودتان را بسازید.',
    action: 'cdburner',
    kind: 'cd',
  },
  ...TIPS_95.slice(1, 6),
];

const TipMiniIllustration: React.FC<{ kind: TipItem['kind'] }> = ({ kind }) => {
  switch (kind) {
    case 'pinball':
      return <AppSpecificIcon id="pinball" size={44} era="95" />;
    case 'solitaire':
      return <AppSpecificIcon id="solitaire" size={44} era="95" />;
    case 'defrag':
      return <AppSpecificIcon id="defrag" size={44} era="95" />;
    case 'sound':
      return <AppSpecificIcon id="soundrecorder" size={44} era="95" />;
    case 'winamp':
      return <AppSpecificIcon id="winamp" size={44} era="95" />;
    case 'archive':
      return <AppSpecificIcon id="archive" size={44} era="95" />;
    case 'cd':
      return (
        <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
          <path d="M12 2a10 10 0 0 1 8.6 5L12 12Z" fill="#38BDF8" opacity="0.7" />
          <path d="M12 22a10 10 0 0 1-8.6-5L12 12Z" fill="#E879F9" opacity="0.6" />
          <circle cx="12" cy="12" r="3" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
          <circle cx="12" cy="12" r="1.2" fill="#0F172A" />
        </svg>
      );
    case 'terminal':
      return (
        <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="1.5" fill="#0F172A" stroke="#64748B" strokeWidth="1.2" />
          <path d="M6 9.5L9.5 12 6 14.5M11.5 14.5H17" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'paint':
      return (
        <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 1.8-4.2 2 2 0 0 1 1.4-3.4H18a3 3 0 0 0 3-3A8.4 8.4 0 0 0 12 3Z" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
          <circle cx="8" cy="10" r="1.6" fill="#EF4444" />
          <circle cx="11.5" cy="7.5" r="1.6" fill="#2563EB" />
          <circle cx="15.5" cy="8.5" r="1.6" fill="#16A34A" />
          <circle cx="7.5" cy="14.5" r="1.6" fill="#9333EA" />
        </svg>
      );
    default:
      return (
        <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2.5 6.5h7l2 2h10v10.5h-19Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
          <path d="M2.5 10h19" stroke="#CA8A04" strokeWidth="1" />
        </svg>
      );
  }
};

interface XpChapter {
  id: 'luna' | 'media' | 'web' | 'security' | 'arcade';
  color: string;
  accentLight: string;
  shortEn: string;
  shortFa: string;
  titleEn: string;
  titleFa: string;
  bodyEn: string;
  bodyFa: string;
  bulletsEn: string[];
  bulletsFa: string[];
  launchers: Array<{ action: string; labelEn: string; labelFa: string }>;
}

const XP_CHAPTERS: XpChapter[] = [
  {
    id: 'luna',
    color: '#0054E3',
    accentLight: '#DCEBFF',
    shortEn: 'Luna & Bliss',
    shortFa: 'رابط لونا',
    titleEn: 'A Bright New Look: Luna & Bliss',
    titleFa: 'چهره تازه و درخشان: لونا و تپه بلیس',
    bodyEn:
      'Windows XP introduced the vibrant Luna interface with rounded royal-blue frames, the two-column Start Menu, and live color schemes you can switch right here.',
    bodyFa:
      'ویندوز XP با رابط شاداب لونا، پنجره‌های آبی گرد، منوی استارت دوستونه و ۳ پوسته رنگی زنده (آبی، زیتونی، نقره‌ای) دنیای دسکتاپ را متحول کرد.',
    bulletsEn: [
      'Try switching between Luna Blue, Olive Green, and Silver live below',
      'Explore My Computer with animated Rover inside the blue task pane',
    ],
    bulletsFa: [
      'پوسته‌های آبی لونا، سبز زیتونی و نقره‌ای را همین‌جا زنده تغییر دهید',
      'در پنجره My Computer دستیار انیمیشنی Rover را ملاقات کنید',
    ],
    launchers: [{ action: 'controlpanel', labelEn: 'Open Control Panel', labelFa: 'کنترل پنل XP' }],
  },
  {
    id: 'media',
    color: '#EA580C',
    accentLight: '#FFEDD5',
    shortEn: 'Digital Media',
    shortFa: 'رسانه دیجیتال',
    titleEn: 'Windows Movie Maker 2.1 & WMP 10',
    titleFa: 'ویندوز مووی میکر ۲.۱ و مدیاپلیر ۱۰',
    bodyEn:
      'Import real photos from C:\\Pictures or your device, arrange storyboard clips with classic blue title cards and transitions, and export real playable .WEBM videos!',
    bodyFa:
      'تصاویر واقعی را از C:\\Pictures وارد کنید، با تیتراژ آبی XP و ترنزیشن‌ها ویدیو بسازید و خروجی واقعی .WEBM را مستقیم در مدیاپلیر پخش کنید!',
    bulletsEn: [
      '6 live Canvas transitions + 4 vintage video effects',
      'Exported .WEBM clips appear automatically in C:\\Videos',
    ],
    bulletsFa: [
      '۶ ترنزیشن زنده روی بوم و ۴ افکت سینمایی کلاسیک',
      'ویدیوی خروجی مستقیم در C:\\Videos ذخیره می‌شود',
    ],
    launchers: [
      { action: 'moviemaker', labelEn: 'Launch Movie Maker', labelFa: 'اجرای Movie Maker' },
      { action: 'mediaplayer', labelEn: 'Open WMP 10', labelFa: 'پخش در WMP' },
    ],
  },
  {
    id: 'web',
    color: '#0D9488',
    accentLight: '#CCFBF1',
    shortEn: 'Connected Web',
    shortFa: 'وب و مسنجر',
    titleEn: 'Internet Explorer 6 & Classic Messenger',
    titleFa: 'اینترنت اکسپلورر ۶ و مسنجر کلاسیک ۲۰۰۵',
    bodyEn:
      'Browse the golden 2000s web (Google 2003, Hotmail 2002, Download.com 2004) with authentic stackable toolbars, or send a window-shaking BUZZ in Messenger 2005!',
    bodyFa:
      'در وب‌سایت‌های دهه ۲۰۰۰ با نوارابزارهای خاطره‌انگیز بگردید و در مسنجر کلاسیک ۲۰۰۵ یک BUZZ لرزاننده ارسال کنید!',
    bulletsEn: [
      'Test the interactive BUZZ wave button right inside the preview stage',
      'Transfer real Shared VFS files inside Classic Messenger 2005',
    ],
    bulletsFa: [
      'دکمه موج BUZZ را در پیش‌نمایش سمت راست امتحان کنید',
      'امکان ارسال فایل‌های واقعی VFS داخل مسنجر وجود دارد',
    ],
    launchers: [
      { action: 'browser', labelEn: 'Open IE 6', labelFa: 'باز کردن IE 6' },
      { action: 'messenger', labelEn: 'Classic Messenger', labelFa: 'مسنجر ۲۰۰۵' },
    ],
  },
  {
    id: 'security',
    color: '#15803D',
    accentLight: '#DCFCE7',
    shortEn: 'Security SP2',
    shortFa: 'امنیت SP2',
    titleEn: 'Windows Security Center (Service Pack 2)',
    titleFa: 'مرکز امنیت ویندوز XP سرویس‌پک ۲',
    bodyEn:
      'Introduced in 2004, the iconic 4-color SP2 Security Shield unified Windows Firewall, Automatic Updates, and Virus Protection inside one clear console.',
    bodyFa:
      'سپر ۴رنگ معروف SP2 برای اولین بار فایروال، به‌روزرسانی خودکار و آنتی‌ویروس را در یک پنل یکپارچه و شفاف کنار هم قرار داد.',
    bulletsEn: [
      'Live status synced with the taskbar notification shield icon',
      'Toggle Firewall profiles and watch real-time protection alerts',
    ],
    bulletsFa: [
      'وضعیت سپر زنده با آیکون کنار ساعت نوار وظیفه هماهنگ است',
      'پروفایل‌های فایروال را تغییر دهید و هشدارهای واقعی ببینید',
    ],
    launchers: [{ action: 'security', labelEn: 'Open Security Center', labelFa: 'مرکز امنیت SP2' }],
  },
  {
    id: 'arcade',
    color: '#7C3AED',
    accentLight: '#EDE9FE',
    shortEn: 'XP Arcade',
    shortFa: 'تالار بازی‌ها',
    titleEn: '3D Space Pinball & Classic XP Games',
    titleFa: 'پینبال فضایی سه‌بعدی و بازی‌های ماندگار',
    bodyEn:
      'Jump straight into Space Cadet 3D Pinball with chrome ball trails and shockwave bumpers, Klondike Solitaire with illustrated Royal Court cards, and Minesweeper!',
    bodyFa:
      'مستقیماً وارد پینبال فضایی Space Cadet با توپ کروم و افکت جرقه، سولیتر با کارت‌های سلطنتی SVG و مین‌روب لونا شوید!',
    bulletsEn: [
      'High scores persist across every era inside the Arcade Hall of Fame',
      'Complete arcade goals to unlock Time-Traveler Quest wallpapers',
    ],
    bulletsFa: [
      'رکوردها در تمام نسل‌ها ذخیره و ماندگار می‌شوند',
      'با بازی کردن، ماموریت‌ها و والپیپرهای ویژه آزاد می‌شوند',
    ],
    launchers: [
      { action: 'pinball', labelEn: 'Play Space Pinball', labelFa: 'پینبال فضایی' },
      { action: 'solitaire', labelEn: 'Solitaire', labelFa: 'سولیتر' },
      { action: 'minesweeper', labelEn: 'Minesweeper', labelFa: 'مین‌روب' },
    ],
  },
];

// Live 60fps Canvas stage vignette for Media & Arcade chapters
const XpStageCanvas: React.FC<{ mode: 'media' | 'arcade' }> = ({ mode }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    let last = performance.now();

    // Mini pinball state
    let bx = 90;
    let by = 90;
    let bvx = 115;
    let bvy = -90;
    const bumpers = [
      { x: 95, y: 74, r: 17, col: '#38BDF8', flash: 0 },
      { x: 185, y: 70, r: 17, col: '#E879F9', flash: 0 },
      { x: 140, y: 128, r: 15, col: '#F97316', flash: 0 },
    ];
    const sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; col: string }> = [];

    const draw = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
      last = now;
      t += dt;
      const w = canvas.width;
      const h = canvas.height;

      if (mode === 'media') {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#091A3C');
        bg.addColorStop(1, '#102C60');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Pulsing WMP Alchemy bars
        const barCount = 22;
        const barW = (w - 36) / barCount;
        for (let i = 0; i < barCount; i++) {
          const wave = Math.sin(t * 4.2 + i * 0.55) * 0.5 + 0.5;
          const wave2 = Math.cos(t * 2.7 - i * 0.35) * 0.5 + 0.5;
          const bh = 18 + (wave * 0.65 + wave2 * 0.35) * 62;
          const bgBar = ctx.createLinearGradient(0, 108 - bh, 0, 108);
          bgBar.addColorStop(0, '#7DD3FC');
          bgBar.addColorStop(0.55, '#0EA5E9');
          bgBar.addColorStop(1, '#1D4ED8');
          ctx.fillStyle = bgBar;
          ctx.fillRect(18 + i * barW, 108 - bh, Math.max(4, barW - 3), bh);
        }

        // Storyboard timeline track
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(12, 124, w - 24, 58);
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(12, 124, w - 24, 15);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 9px Tahoma, sans-serif';
        ctx.fillText('MOVIE MAKER 2.1 TIMELINE', 18, 134);

        const slide = ((t * 28) % 240) - 20;
        const clips = [
          { x: 18 + Math.min(0, Math.sin(t * 1.1) * 14), col: '#0284C7', label: 'Intro Title' },
          { x: 102, col: '#16A34A', label: 'Bliss.jpg' },
          { x: 186, col: '#EA580C', label: 'Credits' },
        ];
        clips.forEach((c) => {
          ctx.fillStyle = c.col;
          ctx.fillRect(c.x, 146, 74, 28);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(c.x, 146, 74, 28);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText(c.label, c.x + 8, 163);
        });
        // Moving playhead
        const px = 20 + Math.max(0, Math.min(w - 40, slide));
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, 140);
        ctx.lineTo(px, 182);
        ctx.stroke();
      } else {
        // Mini Space Cadet Pinball vignette
        const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 170);
        bg.addColorStop(0, '#1E1B4B');
        bg.addColorStop(1, '#050814');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Grid rings
        ctx.strokeStyle = 'rgba(56,189,248,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2);
        ctx.stroke();

        // Update mini ball
        bx += bvx * dt;
        by += bvy * dt;
        if (bx < 16 || bx > w - 16) {
          bvx = -bvx;
          bx = Math.max(16, Math.min(w - 16, bx));
        }
        if (by < 16 || by > h - 16) {
          bvy = -bvy;
          by = Math.max(16, Math.min(h - 16, by));
        }

        for (const bmp of bumpers) {
          if (bmp.flash > 0) bmp.flash = Math.max(0, bmp.flash - dt * 3.5);
          const dx = bx - bmp.x;
          const dy = by - bmp.y;
          const d = Math.hypot(dx, dy);
          if (d < bmp.r + 7 && d > 0.01) {
            const nx = dx / d;
            const ny = dy / d;
            bx = bmp.x + nx * (bmp.r + 8);
            by = bmp.y + ny * (bmp.r + 8);
            bvx = nx * 160;
            bvy = ny * 160;
            bmp.flash = 1;
            for (let k = 0; k < 8; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 40 + Math.random() * 85;
              sparks.push({ x: bmp.x + nx * bmp.r, y: bmp.y + ny * bmp.r, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.45, col: bmp.col });
            }
          }
          // Draw bumper
          ctx.fillStyle = bmp.flash > 0 ? '#FFFFFF' : bmp.col;
          ctx.beginPath();
          ctx.arc(bmp.x, bmp.y, bmp.r + bmp.flash * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(bmp.x, bmp.y, bmp.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life -= dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          if (sp.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = sp.life * 2;
          ctx.fillStyle = sp.col;
          ctx.fillRect(sp.x, sp.y, 3, 3);
        }
        ctx.globalAlpha = 1;

        // Flippers pulsing
        const flap = Math.sin(t * 5) * 0.25;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w / 2 - 58, h - 24);
        ctx.lineTo(w / 2 - 14, h - 18 - Math.abs(flap) * 26);
        ctx.moveTo(w / 2 + 58, h - 24);
        ctx.lineTo(w / 2 + 14, h - 18 - Math.abs(flap) * 26);
        ctx.stroke();

        // Chrome ball
        const ballG = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 7);
        ballG.addColorStop(0, '#FFFFFF');
        ballG.addColorStop(0.6, '#CBD5E1');
        ballG.addColorStop(1, '#334155');
        ctx.fillStyle = ballG;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode]);

  return (
    <canvas
      ref={ref}
      width={280}
      height={196}
      className="w-full h-auto rounded-lg border-2 border-white/60 shadow-lg block"
    />
  );
};

export interface EraGuidedTourAppProps {
  onLaunchAction?: (key: string) => void;
  win9xEdition?: '95' | '98';
}

export const EraGuidedTourApp: React.FC<EraGuidedTourAppProps> = ({
  onLaunchAction,
  win9xEdition: propWin9x,
}) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [xpVariant, setXpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');

  const [open, setOpen] = useState(false);
  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => propWin9x ?? readWin9xEditionSafe());
  const [tipIdx, setTipIdx] = useState(0);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);

  // XP Tour multimedia state
  const [xpView, setXpView] = useState<'intro' | 'chapters'>('intro');
  const [xpIdx, setXpIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [progress, setProgress] = useState(0);
  const [musicOn, setMusicOn] = useState(false);
  const [buzzPulse, setBuzzPulse] = useState(false);

  // Web Audio Synth Refs (lazy, mute-safe, zero leak)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const chordStepRef = useRef(0);

  const stopMusic = () => {
    if (musicTimerRef.current !== null) {
      window.clearInterval(musicTimerRef.current);
      musicTimerRef.current = null;
    }
    const g = masterGainRef.current;
    const ctx = audioCtxRef.current;
    if (g && ctx) {
      try {
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      } catch {
        /* ignore */
      }
    }
    if (ctx) {
      audioCtxRef.current = null;
      masterGainRef.current = null;
      window.setTimeout(() => {
        try {
          void ctx.close();
        } catch {
          /* ignore */
        }
      }, 180);
    }
  };

  useEffect(() => {
    if (propWin9x === '95' || propWin9x === '98') setWin9xEdition(propWin9x);
  }, [propWin9x]);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setXpView('intro');
      setXpIdx(0);
      setAutoPlay(false);
      setProgress(0);
    };
    const onEd = (ev: Event) => {
      const next = (ev as CustomEvent<'95' | '98'>).detail;
      if (next === '95' || next === '98') setWin9xEdition(next);
    };
    window.addEventListener(GUIDED_TOUR_OPEN_EVENT, onOpen);
    window.addEventListener('wes:win9x-edition', onEd);
    return () => {
      window.removeEventListener(GUIDED_TOUR_OPEN_EVENT, onOpen);
      window.removeEventListener('wes:win9x-edition', onEd);
      stopMusic();
    };
  }, []);

  // Optional ambient XP synth soundtrack
  useEffect(() => {
    if (!open || era !== 'xp' || !musicOn) {
      stopMusic();
      return;
    }
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1450;
      master.gain.value = 0.0001;
      lp.connect(master);
      master.connect(ctx.destination);
      audioCtxRef.current = ctx;
      masterGainRef.current = master;

      // Dreamy 2001 OOBE/Tour chords: Cmaj9 -> Am9 -> Fmaj9 -> G6
      const chords = [
        [261.63, 329.63, 392.0, 493.88, 587.33],
        [220.0, 261.63, 329.63, 392.0, 493.88],
        [174.61, 220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66, 329.63, 392.0],
      ];

      const playStep = () => {
        const mix = getLiveAudioMix();
        const muted = Number(getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data ?? 0) === 1;
        const targetVol = muted ? 0.0001 : Math.max(0.0001, 0.14 * mix.master * mix.media);
        try {
          master.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.15);
          const chord = chords[chordStepRef.current % chords.length];
          const now = ctx.currentTime;
          chord.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = idx === 0 ? 'triangle' : 'sine';
            osc.frequency.value = freq;
            const start = now + idx * 0.24;
            g.gain.setValueAtTime(0.0001, start);
            g.gain.linearRampToValueAtTime(idx === 0 ? 0.26 : 0.14, start + 0.35);
            g.gain.exponentialRampToValueAtTime(0.0001, start + 3.0);
            osc.connect(g);
            g.connect(lp);
            osc.start(start);
            osc.stop(start + 3.15);
          });
          chordStepRef.current++;
        } catch {
          /* ignore */
        }
      };

      playStep();
      musicTimerRef.current = window.setInterval(playStep, 3200);
    } catch {
      /* AudioContext blocked or unavailable */
    }
    return () => {
      stopMusic();
    };
  }, [open, era, musicOn]);

  // Auto-advance timer for XP animated tour
  useEffect(() => {
    if (!open || era !== 'xp' || xpView !== 'chapters' || !autoPlay) {
      setProgress(0);
      return;
    }
    const tickMs = 100;
    const durMs = 7500;
    let elapsed = 0;
    const id = window.setInterval(() => {
      elapsed += tickMs;
      if (elapsed >= durMs) {
        elapsed = 0;
        setProgress(0);
        setXpIdx((i) => (i + 1) % XP_CHAPTERS.length);
      } else {
        setProgress(Math.round((elapsed / durMs) * 100));
      }
    }, tickMs);
    return () => window.clearInterval(id);
  }, [open, era, xpView, autoPlay, xpIdx]);

  if (!open) return null;

  const closeAll = () => {
    setMusicOn(false);
    setAutoPlay(false);
    stopMusic();
    setOpen(false);
  };

  if (era === 'xp') {
    const ch = XP_CHAPTERS[xpIdx];
    const headerGrad =
      xpVariant === 'Olive Green'
        ? 'linear-gradient(180deg, #8DA365 0%, #5B7338 100%)'
        : xpVariant === 'Silver'
          ? 'linear-gradient(180deg, #C7C9D6 0%, #7C7F91 100%)'
          : 'linear-gradient(180deg, #0058EE 0%, #2478FA 22%, #0047C7 92%)';

    return (
      <div
        data-testid="xp-tour-app"
        className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
        style={{ zIndex: Z_LAYERS.windowBase + 37 }}
      >
        <style>{`
          @keyframes xpt-float { 0%, 100% { transform: translateY(0px) rotate(-1deg); } 50% { transform: translateY(-7px) rotate(1.5deg); } }
          @keyframes xpt-radar { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          @keyframes xpt-buzz { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
          .xpt-float { animation: xpt-float 3.2s ease-in-out infinite; }
          .xpt-radar { animation: xpt-radar 3.8s linear infinite; transform-origin: 50% 50%; }
          .xpt-buzz { animation: xpt-buzz 0.16s ease-in-out 4; }
        `}</style>

        <div
          dir={isFa ? 'rtl' : 'ltr'}
          className="pointer-events-auto flex flex-col w-[780px] max-w-[97vw] h-[540px] max-h-[90dvh] rounded-t-xl rounded-b-md overflow-hidden border-2 border-[#0046C7] shadow-[0_24px_60px_rgba(0,0,0,0.65)] bg-[#1049B8] text-white text-xs select-none"
        >
          {/* Glossy XP Luna Titlebar */}
          <div
            className="px-3.5 py-2 flex items-center justify-between gap-2 shrink-0 border-b border-white/25"
            style={{ background: headerGrad }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <AppSpecificIcon id="tourxp" size={18} era="xp" />
              <span className="font-bold text-sm drop-shadow truncate">
                {isFa ? 'تور چندرسانه‌ای ویندوز XP' : 'Tour Windows XP'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="xp-tour-music-toggle"
                onClick={() => setMusicOn((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer transition-all flex items-center gap-1.5 ${
                  musicOn
                    ? 'bg-emerald-500/90 border-white text-white shadow'
                    : 'bg-white/15 hover:bg-white/25 border-white/40 text-white'
                }`}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M6 12.5V3.5l7-1.5v8.5" />
                  <circle cx="4.5" cy="12.5" r="1.8" fill="currentColor" />
                  <circle cx="11.5" cy="10.5" r="1.8" fill="currentColor" />
                </svg>
                <span>
                  {isFa ? (musicOn ? 'موسیقی: روشن' : 'موسیقی: خاموش') : musicOn ? 'Music: ON' : 'Music: OFF'}
                </span>
              </button>
              <button
                type="button"
                onClick={closeAll}
                aria-label="Close Tour Windows XP"
                className="w-6 h-6 rounded bg-[#E0432B] hover:bg-red-500 border border-white/75 flex items-center justify-center font-bold cursor-pointer"
              >
                x
              </button>
            </div>
          </div>

          {xpView === 'intro' ? (
            <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col items-center justify-center px-6 py-8 text-center">
              {/* Luna deep cobalt sky & curved Bliss green hill backdrop */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 25%, #3B82F6 0%, #1D4ED8 46%, #0B2A7A 100%)',
                }}
              />
              <svg
                viewBox="0 0 800 220"
                preserveAspectRatio="none"
                className="absolute bottom-0 inset-x-0 w-full h-36 pointer-events-none"
                aria-hidden="true"
              >
                <path d="M0 110 C220 20, 480 180, 800 65 L800 220 L0 220 Z" fill="#5CB82E" opacity="0.92" />
                <path d="M0 145 C260 65, 520 205, 800 105 L800 220 L0 220 Z" fill="#3D9A1C" opacity="0.95" />
                <path d="M0 98 C240 12, 480 165, 800 58" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.45" />
              </svg>

              <div className="relative z-10 flex flex-col items-center max-w-lg space-y-5">
                <div className="xpt-float p-3 rounded-full bg-white/15 border border-white/40 shadow-[0_0_40px_rgba(147,197,253,0.45)]">
                  <AppSpecificIcon id="tourxp" size={76} era="xp" />
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] uppercase tracking-[0.2em] text-sky-200 font-bold">
                    {isFa ? 'تجربه ۲۰۰۱ • موزه ویندوز · نسخه کلکسیونی' : '2001 Multimedia Showcase · Windows Museum · Collector\'s Edition'}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-md">
                    {isFa ? 'به تور تعاملی ویندوز XP خوش آمدید' : 'Welcome to Tour Windows XP'}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-sky-100 leading-relaxed drop-shadow">
                    {isFa
                      ? 'پنج فصل تعاملی و انیمیشنی از محبوب‌ترین سیستم‌عامل تاریخ را با انیمیشن زنده، موسیقی ملایم اختیاری و اجرای مستقیم اپلیکیشن‌ها تجربه کنید.'
                      : 'Discover five animated multimedia chapters showcasing Luna UI, Movie Maker 2.1, IE 6 & Messenger, SP2 Security, and the iconic XP Arcade.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    data-testid="xp-tour-play-btn"
                    onClick={() => {
                      setXpIdx(0);
                      setXpView('chapters');
                      setAutoPlay(true);
                    }}
                    className="px-6 py-2.5 rounded-full font-bold text-sm text-white border-2 border-white shadow-[0_6px_22px_rgba(249,115,22,0.55)] cursor-pointer hover:brightness-110 flex items-center gap-2"
                    style={{ background: 'linear-gradient(180deg, #FB923C 0%, #EA580C 100%)' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <polygon points="4,2 14,8 4,14" />
                    </svg>
                    <span>{isFa ? 'شروع تور انیمیشنی' : 'Play Animated Tour'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setXpView('chapters');
                      setAutoPlay(false);
                    }}
                    className="px-5 py-2.5 rounded-full font-bold text-sm text-white border-2 border-white/70 bg-white/15 hover:bg-white/25 backdrop-blur cursor-pointer"
                  >
                    {isFa ? 'مرور فصل‌ها' : 'Explore Chapters'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col bg-[#F3F6FD] text-slate-900">
              {/* 5 Color-Coded Luna Chapter Tabs */}
              <div className="grid grid-cols-5 bg-[#D6DFF7] border-b border-[#7F9DB9] shrink-0">
                {XP_CHAPTERS.map((item, i) => {
                  const active = xpIdx === i;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setXpIdx(i);
                        setProgress(0);
                      }}
                      className={`px-2 py-2.5 text-[10.5px] sm:text-[11px] font-bold border-r last:border-r-0 border-[#9EB6E6] cursor-pointer transition-all truncate ${
                        active ? 'text-white shadow-inner' : 'text-[#1E3A8A] hover:bg-white/70'
                      }`}
                      style={active ? { background: item.color } : undefined}
                    >
                      {i + 1}. {isFa ? item.shortFa : item.shortEn}
                    </button>
                  );
                })}
              </div>

              {autoPlay && (
                <div className="h-1 w-full bg-slate-200 shrink-0 overflow-hidden">
                  <div
                    className="h-full transition-all duration-100"
                    style={{ width: `${progress}%`, background: ch.color }}
                  />
                </div>
              )}

              {/* Split Multimedia Stage */}
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-5 p-5 items-center bg-gradient-to-br from-white via-[#F5F8FF] to-[#E3ECFC]">
                {/* Left: Narration, Hotspots & Live Launchers */}
                <div className="space-y-3.5">
                  <div
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                    style={{ background: ch.accentLight, color: ch.color }}
                  >
                    <span>{isFa ? `فصل ${xpIdx + 1} از ۵` : `Chapter ${xpIdx + 1} of 5`}</span>
                  </div>
                  <h3 className="text-xl font-black leading-snug" style={{ color: ch.color }}>
                    {isFa ? ch.titleFa : ch.titleEn}
                  </h3>
                  <p className="text-[12.5px] leading-relaxed text-slate-700">
                    {isFa ? ch.bodyFa : ch.bodyEn}
                  </p>
                  <ul className="space-y-1.5 text-[11.5px] text-slate-700">
                    {(isFa ? ch.bulletsFa : ch.bulletsEn).map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span
                          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          style={{ background: ch.color }}
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Live Luna 3-Theme Switcher right inside Chapter 1 */}
                  {ch.id === 'luna' && (
                    <div className="p-2.5 rounded-lg border border-[#9EB6E6] bg-white shadow-sm space-y-1.5">
                      <div className="text-[10.5px] font-bold text-slate-600">
                        {isFa ? 'تغییر زنده تم ویندوز XP:' : 'Live XP Theme Switcher:'}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(['Luna Blue', 'Olive Green', 'Silver'] as const).map((variant) => (
                          <button
                            key={variant}
                            type="button"
                            onClick={() => setXpVariant(variant)}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold border cursor-pointer ${
                              xpVariant === variant
                                ? 'bg-[#0054E3] text-white border-[#003C9E]'
                                : 'bg-[#ECE9D8] text-slate-800 border-slate-400 hover:bg-white'
                            }`}
                          >
                            {variant}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {ch.launchers.map((btn) => (
                      <button
                        key={btn.action}
                        type="button"
                        onClick={() => {
                          closeAll();
                          onLaunchAction?.(btn.action);
                        }}
                        className="px-4 py-2 rounded-md text-white font-bold text-xs shadow hover:brightness-110 cursor-pointer flex items-center gap-1.5"
                        style={{ background: ch.color }}
                      >
                        <span>{isFa ? btn.labelFa : btn.labelEn}</span>
                        <span>-&gt;</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Live Animated Stage Vignette */}
                <div
                  className="rounded-xl p-3 border-2 shadow-lg flex flex-col items-center justify-center gap-2 min-h-[228px]"
                  style={{
                    borderColor: ch.color,
                    background: 'linear-gradient(180deg, #0E3484 0%, #174DB8 100%)',
                  }}
                >
                  {ch.id === 'luna' && (
                    <div className="w-full rounded-lg overflow-hidden border border-white/60 shadow bg-gradient-to-b from-[#2563EB] via-[#60A5FA] to-[#4ADE80] p-3 h-[196px] relative">
                      <div className="w-36 rounded-t-md bg-white text-black shadow-xl overflow-hidden border border-[#0054E3] text-[9px]">
                        <div className="px-2 py-1 font-bold text-white" style={{ background: headerGrad }}>
                          {xpVariant}
                        </div>
                        <div className="p-1.5 space-y-1">
                          <div className="flex items-center gap-1.5"><AppSpecificIcon id="tourxp" size={12} era="xp" /><span>Tour XP</span></div>
                          <div className="flex items-center gap-1.5"><AppSpecificIcon id="moviemaker" size={12} era="xp" /><span>Movie Maker</span></div>
                          <div className="flex items-center gap-1.5"><AppSpecificIcon id="pinball" size={12} era="xp" /><span>Space Pinball</span></div>
                          <div className="flex items-center gap-1.5"><AppSpecificIcon id="messenger" size={12} era="xp" /><span>Messenger 2005</span></div>
                        </div>
                      </div>
                      <div className="absolute bottom-0 inset-x-0 h-7 flex items-center px-2" style={{ background: headerGrad }}>
                        <span className="px-2.5 py-0.5 rounded-r-full bg-[#3BA835] text-white font-bold italic text-[9px] shadow">
                          start
                        </span>
                      </div>
                    </div>
                  )}

                  {ch.id === 'media' && <XpStageCanvas mode="media" />}

                  {ch.id === 'web' && (
                    <div
                      className={`w-full h-[196px] rounded-lg border border-white/60 bg-gradient-to-b from-[#E0F2FE] to-[#F3E8FF] p-4 flex flex-col items-center justify-center gap-3 text-slate-900 ${
                        buzzPulse ? 'xpt-buzz' : ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-full bg-white shadow border border-sky-300">
                          <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" fill="#0284C7" />
                            <ellipse cx="12" cy="12" rx="10.5" ry="4" transform="rotate(-24 12 12)" fill="none" stroke="#FACC15" strokeWidth="1.8" />
                            <text x="12" y="16" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#FFFFFF">e</text>
                          </svg>
                        </div>
                        <AppSpecificIcon id="messenger" size={44} era="xp" />
                      </div>
                      <div className="px-3 py-1.5 rounded-lg bg-white border border-purple-300 shadow text-[11px] font-semibold text-purple-900">
                        {buzzPulse ? 'BUZZ!!! Window Shake Demo!' : isFa ? 'آماده چت و ارسال فایل...' : 'Online · Ready to chat!'}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBuzzPulse(false);
                          window.setTimeout(() => setBuzzPulse(true), 10);
                          window.setTimeout(() => setBuzzPulse(false), 700);
                        }}
                        className="px-3.5 py-1 rounded bg-purple-700 hover:bg-purple-600 text-white font-bold text-[11px] cursor-pointer shadow"
                      >
                        {isFa ? 'آزمایش موج BUZZ' : 'Test BUZZ Ripple'}
                      </button>
                    </div>
                  )}

                  {ch.id === 'security' && (
                    <div className="w-full h-[196px] rounded-lg border border-white/60 bg-gradient-to-b from-[#064E3B] to-[#0F172A] p-4 flex flex-col items-center justify-center gap-2.5 text-white">
                      <div className="relative w-20 h-20 flex items-center justify-center">
                        <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full xpt-radar" aria-hidden="true">
                          <circle cx="40" cy="40" r="35" fill="none" stroke="#4ADE80" strokeWidth="1.5" strokeDasharray="8 6" opacity="0.7" />
                        </svg>
                        <svg width="52" height="52" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 2L4 5.5v6c0 5 3.4 9.5 8 10.5 4.6-1 8-5.5 8-10.5v-6L12 2Z" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.5" />
                          <path d="M8.2 12l2.6 2.6 5.2-5.4" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[9.5px] font-bold w-full">
                        {['Firewall: ON', 'Updates: ON', 'AV: Ready'].map((label) => (
                          <div key={label} className="py-1 text-center rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-100">
                            {label}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {ch.id === 'arcade' && <XpStageCanvas mode="arcade" />}
                </div>
              </div>

              {/* Bottom Playback Controls */}
              <div className="px-4 py-2.5 bg-[#D6DFF7] border-t border-[#7F9DB9] flex items-center justify-between gap-2 shrink-0 text-slate-900">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setXpView('intro')}
                    className="px-2.5 py-1 rounded bg-white border border-slate-400 hover:bg-sky-50 font-semibold cursor-pointer"
                  >
                    {isFa ? 'صفحه اول' : 'Intro'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    className={`px-3 py-1 rounded font-bold border cursor-pointer ${
                      autoPlay
                        ? 'bg-[#EA580C] text-white border-[#C2410C]'
                        : 'bg-[#0054E3] text-white border-[#003C9E]'
                    }`}
                  >
                    {autoPlay ? (isFa ? 'توقف خودکار' : 'Pause') : isFa ? 'پخش خودکار' : 'Auto-Play'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setXpIdx((i) => (i - 1 + XP_CHAPTERS.length) % XP_CHAPTERS.length)}
                    className="px-3 py-1 rounded bg-white border border-slate-400 hover:bg-sky-50 font-semibold cursor-pointer"
                  >
                    {isFa ? 'قبلی' : 'Prev'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setXpIdx((i) => (i + 1) % XP_CHAPTERS.length)}
                    className="px-3 py-1 rounded bg-white border border-slate-400 hover:bg-sky-50 font-semibold cursor-pointer"
                  >
                    {isFa ? 'بعدی' : 'Next'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Welcome to Windows 95 / 98 SE
  const is98 = win9xEdition === '98';
  const tips = is98 ? TIPS_98 : TIPS_95;
  const tip = tips[tipIdx % tips.length];

  return (
    <div
      data-testid="welcome-95-app"
      className="fixed inset-0 flex items-center justify-center p-3 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 37 }}
    >
      <style>{`
        @keyframes w95-glow { 0%, 100% { opacity: 0.55; transform: scale(0.96); } 50% { opacity: 1; transform: scale(1.06); } }
        .w95-glow { animation: w95-glow 2s ease-in-out infinite; transform-origin: 50% 50%; }
      `}</style>
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="pointer-events-auto w-[540px] max-w-[96vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-2xl text-xs select-none"
      >
        <div
          className="px-3 py-1.5 text-white font-bold flex items-center justify-between"
          style={{
            background: is98
              ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
              : '#000080',
          }}
        >
          <span className="flex items-center gap-2">
            <AppSpecificIcon id="welcome95" size={16} era="95" />
            <span>{is98 ? 'Welcome to Windows 98 SE' : 'Welcome to Windows 95'}</span>
          </span>
          <button
            type="button"
            onClick={closeAll}
            className="px-1.5 bg-[#C0C0C0] text-black border border-black cursor-pointer font-bold"
          >
            x
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight">
                Welcome to{' '}
                <span className={is98 ? 'text-[#0B62B8]' : 'text-[#008080]'}>
                  Windows {is98 ? '98 SE' : '95'}
                </span>
              </h2>
              <div className="text-[10.5px] text-slate-700 font-semibold">
                {isFa ? 'موزه ویندوز · نسخه کلکسیونی' : 'Windows Museum · Collector\'s Edition'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setWhatsNewOpen((v) => !v)}
              className="px-2.5 py-1 bg-[#DFDFDF] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-bold cursor-pointer hover:bg-white"
            >
              {whatsNewOpen
                ? isFa ? 'نمایش نکات' : 'Show Tips'
                : isFa ? 'تازه‌های این نسخه' : "What's New"}
            </button>
          </div>

          {whatsNewOpen ? (
            <div className="bg-white border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white p-3.5 space-y-2 text-[11.5px] leading-relaxed">
              <div className="font-bold text-[#000080]">
                {is98
                  ? isFa ? 'قابلیت‌های ویژه ویندوز ۹۸ SE:' : 'Highlights of Windows 98 Second Edition:'
                  : isFa ? 'قابلیت‌های انقلابی ویندوز ۹۵:' : 'Highlights of Windows 95:'}
              </div>
              <ul className="list-disc ps-5 space-y-1">
                {is98 ? (
                  <>
                    <li>{isFa ? 'پوشه اختصاصی Multimedia & 90s Classics با Winamp 2.91 و Archive Studio' : 'Multimedia & 90s Classics menu featuring Winamp 2.91 & Archive Studio .ZIP'}</li>
                    <li>{isFa ? 'مرورگر Internet Explorer 5 و پشتیبانی کامل از CD Burning ROM' : 'Internet Explorer 5 & CD Burning ROM right on your desktop'}</li>
                    <li>{isFa ? 'نوار عنوان آبی گرادیانی اصیل و سیستم فایل مشترک VFS' : 'Iconic Navy-to-Sky gradient titlebars & Shared VFS continuity'}</li>
                  </>
                ) : (
                  <>
                    <li>{isFa ? 'معرفی منوی Start آبشاری واقعی با پوشه‌های Accessories و Games' : 'Authentic cascading Start -> Programs folders (Accessories, Games, System Tools)'}</li>
                    <li>{isFa ? 'بازی‌های کلاسیک ۳ بعدی Space Pinball و Solitaire سلطنتی' : '3D Space Pinball, Royal Court Solitaire & classic Minesweeper'}</li>
                    <li>{isFa ? 'نوار عنوان سرمه‌ای مات اصیل ۱۹۹۵ و خط فرمان MS-DOS' : 'Classic matte navy 1995 chrome & live MS-DOS Prompt'}</li>
                  </>
                )}
              </ul>
            </div>
          ) : (
            <div className="bg-[#FFFFE1] border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white p-3.5 flex items-center gap-3.5">
              <svg width="46" height="46" viewBox="0 0 40 40" className="shrink-0" aria-hidden="true">
                <g className="w95-glow" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="20" y1="2" x2="20" y2="6" />
                  <line x1="6" y1="9" x2="9.5" y2="11.5" />
                  <line x1="34" y1="9" x2="30.5" y2="11.5" />
                  <line x1="3" y1="19" x2="7.5" y2="19" />
                  <line x1="37" y1="19" x2="32.5" y2="19" />
                </g>
                <path d="M20 8a9 9 0 0 0-5.4 16.2c.9.7 1.4 1.8 1.4 3h8c0-1.2.5-2.3 1.4-3A9 9 0 0 0 20 8Z" fill="#FDE047" stroke="#78350F" strokeWidth="1.5" />
                <rect x="16" y="27.2" width="8" height="5.5" rx="1.2" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.2" />
              </svg>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="font-bold text-[#000080]">
                  {isFa ? `آیا می‌دانستید... (${(tipIdx % tips.length) + 1}/${tips.length})` : `Did you know... (${(tipIdx % tips.length) + 1}/${tips.length})`}
                </div>
                <p className="leading-relaxed text-[11.5px]">{isFa ? tip.fa : tip.en}</p>
              </div>
              <div className="shrink-0 hidden sm:flex items-center justify-center p-1.5 bg-white border border-slate-400">
                <TipMiniIllustration kind={tip.kind} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTipIdx((i) => (i - 1 + tips.length) % tips.length)}
                className="px-2.5 py-1 bg-[#DFDFDF] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer font-semibold"
              >
                {isFa ? 'قبلی' : 'Prev'}
              </button>
              <button
                type="button"
                onClick={() => setTipIdx((i) => (i + 1) % tips.length)}
                className="px-3 py-1 bg-[#DFDFDF] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer font-semibold"
              >
                {isFa ? 'نکته بعدی' : 'Next Tip'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = tip.action;
                  closeAll();
                  onLaunchAction?.(act);
                }}
                className="px-3 py-1 bg-[#000080] text-white border border-black cursor-pointer font-bold hover:brightness-125"
              >
                {isFa ? 'اجرا' : 'Try It Now'}
              </button>
            </div>
            <button
              type="button"
              onClick={closeAll}
              className="px-4 py-1 bg-[#DFDFDF] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer font-semibold"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
