/**
 * Phase 5A-R1: 100% From-Scratch Authentic Windows Vista Control Panel (2007)
 * - Obsidian translucent Aero Explorer chrome + glossy emerald-teal Back/Forward orbs + Breadcrumb + live Search
 * - Unmistakable Emerald-Teal Aurora left sidebar (#0F5C52 -> #1B7E74)
 * - Control Panel Home <-> Classic View, 4-Pillar Security Center, Brick-Wall Windows Defender,
 *   interactive 3-node Network Map, Aero Glass Color/Intensity/CRT, live WEI 5.9 + Device Manager,
 *   Programs & Features, Power Options, User Accounts w/ UAC, Sound/Mouse/Clock & Region
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { useRealismStore } from '../../components/realismStore';
import { openDreamScenePicker } from '../../components/VistaDreamSceneLayer';
import { soundEngine } from '../../audio/soundEngine';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { ERA_AVATARS, EraAvatarSvg, saveUserProfile, useUserProfile } from '../../data/eraAvatars';
import {
  bumpDriverPatch,
  computeWeiBaseScore,
  resolveEraHardwareProfile,
  type DeviceCategoryId,
  type DeviceNodeItem,
} from '../../data/eraHardwareRegistry';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { openWeiBenchmark } from '../../components/WeiBenchmarkModal';
import { requestUacElevation } from '../../system/uacStore';
import {
  notifySecurityStateChanged,
  useSystemSettings,
  type ColorFilterMode,
  type CursorStyleOption,
  type DnsProfileOption,
  type UiScaleOption,
  type WallpaperFitMode,
} from '../../system/systemSettingsStore';
import {
  AeroControlIcon,
  Vista4PillarShieldSvg,
  Vista7DefenderBrickShieldSvg,
  type AeroControlIconKind,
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

export interface AeroMetroCpProps {
  win8Edition: '8' | '8.1';
  onChangeWin8Edition: (ed: '8' | '8.1') => void;
  aeroGlassTint: string;
  setAeroGlassTint: (hex: string) => void;
  aeroGlassAlpha: number;
  setAeroGlassAlpha: (alpha: number) => void;
  aeroGlass: boolean;
  setAeroGlass: (on: boolean) => void;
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

type VistaSection =
  | 'home'
  | 'security'
  | 'defender'
  | 'personalize'
  | 'network'
  | 'system'
  | 'programs'
  | 'power'
  | 'users'
  | 'hardware'
  | 'clock'
  | 'ease';

const VISTA_SWATCHES = [
  { name: 'Teal Aurora', hex: '#0F766E' },
  { name: 'Obsidian', hex: '#1E293B' },
  { name: 'Vista Sky', hex: '#2563EB' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Amber Glass', hex: '#D97706' },
  { name: 'Frost Slate', hex: '#475569' },
  { name: 'Violet', hex: '#6D28D9' },
  { name: 'Crimson', hex: '#B91C1C' },
];

const VISTA_PROGRAMS = [
  { id: 'sidebar', name: 'Windows Sidebar Gadgets', publisher: 'Microsoft Corp.', size: '12.4 MB' },
  { id: 'ie7', name: 'Windows Internet Explorer 7', publisher: 'Microsoft Corp.', size: '24.8 MB' },
  { id: 'dreamscene', name: 'Windows DreamScene Preview', publisher: 'Microsoft Corp.', size: '48.2 MB' },
  { id: 'movie', name: 'Windows Movie Maker 6.0', publisher: 'Microsoft Corp.', size: '18.1 MB' },
  { id: 'office', name: 'Microsoft Office 2007 Viewer', publisher: 'Microsoft Corp.', size: '64.0 MB' },
];

export const WinVistaAuthenticCP: React.FC<AeroMetroCpProps> = (ctx) => {
  const mapInitial = (s?: string): VistaSection => {
    if (s === 'defender') return 'defender';
    if (s === 'security-center') return 'security';
    if (s === 'device-manager' || s === 'wei') return 'system';
    return 'home';
  };

  const [viewMode, setViewMode] = useState<'home' | 'classic'>('home');
  const [history, setHistory] = useState<VistaSection[]>(() => [mapInitial(ctx.initialSection)]);
  const [histIdx, setHistIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [secPillars, setSecPillars] = useState({
    firewall: true,
    updates: true,
    uac: true,
  });
  const [defState, setDefState] = useState(() => loadDefenderV2State());
  const [netNode, setNetNode] = useState<'pc' | 'router' | 'internet'>('pc');
  const [netDiag, setNetDiag] = useState<string | null>(null);
  const [powerPlan, setPowerPlan] = useState<'balanced' | 'saver' | 'high'>('balanced');
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [sysMode, setSysMode] = useState<'overview' | 'devmgr' | 'restore'>(
    ctx.initialSection === 'device-manager' ? 'devmgr' : 'overview',
  );
  const { settings: sys, update: updateSys, triggerIdleScreensaverTest } = useSystemSettings();
  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const setGadgetsVisible = useRealismStore((s) => s.setGadgetsVisible);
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
  const [weiRunning, setWeiRunning] = useState(false);
  const [weiProgress, setWeiProgress] = useState(0);
  const [weiDone, setWeiDone] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftPc, setDraftPc] = useState('');
  const timerRef = useRef<number | null>(null);

  const profile = useUserProfile();
  const hw = useMemo(() => resolveEraHardwareProfile('vista', '98', '8.1'), []);

  useEffect(() => {
    setDraftName(profile.displayName);
    setDraftPc(profile.computerName);
  }, [profile.displayName, profile.computerName]);

  useEffect(() => {
    const syncDef = () => setDefState(loadDefenderV2State());
    window.addEventListener(DEFENDER_V2_EVENT, syncDef);
    return () => {
      window.removeEventListener(DEFENDER_V2_EVENT, syncDef);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (ctx.initialSection === 'defender') navigate('defender');
    else if (ctx.initialSection === 'security-center') navigate('security');
    else if (ctx.initialSection === 'device-manager') {
      setSysMode('devmgr');
      navigate('system');
    } else if (ctx.initialSection === 'wei') {
      setSysMode('overview');
      navigate('system');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.initialSection]);

  const section = history[histIdx] ?? 'home';

  const navigate = (next: VistaSection) => {
    if (next === section) return;
    const sliced = history.slice(0, histIdx + 1);
    sliced.push(next);
    setHistory(sliced);
    setHistIdx(sliced.length - 1);
  };

  const defenderRisk = !defState.realTimeProtection;
  const activeThreatCount = defState.threats.filter((t) => t.status === 'active').length;
  const overallSecStatus: 'ok' | 'warning' | 'alert' =
    !secPillars.firewall || defenderRisk
      ? 'alert'
      : !secPillars.updates || !sys.uacEnabled || activeThreatCount > 0
        ? 'warning'
        : 'ok';

  const togglePillar = (key: keyof typeof secPillars, label: string) => {
    if (key === 'uac') {
      const nextVal = !sys.uacEnabled;
      updateSys({ uacEnabled: nextVal });
      setSecPillars((prev) => ({ ...prev, uac: nextVal }));
      playHardwarePlugChime(ctx.muted);
      notifySecurityStateChanged();
      emitOsNotification({
        title: 'Vista Security Center',
        body: `${label}: ${nextVal ? 'ON (Protected)' : 'OFF (Action recommended)'}`,
        appName: 'Security Center',
        iconKind: 'system',
      });
      return;
    }
    setSecPillars((prev) => {
      const nextVal = !prev[key];
      playHardwarePlugChime(ctx.muted);
      notifySecurityStateChanged();
      emitOsNotification({
        title: 'Vista Security Center',
        body: `${label}: ${nextVal ? 'ON (Protected)' : 'OFF (Action recommended)'}`,
        appName: 'Security Center',
        iconKind: 'system',
      });
      return { ...prev, [key]: nextVal };
    });
  };

  const runWei = () => {
    if (weiRunning) return;
    setWeiRunning(true);
    setWeiDone(false);
    setWeiProgress(10);
    let p = 10;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      p = Math.min(100, p + 18);
      setWeiProgress(p);
      if (p >= 100) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setWeiRunning(false);
        setWeiDone(true);
        playSnapPop(ctx.muted);
        emitOsNotification({
          title: 'Windows Experience Index (Vista)',
          body: `Base Score: ${computeWeiBaseScore(hw.wei).toFixed(1)} / 5.9`,
          appName: 'System',
          iconKind: 'system',
        });
      }
    }, 260);
  };
  void runWei;

  const categories: Array<{
    id: VistaSection;
    icon: AeroControlIconKind;
    en: string;
    fa: string;
    links: string[];
  }> = [
    { id: 'system', icon: 'deviceManager', en: 'System and Maintenance', fa: 'سیستم و نگهداری (WEI 5.9)', links: ['WEI Benchmark', 'Device Manager'] },
    { id: 'security', icon: 'systemSecurity', en: 'Security', fa: 'امنیت و دیفندر ویستا', links: ['Security Center', 'Windows Defender'] },
    { id: 'network', icon: 'networkSharing', en: 'Network and Internet', fa: 'شبکه و اینترنت', links: ['Network Map', 'Diagnose & Repair'] },
    { id: 'hardware', icon: 'hardwareSound', en: 'Hardware and Sound', fa: 'سخت‌افزار و صدا', links: ['Sound Volume', 'Power Options'] },
    { id: 'programs', icon: 'programs', en: 'Programs', fa: 'برنامه‌ها و ویژگی‌ها', links: ['Uninstall a program'] },
    { id: 'users', icon: 'userAccounts', en: 'User Accounts', fa: 'حساب‌های کاربری و UAC', links: ['UAC Settings', 'Vista Avatar'] },
    { id: 'personalize', icon: 'appearance', en: 'Appearance and Personalization', fa: 'ظاهر و رنگ شیشه‌ای Aero', links: ['Aero Glass Color', 'Vista DreamScene', 'Desktop Gadgets'] },
    { id: 'clock', icon: 'clockRegion', en: 'Clock, Language, and Region', fa: 'ساعت، زبان و منطقه', links: ['FA / EN Language'] },
    { id: 'ease', icon: 'easeOfAccess', en: 'Ease of Access', fa: 'دسترسی آسان', links: ['Optimize visual display', 'High Contrast', 'Color Filters'] },
  ];

  const q = search.trim().toLowerCase();
  const visibleCats = q
    ? categories.filter((c) => `${c.en} ${c.fa} ${c.links.join(' ')}`.toLowerCase().includes(q))
    : categories;

  const sectionTitle: Record<VistaSection, string> = {
    home: 'Control Panel',
    security: 'Security Center',
    defender: 'Windows Defender',
    personalize: 'Window Color and Appearance',
    network: 'Network and Sharing Center',
    system: 'System',
    programs: 'Programs and Features',
    power: 'Power Options',
    users: 'User Accounts',
    hardware: 'Hardware and Sound',
    clock: 'Clock, Language, and Region',
    ease: 'Ease of Access Center',
  };

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="winvista-authentic-cp"
      className="h-full w-full min-h-0 flex flex-col overflow-hidden bg-white text-slate-900 text-xs select-none"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      {/* Vista Obsidian Aero Explorer Top Bar */}
      <div
        dir="ltr"
        className="shrink-0 px-3 py-2 flex flex-wrap items-center gap-2 border-b border-[#0B2E36]"
        style={{
          background: 'linear-gradient(180deg, rgba(16,32,42,0.92) 0%, rgba(12,26,34,0.94) 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28)',
          backdropFilter: 'blur(12px)',
          color: '#E6F4F1',
        }}
      >
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={histIdx === 0}
            onClick={() => setHistIdx((i) => Math.max(0, i - 1))}
            className="disabled:opacity-35 cursor-pointer"
            title="Back"
          >
            <AeroControlIcon kind="backOrb" size={24} />
          </button>
          <button
            type="button"
            disabled={histIdx >= history.length - 1}
            onClick={() => setHistIdx((i) => Math.min(history.length - 1, i + 1))}
            className="disabled:opacity-35 cursor-pointer"
            title="Forward"
          >
            <AeroControlIcon kind="forwardOrb" size={24} />
          </button>
        </div>

        {/* Aero Breadcrumb Bar */}
        <div className="flex-1 min-w-[160px] flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-white/95 text-slate-900 border border-[#5C898E] text-[11px]">
          <button type="button" onClick={() => navigate('home')} className="hover:underline font-semibold text-[#0F5C52] cursor-pointer">
            Control Panel
          </button>
          {section !== 'home' && (
            <>
              <span className="text-slate-400">▸</span>
              <span className="font-semibold truncate">{sectionTitle[section]}</span>
            </>
          )}
        </div>

        {/* Live Search Box */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={ctx.isFa ? 'جستجو در ویستا...' : 'Search Control Panel'}
          className="w-40 sm:w-48 px-2.5 py-1 rounded-[3px] bg-white/95 text-slate-900 border border-[#5C898E] text-[11px] outline-none select-text"
        />
      </div>

      {/* Main Split: Signature Emerald-Teal Aurora Sidebar + White Vista Canvas */}
      <AdaptiveDrawerLayout
        era="vista"
        drawerTitle={ctx.isFa ? 'خانه کنترل پنل' : 'Control Panel'}
        sidebarWidthClass="w-[196px]"
        isFa={ctx.isFa}
        className="flex-1 min-h-0 overflow-hidden"
        sidebar={
        <aside
          className="shrink-0 h-full w-full sm:w-[196px] p-3 text-white space-y-3 overflow-y-auto"
          style={{
            background: 'linear-gradient(180deg, #0F5C52 0%, #156E64 52%, #1B7E74 100%)',
          }}
        >
          <div className="space-y-1.5 text-[11px] border-b border-white/20 pb-2.5">
            <button
              type="button"
              onClick={() => {
                setViewMode('home');
                navigate('home');
              }}
              className={`w-full text-start px-2 py-1 rounded cursor-pointer ${viewMode === 'home' && section === 'home' ? 'bg-white/20 font-bold' : 'hover:bg-white/10'}`}
            >
              {ctx.isFa ? 'خانه کنترل پنل' : 'Control Panel Home'}
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('classic');
                navigate('home');
              }}
              className={`w-full text-start px-2 py-1 rounded cursor-pointer ${viewMode === 'classic' && section === 'home' ? 'bg-white/20 font-bold' : 'hover:bg-white/10'}`}
            >
              {ctx.isFa ? 'نمای کلاسیک' : 'Classic View'}
            </button>
          </div>

          <div className="space-y-1 text-[11px]">
            <div className="text-[10px] uppercase tracking-wider text-teal-200 font-semibold px-2">
              {ctx.isFa ? 'دسترسی سریع ویستا' : 'Recent Tasks'}
            </div>
            <button type="button" onClick={() => navigate('defender')} className="w-full text-start px-2 py-1 rounded hover:bg-white/15 cursor-pointer flex items-center gap-2">
              <Vista7DefenderBrickShieldSvg size={16} status={defenderRisk ? 'risk' : activeThreatCount > 0 ? 'warning' : 'protected'} />
              <span>Windows Defender</span>
            </button>
            <button type="button" onClick={() => navigate('security')} className="w-full text-start px-2 py-1 rounded hover:bg-white/15 cursor-pointer flex items-center gap-2">
              <Vista4PillarShieldSvg size={16} status={overallSecStatus} />
              <span>Security Center</span>
            </button>
            <button type="button" onClick={() => { setSysMode('overview'); navigate('system'); }} className="w-full text-start px-2 py-1 rounded hover:bg-white/15 cursor-pointer">
              WEI Benchmark (5.9)
            </button>
            <button type="button" onClick={() => { setSysMode('devmgr'); navigate('system'); }} className="w-full text-start px-2 py-1 rounded hover:bg-white/15 cursor-pointer">
              Device Manager
            </button>
            <button type="button" onClick={() => navigate('personalize')} className="w-full text-start px-2 py-1 rounded hover:bg-white/15 cursor-pointer">
              Aero Color & Glass
            </button>
            <button type="button" onClick={() => navigate('network')} className="w-full text-start px-2 py-1 rounded hover:bg-white/15 cursor-pointer">
              Network Map
            </button>
          </div>
        </aside>
        }
      >

        {/* Content Pane */}
        <main className="flex-1 min-h-0 overflow-y-auto p-4 bg-white">
          {section === 'home' && viewMode === 'home' && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-[#0F5C52] border-b border-slate-200 pb-1.5">
                {ctx.isFa ? 'تنظیمات کامپیوتر شما (Windows Vista)' : 'Adjust your computer\'s settings'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleCats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate(cat.id)}
                    className="p-2.5 rounded border border-transparent hover:border-[#7ABFB6] hover:bg-[#EDF8F6] flex items-start gap-3 text-start cursor-pointer"
                  >
                    {cat.id === 'security' ? (
                      <Vista4PillarShieldSvg size={38} status={overallSecStatus} className="shrink-0" />
                    ) : (
                      <AeroControlIcon kind={cat.icon} size={38} className="shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#00594E] text-[12px]">
                        {ctx.isFa ? cat.fa : cat.en}
                      </div>
                      <div className="text-[10px] text-[#0E7490] mt-0.5 space-x-2">
                        {cat.links.map((l) => (
                          <span key={l} className="inline-block">{l}</span>
                        ))}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'home' && viewMode === 'classic' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {[
                { id: 'defender' as VistaSection, node: <Vista7DefenderBrickShieldSvg size={36} status={defenderRisk ? 'risk' : activeThreatCount > 0 ? 'warning' : 'protected'} />, label: 'Windows Defender' },
                { id: 'security' as VistaSection, node: <Vista4PillarShieldSvg size={36} status={overallSecStatus} />, label: 'Security Center' },
                { id: 'personalize' as VistaSection, node: <AeroControlIcon kind="personalizeBrush" size={36} />, label: 'Personalization' },
                { id: 'network' as VistaSection, node: <AeroControlIcon kind="networkSharing" size={36} />, label: 'Network & Sharing' },
                { id: 'system' as VistaSection, node: <AeroControlIcon kind="deviceManager" size={36} />, label: 'System & WEI' },
                { id: 'programs' as VistaSection, node: <AeroControlIcon kind="programs" size={36} />, label: 'Programs & Features' },
                { id: 'power' as VistaSection, node: <AeroControlIcon kind="powerOptions" size={36} />, label: 'Power Options' },
                { id: 'users' as VistaSection, node: <AeroControlIcon kind="userAccounts" size={36} />, label: 'User Accounts' },
                { id: 'hardware' as VistaSection, node: <AeroControlIcon kind="soundSpeaker" size={36} />, label: 'Sound & Mouse' },
                { id: 'clock' as VistaSection, node: <AeroControlIcon kind="clockRegion" size={36} />, label: 'Clock & Region' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className="p-3 rounded border border-transparent hover:border-[#7ABFB6] hover:bg-[#EDF8F6] flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  {item.node}
                  <span className="text-[11px] font-medium text-center">{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* 4-PILLAR VISTA SECURITY CENTER */}
          {section === 'security' && (
            <div className="space-y-3" data-testid="vista-security-center">
              <div className="p-3 rounded-lg bg-gradient-to-r from-[#0F5C52] to-[#1B7E74] text-white flex items-center gap-3">
                <Vista4PillarShieldSvg size={44} status={overallSecStatus} />
                <div>
                  <h3 className="text-sm font-bold">Windows Vista Security Center (4-Pillar)</h3>
                  <p className="text-[11px] opacity-90">
                    Firewall · Automatic updating · Malware protection (Defender) · User Account Control
                  </p>
                </div>
              </div>

              {(
                [
                  ['firewall', 'Windows Firewall', 'Restricts unauthorized inbound network access.'],
                  ['updates', 'Automatic Updating', 'Downloads Vista Service Pack and security patches.'],
                  ['uac', 'Other Security / UAC', 'Prompts before administrative system modifications.'],
                ] as const
              ).map(([k, label, desc]) => {
                const isOn = k === 'uac' ? sys.uacEnabled : secPillars[k];
                return (
                <div key={k} className="p-3 rounded border border-slate-200 bg-[#F4FAF9] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[12px] flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full inline-block ${isOn ? 'bg-emerald-600' : 'bg-amber-500'}`} />
                      {label}
                    </div>
                    <div className="text-[10px] text-slate-600">{desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePillar(k, label)}
                    className={`px-3 py-1 rounded text-white text-[11px] font-semibold cursor-pointer ${isOn ? 'bg-emerald-700' : 'bg-red-600'}`}
                  >
                    {isOn ? 'ON' : 'OFF'}
                  </button>
                </div>
                );
              })}

              <div className="p-3 rounded border border-sky-200 bg-sky-50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Vista7DefenderBrickShieldSvg size={32} status={defenderRisk ? 'risk' : activeThreatCount > 0 ? 'warning' : 'protected'} />
                  <div>
                    <div className="font-bold text-[12px]">Malware Protection — Windows Defender</div>
                    <div className="text-[10px] text-slate-600">
                      {defenderRisk
                        ? 'At risk: Real-time protection is OFF'
                        : activeThreatCount > 0
                          ? `${activeThreatCount} nostalgic item(s) waiting for review`
                          : 'Windows Defender is protecting your computer.'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('defender')}
                  className="px-3 py-1.5 rounded bg-[#0F5C52] text-white text-[11px] font-semibold cursor-pointer"
                >
                  Open Windows Defender
                </button>
              </div>
            </div>
          )}

          {section === 'defender' && (
            <LiveDefenderEngine
              variant="vista"
              isFa={ctx.isFa}
              muted={ctx.muted}
              onBack={() => navigate('security')}
            />
          )}

          {/* PERSONALIZATION & AERO GLASS COLOR */}
          {section === 'personalize' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-[#0F5C52]">
                {ctx.isFa ? 'رنگ و شفافیت شیشه Aero (Vista)' : 'Window Color and Appearance'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {VISTA_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => {
                      ctx.setAeroGlassTint(sw.hex);
                      playSnapPop(ctx.muted);
                    }}
                    className={`p-2 rounded border flex items-center gap-2 cursor-pointer ${
                      ctx.aeroGlassTint.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-[#0F5C52] ring-2 ring-teal-300 bg-teal-50'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    <span className="w-6 h-6 rounded border border-black/20 shrink-0" style={{ background: sw.hex }} />
                    <span className="text-[11px] font-medium truncate">{sw.name}</span>
                  </button>
                ))}
              </div>
              <div className="p-3 rounded border border-slate-200 bg-[#F4FAF9] space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input type="checkbox" checked={ctx.aeroGlass} onChange={(e) => ctx.setAeroGlass(e.target.checked)} />
                  <span>{ctx.isFa ? 'فعال‌سازی شفافیت Aero Glass' : 'Enable transparency'}</span>
                </label>
                <div>
                  <div className="text-[11px] font-semibold">Color intensity: {Math.round(ctx.aeroGlassAlpha * 100)}%</div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.95}
                    step={0.05}
                    value={ctx.aeroGlassAlpha}
                    onChange={(e) => ctx.setAeroGlassAlpha(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={() => ctx.setCrtEnabled(!ctx.crtEnabled)} className="px-3 py-1 rounded bg-slate-200 font-semibold cursor-pointer">
                    CRT: {ctx.crtEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" onClick={ctx.onTriggerDegauss} className="px-3 py-1 rounded bg-slate-200 font-semibold cursor-pointer">
                    DEGAUSS
                  </button>
                  <button type="button" onClick={() => { ctx.setNightLight(!ctx.nightLight); updateSys({ nightLightEnabled: !ctx.nightLight }); }} className="px-3 py-1 rounded bg-slate-200 font-semibold cursor-pointer">
                    Night Light: {ctx.nightLight ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    data-testid="vista-cp-dreamscene-btn"
                    onClick={() => openDreamScenePicker()}
                    className="px-3 py-1 rounded bg-teal-700 hover:bg-teal-600 text-white font-semibold cursor-pointer"
                  >
                    {ctx.isFa ? 'انتخابگر DreamScene' : 'Vista DreamScene'}
                  </button>
                  <button
                    type="button"
                    data-testid="vista-cp-gadgets-btn"
                    onClick={() => setGadgetsVisible(!gadgetsVisible)}
                    className="px-3 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white font-semibold cursor-pointer"
                  >
                    {ctx.isFa ? 'گجت‌های دسکتاپ:' : 'Desktop Gadgets:'} {gadgetsVisible ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-[11px]">
                  <label className="block space-y-1">
                    <span className="font-semibold">Wallpaper Fit:</span>
                    <select value={sys.wallpaperFit} onChange={(e) => updateSys({ wallpaperFit: e.target.value as WallpaperFitMode })} className="w-full px-2 py-1 bg-white border border-slate-300 rounded">
                      <option value="fill">Fill</option><option value="fit">Fit</option><option value="stretch">Stretch</option><option value="tile">Tile</option><option value="center">Center</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold">Color Filter:</span>
                    <select value={sys.colorFilter} onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })} className="w-full px-2 py-1 bg-white border border-slate-300 rounded">
                      <option value="none">None</option><option value="grayscale">Grayscale</option><option value="sepia">Sepia</option><option value="inverted">Inverted</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="p-3 rounded border border-slate-200 bg-[#F4FAF9] space-y-3">
                <div className="font-bold text-[#0F5C52]">Screen Saver & ClearType</div>
                <ScreenSaverStudio era="vista" isFa={ctx.isFa} />
                <button
                  type="button"
                  data-testid="screensaver-test-idle-vista"
                  onClick={triggerIdleScreensaverTest}
                  className="px-3 py-1 bg-white border border-teal-600/50 rounded text-[11px] font-semibold text-[#0F5C52] hover:bg-teal-50 cursor-pointer"
                >
                  {ctx.isFa ? 'تست خودکار (۵ ثانیه)' : 'Test Auto-Idle (5s)'}
                </button>
                <ClearTypeTunerPanel era="vista" isFa={ctx.isFa} />
              </div>
            </div>
          )}

          {/* INTERACTIVE 3-NODE NETWORK MAP */}
          {section === 'network' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-[#0F5C52]">Network and Sharing Center</h3>
              <div className="p-4 rounded-lg border border-teal-200 bg-gradient-to-b from-[#F0F9F8] to-white">
                <div className="flex items-center justify-between gap-2 max-w-lg mx-auto">
                  <button type="button" onClick={() => setNetNode('pc')} className={`flex flex-col items-center gap-1 p-2 rounded cursor-pointer ${netNode === 'pc' ? 'bg-teal-100 ring-2 ring-teal-500' : 'hover:bg-slate-100'}`}>
                    <AeroControlIcon kind="pcNode" size={38} />
                    <span className="text-[10px] font-bold font-mono">{profile.computerName}</span>
                  </button>
                  <div className="flex-1 h-0.5 bg-emerald-500" />
                  <button type="button" onClick={() => setNetNode('router')} className={`flex flex-col items-center gap-1 p-2 rounded cursor-pointer ${netNode === 'router' ? 'bg-teal-100 ring-2 ring-teal-500' : 'hover:bg-slate-100'}`}>
                    <AeroControlIcon kind="routerNode" size={38} />
                    <span className="text-[10px] font-bold">Local Network</span>
                  </button>
                  <div className="flex-1 h-0.5 bg-emerald-500" />
                  <button type="button" onClick={() => setNetNode('internet')} className={`flex flex-col items-center gap-1 p-2 rounded cursor-pointer ${netNode === 'internet' ? 'bg-teal-100 ring-2 ring-teal-500' : 'hover:bg-slate-100'}`}>
                    <AeroControlIcon kind="globeNode" size={38} />
                    <span className="text-[10px] font-bold">Internet</span>
                  </button>
                </div>
                <div className="mt-4 p-2.5 bg-white border border-slate-200 rounded text-[11px] font-mono">
                  {netNode === 'pc' && `Node: ${profile.computerName} · IPv4: 192.168.1.42 · Status: Connected`}
                  {netNode === 'router' && 'Gateway: 192.168.1.1 · Subnet: 255.255.255.0 · Link: 1 Gbps'}
                  {netNode === 'internet' && 'DNS: 8.8.8.8 · Latency: 18ms · Access: Local and Internet'}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNetDiag('Diagnostics complete: Adapter, DNS, and Gateway passed with 0 errors.');
                      playHardwarePlugChime(ctx.muted);
                    }}
                    className="px-3 py-1.5 rounded bg-[#0F5C52] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Diagnose and repair
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSys({ airplaneMode: !sys.airplaneMode, wifiEnabled: sys.airplaneMode })}
                    className={`px-3 py-1.5 rounded text-[11px] font-semibold cursor-pointer ${sys.airplaneMode ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-900'}`}
                  >
                    {sys.airplaneMode ? 'Offline / Airplane ON' : 'Wi-Fi ON (Set Offline)'}
                  </button>
                  <select value={sys.dnsProfile} onChange={(e) => updateSys({ dnsProfile: e.target.value as DnsProfileOption })} className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px]">
                    <option value="auto">DNS: Auto</option>
                    <option value="1.1.1.1">1.1.1.1</option>
                    <option value="8.8.8.8">8.8.8.8</option>
                    <option value="local">Local</option>
                  </select>
                  {netDiag && <span className="text-[11px] text-emerald-700 font-semibold">{netDiag}</span>}
                </div>
              </div>
            </div>
          )}

          {/* SYSTEM + WEI 5.9 + EMBEDDED DEVICE MANAGER */}
          {section === 'system' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
                <button
                  type="button"
                  onClick={() => setSysMode('overview')}
                  className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'overview' ? 'bg-[#0F5C52] text-white' : 'bg-slate-100'}`}
                >
                  System & WEI (5.9)
                </button>
                <button
                  type="button"
                  onClick={() => setSysMode('devmgr')}
                  className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'devmgr' ? 'bg-[#0F5C52] text-white' : 'bg-slate-100'}`}
                >
                  Device Manager
                </button>
                <button
                  type="button"
                  onClick={() => setSysMode('restore')}
                  className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'restore' ? 'bg-[#0F5C52] text-white' : 'bg-slate-100'}`}
                >
                  System Protection
                </button>
              </div>

              {sysMode === 'restore' ? (
                <SystemRestorePanel era="vista" isFa={ctx.isFa} muted={ctx.muted} />
              ) : sysMode === 'overview' ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-gradient-to-r from-[#0F5C52] to-[#2563EB] text-white flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold">{hw.osTitleEn}</div>
                      <div className="text-[11px] opacity-90">{hw.cpu} · {hw.ram} · {hw.build}</div>
                    </div>
                    <div className="bg-white/20 border border-white/40 px-3 py-1.5 rounded text-center">
                      <div className="text-[10px]">WEI Base Score</div>
                      <div className="text-xl font-extrabold">{computeWeiBaseScore(hw.wei).toFixed(1)}</div>
                    </div>
                  </div>

                  <div className="p-3 rounded border border-slate-200 bg-[#F4FAF9] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Windows Experience Index (Scale 1.0 – 5.9)</span>
                      <button
                        type="button"
                        disabled={weiRunning}
                        onClick={() => openWeiBenchmark('vista')}
                        className="px-3 py-1 rounded bg-[#0F5C52] text-white font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {weiRunning ? `Assessing ${weiProgress}%` : weiDone ? 'Re-run assessment (3D)' : 'Rate this computer (3D)'}
                      </button>
                    </div>
                    <div className="h-2.5 bg-slate-200 rounded overflow-hidden">
                      <div className="h-full bg-emerald-600 transition-all" style={{ width: `${weiRunning ? weiProgress : weiDone ? 100 : 0}%` }} />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-center text-[10px]">
                      {[
                        ['CPU', hw.wei.cpu],
                        ['RAM', hw.wei.ram],
                        ['Aero', hw.wei.graphics],
                        ['3D', hw.wei.gaming],
                        ['Disk', hw.wei.disk],
                      ].map(([label, score]) => (
                        <div key={String(label)} className="p-2 bg-white rounded border border-slate-200">
                          <div className="text-slate-500">{label}</div>
                          <div className="text-sm font-bold text-[#0F5C52]">{Number(score).toFixed(1)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="border border-slate-300 rounded p-2 max-h-64 overflow-y-auto space-y-1 bg-white">
                    {hw.categories.map((cat) => (
                      <div key={cat.id}>
                        <button
                          type="button"
                          onClick={() => setExpandedCats((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                          className="w-full text-start font-bold px-1 py-0.5 hover:bg-teal-50 cursor-pointer"
                        >
                          {expandedCats[cat.id] ? '[-]' : '[+]'} {cat.labelEn}
                        </button>
                        {expandedCats[cat.id] &&
                          cat.devices.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => setSelectedDev(d)}
                              className={`w-full text-start ps-5 py-0.5 rounded truncate cursor-pointer ${
                                selectedDev?.id === d.id ? 'bg-[#0F5C52] text-white' : 'hover:bg-slate-100'
                              }`}
                            >
                              {d.name}
                            </button>
                          ))}
                      </div>
                    ))}
                  </div>
                  <div className="border border-slate-300 rounded p-3 bg-[#F4FAF9] space-y-2 text-[11px]">
                    {selectedDev ? (
                      <>
                        <div className="font-bold">{selectedDev.name}</div>
                        <div>Vendor: {selectedDev.vendor}</div>
                        <div className="font-mono">Driver: {patched[selectedDev.id] ?? selectedDev.driverVersion}</div>
                        <div>Resource: {selectedDev.resource}</div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = bumpDriverPatch(patched[selectedDev.id] ?? selectedDev.driverVersion);
                            setPatched((p) => ({ ...p, [selectedDev.id]: next }));
                            playHardwarePlugChime(ctx.muted);
                          }}
                          className="px-3 py-1 rounded bg-[#0F5C52] text-white font-semibold cursor-pointer"
                        >
                          Update Driver Software
                        </button>
                      </>
                    ) : (
                      <div className="text-slate-600">Select a hardware node to inspect or update drivers.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PROGRAMS & FEATURES */}
          {section === 'programs' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#0F5C52]">Programs and Features</h3>
                {removedIds.length > 0 && (
                  <button type="button" onClick={() => setRemovedIds([])} className="px-2.5 py-1 bg-slate-200 rounded text-[11px] font-semibold cursor-pointer">
                    Restore All
                  </button>
                )}
              </div>
              <div className="border border-slate-200 rounded overflow-hidden divide-y divide-slate-200">
                {VISTA_PROGRAMS.map((p) => {
                  const gone = removedIds.includes(p.id);
                  return (
                    <div key={p.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-white">
                      <div>
                        <div className={`font-semibold ${gone ? 'line-through text-slate-400' : ''}`}>{p.name}</div>
                        <div className="text-[10px] text-slate-500">{p.publisher} · {p.size}</div>
                      </div>
                      <button
                        type="button"
                        disabled={gone}
                        onClick={() => {
                          setRemovedIds((prev) => [...prev, p.id]);
                          playHardwarePlugChime(ctx.muted);
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                      >
                        {gone ? 'Uninstalled' : 'Uninstall'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* POWER OPTIONS */}
          {section === 'power' && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-[#0F5C52]">Power Options</h3>
              {(
                [
                  ['balanced', 'Balanced (recommended)', 'Balances performance with energy consumption.'],
                  ['saver', 'Power saver', 'Reduces display brightness and CPU boost to conserve battery.'],
                  ['high', 'High performance', 'Favors maximum clock speed for Aero and 3D tasks.'],
                ] as const
              ).map(([id, title, desc]) => (
                <label
                  key={id}
                  className={`p-3 rounded border flex items-start gap-2.5 cursor-pointer ${
                    powerPlan === id ? 'border-[#0F5C52] bg-teal-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <input type="radio" name="vista-power" checked={powerPlan === id} onChange={() => setPowerPlan(id)} className="mt-0.5" />
                  <div>
                    <div className="font-bold">{title}</div>
                    <div className="text-[10px] text-slate-600">{desc}</div>
                  </div>
                </label>
              ))}
            </div>
          )}

          {/* USER ACCOUNTS + UAC */}
          {section === 'users' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-[#0F5C52]">User Accounts and Family Safety</h3>
              <div className="flex flex-wrap items-center gap-4 p-3 rounded border border-slate-200 bg-[#F4FAF9]">
                <EraAvatarSvg era="vista" avatarId={profile.eraAvatars.vista} displayName={profile.displayName} size={56} />
                <div className="space-y-1.5 flex-1 min-w-[200px]">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full max-w-xs px-2 py-1 border border-slate-300 rounded bg-white select-text"
                  />
                  <input
                    type="text"
                    value={draftPc}
                    onChange={(e) => setDraftPc(e.target.value)}
                    className="w-full max-w-xs px-2 py-1 border border-slate-300 rounded bg-white font-mono select-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveUserProfile({ displayName: draftName, computerName: draftPc });
                      playSnapPop(ctx.muted);
                    }}
                    className="px-3 py-1 rounded bg-[#0F5C52] text-white font-semibold cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {ERA_AVATARS.vista.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      saveUserProfile({ eraAvatars: { ...profile.eraAvatars, vista: av.id } });
                      playSnapPop(ctx.muted);
                    }}
                    className={`p-2 rounded border flex flex-col items-center gap-1 cursor-pointer ${
                      profile.eraAvatars.vista === av.id ? 'border-[#0F5C52] bg-teal-50' : 'border-slate-200'
                    }`}
                  >
                    <EraAvatarSvg era="vista" avatarId={av.id} displayName={profile.displayName} size={38} />
                    <span className="text-[10px]">{ctx.isFa ? av.labelFa : av.label}</span>
                  </button>
                ))}
              </div>
              <div className="p-3 rounded border border-teal-200 bg-[#F4FAF9] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="font-bold text-[12px] text-[#0F5C52]">
                      {ctx.isFa ? 'کنترل حساب کاربری (UAC)' : 'User Account Control (UAC)'}
                    </div>
                    <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="vista-uac-toggle"
                        checked={sys.uacEnabled}
                        onChange={(e) => {
                          updateSys({ uacEnabled: e.target.checked, uacLevel: e.target.checked ? 2 : 0 });
                          setSecPillars((p) => ({ ...p, uac: e.target.checked }));
                          notifySecurityStateChanged();
                        }}
                      />
                      <span>
                        {ctx.isFa
                          ? 'فعال‌سازی محافظت دسکتاپ امن هنگام اجرای ابزارهای مدیریتی'
                          : 'Use User Account Control (UAC) to help protect your computer'}
                      </span>
                    </label>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="vista-test-uac-btn"
                    onClick={() =>
                      requestUacElevation({
                        appName: 'Registry Editor',
                        appNameFa: 'ویرایشگر رجیستری (RegEdit)',
                        appId: 'regedit',
                        publisher: 'Microsoft Windows',
                        verified: true,
                        commandLine: 'C:\\Windows\\System32\\regedit.exe',
                        forcePrompt: true,
                        onAllow: () =>
                          emitOsNotification({
                            title: ctx.isFa ? 'اجازه تأیید شد' : 'UAC Approved',
                            body: 'Verified Microsoft publisher elevation granted (Event ID 4688).',
                            appName: 'User Account Control',
                            iconKind: 'system',
                          }),
                      })
                    }
                    className="px-3 py-1 rounded bg-[#0F5C52] hover:brightness-110 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    {ctx.isFa ? 'تست UAC تأییدشده' : 'Test Verified UAC'}
                  </button>
                  <button
                    type="button"
                    data-testid="vista-test-uac-unknown-btn"
                    onClick={() =>
                      requestUacElevation({
                        appName: 'custom_script.bat',
                        appNameFa: 'اسکریپت ناشناس (custom_script.bat)',
                        appId: 'terminal',
                        publisher: 'Unknown',
                        verified: false,
                        commandLine: 'C:\\Users\\Explorer\\Desktop\\custom_script.bat',
                        reason: ctx.isFa
                          ? 'این فایل امضای دیجیتال معتبر ندارد.'
                          : 'This file does not have a valid digital signature.',
                        forcePrompt: true,
                        onAllow: () =>
                          emitOsNotification({
                            title: ctx.isFa ? 'اجازه اسکریپت داده شد' : 'Script Elevated',
                            body: 'Unknown publisher prompt approved (Event ID 4688).',
                            appName: 'User Account Control',
                            iconKind: 'system',
                          }),
                      })
                    }
                    className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    {ctx.isFa ? 'تست ناشر ناشناس' : 'Test Unknown Publisher UAC'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* HARDWARE / SOUND / CLOCK & REGION (DEEPENED) */}
          {section === 'hardware' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-[#0F5C52]">Hardware, Volume Mixer & Folder Options</h3>
              <VolumeMixerPanel era="vista" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />
              <div className="p-3 rounded border border-slate-200 bg-[#F4FAF9] flex flex-wrap gap-2">
                <button type="button" onClick={() => { soundEngine.unlock(); soundEngine.syncVolume(); soundEngine.playStartupChime('vista'); }} className="px-3 py-1 rounded bg-[#0F5C52] text-white font-semibold cursor-pointer">Play Vista Startup</button>
                <button type="button" onClick={() => ctx.setPointerTrails(!ctx.pointerTrails)} className="px-3 py-1 rounded bg-white border border-slate-300 font-semibold cursor-pointer">Pointer Trails: {ctx.pointerTrails ? 'ON' : 'OFF'}</button>
                <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                  <option value="default">Cursor: Default</option><option value="large">Large</option><option value="dark">Dark</option><option value="inverted">Inverted</option>
                </select>
                <label className="flex items-center gap-1.5 cursor-pointer px-2"><input type="checkbox" checked={sys.energySaver} onChange={(e) => updateSys({ energySaver: e.target.checked })} /> Energy Saver</label>
              </div>
              <FolderOptionsPanel era="vista" isFa={ctx.isFa} />
            </div>
          )}

          {section === 'clock' && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-[#0F5C52]">Clock, Language, and Region (Gregorian / Jalali)</h3>
              <RegionClockPanel era="vista" isFa={ctx.isFa} setLang={ctx.setLang} />
            </div>
          )}

          {section === 'ease' && (
            <div className="space-y-3" data-testid="vista-ease-of-access">
              <div className="flex items-center gap-3 border-b border-slate-200 pb-2.5">
                <AeroControlIcon kind="easeOfAccess" size={38} />
                <div>
                  <h3 className="text-base font-semibold text-[#0F5C52]">
                    {ctx.isFa ? 'مرکز دسترسی آسان (Ease of Access)' : 'Ease of Access Center'}
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    {ctx.isFa ? 'تنظیم کنتراست بالا، فیلترهای رنگ و اندازه عناصر' : 'Optimize visual display, High Contrast, Color Filters, and cursor size.'}
                  </p>
                </div>
              </div>
              <div className="p-3 rounded border border-slate-200 bg-[#F4FAF9] space-y-2.5 text-[11px]">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{ctx.isFa ? 'کنتراست بالا (High Contrast)' : 'Turn on High Contrast'}</span>
                  <input type="checkbox" checked={sys.highContrast} onChange={(e) => updateSys({ highContrast: e.target.checked })} />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{ctx.isFa ? 'کاهش انیمیشن‌ها (Reduced Motion)' : 'Turn off all unnecessary animations'}</span>
                  <input type="checkbox" checked={sys.reducedMotion} onChange={(e) => updateSys({ reducedMotion: e.target.checked })} />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{ctx.isFa ? 'صدای مونو (Mono Audio)' : 'Enable Mono Audio'}</span>
                  <input type="checkbox" checked={sys.monoAudio} onChange={(e) => updateSys({ monoAudio: e.target.checked })} />
                </label>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="flex items-center gap-2">
                    <span>{ctx.isFa ? 'فیلتر رنگ:' : 'Color filter:'}</span>
                    <select value={sys.colorFilter} onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                      <option value="none">None</option>
                      <option value="grayscale">Grayscale</option>
                      <option value="sepia">Sepia</option>
                      <option value="inverted">Inverted</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2">
                    <span>{ctx.isFa ? 'اندازه نشانگر:' : 'Cursor:'}</span>
                    <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                      <option value="default">Default</option>
                      <option value="large">Large</option>
                      <option value="dark">Dark</option>
                      <option value="inverted">Inverted</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2">
                    <span>{ctx.isFa ? 'مقیاس نمایش:' : 'UI Scale:'}</span>
                    <select value={sys.uiScale} onChange={(e) => updateSys({ uiScale: Number(e.target.value) as UiScaleOption })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                      <option value={90}>90%</option>
                      <option value={100}>100%</option>
                      <option value={110}>110%</option>
                      <option value={125}>125%</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )}
        </main>
      </AdaptiveDrawerLayout>
    </div>
  );
};
