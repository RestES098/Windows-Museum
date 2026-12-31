import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CLASSIC_SITES_CATALOG } from '../classicWebRegistry';
import type { ModernSiteRenderProps } from '../modernBrowserTypes';
import { getModernSiteMeta, MODERN_SITES_CATALOG } from '../modernWebRegistry';
import { playDinoGameOverPip, playDinoJumpPip } from '../retroBrowserAudio';

/* ========================================================================= */
/* 1. PLAYABLE 60FPS CANVAS DINO RUNNER (chrome://dino & Offline Mode)       */
/* ========================================================================= */

const DINO_HI_KEY = 'win_sim_dino_hi_v1';

export const DinoRunnerGame: React.FC<{
  lang: 'fa' | 'en';
  isMuted: boolean;
  offlineBanner?: boolean;
  onRetryOnline?: () => void;
}> = ({ lang, isMuted, offlineBanner, onRetryOnline }) => {
  const isFa = lang === 'fa';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [hiScore, setHiScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(DINO_HI_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const [state, setState] = useState<'idle' | 'running' | 'over'>('idle');

  const gameRef = useRef({
    status: 'idle' as 'idle' | 'running' | 'over',
    dinoY: 0,
    vy: 0,
    score: 0,
    speed: 4.4,
    frame: 0,
    nextSpawn: 68,
    obstacles: [] as Array<{ x: number; w: number; h: number; type: 'cactus' | 'bird'; yOff: number }>,
    clouds: [
      { x: 120, y: 26 },
      { x: 340, y: 40 },
      { x: 510, y: 22 },
    ],
  });

  const triggerJump = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'idle' || g.status === 'over') {
      g.status = 'running';
      g.dinoY = 0;
      g.vy = 0;
      g.score = 0;
      g.speed = 4.5;
      g.obstacles = [];
      g.nextSpawn = 58;
      setScore(0);
      setState('running');
      playDinoJumpPip(isMuted);
      return;
    }
    if (g.dinoY <= 1) {
      g.vy = -10.8;
      playDinoJumpPip(isMuted);
    }
  }, [isMuted]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerJump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const W = 560;
    const H = 170;
    const GROUND_Y = 142;

    const loop = () => {
      const g = gameRef.current;
      g.frame += 1;

      const isNight = Math.floor(g.score / 500) % 2 === 1;
      const bg = isNight ? '#1E293B' : '#FFFFFF';
      const fg = isNight ? '#E2E8F0' : '#535353';
      const accent = isNight ? '#94A3B8' : '#757575';

      if (g.status === 'running') {
        // Physics
        g.vy += 0.62;
        g.dinoY = Math.max(0, g.dinoY - g.vy);
        if (g.dinoY === 0 && g.vy > 0) g.vy = 0;

        // Score & speed ramp
        g.score += 0.16;
        g.speed = Math.min(9.2, 4.5 + g.score * 0.004);
        const intScore = Math.floor(g.score);
        if (g.frame % 4 === 0) setScore(intScore);

        // Clouds
        for (const c of g.clouds) {
          c.x -= g.speed * 0.2;
          if (c.x < -50) c.x = W + 40;
        }

        // Obstacles
        g.nextSpawn -= 1;
        if (g.nextSpawn <= 0) {
          const spawnBird = intScore > 300 && Math.random() < 0.28;
          if (spawnBird) {
            g.obstacles.push({
              x: W + 20,
              w: 26,
              h: 16,
              type: 'bird',
              yOff: Math.random() < 0.5 ? 24 : 42,
            });
          } else {
            const wide = Math.random() < 0.35;
            g.obstacles.push({
              x: W + 20,
              w: wide ? 24 : 14,
              h: wide ? 28 : 26 + Math.floor(Math.random() * 10),
              type: 'cactus',
              yOff: 0,
            });
          }
          g.nextSpawn = Math.max(46, Math.round(92 - g.speed * 4 + Math.random() * 36));
        }

        for (const o of g.obstacles) o.x -= g.speed;
        g.obstacles = g.obstacles.filter((o) => o.x + o.w > -20);

        // Collision check (forgiving hitbox)
        const dx = 48;
        const dy = GROUND_Y - 34 - g.dinoY;
        const hit = g.obstacles.some((o) => {
          const oy = o.type === 'bird' ? GROUND_Y - o.yOff - o.h : GROUND_Y - o.h;
          return dx + 18 > o.x + 3 && dx + 4 < o.x + o.w - 3 && dy + 31 > oy + 3 && dy + 4 < oy + o.h - 2;
        });
        if (hit) {
          g.status = 'over';
          setState('over');
          setScore(intScore);
          playDinoGameOverPip(isMuted);
          setHiScore((prev) => {
            const best = Math.max(prev, intScore);
            try {
              localStorage.setItem(DINO_HI_KEY, String(best));
            } catch {
              /* ignore */
            }
            return best;
          });
        }
      }

      // Draw frame
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Clouds
      ctx.fillStyle = isNight ? '#334155' : '#E5E7EB';
      for (const c of g.clouds) {
        ctx.fillRect(c.x, c.y, 34, 8);
        ctx.fillRect(c.x + 8, c.y - 5, 18, 6);
      }

      // Ground line & pebbles
      ctx.strokeStyle = fg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = accent;
      for (let i = 0; i < 16; i++) {
        const px = (i * 42 - ((g.frame * g.speed * (g.status === 'running' ? 1 : 0)) % 42) + W) % W;
        ctx.fillRect(px, GROUND_Y + 5 + (i % 3) * 3, (i % 2 === 0 ? 5 : 2), 2);
      }

      // Draw pixel T-Rex
      const dinoX = 44;
      const dinoTop = GROUND_Y - 34 - g.dinoY;
      ctx.fillStyle = fg;
      ctx.fillRect(dinoX + 10, dinoTop, 16, 12); // Head
      ctx.fillRect(dinoX + 6, dinoTop + 12, 16, 14); // Body
      ctx.fillRect(dinoX, dinoTop + 16, 8, 6); // Tail
      ctx.fillRect(dinoX + 20, dinoTop + 16, 6, 3); // Arm
      // Eye
      ctx.fillStyle = bg;
      ctx.fillRect(dinoX + 21, dinoTop + 3, 3, 3);
      // Legs
      ctx.fillStyle = fg;
      const legSwap = g.status === 'running' && Math.floor(g.frame / 6) % 2 === 0;
      ctx.fillRect(dinoX + 7, dinoTop + 26, 4, legSwap && g.dinoY === 0 ? 5 : 8);
      ctx.fillRect(dinoX + 15, dinoTop + 26, 4, !legSwap && g.dinoY === 0 ? 5 : 8);

      // Draw obstacles
      for (const o of g.obstacles) {
        if (o.type === 'bird') {
          const by = GROUND_Y - o.yOff - o.h;
          const flap = Math.floor(g.frame / 10) % 2 === 0;
          ctx.fillStyle = fg;
          ctx.fillRect(o.x, by + 6, 22, 6);
          ctx.fillRect(o.x + 8, flap ? by : by + 10, 8, 7);
        } else {
          const cy = GROUND_Y - o.h;
          ctx.fillStyle = isNight ? '#4ADE80' : '#4B5563';
          ctx.fillRect(o.x + 4, cy, 6, o.h);
          ctx.fillRect(o.x, cy + 8, 4, 9);
          ctx.fillRect(o.x + 10, cy + 5, 4, 10);
          if (o.w > 18) ctx.fillRect(o.x + 16, cy + 4, 6, o.h - 4);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isMuted]);

  return (
    <div className="min-h-full w-full bg-white text-[#202124] p-4 sm:p-8 flex flex-col items-center justify-center gap-4 select-none">
      <div className="w-full max-w-[560px] space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-[#535353]">
          <span>{offlineBanner ? 'ERR_INTERNET_DISCONNECTED' : 'chrome://dino'}</span>
          <span className="font-bold tracking-wider">
            HI {String(hiScore).padStart(5, '0')} &nbsp; {String(score).padStart(5, '0')}
          </span>
        </div>

        <button
          type="button"
          onClick={triggerJump}
          className="relative w-full block border border-[#DADCE0] rounded overflow-hidden bg-white cursor-pointer p-0"
          aria-label="Play Dino Runner"
        >
          <canvas ref={canvasRef} width={560} height={170} className="w-full h-auto block" />
          {state !== 'running' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 text-center p-2">
              <div className="text-sm font-bold text-[#202124]">
                {state === 'over'
                  ? isFa
                    ? 'بازی تمام شد! برای شروع دوباره ضربه بزنید یا Space بزنید'
                    : 'GAME OVER — Tap or press Space to Restart'
                  : isFa
                    ? 'برای پرش و شروع، Space بزنید یا روی صفحه لمس کنید'
                    : 'Press Space / ↑ or Tap to Jump!'}
              </div>
            </div>
          )}
        </button>

        {offlineBanner && (
          <div className="pt-2 space-y-1.5 text-center sm:text-left">
            <h2 className="text-lg font-semibold text-[#202124]">
              {isFa ? 'اتصال به اینترنت برقرار نیست' : 'No internet'}
            </h2>
            <p className="text-xs text-[#5F6368]">
              {isFa
                ? 'حالت شبکه روی Offline قرار دارد. تا وصل شدن، با دایناسور بازی کنید!'
                : 'Network simulator is set to Offline. Play Dino while disconnected!'}
            </p>
            {onRetryOnline && (
              <button
                type="button"
                onClick={onRetryOnline}
                className="mt-1 px-4 py-1.5 rounded bg-[#1A73E8] hover:bg-[#1558B0] text-white text-xs font-semibold cursor-pointer"
              >
                {isFa ? 'بازگشت به حالت Fiber' : 'Reconnect (Fiber)'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2. BESPOKE 14+ SVG SITE LOGOS & ERA-AUTHENTIC NEW TAB / EDGE START PAGE   */
/* ========================================================================= */

const SiteLogoSvg: React.FC<{ id: string; size?: number }> = ({ id, size = 28 }) => {
  switch (id) {
    case 'youtube09':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <rect x="2" y="6" width="28" height="20" rx="6" fill="#EF4444" />
          <polygon points="13,11 22,16 13,21" fill="#FFFFFF" />
        </svg>
      );
    case 'facebook09':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#1877F2" />
          <path d="M21 10h-2.5c-1.1 0-1.5.6-1.5 1.6V14h4l-.5 4h-3.5v10h-4V18H10v-4h3v-2.7C13 8.1 14.9 6 18 6h3v4Z" fill="#FFFFFF" />
        </svg>
      );
    case 'wikipedia10':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <circle cx="16" cy="16" r="14" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" />
          <path d="M7.5 10l4 13 3.5-8.5L18.5 23l4-13" fill="none" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 10h7" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'twitter11':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="28" height="28" rx="7" fill="#1DA1F2" />
          <path d="M25 11.2c-.7.3-1.4.5-2.1.6.8-.5 1.3-1.2 1.6-2-.7.4-1.5.7-2.4.9a3.7 3.7 0 0 0-6.4 2.5c0 .3 0 .6.1.8a10.5 10.5 0 0 1-7.6-3.8c-.3.5-.5 1.2-.5 1.8 0 1.3.7 2.4 1.7 3-.6 0-1.2-.2-1.7-.5 0 1.8 1.3 3.3 3 3.6-.3.1-.7.1-1 .1h-.7c.5 1.5 1.9 2.6 3.5 2.6a7.5 7.5 0 0 1-4.6 1.6H7a10.5 10.5 0 0 0 5.7 1.7c6.8 0 10.5-5.6 10.5-10.5v-.5c.7-.5 1.3-1.2 1.8-1.9Z" fill="#FFFFFF" />
        </svg>
      );
    case 'instagram20':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <defs>
            <linearGradient id="ig-g" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#ig-g)" />
          <rect x="7.5" y="7.5" width="17" height="17" rx="5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="16" cy="16" r="4" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="21" cy="11" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'github25':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <circle cx="16" cy="16" r="14" fill="#1F2937" />
          <path d="M16 7a9 9 0 0 0-2.8 17.5c.4.1.6-.2.6-.4v-1.6c-2.5.5-3-1.1-3-1.1-.4-1-1-1.3-1-1.3-.8-.6.1-.6.1-.6.9.1 1.4.9 1.4.9.8 1.4 2.1 1 2.6.8.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.5 0-1 .4-1.8.9-2.4-.1-.2-.4-1.1.1-2.3 0 0 .8-.2 2.5.9a8.6 8.6 0 0 1 4.5 0c1.7-1.1 2.5-.9 2.5-.9.5 1.2.2 2.1.1 2.3.6.6.9 1.4.9 2.4 0 3.5-2.1 4.3-4.1 4.5.3.3.6.8.6 1.7v2.5c0 .2.2.5.6.4A9 9 0 0 0 16 7Z" fill="#FFFFFF" />
        </svg>
      );
    case 'aistudio26':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <defs>
            <linearGradient id="ai-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#ai-g)" />
          <path d="M16 5l2.6 7.4L26 15l-7.4 2.6L16 25l-2.6-7.4L6 15l7.4-2.6L16 5Z" fill="#FFFFFF" />
        </svg>
      );
    case 'dino':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="28" height="28" rx="7" fill="#059669" />
          <path d="M14 7h9v7h-4v2h2v2h-2v5h-3v-3h-3v3h-3v-6H7v-4h3v2h4V7Zm5 2v2h2V9h-2Z" fill="#ECFDF5" />
        </svg>
      );
    case 'bbs85':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect x="2" y="3" width="20" height="18" rx="2.5" fill="#052E16" stroke="#22C55E" strokeWidth="1.5" />
          <path d="M6 9l3.5 3L6 15M12 15h6" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'cern93':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <circle cx="12" cy="12" r="9" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="9" ry="4" fill="none" stroke="#1D4ED8" strokeWidth="1.2" />
          <path d="M12 3v18M3 12h18" stroke="#1D4ED8" strokeWidth="1.2" />
        </svg>
      );
    case 'yahoo98':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#7E22CE" />
          <path d="M6 7l4.5 6.5V18h3v-4.5L18 7h-3.2L12 11 9.2 7H6Z" fill="#FFFFFF" />
        </svg>
      );
    case 'geocities99':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
          <path d="M4 17l5-7 4 5 3-3.5 4 5.5H4Z" fill="#2563EB" />
          <circle cx="16.5" cy="7" r="2.2" fill="#EF4444" />
        </svg>
      );
    case 'hotmail02':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect x="2" y="5" width="20" height="14" rx="2" fill="#0284C7" />
          <path d="M3 6.5l9 6.5 9-6.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'google03':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <circle cx="12" cy="12" r="9.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
          <path d="M12 12h6.5a6.5 6.5 0 1 1-2-4.7" fill="none" stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16.5 7.3A6.5 6.5 0 0 0 12 5.5" fill="none" stroke="#EA4335" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'download04':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#16A34A" />
          <path d="M12 6v8.5M8.2 11.2L12 15l3.8-3.8M6.5 18h11" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

