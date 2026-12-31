/**
 * Phase 5A-R1: 100% From-Scratch True Dual-Architecture Windows 8 / 8.1 Control Panel (2012-13)
 * - World 1: Full-Bleed Flat 0px Metro PC Settings adapting live between Win 8.0 & Win 8.1 menus!
 *   - Bold accent-reactive left rail, Segoe UI Light headings, flat rectangular On/Off Metro switches
 *   - Live 6 Start Screen Tattoo/Pattern SVG tiles (persisted & synced to --win8-start-pattern)
 *   - Live Accent Color Swatch Grid (synced to --win8-accent & accentColor)
 *   - Lock Screen live preview w/ 4 scenic SVG wallpapers + live clock
 *   - Account Picture, Devices, Wireless, Time/Language (FA/EN), Update Checker
 * - World 2: Classic Desktop Control Panel (Flat 0px Explorer w/ Category/Large/Small + search)
 *   - Fortress-Shield Windows Defender, White Flag Action Center, System/Device Mgr, Programs, Network, Power, Sound, Users
 */
import React, { useEffect, useMemo, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { ERA_WALLPAPERS, EraWallpaperPreview } from '../../eras/wallpapers';
import { useEraSetting, useSimSetting } from '../../kernel/registry';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { ERA_AVATARS, EraAvatarSvg, saveUserProfile, useUserProfile } from '../../data/eraAvatars';
import {
  bumpDriverPatch,
  resolveEraHardwareProfile,
  type DeviceCategoryId,
  type DeviceNodeItem,
} from '../../data/eraHardwareRegistry';
import {
  useSystemSettings,
  type ColorFilterMode,
  type CursorStyleOption,
  type DnsProfileOption,
  type WallpaperFitMode,
} from '../../system/systemSettingsStore';
import {
  AeroControlIcon,
  MetroTileGlyph,
  Win7ActionCenterFlagSvg,
  Win8DefenderFortressShieldSvg,
  type MetroTileGlyphKind,
} from './AuthenticEraIcons';
import {
  ClearTypeTunerPanel,
  FolderOptionsPanel,
  RegionClockPanel,
  ScreenSaverStudio,
  SystemRestorePanel,
  VolumeMixerPanel,
} from './DeepOsUtilities';
import { DEFENDER_V2_EVENT, LiveDefenderEngine, loadDefenderV2State } from './LiveDefenderEngine';
import type { AeroMetroCpProps } from './WinVistaAuthenticCP';

type MetroTabId =
  | 'personalize'
  | 'users'
  | 'notifications'
  | 'search'
  | 'general'
  | 'privacy'
  | 'devices'
  | 'wireless'
  | 'ease'
  | 'onedrive'
  | 'time'
  | 'update';

type ClassicSection =
  | 'home'
  | 'defender'
  | 'action-center'
  | 'system'
  | 'programs'
  | 'network'
  | 'power'
  | 'sound'
  | 'users';

const WIN8_ACCENTS = [
  { name: 'Metro Purple', hex: '#4617B4' },
  { name: 'Win8 Blue', hex: '#0072C6' },
  { name: 'Teal', hex: '#008299' },
  { name: 'Emerald', hex: '#008A00' },
  { name: 'Orange', hex: '#D83B01' },
  { name: 'Crimson', hex: '#B91D47' },
  { name: 'Cobalt', hex: '#1E40AF' },
  { name: 'Graphite', hex: '#2D2D30' },
];

const START_PATTERNS = [
  { id: 'ribs', label: 'Diagonal Ribs' },
  { id: 'waves', label: 'Metro Waves' },
  { id: 'grid', label: 'Prism Grid' },
  { id: 'rays', label: 'Sunburst' },
  { id: 'blocks', label: 'Mosaic Blocks' },
  { id: 'dots', label: 'Aurora Dots' },
];

const LOCK_SCENES = [
  { id: 'seattle', label: 'Seattle Dusk', bg: 'linear-gradient(135deg, #0C4A6E 0%, #0284C7 55%, #0F766E 100%)' },
  { id: 'dunes', label: 'Desert Dunes', bg: 'linear-gradient(135deg, #7C2D12 0%, #D97706 60%, #FDE68A 100%)' },
  { id: 'aurora', label: 'Arctic Ribbon', bg: 'linear-gradient(135deg, #312E81 0%, #4F46E5 50%, #06B6D4 100%)' },
  { id: 'forest', label: 'Pacific Pine', bg: 'linear-gradient(135deg, #064E3B 0%, #059669 65%, #6EE7B7 100%)' },
];

const PATTERN_STORAGE_KEY = 'win_sim_win8_pattern';

function renderPatternSvg(id: string, color: string): React.ReactNode {
  switch (id) {
    case 'ribs':
      return (
        <svg viewBox="0 0 80 44" className="w-full h-full">
          <rect width="80" height="44" fill={color} />
          <path d="M-10 44L20 0M10 44L40 0M30 44L60 0M50 44L80 0M70 44L100 0" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="6" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 80 44" className="w-full h-full">
          <rect width="80" height="44" fill={color} />
          <path d="M0 16q20-12 40 0t40 0M0 30q20-12 40 0t40 0" fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="3" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 80 44" className="w-full h-full">
          <rect width="80" height="44" fill={color} />
          <path d="M0 11h80M0 22h80M0 33h80M16 0v44M32 0v44M48 0v44M64 0v44" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.2" />
        </svg>
      );
    case 'rays':
      return (
        <svg viewBox="0 0 80 44" className="w-full h-full">
          <rect width="80" height="44" fill={color} />
          <path d="M40 44L0 8M40 44L20 0M40 44L40 0M40 44L60 0M40 44L80 8" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="4" />
        </svg>
      );
    case 'blocks':
      return (
        <svg viewBox="0 0 80 44" className="w-full h-full">
          <rect width="80" height="44" fill={color} />
          <rect x="6" y="6" width="18" height="14" fill="#FFFFFF" fillOpacity="0.2" />
          <rect x="30" y="10" width="22" height="18" fill="#FFFFFF" fillOpacity="0.16" />
          <rect x="58" y="20" width="16" height="16" fill="#FFFFFF" fillOpacity="0.25" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 44" className="w-full h-full">
          <rect width="80" height="44" fill={color} />
          {[12, 28, 44, 60].map((cx) =>
            [12, 28].map((cy) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3" fill="#FFFFFF" fillOpacity="0.28" />
            )),
          )}
        </svg>
      );
  }
}

