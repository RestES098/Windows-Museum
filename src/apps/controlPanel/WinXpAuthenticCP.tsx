/**
 * Phase 5A-R1: 100% From-Scratch Authentic Windows XP Control Panel (2001-2006)
 * - Full XP Explorer Chrome: Menu bar, round green Back/Forward orbs, Up/Search/Folders, Address bar + Go
 * - Luna-Reactive Left Task Pane (Blue / Olive Green / Silver) with curved caps & collapsible chevrons
 * - Category View (9 glossy categories) <-> Classic View (14 glossy icons)
 * - #ECE9D8 Luna beige dialogs with #E68B2C orange active tab highlights & glossy #003C74 buttons
 * - Authentic XP SP2 Security Center (4-color shield), deep-blue #5A7EDC User Accounts wizard,
 *   interactive yellow folder double-click Mouse test, live Luna theme switcher, CRT/Degauss,
 *   Add/Remove Programs, Sounds, Date/Time analog clock, Network repair, Regional FA/EN, System/DeviceMgr
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { openSoundSchemeStudio } from '../../components/SoundSchemeStudioModal';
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
  notifySecurityStateChanged,
  useSystemSettings,
  type CursorStyleOption,
  type ResolutionLabel,
  type WallpaperFitMode,
} from '../../system/systemSettingsStore';
import { XpIcon, XpSecurityShieldSvg, type XpAuthenticIconKind } from './AuthenticEraIcons';
import {
  ClearTypeTunerPanel,
  FolderOptionsPanel,
  RegionClockPanel,
  ScreenSaverStudio,
  SystemRestorePanel,
  VolumeMixerPanel,
} from './DeepOsUtilities';

export interface WinXpCpProps {
  xpVariant: string;
  onChangeXpVariant: (variant: string) => void;
  isFa: boolean;
  setLang: (lang: 'fa' | 'en') => void;
  muted: boolean;
  setMuted: (m: boolean) => void;
  soundVolume: number;
  setSoundVolume: (v: number) => void;
  crtEnabled: boolean;
  setCrtEnabled: (on: boolean) => void;
  onTriggerDegauss: () => void;
  nightLight: boolean;
  setNightLight: (on: boolean) => void;
  pointerTrails: boolean;
  setPointerTrails: (on: boolean) => void;
  authenticBoot: boolean;
  setAuthenticBoot: (on: boolean) => void;
  initialSection?: string;
}

type XpSection =
  | 'home'
  | 'appearance'
  | 'network'
  | 'programs'
  | 'sounds'
  | 'performance'
  | 'printers'
  | 'users'
  | 'datetime'
  | 'accessibility'
  | 'security-center'
  | 'mouse'
  | 'system'
  | 'regional';

interface XpSecState {
  firewall: boolean;
  autoUpdates: boolean;
  virusProtection: boolean;
}

const XP_SEC_KEY = 'win_sim_xp_sec_v2';

function loadXpSec(): XpSecState {
  try {
    const raw = localStorage.getItem(XP_SEC_KEY);
    if (!raw) return { firewall: true, autoUpdates: true, virusProtection: true };
    const p = JSON.parse(raw) as Partial<XpSecState>;
    return {
      firewall: p.firewall ?? true,
      autoUpdates: p.autoUpdates ?? true,
      virusProtection: p.virusProtection ?? true,
    };
  } catch {
    return { firewall: true, autoUpdates: true, virusProtection: true };
  }
}

const XP_PROGRAMS = [
  { id: 'msn', name: 'MSN Messenger 6.2', sizeMb: 18 },
  { id: 'winamp', name: 'Winamp 2.91 Classic', sizeMb: 6 },
  { id: 'nero', name: 'Nero Burning ROM 6', sizeMb: 84 },
  { id: 'flash', name: 'Macromedia Flash Player 7', sizeMb: 3 },
  { id: 'winrar', name: 'WinRAR 3.30 (40-Day Trial)', sizeMb: 4 },
];

const XP_LUNA_PALETTE: Record<
  string,
  {
    railFrom: string;
    railTo: string;
    capFrom: string;
    capTo: string;
    capText: string;
    linkText: string;
    border: string;
    cardBody: string;
  }
> = {
  'Luna Blue': {
    railFrom: '#7BA2E7',
    railTo: '#6375D6',
    capFrom: '#FFFFFF',
    capTo: '#C6D3F7',
    capText: '#215DC6',
    linkText: '#215DC6',
    border: '#FFFFFF',
    cardBody: '#D6DFF7',
  },
  'Olive Green': {
    railFrom: '#C2C9A4',
    railTo: '#A5B278',
    capFrom: '#F3F5E4',
    capTo: '#C7D1A4',
    capText: '#56662D',
    linkText: '#56662D',
    border: '#E9ECD5',
    cardBody: '#F6F6EC',
  },
  Silver: {
    railFrom: '#CBD0DB',
    railTo: '#B4B9C7',
    capFrom: '#FFFFFF',
    capTo: '#D3D6E4',
    capText: '#3F3D56',
    linkText: '#3F3D56',
    border: '#F4F5F8',
    cardBody: '#F0F1F5',
  },
  Royale: {
    railFrom: '#4C82D8',
    railTo: '#2458B5',
    capFrom: '#FFFFFF',
    capTo: '#BDD3F8',
    capText: '#14429E',
    linkText: '#14429E',
    border: '#E6F0FF',
    cardBody: '#E7F0FD',
  },
  'Windows Classic': {
    railFrom: '#D4D0C8',
    railTo: '#C0C0C0',
    capFrom: '#0A246A',
    capTo: '#3A6EA5',
    capText: '#FFFFFF',
    linkText: '#0A246A',
    border: '#808080',
    cardBody: '#FFFFFF',
  },
};

const xpBtnCls =
  'px-3 py-1 rounded-[3px] border border-[#003C74] text-[#111] text-[11px] font-medium cursor-pointer hover:brightness-95 active:translate-y-[0.5px]';

const xpBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(180deg, #FFFFFF 0%, #ECE9D8 70%, #D8D2BD 100%)',
  boxShadow: 'inset 0 1px 0 #FFFFFF',
};

const XpTabs: React.FC<{
  tabs: Array<{ id: string; label: string }>;
  active: string;
  onChange: (id: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div className="flex flex-wrap items-end gap-0.5 border-b border-[#919B9C] px-1">
    {tabs.map((t) => {
      const isActive = t.id === active;
      return (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-3 py-1 text-[11px] rounded-t-[3px] border border-b-0 cursor-pointer ${
            isActive
              ? 'bg-[#FCFCFE] border-[#919B9C] border-t-[2.5px] border-t-[#E68B2C] font-bold -mb-px pb-[5px] z-10'
              : 'bg-gradient-to-b from-[#FFFFFF] to-[#E9E6DA] border-[#A7AEB0] hover:border-t-[#E68B2C]'
          }`}
        >
          {t.label}
        </button>
      );
    })}
  </div>
);

export const WinXpAuthenticCP: React.FC<WinXpCpProps> = (props) => {
  const mapInitial = (raw?: string): XpSection => {
    if (raw === 'security-center') return 'security-center';
    if (raw === 'device-manager') return 'system';
    if (raw === 'wei') return 'system';
    return 'home';
  };

  const [viewMode, setViewMode] = useState<'category' | 'classic'>('category');
  const [history, setHistory] = useState<XpSection[]>(() => [mapInitial(props.initialSection)]);
  const [histIdx, setHistIdx] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [collapseView, setCollapseView] = useState(false);
  const [collapseSeeAlso, setCollapseSeeAlso] = useState(false);
  const [sec, setSec] = useState<XpSecState>(() => loadXpSec());
  const [sysTab, setSysTab] = useState<'general' | 'computer' | 'hardware' | 'performance' | 'restore' | 'updates'>(
    props.initialSection === 'device-manager' ? 'hardware' : 'general',
  );
  const [dispTab, setDispTab] = useState<'themes' | 'desktop' | 'screensaver' | 'appearance' | 'settings'>('themes');
  const [mouseTab, setMouseTab] = useState<'buttons' | 'pointers' | 'options' | 'wheel' | 'hardware'>('buttons');
  const { settings: sys, update: updateSys, requestResolutionChange, triggerIdleScreensaverTest } = useSystemSettings();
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
  const [patchedDrivers, setPatchedDrivers] = useState<Record<string, string>>({});
  const [removedProgs, setRemovedProgs] = useState<string[]>([]);
  const [dblSpeed, setDblSpeed] = useState(450);
  const [folderOpen, setFolderOpen] = useState(false);
  const [repairNote, setRepairNote] = useState<string | null>(null);
  const [printNote, setPrintNote] = useState<string | null>(null);
  const [accountStep, setAccountStep] = useState<'hub' | 'name' | 'picture'>('hub');
  const [guestOn, setGuestOn] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [tz, setTz] = useState('(GMT+03:30) Tehran');
  const [draftName, setDraftName] = useState('');
  const [draftPc, setDraftPc] = useState('');
  const clickTsRef = useRef(0);

  const profile = useUserProfile();
  const xpProfile = useMemo(() => resolveEraHardwareProfile('xp', '98', '8.1'), []);
  const luna = XP_LUNA_PALETTE[props.xpVariant] ?? XP_LUNA_PALETTE['Luna Blue'];

  useEffect(() => {
    setDraftName(profile.displayName);
    setDraftPc(profile.computerName);
  }, [profile.displayName, profile.computerName]);

  useEffect(() => {
    if (props.initialSection === 'security-center') navigate('security-center');
    else if (props.initialSection === 'device-manager') {
      setSysTab('hardware');
      navigate('system');
    } else if (props.initialSection === 'wei') {
      setSysTab('performance');
      navigate('system');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialSection]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const section = history[histIdx] ?? 'home';

  const navigate = (next: XpSection) => {
    if (next === section) return;
    const sliced = history.slice(0, histIdx + 1);
    sliced.push(next);
    setHistory(sliced);
    setHistIdx(sliced.length - 1);
    setAccountStep('hub');
  };

  const goBack = () => {
    if (histIdx > 0) setHistIdx((i) => i - 1);
  };
  const goForward = () => {
    if (histIdx < history.length - 1) setHistIdx((i) => i + 1);
  };

  const secStatus: 'ok' | 'warning' | 'alert' =
    !sec.firewall || !sec.virusProtection
      ? 'alert'
      : !sec.autoUpdates
        ? 'warning'
        : 'ok';

  const toggleSec = (k: keyof XpSecState) => {
    const next: XpSecState = { ...sec, [k]: !sec[k] };
    setSec(next);
    try {
      localStorage.setItem(XP_SEC_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    notifySecurityStateChanged();
    playHardwarePlugChime(props.muted);
    if (!next.firewall || !next.virusProtection) {
      emitOsNotification({
        title: props.isFa ? 'هشدار امنیت ویندوز XP' : 'Windows Security Alerts',
        body: props.isFa
          ? 'کامپیوتر شما ممکن است در معرض خطر باشد! روی این پیام کلیک کنید.'
          : 'Your computer might be at risk! Firewall or Antivirus protection is turned off.',
        appName: 'Security Center',
        iconKind: 'system',
      });
    }
  };

  const categories: Array<{ id: XpSection; icon: XpAuthenticIconKind; en: string; fa: string; descEn: string; descFa: string }> = [
    { id: 'appearance', icon: 'appearance', en: 'Appearance and Themes', fa: 'ظاهر و تم‌های لونا', descEn: 'Blue, Olive Green, Silver themes & CRT', descFa: 'تم‌های آبی، زیتونی، نقره‌ای و مانیتور CRT' },
    { id: 'network', icon: 'network', en: 'Network and Internet Connections', fa: 'اتصالات شبکه و اینترنت', descEn: 'LAN status, 56k dial-up & Repair', descFa: 'وضعیت شبکه محلی، مودم و تعمیر اتصال' },
    { id: 'programs', icon: 'programs', en: 'Add or Remove Programs', fa: 'نصب و حذف برنامه‌ها', descEn: 'Install or uninstall classic software', descFa: 'مدیریت نرم‌افزارهای کلاسیک ویندوز XP' },
    { id: 'sounds', icon: 'sounds', en: 'Sounds, Speech, and Audio Devices', fa: 'صدا و دستگاه‌های صوتی', descEn: 'Volume, mute & XP sound schemes', descFa: 'حجم صدا، بی‌صدا و تست زنگ‌های XP' },
    { id: 'performance', icon: 'performance', en: 'Performance and Maintenance', fa: 'کارایی و نگهداری سیستم', descEn: 'Disk cleanup, defrag & System info', descFa: 'پاک‌سازی دیسک، یکپارچه‌سازی و سیستم' },
    { id: 'printers', icon: 'printers', en: 'Printers and Other Hardware', fa: 'چاپگرها و سخت‌افزارهای دیگر', descEn: 'Mouse tester & virtual printer queue', descFa: 'آزمایش ماوس و صف چاپگر مجازی' },
    { id: 'users', icon: 'users', en: 'User Accounts', fa: 'حساب‌های کاربری', descEn: 'Change account name, picture & Guest', descFa: 'تغییر نام، آواتار XP و حساب مهمان' },
    { id: 'datetime', icon: 'datetime', en: 'Date, Time, Language, and Regional Options', fa: 'تاریخ، ساعت، زبان و منطقه', descEn: 'Clock, timezone & FA / EN switch', descFa: 'ساعت آنالوگ، منطقه زمانی و زبان' },
    { id: 'accessibility', icon: 'accessibility', en: 'Accessibility Options', fa: 'گزینه‌های دسترسی‌پذیری', descEn: 'Sticky Keys (5x Shift) & High Contrast', descFa: 'کلیدهای چسبان و کنتراست بالا' },
    { id: 'security-center', icon: 'security', en: 'Security Center', fa: 'مرکز امنیت ویندوز (SP2)', descEn: 'Firewall, Updates & Virus Protection', descFa: 'فایروال، به‌روزرسانی و ضدویروس XP SP2' },
  ];

  const classicIcons: Array<{ id: XpSection; icon: XpAuthenticIconKind; label: string }> = [
    { id: 'accessibility', icon: 'accessibility', label: 'Accessibility Options' },
    { id: 'programs', icon: 'programs', label: 'Add or Remove Programs' },
    { id: 'datetime', icon: 'datetime', label: 'Date and Time' },
    { id: 'appearance', icon: 'display', label: 'Display' },
    { id: 'mouse', icon: 'mouse', label: 'Mouse' },
    { id: 'network', icon: 'network', label: 'Network Connections' },
    { id: 'printers', icon: 'printers', label: 'Printers and Faxes' },
    { id: 'performance', icon: 'power', label: 'Power Options' },
    { id: 'regional', icon: 'regional', label: 'Regional & Language' },
    { id: 'security-center', icon: 'security', label: 'Security Center' },
    { id: 'sounds', icon: 'sounds', label: 'Sounds and Audio' },
    { id: 'system', icon: 'system', label: 'System' },
    { id: 'appearance', icon: 'taskbar', label: 'Taskbar and Start Menu' },
    { id: 'users', icon: 'users', label: 'User Accounts' },
    { id: 'performance', icon: 'performance', label: 'Scheduled Tasks' },
    { id: 'appearance', icon: 'appearance', label: 'Folder Options' },
  ];

  const sectionLabel: Record<XpSection, string> = {
    home: 'Control Panel',
    appearance: 'Appearance and Themes',
    network: 'Network Connections',
    programs: 'Add or Remove Programs',
    sounds: 'Sounds and Audio Devices',
    performance: 'Performance and Maintenance',
    printers: 'Printers and Faxes',
    users: 'User Accounts',
    datetime: 'Date and Time',
    accessibility: 'Accessibility Options',
    'security-center': 'Security Center',
    mouse: 'Mouse Properties',
    system: 'System Properties',
    regional: 'Regional and Language Options',
  };

  const q = query.trim().toLowerCase();
  const filteredCats = q ? categories.filter((c) => `${c.en} ${c.fa} ${c.descEn}`.toLowerCase().includes(q)) : categories;
  const filteredClassic = q ? classicIcons.filter((c) => c.label.toLowerCase().includes(q)) : classicIcons;

  const freedMb = XP_PROGRAMS.filter((p) => removedProgs.includes(p.id)).reduce((a, b) => a + b.sizeMb, 0);

  const handleFolderClick = () => {
    const nowMs = Date.now();
    if (nowMs - clickTsRef.current <= dblSpeed) {
      setFolderOpen((o) => !o);
      playSnapPop(props.muted);
      clickTsRef.current = 0;
    } else {
      clickTsRef.current = nowMs;
    }
  };

  // Analog clock hands
  const secDeg = now.getSeconds() * 6;
  const minDeg = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hrDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;

  return (
    <div
      dir={props.isFa ? 'rtl' : 'ltr'}
      data-testid="winxp-authentic-cp"
      className="h-full w-full min-h-0 flex flex-col overflow-hidden bg-[#ECE9D8] text-black text-xs select-none"
      style={{ fontFamily: props.isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, Arial, sans-serif' }}
    >
      {/* XP Explorer Menu Strip */}
      <div
        dir="ltr"
        className="shrink-0 flex items-center gap-3 px-2 py-0.5 bg-[#ECE9D8] border-b border-[#ACA899] text-[11px]"
      >
        {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
          <span key={m} className="px-1 hover:bg-[#316AC5] hover:text-white cursor-default">
            {m}
          </span>
        ))}
      </div>

      {/* XP Explorer Glossy Toolbar */}
      <div
        dir="ltr"
        className="shrink-0 flex flex-wrap items-center gap-1.5 px-2 py-1 border-b border-[#ACA899]"
        style={{ background: 'linear-gradient(180deg, #F5F4EE 0%, #E7E4D3 100%)' }}
      >
        <button
          type="button"
          onClick={goBack}
          disabled={histIdx === 0}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[#C1D2EE] disabled:opacity-40 cursor-pointer"
        >
          <XpIcon kind="back" size={20} />
          <span className="text-[11px] font-semibold">Back</span>
        </button>
        <button
          type="button"
          onClick={goForward}
          disabled={histIdx >= history.length - 1}
          className="flex items-center p-0.5 rounded hover:bg-[#C1D2EE] disabled:opacity-40 cursor-pointer"
          title="Forward"
        >
          <XpIcon kind="forward" size={20} />
        </button>
        <button
          type="button"
          onClick={() => navigate('home')}
          disabled={section === 'home'}
          className="flex items-center p-0.5 rounded hover:bg-[#C1D2EE] disabled:opacity-40 cursor-pointer"
          title="Up to Control Panel"
        >
          <XpIcon kind="up" size={20} />
        </button>
        <div className="h-5 w-px bg-[#ACA899] mx-0.5" />
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className={`flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer ${searchOpen ? 'bg-[#C1D2EE] border border-[#316AC5]' : 'hover:bg-[#C1D2EE]'}`}
        >
          <XpIcon kind="search" size={18} />
          <span className="text-[11px]">Search</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'category' ? 'classic' : 'category'))}
          className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-[#C1D2EE] cursor-pointer"
        >
          <XpIcon kind="folders" size={18} />
          <span className="text-[11px]">{viewMode === 'category' ? 'Classic View' : 'Category View'}</span>
        </button>
      </div>

      {/* XP Address Bar */}
      <div
        dir="ltr"
        className="shrink-0 flex items-center gap-2 px-2 py-1 bg-[#ECE9D8] border-b border-[#ACA899] text-[11px]"
      >
        <span className="text-[#666]">Address</span>
        <div className="flex-1 min-w-0 flex items-center gap-1.5 px-2 py-0.5 bg-white border border-[#7F9DB9]">
          <XpIcon kind="folder" size={14} />
          <span className="truncate font-medium">
            {section === 'home' ? 'Control Panel' : `Control Panel \\ ${sectionLabel[section]}`}
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate(section)}
          className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-[#C1D2EE] cursor-pointer"
        >
          <XpIcon kind="go" size={16} />
          <span>Go</span>
        </button>
      </div>

      {searchOpen && (
        <div className="shrink-0 px-3 py-1.5 bg-[#FFFFE1] border-b border-[#ACA899] flex items-center gap-2">
          <XpIcon kind="search" size={14} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={props.isFa ? 'جستجو در کنترل پنل XP...' : 'Search Control Panel applets...'}
            className="flex-1 px-2 py-0.5 bg-white border border-[#7F9DB9] text-[11px] outline-none select-text"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-[10px] underline cursor-pointer">
              {props.isFa ? 'پاک' : 'Clear'}
            </button>
          )}
        </div>
      )}

      {/* Main Split Body */}
      <AdaptiveDrawerLayout
        era="xp"
        drawerTitle={props.isFa ? 'پنل کنترل پنل' : 'Control Panel Tasks'}
        sidebarWidthClass="w-[196px]"
        isFa={props.isFa}
        className="flex-1 min-h-0 overflow-hidden"
        sidebar={
        <aside
          className="shrink-0 h-full w-full sm:w-[196px] p-2.5 space-y-2.5 overflow-y-auto"
          style={{ background: `linear-gradient(180deg, ${luna.railFrom} 0%, ${luna.railTo} 100%)` }}
        >
          {/* Card 1: Control Panel View Switch */}
          <div className="rounded-t-[5px] overflow-hidden border" style={{ borderColor: luna.border }}>
            <button
              type="button"
              onClick={() => setCollapseView((v) => !v)}
              className="w-full px-2.5 py-1 flex items-center justify-between text-[11px] font-bold cursor-pointer"
              style={{
                background: `linear-gradient(90deg, ${luna.capFrom} 0%, ${luna.capTo} 100%)`,
                color: luna.capText,
              }}
            >
              <span>Control Panel</span>
              <span className="w-4 h-4 rounded-full bg-white/80 border border-black/15 flex items-center justify-center text-[9px]">
                {collapseView ? 'v' : '^'}
              </span>
            </button>
            {!collapseView && (
              <div className="px-2.5 py-2 space-y-1.5 text-[11px]" style={{ background: luna.cardBody, color: luna.linkText }}>
                <button
                  type="button"
                  onClick={() => {
                    navigate('home');
                    setViewMode((m) => (m === 'category' ? 'classic' : 'category'));
                  }}
                  className="block text-start hover:underline cursor-pointer font-semibold"
                >
                  {viewMode === 'category'
                    ? props.isFa ? 'نمای کلاسیک (Classic View)' : 'Switch to Classic View'
                    : props.isFa ? 'نمای دسته‌بندی (Category)' : 'Switch to Category View'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="block text-start hover:underline cursor-pointer"
                >
                  {props.isFa ? 'صفحه اصلی کنترل پنل' : 'Control Panel Home'}
                </button>
              </div>
            )}
          </div>

          {/* Card 2: See Also */}
          <div className="rounded-t-[5px] overflow-hidden border" style={{ borderColor: luna.border }}>
            <button
              type="button"
              onClick={() => setCollapseSeeAlso((v) => !v)}
              className="w-full px-2.5 py-1 flex items-center justify-between text-[11px] font-bold cursor-pointer"
              style={{
                background: `linear-gradient(90deg, ${luna.capFrom} 0%, ${luna.capTo} 100%)`,
                color: luna.capText,
              }}
            >
              <span>See Also</span>
              <span className="w-4 h-4 rounded-full bg-white/80 border border-black/15 flex items-center justify-center text-[9px]">
                {collapseSeeAlso ? 'v' : '^'}
              </span>
            </button>
            {!collapseSeeAlso && (
              <div className="px-2.5 py-2 space-y-1.5 text-[11px]" style={{ background: luna.cardBody, color: luna.linkText }}>
                <button type="button" onClick={() => navigate('security-center')} className="block text-start hover:underline cursor-pointer">
                  Security Center (SP2)
                </button>
                <button type="button" onClick={() => navigate('users')} className="block text-start hover:underline cursor-pointer">
                  User Accounts
                </button>
                <button type="button" onClick={() => navigate('appearance')} className="block text-start hover:underline cursor-pointer">
                  Luna Themes & Display
                </button>
                <button type="button" onClick={() => navigate('mouse')} className="block text-start hover:underline cursor-pointer">
                  Mouse Double-Click Test
                </button>
                <button type="button" onClick={() => { setSysTab('hardware'); navigate('system'); }} className="block text-start hover:underline cursor-pointer">
                  Device Manager
                </button>
              </div>
            )}
          </div>
        </aside>
        }
      >

        {/* Right Canvas */}
        <main className="flex-1 min-h-0 overflow-y-auto bg-white">
          {section === 'home' && viewMode === 'category' && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D8E2F3] pb-2">
                <h2 className="text-base font-bold text-[#003399]">
                  {props.isFa ? 'یک دسته‌بندی انتخاب کنید' : 'Pick a category'}
                </h2>
                <span className="text-[10px] text-[#556B9A] font-mono">
                  {props.xpVariant} · SP2
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredCats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate(cat.id)}
                    className="flex items-center gap-3 p-2.5 rounded hover:bg-[#EDF3FD] border border-transparent hover:border-[#B6CBEF] text-start cursor-pointer"
                  >
                    {cat.id === 'security-center' ? (
                      <XpSecurityShieldSvg size={38} status={secStatus} className="shrink-0" />
                    ) : (
                      <XpIcon kind={cat.icon} size={38} className="shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#003399] leading-tight">
                        {props.isFa ? cat.fa : cat.en}
                      </div>
                      <div className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                        {props.isFa ? cat.descFa : cat.descEn}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'home' && viewMode === 'classic' && (
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredClassic.map((item) => (
                <button
                  key={`${item.id}-${item.label}`}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className="p-2.5 flex flex-col items-center gap-1.5 rounded border border-transparent hover:border-[#7BA2E7] hover:bg-[#EDF3FD] cursor-pointer"
                >
                  {item.id === 'security-center' ? (
                    <XpSecurityShieldSvg size={34} status={secStatus} />
                  ) : (
                    <XpIcon kind={item.icon} size={34} />
                  )}
                  <span className="text-[11px] text-center leading-tight">{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* 1. XP SP2 WINDOWS SECURITY CENTER */}
          {section === 'security-center' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3" data-testid="xp-security-center">
              <div className="flex items-center gap-3 p-3 bg-white border border-[#919B9C] rounded">
                <XpSecurityShieldSvg size={46} status={secStatus} />
                <div>
                  <h3 className="text-sm font-bold text-[#003399]">Windows Security Center (XP SP2)</h3>
                  <p className="text-[11px] text-slate-700">
                    {secStatus === 'ok'
                      ? props.isFa ? 'تمام تنظیمات امنیتی در وضعیت مناسب قرار دارند.' : 'All three security essentials are ON and up to date.'
                      : props.isFa ? 'هشدار! کامپیوتر شما ممکن است در معرض خطر باشد.' : 'Alert: Your computer might be at risk!'}
                  </p>
                </div>
              </div>

              {(
                [
                  ['firewall', 'Windows Firewall', 'فایروال ویندوز', 'Blocks unauthorized connections from the Internet.'],
                  ['autoUpdates', 'Automatic Updates', 'به‌روزرسانی خودکار', 'Automatically downloads critical XP SP2 security patches.'],
                  ['virusProtection', 'Virus Protection', 'محافظت در برابر ویروس', 'Monitors real-time antivirus signature status.'],
                ] as const
              ).map(([key, en, fa, desc]) => (
                <div
                  key={key}
                  className="p-3 border border-[#919B9C] bg-[#FCFCFE] rounded flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-[12px] flex items-center gap-2">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full ${
                          sec[key] ? 'bg-emerald-600' : 'bg-red-600'
                        }`}
                      />
                      {props.isFa ? fa : en}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">{desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSec(key)}
                    className={xpBtnCls}
                    style={{
                      ...xpBtnStyle,
                      color: sec[key] ? '#14532D' : '#991B1B',
                      fontWeight: 700,
                    }}
                  >
                    {sec[key] ? 'ON — Turn Off' : 'OFF — Turn On'}
                  </button>
                </div>
              ))}

              <label className="flex items-center gap-2 p-2.5 bg-white border border-[#919B9C] rounded text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sys.xpAlwaysShowTrayShield}
                  onChange={(e) => {
                    updateSys({ xpAlwaysShowTrayShield: e.target.checked });
                    notifySecurityStateChanged();
                  }}
                />
                <span>
                  {props.isFa
                    ? 'نمایش همیشگی سپر سبز سالم در سینی سیستم (حالت موزه)'
                    : 'Always show healthy green shield in System Tray (Museum inspection)'}
                </span>
              </label>
            </div>
          )}

          {/* 2. DEEP-BLUE #5A7EDC USER ACCOUNTS WIZARD */}
          {section === 'users' && (
            <div
              className="min-h-full p-5 text-white space-y-4"
              style={{ background: 'linear-gradient(180deg, #5A7EDC 0%, #6B8CE5 100%)' }}
              data-testid="xp-user-accounts-wizard"
            >
              <div className="flex items-center justify-between border-b border-white/25 pb-2">
                <h3 className="text-lg font-bold">
                  {accountStep === 'hub'
                    ? props.isFa ? 'یک کار انتخاب کنید...' : 'Pick a task...'
                    : accountStep === 'name'
                      ? props.isFa ? 'تغییر نام حساب و کامپیوتر' : 'Change account name'
                      : props.isFa ? 'انتخاب تصویر کاربری XP' : 'Pick a new picture for your account'}
                </h3>
                {accountStep !== 'hub' && (
                  <button type="button" onClick={() => setAccountStep('hub')} className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded text-[11px] cursor-pointer">
                    {props.isFa ? '← بازگشت' : '← Back'}
                  </button>
                )}
              </div>

              {accountStep === 'hub' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2.5 text-[12px]">
                    <button type="button" onClick={() => setAccountStep('name')} className="block text-start hover:underline font-semibold cursor-pointer">
                      ▸ {props.isFa ? 'تغییر نام و نام کامپیوتر' : 'Change my name & computer name'}
                    </button>
                    <button type="button" onClick={() => setAccountStep('picture')} className="block text-start hover:underline font-semibold cursor-pointer">
                      ▸ {props.isFa ? 'تغییر تصویر (آواتار کلاسیک XP)' : 'Change my picture'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGuestOn((g) => !g);
                        playSnapPop(props.muted);
                      }}
                      className="block text-start hover:underline font-semibold cursor-pointer"
                    >
                      ▸ {props.isFa ? 'حساب مهمان (Guest):' : 'Guest account:'} {guestOn ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="bg-white/15 border border-white/30 rounded p-4 flex items-center gap-3">
                    <div className="bg-white p-1 rounded border-2 border-[#FFCC66]">
                      <EraAvatarSvg era="xp" avatarId={profile.eraAvatars.xp} displayName={profile.displayName} size={58} />
                    </div>
                    <div>
                      <div className="text-base font-bold">{profile.displayName}</div>
                      <div className="text-[11px] opacity-90">Computer administrator</div>
                      <div className="text-[10px] font-mono opacity-80">{profile.computerName}</div>
                    </div>
                  </div>
                </div>
              )}

              {accountStep === 'name' && (
                <div className="max-w-sm space-y-3 bg-white/15 border border-white/30 p-4 rounded">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">{props.isFa ? 'نام کاربری:' : 'Display Name:'}</span>
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full px-2 py-1 text-black bg-white border border-[#003C74] select-text"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">{props.isFa ? 'نام کامپیوتر:' : 'Computer Name:'}</span>
                    <input
                      type="text"
                      value={draftPc}
                      onChange={(e) => setDraftPc(e.target.value)}
                      className="w-full px-2 py-1 text-black bg-white border border-[#003C74] select-text font-mono"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      saveUserProfile({ displayName: draftName, computerName: draftPc });
                      playSnapPop(props.muted);
                      emitOsNotification({
                        title: 'User Accounts',
                        body: `${draftName} (${draftPc}) saved.`,
                        appName: 'Control Panel',
                        iconKind: 'system',
                      });
                      setAccountStep('hub');
                    }}
                    className={xpBtnCls}
                    style={xpBtnStyle}
                  >
                    Change Name
                  </button>
                </div>
              )}

              {accountStep === 'picture' && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {ERA_AVATARS.xp.map((av) => {
                    const active = profile.eraAvatars.xp === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          saveUserProfile({ eraAvatars: { ...profile.eraAvatars, xp: av.id } });
                          playSnapPop(props.muted);
                        }}
                        className={`p-2 bg-white rounded border-2 flex flex-col items-center gap-1 text-black cursor-pointer ${
                          active ? 'border-[#FFCC00] shadow-lg' : 'border-white/50'
                        }`}
                      >
                        <EraAvatarSvg era="xp" avatarId={av.id} displayName={profile.displayName} size={46} />
                        <span className="text-[10px] font-semibold">{props.isFa ? av.labelFa : av.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. DISPLAY PROPERTIES (5 AUTHENTIC TABS) */}
          {section === 'appearance' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <XpTabs
                tabs={[
                  { id: 'themes', label: 'Themes' },
                  { id: 'desktop', label: 'Desktop' },
                  { id: 'screensaver', label: 'Screen Saver' },
                  { id: 'appearance', label: 'Appearance' },
                  { id: 'settings', label: 'Settings' },
                ]}
                active={dispTab}
                onChange={(id) => setDispTab(id as typeof dispTab)}
              />
              <div className="bg-[#FCFCFE] border border-[#919B9C] p-4 space-y-4">
                {dispTab === 'themes' && (
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-48 h-32 rounded border-4 border-[#94A3B8] bg-[#1E3A5F] p-2 flex flex-col justify-end relative overflow-hidden">
                      <div
                        className={`w-28 h-16 ${props.xpVariant === 'Windows Classic' ? 'rounded-none' : 'rounded-t'} border border-white/60 shadow`}
                        style={{
                          background:
                            props.xpVariant === 'Silver'
                              ? '#E2E4EC'
                              : props.xpVariant === 'Windows Classic'
                                ? '#D4D0C8'
                                : props.xpVariant === 'Royale'
                                  ? '#F3F6FA'
                                  : '#ECE9D8',
                        }}
                      >
                        <div
                          className={`h-4 ${props.xpVariant === 'Windows Classic' ? 'rounded-none' : 'rounded-t'}`}
                          style={{
                            background:
                              props.xpVariant === 'Olive Green'
                                ? 'linear-gradient(180deg, #B5C282, #8B9B54)'
                                : props.xpVariant === 'Silver'
                                  ? 'linear-gradient(180deg, #C7CCD8, #9EA5B5)'
                                  : props.xpVariant === 'Royale'
                                    ? 'linear-gradient(180deg, #528EE3, #1648A8)'
                                    : props.xpVariant === 'Windows Classic'
                                      ? 'linear-gradient(90deg, #0A246A, #A6CAF0)'
                                      : 'linear-gradient(180deg, #0058EE, #3593FF)',
                          }}
                        />
                      </div>
                      <div
                        className="absolute bottom-0 inset-x-0 h-4"
                        style={{
                          background:
                            props.xpVariant === 'Olive Green'
                              ? '#7D8D4D'
                              : props.xpVariant === 'Silver'
                                ? '#9DA4B2'
                                : props.xpVariant === 'Royale'
                                  ? '#1C54B8'
                                  : props.xpVariant === 'Windows Classic'
                                    ? '#D4D0C8'
                                    : '#245EDB',
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="font-bold text-[12px]">{props.isFa ? 'انتخاب تم زنده Windows XP:' : 'Windows XP Color Scheme:'}</div>
                      <div className="flex flex-wrap gap-2">
                        {(['Luna Blue', 'Olive Green', 'Silver', 'Royale', 'Windows Classic'] as const).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => { props.onChangeXpVariant(v); playSnapPop(props.muted); }}
                            className={xpBtnCls}
                            style={{ ...xpBtnStyle, outline: props.xpVariant === v ? '2px solid #E68B2C' : 'none', fontWeight: props.xpVariant === v ? 700 : 500 }}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {dispTab === 'desktop' && (
                  <div className="space-y-3 text-[11px]">
                    <label className="block space-y-1">
                      <span className="font-bold">Wallpaper Position / Fit:</span>
                      <select
                        value={sys.wallpaperFit}
                        onChange={(e) => updateSys({ wallpaperFit: e.target.value as WallpaperFitMode })}
                        className="px-2 py-1 bg-white border border-[#7F9DB9]"
                      >
                        <option value="fill">Fill</option>
                        <option value="fit">Fit</option>
                        <option value="stretch">Stretch</option>
                        <option value="tile">Tile</option>
                        <option value="center">Center</option>
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showThisPc} onChange={(e) => updateSys({ showThisPc: e.target.checked })} /> My Computer</label>
                      <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showRecycleBin} onChange={(e) => updateSys({ showRecycleBin: e.target.checked })} /> Recycle Bin</label>
                      <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showControlPanelIcon} onChange={(e) => updateSys({ showControlPanelIcon: e.target.checked })} /> Control Panel</label>
                      <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.showNetworkIcon} onChange={(e) => updateSys({ showNetworkIcon: e.target.checked })} /> My Network Places</label>
                    </div>
                  </div>
                )}

                {dispTab === 'screensaver' && (
                  <div className="space-y-2">
                    <ScreenSaverStudio era="xp" isFa={props.isFa} />
                    <button
                      type="button"
                      data-testid="screensaver-test-idle-xp"
                      onClick={triggerIdleScreensaverTest}
                      className="px-3 py-1 bg-[#ECE9D8] border border-[#003C74] rounded-xs text-[11px] font-semibold text-black hover:bg-[#DDE7F6] cursor-pointer"
                    >
                      {props.isFa ? 'تست خودکار (۵ ثانیه)' : 'Test Auto-Idle (5s)'}
                    </button>
                  </div>
                )}

                {dispTab === 'appearance' && (
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 text-[11px]">
                      <span className="font-bold">Font Size / DPI Scale:</span>
                      <select value={sys.uiScale} onChange={(e) => updateSys({ uiScale: Number(e.target.value) as 90 | 100 | 110 | 125 })} className="px-2 py-0.5 bg-white border border-[#7F9DB9]">
                        <option value={90}>90% (Small)</option>
                        <option value={100}>100% (Normal 96 DPI)</option>
                        <option value={110}>110% (Large)</option>
                        <option value={125}>125% (Extra Large)</option>
                      </select>
                    </label>
                    <ClearTypeTunerPanel era="xp" isFa={props.isFa} />
                  </div>
                )}

                {dispTab === 'settings' && (
                  <div className="space-y-3 text-[11px]">
                    <label className="block space-y-1">
                      <span className="font-bold">Screen Resolution: {sys.resolutionLabel}</span>
                      <select value={sys.resolutionLabel} onChange={(e) => requestResolutionChange(e.target.value as ResolutionLabel)} className="px-2 py-1 bg-white border border-[#7F9DB9]">
                        {['800x600', '1024x768', '1280x1024', '1366x768', '1920x1080', '2560x1440'].map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                    <div>
                      <div className="font-bold">Monitor Brightness: {sys.brightness}%</div>
                      <input type="range" min={40} max={120} value={sys.brightness} onChange={(e) => updateSys({ brightness: Number(e.target.value) })} className="w-full" />
                    </div>
                    <div>
                      <div className="font-bold">Night Light Warmth: {sys.nightLightStrength}%</div>
                      <input type="range" min={15} max={85} value={sys.nightLightStrength} onChange={(e) => updateSys({ nightLightStrength: Number(e.target.value) })} className="w-full" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => props.setCrtEnabled(!props.crtEnabled)} className={xpBtnCls} style={xpBtnStyle}>CRT: {props.crtEnabled ? 'ON' : 'OFF'}</button>
                      <button type="button" onClick={props.onTriggerDegauss} className={xpBtnCls} style={xpBtnStyle}>DEGAUSS</button>
                      <button type="button" onClick={() => { props.setNightLight(!props.nightLight); updateSys({ nightLightEnabled: !props.nightLight }); }} className={xpBtnCls} style={xpBtnStyle}>Night Light: {props.nightLight ? 'ON' : 'OFF'}</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. MOUSE PROPERTIES (5 AUTHENTIC TABS) */}
          {section === 'mouse' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <XpTabs
                tabs={[
                  { id: 'buttons', label: 'Buttons' },
                  { id: 'pointers', label: 'Pointers' },
                  { id: 'options', label: 'Pointer Options' },
                  { id: 'wheel', label: 'Wheel' },
                  { id: 'hardware', label: 'Hardware' },
                ]}
                active={mouseTab}
                onChange={(id) => setMouseTab(id as typeof mouseTab)}
              />
              <div className="bg-[#FCFCFE] border border-[#919B9C] p-4 space-y-4">
                {mouseTab === 'buttons' && (
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[200px] space-y-2.5 text-[11px]">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={sys.mouseSwapButtons} onChange={(e) => updateSys({ mouseSwapButtons: e.target.checked })} />
                        <span>Switch primary and secondary buttons</span>
                      </label>
                      <div>
                        <div className="font-bold">Double-click speed: {dblSpeed} ms</div>
                        <input
                          type="range"
                          min={200}
                          max={850}
                          step={25}
                          value={dblSpeed}
                          onChange={(e) => { setDblSpeed(Number(e.target.value)); updateSys({ doubleClickMs: Number(e.target.value) }); }}
                          className="w-full"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleFolderClick}
                      className="w-28 h-24 border border-[#7F9DB9] bg-white rounded flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-[#EDF3FD]"
                    >
                      <XpIcon kind="folder" size={folderOpen ? 46 : 40} />
                      <span className="text-[10px] font-bold">{folderOpen ? 'OPENED!' : 'Double-click'}</span>
                    </button>
                  </div>
                )}
                {mouseTab === 'pointers' && (
                  <div className="space-y-2 text-[11px]">
                    <div className="font-bold">Cursor Scheme:</div>
                    <div className="flex flex-wrap gap-2">
                      {(['default', 'large', 'dark', 'inverted'] as CursorStyleOption[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateSys({ cursorStyle: c })}
                          className={xpBtnCls}
                          style={{ ...xpBtnStyle, outline: sys.cursorStyle === c ? '2px solid #E68B2C' : 'none' }}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {mouseTab === 'options' && (
                  <div className="space-y-3 text-[11px]">
                    <div>
                      <div className="font-bold">Select a pointer speed: {sys.cursorSpeed}/10</div>
                      <input type="range" min={1} max={10} value={sys.cursorSpeed} onChange={(e) => updateSys({ cursorSpeed: Number(e.target.value) })} className="w-full" />
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={props.pointerTrails} onChange={(e) => props.setPointerTrails(e.target.checked)} />
                      <span>{props.isFa ? 'فعال‌سازی ردپای اشاره‌گر ماوس (Pointer Trails)' : 'Display pointer trails'}</span>
                    </label>
                  </div>
                )}
                {mouseTab === 'wheel' && <div className="text-[11px]">Scroll 3 lines at a time per notch.</div>}
                {mouseTab === 'hardware' && <div className="text-[11px] font-mono">HID-compliant mouse · Status: Working properly</div>}
              </div>
            </div>
          )}

          {/* 5. ADD OR REMOVE PROGRAMS */}
          {section === 'programs' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-[#003399]">
                  {props.isFa ? 'نصب یا حذف برنامه‌های XP' : 'Currently installed programs'}
                  {freedMb > 0 && ` (Freed ${freedMb} MB)`}
                </div>
                {removedProgs.length > 0 && (
                  <button type="button" onClick={() => setRemovedProgs([])} className={xpBtnCls} style={xpBtnStyle}>
                    Restore All
                  </button>
                )}
              </div>
              <div className="bg-white border border-[#919B9C] divide-y divide-slate-200">
                {XP_PROGRAMS.map((p) => {
                  const gone = removedProgs.includes(p.id);
                  return (
                    <div key={p.id} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className={`font-semibold ${gone ? 'line-through text-slate-400' : ''}`}>{p.name}</div>
                        <div className="text-[10px] text-slate-500">Size: {p.sizeMb} MB</div>
                      </div>
                      <button
                        type="button"
                        disabled={gone}
                        onClick={() => {
                          setRemovedProgs((prev) => [...prev, p.id]);
                          playHardwarePlugChime(props.muted);
                        }}
                        className={xpBtnCls}
                        style={xpBtnStyle}
                      >
                        {gone ? 'Removed' : 'Remove'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. SOUNDS & PER-APP VOLUME MIXER */}
          {section === 'sounds' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <XpTabs tabs={[{ id: 'vol', label: 'Volume Mixer & Sound Schemes' }]} active="vol" onChange={() => undefined} />
              <VolumeMixerPanel era="xp" isFa={props.isFa} muted={props.muted} setMuted={props.setMuted} />
              <div className="bg-[#FCFCFE] border border-[#919B9C] p-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => { soundEngine.unlock(); soundEngine.syncVolume(); soundEngine.playStartupChime('xp'); }} className={xpBtnCls} style={xpBtnStyle}>Play XP Startup</button>
                <button type="button" onClick={() => playHardwarePlugChime(props.muted)} className={xpBtnCls} style={xpBtnStyle}>Play PnP Insert</button>
                <button type="button" onClick={() => playSnapPop(props.muted)} className={xpBtnCls} style={xpBtnStyle}>Play Snap Pop</button>
                <button type="button" onClick={openSoundSchemeStudio} className={`${xpBtnCls} font-bold`} style={xpBtnStyle}>
                  {props.isFa ? 'استودیوی صدای ۹ نسل' : '9-Era Sound Scheme Studio'}
                </button>
              </div>
            </div>
          )}

          {/* 7. DATE & TIME / REGIONAL (WITH LIVE JALALI/SHAMSI) */}
          {(section === 'datetime' || section === 'regional') && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <XpTabs
                tabs={[
                  { id: 'datetime', label: 'Date & Time' },
                  { id: 'regional', label: 'Regional & Calendar' },
                ]}
                active={section}
                onChange={(id) => navigate(id as XpSection)}
              />
              {section === 'datetime' ? (
                <div className="bg-[#FCFCFE] border border-[#919B9C] p-4 flex flex-col sm:flex-row items-center gap-5">
                  <svg width={110} height={110} viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="45" fill="#FFFFFF" stroke="#003399" strokeWidth="4" />
                    <line x1="50" y1="50" x2={50 + 22 * Math.sin((hrDeg * Math.PI) / 180)} y2={50 - 22 * Math.cos((hrDeg * Math.PI) / 180)} stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="50" y1="50" x2={50 + 32 * Math.sin((minDeg * Math.PI) / 180)} y2={50 - 32 * Math.cos((minDeg * Math.PI) / 180)} stroke="#1E3A8A" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="50" y1="50" x2={50 + 36 * Math.sin((secDeg * Math.PI) / 180)} y2={50 - 36 * Math.cos((secDeg * Math.PI) / 180)} stroke="#DC2626" strokeWidth="1.2" strokeLinecap="round" />
                    <circle cx="50" cy="50" r="3" fill="#DC2626" />
                  </svg>
                  <div className="space-y-2 flex-1">
                    <div className="font-mono font-bold text-sm">{now.toLocaleTimeString()}</div>
                    <select value={tz} onChange={(e) => setTz(e.target.value)} className="w-full px-2 py-1 bg-white border border-[#7F9DB9]">
                      <option>(GMT+03:30) Tehran</option>
                      <option>(GMT+00:00) London / UTC</option>
                      <option>(GMT-08:00) Pacific Time (Redmond)</option>
                    </select>
                  </div>
                </div>
              ) : (
                <RegionClockPanel era="xp" isFa={props.isFa} setLang={props.setLang} />
              )}
            </div>
          )}

          {/* 8. NETWORK CONNECTIONS */}
          {section === 'network' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <div className="p-3 bg-white border border-[#919B9C] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <XpIcon kind="network" size={34} />
                  <div>
                    <div className="font-bold">Local Area Connection — Connected</div>
                    <div className="text-[10px] font-mono text-slate-600">IP: 192.168.1.104 · 100.0 Mbps · 56k Dial-Up Standby</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRepairNote('Renewing IP address... Clearing ARP cache... Repair complete!');
                    playHardwarePlugChime(props.muted);
                  }}
                  className={xpBtnCls}
                  style={xpBtnStyle}
                >
                  Repair Connection
                </button>
              </div>
              {repairNote && <div className="p-2 bg-emerald-50 border border-emerald-400 text-[11px]">{repairNote}</div>}
            </div>
          )}

          {/* 9. PRINTERS / ACCESSIBILITY / PERFORMANCE */}
          {(section === 'printers' || section === 'accessibility' || section === 'performance') && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-3">
              <div className="bg-[#FCFCFE] border border-[#919B9C] p-4 space-y-3">
                {section === 'printers' && (
                  <>
                    <div className="font-bold text-[#003399]">Printers and Faxes — HP LaserJet 1020 (Ready)</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPrintNote('Test page sent to HP LaserJet 1020 on USB001.');
                          playSnapPop(props.muted);
                        }}
                        className={xpBtnCls}
                        style={xpBtnStyle}
                      >
                        Print Test Page
                      </button>
                      <button type="button" onClick={() => navigate('mouse')} className={xpBtnCls} style={xpBtnStyle}>
                        Open Mouse Tester
                      </button>
                    </div>
                    {printNote && <div className="p-2 bg-emerald-50 border border-emerald-400 text-[11px]">{printNote}</div>}
                  </>
                )}
                {section === 'accessibility' && (
                  <>
                    <div className="font-bold text-[#003399]">Accessibility Options</div>
                    <p className="text-[11px]">Press Shift 5 times quickly anywhere on the desktop to trigger authentic Sticky Keys 3-tone audio.</p>
                    <button type="button" onClick={() => props.setPointerTrails(!props.pointerTrails)} className={xpBtnCls} style={xpBtnStyle}>
                      Pointer Trails: {props.pointerTrails ? 'ON' : 'OFF'}
                    </button>
                  </>
                )}
                {section === 'performance' && (
                  <div className="space-y-3">
                    <div className="font-bold text-[#003399]">Performance, Taskbar & Folder Options</div>
                    <div className="flex flex-wrap gap-3 text-[11px]">
                      <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.taskbarAutoHide} onChange={(e) => updateSys({ taskbarAutoHide: e.target.checked })} /> Auto-hide taskbar</label>
                      <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.taskbarSmallButtons} onChange={(e) => updateSys({ taskbarSmallButtons: e.target.checked })} /> Small taskbar icons</label>
                      <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.clockShowSeconds} onChange={(e) => updateSys({ clockShowSeconds: e.target.checked })} /> Clock seconds</label>
                    </div>
                    <FolderOptionsPanel era="xp" isFa={props.isFa} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 10. SYSTEM & EMBEDDED DEVICE MANAGER */}
          {section === 'system' && (
            <div className="p-4 bg-[#ECE9D8] min-h-full space-y-2">
              <XpTabs
                tabs={[
                  { id: 'general', label: 'General' },
                  { id: 'computer', label: 'Computer Name' },
                  { id: 'hardware', label: 'Hardware' },
                  { id: 'performance', label: 'Advanced' },
                  { id: 'restore', label: 'System Restore' },
                  { id: 'updates', label: 'Auto Updates' },
                ]}
                active={sysTab}
                onChange={(id) => setSysTab(id as typeof sysTab)}
              />
              <div className="bg-[#FCFCFE] border border-[#919B9C] p-3 space-y-3">
                {sysTab === 'general' && (
                  <div className="flex flex-wrap items-start gap-4">
                    <XpIcon kind="system" size={56} />
                    <div className="space-y-1 text-[11px]">
                      <div className="font-bold text-sm">Microsoft Windows XP Professional</div>
                      <div>Version 2002 · Service Pack 2 ({xpProfile.build})</div>
                      <div className="pt-1">Registered to: <strong>{profile.displayName}</strong></div>
                      <div>Computer: <span className="font-mono">{profile.computerName}</span></div>
                      <div>CPU: {xpProfile.cpu} · RAM: {xpProfile.ram}</div>
                    </div>
                  </div>
                )}
                {sysTab === 'computer' && (
                  <div className="space-y-2">
                    <div>Full computer name: <strong className="font-mono">{profile.computerName}</strong></div>
                    <div>Workgroup: <strong>WORKGROUP</strong></div>
                    <button type="button" onClick={() => navigate('users')} className={xpBtnCls} style={xpBtnStyle}>
                      Change Name in User Accounts
                    </button>
                  </div>
                )}
                {sysTab === 'hardware' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="border border-[#919B9C] bg-white p-2 max-h-60 overflow-y-auto space-y-1">
                      {xpProfile.categories.map((cat) => (
                        <div key={cat.id}>
                          <button
                            type="button"
                            onClick={() => setExpandedCats((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                            className="w-full text-start font-bold px-1 py-0.5 hover:bg-[#316AC5] hover:text-white cursor-pointer"
                          >
                            {expandedCats[cat.id] ? '[-]' : '[+]'} {cat.labelEn}
                          </button>
                          {expandedCats[cat.id] &&
                            cat.devices.map((d) => (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => setSelectedDev(d)}
                                className={`w-full text-start ps-5 py-0.5 cursor-pointer truncate ${
                                  selectedDev?.id === d.id ? 'bg-[#316AC5] text-white' : 'hover:bg-slate-100'
                                }`}
                              >
                                {d.name}
                              </button>
                            ))}
                        </div>
                      ))}
                    </div>
                    <div className="border border-[#919B9C] bg-[#F7F6F0] p-2.5 space-y-1.5 text-[11px]">
                      {selectedDev ? (
                        <>
                          <div className="font-bold">{selectedDev.name}</div>
                          <div>Vendor: {selectedDev.vendor}</div>
                          <div className="font-mono">Driver: {patchedDrivers[selectedDev.id] ?? selectedDev.driverVersion}</div>
                          <div>Resource: {selectedDev.resource}</div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = bumpDriverPatch(patchedDrivers[selectedDev.id] ?? selectedDev.driverVersion);
                              setPatchedDrivers((prev) => ({ ...prev, [selectedDev.id]: next }));
                              playHardwarePlugChime(props.muted);
                            }}
                            className={xpBtnCls}
                            style={xpBtnStyle}
                          >
                            Update Driver
                          </button>
                        </>
                      ) : (
                        <div className="text-slate-600">Select a device on the left to inspect resources or update its driver.</div>
                      )}
                    </div>
                  </div>
                )}
                {sysTab === 'performance' && (
                  <div className="space-y-2 text-[11px]">
                    <div className="font-bold">Visual Effects & Performance Options</div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="xp-perf" checked={!sys.reducedMotion} onChange={() => updateSys({ reducedMotion: false })} />
                      <span>Adjust for best appearance (Full animations)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="xp-perf" checked={sys.reducedMotion} onChange={() => updateSys({ reducedMotion: true })} />
                      <span>Adjust for best performance (Reduced motion)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer pt-1">
                      <input type="checkbox" checked={props.authenticBoot} onChange={(e) => props.setAuthenticBoot(e.target.checked)} />
                      <span>Enable Authentic Windows XP Boot Animation</span>
                    </label>
                  </div>
                )}
                {sysTab === 'restore' && <SystemRestorePanel era="xp" isFa={props.isFa} muted={props.muted} />}
                {sysTab === 'updates' && (
                  <div className="space-y-2 text-[11px]">
                    <div className="font-bold">Automatic Updates (SP2)</div>
                    <button type="button" onClick={() => toggleSec('autoUpdates')} className={xpBtnCls} style={xpBtnStyle}>
                      Automatic Updates: {sec.autoUpdates ? 'ON' : 'OFF'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </AdaptiveDrawerLayout>
    </div>
  );
};
