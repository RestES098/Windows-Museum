/**
 * Phase 5A-R1: 100% From-Scratch Authentic Windows 7 Control Panel (2009)
 * - Unmistakably distinct from Vista: Bright airy #FFFFFF root canvas (NO Vista teal sidebar on root!)
 * - Luminous sky-glass Crystal Aero Explorer chrome + Breadcrumb + live Search
 * - Exact "View by: Category | Large icons | Small icons" selector switching live between 3 views!
 * - White Flag Action Center w/ animated Troubleshooting Wizard
 * - Brick-Wall Windows Defender
 * - Live 16-Swatch Aero Glass Color & Appearance Mixer updating --aero-glass-tint live!
 * - Win 7 Blue Swoosh System + live animated WEI 7.9 + embedded Device Manager + Genuine seal
 * - Interactive Network Map, sortable Programs & Features table, Power Options, User Accounts, Sound/Clock
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { openSoundSchemeStudio } from '../../components/SoundSchemeStudioModal';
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
  useSystemSettings,
  type ColorFilterMode,
  type CursorStyleOption,
  type DnsProfileOption,
  type UiScaleOption,
} from '../../system/systemSettingsStore';
import {
  AeroControlIcon,
  Vista7DefenderBrickShieldSvg,
  Win7ActionCenterFlagSvg,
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
import type { AeroMetroCpProps } from './WinVistaAuthenticCP';

type Win7Section =
  | 'home'
  | 'action-center'
  | 'defender'
  | 'aero-color'
  | 'network'
  | 'system'
  | 'programs'
  | 'power'
  | 'users'
  | 'hardware'
  | 'clock'
  | 'ease';

const WIN7_16_GLASS_SWATCHES = [
  { name: 'Sky', hex: '#2B88D8' },
  { name: 'Twilight', hex: '#4F6BED' },
  { name: 'Sea', hex: '#0099BC' },
  { name: 'Leaf', hex: '#107C10' },
  { name: 'Lime', hex: '#498205' },
  { name: 'Sun', hex: '#FFB900' },
  { name: 'Honey', hex: '#CA5010' },
  { name: 'Frost', hex: '#88A6B8' },
  { name: 'Lavender', hex: '#8764B8' },
  { name: 'Graphite', hex: '#4A5459' },
  { name: 'Ruby', hex: '#C50F1F' },
  { name: 'Fuchsia', hex: '#C239B3' },
  { name: 'Violet', hex: '#744DA9' },
  { name: 'Bronze', hex: '#8A633E' },
  { name: 'Slate', hex: '#5D6A78' },
  { name: 'Snow', hex: '#CBD5E1' },
];

const WIN7_PROGRAMS = [
  { id: 'mse', name: 'Microsoft Security Essentials', pub: 'Microsoft Corp.', sizeMb: 12, ver: '4.10' },
  { id: 'wlive', name: 'Windows Live Essentials 2011', pub: 'Microsoft Corp.', sizeMb: 146, ver: '15.4' },
  { id: 'silver', name: 'Microsoft Silverlight', pub: 'Microsoft Corp.', sizeMb: 18, ver: '5.1' },
  { id: 'vlc', name: 'VLC Media Player 2.0', pub: 'VideoLAN', sizeMb: 42, ver: '2.0.8' },
  { id: '7zip', name: '7-Zip 9.20 (x64)', pub: 'Igor Pavlov', sizeMb: 3, ver: '9.20' },
];

export const Win7AuthenticCP: React.FC<AeroMetroCpProps> = (ctx) => {
  const mapInitial = (s?: string): Win7Section => {
    if (s === 'defender') return 'defender';
    if (s === 'action-center' || s === 'security-center') return 'action-center';
    if (s === 'device-manager' || s === 'wei') return 'system';
    return 'home';
  };

  const [viewBy, setViewBy] = useState<'category' | 'large' | 'small'>('category');
  const [history, setHistory] = useState<Win7Section[]>(() => [mapInitial(ctx.initialSection)]);
  const [histIdx, setHistIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [defState, setDefState] = useState(() => loadDefenderV2State());
  const [secOpen, setSecOpen] = useState(true);
  const [maintOpen, setMaintOpen] = useState(true);
  const [troubleshootState, setTroubleshootState] = useState<'idle' | 'running' | 'done'>('idle');
  const [sysMode, setSysMode] = useState<'overview' | 'devmgr' | 'restore' | 'multitasking'>(
    ctx.initialSection === 'device-manager' ? 'devmgr' : 'overview',
  );
  const { settings: sys, update: updateSys, triggerIdleScreensaverTest } = useSystemSettings();
  const safeUacLevel: 0 | 1 | 2 | 3 =
    sys?.uacLevel === 0 || sys?.uacLevel === 1 || sys?.uacLevel === 2 || sys?.uacLevel === 3
      ? sys.uacLevel
      : 2;
  const [weiRunning, setWeiRunning] = useState(false);
  const [weiPct, setWeiPct] = useState(0);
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
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [sortAsc, setSortAsc] = useState(true);
  const [netNode, setNetNode] = useState<'pc' | 'router' | 'internet'>('pc');
  const [powerPlan, setPowerPlan] = useState<'balanced' | 'saver' | 'high'>('balanced');
  const [draftName, setDraftName] = useState('');
  const [draftPc, setDraftPc] = useState('');
  const timerRef = useRef<number | null>(null);

  const profile = useUserProfile();
  const hw = useMemo(() => resolveEraHardwareProfile('7', '98', '8.1'), []);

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
    else if (ctx.initialSection === 'action-center' || ctx.initialSection === 'security-center') navigate('action-center');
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
  const navigate = (next: Win7Section) => {
    if (next === section) return;
    const sliced = history.slice(0, histIdx + 1);
    sliced.push(next);
    setHistory(sliced);
    setHistIdx(sliced.length - 1);
  };

  const defenderRisk = !defState.realTimeProtection;
  const activeThreats = defState.threats.filter((t) => t.status === 'active').length;
  const flagBadge: 'none' | 'warning' | 'error' = defenderRisk ? 'error' : activeThreats > 0 ? 'warning' : 'none';

  const runTroubleshooter = () => {
    setTroubleshootState('running');
    window.setTimeout(() => {
      setTroubleshootState('done');
      playHardwarePlugChime(ctx.muted);
      emitOsNotification({
        title: 'Windows 7 Action Center',
        body: 'Troubleshooting has completed! No system issues found.',
        appName: 'Action Center',
        iconKind: 'system',
      });
    }, 1200);
  };

  const runWei = () => {
    if (weiRunning) return;
    setWeiRunning(true);
    setWeiPct(10);
    let p = 10;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      p = Math.min(100, p + 18);
      setWeiPct(p);
      if (p >= 100) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setWeiRunning(false);
        playSnapPop(ctx.muted);
        emitOsNotification({
          title: 'Windows Experience Index (Win 7)',
          body: `Base Score: ${computeWeiBaseScore(hw.wei).toFixed(1)} / 7.9`,
          appName: 'System',
          iconKind: 'system',
        });
      }
    }, 240);
  };
  void runWei;

  const categories: Array<{ id: Win7Section; icon: AeroControlIconKind; en: string; fa: string; sub: string }> = [
    { id: 'action-center', icon: 'systemSecurity', en: 'System and Security', fa: 'سیستم و امنیت (Action Center)', sub: 'Review status · Windows Defender · WEI 7.9' },
    { id: 'network', icon: 'networkSharing', en: 'Network and Internet', fa: 'شبکه و اینترنت', sub: 'View network map · Status and tasks' },
    { id: 'hardware', icon: 'hardwareSound', en: 'Hardware and Sound', fa: 'سخت‌افزار و صدا', sub: 'Device Manager · Sound · Power Options' },
    { id: 'programs', icon: 'programs', en: 'Programs', fa: 'برنامه‌ها و ویژگی‌ها', sub: 'Uninstall a program' },
    { id: 'users', icon: 'userAccounts', en: 'User Accounts and Family Safety', fa: 'حساب‌های کاربری', sub: 'Change account picture · Name' },
    { id: 'aero-color', icon: 'appearance', en: 'Appearance and Personalization', fa: 'رنگ شیشه‌ای و ظاهر (16 Swatches)', sub: 'Change Aero glass color & transparency' },
    { id: 'clock', icon: 'clockRegion', en: 'Clock, Language, and Region', fa: 'ساعت، زبان و منطقه', sub: 'Change display language (FA / EN)' },
    { id: 'ease', icon: 'easeOfAccess', en: 'Ease of Access', fa: 'دسترسی آسان', sub: 'Optimize visual display · High Contrast · Color Filters' },
  ];

  const allIcons: Array<{ id: Win7Section; node: React.ReactNode; label: string }> = [
    { id: 'action-center', node: <Win7ActionCenterFlagSvg size={viewBy === 'small' ? 20 : 32} badge={flagBadge} />, label: 'Action Center' },
    { id: 'aero-color', node: <AeroControlIcon kind="personalizeBrush" size={viewBy === 'small' ? 20 : 32} />, label: 'Window Color' },
    { id: 'clock', node: <AeroControlIcon kind="clockRegion" size={viewBy === 'small' ? 20 : 32} />, label: 'Date and Time' },
    { id: 'system', node: <AeroControlIcon kind="deviceManager" size={viewBy === 'small' ? 20 : 32} />, label: 'Device Manager' },
    { id: 'aero-color', node: <AeroControlIcon kind="display" size={viewBy === 'small' ? 20 : 32} />, label: 'Display' },
    { id: 'ease', node: <AeroControlIcon kind="easeOfAccess" size={viewBy === 'small' ? 20 : 32} />, label: 'Ease of Access' },
    { id: 'hardware', node: <AeroControlIcon kind="mouse" size={viewBy === 'small' ? 20 : 32} />, label: 'Mouse' },
    { id: 'network', node: <AeroControlIcon kind="networkSharing" size={viewBy === 'small' ? 20 : 32} />, label: 'Network & Sharing' },
    { id: 'system', node: <AeroControlIcon kind="systemSecurity" size={viewBy === 'small' ? 20 : 32} />, label: 'Performance (WEI)' },
    { id: 'power', node: <AeroControlIcon kind="powerOptions" size={viewBy === 'small' ? 20 : 32} />, label: 'Power Options' },
    { id: 'programs', node: <AeroControlIcon kind="programs" size={viewBy === 'small' ? 20 : 32} />, label: 'Programs & Features' },
    { id: 'clock', node: <AeroControlIcon kind="clockRegion" size={viewBy === 'small' ? 20 : 32} />, label: 'Region & Language' },
    { id: 'hardware', node: <AeroControlIcon kind="soundSpeaker" size={viewBy === 'small' ? 20 : 32} />, label: 'Sound' },
    { id: 'system', node: <AeroControlIcon kind="pcNode" size={viewBy === 'small' ? 20 : 32} />, label: 'System' },
    { id: 'users', node: <AeroControlIcon kind="userAccounts" size={viewBy === 'small' ? 20 : 32} />, label: 'User Accounts' },
    { id: 'defender', node: <Vista7DefenderBrickShieldSvg size={viewBy === 'small' ? 20 : 32} status={defenderRisk ? 'risk' : activeThreats > 0 ? 'warning' : 'protected'} />, label: 'Windows Defender' },
  ];

  const q = search.trim().toLowerCase();
  const visibleCats = q ? categories.filter((c) => `${c.en} ${c.fa} ${c.sub}`.toLowerCase().includes(q)) : categories;
  const visibleIcons = q ? allIcons.filter((i) => i.label.toLowerCase().includes(q)) : allIcons;

  const sectionLabel: Record<Win7Section, string> = {
    home: 'Control Panel',
    'action-center': 'Action Center',
    defender: 'Windows Defender',
    'aero-color': 'Window Color and Appearance',
    network: 'Network and Sharing Center',
    system: 'System',
    programs: 'Programs and Features',
    power: 'Power Options',
    users: 'User Accounts',
    hardware: 'Hardware and Sound',
    clock: 'Clock, Language, and Region',
    ease: 'Ease of Access Center',
  };

  const sortedPrograms = useMemo(() => {
    return [...WIN7_PROGRAMS].sort((a, b) => (sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
  }, [sortAsc]);

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win7-authentic-cp"
      className="h-full w-full min-h-0 flex flex-col overflow-hidden bg-white text-slate-900 text-xs select-none"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      {/* Win 7 Crystal Aero Top Bar */}
      <div
        dir="ltr"
        className="shrink-0 px-3 py-2 flex flex-wrap items-center gap-2 border-b border-[#B7D0EA]"
        style={{
          background: 'linear-gradient(180deg, #EAF4FD 0%, #D4E7FA 55%, #C6DEF7 100%)',
        }}
      >
        <div className="flex items-center rounded-full border border-[#7DA2CE] bg-white/75 overflow-hidden shrink-0">
          <button
            type="button"
            disabled={histIdx === 0}
            onClick={() => setHistIdx((i) => Math.max(0, i - 1))}
            className="px-2 py-0.5 hover:bg-sky-200 disabled:opacity-35 cursor-pointer font-bold text-[#003366]"
          >
            {'<'}
          </button>
          <span className="w-px h-4 bg-[#B7D0EA]" />
          <button
            type="button"
            disabled={histIdx >= history.length - 1}
            onClick={() => setHistIdx((i) => Math.min(history.length - 1, i + 1))}
            className="px-2 py-0.5 hover:bg-sky-200 disabled:opacity-35 cursor-pointer font-bold text-[#003366]"
          >
            {'>'}
          </button>
        </div>

        {/* Sky-Glass Breadcrumb */}
        <div className="flex-1 min-w-[160px] flex items-center gap-1.5 px-2.5 py-1 bg-white/95 border border-[#9BB9D9] rounded-[3px] text-[11px]">
          <button type="button" onClick={() => navigate('home')} className="hover:underline text-[#003366] font-semibold cursor-pointer">
            Control Panel
          </button>
          {section !== 'home' && (
            <>
              <span className="text-slate-400">▸</span>
              <span className="font-semibold truncate">{sectionLabel[section]}</span>
            </>
          )}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={ctx.isFa ? 'جستجو در ویندوز ۷...' : 'Search Control Panel'}
          className="w-40 sm:w-48 px-2.5 py-1 bg-white/95 border border-[#9BB9D9] rounded-[3px] text-[11px] outline-none select-text"
        />
      </div>

      {/* Main White Win 7 Canvas (NO Vista teal sidebar on root!) */}
      <main className="flex-1 min-h-0 overflow-y-auto bg-white p-4">
        {section === 'home' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <h2 className="text-base font-semibold text-[#003399]">
                {ctx.isFa ? 'تنظیمات کامپیوتر شما (Windows 7)' : 'Adjust your computer\'s settings'}
              </h2>
              <label className="flex items-center gap-1.5 text-[11px]">
                <span className="text-slate-600">{ctx.isFa ? 'نحوه نمایش:' : 'View by:'}</span>
                <select
                  value={viewBy}
                  onChange={(e) => setViewBy(e.target.value as typeof viewBy)}
                  className="px-2 py-0.5 bg-white border border-[#9BB9D9] rounded-[2px] cursor-pointer"
                >
                  <option value="category">Category</option>
                  <option value="large">Large icons</option>
                  <option value="small">Small icons</option>
                </select>
              </label>
            </div>

            {viewBy === 'category' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visibleCats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate(cat.id)}
                    className="p-2.5 rounded border border-transparent hover:border-[#B8D6FB] hover:bg-[#F2F7FE] flex items-start gap-3 text-start cursor-pointer"
                  >
                    {cat.id === 'action-center' ? (
                      <Win7ActionCenterFlagSvg size={40} badge={flagBadge} className="shrink-0" />
                    ) : (
                      <AeroControlIcon kind={cat.icon} size={40} className="shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[#0066CC]">
                        {ctx.isFa ? cat.fa : cat.en}
                      </div>
                      <div className="text-[10px] text-[#008000] mt-0.5 leading-snug">{cat.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {viewBy === 'large' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {visibleIcons.map((item, i) => (
                  <button
                    key={`${item.label}-${i}`}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className="p-2.5 rounded border border-transparent hover:border-[#B8D6FB] hover:bg-[#F2F7FE] flex items-center gap-2.5 text-start cursor-pointer"
                  >
                    <div className="shrink-0">{item.node}</div>
                    <span className="text-[11px] text-[#003399] font-medium leading-tight">{item.label}</span>
                  </button>
                ))}
              </div>
            )}

            {viewBy === 'small' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                {visibleIcons.map((item, i) => (
                  <button
                    key={`${item.label}-${i}`}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className="px-2 py-1 rounded border border-transparent hover:border-[#B8D6FB] hover:bg-[#F2F7FE] flex items-center gap-2 text-start cursor-pointer"
                  >
                    <div className="shrink-0">{item.node}</div>
                    <span className="text-[11px] text-[#003399] truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACTION CENTER (WHITE FLAG + ANIMATED TROUBLESHOOTER) */}
        {section === 'action-center' && (
          <div className="space-y-3" data-testid="win7-action-center">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <Win7ActionCenterFlagSvg size={44} badge={flagBadge} />
                <div>
                  <h3 className="text-base font-semibold text-[#003399]">Action Center</h3>
                  <p className="text-[11px] text-slate-600">Review recent messages and resolve problems with your computer.</p>
                </div>
              </div>
              <button type="button" onClick={() => navigate('defender')} className="px-3 py-1.5 rounded bg-[#0066CC] text-white font-semibold cursor-pointer">
                Open Windows Defender
              </button>
            </div>

            <div className="border border-slate-200 rounded overflow-hidden">
              <button
                type="button"
                onClick={() => setSecOpen((v) => !v)}
                className="w-full px-3 py-2 bg-[#EEF5FC] flex items-center justify-between font-bold text-[#003399] cursor-pointer"
              >
                <span>Security</span>
                <span>{secOpen ? '−' : '+'}</span>
              </button>
              {secOpen && (
                <div className="p-3 bg-white space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>Windows Defender Real-Time Protection:</span>
                    <button type="button" onClick={() => navigate('defender')} className={`font-bold cursor-pointer hover:underline ${defenderRisk ? 'text-red-600' : 'text-emerald-700'}`}>
                      {defenderRisk ? 'OFF — Open Defender to enable' : activeThreats > 0 ? `${activeThreats} nostalgic threat(s) detected` : 'ON & Protected'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Windows Firewall:</span>
                    <span className="font-semibold text-emerald-700">On</span>
                  </div>
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded overflow-hidden">
              <button
                type="button"
                onClick={() => setMaintOpen((v) => !v)}
                className="w-full px-3 py-2 bg-[#EEF5FC] flex items-center justify-between font-bold text-[#003399] cursor-pointer"
              >
                <span>Maintenance</span>
                <span>{maintOpen ? '−' : '+'}</span>
              </button>
              {maintOpen && (
                <div className="p-3 bg-white flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div>
                    <div className="font-bold">Troubleshooting</div>
                    <div className="text-slate-600">
                      {troubleshootState === 'idle' && 'Find and fix common Windows 7 Aero, audio, and network problems.'}
                      {troubleshootState === 'running' && 'Detecting problems... checking Aero Glass & network services...'}
                      {troubleshootState === 'done' && 'Troubleshooting has completed! No issues were detected.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={troubleshootState === 'running'}
                    onClick={runTroubleshooter}
                    className="px-3 py-1 rounded border border-[#7DA2CE] bg-[#EAF4FD] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {troubleshootState === 'running' ? 'Running...' : 'Run Troubleshooter'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'defender' && (
          <LiveDefenderEngine
            variant="win7"
            isFa={ctx.isFa}
            muted={ctx.muted}
            onBack={() => navigate('action-center')}
          />
        )}

        {/* LIVE 16-SWATCH AERO GLASS COLOR MIXER */}
        {section === 'aero-color' && (
          <div className="space-y-4" data-testid="win7-aero-color-mixer">
            <h3 className="text-base font-semibold text-[#003399]">
              {ctx.isFa ? 'میکسر ۱۶ رنگ شیشه‌ای ویندوز ۷ (Aero Glass)' : 'Window Color and Appearance'}
            </h3>
            <p className="text-[11px] text-slate-600">
              {ctx.isFa
                ? 'با کلیک روی هر رنگ، نوار عنوان پنجره‌ها و رنگ شیشه‌ای سیستم زنده تغییر می‌کند.'
                : 'Change the color of your window borders, Start menu, and taskbar live.'}
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {WIN7_16_GLASS_SWATCHES.map((sw) => {
                const active = ctx.aeroGlassTint.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => {
                      ctx.setAeroGlassTint(sw.hex);
                      playSnapPop(ctx.muted);
                    }}
                    className={`h-11 rounded border relative overflow-hidden cursor-pointer ${
                      active ? 'border-[#003399] ring-2 ring-sky-400' : 'border-black/25 hover:brightness-105'
                    }`}
                    style={{ background: sw.hex }}
                  >
                    <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/45 to-transparent" />
                    <span className="sr-only">{sw.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-3 rounded border border-slate-200 bg-[#F4F8FD] space-y-2.5">
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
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
                  className="w-full max-w-md"
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => ctx.setCrtEnabled(!ctx.crtEnabled)} className="px-3 py-1 rounded bg-white border border-slate-300 font-semibold cursor-pointer">CRT: {ctx.crtEnabled ? 'ON' : 'OFF'}</button>
                <button type="button" onClick={ctx.onTriggerDegauss} className="px-3 py-1 rounded bg-white border border-slate-300 font-semibold cursor-pointer">DEGAUSS</button>
                <button type="button" onClick={() => { ctx.setNightLight(!ctx.nightLight); updateSys({ nightLightEnabled: !ctx.nightLight }); }} className="px-3 py-1 rounded bg-white border border-slate-300 font-semibold cursor-pointer">Night Light: {ctx.nightLight ? 'ON' : 'OFF'}</button>
              </div>
              <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-200 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.taskbarAutoHide} onChange={(e) => updateSys({ taskbarAutoHide: e.target.checked })} /> Auto-hide taskbar</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.taskbarSmallButtons} onChange={(e) => updateSys({ taskbarSmallButtons: e.target.checked })} /> Use small taskbar buttons</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.aeroPeekEnabled} onChange={(e) => updateSys({ aeroPeekEnabled: e.target.checked })} /> Use Aero Peek</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.clockShowSeconds} onChange={(e) => updateSys({ clockShowSeconds: e.target.checked })} /> Show seconds</label>
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 bg-[#F4F8FD] space-y-3">
              <div className="font-bold text-[#003399]">Screen Saver, ClearType & Folder Options</div>
              <ScreenSaverStudio era="7" isFa={ctx.isFa} />
              <button
                type="button"
                data-testid="screensaver-test-idle-7"
                onClick={triggerIdleScreensaverTest}
                className="px-3 py-1 bg-white border border-[#7DA2CE] rounded text-[11px] font-semibold text-[#003399] hover:bg-sky-50 cursor-pointer"
              >
                {ctx.isFa ? 'تست خودکار (۵ ثانیه)' : 'Test Auto-Idle (5s)'}
              </button>
              <ClearTypeTunerPanel era="7" isFa={ctx.isFa} />
              <FolderOptionsPanel era="7" isFa={ctx.isFa} />
            </div>
          </div>
        )}

        {/* SYSTEM (BLUE SWOOSH + WEI 7.9 + DEVICE MANAGER) */}
        {section === 'system' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
              <button type="button" onClick={() => setSysMode('overview')} className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'overview' ? 'bg-[#0066CC] text-white' : 'bg-slate-100'}`}>
                System & WEI (7.9)
              </button>
              <button type="button" onClick={() => setSysMode('devmgr')} className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'devmgr' ? 'bg-[#0066CC] text-white' : 'bg-slate-100'}`}>
                Device Manager
              </button>
              <button type="button" onClick={() => setSysMode('restore')} className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'restore' ? 'bg-[#0066CC] text-white' : 'bg-slate-100'}`}>
                System Protection
              </button>
              <button type="button" onClick={() => setSysMode('multitasking')} className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${sysMode === 'multitasking' ? 'bg-[#0066CC] text-white' : 'bg-slate-100'}`}>
                Aero Snap / Shake
              </button>
            </div>

            {sysMode === 'restore' ? (
              <SystemRestorePanel era="7" isFa={ctx.isFa} muted={ctx.muted} />
            ) : sysMode === 'multitasking' ? (
              <div className="p-3 rounded border border-slate-200 bg-[#F4F8FD] space-y-2 text-[11px]">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.snapEnabled} onChange={(e) => updateSys({ snapEnabled: e.target.checked })} /> Enable Aero Snap drag-to-edge</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.aeroShakeEnabled} onChange={(e) => updateSys({ aeroShakeEnabled: e.target.checked })} /> Enable Aero Shake minimize/restore</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.aeroPeekEnabled} onChange={(e) => updateSys({ aeroPeekEnabled: e.target.checked })} /> Enable Aero Peek desktop preview</label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={sys.reducedMotion} onChange={(e) => updateSys({ reducedMotion: e.target.checked })} /> Disable animations (Best performance)</label>
              </div>
            ) : sysMode === 'overview' ? (
              <div className="space-y-3">
                <div className="p-4 rounded-lg bg-gradient-to-r from-[#0B57A4] via-[#1C84E1] to-[#68B7F7] text-white flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-lg font-light tracking-wide">Windows 7 Ultimate</div>
                    <div className="text-[11px] opacity-95">{hw.cpu} · {hw.ram} · {hw.build}</div>
                    <div className="mt-1 inline-block px-2 py-0.5 bg-white/20 rounded text-[10px] font-semibold">
                      Genuine Microsoft Software · Activated
                    </div>
                  </div>
                  <div className="bg-white text-[#0B57A4] px-3 py-2 rounded text-center shadow">
                    <div className="text-[10px] font-semibold">WEI Score</div>
                    <div className="text-2xl font-extrabold">{computeWeiBaseScore(hw.wei).toFixed(1)}</div>
                    <div className="text-[9px]">of 7.9</div>
                  </div>
                </div>
                <div className="p-3 rounded border border-slate-200 bg-[#F4F8FD] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Windows Experience Index (1.0 – 7.9)</span>
                    <button type="button" disabled={weiRunning} onClick={() => openWeiBenchmark('7')} className="px-3 py-1 rounded bg-[#0066CC] text-white font-semibold cursor-pointer disabled:opacity-60">
                      {weiRunning ? `Running ${weiPct}%` : 'Re-run assessment (3D)'}
                    </button>
                  </div>
                  <div className="h-2 bg-slate-200 rounded overflow-hidden">
                    <div className="h-full bg-sky-500 transition-all" style={{ width: `${weiRunning ? weiPct : 100}%` }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="border border-slate-300 rounded p-2 max-h-64 overflow-y-auto space-y-1">
                  {hw.categories.map((cat) => (
                    <div key={cat.id}>
                      <button
                        type="button"
                        onClick={() => setExpandedCats((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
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
                            className={`w-full text-start ps-5 py-0.5 rounded truncate cursor-pointer ${
                              selectedDev?.id === d.id ? 'bg-[#0066CC] text-white' : 'hover:bg-slate-100'
                            }`}
                          >
                            {d.name}
                          </button>
                        ))}
                    </div>
                  ))}
                </div>
                <div className="border border-slate-300 rounded p-3 bg-[#F4F8FD] space-y-2 text-[11px]">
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
                        className="px-3 py-1 rounded bg-[#0066CC] text-white font-semibold cursor-pointer"
                      >
                        Update Driver Software
                      </button>
                    </>
                  ) : (
                    <div className="text-slate-600">Select a device to inspect resources and update drivers.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* NETWORK MAP */}
        {section === 'network' && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#003399]">Network and Sharing Center</h3>
            <div className="p-4 rounded border border-[#B7D0EA] bg-[#F4F8FD] space-y-3">
              <div className="flex items-center justify-between gap-2 max-w-lg mx-auto">
                {(['pc', 'router', 'internet'] as const).map((node, idx) => (
                  <React.Fragment key={node}>
                    <button
                      type="button"
                      onClick={() => setNetNode(node)}
                      className={`p-2 rounded flex flex-col items-center gap-1 cursor-pointer ${netNode === node ? 'bg-sky-200 ring-2 ring-sky-500' : 'hover:bg-white'}`}
                    >
                      <AeroControlIcon kind={node === 'pc' ? 'pcNode' : node === 'router' ? 'routerNode' : 'globeNode'} size={36} />
                      <span className="text-[10px] font-bold">{node === 'pc' ? profile.computerName : node === 'router' ? 'Home Network' : 'Internet'}</span>
                    </button>
                    {idx < 2 && <div className="flex-1 h-0.5 bg-sky-500" />}
                  </React.Fragment>
                ))}
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded text-[11px] font-mono">
                {netNode === 'pc' && `Adapter: Realtek PCIe GbE · IP: 192.168.1.77 · Connected`}
                {netNode === 'router' && `Homegroup: Joined · Gateway: 192.168.1.1`}
                {netNode === 'internet' && `Internet Access: ${sys.airplaneMode ? 'OFFLINE (Airplane Mode)' : 'Connected (IPv4 & IPv6)'}`}
              </div>
              <div className="flex flex-wrap gap-2 items-center text-[11px]">
                <button
                  type="button"
                  onClick={() => updateSys({ airplaneMode: !sys.airplaneMode, wifiEnabled: sys.airplaneMode })}
                  className={`px-3 py-1 rounded font-semibold cursor-pointer ${sys.airplaneMode ? 'bg-amber-500 text-white' : 'bg-white border border-slate-300'}`}
                >
                  {sys.airplaneMode ? 'Offline / Airplane ON' : 'Wi-Fi ON (Set Offline)'}
                </button>
                <select value={sys.dnsProfile} onChange={(e) => updateSys({ dnsProfile: e.target.value as DnsProfileOption })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                  <option value="auto">DNS: Auto</option><option value="1.1.1.1">1.1.1.1</option><option value="8.8.8.8">8.8.8.8</option><option value="local">Local</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* SORTABLE MULTI-COLUMN PROGRAMS & FEATURES TABLE */}
        {section === 'programs' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#003399]">Programs and Features</h3>
              {removedIds.length > 0 && (
                <button type="button" onClick={() => setRemovedIds([])} className="px-2.5 py-1 bg-slate-200 rounded text-[11px] font-semibold cursor-pointer">
                  Restore All
                </button>
              )}
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-[11px] border-collapse">
                <thead className="bg-[#EEF5FC] text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="text-start px-3 py-1.5">
                      <button type="button" onClick={() => setSortAsc((v) => !v)} className="font-bold cursor-pointer">
                        Name {sortAsc ? '▲' : '▼'}
                      </button>
                    </th>
                    <th className="text-start px-3 py-1.5">Publisher</th>
                    <th className="text-start px-3 py-1.5">Size</th>
                    <th className="text-end px-3 py-1.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {sortedPrograms.map((p) => {
                    const gone = removedIds.includes(p.id);
                    return (
                      <tr key={p.id}>
                        <td className={`px-3 py-2 font-semibold ${gone ? 'line-through text-slate-400' : ''}`}>{p.name}</td>
                        <td className="px-3 py-2 text-slate-600">{p.pub}</td>
                        <td className="px-3 py-2 font-mono">{p.sizeMb} MB</td>
                        <td className="px-3 py-2 text-end">
                          <button
                            type="button"
                            disabled={gone}
                            onClick={() => {
                              setRemovedIds((prev) => [...prev, p.id]);
                              playHardwarePlugChime(ctx.muted);
                            }}
                            className="px-2 py-0.5 border border-slate-300 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer disabled:opacity-40"
                          >
                            {gone ? 'Removed' : 'Uninstall'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* POWER OPTIONS */}
        {section === 'power' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#003399]">Power Options</h3>
            {(['balanced', 'saver', 'high'] as const).map((id) => (
              <label key={id} className={`p-3 rounded border flex items-center gap-2.5 cursor-pointer ${powerPlan === id ? 'border-[#0066CC] bg-sky-50' : 'border-slate-200'}`}>
                <input type="radio" name="w7-power" checked={powerPlan === id} onChange={() => setPowerPlan(id)} />
                <span className="font-semibold capitalize">{id === 'balanced' ? 'Balanced (recommended)' : id === 'saver' ? 'Power saver' : 'High performance'}</span>
              </label>
            ))}
          </div>
        )}

        {/* USER ACCOUNTS */}
        {section === 'users' && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#003399]">User Accounts</h3>
            <div className="flex flex-wrap items-center gap-4 p-3 rounded border border-slate-200 bg-[#F4F8FD]">
              <EraAvatarSvg era="7" avatarId={profile?.eraAvatars?.['7'] ?? 'flower'} displayName={profile?.displayName ?? 'Explorer'} size={56} />
              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <input type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} className="w-full max-w-xs px-2 py-1 border border-slate-300 rounded bg-white select-text" />
                <input type="text" value={draftPc} onChange={(e) => setDraftPc(e.target.value)} className="w-full max-w-xs px-2 py-1 border border-slate-300 rounded bg-white font-mono select-text" />
                <button
                  type="button"
                  onClick={() => {
                    saveUserProfile({ displayName: draftName, computerName: draftPc });
                    playSnapPop(ctx.muted);
                  }}
                  className="px-3 py-1 rounded bg-[#0066CC] text-white font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {ERA_AVATARS['7'].map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => {
                    saveUserProfile({ eraAvatars: { ...(profile?.eraAvatars ?? {}), '7': av.id } });
                    playSnapPop(ctx.muted);
                  }}
                  className={`p-2 rounded border flex flex-col items-center gap-1 cursor-pointer ${
                    (profile?.eraAvatars?.['7'] ?? 'flower') === av.id ? 'border-[#0066CC] bg-sky-50' : 'border-slate-200'
                  }`}
                >
                  <EraAvatarSvg era="7" avatarId={av.id} displayName={profile?.displayName ?? 'Explorer'} size={38} />
                  <span className="text-[10px]">{ctx.isFa ? av.labelFa : av.label}</span>
                </button>
              ))}
            </div>
            <div className="p-3.5 rounded border border-sky-200 bg-[#F4F8FD] space-y-3">
              <div className="font-bold text-[12px] text-[#003399]">
                {ctx.isFa ? 'تنظیمات کنترل حساب کاربری ویندوز ۷ (اسلایدر ۴ سطحی)' : 'Change User Account Control (UAC) Settings'}
              </div>
              <div className="flex flex-col sm:flex-row gap-4 items-stretch">
                {/* Authentic Vertical 4-Level Win 7 UAC Slider */}
                <div className="flex items-center gap-3 p-2.5 rounded border border-slate-300 bg-white shrink-0">
                  <div className="flex flex-col justify-between h-28 text-[9.5px] text-slate-600 font-semibold text-end">
                    <span className={safeUacLevel === 3 ? 'text-[#0066CC]' : ''}>Always</span>
                    <span className={safeUacLevel === 2 ? 'text-[#0066CC]' : ''}>Default</span>
                    <span className={safeUacLevel === 1 ? 'text-[#0066CC]' : ''}>No dim</span>
                    <span className={safeUacLevel === 0 ? 'text-rose-600' : ''}>Never</span>
                  </div>
                  <input
                    type="range"
                    data-testid="win7-uac-slider"
                    min={0}
                    max={3}
                    step={1}
                    value={safeUacLevel}
                    onChange={(e) => {
                      const nextLevel = Number(e.target.value) as 0 | 1 | 2 | 3;
                      updateSys({ uacLevel: nextLevel, uacEnabled: nextLevel > 0 });
                    }}
                    aria-label="User Account Control notification level"
                    className="h-28 accent-[#0066CC] cursor-pointer"
                    style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between gap-2 text-[11px]">
                  <div className="p-2.5 rounded border border-slate-200 bg-white space-y-1">
                    <div className="font-bold text-[#003399]">
                      {safeUacLevel === 3
                        ? ctx.isFa ? 'سطح ۳: همیشه اطلاع بده (تاریک‌سازی دسکتاپ)' : 'Level 3 — Always notify (dim my desktop)'
                        : safeUacLevel === 2
                          ? ctx.isFa ? 'سطح ۲ (پیش‌فرض): هنگام تغییر برنامه‌ها اطلاع بده + تاریک‌سازی' : 'Level 2 (Default) — Notify when apps try to make changes (dim)'
                          : safeUacLevel === 1
                            ? ctx.isFa ? 'سطح ۱: اطلاع بده بدون تاریک‌سازی دسکتاپ' : 'Level 1 — Notify without dimming my desktop'
                            : ctx.isFa ? 'سطح ۰: هرگز اطلاع نده (توصیه نمی‌شود)' : 'Level 0 — Never notify (not recommended)'}
                    </div>
                    <div className="text-[10.5px] text-slate-600 leading-snug">
                      {safeUacLevel === 3
                        ? 'Prompts on Secure Desktop whenever programs install or you change Windows settings.'
                        : safeUacLevel === 2
                          ? 'Recommended. Prompts on dimmed Secure Desktop only when apps try to make changes.'
                          : safeUacLevel === 1
                            ? 'Shows UAC dialog WITHOUT dimming your desktop background.'
                            : 'UAC prompts are bypassed and logged as Event ID 4672.'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="win7-test-uac-btn"
                      onClick={() =>
                        requestUacElevation({
                          appName: 'Registry Editor',
                          appNameFa: 'ویرایشگر رجیستری (RegEdit)',
                          appId: 'regedit',
                          publisher: 'Microsoft Windows',
                          verified: true,
                          commandLine: 'C:\\Windows\\System32\\regedit.exe',
                          isAppChange: true,
                          onAllow: () =>
                            emitOsNotification({
                              title: ctx.isFa ? 'اجازه تأیید شد' : 'UAC Approved',
                              body:
                                safeUacLevel === 0
                                  ? 'Level 0 bypassed prompt automatically (Event ID 4672).'
                                  : `Verified publisher approved at Level ${safeUacLevel} (Event ID 4688).`,
                              appName: 'User Account Control',
                              iconKind: 'system',
                            }),
                        })
                      }
                      className="px-3 py-1 rounded bg-[#0066CC] hover:brightness-110 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      {ctx.isFa ? 'تست UAC تأییدشده' : 'Test Verified UAC'}
                    </button>
                    <button
                      type="button"
                      data-testid="win7-test-uac-unknown-btn"
                      onClick={() =>
                        requestUacElevation({
                          appName: 'custom_script.bat',
                          appNameFa: 'اسکریپت ناشناس (custom_script.bat)',
                          appId: 'terminal',
                          publisher: 'Unknown',
                          verified: false,
                          commandLine: 'C:\\Users\\Explorer\\Desktop\\custom_script.bat',
                          reason: ctx.isFa
                            ? 'این برنامه امضای دیجیتال معتبر ندارد.'
                            : 'Program publisher could not be verified.',
                          isAppChange: true,
                          onAllow: () =>
                            emitOsNotification({
                              title: ctx.isFa ? 'اجازه اسکریپت داده شد' : 'Script Elevated',
                              body:
                                safeUacLevel === 0
                                  ? 'Level 0 bypassed prompt (Event ID 4672).'
                                  : `Unknown publisher approved at Level ${safeUacLevel} (Event ID 4688).`,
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
            </div>
          </div>
        )}

        {/* HARDWARE / SOUND / CLOCK (DEEPENED) */}
        {section === 'hardware' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#003399]">Hardware, Volume Mixer & Mouse</h3>
            <VolumeMixerPanel era="7" isFa={ctx.isFa} muted={ctx.muted} setMuted={ctx.setMuted} />
            <div className="p-3 rounded border border-slate-200 bg-[#F4F8FD] flex flex-wrap gap-2 items-center text-[11px]">
              <button type="button" onClick={() => { soundEngine.unlock(); soundEngine.syncVolume(); soundEngine.playStartupChime('7'); }} className="px-3 py-1 rounded bg-[#0066CC] text-white font-semibold cursor-pointer">Play Win 7 Startup</button>
              <button type="button" onClick={openSoundSchemeStudio} className="px-3 py-1 rounded bg-[#0F766E] text-white font-semibold cursor-pointer">
                {ctx.isFa ? 'استودیوی صدای ۹ نسل' : '9-Era Sound Studio'}
              </button>
              <button type="button" onClick={() => ctx.setPointerTrails(!ctx.pointerTrails)} className="px-3 py-1 rounded bg-white border border-slate-300 font-semibold cursor-pointer">Pointer Trails: {ctx.pointerTrails ? 'ON' : 'OFF'}</button>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.mouseSwapButtons} onChange={(e) => updateSys({ mouseSwapButtons: e.target.checked })} /> Swap buttons</label>
              <select value={sys.cursorStyle} onChange={(e) => updateSys({ cursorStyle: e.target.value as CursorStyleOption })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                <option value="default">Cursor: Default</option><option value="large">Large</option><option value="dark">Dark</option><option value="inverted">Inverted</option>
              </select>
              <select value={sys.colorFilter} onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })} className="px-2 py-1 bg-white border border-slate-300 rounded">
                <option value="none">Filter: None</option><option value="grayscale">Grayscale</option><option value="sepia">Sepia</option><option value="inverted">Inverted</option>
              </select>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sys.energySaver} onChange={(e) => updateSys({ energySaver: e.target.checked })} /> Energy Saver</label>
            </div>
          </div>
        )}

        {section === 'clock' && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#003399]">Clock, Language, and Region (Gregorian / Jalali)</h3>
            <RegionClockPanel era="7" isFa={ctx.isFa} setLang={ctx.setLang} />
          </div>
        )}

        {section === 'ease' && (
          <div className="space-y-3" data-testid="win7-ease-of-access">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-2.5">
              <AeroControlIcon kind="easeOfAccess" size={40} />
              <div>
                <h3 className="text-base font-semibold text-[#003399]">
                  {ctx.isFa ? 'مرکز دسترسی آسان (Ease of Access Center)' : 'Ease of Access Center'}
                </h3>
                <p className="text-[11px] text-slate-600">
                  {ctx.isFa ? 'بهینه‌سازی نمایش، کنتراست بالا، فیلترهای رنگ و اندازه عناصر' : 'Always scan this section to optimize visual display, High Contrast, and Color Filters.'}
                </p>
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 bg-[#F4F8FD] space-y-2.5 text-[11px]">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>{ctx.isFa ? 'کنتراست بالا (High Contrast)' : 'Turn on High Contrast'}</span>
                <input type="checkbox" checked={sys.highContrast} onChange={(e) => updateSys({ highContrast: e.target.checked })} />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>{ctx.isFa ? 'کاهش انیمیشن‌ها (Reduced Motion)' : 'Turn off unnecessary animations'}</span>
                <input type="checkbox" checked={sys.reducedMotion} onChange={(e) => updateSys({ reducedMotion: e.target.checked })} />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>{ctx.isFa ? 'صدای مونو (Mono Audio)' : 'Turn on Mono Audio'}</span>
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
                  <span>{ctx.isFa ? 'نشانگر:' : 'Cursor:'}</span>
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
    </div>
  );
};