const MetroSwitch: React.FC<{
  label: string;
  checked: boolean;
  accent: string;
  onToggle: () => void;
}> = ({ label, checked, accent, onToggle }) => (
  <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-200">
    <span className="text-[12px] text-slate-800">{label}</span>
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center gap-2 cursor-pointer shrink-0"
    >
      <span className="text-[11px] font-semibold w-7 text-end">{checked ? 'On' : 'Off'}</span>
      <span
        className="w-12 h-5 border-2 p-0.5 flex items-center transition-all rounded-none"
        style={{
          borderColor: checked ? accent : '#64748B',
          background: checked ? accent : '#E2E8F0',
          justifyContent: checked ? 'flex-end' : 'flex-start',
        }}
      >
        <span className="w-3 h-3 bg-white border border-black/30 rounded-none" />
      </span>
    </button>
  </div>
);

export const Win8AuthenticCP: React.FC<AeroMetroCpProps> = (ctx) => {
  const startInClassic =
    ctx.initialSection === 'defender' ||
    ctx.initialSection === 'device-manager' ||
    ctx.initialSection === 'action-center';

  const [archMode, setArchMode] = useState<'metro' | 'classic'>(startInClassic ? 'classic' : 'metro');
  const [metroTab, setMetroTab] = useState<MetroTabId>('personalize');
  const [classicSection, setClassicSection] = useState<ClassicSection>(() => {
    if (ctx.initialSection === 'defender') return 'defender';
    if (ctx.initialSection === 'action-center' || ctx.initialSection === 'security-center') return 'action-center';
    if (ctx.initialSection === 'device-manager') return 'system';
    return 'home';
  });
  const [classicViewBy, setClassicViewBy] = useState<'category' | 'large' | 'small'>('category');
  const [classicSearch, setClassicSearch] = useState('');
  const [startPattern, setStartPattern] = useState<string>(() => {
    try {
      return localStorage.getItem(PATTERN_STORAGE_KEY) || 'ribs';
    } catch {
      return 'ribs';
    }
  });
  const [lockScene, setLockScene] = useState<string>('seattle');
  const [lockPreviewFull, setLockPreviewFull] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [defState, setDefState] = useState(() => loadDefenderV2State());
  const [expandedCats, setExpandedCats] = useState<Record<DeviceCategoryId, boolean>>({
    computer: true,
    display: true,
    sound: true,
    network: false,
    storage: false,
    input: false,
    system: false,
  });
  const [selectedDev, setSelectedDev] = useState<DeviceNodeItem | null>(null);
  const [patched, setPatched] = useState<Record<string, string>>({});
  const [removedProgs, setRemovedProgs] = useState<string[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [draftName, setDraftName] = useState('');

  const profile = useUserProfile();
  const [win8Wallpaper, setWin8Wallpaper] = useEraSetting('8', 'ActiveWallpaper', 'default');
  const [, setCustomWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const { settings: sys, update: updateSys, triggerIdleScreensaverTest } = useSystemSettings();
  const effectiveWin8Wallpaper =
    win8Wallpaper === 'default' ? (ctx.win8Edition === '8.1' ? 'lines' : 'daisy') : win8Wallpaper;
  const applyDesktopWallpaper = (wpId: string) => {
    setCustomWallpaper('');
    setWin8Wallpaper(wpId);
    try {
      localStorage.setItem('wes.wallpaper.8', wpId);
    } catch {
      /* ignore */
    }
    playSnapPop(ctx.muted);
  };
  const hw = useMemo(() => resolveEraHardwareProfile('8', '98', ctx.win8Edition), [ctx.win8Edition]);
  const railColor = ctx.accentColor || '#0072C6';

  useEffect(() => {
    setDraftName(profile.displayName);
  }, [profile.displayName]);

  useEffect(() => {
    const syncDef = () => setDefState(loadDefenderV2State());
    window.addEventListener(DEFENDER_V2_EVENT, syncDef);
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      window.removeEventListener(DEFENDER_V2_EVENT, syncDef);
      window.clearInterval(t);
    };
  }, []);

  useEffect(() => {
    if (ctx.initialSection === 'pc-settings') setArchMode('metro');
    else if (ctx.initialSection === 'defender') {
      setArchMode('classic');
      setClassicSection('defender');
    } else if (ctx.initialSection === 'device-manager') {
      setArchMode('classic');
      setClassicSection('system');
    } else if (ctx.initialSection === 'action-center') {
      setArchMode('classic');
      setClassicSection('action-center');
    }
  }, [ctx.initialSection]);

  useEffect(() => {
    ctx.onModeTitleChange?.(archMode === 'classic' ? 'control-panel' : 'pc-settings');
  }, [archMode, ctx.onModeTitleChange]);

  const applyPattern = (pat: string) => {
    setStartPattern(pat);
    try {
      localStorage.setItem(PATTERN_STORAGE_KEY, pat);
      document.documentElement.style.setProperty('--win8-start-pattern', pat);
    } catch {
      /* ignore */
    }
    playSnapPop(ctx.muted);
  };

  const applyAccent = (hex: string) => {
    ctx.setAccentColor(hex);
    try {
      document.documentElement.style.setProperty('--win8-accent', hex);
    } catch {
      /* ignore */
    }
    playSnapPop(ctx.muted);
  };

  const metroNav: Array<{ id: MetroTabId; glyph: MetroTileGlyphKind; label: string }> =
    ctx.win8Edition === '8'
      ? [
          { id: 'personalize', glyph: 'personalize', label: 'Personalize' },
          { id: 'users', glyph: 'users', label: 'Users' },
          { id: 'notifications', glyph: 'notifications', label: 'Notifications' },
          { id: 'search', glyph: 'search', label: 'Search' },
          { id: 'general', glyph: 'general', label: 'General' },
          { id: 'privacy', glyph: 'privacy', label: 'Privacy' },
          { id: 'devices', glyph: 'devices', label: 'Devices' },
          { id: 'wireless', glyph: 'wireless', label: 'Wireless' },
          { id: 'ease', glyph: 'easeOfAccess', label: 'Ease of Access' },
          { id: 'update', glyph: 'updateRecovery', label: 'Windows Update' },
        ]
      : [
          { id: 'personalize', glyph: 'personalize', label: 'PC and devices' },
          { id: 'users', glyph: 'users', label: 'Accounts' },
          { id: 'onedrive', glyph: 'onedrive', label: 'OneDrive' },
          { id: 'search', glyph: 'search', label: 'Search and apps' },
          { id: 'privacy', glyph: 'privacy', label: 'Privacy' },
          { id: 'wireless', glyph: 'wireless', label: 'Network' },
          { id: 'time', glyph: 'timeLanguage', label: 'Time and language' },
          { id: 'ease', glyph: 'easeOfAccess', label: 'Ease of Access' },
          { id: 'update', glyph: 'updateRecovery', label: 'Update and recovery' },
        ];

  const activeLockScene = LOCK_SCENES.find((s) => s.id === lockScene) ?? LOCK_SCENES[0];
  const defRisk = !defState.realTimeProtection;
  const activeThreats = defState.threats.filter((t) => t.status === 'active').length;

  // WORLD 1: FULL-BLEED FLAT METRO PC SETTINGS (0px CORNERS)
  if (archMode === 'metro') {
    return (
      <div
        dir={ctx.isFa ? 'rtl' : 'ltr'}
        data-testid="win8-metro-pc-settings"
        className="h-full w-full min-h-0 flex overflow-hidden bg-white text-slate-900 text-xs select-none rounded-none relative"
        style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
      >
        {lockPreviewFull && (
          <div
            className="absolute inset-0 z-50 p-8 flex flex-col justify-between text-white"
            style={{ background: activeLockScene.bg }}
            onClick={() => setLockPreviewFull(false)}
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLockPreviewFull(false); }}
                className="px-3 py-1.5 text-xs font-semibold text-white border border-white/70 cursor-pointer rounded-none"
                style={{ background: railColor }}
              >
                {ctx.isFa ? 'بستن پیش‌نمایش' : 'Exit Preview'}
              </button>
            </div>
            <div>
              <div className="text-6xl font-light leading-none">
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-lg font-light mt-2 opacity-90">{activeLockScene.label}</div>
            </div>
          </div>
        )}
        {/* Bold Colored Metro Left Rail */}
        <AdaptiveDrawerLayout
          era="8"
          drawerTitle={ctx.win8Edition === '8' ? 'PC settings' : 'PC Settings'}
          sidebarWidthClass="w-[216px]"
          isFa={ctx.isFa}
          className="flex-1 min-h-0"
          sidebar={
        <aside
          className="shrink-0 h-full w-full sm:w-[216px] text-white flex flex-col overflow-y-auto"
          style={{ background: railColor }}
        >
          <div className="p-4 pb-2 flex items-center justify-between gap-2">
            <div>
              <div className="text-lg font-light leading-tight">
                {ctx.win8Edition === '8' ? 'PC settings' : 'PC Settings'}
              </div>
              <div className="text-[10px] opacity-80">Windows {ctx.win8Edition}</div>
            </div>
            <div className="flex border border-white/40 text-[10px] rounded-none shrink-0">
              {(['8', '8.1'] as const).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => ctx.onChangeWin8Edition(ed)}
                  className={`px-1.5 py-0.5 cursor-pointer font-bold ${
                    ctx.win8Edition === ed ? 'bg-white text-black' : 'text-white/85 hover:bg-white/15'
                  }`}
                >
                  {ed}
                </button>
              ))}
            </div>
          </div>

          <nav className="flex sm:flex-col overflow-x-auto sm:overflow-visible px-1 pb-2 gap-0.5">
            {metroNav.map((item) => {
              const active = metroTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMetroTab(item.id)}
                  className={`px-3 py-2 flex items-center gap-2.5 text-start text-[12px] cursor-pointer whitespace-nowrap rounded-none ${
                    active ? 'bg-white/25 font-semibold' : 'hover:bg-white/15'
                  }`}
                >
                  <MetroTileGlyph kind={item.glyph} size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setArchMode('classic')}
            className="mt-auto m-2 p-2.5 bg-black/25 hover:bg-black/35 text-start text-[11px] font-semibold flex items-center gap-2 cursor-pointer rounded-none"
          >
            <MetroTileGlyph kind="desktopCP" size={16} />
            <span>{ctx.isFa ? 'کنترل پنل دسکتاپ کلاسیک ←' : 'Control Panel (Desktop) →'}</span>
          </button>
        </aside>
          }
        >

        {/* Full-Bleed Flat Right Content */}
        <main className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 bg-white">
          {metroTab === 'personalize' && (
            <div className="space-y-5">
              <h2 className="text-2xl font-light text-slate-900">
                {ctx.isFa ? 'شخصی‌سازی و کاشی‌های Start Screen' : 'Personalize'}
              </h2>

              {/* Live Lock Screen Preview */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Lock Screen Preview
                </div>
                <div
                  className="h-32 w-full max-w-md p-4 flex flex-col justify-end text-white relative overflow-hidden rounded-none"
                  style={{ background: activeLockScene.bg }}
                >
                  <div className="text-3xl font-light leading-none">
                    {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="text-xs opacity-90 mt-1">{activeLockScene.label}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {LOCK_SCENES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setLockScene(sc.id)}
                      className={`px-2.5 py-1 border text-[11px] cursor-pointer rounded-none ${
                        lockScene === sc.id ? 'font-bold bg-slate-100' : 'border-slate-300'
                      }`}
                      style={lockScene === sc.id ? { borderColor: railColor, color: railColor } : undefined}
                    >
                      {sc.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setLockPreviewFull(true)}
                    className="px-3 py-1 text-[11px] font-semibold text-white cursor-pointer rounded-none"
                    style={{ background: railColor }}
                  >
                    {ctx.isFa ? 'پیش‌نمایش تمام‌صفحه' : 'Preview Fullscreen'}
                  </button>
                </div>
              </div>

              {/* 6 Live Start Screen Tattoo/Pattern Tiles */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Start Screen Pattern ({startPattern})
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-w-lg">
                  {START_PATTERNS.map((pat) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => applyPattern(pat.id)}
                      className={`h-12 overflow-hidden border-2 cursor-pointer rounded-none ${
                        startPattern === pat.id ? 'border-black scale-[1.03]' : 'border-transparent hover:border-slate-400'
                      }`}
                      title={pat.label}
                    >
                      {renderPatternSvg(pat.id, railColor)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Metro Accent Swatches */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Accent Color
                </div>
                <div className="flex flex-wrap gap-2">
                  {WIN8_ACCENTS.map((ac) => (
                    <button
                      key={ac.hex}
                      type="button"
                      onClick={() => applyAccent(ac.hex)}
                      title={ac.name}
                      className={`w-9 h-9 border-2 cursor-pointer rounded-none ${
                        railColor.toLowerCase() === ac.hex.toLowerCase() ? 'border-black' : 'border-white shadow'
                      }`}
                      style={{ background: ac.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* Desktop Wallpaper Selector (Win 8 Daisy Flow / 8.1 Amber Shards / Metro Teal) */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {ctx.isFa ? 'تصویر زمینه دسکتاپ' : 'Desktop Background'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-xl">
                  {(ERA_WALLPAPERS['8'] ?? []).map((wp) => {
                    const active = effectiveWin8Wallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        data-testid={`win8-cp-wallpaper-${wp.id}`}
                        onClick={() => applyDesktopWallpaper(wp.id)}
                        className={`text-start border-2 overflow-hidden cursor-pointer rounded-none transition-transform ${
                          active ? 'border-black scale-[1.01]' : 'border-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="h-16 w-full overflow-hidden">
                          <EraWallpaperPreview era="8" wallpaperId={wp.id} uid={`w8cp-${wp.id}`} />
                        </div>
                        <div
                          className="px-2 py-1 text-[10.5px] font-semibold truncate"
                          style={active ? { background: railColor, color: '#FFFFFF' } : { background: '#F8FAFC', color: '#0F172A' }}
                        >
                          {ctx.isFa ? (wp.labelFa || wp.label) : wp.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Wallpaper Fit & Screen Saver</div>
                <select value={sys.wallpaperFit} onChange={(e) => updateSys({ wallpaperFit: e.target.value as WallpaperFitMode })} className="px-2 py-1 bg-white border border-slate-400 rounded-none">
                  <option value="fill">Fill</option><option value="fit">Fit</option><option value="stretch">Stretch</option><option value="tile">Tile</option><option value="center">Center</option>
                </select>
                <ScreenSaverStudio era="8" isFa={ctx.isFa} />
                <button
                  type="button"
                  data-testid="screensaver-test-idle-8"
                  onClick={triggerIdleScreensaverTest}
                  className="px-3 py-1 bg-white border border-slate-400 rounded-none text-[11px] font-semibold text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  {ctx.isFa ? 'تست خودکار (۵ ثانیه)' : 'Test Auto-Idle (5s)'}
                </button>
              </div>
            </div>
          )}

          {metroTab === 'users' && (
            <div className="space-y-4 max-w-md">
              <h2 className="text-2xl font-light">{ctx.win8Edition === '8' ? 'Users' : 'Your account'}</h2>
              <div className="flex items-center gap-3">
                <EraAvatarSvg era="8" avatarId={profile.eraAvatars['8']} displayName={profile.displayName} size={60} />
                <div className="space-y-1.5 flex-1">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-2 py-1 border border-slate-400 rounded-none select-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveUserProfile({ displayName: draftName });
                      playSnapPop(ctx.muted);
                    }}
                    className="px-3 py-1 text-white text-[11px] font-semibold cursor-pointer rounded-none"
                    style={{ background: railColor }}
                  >
                    Save Account Name
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {ERA_AVATARS['8'].map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      saveUserProfile({ eraAvatars: { ...profile.eraAvatars, '8': av.id } });
                      playSnapPop(ctx.muted);
                    }}
                    className={`p-2 border cursor-pointer rounded-none ${
                      profile.eraAvatars['8'] === av.id ? 'border-black bg-slate-100' : 'border-slate-300'
                    }`}
                  >
                    <EraAvatarSvg era="8" avatarId={av.id} displayName={profile.displayName} size={36} />
                  </button>
                ))}
              </div>
              <div className="p-3 bg-[#F3F3F3] border border-slate-300 text-[11px]">
                <strong>Picture password:</strong> 3-step tap/circle/line gesture enabled for Lock Screen.
              </div>
            </div>
          )}

          {(metroTab === 'notifications' || metroTab === 'general' || metroTab === 'privacy' || metroTab === 'ease') && (
            <div className="space-y-3 max-w-xl">
              <h2 className="text-2xl font-light mb-2">
                {metroTab === 'notifications' ? 'Notifications' : metroTab === 'privacy' ? 'Privacy' : metroTab === 'ease' ? 'Ease of Access' : 'General'}
              </h2>
              <MetroSwitch label={ctx.isFa ? 'حالت مزاحم نشوید (Do Not Disturb)' : 'Do Not Disturb (Silence toasts)'} checked={sys.doNotDisturb} accent={railColor} onToggle={() => updateSys({ doNotDisturb: !sys.doNotDisturb })} />
              <MetroSwitch label={ctx.isFa ? 'کنتراست بالا (High Contrast)' : 'High contrast'} checked={sys.highContrast} accent={railColor} onToggle={() => updateSys({ highContrast: !sys.highContrast })} />
              <MetroSwitch label={ctx.isFa ? 'کاهش انیمیشن‌ها (Reduced Motion)' : 'Reduced motion'} checked={sys.reducedMotion} accent={railColor} onToggle={() => updateSys({ reducedMotion: !sys.reducedMotion })} />
              <MetroSwitch label={ctx.isFa ? 'فیلتر نور شب (Night Light)' : 'Night Light filter'} checked={ctx.nightLight} accent={railColor} onToggle={() => { ctx.setNightLight(!ctx.nightLight); updateSys({ nightLightEnabled: !ctx.nightLight }); }} />
              <MetroSwitch label={ctx.isFa ? 'ردپای اشاره‌گر ماوس' : 'Mouse pointer trails'} checked={ctx.pointerTrails} accent={railColor} onToggle={() => ctx.setPointerTrails(!ctx.pointerTrails)} />
              <MetroSwitch label={ctx.isFa ? 'خطوط مانیتور CRT' : 'CRT Scanlines'} checked={ctx.crtEnabled} accent={railColor} onToggle={() => ctx.setCrtEnabled(!ctx.crtEnabled)} />
              <div className="flex flex-wrap gap-2 pt-1">
                <select value={sys.colorFilter} onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })} className="px-2 py-1 bg-white border border-slate-400 rounded-none">
                  <option value="none">Color Filter: None</option><option value="grayscale">Grayscale</option><option value="sepia">Sepia</option><option value="inverted">Inverted</option>
                </select>
                <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className="px-2 py-1 bg-white border border-slate-400 rounded-none">
                  <option value="default">Cursor: Default</option><option value="large">Large</option><option value="dark">Dark</option><option value="inverted">Inverted</option>
                </select>
              </div>
              {metroTab === 'ease' && <ClearTypeTunerPanel era="8" isFa={ctx.isFa} />}
            </div>
          )}

          {metroTab === 'devices' && (
            <div className="space-y-3">
              <h2 className="text-2xl font-light">Devices</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-2xl">
                {hw.categories.flatMap((c) => c.devices).slice(0, 8).map((d) => (
                  <div key={d.id} className="p-2.5 border border-slate-300 bg-[#F8F8F8] rounded-none">
                    <div className="font-semibold text-[11px]">{d.name}</div>
                    <div className="text-[10px] text-slate-600 font-mono">{d.vendor} · v{d.driverVersion}</div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => { setArchMode('classic'); setClassicSection('system'); }}
                className="px-3 py-1.5 text-white text-[11px] font-semibold cursor-pointer rounded-none"
                style={{ background: railColor }}
              >
                Open Full Device Manager →
              </button>
            </div>
          )}

          {metroTab === 'wireless' && (
            <div className="space-y-3 max-w-md">
              <h2 className="text-2xl font-light">{ctx.win8Edition === '8' ? 'Wireless' : 'Network'}</h2>
              <MetroSwitch label={ctx.isFa ? 'حالت پرواز (Airplane Mode — آفلاین مرورگر)' : 'Airplane mode (Offline browser)'} checked={sys.airplaneMode} accent={railColor} onToggle={() => updateSys({ airplaneMode: !sys.airplaneMode, wifiEnabled: sys.airplaneMode })} />
              <MetroSwitch label="Wi-Fi" checked={sys.wifiEnabled && !sys.airplaneMode} accent={railColor} onToggle={() => updateSys({ wifiEnabled: !sys.wifiEnabled, airplaneMode: false })} />
              <MetroSwitch label="Metered connection" checked={sys.meteredConnection} accent={railColor} onToggle={() => updateSys({ meteredConnection: !sys.meteredConnection })} />
              <select value={sys.dnsProfile} onChange={(e) => updateSys({ dnsProfile: e.target.value as DnsProfileOption })} className="px-2 py-1 bg-white border border-slate-400 rounded-none">
                <option value="auto">DNS: Auto</option><option value="1.1.1.1">1.1.1.1</option><option value="8.8.8.8">8.8.8.8</option><option value="local">Local</option>
              </select>
            </div>
          )}

          {(metroTab === 'onedrive' || metroTab === 'search') && (
            <div className="space-y-2 max-w-md">
              <h2 className="text-2xl font-light">{metroTab === 'onedrive' ? 'OneDrive' : 'Search and apps'}</h2>
              <p className="text-[11px] text-slate-600">
                {metroTab === 'onedrive'
                  ? 'OneDrive (formerly SkyDrive) sync ready for Windows 8.1 Museum edition.'
                  : 'Bing Smart Search & local VFS indexing enabled across C:\\ and D:\\.'}
              </p>
            </div>
          )}

          {metroTab === 'time' && (
            <div className="space-y-3 max-w-lg">
              <h2 className="text-2xl font-light">Time and language</h2>
              <RegionClockPanel era="8" isFa={ctx.isFa} setLang={ctx.setLang} />
            </div>
          )}

          {metroTab === 'update' && (
            <div className="space-y-3 max-w-md">
              <h2 className="text-2xl font-light">
                {ctx.win8Edition === '8' ? 'Windows Update' : 'Update and recovery'}
              </h2>
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={() => {
                  setCheckingUpdate(true);
                  window.setTimeout(() => {
                    setCheckingUpdate(false);
                    setUpdateMsg(`No updates available (${ctx.win8Edition === '8' ? 'Build 9200' : 'Build 9600'}).`);
                    playHardwarePlugChime(ctx.muted);
                  }, 1000);
                }}
                className="px-4 py-2 text-white text-[11px] font-semibold cursor-pointer rounded-none disabled:opacity-60"
                style={{ background: railColor }}
              >
                {checkingUpdate ? 'Checking...' : 'Check now'}
              </button>
              {updateMsg && <div className="p-2.5 bg-emerald-50 border border-emerald-400 text-[11px]">{updateMsg}</div>}
              <div className="p-3 bg-[#F3F3F3] border border-slate-300 text-[11px]">
                <strong>Refresh PC:</strong> Use ChronoDock → Tools → Reset Desktop anytime.
              </div>
            </div>
          )}
        </main>
        </AdaptiveDrawerLayout>
      </div>
    );
  }

  // WORLD 2: CLASSIC DESKTOP CONTROL PANEL (FLAT 0px WIN 8 EXPLORER + FORTRESS DEFENDER)
  const classicItems: Array<{ id: ClassicSection; label: string; node: React.ReactNode }> = [
    { id: 'defender', label: 'Windows Defender', node: <Win8DefenderFortressShieldSvg size={classicViewBy === 'small' ? 20 : 34} status={defRisk ? 'risk' : activeThreats > 0 ? 'warning' : 'protected'} /> },
    { id: 'action-center', label: 'Action Center', node: <Win7ActionCenterFlagSvg size={classicViewBy === 'small' ? 20 : 34} badge={defRisk ? 'error' : activeThreats > 0 ? 'warning' : 'none'} /> },
    { id: 'system', label: 'System & Device Manager', node: <AeroControlIcon kind="deviceManager" size={classicViewBy === 'small' ? 20 : 34} /> },
    { id: 'programs', label: 'Programs and Features', node: <AeroControlIcon kind="programs" size={classicViewBy === 'small' ? 20 : 34} /> },
    { id: 'network', label: 'Network and Sharing', node: <AeroControlIcon kind="networkSharing" size={classicViewBy === 'small' ? 20 : 34} /> },
    { id: 'power', label: 'Power Options', node: <AeroControlIcon kind="powerOptions" size={classicViewBy === 'small' ? 20 : 34} /> },
    { id: 'sound', label: 'Sound & Mouse', node: <AeroControlIcon kind="soundSpeaker" size={classicViewBy === 'small' ? 20 : 34} /> },
    { id: 'users', label: 'User Accounts', node: <AeroControlIcon kind="userAccounts" size={classicViewBy === 'small' ? 20 : 34} /> },
  ];

  const cq = classicSearch.trim().toLowerCase();
  const visibleClassic = cq ? classicItems.filter((i) => i.label.toLowerCase().includes(cq)) : classicItems;

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win8-classic-control-panel"
      className="h-full w-full min-h-0 flex flex-col overflow-hidden bg-white text-slate-900 text-xs select-none rounded-none"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      {/* Flat 0px Win 8 Explorer Bar */}
      <div className="shrink-0 px-3 py-2 bg-[#F3F3F3] border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setClassicSection('home')}
            className="px-2 py-0.5 bg-white border border-slate-300 font-semibold cursor-pointer rounded-none"
          >
            Control Panel
          </button>
          {classicSection !== 'home' && (
            <span className="font-bold truncate" style={{ color: railColor }}>
              ▸ {classicSection}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={classicSearch}
            onChange={(e) => setClassicSearch(e.target.value)}
            placeholder="Search Control Panel"
            className="w-36 px-2 py-0.5 bg-white border border-slate-300 text-[11px] outline-none select-text rounded-none"
          />
          <button
            type="button"
            onClick={() => setArchMode('metro')}
            className="px-3 py-1 text-white text-[11px] font-semibold cursor-pointer rounded-none"
            style={{ background: railColor }}
          >
            {ctx.isFa ? 'تنظیمات مترو (PC Settings) ←' : 'Switch to Metro PC Settings →'}
          </button>
        </div>
      </div>

      <main className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
        {classicSection === 'home' ? (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-base font-normal">Adjust your computer&apos;s settings (Win {ctx.win8Edition})</h2>
              <select
                value={classicViewBy}
                onChange={(e) => setClassicViewBy(e.target.value as typeof classicViewBy)}
                className="px-2 py-0.5 bg-white border border-slate-300 text-[11px] rounded-none"
              >
                <option value="category">Category</option>
                <option value="large">Large icons</option>
                <option value="small">Small icons</option>
              </select>
            </div>
            <div
              className={
                classicViewBy === 'small'
                  ? 'grid grid-cols-2 sm:grid-cols-4 gap-1.5'
                  : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3'
              }
            >
              {visibleClassic.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setClassicSection(item.id)}
                  className={`border border-transparent hover:bg-slate-100 cursor-pointer rounded-none ${
                    classicViewBy === 'small'
                      ? 'px-2 py-1.5 flex items-center gap-2 text-start'
                      : 'p-3 flex flex-col items-center gap-2'
                  }`}
                >
                  {item.node}
                  <span className="font-semibold text-[11px] text-center">{item.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : classicSection === 'defender' ? (
          <LiveDefenderEngine
            variant="win8"
            isFa={ctx.isFa}
            muted={ctx.muted}
            onBack={() => setClassicSection('home')}
          />
        ) : classicSection === 'action-center' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 border border-slate-300 bg-[#F8F8F8]">
              <Win7ActionCenterFlagSvg size={40} badge={defRisk ? 'error' : activeThreats > 0 ? 'warning' : 'none'} />
              <div>
                <div className="font-bold text-sm">Action Center (Windows {ctx.win8Edition})</div>
                <div className="text-[11px] text-slate-600">
                  {defRisk ? 'Real-time Defender protection is OFF.' : 'Security monitoring active.'}
                </div>
              </div>
            </div>
            <button type="button" onClick={() => setClassicSection('defender')} className="px-3 py-1.5 text-white font-semibold cursor-pointer rounded-none" style={{ background: railColor }}>
              Open Windows Defender (Fortress Shield)
            </button>
          </div>
        ) : classicSection === 'system' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="border border-slate-300 p-2 max-h-64 overflow-y-auto space-y-1">
              {hw.categories.map((cat) => (
                <div key={cat.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedCats((p) => ({ ...p, [cat.id]: !p[cat.id] }))}
                    className="w-full text-start font-bold px-1 py-0.5 hover:bg-sky-50 cursor-pointer"
                  >
                    {expandedCats[cat.id] ? '[-]' : '[+]'} {cat.labelEn}
                  </button>
                  {expandedCats[cat.id] &&
                    cat.devices.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDev(d)}
                        className={`w-full text-start ps-5 py-0.5 truncate cursor-pointer ${
                          selectedDev?.id === d.id ? 'text-white' : 'hover:bg-slate-100'
                        }`}
                        style={selectedDev?.id === d.id ? { background: railColor } : undefined}
                      >
                        {d.name}
                      </button>
                    ))}
                </div>
              ))}
            </div>
            <div className="border border-slate-300 p-3 bg-[#F8F8F8] space-y-2 text-[11px]">
              {selectedDev ? (
                <>
                  <div className="font-bold">{selectedDev.name}</div>
                  <div>Vendor: {selectedDev.vendor}</div>
                  <div className="font-mono">Driver: {patched[selectedDev.id] ?? selectedDev.driverVersion}</div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = bumpDriverPatch(patched[selectedDev.id] ?? selectedDev.driverVersion);
                      setPatched((p) => ({ ...p, [selectedDev.id]: next }));
                      playHardwarePlugChime(ctx.muted);
                    }}
                    className="px-3 py-1 text-white font-semibold cursor-pointer rounded-none"
                    style={{ background: railColor }}
                  >
                    Update Driver
                  </button>
                </>
              ) : (
                <div className="text-slate-600">Select a hardware item from Device Manager.</div>
              )}
            </div>
          </div>
        ) : classicSection === 'programs' ? (
          <div className="border border-slate-300 divide-y divide-slate-200">
            {['Windows 8 Store Runtime', 'Hyper-V Management Tools', 'IE10 / IE11 Desktop Engine'].map((name) => {
              const gone = removedProgs.includes(name);
              return (
                <div key={name} className="p-3 flex items-center justify-between gap-2">
                  <span className={gone ? 'line-through text-slate-400' : 'font-semibold'}>{name}</span>
                  <button
                    type="button"
                    disabled={gone}
                    onClick={() => setRemovedProgs((p) => [...p, name])}
                    className="px-2.5 py-1 border border-slate-300 bg-slate-100 cursor-pointer rounded-none disabled:opacity-40"
                  >
                    {gone ? 'Removed' : 'Uninstall'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {classicSection === 'sound' && <VolumeMixerPanel era="8" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />}
            {classicSection === 'power' && (
              <div className="p-3 border border-slate-300 bg-[#F8F8F8] space-y-2 text-[11px]">
                <MetroSwitch label="Energy Saver mode" checked={sys.energySaver} accent={railColor} onToggle={() => updateSys({ energySaver: !sys.energySaver })} />
                <MetroSwitch label="Auto-hide taskbar" checked={sys.taskbarAutoHide} accent={railColor} onToggle={() => updateSys({ taskbarAutoHide: !sys.taskbarAutoHide })} />
                <MetroSwitch label="Snap windows drag-to-edge" checked={sys.snapEnabled} accent={railColor} onToggle={() => updateSys({ snapEnabled: !sys.snapEnabled })} />
                <MetroSwitch label="Aero Shake minimize/restore" checked={sys.aeroShakeEnabled} accent={railColor} onToggle={() => updateSys({ aeroShakeEnabled: !sys.aeroShakeEnabled })} />
              </div>
            )}
            <FolderOptionsPanel era="8" isFa={ctx.isFa} />
            <SystemRestorePanel era="8" isFa={ctx.isFa} muted={ctx.muted} />
          </div>
        )}
      </main>
    </div>
  );
};
