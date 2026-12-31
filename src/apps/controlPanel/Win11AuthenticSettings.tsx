/**
 * Phase 5A-R4: 100% Ground-Up Deepened Windows 11 Fluent 2 Mica Settings (All 12 Sections) + Dual Classic Control Panel
 * Wired 100% live to SystemSettingsStore, useSecurityHealth('11'), DeepOsUtilities & ModernDeepModules!
 * Zero Unicode emojis — colorful layered Fluent 2 3D SVGs, Bento Home Dashboard, Expander accordions!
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
  useSecurityHealth,
  useSystemSettings,
  type ColorFilterMode,
  type CursorStyleOption,
  type DesktopIconSizeOption,
  type DnsProfileOption,
  type PowerPlanOption,
  type ResolutionLabel,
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
  Win11FluentIcon,
  Win11SecurityShieldSvg,
  Win11ThemePreviewSvg,
  type Win11FluentIconKind,
  type Win11ThemeId,
} from './ModernSettingsIcons';
import { ModernWindowsSecurity } from './ModernWindowsSecurity';
import type { ModernSettingsProps } from './Win10AuthenticSettings';

type Win11Section =
  | 'home'
  | 'system'
  | 'devices'
  | 'network'
  | 'personalization'
  | 'apps'
  | 'accounts'
  | 'time'
  | 'gaming'
  | 'accessibility'
  | 'security'
  | 'update';

const WIN11_THEMES: Array<{ id: Win11ThemeId; label: string; dark: boolean; accent: string }> = [
  { id: 'light', label: 'Windows (Light)', dark: false, accent: '#0067C0' },
  { id: 'dark', label: 'Windows (Dark)', dark: true, accent: '#4CC2FF' },
  { id: 'glow', label: 'Glow', dark: true, accent: '#C084FC' },
  { id: 'motion', label: 'Captured Motion', dark: false, accent: '#0D9488' },
  { id: 'sunrise', label: 'Sunrise', dark: false, accent: '#EA580C' },
  { id: 'flow', label: 'Flow', dark: true, accent: '#06B6D4' },
];

const WIN11_ACCENTS = ['#0067C0', '#4CC2FF', '#744DA9', '#0099BC', '#107C10', '#EA580C', '#E11D48', '#475569'];

const BATTERY_24H = [96, 94, 92, 89, 86, 82, 79, 77, 81, 88, 93, 91, 88, 84, 80, 76, 72, 68, 74, 82, 89, 94, 92, 88];

const FluentToggle: React.FC<{
  checked: boolean;
  accent: string;
  onToggle: () => void;
  ariaLabel: string;
}> = ({ checked, accent, onToggle, ariaLabel }) => (
  <button
    type="button"
    aria-label={ariaLabel}
    onClick={onToggle}
    className="flex items-center gap-2 cursor-pointer shrink-0"
  >
    <span className="text-[11px] opacity-80">{checked ? 'On' : 'Off'}</span>
    <span
      className="w-10 h-5 rounded-full flex items-center p-0.5 transition-all"
      style={{
        background: checked ? accent : 'transparent',
        border: `1.5px solid ${checked ? accent : '#8A8A8A'}`,
        justifyContent: checked ? 'flex-end' : 'flex-start',
      }}
    >
      <span className="w-3.5 h-3.5 rounded-full" style={{ background: checked ? '#FFFFFF' : '#767676' }} />
    </span>
  </button>
);

const FluentExpander: React.FC<{
  icon: Win11FluentIconKind;
  title: string;
  subtitle: string;
  darkMode: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ icon, title, subtitle, darkMode, defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  const cls = darkMode ? 'bg-[#2B2B2B] border-white/[0.08]' : 'bg-white border-black/[0.07]';
  return (
    <div className={`rounded-xl border overflow-hidden shadow-xs ${cls}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start cursor-pointer hover:bg-black/[0.03]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Win11FluentIcon kind={icon} size={20} className="shrink-0" />
          <div className="min-w-0">
            <div className="font-semibold text-[12.5px]">{title}</div>
            <div className="text-[10.5px] opacity-65 truncate">{subtitle}</div>
          </div>
        </div>
        <span className="text-xs opacity-60 shrink-0">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="px-4 pb-3.5 pt-2.5 border-t border-black/[0.07] space-y-2.5 text-[11.5px]">{children}</div>}
    </div>
  );
};

export const Win11AuthenticSettings: React.FC<ModernSettingsProps> = (ctx) => {
  const { settings: sys, update: updateSys, requestResolutionChange, triggerIdleScreensaverTest } = useSystemSettings();
  const secHealth = useSecurityHealth('11');

  const mapInit = (s?: string): { mode: 'settings' | 'classic-cp'; sec: Win11Section } => {
    if (s === 'classic-cp') return { mode: 'classic-cp', sec: 'home' };
    if (s === 'defender' || s === 'security-center') return { mode: 'settings', sec: 'security' };
    if (s === 'device-manager') return { mode: 'settings', sec: 'devices' };
    if (s === 'windows-update') return { mode: 'settings', sec: 'update' };
    if (s === 'network') return { mode: 'settings', sec: 'network' };
    if (s === 'privacy') return { mode: 'settings', sec: 'security' };
    if (s === 'system') return { mode: 'settings', sec: 'system' };
    return { mode: 'settings', sec: 'home' };
  };

  const initial = mapInit(ctx.initialSection);
  const [mode, setMode] = useState<'settings' | 'classic-cp'>(initial.mode);
  const [section, setSection] = useState<Win11Section>(initial.sec);
  const [search, setSearch] = useState('');
  const [activeTheme, setActiveTheme] = useState<Win11ThemeId>(ctx.darkMode ? 'dark' : 'light');
  const [tempGb, setTempGb] = useState(2.16);
  const [cleaning, setCleaning] = useState(false);
  const [updState, setUpdState] = useState<'idle' | 'checking' | 'downloading' | 'done'>('idle');
  const [updPct, setUpdPct] = useState(0);
  const [pauseUpdates, setPauseUpdates] = useState(false);
  const [activeHours, setActiveHours] = useState('08:00 – 22:00');
  const [netDiag, setNetDiag] = useState<string | null>(null);
  const [appsTab, setAppsTab] = useState<'installed' | 'startup' | 'folder'>('installed');
  const [copiedSpec, setCopiedSpec] = useState(false);
  const [classicPane, setClassicPane] = useState<'home' | 'devmgr' | 'sound' | 'folder' | 'restore'>('home');
  const [classicViewBy, setClassicViewBy] = useState<'category' | 'large' | 'small'>('category');
  const [expanded, setExpanded] = useState<Record<DeviceCategoryId, boolean>>({
    computer: true, display: true, sound: true, network: false, storage: false, input: false, system: false,
  });
  const hw = useMemo(() => resolveEraHardwareProfile('11', '98', '8.1'), []);
  const [selectedDev, setSelectedDev] = useState<DeviceNodeItem | null>(
    () => hw.categories[0]?.devices[0] ?? null,
  );
  const [patched, setPatched] = useState<Record<string, string>>({});
  const [draftName, setDraftName] = useState('');
  const [draftPc, setDraftPc] = useState('');
  const updTimer = useRef<number | null>(null);

  const profile = useUserProfile();
  const rawAccent = ctx.accentColor || '#0067C0';
  const accent = ctx.darkMode && rawAccent.toLowerCase() === '#0067c0' ? '#60CDFF' : rawAccent;
  const accentBtnFg = accent.toLowerCase() === '#60cdff' ? '#001A33' : '#FFFFFF';
  const displayProfileName =
    profile.displayName?.trim() || (ctx.isFa ? 'مسافر زمان' : 'Time Traveler');
  const totalDeviceCount = useMemo(() => hw.categories.reduce((acc, c) => acc + c.devices.length, 0), [hw]);

  useEffect(() => {
    setDraftName(profile.displayName);
    setDraftPc(profile.computerName);
  }, [profile.displayName, profile.computerName]);

  useEffect(() => {
    return () => {
      if (updTimer.current) window.clearInterval(updTimer.current);
    };
  }, []);

  useEffect(() => {
    const mapped = mapInit(ctx.initialSection);
    if (ctx.initialSection) {
      setMode(mapped.mode);
      setSection(mapped.sec);
    }
  }, [ctx.initialSection]);

  useEffect(() => {
    ctx.onModeTitleChange?.(mode === 'classic-cp' ? 'control-panel' : 'settings');
  }, [mode, ctx.onModeTitleChange]);

  const applyTheme = (t: (typeof WIN11_THEMES)[number]) => {
    setActiveTheme(t.id);
    ctx.setDarkMode(t.dark);
    ctx.setAccentColor(t.accent);
    document.documentElement.style.setProperty('--win11-accent', t.accent);
    playSnapPop(ctx.muted);
  };

  const applyAccent = (hex: string) => {
    ctx.setAccentColor(hex);
    document.documentElement.style.setProperty('--win11-accent', hex);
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
        title: 'Storage Sense (Windows 11)',
        body: 'Cleaned 2.16 GB of temporary files from C:\\.',
        appName: 'Settings',
        iconKind: 'system',
      });
    }, 850);
  };

  const runUpdate = () => {
    if (updState === 'checking' || updState === 'downloading') return;
    setUpdState('checking');
    setUpdPct(0);
    window.setTimeout(() => {
      setUpdState('downloading');
      let p = 12;
      if (updTimer.current) window.clearInterval(updTimer.current);
      updTimer.current = window.setInterval(() => {
        p = Math.min(100, p + 18);
        setUpdPct(p);
        if (p >= 100) {
          if (updTimer.current) window.clearInterval(updTimer.current);
          setUpdState('done');
          playSnapPop(ctx.muted);
          emitOsNotification({
            title: 'Windows Update (25H2)',
            body: "Installed KB5071940. You're up to date!",
            appName: 'Windows Update',
            iconKind: 'system',
          });
        }
      }, 190);
    }, 550);
  };

  const navItems: Array<{ id: Win11Section; icon: Win11FluentIconKind; en: string; fa: string }> = [
    { id: 'home', icon: 'home', en: 'Home', fa: 'خانه (Bento)' },
    { id: 'system', icon: 'system', en: 'System', fa: 'سیستم' },
    { id: 'devices', icon: 'bluetoothDevices', en: 'Bluetooth & devices', fa: 'بلوتوث و دستگاه‌ها' },
    { id: 'network', icon: 'network', en: 'Network & internet', fa: 'شبکه و اینترنت' },
    { id: 'personalization', icon: 'personalization', en: 'Personalization', fa: 'شخصی‌سازی و تم' },
    { id: 'apps', icon: 'apps', en: 'Apps', fa: 'برنامه‌ها' },
    { id: 'accounts', icon: 'accounts', en: 'Accounts', fa: 'حساب‌ها' },
    { id: 'time', icon: 'timeLanguage', en: 'Time & language', fa: 'زمان و زبان' },
    { id: 'gaming', icon: 'gaming', en: 'Gaming', fa: 'بازی' },
    { id: 'accessibility', icon: 'accessibility', en: 'Accessibility', fa: 'دسترسی‌پذیری' },
    { id: 'security', icon: 'privacySecurity', en: 'Privacy & security', fa: 'حریم خصوصی و امنیت' },
    { id: 'update', icon: 'windowsUpdate', en: 'Windows Update', fa: 'به‌روزرسانی ویندوز' },
  ];

  const q = search.trim().toLowerCase();
  const visibleNav = q ? navItems.filter((n) => `${n.en} ${n.fa}`.toLowerCase().includes(q)) : navItems;
  const shieldStatus: 'ok' | 'warning' | 'alert' =
    secHealth.status === 'critical' ? 'alert' : secHealth.status === 'warning' ? 'warning' : 'ok';

  const shellBg = ctx.darkMode ? 'bg-[#202020] text-slate-100' : 'bg-[#F3F3F3] text-slate-900';
  const cardBg = ctx.darkMode ? 'bg-[#2B2B2B] border-white/[0.08]' : 'bg-white border-black/[0.06]';

  // DUAL MODE: WIN 11 CLASSIC CONTROL PANEL
  if (mode === 'classic-cp') {
    return (
      <div dir={ctx.isFa ? 'rtl' : 'ltr'} data-testid="win11-classic-control-panel" className="h-full w-full min-h-0 flex flex-col overflow-hidden bg-white text-slate-900 text-xs select-none">
        <div className="shrink-0 px-3 py-2 bg-[#F5F6F7] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setClassicPane('home')} className="px-2.5 py-1 rounded-md bg-white border border-slate-300 font-semibold cursor-pointer">Control Panel</button>
            {classicPane !== 'home' && <span className="font-bold text-[#0067C0]">▸ {classicPane}</span>}
          </div>
          <button type="button" onClick={() => setMode('settings')} className="px-3 py-1 rounded-md text-white font-semibold cursor-pointer" style={{ background: accent }}>
            {ctx.isFa ? 'بازگشت به Settings ←' : 'Switch to Windows 11 Settings →'}
          </button>
        </div>
        <main className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {classicPane === 'home' ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="text-base font-semibold">Adjust your computer&apos;s settings (Win 11 Classic)</h2>
                <select value={classicViewBy} onChange={(e) => setClassicViewBy(e.target.value as typeof classicViewBy)} className="px-2 py-0.5 border border-slate-300 rounded-md">
                  <option value="category">Category</option><option value="large">Large icons</option><option value="small">Small icons</option>
                </select>
              </div>
              <div className={classicViewBy === 'small' ? 'grid grid-cols-2 sm:grid-cols-4 gap-2' : 'grid grid-cols-2 sm:grid-cols-4 gap-3'}>
                {(
                  [
                    ['devmgr', 'bluetoothDevices', 'Device Manager'],
                    ['sound', 'sound', 'Volume Mixer'],
                    ['folder', 'apps', 'Folder Options'],
                    ['restore', 'windowsUpdate', 'System Restore'],
                  ] as const
                ).map(([id, icon, label]) => (
                  <button key={id} type="button" onClick={() => setClassicPane(id)} className="p-3 rounded-lg border border-slate-200 hover:bg-sky-50 flex items-center gap-2.5 cursor-pointer">
                    <Win11FluentIcon kind={icon} size={classicViewBy === 'small' ? 18 : 26} />
                    <span className="font-semibold text-[11px]">{label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : classicPane === 'sound' ? (
            <VolumeMixerPanel era="11" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />
          ) : classicPane === 'folder' ? (
            <FolderOptionsPanel era="11" isFa={ctx.isFa} />
          ) : classicPane === 'restore' ? (
            <SystemRestorePanel era="11" isFa={ctx.isFa} muted={ctx.muted} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-slate-200 rounded-lg p-2 max-h-64 overflow-y-auto space-y-1">
                {hw.categories.map((c) => (
                  <div key={c.id}>
                    <button type="button" onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))} className="w-full text-start font-bold px-1 py-0.5 cursor-pointer">{expanded[c.id] ? '[-]' : '[+]'} {c.labelEn}</button>
                    {expanded[c.id] && c.devices.map((d) => (
                      <button key={d.id} type="button" onClick={() => setSelectedDev(d)} className={`w-full text-start ps-5 py-0.5 rounded truncate cursor-pointer ${selectedDev?.id === d.id ? 'text-white' : ''}`} style={selectedDev?.id === d.id ? { background: accent } : undefined}>{d.name}</button>
                    ))}
                  </div>
                ))}
              </div>
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2">
                {selectedDev ? (
                  <>
                    <div className="font-bold">{selectedDev.name}</div>
                    <div>Vendor: {selectedDev.vendor}</div>
                    <div className="font-mono">Driver: {patched[selectedDev.id] ?? selectedDev.driverVersion}</div>
                    <button type="button" onClick={() => setPatched((p) => ({ ...p, [selectedDev.id]: bumpDriverPatch(p[selectedDev.id] ?? selectedDev.driverVersion) }))} className="px-3 py-1 rounded-md text-white font-semibold cursor-pointer" style={{ background: accent }}>Update Driver</button>
                  </>
                ) : (
                  <div className="opacity-70">Select a hardware device.</div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win11-authentic-settings"
      className={`h-full w-full min-h-0 flex overflow-hidden text-xs select-none ${shellBg}`}
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Variable", "Segoe UI", sans-serif' }}
    >
      <AdaptiveDrawerLayout
        era="11"
        drawerTitle={ctx.isFa ? 'بخش‌های تنظیمات' : 'Settings'}
        sidebarWidthClass="w-[236px]"
        isDark={ctx.darkMode}
        isFa={ctx.isFa}
        className="flex-1 min-h-0"
        sidebar={
      <aside
        className={`shrink-0 h-full w-full sm:w-[236px] p-3 flex flex-col gap-2.5 border-e overflow-y-auto ${
          ctx.darkMode ? 'bg-[#1C1C1C]/90 border-white/[0.08]' : 'bg-[#EAEAEA]/85 border-black/[0.06]'
        }`}
      >
        <button type="button" onClick={() => setSection('accounts')} className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-black/5 text-start cursor-pointer">
          <EraAvatarSvg era="11" avatarId={profile.eraAvatars['11']} displayName={displayProfileName} size={38} />
          <div className="min-w-0">
            <div className="font-bold text-[12.5px] truncate">{displayProfileName}</div>
            <div className="text-[10px] opacity-65 truncate">
              {ctx.isFa ? 'حساب محلی · نسخه کلکسیونی' : 'Local Account · Collector\'s Edition'}
            </div>
          </div>
        </button>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={ctx.isFa ? 'جستجوی تنظیمات...' : 'Find a setting'}
          className={`w-full px-3 py-1.5 rounded-md border text-[11.5px] outline-none select-text ${
            ctx.darkMode ? 'bg-[#2B2B2B] border-white/15 text-white' : 'bg-white border-black/15 text-black'
          }`}
        />

        <nav className="flex sm:flex-col gap-0.5 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0">
          {visibleNav.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`relative px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-start whitespace-nowrap cursor-pointer transition-colors ${
                  active ? (ctx.darkMode ? 'bg-white/[0.09] font-semibold' : 'bg-black/[0.06] font-semibold') : 'hover:bg-black/[0.04]'
                }`}
              >
                {active && <span className="absolute start-0 top-2.5 bottom-2.5 w-[3px] rounded-full" style={{ background: accent }} />}
                <Win11FluentIcon kind={item.icon} size={18} className="shrink-0" />
                <span className="truncate">{ctx.isFa ? item.fa : item.en}</span>
              </button>
            );
          })}
        </nav>

        <button type="button" onClick={() => setMode('classic-cp')} className="mt-auto px-2.5 py-2 rounded-lg flex items-center gap-2 text-[11px] font-medium hover:bg-black/5 cursor-pointer">
          <Win11FluentIcon kind="classicCP" size={16} />
          <span>{ctx.isFa ? 'کنترل پنل کلاسیک ↗' : 'Classic Control Panel ↗'}</span>
        </button>
      </aside>
        }
      >

      <main className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
        {/* 1. LIVE BENTO HOME DASHBOARD */}
        {section === 'home' && (
          <div className="space-y-4 max-w-4xl">
            <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
              <div className="flex items-center gap-3">
                <Win11FluentIcon kind="system" size={38} />
                <div>
                  <h2 className="text-base font-bold">{profile.computerName}</h2>
                  <div className="text-[11px] opacity-70">Windows 11 Pro · Version 25H2 ({hw.build})</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px]">
                <button type="button" onClick={() => setSection('network')} className="flex items-center gap-1.5 hover:underline cursor-pointer">
                  <Win11FluentIcon kind="network" size={16} />
                  <span>{sys.airplaneMode ? 'Airplane Mode' : 'Connected'}</span>
                </button>
                <button type="button" onClick={() => setSection('update')} className="flex items-center gap-1.5 hover:underline cursor-pointer">
                  <Win11FluentIcon kind="windowsUpdate" size={16} />
                  <span>{updState === 'done' ? 'Up to date' : 'Check updates'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Card 1: Personalize 6 Live Theme Cards */}
              <div className={`p-4 rounded-xl border space-y-2.5 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[13px]">Personalize your device</span>
                  <button type="button" onClick={() => ctx.setDarkMode(!ctx.darkMode)} className="px-2 py-0.5 rounded-md text-[10px] border cursor-pointer">{ctx.darkMode ? 'Dark' : 'Light'}</button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {WIN11_THEMES.map((t) => (
                    <button key={t.id} type="button" onClick={() => applyTheme(t)} className={`h-12 rounded-md overflow-hidden border-2 cursor-pointer ${activeTheme === t.id ? 'scale-[1.03]' : 'border-transparent'}`} style={activeTheme === t.id ? { borderColor: accent } : undefined} title={t.label}>
                      <Win11ThemePreviewSvg theme={t.id} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Card 2: Focus Session Mini-Card */}
              <div className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 ${cardBg}`}>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[13px]">Focus Sessions (Pomodoro)</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${sys.doNotDisturb ? '' : 'bg-slate-400/20'}`}
                      style={sys.doNotDisturb ? { background: accent, color: accentBtnFg } : undefined}
                    >
                      {sys.doNotDisturb ? 'DND ON' : 'Ready'}
                    </span>
                  </div>
                  <div className="text-[11px] opacity-70 mt-1">
                    Silence distracting OS notifications and launch a 25-minute focus sprint.
                  </div>
                </div>
                <button type="button" onClick={() => setSection('system')} className="px-3 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer self-start" style={{ background: accent, color: accentBtnFg }}>
                  Open Focus Timer →
                </button>
              </div>

              {/* Card 3: Recommended Settings */}
              <div className={`p-4 rounded-xl border space-y-1.5 ${cardBg}`}>
                <div className="font-bold text-[13px]">Recommended settings</div>
                {(
                  [
                    ['personalization', 'personalization', `Taskbar alignment (${sys.taskbarAlignment})`],
                    ['system', 'display', 'Display & Night Light Kelvin'],
                    ['accessibility', 'accessibility', `Color filters (${sys.colorFilter})`],
                    ['system', 'windowsUpdate', 'System Restore Points'],
                  ] as const
                ).map(([sec, icon, label]) => (
                  <button key={label} type="button" onClick={() => setSection(sec)} className="w-full p-1.5 rounded-lg hover:bg-black/[0.04] flex items-center justify-between cursor-pointer">
                    <span className="flex items-center gap-2"><Win11FluentIcon kind={icon} size={16} />{label}</span>
                    <span className="opacity-50">→</span>
                  </button>
                ))}
              </div>

              {/* Card 4: Bluetooth & Devices Quick Controls */}
              <div className={`p-4 rounded-xl border space-y-2 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[13px]">Bluetooth & devices</span>
                  <span className="text-[10px] font-mono opacity-65">{totalDeviceCount} devices</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Mouse pointer trails</span>
                  <FluentToggle checked={ctx.pointerTrails} accent={accent} ariaLabel="Pointer trails" onToggle={() => ctx.setPointerTrails(!ctx.pointerTrails)} />
                </div>
                <div className="flex items-center justify-between">
                  <span>Airplane mode</span>
                  <FluentToggle checked={sys.airplaneMode} accent={accent} ariaLabel="Airplane mode" onToggle={() => updateSys({ airplaneMode: !sys.airplaneMode, wifiEnabled: sys.airplaneMode })} />
                </div>
              </div>

              {/* Card 5: Live Windows Security 3D Shield */}
              <button type="button" onClick={() => setSection('security')} className={`p-4 rounded-xl border flex items-center gap-3 text-start cursor-pointer hover:brightness-[0.98] ${cardBg}`}>
                <Win11SecurityShieldSvg size={42} status={shieldStatus} />
                <div className="min-w-0">
                  <div className="font-bold text-[13px]">Windows Security</div>
                  <div className="text-[11px] opacity-75">{ctx.isFa ? secHealth.summaryFa : secHealth.summaryEn}</div>
                </div>
              </button>

              {/* Card 6: Storage & Classic Control Panel */}
              <div className={`p-4 rounded-xl border space-y-2.5 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[13px]">Storage & Classic CP</span>
                  <button type="button" onClick={() => setMode('classic-cp')} className="text-[11px] underline cursor-pointer" style={{ color: accent }}>Open Classic CP</button>
                </div>
                <div className="h-2.5 rounded-full bg-slate-300/40 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: tempGb > 0 ? '64%' : '56%', background: accent }} />
                </div>
                <div className="text-[11px] opacity-75">Temp files: <strong>{tempGb.toFixed(2)} GB</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* 2. SYSTEM (9 FLUENT 2 EXPANDERS) */}
        {section === 'system' && (
          <div className="space-y-3 max-w-3xl">
            <h2 className="text-xl font-semibold">System</h2>
            <FluentExpander icon="display" title="Display" subtitle={`Brightness ${sys.brightness}% · ${sys.resolutionLabel} · Scale ${sys.uiScale}%`} darkMode={ctx.darkMode} defaultOpen>
              <div>
                <div className="font-semibold">Brightness: {sys.brightness}%</div>
                <input type="range" min={40} max={120} value={sys.brightness} onChange={(e) => updateSys({ brightness: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} />
              </div>
              <div className="flex items-center justify-between"><span>Night light</span><FluentToggle checked={ctx.nightLight || sys.nightLightEnabled} accent={accent} ariaLabel="Night light" onToggle={() => { const next = !(ctx.nightLight || sys.nightLightEnabled); ctx.setNightLight(next); updateSys({ nightLightEnabled: next }); }} /></div>
              <div>
                <div className="font-semibold">Night light Kelvin warmth: {sys.nightLightStrength}%</div>
                <input type="range" min={15} max={85} value={sys.nightLightStrength} onChange={(e) => updateSys({ nightLightStrength: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select value={sys.uiScale} onChange={(e) => updateSys({ uiScale: Number(e.target.value) as UiScaleOption })} className={`px-2 py-1 rounded-md border ${cardBg}`}>
                  <option value={90}>Scale: 90%</option><option value={100}>100%</option><option value={110}>110%</option><option value={125}>125%</option>
                </select>
                <select value={sys.resolutionLabel} onChange={(e) => requestResolutionChange(e.target.value as ResolutionLabel)} className={`px-2 py-1 rounded-md border ${cardBg}`}>
                  {['800x600', '1024x768', '1280x1024', '1366x768', '1920x1080', '2560x1440'].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => ctx.setCrtEnabled(!ctx.crtEnabled)} className="px-3 py-1 rounded-md border cursor-pointer">CRT: {ctx.crtEnabled ? 'ON' : 'OFF'}</button>
                <button type="button" onClick={ctx.onTriggerDegauss} className="px-3 py-1 rounded-md border cursor-pointer">DEGAUSS</button>
              </div>
              <ClearTypeTunerPanel era="11" isFa={ctx.isFa} />
            </FluentExpander>

            <FluentExpander icon="sound" title="Sound" subtitle="Per-app Volume Mixer, Mono, Spatial & Win 11 chime" darkMode={ctx.darkMode}>
              <VolumeMixerPanel era="11" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />
              <button type="button" onClick={() => { soundEngine.unlock(); soundEngine.syncVolume(); soundEngine.playStartupChime('11'); }} className="px-3 py-1 rounded-md text-white font-semibold cursor-pointer" style={{ background: accent }}>Play Win 11 Chime</button>
            </FluentExpander>

            <FluentExpander icon="timeLanguage" title="Focus (Pomodoro Sessions)" subtitle="Live timer, auto Do Not Disturb & daily goals" darkMode={ctx.darkMode} defaultOpen>
              <FocusSessionsModule era="win11" darkMode={ctx.darkMode} accentColor={accent} isFa={ctx.isFa} muted={ctx.muted} />
            </FluentExpander>

            <FluentExpander icon="home" title="Notifications" subtitle={sys.doNotDisturb ? 'Do Not Disturb is ON' : 'All notifications enabled'} darkMode={ctx.darkMode}>
              <div className="flex items-center justify-between"><span>Do not disturb</span><FluentToggle checked={sys.doNotDisturb} accent={accent} ariaLabel="DND" onToggle={() => updateSys({ doNotDisturb: !sys.doNotDisturb })} /></div>
              <div className="flex items-center justify-between"><span>Allow notification sounds</span><FluentToggle checked={sys.systemSoundsEnabled} accent={accent} ariaLabel="Sounds" onToggle={() => updateSys({ systemSoundsEnabled: !sys.systemSoundsEnabled })} /></div>
            </FluentExpander>

            <FluentExpander icon="system" title="Power & battery" subtitle={`Plan: ${sys.powerPlan} · Energy Saver: ${sys.energySaver ? 'ON' : 'OFF'}`} darkMode={ctx.darkMode}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select value={sys.powerPlan} onChange={(e) => updateSys({ powerPlan: e.target.value as PowerPlanOption })} className={`px-2 py-1 rounded-md border ${cardBg}`}>
                  <option value="saver">Best power efficiency</option><option value="balanced">Balanced</option><option value="high">Best performance</option><option value="ultimate">Ultimate Performance</option>
                </select>
                <select value={sys.screenTimeoutMin} onChange={(e) => updateSys({ screenTimeoutMin: Number(e.target.value) as 5 | 15 | 30 | 0 })} className={`px-2 py-1 rounded-md border ${cardBg}`}>
                  <option value={5}>Sleep after 5 min</option><option value={15}>15 min</option><option value={30}>30 min</option><option value={0}>Never</option>
                </select>
              </div>
              <div className="flex items-center justify-between"><span>Energy saver (dims screen by 12%)</span><FluentToggle checked={sys.energySaver} accent={accent} ariaLabel="Energy saver" onToggle={() => updateSys({ energySaver: !sys.energySaver })} /></div>
              {/* Crisp SVG 24-Hour Battery Usage Bar Chart */}
              <div className="pt-1">
                <div className="text-[10.5px] font-semibold opacity-75 mb-1">Battery level (Last 24 hours)</div>
                <svg viewBox="0 0 240 52" className="w-full h-14 bg-black/5 rounded-md p-1" aria-hidden="true">
                  {BATTERY_24H.map((val, i) => (
                    <rect key={i} x={i * 10 + 1} y={48 - (val / 100) * 42} width="7" height={(val / 100) * 42} rx="1.5" fill={val > 75 ? '#10B981' : '#F59E0B'} />
                  ))}
                </svg>
              </div>
            </FluentExpander>

            <FluentExpander icon="multitasking" title="Multitasking" subtitle="Snap windows, Snap Layouts, Aero Shake & Peek" darkMode={ctx.darkMode}>
              <div className="flex items-center justify-between"><span>Snap windows</span><FluentToggle checked={sys.snapEnabled} accent={accent} ariaLabel="Snap" onToggle={() => updateSys({ snapEnabled: !sys.snapEnabled })} /></div>
              <div className="flex items-center justify-between"><span>Show snap layouts on maximize hover</span><FluentToggle checked={sys.snapLayoutsEnabled} accent={accent} ariaLabel="Snap layouts" onToggle={() => updateSys({ snapLayoutsEnabled: !sys.snapLayoutsEnabled })} /></div>
              <div className="flex items-center justify-between"><span>Title bar window shake (Aero Shake)</span><FluentToggle checked={sys.aeroShakeEnabled} accent={accent} ariaLabel="Aero shake" onToggle={() => updateSys({ aeroShakeEnabled: !sys.aeroShakeEnabled })} /></div>
              <div className="flex items-center justify-between"><span>Aero Peek desktop preview</span><FluentToggle checked={sys.aeroPeekEnabled} accent={accent} ariaLabel="Aero peek" onToggle={() => updateSys({ aeroPeekEnabled: !sys.aeroPeekEnabled })} /></div>
              <div className="flex items-center justify-between"><span>Authentic boot animation</span><FluentToggle checked={ctx.authenticBoot} accent={accent} ariaLabel="Authentic boot" onToggle={() => ctx.setAuthenticBoot(!ctx.authenticBoot)} /></div>
            </FluentExpander>

            <FluentExpander icon="storage" title="Storage" subtitle={`Storage Sense · Temp files: ${tempGb.toFixed(2)} GB`} darkMode={ctx.darkMode}>
              <div className="h-2.5 rounded-full bg-slate-300/40 overflow-hidden"><div className="h-full rounded-full" style={{ width: tempGb > 0 ? '64%' : '54%', background: accent }} /></div>
              <button type="button" disabled={cleaning || tempGb === 0} onClick={runStorageCleanup} className="px-3 py-1.5 rounded-md font-semibold cursor-pointer disabled:opacity-50" style={{ background: accent, color: accentBtnFg }}>
                {cleaning ? 'Cleaning...' : tempGb === 0 ? 'Temporary files cleaned' : 'Clean temporary files (2.16 GB)'}
              </button>
            </FluentExpander>

            <FluentExpander icon="windowsUpdate" title="Recovery (System Restore Points)" subtitle="Create, manage & roll back real snapshots" darkMode={ctx.darkMode}>
              <SystemRestorePanel era="11" isFa={ctx.isFa} muted={ctx.muted} />
            </FluentExpander>

            <FluentExpander icon="about" title="About" subtitle={`${profile.computerName} · Windows 11 Pro 25H2`} darkMode={ctx.darkMode}>
              <div className="font-mono text-[11px] space-y-0.5">
                <div>CPU: {hw.cpu}</div><div>RAM: {hw.ram}</div><div>GPU: {hw.gpu}</div><div>Build: {hw.build}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${profile.computerName} | ${hw.osTitleEn} | ${hw.cpu} | ${hw.ram}`).catch(() => undefined);
                  setCopiedSpec(true);
                  window.setTimeout(() => setCopiedSpec(false), 1600);
                }}
                className="px-3 py-1 rounded-md text-white font-semibold cursor-pointer"
                style={{ background: accent }}
              >
                {copiedSpec ? 'Copied!' : 'Copy specs'}
              </button>
            </FluentExpander>
          </div>
        )}

        {/* 3. BLUETOOTH & DEVICES */}
        {section === 'devices' && (
          <div className="space-y-3 max-w-3xl">
            <h2 className="text-xl font-semibold">Bluetooth & devices</h2>
            <div className={`p-4 rounded-xl border space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between"><span>Swap primary and secondary buttons</span><FluentToggle checked={sys.mouseSwapButtons} accent={accent} ariaLabel="Swap" onToggle={() => updateSys({ mouseSwapButtons: !sys.mouseSwapButtons })} /></div>
              <div className="flex items-center justify-between"><span>Mouse pointer trails</span><FluentToggle checked={ctx.pointerTrails} accent={accent} ariaLabel="Pointer trails" onToggle={() => ctx.setPointerTrails(!ctx.pointerTrails)} /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block"><span className="text-[11px] font-semibold">Pointer speed: {sys.cursorSpeed}/10</span><input type="range" min={1} max={10} value={sys.cursorSpeed} onChange={(e) => updateSys({ cursorSpeed: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} /></label>
                <label className="block"><span className="text-[11px] font-semibold">Double-click speed: {sys.doubleClickMs}ms</span><input type="range" min={250} max={700} step={25} value={sys.doubleClickMs} onChange={(e) => updateSys({ doubleClickMs: Number(e.target.value) })} className="w-full" style={{ accentColor: accent }} /></label>
              </div>
              <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className={`px-2 py-1 rounded-md border ${cardBg}`}>
                <option value="default">Cursor: Default</option><option value="large">Large</option><option value="dark">Dark</option><option value="inverted">Inverted</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className={`p-2.5 rounded-xl border max-h-60 overflow-y-auto space-y-1 ${cardBg}`}>
                {hw.categories.map((c) => (
                  <div key={c.id}>
                    <button type="button" onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))} className="w-full text-start font-bold px-1 py-0.5 cursor-pointer">{expanded[c.id] ? '[-]' : '[+]'} {c.labelEn}</button>
                    {expanded[c.id] && c.devices.map((d) => (
                      <button key={d.id} type="button" onClick={() => setSelectedDev(d)} className={`w-full text-start ps-5 py-0.5 rounded truncate cursor-pointer ${selectedDev?.id === d.id ? 'text-white' : ''}`} style={selectedDev?.id === d.id ? { background: accent } : undefined}>{d.name}</button>
                    ))}
                  </div>
                ))}
              </div>
              <div className={`p-3 rounded-xl border space-y-2 ${cardBg}`}>
                {selectedDev ? (
                  <>
                    <div className="font-bold">{selectedDev.name}</div>
                    <div>Vendor: {selectedDev.vendor}</div>
                    <div className="font-mono">Driver: {patched[selectedDev.id] ?? selectedDev.driverVersion}</div>
                    <button type="button" onClick={() => setPatched((p) => ({ ...p, [selectedDev.id]: bumpDriverPatch(p[selectedDev.id] ?? selectedDev.driverVersion) }))} className="px-3 py-1 rounded-md text-white font-semibold cursor-pointer" style={{ background: accent }}>Update driver</button>
                  </>
                ) : (
                  <div className="opacity-70">Select a device to inspect.</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. NETWORK & INTERNET */}
        {section === 'network' && (
          <div className="space-y-3 max-w-2xl">
            <h2 className="text-xl font-semibold">Network & internet</h2>
            <div className={`p-4 rounded-xl border space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between"><span>Airplane mode (Syncs browser Offline / Dino!)</span><FluentToggle checked={sys.airplaneMode} accent={accent} ariaLabel="Airplane mode" onToggle={() => updateSys({ airplaneMode: !sys.airplaneMode, wifiEnabled: sys.airplaneMode })} /></div>
              <div className="flex items-center justify-between"><span>Wi-Fi</span><FluentToggle checked={sys.wifiEnabled && !sys.airplaneMode} accent={accent} ariaLabel="Wi-Fi" onToggle={() => updateSys({ wifiEnabled: !sys.wifiEnabled, airplaneMode: false })} /></div>
              <div className="flex items-center justify-between"><span>Metered connection</span><FluentToggle checked={sys.meteredConnection} accent={accent} ariaLabel="Metered" onToggle={() => updateSys({ meteredConnection: !sys.meteredConnection })} /></div>
              <select value={sys.dnsProfile} onChange={(e) => updateSys({ dnsProfile: e.target.value as DnsProfileOption })} className={`w-full px-2.5 py-1.5 rounded-md border ${cardBg}`}>
                <option value="auto">DNS: Automatic (DHCP)</option><option value="1.1.1.1">Cloudflare (1.1.1.1)</option><option value="8.8.8.8">Google DNS (8.8.8.8)</option><option value="local">Local Loopback</option>
              </select>
              <div className="p-2.5 rounded-lg border border-current/15 bg-black/5 text-[10.5px] grid grid-cols-2 gap-1.5 font-mono">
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
                      : `Adapter healthy · DNS: ${sys.dnsProfile} · Wi-Fi: ${sys.wifiEnabled ? 'ON' : 'OFF'} · Metered: ${sys.meteredConnection ? 'YES' : 'NO'}`,
                  );
                  playHardwarePlugChime(ctx.muted);
                }}
                className="px-3 py-1.5 rounded-md text-white font-semibold cursor-pointer"
                style={{ background: accent }}
              >
                Run network diagnostics
              </button>
              {netDiag && <div className="text-[11px] text-emerald-500 font-semibold">{netDiag}</div>}
            </div>
          </div>
        )}

        {/* 5. PERSONALIZATION (THEMES, TASKBAR ALIGNMENT, BACKGROUND, LOCK SCREEN, FONTS) */}
        {section === 'personalization' && (
          <div className="space-y-3 max-w-3xl">
            <h2 className="text-xl font-semibold">Personalization</h2>
            <div className={`p-4 rounded-xl border space-y-3 ${cardBg}`}>
              <div className="font-semibold">Select a theme to apply</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {WIN11_THEMES.map((t) => (
                  <button key={t.id} type="button" onClick={() => applyTheme(t)} className={`rounded-xl overflow-hidden border-2 text-start cursor-pointer ${activeTheme === t.id ? '' : 'border-transparent'}`} style={activeTheme === t.id ? { borderColor: accent, boxShadow: `0 0 0 2px ${accent}55` } : undefined}>
                    <div className="h-20"><Win11ThemePreviewSvg theme={t.id} /></div>
                    <div className="px-2.5 py-1.5 text-[11px] font-semibold bg-black/5">{t.label}</div>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {WIN11_ACCENTS.map((hex) => (
                  <button key={hex} type="button" onClick={() => applyAccent(hex)} className={`w-8 h-8 rounded-full border-2 cursor-pointer ${accent.toLowerCase() === hex.toLowerCase() ? 'border-white ring-2 ring-black' : 'border-transparent'}`} style={{ background: hex }} />
                ))}
              </div>
            </div>

            <FluentExpander icon="classicCP" title="Taskbar" subtitle={`Alignment: ${sys.taskbarAlignment} · Auto-hide: ${sys.taskbarAutoHide ? 'ON' : 'OFF'}`} darkMode={ctx.darkMode} defaultOpen>
              <div className="flex items-center justify-between gap-2">
                <span>Taskbar alignment (Live!)</span>
                <select value={sys.taskbarAlignment} onChange={(e) => updateSys({ taskbarAlignment: e.target.value as 'center' | 'left' })} className={`px-2.5 py-1 rounded-md border ${cardBg}`}>
                  <option value="center">Center</option><option value="left">Left</option>
                </select>
              </div>
              <div className="flex items-center justify-between"><span>Automatically hide the taskbar</span><FluentToggle checked={sys.taskbarAutoHide} accent={accent} ariaLabel="Auto-hide" onToggle={() => updateSys({ taskbarAutoHide: !sys.taskbarAutoHide })} /></div>
              <div className="flex items-center justify-between"><span>Show Search</span><FluentToggle checked={sys.taskbarShowSearch} accent={accent} ariaLabel="Search" onToggle={() => updateSys({ taskbarShowSearch: !sys.taskbarShowSearch })} /></div>
              <div className="flex items-center justify-between"><span>Show Task View</span><FluentToggle checked={sys.taskbarShowTaskView} accent={accent} ariaLabel="Task view" onToggle={() => updateSys({ taskbarShowTaskView: !sys.taskbarShowTaskView })} /></div>
              <div className="flex items-center justify-between"><span>Show Widgets</span><FluentToggle checked={sys.taskbarShowWidgets} accent={accent} ariaLabel="Widgets" onToggle={() => updateSys({ taskbarShowWidgets: !sys.taskbarShowWidgets })} /></div>
              <div className="flex items-center justify-between"><span>Show seconds in system tray clock</span><FluentToggle checked={sys.clockShowSeconds} accent={accent} ariaLabel="Seconds" onToggle={() => updateSys({ clockShowSeconds: !sys.clockShowSeconds })} /></div>
            </FluentExpander>

            <FluentExpander icon="personalization" title="Background & Desktop Icons" subtitle={`Fit: ${sys.wallpaperFit} · Icon size: ${sys.desktopIconSize}`} darkMode={ctx.darkMode}>
              <div className="flex flex-wrap gap-2">
                <select value={sys.wallpaperFit} onChange={(e) => updateSys({ wallpaperFit: e.target.value as WallpaperFitMode })} className={`px-2.5 py-1 rounded-md border ${cardBg}`}>
                  <option value="fill">Fill</option><option value="fit">Fit</option><option value="stretch">Stretch</option><option value="tile">Tile</option><option value="center">Center</option>
                </select>
                <select value={sys.desktopIconSize} onChange={(e) => updateSys({ desktopIconSize: e.target.value as DesktopIconSizeOption })} className={`px-2.5 py-1 rounded-md border ${cardBg}`}>
                  <option value="small">Icons: Small</option><option value="medium">Medium</option><option value="large">Large</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showThisPc} onChange={(e) => updateSys({ showThisPc: e.target.checked })} /> This PC</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showRecycleBin} onChange={(e) => updateSys({ showRecycleBin: e.target.checked })} /> Recycle Bin</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showControlPanelIcon} onChange={(e) => updateSys({ showControlPanelIcon: e.target.checked })} /> Control Panel</label>
              </div>
            </FluentExpander>

            <FluentExpander icon="display" title="Lock screen & Screen Saver" subtitle={`Active: ${sys.screenSaver}`} darkMode={ctx.darkMode}>
              <ScreenSaverStudio era="11" isFa={ctx.isFa} />
              <button
                type="button"
                data-testid="screensaver-test-idle-11"
                onClick={triggerIdleScreensaverTest}
                className={`px-3 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${cardBg}`}
              >
                {ctx.isFa ? 'تست خودکار (۵ ثانیه)' : 'Test Auto-Idle (5s)'}
              </button>
            </FluentExpander>

            <FluentExpander icon="about" title="Fonts & ClearType" subtitle={`Clarity level ${sys.clearTypeLevel}/4`} darkMode={ctx.darkMode}>
              <ClearTypeTunerPanel era="11" isFa={ctx.isFa} />
            </FluentExpander>
          </div>
        )}

        {/* 6. APPS (INSTALLED, STARTUP BIOS IMPACT, FOLDER OPTIONS) */}
        {section === 'apps' && (
          <div className="space-y-3 max-w-3xl">
            <h2 className="text-xl font-semibold">Apps</h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['installed', 'Installed apps'],
                  ['startup', 'Startup Apps'],
                  ['folder', 'Folder Options (VFS)'],
                ] as const
              ).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setAppsTab(id)} className={`px-3 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${appsTab === id ? 'text-white' : cardBg}`} style={appsTab === id ? { background: accent, borderColor: accent } : undefined}>
                  {label}
                </button>
              ))}
            </div>
            {appsTab === 'installed' && (
              <div className={`p-4 rounded-xl border divide-y ${cardBg} ${ctx.darkMode ? 'divide-white/10' : 'divide-slate-200'}`}>
                {['Windows Museum Core · Collector\'s Edition', 'Microsoft Edge', 'Windows Terminal', 'Microsoft Paint', 'Notepad'].map((name) => (
                  <div key={name} className="py-2.5 flex items-center justify-between">
                    <span className="font-semibold">{name}</span>
                    <span className="text-[10.5px] opacity-65">Installed</span>
                  </div>
                ))}
              </div>
            )}
            {appsTab === 'startup' && <StartupAppsModule era="win11" darkMode={ctx.darkMode} accentColor={accent} isFa={ctx.isFa} muted={ctx.muted} />}
            {appsTab === 'folder' && <FolderOptionsPanel era="11" isFa={ctx.isFa} />}
          </div>
        )}

        {/* 7. ACCOUNTS */}
        {section === 'accounts' && (
          <div className="space-y-4 max-w-md">
            <h2 className="text-xl font-semibold">Accounts</h2>
            <div className={`p-4 rounded-xl border flex items-center gap-3 ${cardBg}`}>
              <EraAvatarSvg era="11" avatarId={profile.eraAvatars['11']} displayName={profile.displayName} size={56} />
              <div className="space-y-1.5 flex-1">
                <input type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} className={`w-full px-2.5 py-1 rounded-md border select-text ${cardBg}`} />
                <input type="text" value={draftPc} onChange={(e) => setDraftPc(e.target.value)} className={`w-full px-2.5 py-1 rounded-md border font-mono select-text ${cardBg}`} />
                <button type="button" onClick={() => { saveUserProfile({ displayName: draftName, computerName: draftPc }); playSnapPop(ctx.muted); }} className="px-3 py-1 rounded-md text-white font-semibold cursor-pointer" style={{ background: accent }}>Save</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {ERA_AVATARS['11'].map((av) => (
                <button key={av.id} type="button" onClick={() => saveUserProfile({ eraAvatars: { ...profile.eraAvatars, '11': av.id } })} className={`p-1.5 rounded-lg border cursor-pointer ${profile.eraAvatars['11'] === av.id ? 'ring-2' : ''}`}>
                  <EraAvatarSvg era="11" avatarId={av.id} displayName={profile.displayName} size={34} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 8. TIME & LANGUAGE (LIVE JALALI / GREGORIAN) */}
        {section === 'time' && (
          <div className="space-y-3 max-w-xl">
            <h2 className="text-xl font-semibold">Time & language</h2>
            <RegionClockPanel era="11" isFa={ctx.isFa} setLang={ctx.setLang} />
          </div>
        )}

        {/* 9. GAMING */}
        {section === 'gaming' && (
          <div className="space-y-3 max-w-xl">
            <h2 className="text-xl font-semibold">Gaming</h2>
            <div className={`p-4 rounded-xl border space-y-2 ${cardBg}`}>
              <div className="flex items-center justify-between"><span>Game Mode</span><FluentToggle checked={sys.gameMode} accent={accent} ariaLabel="Game mode" onToggle={() => updateSys({ gameMode: !sys.gameMode })} /></div>
              <div className="text-[11px] opacity-75">Optimizations for windowed games & Auto HDR ready.</div>
            </div>
          </div>
        )}

        {/* 10. ACCESSIBILITY */}
        {section === 'accessibility' && (
          <div className="space-y-3 max-w-2xl">
            <h2 className="text-xl font-semibold">Accessibility</h2>
            <div className={`p-4 rounded-xl border space-y-3 ${cardBg}`}>
              <div className="flex items-center justify-between gap-2">
                <span>Color filters</span>
                <select value={sys.colorFilter} onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })} className={`px-2.5 py-1 rounded-md border ${cardBg}`}>
                  <option value="none">Off (Normal)</option><option value="grayscale">Grayscale</option><option value="inverted">Inverted</option><option value="sepia">Warm Sepia</option>
                </select>
              </div>
              <div className="flex items-center justify-between"><span>Contrast themes (High Contrast)</span><FluentToggle checked={sys.highContrast} accent={accent} ariaLabel="High contrast" onToggle={() => updateSys({ highContrast: !sys.highContrast })} /></div>
              <div className="flex items-center justify-between"><span>Animation effects (off = Reduced Motion)</span><FluentToggle checked={!sys.reducedMotion} accent={accent} ariaLabel="Animations" onToggle={() => updateSys({ reducedMotion: !sys.reducedMotion })} /></div>
              <div className="flex items-center justify-between gap-2">
                <span>Mouse pointer style</span>
                <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className={`px-2.5 py-1 rounded-md border ${cardBg}`}>
                  <option value="default">Default</option><option value="large">Large</option><option value="dark">Dark</option><option value="inverted">Inverted</option>
                </select>
              </div>
              <div className="flex items-center justify-between"><span>Mono audio</span><FluentToggle checked={sys.monoAudio} accent={accent} ariaLabel="Mono audio" onToggle={() => updateSys({ monoAudio: !sys.monoAudio })} /></div>
            </div>
          </div>
        )}

        {/* 11. PRIVACY & SECURITY */}
        {section === 'security' && (
          <div className="space-y-3 max-w-3xl">
            <ModernWindowsSecurity era="win11" darkMode={ctx.darkMode} accentColor={accent} isFa={ctx.isFa} muted={ctx.muted} onBack={() => setSection('home')} />
            <FluentExpander icon="privacySecurity" title="App permissions & diagnostics" subtitle="Location, Camera, Microphone & Telemetry" darkMode={ctx.darkMode}>
              <div className="flex items-center justify-between"><span>Location</span><FluentToggle checked={sys.privacyLocation} accent={accent} ariaLabel="Location" onToggle={() => updateSys({ privacyLocation: !sys.privacyLocation })} /></div>
              <div className="flex items-center justify-between"><span>Camera</span><FluentToggle checked={sys.privacyCamera} accent={accent} ariaLabel="Camera" onToggle={() => updateSys({ privacyCamera: !sys.privacyCamera })} /></div>
              <div className="flex items-center justify-between"><span>Microphone</span><FluentToggle checked={sys.privacyMic} accent={accent} ariaLabel="Mic" onToggle={() => updateSys({ privacyMic: !sys.privacyMic })} /></div>
              <div className="flex items-center justify-between"><span>Optional diagnostics</span><FluentToggle checked={sys.privacyDiagnostics} accent={accent} ariaLabel="Diagnostics" onToggle={() => updateSys({ privacyDiagnostics: !sys.privacyDiagnostics })} /></div>
            </FluentExpander>
          </div>
        )}

        {/* 12. WINDOWS UPDATE (25H2) */}
        {section === 'update' && (
          <div className="space-y-3 max-w-3xl">
            <h2 className="text-xl font-semibold">Windows Update</h2>
            <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
              <div className="flex items-center gap-3">
                <Win11FluentIcon kind="windowsUpdate" size={34} className={updState === 'checking' || updState === 'downloading' ? 'animate-spin' : ''} />
                <div>
                  <div className="font-bold text-sm">
                    {pauseUpdates
                      ? 'Updates paused for 1 week'
                      : sys.meteredConnection && updState === 'idle'
                        ? ctx.isFa
                          ? 'متوقف‌شده روی اتصال محدود (Metered)'
                          : 'Updates paused on a metered connection'
                        : updState === 'done'
                          ? "You're up to date"
                          : updState === 'checking'
                            ? 'Checking for updates...'
                            : updState === 'downloading'
                              ? `Downloading KB5071940 (${updPct}%)`
                              : 'Windows 11, version 25H2 update available'}
                  </div>
                  <div className="text-[11px] opacity-70">2026-12 Cumulative Update for Windows 11 (KB5071940)</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {sys.meteredConnection && updState === 'idle' && (
                  <button
                    type="button"
                    data-testid="win11-metered-download-anyway"
                    onClick={runUpdate}
                    className="px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer text-[11px]"
                  >
                    {ctx.isFa ? 'دانلود به هر حال' : 'Download anyway'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={sys.meteredConnection && updState === 'idle'}
                  onClick={runUpdate}
                  className="px-4 py-1.5 rounded-md text-white font-semibold cursor-pointer disabled:opacity-45"
                  style={{ background: accent }}
                >
                  Check for updates
                </button>
              </div>
            </div>
            {updState === 'downloading' && (
              <div className="h-2 rounded-full bg-slate-300/40 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${updPct}%`, background: accent }} /></div>
            )}
            <FluentExpander icon="windowsUpdate" title="More options & Update history" subtitle={`Active hours: ${activeHours}`} darkMode={ctx.darkMode}>
              <div className="flex items-center justify-between"><span>Pause updates (1 week)</span><FluentToggle checked={pauseUpdates} accent={accent} ariaLabel="Pause updates" onToggle={() => setPauseUpdates((v) => !v)} /></div>
              <div className="flex items-center justify-between gap-2">
                <span>Active hours</span>
                <select value={activeHours} onChange={(e) => setActiveHours(e.target.value)} className={`px-2 py-1 rounded-md border ${cardBg}`}>
                  <option>08:00 – 22:00</option><option>09:00 – 18:00</option><option>10:00 – 23:00</option>
                </select>
              </div>
              <div className="text-[11px] opacity-80 pt-1">
                <div>KB5071940 — Windows 11 25H2 Museum Cumulative Update ({updState === 'done' ? 'Installed' : 'Pending'})</div>
                <div>KB5049981 — Microsoft Defender Security Intelligence (Installed)</div>
              </div>
            </FluentExpander>
          </div>
        )}
      </main>
      </AdaptiveDrawerLayout>
    </div>
  );
};