function cleanModernSiteTitle(siteId: string, rawTitle: string): string {
  if (siteId === 'facebook09') return 'Facebook 2009';
  return rawTitle.split('—')[0].split('(')[0].trim();
}

export const NewTabSpeedDialPage: React.FC<ModernSiteRenderProps> = ({
  era,
  darkMode,
  lang,
  navigate,
  userProfile,
}) => {
  const isFa = lang === 'fa';
  const [search, setSearch] = useState('');
  const isFluent = era === '11';
  const isMetro = era === '8';
  const bgClass = darkMode
    ? isFluent
      ? 'bg-gradient-to-br from-[#0F172A] via-[#111C33] to-[#0B1220] text-slate-100'
      : 'bg-[#1F2937] text-slate-100'
    : isFluent
      ? 'bg-gradient-to-br from-[#DCEBFF] via-[#F2F6FC] to-[#E0F2FE] text-slate-900'
      : isMetro
        ? 'bg-[#F3F3F3] text-black'
        : 'bg-white text-slate-900';

  const greetingName = userProfile?.displayName?.trim() || (isFa ? 'مسافر زمان' : 'Explorer');

  return (
    <div className={`min-h-full w-full p-4 sm:p-7 flex flex-col items-center justify-center gap-4 ${bgClass}`}>
      <div className="text-center space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
          {isFluent
            ? isFa
              ? `خوش آمدید، ${greetingName}`
              : `Good day, ${greetingName}`
            : era === '10'
              ? 'Google Chrome · New Tab'
              : isFa
                ? 'شروع سریع مرورگر'
                : 'Speed Dial'}
        </h1>
        <p className="text-xs opacity-70">
          {isFluent
            ? isFa
              ? 'صفحه شروع Microsoft Edge · ۱۴ وب‌سایت تاریخی در یک تب'
              : 'Microsoft Edge Start Page · 14 historical web apps ready offline'
            : isFa
              ? 'همه ۷ سایت مدرن (۲۰۰۷–۲۰۲۶)، ۷ سایت کلاسیک (۱۹۸۵–۲۰۰۶) و بازی Dino در یک تب!'
              : 'Jump to any of the 7 Modern Sites, 7 Classic Archive Sites, or chrome://dino'}
        </p>
      </div>

      {/* Omnibox Search Pill */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (search.trim()) navigate(search.trim());
        }}
        className="w-full max-w-lg flex items-center gap-2"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            isFa ? 'آدرس سایت یا جستجو (youtube, github, dino, yahoo)...' : 'Search the web or type a museum URL...'
          }
          className={`flex-1 min-w-0 px-4 py-2.5 text-xs border focus:outline-none ${
            isMetro ? 'rounded-none' : 'rounded-full'
          } ${
            darkMode
              ? 'bg-slate-900/80 border-white/20 text-white placeholder:text-slate-400'
              : 'bg-white border-slate-300 text-slate-900 shadow-sm'
          }`}
        />
      </form>

      {/* Win 11 Edge Weather & Quick Feed Strip */}
      {isFluent && (
        <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between ${darkMode ? 'bg-white/[0.06] border-white/12' : 'bg-white/85 border-black/8 shadow-sm'}`}>
            <div className="flex items-center gap-2.5">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10" cy="10" r="4.5" fill="#FACC15" />
                <path d="M8 18h10a3.5 3.5 0 0 0 .5-6.95A4.8 4.8 0 0 0 9.4 9.5 3.5 3.5 0 0 0 8 18Z" fill="#BAE6FD" />
              </svg>
              <div>
                <div className="font-bold">22°C · Partly Sunny</div>
                <div className="text-[10px] opacity-65">{isFa ? 'موزه ویندوز · وضعیت آرام' : 'Museum Station · Clear sky'}</div>
              </div>
            </div>
            <span className="text-[10px] font-mono opacity-65">Edge Feed</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('https://ai.museum.2026')}
            className={`px-3.5 py-2.5 rounded-xl border text-start cursor-pointer flex items-center justify-between ${darkMode ? 'bg-white/[0.06] hover:bg-white/[0.1] border-white/12' : 'bg-white/85 hover:bg-white border-black/8 shadow-sm'}`}
          >
            <div>
              <div className="font-bold">{isFa ? 'پیشنهاد: AI Studio 2026' : 'Featured: AI Studio 2026'}</div>
              <div className="text-[10px] opacity-65">{isFa ? 'گفتگو با ۳ مدل هوشمند' : 'Open interactive 3-model lab'}</div>
            </div>
            <SiteLogoSvg id="aistudio26" size={24} />
          </button>
        </div>
      )}

      {/* Modern Sites Grid — Bespoke SVG Logos */}
      <div className="w-full max-w-2xl space-y-2">
        <div className="text-[10.5px] font-bold uppercase tracking-wider opacity-65">
          {isFa ? 'سایت‌های مدرن (۲۰۰۷–۲۰۲۶)' : 'Modern Web (2007–2026)'}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {MODERN_SITES_CATALOG.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => navigate(s.url)}
              className={`p-3 border text-left cursor-pointer transition-transform hover:-translate-y-0.5 flex flex-col gap-1.5 ${
                isMetro ? 'rounded-none' : isFluent ? 'rounded-xl' : 'rounded-lg'
              } ${
                darkMode
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-white'
                  : 'bg-white/90 hover:bg-white border-slate-200 shadow-sm text-slate-900'
              }`}
            >
              <SiteLogoSvg id={s.id} size={28} />
              <span className="text-[11px] font-bold truncate">{cleanModernSiteTitle(s.id, s.title)}</span>
              <span className="text-[9.5px] opacity-60">{s.year}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate('chrome://dino')}
            className={`p-3 border text-left cursor-pointer transition-transform hover:-translate-y-0.5 flex flex-col gap-1.5 ${
              isMetro ? 'rounded-none' : isFluent ? 'rounded-xl' : 'rounded-lg'
            } ${
              darkMode
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-white'
                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-slate-900'
            }`}
          >
            <SiteLogoSvg id="dino" size={28} />
            <span className="text-[11px] font-bold truncate">Dino Runner</span>
            <span className="text-[9.5px] opacity-65">Offline Game</span>
          </button>
        </div>
      </div>

      {/* Classic Web Archive (1985–2006) — Bespoke Mini SVG Tiles */}
      <div className="w-full max-w-2xl space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-65">
          {isFa ? 'آرشیو وب کلاسیک (۱۹۸۵–۲۰۰۶)' : 'Classic Archive (1985–2006)'}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5 text-[10px]">
          {CLASSIC_SITES_CATALOG.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(c.url)}
              className={`px-2 py-2 border cursor-pointer flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5 ${
                darkMode
                  ? 'bg-white/[0.06] hover:bg-white/[0.14] border-white/15 text-slate-100'
                  : 'bg-white/90 hover:bg-white border-slate-200 text-slate-800 shadow-xs'
              } ${isMetro ? 'rounded-none' : 'rounded-lg'}`}
            >
              <SiteLogoSvg id={c.id} size={20} />
              <span className="font-semibold truncate max-w-full">{c.title.split(' ')[0]}</span>
              <span className="text-[9px] opacity-60">{c.year}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. MODERN SITE PREVIEW STUB (Ready for Phases 4D-2 & 4D-3 Full Engines)   */
/* ========================================================================= */

export const ModernSitePreviewStub: React.FC<ModernSiteRenderProps> = ({
  siteId,
  url,
  lang,
  darkMode,
  navigate,
}) => {
  const isFa = lang === 'fa';
  const meta = getModernSiteMeta(siteId) ?? MODERN_SITES_CATALOG[0];

  return (
    <div
      className={`min-h-full w-full p-4 sm:p-8 ${
        darkMode ? 'bg-[#0F172A] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      <div
        className={`max-w-2xl mx-auto rounded-xl overflow-hidden border shadow-sm ${
          darkMode ? 'bg-[#1E293B] border-white/15' : 'bg-white border-slate-200'
        }`}
      >
        <div
          className="px-5 py-3 text-white flex items-center justify-between gap-2 flex-wrap"
          style={{ background: meta.accentHex }}
        >
          <div>
            <div className="text-base font-extrabold">{isFa ? meta.titleFa : meta.title}</div>
            <div className="text-[11px] font-mono opacity-90">{url}</div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-[10.5px] font-bold">
            {meta.year}
          </span>
        </div>

        <div className="p-5 space-y-4 text-xs sm:text-[13px]">
          <p className="leading-relaxed">{isFa ? meta.descriptionFa : meta.descriptionEn}</p>

          <div
            className={`p-3 rounded-lg border text-[11.5px] leading-relaxed ${
              darkMode
                ? 'bg-slate-900/60 border-white/10 text-slate-200'
                : 'bg-sky-50 border-sky-200 text-sky-950'
            }`}
          >
            <strong>{isFa ? 'یادداشت موزه‌دار: ' : 'Curator Note: '}</strong>
            {isFa ? meta.curatorNoteFa : meta.curatorNoteEn}
          </div>

          <div className="flex flex-wrap gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => navigate('chrome://dino')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Play chrome://dino
            </button>
            <button
              type="button"
              onClick={() => navigate('http://www.google.com')}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
            >
              Open Google 2003 (Live)
            </button>
            <button
              type="button"
              onClick={() => navigate('about:newtab')}
              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                darkMode ? 'bg-white/10 border-white/15 text-white' : 'bg-slate-100 border-slate-300 text-slate-800'
              }`}
            >
              New Tab Speed Dial
            </button>
          </div>

          <div className="pt-3 border-t border-slate-500/20 flex items-center justify-between gap-2 flex-wrap text-[10.5px] opacity-70">
            <span>
              {isFa
                ? 'پیش‌نمایش آرشیو — نسخه کامل تعاملی در فازهای 4D-2 و 4D-3 اضافه می‌شود.'
                : 'Archive Preview Stub — full interactive site arrives in Phases 4D-2 & 4D-3.'}
            </span>
            <span className="font-mono">{meta.techStack}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
