/**
 * Phase 5G-2C: Authentic `Win 95 / 98` Developer Credits Starfield & `Microsoft Bear` (`JDBGMGR.EXE`) Easter Egg Modal
 * - Draggable floating window participating in the unified global z-stack (`useWindowDragResize`).
 * - `credits95`: 60fps Canvas starfield + classic upward scrolling Windows 95/98 SE tribute credits + mute-safe fanfare.
 * - `bear`: Bespoke 32x32 pixel-art inline SVG grey teddy bear (the famous 2002 Java Debugger hoax icon!).
 * - Zero Unicode emojis, zero raw URLs, strictly handle-only branding (`Hossein Eslami` / `RestES098`).
 */
import React, { useEffect, useRef, useState } from 'react';
import { useRealismStore } from './realismStore';
import { useWindowDragResize } from '../system/windowStackStore';
import { playArcadeSfx } from '../system/arcadeScoresStore';

export const RETRO_EASTER_EGG_EVENT = 'wes:open-retro-easter-egg';
export type RetroEasterEggMode = 'credits95' | 'bear' | 'win1-egg' | 'win31-egg';

const WIN1_SMILEY_TILE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><rect width="36" height="36" fill="#00AAAA"/><circle cx="18" cy="18" r="12" fill="#FFFF55" stroke="#000000" stroke-width="2"/><circle cx="14" cy="15" r="1.8" fill="#000000"/><circle cx="22" cy="15" r="1.8" fill="#000000"/><path d="M12 20 Q18 26 24 20" stroke="#000000" stroke-width="2" fill="none" stroke-linecap="round"/></svg>')}`;

const WIN1_DEVS = [
  'Congrats! You found the Windows 1.01 Secret Credits!',
  '--------------------------------------------------',
  'Neil Konzen        — Kernel & MS-DOS Executive',
  'Scott McGregor     — Window Manager & GDI',
  'Tandy Trower       — Shell & Design Lead',
  'Steve Ballmer      — Executive Sponsor',
  'Bill Gates         — Architecture & Vision',
  'Gabe Newell        — Windows 1.0 Team',
  '--------------------------------------------------',
  'Windows Museum · Collector\'s Edition Tribute Edition',
  'Hossein Eslami  |  GitHub: RestES098',
  '',
  '(Double-click this list for the 1985 Smiley Wall!)',
];

const WIN31_CREDITS = [
  'Microsoft Windows 3.1 Product Team',
  'Janus Shell & TrueType Engineering',
  'Program Manager & File Manager',
  'Minesweeper & Solitaire Crew',
  '386 Enhanced Mode Kernel Group',
  'Windows Museum · Collector\'s Edition — Hossein Eslami / RestES098',
];

export function openRetroEasterEgg(mode: RetroEasterEggMode): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<{ mode: RetroEasterEggMode }>(RETRO_EASTER_EGG_EVENT, { detail: { mode } }));
}

const CREDIT_LINES: Array<{ text: string; accent?: boolean; spacer?: boolean }> = [
  { text: 'MICROSOFT WINDOWS 95 / 98 SE', accent: true },
  { text: 'HISTORICAL TRIBUTE EDITION' },
  { text: '', spacer: true },
  { text: 'and now, the moment you have all been waiting for...', accent: true },
  { text: '', spacer: true },
  { text: 'CHICAGO & MEMPHIS MILESTONES', accent: true },
  { text: 'Start Button & Taskbar Shell' },
  { text: 'Windows Explorer & My Computer' },
  { text: 'Plug and Play & DirectX' },
  { text: 'Hover! 1995 & OpenGL 3D Maze' },
  { text: 'Microsoft Plus! Desktop Themes' },
  { text: 'USB Support & Internet Explorer 5' },
  { text: '', spacer: true },
  { text: 'WINDOWS MUSEUM · COLLECTOR\'S EDITION', accent: true },
  { text: 'Curated & Engineered by' },
  { text: 'Hossein Eslami  |  GitHub: RestES098', accent: true },
  { text: '', spacer: true },
  { text: 'Thank you for exploring 40+ years' },
  { text: 'of desktop computing history!' },
];

