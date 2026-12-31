/**
 * Phase 5F-2B-Final: Authentic Windows Vista "Welcome Center" & Windows 7 "Getting Started"
 * - Vista Welcome Center: Dark-emerald Aero header with live CPU/RAM/WEI 5.9 + 8 glossy launcher tiles.
 * - Win 7 Getting Started: Clean sky-blue Aero hub with 5 one-click Aero Theme Packs
 *   (atomically updating BOTH ActiveWallpaper AND aeroGlassTint!) + quick launchers.
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { playSnapPop } from '../browser/retroBrowserAudio';
import { useRealismStore } from '../components/realismStore';
import { openDreamScenePicker } from '../components/VistaDreamSceneLayer';
import { useUserProfile } from '../data/eraAvatars';
import { resolveEraHardwareProfile } from '../data/eraHardwareRegistry';
import { eraRegPath, useEraSetting, useRegistry, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { useWindowDragResize } from '../system/windowStackStore';
import { openGadgetGallery } from '../shell/Win7DesktopGadgets';
import { openGamesExplorer } from './GamesExplorerApp';
import { openMediaCenter } from './MediaCenterApp';
import { openSnippingTool } from './SnippingToolApp';
import { openWeiBenchmark } from '../components/WeiBenchmarkModal';
import { openEventViewer } from './EventViewerApp';
import { openMsConfig } from './MsConfigApp';

export const WELCOME_HUB_OPEN_EVENT = 'wes:open-era-welcome-hub';

export function openVistaWelcomeCenter(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<'vista'>(WELCOME_HUB_OPEN_EVENT, { detail: 'vista' }));
}

export function openWin7GettingStarted(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<'7'>(WELCOME_HUB_OPEN_EVENT, { detail: '7' }));
}

interface AeroThemePack {
  id: string;
  name: string;
  nameFa: string;
  wallpaperId: string;
  tintHex: string;
  gradient: string;
}

const WIN7_THEME_PACKS: AeroThemePack[] = [
  {
    id: 'harmony',
    name: 'Windows 7 Harmony',
    nameFa: 'هارمونی ویندوز ۷',
    wallpaperId: 'default',
    tintHex: '#1E88E5',
    gradient: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 55%, #0C4A6E 100%)',
  },
  {
    id: 'architecture',
    name: 'Architecture',
    nameFa: 'معماری مدرن',
    wallpaperId: 'landscape',
    tintHex: '#475569',
    gradient: 'linear-gradient(135deg, #64748B 0%, #334155 60%, #0F172A 100%)',
  },
  {
    id: 'landscapes',
    name: 'Landscapes',
    nameFa: 'مناظر طبیعی',
    wallpaperId: 'aurora',
    tintHex: '#0F766E',
    gradient: 'linear-gradient(135deg, #2DD4BF 0%, #0F766E 55%, #042F2E 100%)',
  },
  {
    id: 'nature',
    name: 'Nature',
    nameFa: 'طبیعت سبز',
    wallpaperId: 'nature-dew',
    tintHex: '#15803D',
    gradient: 'linear-gradient(135deg, #4ADE80 0%, #15803D 58%, #052E16 100%)',
  },
  {
    id: 'scenes',
    name: 'Scenes',
    nameFa: 'چشم‌انداز شبانه',
    wallpaperId: 'deep-ocean',
    tintHex: '#6D28D9',
    gradient: 'linear-gradient(135deg, #8B5CF6 0%, #4C1D95 60%, #0F172A 100%)',
  },
];

const HubTileIcon: React.FC<{ kind: string }> = ({ kind }) => {
  const common = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (kind) {
    case 'personalize':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 21h8M12 17v4" />
          <circle cx="9" cy="10" r="2" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'dreamscene':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <polygon points="10,9 16,12 10,15" fill="currentColor" />
        </svg>
      );
    case 'mce':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.18" />
          <path d="M8 14c1.5-3 6.5-3 8 0M9 9.5h.01M15 9.5h.01" />
        </svg>
      );
    case 'games':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="10" rx="4" />
          <path d="M8 10v4M6 12h4M15.5 11h.01M17.5 13h.01" />
        </svg>
      );
    case 'snip':
      return (
        <svg {...common}>
          <circle cx="7" cy="17" r="2.5" />
          <circle cx="17" cy="17" r="2.5" />
          <path d="M8.8 15.2 18 5M15.2 15.2 6 5" />
        </svg>
      );
    case 'defender':
      return (
        <svg {...common}>
          <path d="M12 3 20 6v6c0 5-3.4 8-8 9.5C7.4 20 4 17 4 12V6Z" fill="currentColor" fillOpacity="0.2" />
          <path d="m8.8 12.2 2.2 2.2 4.5-4.5" />
        </svg>
      );
    case 'gadgets':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
          <circle cx="17" cy="17" r="4" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4l2.5 2.5" />
        </svg>
      );
  }
};

export const EraWelcomeHubApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useWindowManager((s) => s.open);
  const profile = useUserProfile();
  const lang = useRealismStore((s) => s.lang);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const setAeroGlassTint = useRealismStore((s) => s.setAeroGlassTint);
  const [muted] = useSimSetting<number>('Muted', 0);
  const [win7Wallpaper] = useEraSetting('7', 'ActiveWallpaper', 'default');
  const setRegValue = useRegistry((s) => s.setRegValue);

  const [mode, setMode] = useState<'vista' | '7' | null>(null);
  const isFa = lang === 'fa';
  const win = useWindowDragResize({
    open: Boolean(mode),
    defaultWidth: 740,
    defaultHeight: 540,
    minWidth: 380,
    minHeight: 300,
  });

  const hw = useMemo(
    () => resolveEraHardwareProfile(mode === 'vista' ? 'vista' : '7', '98', '8.1'),
    [mode],
  );

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<'vista' | '7'>).detail;
      if (detail === 'vista' || detail === '7') setMode(detail);
      else setMode(era === 'vista' ? 'vista' : '7');
      win.bringToFront();
    };
    window.addEventListener(WELCOME_HUB_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(WELCOME_HUB_OPEN_EVENT, onOpen);
  }, [era]);

  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMode(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [mode]);

  if (!mode) return null;

  const isVista = mode === 'vista';

  const applyThemePack = (pack: AeroThemePack) => {
    setRegValue(eraRegPath('7'), 'ActiveWallpaper', { type: 'REG_SZ', data: pack.wallpaperId });
    setRegValue('HKEY_CURRENT_USER\\Software\\WindowsSim', 'CustomWallpaper', { type: 'REG_SZ', data: '' });
    setAeroGlassTint(pack.tintHex);
    playSnapPop(muted === 1);
  };

  const vistaTiles = [
    { id: 'personalize', title: 'Personalize', titleFa: 'شخصی‌سازی دسکتاپ', desc: 'Aero Glass, colors & wallpapers', run: () => open('controlpanel', { initialTab: 'appearance' }, { w: 880, h: 580 }) },
    { id: 'dreamscene', title: 'Vista DreamScene', titleFa: 'تصویر زمینه زنده DreamScene', desc: '60fps living desktop scenes', run: () => openDreamScenePicker() },
    { id: 'mce', title: 'Windows Media Center', titleFa: 'مدیا سنتر ویندوز', desc: '10-foot blue media gallery', run: () => openMediaCenter() },
    { id: 'games', title: 'Games Explorer', titleFa: 'مرورگر بازی‌ها', desc: 'Chess Titans, Purble Place & more', run: () => openGamesExplorer() },
    { id: 'snip', title: 'Snipping Tool', titleFa: 'ابزار برش صفحه', desc: 'Capture & annotate straight to VFS', run: () => openSnippingTool() },
    { id: 'control', title: 'Control Panel', titleFa: 'کنترل پنل', desc: 'System, network & hardware tools', run: () => open('controlpanel', { initialTab: 'home' }, { w: 880, h: 580 }) },
    { id: 'defender', title: 'Windows Defender', titleFa: 'ویندوز دیفندر', desc: 'Malware scanner & quarantine', run: () => open('controlpanel', { initialTab: 'defender' }, { w: 880, h: 580 }) },
    { id: 'gadgets', title: 'Gadget Gallery', titleFa: 'گالری گجت‌های Sidebar', desc: 'Clock, Meter, Weather, Puzzle & Slides', run: () => openGadgetGallery() },
  ];

  const win7QuickLaunchers = [
    { id: 'games', title: 'Games Explorer', titleFa: 'مرورگر بازی‌ها', run: () => openGamesExplorer() },
    { id: 'gadgets', title: 'Desktop Gadgets', titleFa: 'گجت‌های دسکتاپ', run: () => openGadgetGallery() },
    { id: 'snip', title: 'Snipping Tool', titleFa: 'ابزار برش صفحه', run: () => openSnippingTool() },
    { id: 'mce', title: 'Windows Media Center', titleFa: 'مدیا سنتر', run: () => openMediaCenter() },
    { id: 'control', title: 'Control Panel', titleFa: 'کنترل پنل', run: () => open('controlpanel', { initialTab: 'home' }, { w: 880, h: 580 }) },
    { id: 'defender', title: 'Action Center', titleFa: 'مرکز امنیت و اقدام', run: () => open('controlpanel', { initialTab: 'security' }, { w: 880, h: 580 }) },
    { id: 'eventvwr', title: 'Event Viewer', titleFa: 'گزارش رویدادها (Event Viewer)', run: () => openEventViewer() },
    { id: 'msconfig', title: 'System Config', titleFa: 'پیکربندی سیستم (msconfig)', run: () => openMsConfig() },
  ];

  return (
    <div
      data-testid={isVista ? 'vista-welcome-center' : 'win7-getting-started'}
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      style={{
        ...win.windowStyle,
        height: 'auto',
        maxHeight: 'calc(100dvh - 110px)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : '"Segoe UI", Tahoma, sans-serif',
      }}
      className="flex flex-col rounded-xl overflow-hidden shadow-2xl border border-white/70 bg-white text-slate-900 select-none"
    >
      {/* Top Aero Frame Bar */}
      <div
        onPointerDown={win.startDrag}
        className="px-4 py-2 flex items-center justify-between text-white text-xs font-semibold shrink-0 cursor-move"
        style={{
            background: isVista
              ? 'linear-gradient(180deg, #102830 0%, #07141A 100%)'
              : 'linear-gradient(180deg, #38BDF8 0%, #0284C7 55%, #0369A1 100%)',
          }}
        >
          <span>{isVista ? 'Windows Vista — Welcome Center' : 'Windows 7 — Getting Started'}</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setMode(null)}
            className="w-6 h-5 rounded bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Hero Banner */}
        <div
          className="px-6 py-4 text-white flex flex-wrap items-center justify-between gap-4 shrink-0"
          style={{
            background: isVista
              ? 'linear-gradient(135deg, #064E3B 0%, #0F766E 52%, #0C4A6E 100%)'
              : 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 52%, #7DD3FC 100%)',
            color: isVista ? '#FFFFFF' : '#0C4A6E',
          }}
        >
          <div className="space-y-0.5 min-w-0">
            <div className="text-lg font-bold tracking-tight truncate">
              {isVista
                ? isFa ? 'به ویندوز ویستا خوش آمدید' : 'Welcome to Windows Vista'
                : isFa ? 'شروع کار با ویندوز ۷' : 'Get started with Windows 7'}
            </div>
            <div className={`text-xs ${isVista ? 'text-teal-100' : 'text-sky-900'}`}>
              <span className="font-semibold">{profile.computerName}</span> · {hw.cpu} · {hw.ram}
            </div>
          </div>
          <button
            type="button"
            data-testid="welcome-hub-wei-btn"
            onClick={() => openWeiBenchmark(mode)}
            title="Run 60fps 3D Crystal WEI Benchmark"
            className={`px-3.5 py-2 rounded-lg border text-center shrink-0 cursor-pointer transition-transform hover:scale-105 ${
              isVista ? 'bg-black/30 hover:bg-black/45 border-white/30' : 'bg-white/75 hover:bg-white border-sky-400'
            }`}
          >
            <div className="text-[10px] opacity-85 uppercase tracking-wide">WEI Base Score</div>
            <div className="text-2xl font-bold leading-tight">{isVista ? '5.9' : '7.9'}</div>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {isVista ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {vistaTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => {
                    setMode(null);
                    tile.run();
                  }}
                  className="p-3 rounded-lg border border-teal-200 bg-gradient-to-b from-white to-[#EEF9F7] hover:to-[#CCFBF1] hover:border-teal-400 text-start flex flex-col gap-2 cursor-pointer transition-all shadow-xs"
                >
                  <span className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-600 to-cyan-800 text-white flex items-center justify-center shadow">
                    <HubTileIcon kind={tile.id} />
                  </span>
                  <div>
                    <div className="font-bold text-xs text-slate-900">{isFa ? tile.titleFa : tile.title}</div>
                    <div className="text-[10px] text-slate-600 mt-0.5 leading-snug">{tile.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div>
                <div className="text-xs font-bold text-[#0369A1] uppercase tracking-wide mb-2.5">
                  {isFa ? '۵ بسته تم رسمی Aero ویندوز ۷ (تغییر همزمان تصویر زمینه و رنگ شیشه)' : '5 One-Click Windows 7 Aero Theme Packs'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                  {WIN7_THEME_PACKS.map((pack) => {
                    const active = win7Wallpaper === pack.wallpaperId && aeroGlassTint.toLowerCase() === pack.tintHex.toLowerCase();
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        data-testid={`win7-themepack-${pack.id}`}
                        onClick={() => applyThemePack(pack)}
                        className={`rounded-lg overflow-hidden border text-start cursor-pointer transition-all ${
                          active ? 'border-[#0284C7] ring-2 ring-[#38BDF8] shadow-md' : 'border-slate-300 hover:border-sky-400'
                        }`}
                      >
                        <div className="h-14 w-full relative" style={{ background: pack.gradient }}>
                          <span
                            className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full border border-white shadow"
                            style={{ background: pack.tintHex }}
                          />
                        </div>
                        <div className="p-2 bg-white">
                          <div className="text-[11px] font-bold truncate">{isFa ? pack.nameFa : pack.name}</div>
                          <div className="text-[9.5px] text-slate-500">
                            {active ? (isFa ? 'فعال' : 'Active') : isFa ? 'اعمال تم' : 'Apply Theme'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#0369A1] uppercase tracking-wide mb-2.5">
                  {isFa ? 'ابزارهای منتخب ویندوز ۷' : 'Explore Windows 7 Features'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {win7QuickLaunchers.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMode(null);
                        item.run();
                      }}
                      className="p-3 rounded-lg border border-sky-200 bg-gradient-to-b from-white to-sky-50 hover:to-sky-100 flex items-center gap-2.5 cursor-pointer text-start"
                    >
                      <span className="w-9 h-9 rounded-md bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center shrink-0">
                        <HubTileIcon kind={item.id} />
                      </span>
                      <span className="text-xs font-semibold truncate">{isFa ? item.titleFa : item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
    </div>
  );
};
