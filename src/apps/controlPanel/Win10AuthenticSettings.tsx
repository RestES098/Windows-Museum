/**
 * Phase 5A-R4: 100% Ground-Up Deepened Windows 10 Settings (All 13 Sections) + Dual Classic Control Panel
 * Wired 100% live to SystemSettingsStore, DeepOsUtilities, and ModernDeepModules!
 * Zero Unicode emojis — crisp Segoe MDL2 thin-stroke SVGs & flat 0-2px geometry!
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { soundEngine } from '../../audio/soundEngine';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { ERA_AVATARS, EraAvatarSvg, saveUserProfile, useUserProfile } from '../../data/eraAvatars';
import {
  bumpDriverPatch,
  resolveEraHardwareProfile,
  type DeviceCategoryId,
  type DeviceNodeItem,
} from '../../data/eraHardwareRegistry';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  useSystemSettings,
  type ColorFilterMode,
  type CursorStyleOption,
  type DesktopIconSizeOption,
  type DnsProfileOption,
  type PowerPlanOption,
  type ResolutionLabel,
  type TaskbarCombineMode,
  type UiScaleOption,
  type WallpaperFitMode,
} from '../../system/systemSettingsStore';
import {
  ClearTypeTunerPanel,
  FolderOptionsPanel,
  RegionClockPanel,
  ScreenSaverStudio,
  SystemRestorePanel,
  VolumeMixerPanel,
} from './DeepOsUtilities';
import { FocusSessionsModule, StartupAppsModule } from './ModernDeepModules';
import {
  Win10Mdl2Icon,
  Win10SecurityShieldSvg,
  type Win10Mdl2IconKind,
} from './ModernSettingsIcons';
import {
  MODERN_SEC_EVENT,
  ModernWindowsSecurity,
  getModernSecStatus,
  loadModernSecState,
} from './ModernWindowsSecurity';

export interface ModernSettingsProps {
  darkMode: boolean;
  setDarkMode: (on: boolean) => void;
  accentColor: string;
  setAccentColor: (hex: string) => void;
  crtEnabled: boolean;
  setCrtEnabled: (on: boolean) => void;
  onTriggerDegauss: () => void;
  nightLight: boolean;
  setNightLight: (on: boolean) => void;
  pointerTrails: boolean;
  setPointerTrails: (on: boolean) => void;
  authenticBoot: boolean;
  setAuthenticBoot: (on: boolean) => void;
  isFa: boolean;
  setLang: (lang: 'fa' | 'en') => void;
  muted: boolean;
  setMuted: (m: boolean) => void;
  soundVolume: number;
  setSoundVolume: (v: number) => void;
  initialSection?: string;
  onModeTitleChange?: (mode: 'settings' | 'pc-settings' | 'control-panel') => void;
}

type Win10CatId =
  | 'home'
  | 'system'
  | 'devices'
  | 'phone'
  | 'network'
  | 'personalization'
  | 'apps'
  | 'accounts'
  | 'time'
  | 'gaming'
  | 'ease'
  | 'search'
  | 'privacy'
  | 'update'
  | 'security';

const WIN10_ACCENTS = [
  '#0078D7', '#0063B1', '#0099BC', '#00B7C3',
  '#107C10', '#498205', '#E81123', '#EA005E',
  '#C239B3', '#744DA9', '#FF8C00', '#5D5A58',
];

const WIN10_APPS = [
  { id: 'edge', name: 'Microsoft Edge', size: '312 MB', ver: '120.0' },
  { id: 'groove', name: 'Groove Music', size: '48 MB', ver: '10.22' },
  { id: 'cortana', name: 'Cortana', size: '74 MB', ver: '4.23' },
  { id: 'paint3d', name: 'Paint 3D', size: '126 MB', ver: '6.23' },
  { id: 'xbox', name: 'Xbox Game Bar', size: '86 MB', ver: '5.82' },
  { id: 'museum', name: 'Windows Museum Core', size: '18 MB', ver: '3.0.0' },
];

const Win10Toggle: React.FC<{
  label: string;
  checked: boolean;
  accent: string;
  onToggle: () => void;
}> = ({ label, checked, accent, onToggle }) => (
  <div className="flex items-center justify-between gap-3 py-1.5">
    <span className="text-[12px]">{label}</span>
    <button type="button" onClick={onToggle} className="flex items-center gap-2 cursor-pointer shrink-0">
      <span
        className="w-10 h-5 rounded-full flex items-center p-0.5 transition-all"
        style={{
          background: checked ? accent : 'transparent',
          border: `1.5px solid ${checked ? accent : '#767676'}`,
          justifyContent: checked ? 'flex-end' : 'flex-start',
        }}
      >
        <span className="w-3.5 h-3.5 rounded-full" style={{ background: checked ? '#FFFFFF' : '#767676' }} />
      </span>
      <span className="text-[11px] w-7 text-start">{checked ? 'On' : 'Off'}</span>
    </button>
  </div>
);

export const Win10AuthenticSettings: React.FC<ModernSettingsProps> = (ctx) => {
  const { settings: sys, update: updateSys, requestResolutionChange, triggerIdleScreensaverTest } = useSystemSettings();

  const mapInit = (s?: string): { mode: 'settings' | 'classic-cp'; cat: Win10CatId } => {
    if (s === 'classic-cp') return { mode: 'classic-cp', cat: 'home' };
    if (s === 'defender' || s === 'security-center') return { mode: 'settings', cat: 'security' };
    if (s === 'device-manager') return { mode: 'settings', cat: 'devices' };
    if (s === 'windows-update') return { mode: 'settings', cat: 'update' };
    if (s === 'network') return { mode: 'settings', cat: 'network' };
    if (s === 'privacy') return { mode: 'settings', cat: 'privacy' };
    if (s === 'system') return { mode: 'settings', cat: 'system' };
    return { mode: 'settings', cat: 'home' };
  };

  const initial = mapInit(ctx.initialSection);
  const [mode, setMode] = useState<'settings' | 'classic-cp'>(initial.mode);
  const [cat, setCat] = useState<Win10CatId>(initial.cat);
  const [sysSub, setSysSub] = useState<
    'display' | 'sound' | 'notifications' | 'focus' | 'power' | 'storage' | 'multitasking' | 'about'
  >('display');
  const [updSub, setUpdSub] = useState<'update' | 'security' | 'recovery'>('update');
  const [appsSub, setAppsSub] = useState<'installed' | 'startup' | 'folder'>('installed');
  const [persSub, setPersSub] = useState<'colors' | 'background' | 'lockscreen' | 'taskbar' | 'fonts'>('colors');
  const [focusAssistMode, setFocusAssistMode] = useState<'off' | 'priority' | 'alarms'>(
    sys.doNotDisturb ? 'priority' : 'off',
  );
  const [safeSearch, setSafeSearch] = useState<'strict' | 'moderate' | 'off'>('moderate');
  const [searchHistoryOn, setSearchHistoryOn] = useState(true);
  const [cleanupFreq, setCleanupFreq] = useState('Every month');
  const [netDiag, setNetDiag] = useState<string | null>(null);
  const [copiedPhoneLink, setCopiedPhoneLink] = useState(false);

  const [query, setQuery] = useState('');
  const [tempGb, setTempGb] = useState(1.84);
  const [cleaning, setCleaning] = useState(false);
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'downloading' | 'installing' | 'done'>('idle');
  const [updatePct, setUpdatePct] = useState(0);
  const [appQuery, setAppQuery] = useState('');
  const [removedApps, setRemovedApps] = useState<string[]>([]);
  const [copiedSpec, setCopiedSpec] = useState(false);
  const [classicViewBy, setClassicViewBy] = useState<'category' | 'large' | 'small'>('category');
  const [classicSearch, setClassicSearch] = useState('');
  const [classicPane, setClassicPane] = useState<'home' | 'devmgr' | 'sound' | 'folder' | 'restore'>('home');
  const [expanded, setExpanded] = useState<Record<DeviceCategoryId, boolean>>({
    computer: true, display: true, sound: true, network: false, storage: false, input: false, system: false,
  });
  const hw = useMemo(() => resolveEraHardwareProfile('10', '98', '8.1'), []);
  const [selectedDev, setSelectedDev] = useState<DeviceNodeItem | null>(
    () => hw.categories[0]?.devices[0] ?? null,
  );
  const [patched, setPatched] = useState<Record<string, string>>({});
  const [secState, setSecState] = useState(() => loadModernSecState());
  const [draftName, setDraftName] = useState('');
  const [draftPc, setDraftPc] = useState('');
  const updTimer = useRef<number | null>(null);

  const profile = useUserProfile();
  const accent = ctx.accentColor || '#0078D7';

  useEffect(() => {
    setDraftName(profile.displayName);
    setDraftPc(profile.computerName);
  }, [profile.displayName, profile.computerName]);

  useEffect(() => {
    const sync = () => setSecState(loadModernSecState());
    window.addEventListener(MODERN_SEC_EVENT, sync);
    return () => {
      window.removeEventListener(MODERN_SEC_EVENT, sync);
      if (updTimer.current) window.clearInterval(updTimer.current);
    };
  }, []);

  useEffect(() => {
    const mapped = mapInit(ctx.initialSection);
    if (ctx.initialSection) {
      setMode(mapped.mode);
      setCat(mapped.cat);
      if (mapped.cat === 'security') setUpdSub('security');
    }
  }, [ctx.initialSection]);

  useEffect(() => {
    ctx.onModeTitleChange?.(mode === 'classic-cp' ? 'control-panel' : 'settings');
  }, [mode, ctx.onModeTitleChange]);

  const categories: Array<{ id: Win10CatId; icon: Win10Mdl2IconKind; en: string; fa: string; sub: string }> = [
    { id: 'system', icon: 'system', en: 'System', fa: 'سیستم', sub: 'Display, sound, focus assist, power, storage' },
    { id: 'devices', icon: 'devices', en: 'Devices', fa: 'دستگاه‌ها', sub: 'Mouse, pointer trails, Device Manager' },
    { id: 'phone', icon: 'phone', en: 'Phone', fa: 'تلفن همراه', sub: 'Mobile Companion deep-link bridge' },
    { id: 'network', icon: 'network', en: 'Network & Internet', fa: 'شبکه و اینترنت', sub: 'Airplane mode, Wi-Fi, metered, DNS' },
    { id: 'personalization', icon: 'personalization', en: 'Personalization', fa: 'شخصی‌سازی', sub: 'Colors, taskbar, screen saver, icons' },
    { id: 'apps', icon: 'apps', en: 'Apps', fa: 'برنامه‌ها', sub: 'Apps, Startup BIOS impact, Folder Options' },
    { id: 'accounts', icon: 'accounts', en: 'Accounts', fa: 'حساب‌های کاربری', sub: 'Your info, computer name, avatars' },
    { id: 'time', icon: 'timeLanguage', en: 'Time & Language', fa: 'زمان و زبان', sub: 'Jalali / Gregorian, 12h/24h, FA / EN' },
    { id: 'gaming', icon: 'gaming', en: 'Gaming', fa: 'بازی (Game Mode)', sub: 'Game Mode, Xbox Game Bar, captures' },
    { id: 'ease', icon: 'easeOfAccess', en: 'Ease of Access', fa: 'دسترسی‌پذیری', sub: 'Color filters, High Contrast, motion' },
    { id: 'search', icon: 'search', en: 'Search', fa: 'جستجو', sub: 'SafeSearch, history, taskbar search' },
    { id: 'privacy', icon: 'privacy', en: 'Privacy', fa: 'حریم خصوصی', sub: 'Location, camera, microphone, telemetry' },
    { id: 'update', icon: 'updateSecurity', en: 'Update & Security', fa: 'به‌روزرسانی و امنیت', sub: 'Windows Update, Security, Restore' },
  ];

  const q = query.trim().toLowerCase();
  const visibleCats = q ? categories.filter((c) => `${c.en} ${c.fa} ${c.sub}`.toLowerCase().includes(q)) : categories;

  const applyAccent = (hex: string) => {
    ctx.setAccentColor(hex);
    document.documentElement.style.setProperty('--win10-accent', hex);
    playSnapPop(ctx.muted);
  };

  const runStorageCleanup = () => {
    if (cleaning || tempGb === 0) return;
    setCleaning(true);
    window.setTimeout(() => {
      setTempGb(0);
      setCleaning(false);
      playHardwarePlugChime(ctx.muted);
      emitOsNotification({
        title: 'Storage Sense',
        body: 'Removed 1.84 GB of temporary files from C:\\.',
        appName: 'Settings',
        iconKind: 'system',
      });
    }, 850);
  };

  const runWindowsUpdate = () => {
    if (updateState === 'checking' || updateState === 'downloading' || updateState === 'installing') return;
    setUpdateState('checking');
    setUpdatePct(0);
    if (updTimer.current) window.clearInterval(updTimer.current);
    window.setTimeout(() => {
      setUpdateState('downloading');
      let p = 10;
      updTimer.current = window.setInterval(() => {
        p = Math.min(100, p + 18);
        setUpdatePct(p);
        if (p >= 100) {
          if (updTimer.current) window.clearInterval(updTimer.current);
          setUpdateState('installing');
          window.setTimeout(() => {
            setUpdateState('done');
            playSnapPop(ctx.muted);
            emitOsNotification({
              title: 'Windows Update',
              body: "Installed KB5048652. You're up to date!",
              appName: 'Windows Update',
              iconKind: 'system',
            });
          }, 600);
        }
      }, 190);
    }, 550);
  };

  const rootBg = ctx.darkMode ? 'bg-[#171717] text-white' : 'bg-white text-[#111111]';
  const sideBg = ctx.darkMode ? 'bg-[#1F1F1F] border-white/10' : 'bg-[#F2F2F2] border-black/10';
  const cardBg = ctx.darkMode ? 'bg-[#242424] border-white/10' : 'bg-[#F9F9F9] border-slate-200';
  const secOverall = getModernSecStatus(secState);

  // DUAL MODE: CLASSIC WINDOWS 10 CONTROL PANEL
  if (mode === 'classic-cp') {
    const items: Array<{ id: typeof classicPane; label: string; icon: Win10Mdl2IconKind }> = [
      { id: 'devmgr', label: 'Device Manager', icon: 'devices' },
      { id: 'sound', label: 'Volume Mixer / Sound', icon: 'sound' },
      { id: 'folder', label: 'File Explorer Options', icon: 'apps' },
      { id: 'restore', label: 'System Restore Points', icon: 'updateSecurity' },
    ];
    const cq = classicSearch.trim().toLowerCase();
    const filtered = cq ? items.filter((i) => i.label.toLowerCase().includes(cq)) : items;

    return (
      <div
        dir={ctx.isFa ? 'rtl' : 'ltr'}
        data-testid="win10-classic-control-panel"
        className="h-full w-full min-h-0 flex flex-col overflow-hidden bg-white text-slate-900 text-xs select-none"
      >
        <div className="shrink-0 px-3 py-2 bg-[#F5F6F7] border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setClassicPane('home')} className="px-2 py-0.5 bg-white border border-slate-300 font-semibold cursor-pointer">
              Control Panel
            </button>
            {classicPane !== 'home' && <span className="font-bold" style={{ color: accent }}>▸ {classicPane}</span>}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={classicSearch}
              onChange={(e) => setClassicSearch(e.target.value)}
              placeholder="Search Control Panel"
              className="w-36 px-2 py-0.5 bg-white border border-slate-300 text-[11px] outline-none select-text"
            />
            <button type="button" onClick={() => setMode('settings')} className="px-3 py-1 text-white font-semibold cursor-pointer" style={{ background: accent }}>
              {ctx.isFa ? 'بازگشت به Settings ←' : 'Switch to Windows 10 Settings →'}
            </button>
          </div>
        </div>
        <main className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {classicPane === 'home' ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="text-base font-semibold text-[#003399]">Adjust your computer&apos;s settings (Win 10 Classic)</h2>
                <select value={classicViewBy} onChange={(e) => setClassicViewBy(e.target.value as typeof classicViewBy)} className="px-2 py-0.5 bg-white border border-slate-300">
                  <option value="category">Category</option>
                  <option value="large">Large icons</option>
                  <option value="small">Small icons</option>
                </select>
              </div>
              <div className={classicViewBy === 'small' ? 'grid grid-cols-2 sm:grid-cols-4 gap-2' : 'grid grid-cols-2 sm:grid-cols-4 gap-3'}>
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setClassicPane(item.id)}
                    className={`border border-transparent hover:border-[#0078D7] hover:bg-sky-50 cursor-pointer ${
                      classicViewBy === 'small' ? 'px-2 py-1.5 flex items-center gap-2 text-start' : 'p-4 flex flex-col items-center gap-2'
                    }`}
                  >
                    <Win10Mdl2Icon kind={item.icon} size={classicViewBy === 'small' ? 18 : 28} color={accent} />
                    <span className="font-semibold text-[11px]">{item.label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : classicPane === 'sound' ? (
            <VolumeMixerPanel era="10" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />
          ) : classicPane === 'folder' ? (
            <FolderOptionsPanel era="10" isFa={ctx.isFa} />
          ) : classicPane === 'restore' ? (
            <SystemRestorePanel era="10" isFa={ctx.isFa} muted={ctx.muted} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-slate-300 p-2 max-h-64 overflow-y-auto space-y-1">
                {hw.categories.map((c) => (
                  <div key={c.id}>
                    <button type="button" onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))} className="w-full text-start font-bold px-1 py-0.5 cursor-pointer">
                      {expanded[c.id] ? '[-]' : '[+]'} {c.labelEn}
                    </button>
                    {expanded[c.id] && c.devices.map((d) => (
                      <button key={d.id} type="button" onClick={() => setSelectedDev(d)} className={`w-full text-start ps-5 py-0.5 truncate cursor-pointer ${selectedDev?.id === d.id ? 'text-white' : ''}`} style={selectedDev?.id === d.id ? { background: accent } : undefined}>
                        {d.name}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              <div className="border border-slate-300 p-3 bg-slate-50 space-y-2">
                {selectedDev ? (
                  <>
                    <div className="font-bold">{selectedDev.name}</div>
                    <div>Vendor: {selectedDev.vendor}</div>
                    <div className="font-mono">Driver: {patched[selectedDev.id] ?? selectedDev.driverVersion}</div>
                    <button type="button" onClick={() => setPatched((p) => ({ ...p, [selectedDev.id]: bumpDriverPatch(p[selectedDev.id] ?? selectedDev.driverVersion) }))} className="px-3 py-1 text-white font-semibold cursor-pointer" style={{ background: accent }}>
                      Update Driver
                    </button>
                  </>
                ) : (
                  <div className="opacity-70">Select a device to inspect.</div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // WIN 10 13-CATEGORY GRID HOME
  if (cat === 'home') {
    return (
      <div
        dir={ctx.isFa ? 'rtl' : 'ltr'}
        data-testid="win10-authentic-settings"
        className={`h-full w-full min-h-0 flex flex-col overflow-hidden text-xs select-none ${
          ctx.darkMode ? 'bg-[#1F1F1F] text-white' : 'bg-white text-[#111111]'
        }`}
        style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", sans-serif', boxShadow: 'none' }}
      >
        <div className="shrink-0 px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="w-28 hidden sm:block" />
          <h2 className="text-xl font-light text-center flex-1">{ctx.isFa ? 'تنظیمات ویندوز ۱۰' : 'Windows Settings'}</h2>
          <button
            type="button"
            onClick={() => setMode('classic-cp')}
            className="px-2.5 py-1 border text-[11px] font-medium cursor-pointer hover:brightness-95"
            style={{ borderColor: accent, color: accent }}
          >
            {ctx.isFa ? 'کنترل پنل کلاسیک ↗' : 'Classic Control Panel ↗'}
          </button>
        </div>

        <div className="shrink-0 px-5 pb-4 flex justify-center">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ctx.isFa ? 'جستجوی تنظیمات...' : 'Find a setting'}
            className={`w-full max-w-sm px-3 py-1.5 border text-[12px] outline-none select-text rounded-[2px] ${
              ctx.darkMode ? 'bg-[#1F1F1F] border-white/25 text-white' : 'bg-white border-slate-400 text-black'
            }`}
          />
        </div>

        <main className="flex-1 min-h-0 overflow-y-auto px-5 pb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl mx-auto">
            {visibleCats.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`p-3.5 flex items-start gap-3 text-start border rounded-[2px] transition-all cursor-pointer ${
                  ctx.darkMode
                    ? 'border-transparent hover:border-white/30 hover:bg-white/[0.06]'
                    : 'border-transparent hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Win10Mdl2Icon kind={c.icon} size={26} color={accent} className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-[12.5px] leading-tight">{ctx.isFa ? c.fa : c.en}</div>
                  <div className="text-[10.5px] opacity-65 mt-0.5 leading-snug">{c.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    );
  }

  // SUBPAGES WITH LEFT RAIL + 3px ACCENT BAR
  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win10-authentic-settings"
      className={`h-full w-full min-h-0 flex overflow-hidden text-xs select-none ${rootBg}`}
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", sans-serif' }}
    >
      <AdaptiveDrawerLayout
        era="10"
        drawerTitle={ctx.isFa ? 'منوی تنظیمات' : 'Settings Menu'}
        sidebarWidthClass="w-[220px]"
        isDark={ctx.darkMode}
        isFa={ctx.isFa}
        className="flex-1 min-h-0"
        sidebar={
      <aside className={`shrink-0 h-full w-full sm:w-[220px] border-e flex flex-col overflow-y-auto ${sideBg}`}>
        <button
          type="button"
          onClick={() => setCat('home')}
          className="px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-semibold hover:bg-black/5 cursor-pointer border-b border-black/10"
        >
          <Win10Mdl2Icon kind="system" size={14} color={accent} />
          <span>{ctx.isFa ? '← خانه' : '← Home'}</span>
        </button>

        {cat === 'system' ? (
          <div className="py-1.5 flex sm:flex-col overflow-x-auto sm:overflow-visible">
            {(
              [
                ['display', 'display', 'Display'],
                ['sound', 'sound', 'Sound'],
                ['notifications', 'search', 'Notifications'],
                ['focus', 'timeLanguage', 'Focus assist'],
                ['power', 'system', 'Power & sleep'],
                ['storage', 'storage', 'Storage'],
                ['multitasking', 'multitasking', 'Multitasking'],
                ['about', 'about', 'About'],
              ] as const
            ).map(([id, icon, label]) => {
              const active = sysSub === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSysSub(id)}
                  className={`relative px-3.5 py-2 flex items-center gap-2.5 text-start cursor-pointer whitespace-nowrap ${active ? 'bg-black/10 font-semibold' : 'hover:bg-black/5'}`}
                >
                  {active && <span className="absolute start-0 top-1.5 bottom-1.5 w-[3px]" style={{ background: accent }} />}
                  <Win10Mdl2Icon kind={icon} size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-1.5 flex sm:flex-col overflow-x-auto sm:overflow-visible">
            {categories.map((c) => {
              const active = cat === c.id || (cat === 'security' && c.id === 'update');
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`relative px-3.5 py-2 flex items-center gap-2.5 text-start cursor-pointer whitespace-nowrap ${active ? 'bg-black/10 font-semibold' : 'hover:bg-black/5'}`}
                >
                  {active && <span className="absolute start-0 top-1.5 bottom-1.5 w-[3px]" style={{ background: accent }} />}
                  <Win10Mdl2Icon kind={c.icon} size={15} color={active ? accent : undefined} />
                  <span className="truncate">{ctx.isFa ? c.fa : c.en}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMode('classic-cp')}
          className="mt-auto px-3.5 py-2 text-start text-[11px] font-medium border-t border-black/10 hover:bg-black/5 cursor-pointer"
          style={{ color: accent }}
        >
          {ctx.isFa ? 'کنترل پنل کلاسیک ↗' : 'Classic Control Panel ↗'}
        </button>
      </aside>
        }
      >

      <main className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
        {/* 1. SYSTEM (8 SUB-TABS) */}
        {cat === 'system' && sysSub === 'display' && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xl font-light">Display</h3>
            <div className={`p-4 border space-y-3 ${cardBg}`}>
              <div>
                <div className="font-semibold">Brightness: {sys.brightness}%</div>
                <input type="range" min={40} max={120} value={sys.brightness} onChange={(e) => updateSys({ brightness: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} />
              </div>
              <Win10Toggle label={ctx.isFa ? 'نور شب (Night light)' : 'Night light'} checked={ctx.nightLight || sys.nightLightEnabled} accent={accent} onToggle={() => { const next = !(ctx.nightLight || sys.nightLightEnabled); ctx.setNightLight(next); updateSys({ nightLightEnabled: next }); }} />
              <div>
                <div className="text-[11px] font-semibold">Night light strength (Kelvin warmth): {sys.nightLightStrength}%</div>
                <input type="range" min={15} max={85} value={sys.nightLightStrength} onChange={(e) => updateSys({ nightLightStrength: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="font-semibold">Scale and layout:</span>
                  <select value={sys.uiScale} onChange={(e) => updateSys({ uiScale: Number(e.target.value) as UiScaleOption })} className={`w-full px-2 py-1 border ${cardBg}`}>
                    <option value={90}>90%</option><option value={100}>100% (Recommended)</option><option value={110}>110%</option><option value={125}>125%</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold">Display resolution:</span>
                  <select value={sys.resolutionLabel} onChange={(e) => requestResolutionChange(e.target.value as ResolutionLabel)} className={`w-full px-2 py-1 border ${cardBg}`}>
                    {['800x600', '1024x768', '1280x1024', '1366x768', '1920x1080', '2560x1440'].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => ctx.setCrtEnabled(!ctx.crtEnabled)} className={`px-3 py-1 border cursor-pointer ${cardBg}`}>CRT: {ctx.crtEnabled ? 'ON' : 'OFF'}</button>
                <button type="button" onClick={ctx.onTriggerDegauss} className={`px-3 py-1 border cursor-pointer ${cardBg}`}>DEGAUSS Monitor</button>
              </div>
            </div>
            <ClearTypeTunerPanel era="10" isFa={ctx.isFa} />
          </div>
        )}

        {cat === 'system' && sysSub === 'sound' && (
          <div className="space-y-3 max-w-2xl">
            <h3 className="text-xl font-light">Sound</h3>
            <VolumeMixerPanel era="10" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />
            <button type="button" onClick={() => { soundEngine.unlock(); soundEngine.syncVolume(); soundEngine.playStartupChime('10'); }} className="px-3.5 py-1.5 text-white font-semibold cursor-pointer" style={{ background: accent }}>
              Play Windows 10 Startup Chime
            </button>
          </div>
        )}

        {cat === 'system' && sysSub === 'notifications' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Notifications & actions</h3>
            <div className={`p-4 border space-y-2 ${cardBg}`}>
              <Win10Toggle label={ctx.isFa ? 'مزاحم نشوید (Do Not Disturb — بی‌صدا کردن اعلان‌ها)' : 'Do Not Disturb (Silence all OS toasts)'} checked={sys.doNotDisturb} accent={accent} onToggle={() => updateSys({ doNotDisturb: !sys.doNotDisturb })} />
              <Win10Toggle label="System notification sounds" checked={sys.systemSoundsEnabled} accent={accent} onToggle={() => updateSys({ systemSoundsEnabled: !sys.systemSoundsEnabled })} />
            </div>
          </div>
        )}

        {cat === 'system' && sysSub === 'focus' && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xl font-light">Focus assist</h3>
            <div className={`p-4 border space-y-2 ${cardBg}`}>
              {(
                [
                  ['off', 'Off', 'Get all notifications from your apps and contacts.'],
                  ['priority', 'Priority only', 'See only selected notifications (silences standard OS toasts).'],
                  ['alarms', 'Alarms only', 'Hide all notifications except alarms.'],
                ] as const
              ).map(([id, title, desc]) => (
                <label key={id} className="flex items-start gap-2.5 cursor-pointer py-1">
                  <input
                    type="radio"
                    name="w10-focus-assist"
                    checked={focusAssistMode === id}
                    onChange={() => {
                      setFocusAssistMode(id);
                      updateSys({ doNotDisturb: id !== 'off' });
                    }}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-semibold">{title}</div>
                    <div className="text-[10.5px] opacity-70">{desc}</div>
                  </div>
                </label>
              ))}
            </div>
            <FocusSessionsModule era="win10" darkMode={ctx.darkMode} accentColor={accent} isFa={ctx.isFa} muted={ctx.muted} />
          </div>
        )}

        {cat === 'system' && sysSub === 'power' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Power & sleep</h3>
            <div className={`p-4 border space-y-3 ${cardBg}`}>
              <label className="block space-y-1">
                <span className="font-semibold">Power plan:</span>
                <select value={sys.powerPlan} onChange={(e) => updateSys({ powerPlan: e.target.value as PowerPlanOption })} className={`w-full px-2 py-1 border ${cardBg}`}>
                  <option value="saver">Power saver</option>
                  <option value="balanced">Balanced (Recommended)</option>
                  <option value="high">High performance</option>
                  <option value="ultimate">Ultimate Performance</option>
                </select>
              </label>
              <Win10Toggle label="Energy saver (dims display by 12%)" checked={sys.energySaver} accent={accent} onToggle={() => updateSys({ energySaver: !sys.energySaver })} />
              <label className="block space-y-1">
                <span className="font-semibold">Screen timeout:</span>
                <select value={sys.screenTimeoutMin} onChange={(e) => updateSys({ screenTimeoutMin: Number(e.target.value) as 5 | 15 | 30 | 0 })} className={`w-full px-2 py-1 border ${cardBg}`}>
                  <option value={5}>5 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={0}>Never</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {cat === 'system' && sysSub === 'storage' && (
          <div className="space-y-4 max-w-lg">
            <h3 className="text-xl font-light">Storage Sense (C:\)</h3>
            <div className={`p-4 border space-y-3 ${cardBg}`}>
              <div className="h-3 w-full flex overflow-hidden bg-slate-300/40">
                <div className="h-full" style={{ width: '32%', background: accent }} />
                <div className="bg-[#107C10] h-full" style={{ width: '24%' }} />
                <div className="bg-[#FF8C00] h-full transition-all" style={{ width: tempGb > 0 ? '14%' : '0%' }} />
              </div>
              <div className="flex flex-wrap gap-4 text-[11px]">
                <span>System: <strong>32.4 GB</strong></span>
                <span>Apps: <strong>24.1 GB</strong></span>
                <span>Temp files: <strong>{tempGb.toFixed(2)} GB</strong></span>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-[11px]">Run Storage Sense:</span>
                <select value={cleanupFreq} onChange={(e) => setCleanupFreq(e.target.value)} className={`px-2 py-1 border ${cardBg}`}>
                  <option>Every day</option><option>Every week</option><option>Every month</option><option>During low free disk space</option>
                </select>
              </label>
              <button type="button" disabled={cleaning || tempGb === 0} onClick={runStorageCleanup} className="px-3 py-1.5 text-white font-semibold cursor-pointer disabled:opacity-50" style={{ background: accent }}>
                {cleaning ? 'Cleaning temporary files...' : tempGb === 0 ? 'Temporary files cleaned' : 'Remove temporary files (1.84 GB)'}
              </button>
            </div>
          </div>
        )}

        {cat === 'system' && sysSub === 'multitasking' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Multitasking</h3>
            <div className={`p-4 border space-y-1.5 ${cardBg}`}>
              <Win10Toggle label="Snap windows (drag to screen edges)" checked={sys.snapEnabled} accent={accent} onToggle={() => updateSys({ snapEnabled: !sys.snapEnabled })} />
              <Win10Toggle label="Title bar window shake (Aero Shake)" checked={sys.aeroShakeEnabled} accent={accent} onToggle={() => updateSys({ aeroShakeEnabled: !sys.aeroShakeEnabled })} />
              <Win10Toggle label="Use Peek to preview the desktop" checked={sys.aeroPeekEnabled} accent={accent} onToggle={() => updateSys({ aeroPeekEnabled: !sys.aeroPeekEnabled })} />
              <Win10Toggle label="Authentic boot animation" checked={ctx.authenticBoot} accent={accent} onToggle={() => ctx.setAuthenticBoot(!ctx.authenticBoot)} />
            </div>
          </div>
        )}

        {cat === 'system' && sysSub === 'about' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">About</h3>
            <div className={`p-4 border space-y-1 font-mono text-[11px] ${cardBg}`}>
              <div>Device name: {profile.computerName}</div>
              <div>Edition: {hw.osTitleEn}</div>
              <div>Build: {hw.build}</div>
              <div>Processor: {hw.cpu}</div>
              <div>RAM: {hw.ram}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${profile.computerName} | ${hw.osTitleEn} | ${hw.cpu} | ${hw.ram}`).catch(() => undefined);
                  setCopiedSpec(true);
                  window.setTimeout(() => setCopiedSpec(false), 1600);
                }}
                className="px-3 py-1.5 text-white font-semibold cursor-pointer"
                style={{ background: accent }}
              >
                {copiedSpec ? 'Copied!' : 'Copy specs'}
              </button>
              <button type="button" onClick={() => setCat('devices')} className={`px-3 py-1.5 border cursor-pointer ${cardBg}`}>Device Manager</button>
              <button type="button" onClick={() => { setCat('update'); setUpdSub('recovery'); }} className={`px-3 py-1.5 border cursor-pointer ${cardBg}`}>System Restore Points</button>
            </div>
          </div>
        )}

        {/* 2. DEVICES */}
        {cat === 'devices' && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xl font-light">Devices & Mouse</h3>
            <div className={`p-4 border space-y-2.5 ${cardBg}`}>
              <Win10Toggle label="Swap primary and secondary mouse buttons" checked={sys.mouseSwapButtons} accent={accent} onToggle={() => updateSys({ mouseSwapButtons: !sys.mouseSwapButtons })} />
              <Win10Toggle label={ctx.isFa ? 'ردپای اشاره‌گر ماوس' : 'Mouse pointer trails'} checked={ctx.pointerTrails} accent={accent} onToggle={() => ctx.setPointerTrails(!ctx.pointerTrails)} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] font-semibold">Cursor speed: {sys.cursorSpeed}/10</span>
                  <input type="range" min={1} max={10} value={sys.cursorSpeed} onChange={(e) => updateSys({ cursorSpeed: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold">Double-click speed: {sys.doubleClickMs}ms</span>
                  <input type="range" min={250} max={700} step={25} value={sys.doubleClickMs} onChange={(e) => updateSys({ doubleClickMs: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} />
                </label>
              </div>
              <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className={`px-2 py-1 border ${cardBg}`}>
                <option value="default">Cursor: Default</option><option value="large">Large</option><option value="dark">Dark</option><option value="inverted">Inverted</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className={`p-2 border max-h-56 overflow-y-auto space-y-1 ${cardBg}`}>
                {hw.categories.map((c) => (
                  <div key={c.id}>
                    <button type="button" onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))} className="w-full text-start font-bold px-1 py-0.5 cursor-pointer">{expanded[c.id] ? '[-]' : '[+]'} {c.labelEn}</button>
                    {expanded[c.id] && c.devices.map((d) => (
                      <button key={d.id} type="button" onClick={() => setSelectedDev(d)} className={`w-full text-start ps-5 py-0.5 truncate cursor-pointer ${selectedDev?.id === d.id ? 'text-white' : ''}`} style={selectedDev?.id === d.id ? { background: accent } : undefined}>{d.name}</button>
                    ))}
                  </div>
                ))}
              </div>
              <div className={`p-3 border space-y-1.5 ${cardBg}`}>
                {selectedDev ? (
                  <>
                    <div className="font-bold">{selectedDev.name}</div>
                    <div>Vendor: {selectedDev.vendor}</div>
                    <div className="font-mono">Driver: {patched[selectedDev.id] ?? selectedDev.driverVersion}</div>
                    <button type="button" onClick={() => setPatched((p) => ({ ...p, [selectedDev.id]: bumpDriverPatch(p[selectedDev.id] ?? selectedDev.driverVersion) }))} className="px-3 py-1 text-white font-semibold cursor-pointer" style={{ background: accent }}>Update Driver</button>
                  </>
                ) : (
                  <div className="opacity-70">Select a hardware node to inspect drivers.</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. PHONE */}
        {cat === 'phone' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Your Phone & Mobile Companion</h3>
            <div className={`p-4 border space-y-3 ${cardBg}`}>
              <div className="font-bold">Windows Museum Mobile Companion Bridge</div>
              <p className="text-[11px] opacity-80">Open this era directly on iOS Safari, Android Chrome, Samsung Internet, or Firefox Mobile with touch controls and sound audition.</p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}/?era=10&lang=${ctx.isFa ? 'fa' : 'en'}`).catch(() => undefined);
                  setCopiedPhoneLink(true);
                  window.setTimeout(() => setCopiedPhoneLink(false), 1800);
                }}
                className="px-3.5 py-1.5 text-white font-semibold cursor-pointer"
                style={{ background: accent }}
              >
                {copiedPhoneLink ? 'Deep-link copied!' : 'Copy Mobile Companion Link'}
              </button>
            </div>
          </div>
        )}

        {/* 4. NETWORK & INTERNET */}
        {cat === 'network' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Network & Internet</h3>
            <div className={`p-4 border space-y-2.5 ${cardBg}`}>
              <Win10Toggle label={ctx.isFa ? 'حالت پرواز (آفلاین مرورگر / Dino)' : 'Airplane mode (Sets browser offline)'} checked={sys.airplaneMode} accent={accent} onToggle={() => updateSys({ airplaneMode: !sys.airplaneMode, wifiEnabled: sys.airplaneMode })} />
              <Win10Toggle label="Wi-Fi" checked={sys.wifiEnabled && !sys.airplaneMode} accent={accent} onToggle={() => updateSys({ wifiEnabled: !sys.wifiEnabled, airplaneMode: false })} />
              <Win10Toggle label="Metered connection" checked={sys.meteredConnection} accent={accent} onToggle={() => updateSys({ meteredConnection: !sys.meteredConnection })} />
              <label className="block space-y-1">
                <span className="font-semibold">DNS Profile:</span>
                <select value={sys.dnsProfile} onChange={(e) => updateSys({ dnsProfile: e.target.value as DnsProfileOption })} className={`w-full px-2 py-1 border ${cardBg}`}>
                  <option value="auto">Automatic (DHCP)</option>
                  <option value="1.1.1.1">Cloudflare (1.1.1.1)</option>
                  <option value="8.8.8.8">Google DNS (8.8.8.8)</option>
                  <option value="local">Local Museum Loopback</option>
                </select>
              </label>
              <div className="p-2.5 border border-current/15 bg-black/5 text-[10.5px] grid grid-cols-2 gap-1.5 font-mono">
                <span>DNS: {sys.dnsProfile}</span>
                <span>Wi-Fi: {sys.wifiEnabled && !sys.airplaneMode ? 'ON' : 'OFF'}</span>
                <span>Airplane: {sys.airplaneMode ? 'ON' : 'OFF'}</span>
                <span>Metered: {sys.meteredConnection ? 'YES' : 'NO'}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNetDiag(
                    sys.airplaneMode
                      ? `Offline: Airplane mode ON · Wi-Fi OFF · DNS: ${sys.dnsProfile}`
                      : `Healthy · DNS: ${sys.dnsProfile} · Wi-Fi: ${sys.wifiEnabled ? 'ON' : 'OFF'} · Metered: ${sys.meteredConnection ? 'YES' : 'NO'}`,
                  );
                  playHardwarePlugChime(ctx.muted);
                }}
                className="px-3 py-1.5 text-white font-semibold cursor-pointer"
                style={{ background: accent }}
              >
                Network Troubleshooter
              </button>
              {netDiag && <div className="text-[11px] font-semibold text-emerald-500">{netDiag}</div>}
            </div>
          </div>
        )}

        {/* 5. PERSONALIZATION (5 SUB-TABS) */}
        {cat === 'personalization' && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xl font-light">Personalization</h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['colors', 'Colors'],
                  ['background', 'Background & Icons'],
                  ['lockscreen', 'Screen Saver'],
                  ['taskbar', 'Taskbar'],
                  ['fonts', 'Fonts / ClearType'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPersSub(id)}
                  className={`px-3 py-1 border text-[11px] font-semibold cursor-pointer ${persSub === id ? 'text-white' : cardBg}`}
                  style={persSub === id ? { background: accent, borderColor: accent } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>

            {persSub === 'colors' && (
              <div className={`p-4 border space-y-3 ${cardBg}`}>
                <div className="flex gap-2">
                  <button type="button" onClick={() => ctx.setDarkMode(false)} className={`px-4 py-1.5 border cursor-pointer ${!ctx.darkMode ? 'font-bold ring-2' : ''}`} style={{ borderColor: accent }}>Light</button>
                  <button type="button" onClick={() => ctx.setDarkMode(true)} className={`px-4 py-1.5 border cursor-pointer ${ctx.darkMode ? 'font-bold ring-2' : ''}`} style={{ borderColor: accent }}>Dark</button>
                </div>
                <div className="grid grid-cols-6 gap-2 max-w-xs">
                  {WIN10_ACCENTS.map((hex) => (
                    <button key={hex} type="button" onClick={() => applyAccent(hex)} className={`h-9 border-2 cursor-pointer ${accent.toLowerCase() === hex.toLowerCase() ? 'border-white ring-2 ring-black' : 'border-transparent'}`} style={{ background: hex }} />
                  ))}
                </div>
              </div>
            )}
            {persSub === 'background' && (
              <div className={`p-4 border space-y-3 ${cardBg}`}>
                <label className="block space-y-1">
                  <span className="font-semibold">Choose a fit:</span>
                  <select value={sys.wallpaperFit} onChange={(e) => updateSys({ wallpaperFit: e.target.value as WallpaperFitMode })} className={`px-2 py-1 border ${cardBg}`}>
                    <option value="fill">Fill</option><option value="fit">Fit</option><option value="stretch">Stretch</option><option value="tile">Tile</option><option value="center">Center</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showThisPc} onChange={(e) => updateSys({ showThisPc: e.target.checked })} /> This PC</label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showRecycleBin} onChange={(e) => updateSys({ showRecycleBin: e.target.checked })} /> Recycle Bin</label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showControlPanelIcon} onChange={(e) => updateSys({ showControlPanelIcon: e.target.checked })} /> Control Panel</label>
                  <select value={sys.desktopIconSize} onChange={(e) => updateSys({ desktopIconSize: e.target.value as DesktopIconSizeOption })} className={`px-2 py-1 border ${cardBg}`}>
                    <option value="small">Icons: Small</option><option value="medium">Medium</option><option value="large">Large</option>
                  </select>
                </div>
              </div>
            )}
            {persSub === 'lockscreen' && (
              <div className="space-y-2">
                <ScreenSaverStudio era="10" isFa={ctx.isFa} />
                <button
                  type="button"
                  data-testid="screensaver-test-idle-10"
                  onClick={triggerIdleScreensaverTest}
                  className={`px-3 py-1 border text-[11px] font-semibold cursor-pointer ${cardBg}`}
                >
                  {ctx.isFa ? 'تست خودکار (۵ ثانیه)' : 'Test Auto-Idle (5s)'}
                </button>
              </div>
            )}
            {persSub === 'fonts' && <ClearTypeTunerPanel era="10" isFa={ctx.isFa} />}
            {persSub === 'taskbar' && (
              <div className={`p-4 border space-y-2 ${cardBg}`}>
                <Win10Toggle label="Automatically hide the taskbar" checked={sys.taskbarAutoHide} accent={accent} onToggle={() => updateSys({ taskbarAutoHide: !sys.taskbarAutoHide })} />
                <Win10Toggle label="Use small taskbar buttons" checked={sys.taskbarSmallButtons} accent={accent} onToggle={() => updateSys({ taskbarSmallButtons: !sys.taskbarSmallButtons })} />
                <Win10Toggle label="Show seconds in taskbar clock" checked={sys.clockShowSeconds} accent={accent} onToggle={() => updateSys({ clockShowSeconds: !sys.clockShowSeconds })} />
                <label className="block space-y-1">
                  <span className="font-semibold">Combine taskbar buttons:</span>
                  <select value={sys.taskbarCombineMode} onChange={(e) => updateSys({ taskbarCombineMode: e.target.value as TaskbarCombineMode })} className={`px-2 py-1 border ${cardBg}`}>
                    <option value="always">Always, hide labels</option><option value="whenFull">When taskbar is full</option><option value="never">Never</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        )}

        {/* 6. APPS (INSTALLED, STARTUP BIOS IMPACT & FOLDER OPTIONS) */}
        {cat === 'apps' && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xl font-light">Apps</h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['installed', 'Apps & features'],
                  ['startup', 'Startup Apps'],
                  ['folder', 'Folder Options (VFS)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAppsSub(id)}
                  className={`px-3 py-1 border text-[11px] font-semibold cursor-pointer ${appsSub === id ? 'text-white' : cardBg}`}
                  style={appsSub === id ? { background: accent, borderColor: accent } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>
            {appsSub === 'installed' && (
              <div className="space-y-2.5">
                <input type="text" value={appQuery} onChange={(e) => setAppQuery(e.target.value)} placeholder="Search this list" className={`w-full px-3 py-1.5 border select-text ${cardBg}`} />
                <div className={`border divide-y ${cardBg}`}>
                  {WIN10_APPS.filter((a) => a.name.toLowerCase().includes(appQuery.toLowerCase())).map((a) => {
                    const gone = removedApps.includes(a.id);
                    return (
                      <div key={a.id} className="p-3 flex items-center justify-between gap-2">
                        <div>
                          <div className={`font-semibold ${gone ? 'line-through opacity-45' : ''}`}>{a.name}</div>
                          <div className="text-[10px] opacity-65">{a.ver} · {a.size}</div>
                        </div>
                        <button type="button" disabled={gone} onClick={() => setRemovedApps((p) => [...p, a.id])} className={`px-2.5 py-1 border cursor-pointer disabled:opacity-40 ${cardBg}`}>
                          {gone ? 'Removed' : 'Uninstall'}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {removedApps.length > 0 && <button type="button" onClick={() => setRemovedApps([])} className="px-3 py-1 text-white cursor-pointer" style={{ background: accent }}>Restore Defaults</button>}
              </div>
            )}
            {appsSub === 'startup' && <StartupAppsModule era="win10" darkMode={ctx.darkMode} accentColor={accent} isFa={ctx.isFa} muted={ctx.muted} />}
            {appsSub === 'folder' && <FolderOptionsPanel era="10" isFa={ctx.isFa} />}
          </div>
        )}

        {/* 7. ACCOUNTS */}
        {cat === 'accounts' && (
          <div className="space-y-4 max-w-md">
            <h3 className="text-xl font-light">Your info</h3>
            <div className="flex items-center gap-3">
              <EraAvatarSvg era="10" avatarId={profile.eraAvatars['10']} displayName={profile.displayName} size={56} />
              <div className="space-y-1.5 flex-1">
                <input type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} className={`w-full px-2 py-1 border select-text ${cardBg}`} placeholder="Display Name" />
                <input type="text" value={draftPc} onChange={(e) => setDraftPc(e.target.value)} className={`w-full px-2 py-1 border font-mono select-text ${cardBg}`} placeholder="Computer Name" />
                <button type="button" onClick={() => { saveUserProfile({ displayName: draftName, computerName: draftPc }); playSnapPop(ctx.muted); }} className="px-3 py-1 text-white font-semibold cursor-pointer" style={{ background: accent }}>Save</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {ERA_AVATARS['10'].map((av) => (
                <button key={av.id} type="button" onClick={() => saveUserProfile({ eraAvatars: { ...profile.eraAvatars, '10': av.id } })} className={`p-1.5 border cursor-pointer ${profile.eraAvatars['10'] === av.id ? 'ring-2' : ''}`}>
                  <EraAvatarSvg era="10" avatarId={av.id} displayName={profile.displayName} size={34} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 8. TIME & LANGUAGE (LIVE JALALI / GREGORIAN) */}
        {cat === 'time' && (
          <div className="space-y-3 max-w-xl">
            <h3 className="text-xl font-light">Time & Language</h3>
            <RegionClockPanel era="10" isFa={ctx.isFa} setLang={ctx.setLang} />
          </div>
        )}

        {/* 9. GAMING */}
        {cat === 'gaming' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Gaming</h3>
            <div className={`p-4 border space-y-2 ${cardBg}`}>
              <Win10Toggle label="Game Mode" checked={sys.gameMode} accent={accent} onToggle={() => updateSys({ gameMode: !sys.gameMode })} />
              <div className="text-[11px] opacity-75">Xbox Game Bar · Captures ready · {sys.gameMode ? 'Background updates paused for gaming.' : 'Standard scheduling active.'}</div>
            </div>
          </div>
        )}

        {/* 10. EASE OF ACCESS */}
        {cat === 'ease' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Ease of Access</h3>
            <div className={`p-4 border space-y-2.5 ${cardBg}`}>
              <label className="block space-y-1">
                <span className="font-semibold">Color filters:</span>
                <select value={sys.colorFilter} onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })} className={`w-full px-2 py-1 border ${cardBg}`}>
                  <option value="none">Off (Normal)</option><option value="grayscale">Grayscale</option><option value="inverted">Inverted</option><option value="sepia">Warm Sepia</option>
                </select>
              </label>
              <Win10Toggle label="High contrast mode" checked={sys.highContrast} accent={accent} onToggle={() => updateSys({ highContrast: !sys.highContrast })} />
              <Win10Toggle label="Show animations (off = Reduced Motion)" checked={!sys.reducedMotion} accent={accent} onToggle={() => updateSys({ reducedMotion: !sys.reducedMotion })} />
              <Win10Toggle label="Mono audio" checked={sys.monoAudio} accent={accent} onToggle={() => updateSys({ monoAudio: !sys.monoAudio })} />
            </div>
          </div>
        )}

        {/* 11. SEARCH */}
        {cat === 'search' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Search</h3>
            <div className={`p-4 border space-y-2.5 ${cardBg}`}>
              <div className="font-semibold">SafeSearch</div>
              <div className="flex gap-2">
                {(['strict', 'moderate', 'off'] as const).map((lvl) => (
                  <button key={lvl} type="button" onClick={() => setSafeSearch(lvl)} className={`px-3 py-1 border capitalize cursor-pointer ${safeSearch === lvl ? 'text-white' : cardBg}`} style={safeSearch === lvl ? { background: accent, borderColor: accent } : undefined}>
                    {lvl}
                  </button>
                ))}
              </div>
              <Win10Toggle label="Search history on this device" checked={searchHistoryOn} accent={accent} onToggle={() => setSearchHistoryOn((v) => !v)} />
              <Win10Toggle label="Show search box on taskbar" checked={sys.taskbarShowSearch} accent={accent} onToggle={() => updateSys({ taskbarShowSearch: !sys.taskbarShowSearch })} />
            </div>
          </div>
        )}

        {/* 12. PRIVACY */}
        {cat === 'privacy' && (
          <div className="space-y-3 max-w-lg">
            <h3 className="text-xl font-light">Privacy</h3>
            <div className={`p-4 border space-y-1.5 ${cardBg}`}>
              <Win10Toggle label="Location service" checked={sys.privacyLocation} accent={accent} onToggle={() => updateSys({ privacyLocation: !sys.privacyLocation })} />
              <Win10Toggle label="Camera access" checked={sys.privacyCamera} accent={accent} onToggle={() => updateSys({ privacyCamera: !sys.privacyCamera })} />
              <Win10Toggle label="Microphone access" checked={sys.privacyMic} accent={accent} onToggle={() => updateSys({ privacyMic: !sys.privacyMic })} />
              <Win10Toggle label="Optional diagnostic data" checked={sys.privacyDiagnostics} accent={accent} onToggle={() => updateSys({ privacyDiagnostics: !sys.privacyDiagnostics })} />
            </div>
          </div>
        )}

        {/* 13. UPDATE & SECURITY (UPDATE, SECURITY, RECOVERY) */}
        {(cat === 'update' || cat === 'security') && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xl font-light">Update & Security</h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['update', 'Windows Update'],
                  ['security', 'Windows Security'],
                  ['recovery', 'Recovery (Restore Points)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setCat('update'); setUpdSub(id); }}
                  className={`px-3 py-1 border text-[11px] font-semibold cursor-pointer ${(cat === 'security' ? 'security' : updSub) === id ? 'text-white' : cardBg}`}
                  style={(cat === 'security' ? 'security' : updSub) === id ? { background: accent, borderColor: accent } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>

            {cat !== 'security' && updSub === 'update' && (
              <div className="space-y-3">
                <div className={`p-4 border space-y-2.5 ${cardBg}`}>
                  <div className="font-bold">Windows Update</div>
                  {sys.meteredConnection && updateState === 'idle' && (
                    <div
                      data-testid="win10-metered-pause-banner"
                      className="p-2.5 border border-amber-500/50 bg-amber-500/15 text-[11px] flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>
                        {ctx.isFa
                          ? 'به‌روزرسانی‌ها روی اتصال محدود (Metered) متوقف شده‌اند.'
                          : 'Updates are paused on a metered connection.'}
                      </span>
                      <button
                        type="button"
                        onClick={runWindowsUpdate}
                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer text-[10.5px]"
                      >
                        {ctx.isFa ? 'دانلود به هر حال' : 'Download anyway'}
                      </button>
                    </div>
                  )}
                  <div className="text-[11px] opacity-80">
                    {updateState === 'idle' && !sys.meteredConnection && '2026-12 Cumulative Update for Windows 10 (KB5048652) ready to check.'}
                    {updateState === 'idle' && sys.meteredConnection && 'KB5048652 queued — waiting for unmetered connection or manual override.'}
                    {updateState === 'checking' && 'Checking for updates...'}
                    {updateState === 'downloading' && `Downloading KB5048652... ${updatePct}%`}
                    {updateState === 'installing' && 'Installing update...'}
                    {updateState === 'done' && "You're up to date (KB5048652 installed)."}
                  </div>
                  {updateState === 'downloading' && (
                    <div className="h-1.5 bg-slate-300/40 overflow-hidden"><div className="h-full" style={{ width: `${updatePct}%`, background: accent }} /></div>
                  )}
                  <button
                    type="button"
                    disabled={sys.meteredConnection && updateState === 'idle'}
                    onClick={runWindowsUpdate}
                    className="px-4 py-1.5 text-white font-semibold cursor-pointer disabled:opacity-45"
                    style={{ background: accent }}
                  >
                    Check for updates
                  </button>
                </div>
                <button type="button" onClick={() => setUpdSub('security')} className={`w-full p-3.5 border flex items-center justify-between gap-3 cursor-pointer ${cardBg}`}>
                  <div className="flex items-center gap-3">
                    <Win10SecurityShieldSvg size={34} status={secOverall} />
                    <div className="text-start">
                      <div className="font-bold">Open Windows Security</div>
                      <div className="text-[10.5px] opacity-75">3-Profile Firewall, Virus Protection & Core Isolation</div>
                    </div>
                  </div>
                  <span style={{ color: accent }} className="font-bold">→</span>
                </button>
              </div>
            )}

            {(cat === 'security' || updSub === 'security') && (
              <ModernWindowsSecurity
                era="win10"
                darkMode={ctx.darkMode}
                accentColor={accent}
                isFa={ctx.isFa}
                muted={ctx.muted}
                onBack={() => { setCat('update'); setUpdSub('update'); }}
              />
            )}

            {cat !== 'security' && updSub === 'recovery' && (
              <SystemRestorePanel era="10" isFa={ctx.isFa} muted={ctx.muted} />
            )}
          </div>
        )}
      </main>
      </AdaptiveDrawerLayout>
    </div>
  );
};