const PixelBearSvg: React.FC<{ size?: number }> = ({ size = 96 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
    {/* Ears */}
    <rect x="6" y="4" width="6" height="6" fill="#6B7280" />
    <rect x="7" y="5" width="4" height="4" fill="#9CA3AF" />
    <rect x="8" y="6" width="2" height="2" fill="#D1D5DB" />
    <rect x="20" y="4" width="6" height="6" fill="#6B7280" />
    <rect x="21" y="5" width="4" height="4" fill="#9CA3AF" />
    <rect x="22" y="6" width="2" height="2" fill="#D1D5DB" />
    {/* Head */}
    <rect x="8" y="7" width="16" height="12" fill="#6B7280" />
    <rect x="9" y="8" width="14" height="10" fill="#9CA3AF" />
    <rect x="11" y="9" width="10" height="4" fill="#B4BCC6" />
    {/* Eyes */}
    <rect x="11" y="11" width="2" height="2" fill="#111827" />
    <rect x="19" y="11" width="2" height="2" fill="#111827" />
    {/* Snout */}
    <rect x="12" y="13" width="8" height="5" fill="#D1D5DB" />
    <rect x="14" y="14" width="4" height="2" fill="#1F2937" />
    <rect x="15" y="16" width="2" height="1" fill="#374151" />
    {/* Torso */}
    <rect x="9" y="19" width="14" height="9" fill="#6B7280" />
    <rect x="10" y="20" width="12" height="7" fill="#9CA3AF" />
    <rect x="12" y="21" width="8" height="5" fill="#D1D5DB" />
    {/* Arms & Feet */}
    <rect x="6" y="20" width="3" height="6" fill="#6B7280" />
    <rect x="23" y="20" width="3" height="6" fill="#6B7280" />
    <rect x="8" y="27" width="6" height="3" fill="#4B5563" />
    <rect x="18" y="27" width="6" height="3" fill="#4B5563" />
    <rect x="9" y="28" width="4" height="1" fill="#9CA3AF" />
    <rect x="19" y="28" width="4" height="1" fill="#9CA3AF" />
  </svg>
);

export const RetroEasterEggModal: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [mode, setMode] = useState<RetroEasterEggMode | null>(null);
  const [showMeta, setShowMeta] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [win1Smileys, setWin1Smileys] = useState(false);
  const [win31Stage, setWin31Stage] = useState<0 | 1 | 2>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const win = useWindowDragResize({
    open: Boolean(mode),
    defaultWidth: mode === 'credits95' ? 540 : 460,
    defaultHeight: mode === 'credits95' ? 390 : 350,
    minWidth: 340,
    minHeight: 260,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      const m = (e as CustomEvent<{ mode?: RetroEasterEggMode }>).detail?.mode ?? 'credits95';
      setMode(m);
      setShowMeta(false);
      setWin1Smileys(false);
      setWin31Stage(0);
      win.bringToFront();
    };
    window.addEventListener(RETRO_EASTER_EGG_EVENT, onOpen);
    return () => window.removeEventListener(RETRO_EASTER_EGG_EVENT, onOpen);
  }, [win.bringToFront]);

  // 60fps Starfield + Scrolling Credits for `credits95`
  useEffect(() => {
    if (mode !== 'credits95') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const stars = Array.from({ length: 110 }, () => ({
      x: (Math.random() - 0.5) * w,
      y: (Math.random() - 0.5) * h,
      z: Math.random() * w + 10,
    }));
    let scrollY = h + 20;
    let raf = 0;

    const tick = () => {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, w, h);

      // 3D Starfield
      for (const s of stars) {
        s.z -= 4.2;
        if (s.z <= 8) {
          s.x = (Math.random() - 0.5) * w;
          s.y = (Math.random() - 0.5) * h;
          s.z = w;
        }
        const sx = w / 2 + (s.x / s.z) * 260;
        const sy = h / 2 + (s.y / s.z) * 260;
        const br = Math.max(0.4, 1 - s.z / w);
        const size = 1 + br * 2;
        ctx.fillStyle = `rgba(226,232,240,${br.toFixed(2)})`;
        ctx.fillRect(sx, sy, size, size);
      }

      // Scrolling Tribute Credits
      scrollY -= 0.72;
      const totalH = CREDIT_LINES.length * 24 + 40;
      if (scrollY + totalH < 0) scrollY = h + 20;

      ctx.textAlign = 'center';
      CREDIT_LINES.forEach((line, idx) => {
        if (line.spacer) return;
        const y = scrollY + idx * 24;
        if (y < -20 || y > h + 20) return;
        ctx.font = line.accent ? 'bold 15px Tahoma, sans-serif' : '13px Tahoma, sans-serif';
        ctx.fillStyle = line.accent ? '#FDE047' : '#F8FAFC';
        ctx.fillText(line.text, w / 2, y);
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode]);

  // Optional gentle mute-safe fanfare loop
  useEffect(() => {
    if (mode !== 'credits95' || !musicOn) return;
    playArcadeSfx('win');
    const id = window.setInterval(() => playArcadeSfx('card-flip'), 650);
    return () => window.clearInterval(id);
  }, [mode, musicOn]);

  if (!mode) return null;

  return (
    <div
      data-testid={`retro-egg-${mode}`}
      style={{ ...win.windowStyle, height: 'auto', maxHeight: 'calc(100dvh - 108px)' }}
      onPointerDown={win.bringToFront}
      className="bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-[5px_5px_0_rgba(0,0,0,0.45)] flex flex-col select-none text-xs overflow-hidden"
    >
      {/* Classic Titlebar */}
      <div
        onPointerDown={win.startDrag}
        className="px-2.5 py-1 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{ background: 'linear-gradient(90deg, #000080 0%, #1084D0 100%)' }}
      >
        <span>
          {mode === 'credits95'
            ? isFa
              ? 'تیتراژ مخفی ویندوز ۹۵ / ۹۸'
              : 'The Microsoft Windows 95 Product Team!'
            : mode === 'win1-egg'
              ? 'Windows 1.01 — Congrats!'
              : mode === 'win31-egg'
                ? 'Windows 3.1 — Ctrl+Alt+Shift Credits'
                : 'JDBGMGR.EXE — Microsoft Bear (2002)'}
        </span>
        <button
          type="button"
          onClick={() => {
            setMusicOn(false);
            setMode(null);
          }}
          className="px-1.5 bg-[#C0C0C0] text-black border border-black font-bold cursor-pointer leading-tight"
        >
          x
        </button>
      </div>

      {mode === 'win1-egg' ? (
        <div
          className="p-4 space-y-3 font-mono text-xs"
          style={{
            background: win1Smileys ? `url("${WIN1_SMILEY_TILE}") repeat` : '#0000AA',
            color: '#FFFFFF',
          }}
        >
          <div className="bg-[#0000AA]/92 border-2 border-white p-3 space-y-2">
            <div className="text-base font-bold text-[#FFFF55]">
              Congrats! — Windows 1.0 (1985)
            </div>
            <div
              onDoubleClick={() => {
                setWin1Smileys((v) => !v);
                playArcadeSfx('win');
              }}
              className="bg-black/65 border border-[#55FFFF] p-2.5 leading-relaxed cursor-pointer whitespace-pre-wrap"
              title="Double-click to toggle tiled 1985 smiley faces"
            >
              {WIN1_DEVS.join('\n')}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setWin1Smileys((v) => !v);
                  playArcadeSfx('win');
                }}
                className="px-2.5 py-1 bg-[#55FFFF] text-black font-bold border border-black cursor-pointer"
              >
                {win1Smileys ? 'Classic Blue BG' : 'Toggle 1985 Smileys'}
              </button>
              <button
                type="button"
                onClick={() => setMode(null)}
                className="px-3 py-1 bg-white text-black font-bold border border-black cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : mode === 'win31-egg' ? (
        <div className="p-3.5 space-y-3" dir={isFa ? 'rtl' : 'ltr'}>
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-[#000080]">
              {win31Stage === 0
                ? 'Stage 1: Waving 4-Color Flag'
                : win31Stage === 1
                  ? 'Stage 2: Developer Chalkboard'
                  : 'Stage 3: Microsoft Bear & Credits'}
            </span>
            <button
              type="button"
              onClick={() => {
                setWin31Stage((s) => ((s + 1) % 3) as 0 | 1 | 2);
                playArcadeSfx('card-flip');
              }}
              className="px-2.5 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"
            >
              {isFa ? 'صحنه بعدی' : 'Next Stage'}
            </button>
          </div>
          {win31Stage === 0 && (
            <div className="bg-[#000080] border-2 border-inset border-[#808080] p-6 flex flex-col items-center gap-3 text-white">
              <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
                <path d="M18 16 Q42 6 60 18 L56 44 Q38 32 14 42Z" fill="#EF4444" />
                <path d="M64 20 Q84 10 104 20 L100 46 Q80 36 60 46Z" fill="#22C55E" />
                <path d="M14 48 Q38 38 56 50 L52 76 Q34 64 10 74Z" fill="#3B82F6" />
                <path d="M60 52 Q80 42 100 52 L96 78 Q76 68 56 78Z" fill="#FACC15" />
              </svg>
              <div className="font-mono text-xs text-[#FDE047] font-bold">
                Ctrl+Alt+Shift Windows 3.1 Secret Flag!
              </div>
            </div>
          )}
          {win31Stage === 1 && (
            <div className="bg-[#1B4332] border-4 border-[#92400E] p-4 font-mono text-white space-y-1.5 shadow-inner">
              <div className="text-[#FDE68A] font-bold text-sm">CHALKBOARD — 1992</div>
              {WIN31_CREDITS.map((line) => (
                <div key={line} className="text-[11.5px] opacity-95">{line}</div>
              ))}
            </div>
          )}
          {win31Stage === 2 && (
            <div className="bg-white border-2 border-[#808080] p-3 flex items-center gap-3">
              <PixelBearSvg size={82} />
              <div className="space-y-1 text-[11px] font-mono">
                <div className="font-bold text-[#000080]">Win 3.1 Credits Presenter</div>
                {WIN31_CREDITS.slice(0, 4).map((l) => (
                  <div key={l}>{l}</div>
                ))}
                <div className="text-emerald-700 font-bold">RestES098 · Windows Museum · Collector's Edition</div>
              </div>
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="px-4 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      ) : mode === 'credits95' ? (
        <div className="p-2 flex flex-col gap-2">
          <canvas
            ref={canvasRef}
            width={516}
            height={296}
            className="w-full h-auto border-2 border-[#404040] bg-black block"
          />
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-neutral-700">
              {isFa ? 'راز پوشه مشهور ویندوز ۹۵ باز شد!' : 'Classic Win 95 Folder Easter Egg Unlocked!'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMusicOn((v) => !v)}
                className="px-2.5 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
              >
                {musicOn ? (isFa ? 'قطع صدا' : 'Mute Fanfare') : isFa ? 'پخش افکت' : 'Play Fanfare'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMusicOn(false);
                  setMode(null);
                }}
                className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3.5 space-y-3" dir={isFa ? 'rtl' : 'ltr'}>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-white border-2 border-inset border-[#808080] shrink-0">
              <PixelBearSvg size={72} />
            </div>
            <div className="space-y-1.5 leading-relaxed text-[11.5px]">
              <div className="font-bold text-sm text-[#000080]">
                {isFa ? 'خرس خاکستری معروف مایکروسافت (JDBGMGR.EXE)' : 'Microsoft Debugger Registrar for Java'}
              </div>
              <p>
                {isFa
                  ? 'در سال ۲۰۰۲ یک ایمیل زنجیره‌ای مشهور به کاربران هشدار داد که این فایل با آیکون خرس یک ویروس خطرناک است — اما در واقع یکی از ابزارهای کاملا ایمن و رسمی ویندوز ۹۸ و XP بود!'
                  : 'In 2002, a famous chain email warned millions of Windows users to delete this grey teddy bear icon immediately as a virus — when it was actually a completely harmless, legitimate Microsoft Java utility!'}
              </p>
            </div>
          </div>

          {showMeta && (
            <div className="bg-white border border-[#808080] p-2 font-mono text-[10.5px] space-y-0.5" dir="ltr">
              <div>File: C:\Windows\JDBGMGR.EXE</div>
              <div>Size: 15,360 bytes (15.0 KB)</div>
              <div>Company: Microsoft Corporation</div>
              <div>Description: Microsoft Debugger Registrar for Java</div>
              <div>Status: 100% Safe Museum Artifact</div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowMeta((v) => !v)}
              className="px-2.5 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer font-semibold"
            >
              {showMeta
                ? isFa
                  ? 'بستن مشخصات'
                  : 'Hide Metadata'
                : isFa
                  ? 'مشخصات فایل اجرایی'
                  : 'Inspect Executable Metadata'}
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              className="px-4 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
