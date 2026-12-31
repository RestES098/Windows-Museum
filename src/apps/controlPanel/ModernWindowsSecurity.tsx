/**
 * Phase 5A-R2: Complete Interactive Modern Windows Security App (Win 10 & Win 11)
 * - Unmistakably distinct skins:
 *   - win10: Sharp flat rail, 2px cards, exact Win 10 Flat Modern Blue Shield
 *   - win11: Frosted Fluent 2 Mica rail, rounded-xl cards, exact Win 11 3D Gradient Blue Shield
 * - All 7 Protection Areas:
 *   1. Virus & threat protection (Quick / Full / Custom / Offline scan, Quarantine, Allow, History, Updates)
 *   2. Account protection
 *   3. Firewall & network protection (3 live profiles: Domain / Private / Public firing EraNotificationToast)
 *   4. App & browser control (SmartScreen)
 *   5. Device security (TPM 2.0, Secure Boot, live Core Isolation / Memory Integrity HVCI toggle)
 *   6. Device performance & health
 *   7. Family options
 */
import React, { useEffect, useRef, useState } from 'react';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  ModernSecAreaIcon,
  Win10SecurityShieldSvg,
  Win11SecurityShieldSvg,
  type ModernSecAreaKind,
} from './ModernSettingsIcons';

export interface ModernThreatItem {
  id: string;
  name: string;
  category: string;
  path: string;
  severity: 'High' | 'Medium';
  status: 'active' | 'quarantined' | 'allowed' | 'removed';
}

export interface ModernSecState {
  realTime: boolean;
  cloudDelivered: boolean;
  tamperProtection: boolean;
  firewallDomain: boolean;
  firewallPrivate: boolean;
  firewallPublic: boolean;
  memoryIntegrity: boolean;
  smartScreen: boolean;
  intelVersion: string;
  lastScanAt: string | null;
  threats: ModernThreatItem[];
}

export const MODERN_SEC_KEY = 'win_sim_modern_sec_v1';
export const MODERN_SEC_EVENT = 'wes:modern-sec-change';

const DEFAULT_THREATS: ModernThreatItem[] = [
  {
    id: 'ie6-toolbar-archive',
    name: 'PUA:Win32/IE6ToolbarArchive',
    category: 'Potentially Unwanted App',
    path: 'C:\\Windows\\System32\\Museum\\IE6ToolbarArchive.dll',
    severity: 'Medium',
    status: 'active',
  },
  {
    id: 'retro-keygen-museum',
    name: 'Tool:Win32/RetroKeygenMuseum',
    category: 'Legacy Emulator Utility',
    path: 'C:\\Users\\Museum\\Downloads\\Winamp_SkinPack_2004.exe',
    severity: 'High',
    status: 'active',
  },
];

const WIN10_11_SCAN_PATHS = [
  'C:\\Windows\\System32\\ntoskrnl.exe',
  'C:\\Windows\\System32\\dwm.exe',
  'C:\\Windows\\SystemApps\\ShellExperienceHost.exe',
  'C:\\Program Files\\WindowsApps\\Microsoft.WindowsStore.exe',
  'C:\\Windows\\System32\\Museum\\IE6ToolbarArchive.dll',
  'C:\\Windows\\System32\\SecurityHealthService.exe',
  'C:\\Windows\\System32\\drivers\\hvax64.exe',
  'C:\\Users\\Museum\\Downloads\\Winamp_SkinPack_2004.exe',
  'C:\\Windows\\System32\\conhost.exe',
  'C:\\Windows\\explorer.exe',
];

function defaultModernSecState(): ModernSecState {
  return {
    realTime: true,
    cloudDelivered: true,
    tamperProtection: true,
    firewallDomain: true,
    firewallPrivate: true,
    firewallPublic: true,
    memoryIntegrity: true,
    smartScreen: true,
    intelVersion: '1.421.812.0',
    lastScanAt: null,
    threats: DEFAULT_THREATS.map((t) => ({ ...t })),
  };
}

export function loadModernSecState(): ModernSecState {
  try {
    const raw = localStorage.getItem(MODERN_SEC_KEY);
    if (!raw) return defaultModernSecState();
    const p = JSON.parse(raw) as Partial<ModernSecState>;
    return {
      realTime: p.realTime ?? true,
      cloudDelivered: p.cloudDelivered ?? true,
      tamperProtection: p.tamperProtection ?? true,
      firewallDomain: p.firewallDomain ?? true,
      firewallPrivate: p.firewallPrivate ?? true,
      firewallPublic: p.firewallPublic ?? true,
      memoryIntegrity: p.memoryIntegrity ?? true,
      smartScreen: p.smartScreen ?? true,
      intelVersion: p.intelVersion ?? '1.421.812.0',
      lastScanAt: p.lastScanAt ?? null,
      threats:
        Array.isArray(p.threats) && p.threats.length > 0
          ? p.threats
          : DEFAULT_THREATS.map((t) => ({ ...t })),
    };
  } catch {
    return defaultModernSecState();
  }
}

function saveModernSecState(next: ModernSecState): void {
  try {
    localStorage.setItem(MODERN_SEC_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(MODERN_SEC_EVENT, { detail: next }));
  window.dispatchEvent(new Event('win-sim-security-change'));
}

export function getModernSecStatus(s: ModernSecState): 'ok' | 'warning' | 'alert' {
  if (!s.realTime || !s.firewallDomain || !s.firewallPrivate || !s.firewallPublic) return 'alert';
  if (!s.memoryIntegrity || !s.smartScreen || s.threats.some((t) => t.status === 'active')) return 'warning';
  return 'ok';
}

const FlatSwitch: React.FC<{
  checked: boolean;
  isWin11: boolean;
  accent: string;
  onToggle: () => void;
  ariaLabel: string;
}> = ({ checked, isWin11, accent, onToggle, ariaLabel }) => (
  <button
    type="button"
    aria-label={ariaLabel}
    onClick={onToggle}
    className="flex items-center gap-2 cursor-pointer shrink-0"
  >
    <span className="text-[11px] font-medium opacity-85">{checked ? 'On' : 'Off'}</span>
    <span
      className={`w-10 h-5 flex items-center p-0.5 transition-all ${
        isWin11 ? 'rounded-full' : 'rounded-full'
      }`}
      style={{
        background: checked ? accent : 'transparent',
        border: `1.5px solid ${checked ? accent : '#8A8A8A'}`,
        justifyContent: checked ? 'flex-end' : 'flex-start',
      }}
    >
      <span
        className="w-3.5 h-3.5 rounded-full transition-colors"
        style={{ background: checked ? '#FFFFFF' : '#767676' }}
      />
    </span>
  </button>
);

export const ModernWindowsSecurity: React.FC<{
  era: 'win10' | 'win11';
  darkMode: boolean;
  accentColor: string;
  isFa: boolean;
  muted: boolean;
  onBack?: () => void;
}> = ({ era, darkMode, accentColor, isFa, muted, onBack }) => {
  const isWin11 = era === 'win11';
  const [sec, setSec] = useState<ModernSecState>(() => loadModernSecState());
  const [area, setArea] = useState<ModernSecAreaKind>('virus');
  const [scanMode, setScanMode] = useState<'quick' | 'full' | 'custom' | 'offline'>('quick');
  const [scanning, setScanning] = useState(false);
  const [scanPct, setScanPct] = useState(0);
  const [filesCount, setFilesCount] = useState(0);
  const [scanPath, setScanPath] = useState('');
  const [updatingIntel, setUpdatingIntel] = useState(false);
  const [updatePct, setUpdatePct] = useState(0);
  const scanTimerRef = useRef<number | null>(null);
  const intelTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => setSec(loadModernSecState());
    window.addEventListener(MODERN_SEC_EVENT, sync);
    return () => {
      window.removeEventListener(MODERN_SEC_EVENT, sync);
      if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
      if (intelTimerRef.current) window.clearInterval(intelTimerRef.current);
    };
  }, []);

  const commit = (next: ModernSecState) => {
    setSec(next);
    saveModernSecState(next);
  };

  const overall = getModernSecStatus(sec);
  const activeThreats = sec.threats.filter((t) => t.status === 'active');
  const historyThreats = sec.threats.filter((t) => t.status !== 'active');

  const toggleSetting = (key: keyof Pick<ModernSecState, 'realTime' | 'cloudDelivered' | 'tamperProtection' | 'firewallDomain' | 'firewallPrivate' | 'firewallPublic' | 'memoryIntegrity' | 'smartScreen'>, label: string) => {
    const nextVal = !sec[key];
    commit({ ...sec, [key]: nextVal });
    playHardwarePlugChime(muted);
    emitOsNotification({
      title: isFa ? 'امنیت ویندوز (Windows Security)' : 'Windows Security',
      body: nextVal
        ? `${label}: ${isFa ? 'فعال شد.' : 'Turned ON.'}`
        : `${label}: ${isFa ? 'هشدار! خاموش شد.' : 'Action needed — turned OFF.'}`,
      appName: 'Windows Security',
      iconKind: 'system',
    });
  };

  const runScan = (mode: 'quick' | 'full' | 'custom' | 'offline') => {
    if (scanning) return;
    setScanMode(mode);
    setScanning(true);
    setScanPct(0);
    setFilesCount(0);
    const totalSteps = mode === 'full' ? 22 : mode === 'offline' ? 16 : 12;
    let tick = 0;
    if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
    scanTimerRef.current = window.setInterval(() => {
      tick += 1;
      setScanPct(Math.min(100, Math.round((tick / totalSteps) * 100)));
      setFilesCount(tick * (mode === 'full' ? 4280 : mode === 'offline' ? 1920 : 810));
      setScanPath(WIN10_11_SCAN_PATHS[tick % WIN10_11_SCAN_PATHS.length]);
      if (tick >= totalSteps) {
        if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
        scanTimerRef.current = null;
        setScanning(false);
        const latest = loadModernSecState();
        commit({ ...latest, lastScanAt: new Date().toLocaleTimeString() });
        playSnapPop(muted);
        const count = latest.threats.filter((t) => t.status === 'active').length;
        emitOsNotification({
          title: 'Microsoft Defender Antivirus',
          body: count > 0 ? `${count} item(s) need attention.` : 'No current threats found.',
          appName: 'Windows Security',
          iconKind: 'system',
        });
      }
    }, 170);
  };

  const updateIntelligence = () => {
    if (updatingIntel) return;
    setUpdatingIntel(true);
    setUpdatePct(15);
    let p = 15;
    if (intelTimerRef.current) window.clearInterval(intelTimerRef.current);
    intelTimerRef.current = window.setInterval(() => {
      p = Math.min(100, p + 21);
      setUpdatePct(p);
      if (p >= 100) {
        if (intelTimerRef.current) window.clearInterval(intelTimerRef.current);
        intelTimerRef.current = null;
        setUpdatingIntel(false);
        const parts = sec.intelVersion.split('.');
        const minor = Number(parts[2] ?? 812);
        parts[2] = String(Number.isFinite(minor) ? minor + 1 : 813);
        commit({ ...sec, intelVersion: parts.join('.') });
        playSnapPop(muted);
        emitOsNotification({
          title: 'Security Intelligence Update',
          body: `Updated to version ${parts.join('.')}.`,
          appName: 'Windows Security',
          iconKind: 'system',
        });
      }
    }, 180);
  };

  const setThreatStatus = (id: string, status: ModernThreatItem['status']) => {
    commit({
      ...sec,
      threats: sec.threats.map((t) => (t.id === id ? { ...t, status } : t)),
    });
    playHardwarePlugChime(muted);
  };

  const surfaceBg = darkMode ? (isWin11 ? 'bg-[#202020]/90 text-slate-100' : 'bg-[#171717] text-slate-100') : (isWin11 ? 'bg-[#F3F3F3] text-slate-900' : 'bg-white text-slate-900');
  const railBg = darkMode ? (isWin11 ? 'bg-[#1C1C1C]/90 border-white/10' : 'bg-[#1F1F1F] border-white/10') : (isWin11 ? 'bg-[#EBEBEB]/85 border-slate-300/70' : 'bg-[#F2F2F2] border-slate-200');
  const cardCls = `${isWin11 ? 'rounded-xl shadow-sm' : 'rounded-[2px]'} border ${
    darkMode ? 'bg-[#2B2B2B] border-white/10' : 'bg-white border-slate-200'
  }`;

  const areas: Array<{ id: ModernSecAreaKind; labelEn: string; labelFa: string; warn: boolean }> = [
    { id: 'virus', labelEn: 'Virus & threat protection', labelFa: 'محافظت از ویروس و تهدید', warn: !sec.realTime || activeThreats.length > 0 },
    { id: 'account', labelEn: 'Account protection', labelFa: 'محافظت از حساب کاربری', warn: false },
    { id: 'firewall', labelEn: 'Firewall & network', labelFa: 'فایروال و شبکه (۳ پروفایل)', warn: !sec.firewallDomain || !sec.firewallPrivate || !sec.firewallPublic },
    { id: 'appBrowser', labelEn: 'App & browser control', labelFa: 'کنترل برنامه و مرورگر', warn: !sec.smartScreen },
    { id: 'deviceSec', labelEn: 'Device security', labelFa: 'امنیت دستگاه (TPM / HVCI)', warn: !sec.memoryIntegrity },
    { id: 'health', labelEn: 'Performance & health', labelFa: 'سلامت و کارایی دستگاه', warn: false },
    { id: 'family', labelEn: 'Family options', labelFa: 'تنظیمات خانواده', warn: false },
  ];

  const accent = accentColor || (isWin11 ? '#0067C0' : '#0078D7');

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      data-testid={`modern-windows-security-${era}`}
      className={`flex min-h-[380px] border overflow-hidden text-xs ${
        isWin11 ? 'rounded-xl border-slate-300/60' : 'rounded-[2px] border-slate-300/80'
      } ${surfaceBg}`}
    >
      <AdaptiveDrawerLayout
        era={isWin11 ? '11' : '10'}
        drawerTitle="Windows Security"
        sidebarWidthClass="w-[216px]"
        isFa={isFa}
        className="flex-1 min-h-0"
        sidebar={
      <aside className={`shrink-0 h-full w-full sm:w-[216px] p-2.5 border-e space-y-2 overflow-y-auto ${railBg}`}>
        <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-black/10">
          <div className="flex items-center gap-2 min-w-0">
            {isWin11 ? (
              <Win11SecurityShieldSvg size={28} status={overall} />
            ) : (
              <Win10SecurityShieldSvg size={28} status={overall} />
            )}
            <div className="min-w-0">
              <div className="font-bold text-[12px] truncate">Windows Security</div>
              <div className="text-[9.5px] opacity-70">{isWin11 ? 'Windows 11' : 'Windows 10'}</div>
            </div>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className={`px-2 py-0.5 text-[10px] border cursor-pointer ${
                isWin11 ? 'rounded-md' : 'rounded-[2px]'
              } ${darkMode ? 'border-white/15 hover:bg-white/10' : 'border-slate-300 hover:bg-black/5'}`}
            >
              {isFa ? 'بازگشت' : 'Back'}
            </button>
          )}
        </div>

        <nav className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0">
          {areas.map((a) => {
            const active = area === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setArea(a.id)}
                className={`relative px-2.5 py-2 flex items-center gap-2 text-start whitespace-nowrap sm:whitespace-normal cursor-pointer transition-colors ${
                  isWin11 ? 'rounded-lg' : 'rounded-[2px]'
                } ${active ? (darkMode ? 'bg-white/10 font-semibold' : 'bg-black/6 font-semibold') : 'hover:bg-black/5'}`}
              >
                {active && (
                  <span
                    className={`absolute start-0 top-2 bottom-2 w-[3px] ${isWin11 ? 'rounded-full' : ''}`}
                    style={{ background: accent }}
                  />
                )}
                <ModernSecAreaIcon kind={a.id} size={16} className="shrink-0" />
                <span className="flex-1 text-[11px]">{isFa ? a.labelFa : a.labelEn}</span>
                {a.warn && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
              </button>
            );
          })}
        </nav>
      </aside>
        }
      >

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 space-y-3 overflow-y-auto">
        {area === 'virus' && (
          <>
            <div className={`p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
              <div className="flex items-center gap-3">
                {isWin11 ? (
                  <Win11SecurityShieldSvg size={42} status={overall} />
                ) : (
                  <Win10SecurityShieldSvg size={42} status={overall} />
                )}
                <div>
                  <h3 className="text-sm font-bold">{isFa ? 'محافظت در برابر ویروس و تهدید' : 'Virus & threat protection'}</h3>
                  <div className="text-[11px] opacity-80">
                    {!sec.realTime
                      ? isFa ? 'هشدار: محافظت بلادرنگ خاموش است!' : 'Action needed: Real-time protection is off.'
                      : activeThreats.length > 0
                        ? `${activeThreats.length} nostalgic item(s) detected in museum scan.`
                        : isFa ? 'تهدید فعالی یافت نشد.' : 'No current threats.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={updatingIntel}
                onClick={updateIntelligence}
                className={`px-3 py-1.5 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60 ${
                  isWin11 ? 'rounded-md' : 'rounded-[2px]'
                }`}
                style={{ background: accent }}
              >
                {updatingIntel ? `Updating ${updatePct}%` : 'Check for updates'}
              </button>
            </div>

            {/* Scanner Controls */}
            <div className={`p-3.5 space-y-2.5 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[12px]">Current threats & scan options</div>
                <span className="text-[10px] font-mono opacity-75">
                  Intel v{sec.intelVersion} · Last scan: {sec.lastScanAt ?? 'Never'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['quick', 'Quick scan'],
                    ['full', 'Full scan'],
                    ['custom', 'Custom scan'],
                    ['offline', 'Defender Offline'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    disabled={scanning}
                    onClick={() => runScan(m)}
                    className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                      isWin11 ? 'rounded-md' : 'rounded-[2px]'
                    }`}
                    style={
                      m === 'quick' || scanMode === m
                        ? { background: accent, color: '#FFFFFF' }
                        : { background: darkMode ? 'rgba(255,255,255,0.1)' : '#E5E7EB' }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              {(scanning || scanPct > 0) && (
                <div className="space-y-1">
                  <div className={`h-2 overflow-hidden ${darkMode ? 'bg-white/10' : 'bg-slate-200'} ${isWin11 ? 'rounded-full' : ''}`}>
                    <div className="h-full transition-all duration-150" style={{ width: `${scanPct}%`, background: accent }} />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono opacity-80">
                    <span className="truncate max-w-[260px]" dir="ltr">{scanning ? scanPath : 'Scan complete.'}</span>
                    <span>{filesCount.toLocaleString()} files ({scanPct}%)</span>
                  </div>
                </div>
              )}
            </div>

            {/* Active Detections & History */}
            {activeThreats.length > 0 && (
              <div className={`p-3 border-amber-500/50 space-y-2 ${cardCls}`}>
                <div className="font-bold text-amber-600">Threats found ({activeThreats.length})</div>
                {activeThreats.map((t) => (
                  <div key={t.id} className={`p-2.5 border flex flex-wrap items-center justify-between gap-2 ${darkMode ? 'border-white/10 bg-black/20' : 'border-slate-200 bg-slate-50'} ${isWin11 ? 'rounded-lg' : ''}`}>
                    <div className="min-w-0">
                      <div className="font-bold text-[11px]">{t.name}</div>
                      <div className="text-[10px] font-mono opacity-70 truncate max-w-[280px]" dir="ltr">{t.path}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => setThreatStatus(t.id, 'quarantined')} className={`px-2 py-1 text-white text-[10px] font-semibold cursor-pointer ${isWin11 ? 'rounded-md' : ''}`} style={{ background: accent }}>
                        Quarantine
                      </button>
                      <button type="button" onClick={() => setThreatStatus(t.id, 'allowed')} className={`px-2 py-1 border text-[10px] font-semibold cursor-pointer ${isWin11 ? 'rounded-md' : ''} ${darkMode ? 'border-white/20' : 'border-slate-300'}`}>
                        Allow
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {historyThreats.length > 0 && (
              <div className={`p-3 space-y-2 ${cardCls}`}>
                <div className="font-bold text-[11px]">Protection history ({historyThreats.length})</div>
                {historyThreats.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] border-t border-black/10 pt-2">
                    <span className="font-semibold">{t.name} <span className="uppercase opacity-65">({t.status})</span></span>
                    <button type="button" onClick={() => setThreatStatus(t.id, 'active')} className="underline cursor-pointer" style={{ color: accent }}>
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Real-Time / Cloud / Tamper Switches */}
            <div className={`p-3.5 space-y-2.5 ${cardCls}`}>
              <div className="font-bold text-[12px]">Virus & threat protection settings</div>
              <div className="flex items-center justify-between">
                <span>Real-time protection</span>
                <FlatSwitch checked={sec.realTime} isWin11={isWin11} accent={accent} ariaLabel="Real-time protection" onToggle={() => toggleSetting('realTime', 'Real-time protection')} />
              </div>
              <div className="flex items-center justify-between">
                <span>Cloud-delivered protection</span>
                <FlatSwitch checked={sec.cloudDelivered} isWin11={isWin11} accent={accent} ariaLabel="Cloud-delivered protection" onToggle={() => toggleSetting('cloudDelivered', 'Cloud-delivered protection')} />
              </div>
              <div className="flex items-center justify-between">
                <span>Tamper Protection</span>
                <FlatSwitch checked={sec.tamperProtection} isWin11={isWin11} accent={accent} ariaLabel="Tamper Protection" onToggle={() => toggleSetting('tamperProtection', 'Tamper Protection')} />
              </div>
            </div>
          </>
        )}

        {area === 'firewall' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">{isFa ? 'فایروال و محافظت شبکه (۳ پروفایل)' : 'Firewall & network protection'}</h3>
            {(
              [
                ['firewallDomain', 'Domain network', 'Managed workplace domain profile.'],
                ['firewallPrivate', 'Private network (active)', 'Trusted home or museum Wi-Fi network.'],
                ['firewallPublic', 'Public network', 'Cafes, airports, and untrusted hotspots.'],
              ] as const
            ).map(([k, title, desc]) => (
              <div key={k} className={`p-3.5 flex flex-wrap items-center justify-between gap-2 ${cardCls}`}>
                <div>
                  <div className="font-bold flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${sec[k] ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    {title}
                  </div>
                  <div className="text-[10.5px] opacity-75">
                    {sec[k] ? desc : 'Action needed: Microsoft Defender Firewall is turned off!'}
                  </div>
                </div>
                <FlatSwitch checked={sec[k]} isWin11={isWin11} accent={accent} ariaLabel={title} onToggle={() => toggleSetting(k, title)} />
              </div>
            ))}
          </div>
        )}

        {area === 'deviceSec' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">{isFa ? 'امنیت دستگاه (TPM 2.0 و Core Isolation)' : 'Device security'}</h3>
            <div className={`p-3.5 space-y-2.5 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold">Core isolation — Memory integrity (HVCI)</div>
                  <div className="text-[10.5px] opacity-75">Prevents attacks from inserting malicious code into high-security processes.</div>
                </div>
                <FlatSwitch checked={sec.memoryIntegrity} isWin11={isWin11} accent={accent} ariaLabel="Memory integrity" onToggle={() => toggleSetting('memoryIntegrity', 'Memory integrity (Core Isolation)')} />
              </div>
            </div>
            <div className={`p-3.5 space-y-1.5 ${cardCls}`}>
              <div className="font-bold">Security processor (TPM 2.0)</div>
              <div className="text-[11px] font-mono opacity-80">Manufacturer: INTC · Spec Version: 2.0 · Status: Ready</div>
            </div>
            <div className={`p-3.5 flex items-center justify-between ${cardCls}`}>
              <div>
                <div className="font-bold">Secure Boot</div>
                <div className="text-[10.5px] opacity-75">Protects boot loader integrity against rootkits.</div>
              </div>
              <span className="px-2.5 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full">Enabled</span>
            </div>
          </div>
        )}

        {area === 'appBrowser' && (
          <div className={`p-3.5 flex items-center justify-between gap-2 ${cardCls}`}>
            <div>
              <div className="font-bold">Microsoft Defender SmartScreen</div>
              <div className="text-[10.5px] opacity-75">Checks unrecognized apps and web downloads for phishing or malware.</div>
            </div>
            <FlatSwitch checked={sec.smartScreen} isWin11={isWin11} accent={accent} ariaLabel="SmartScreen" onToggle={() => toggleSetting('smartScreen', 'SmartScreen')} />
          </div>
        )}

        {area === 'account' && (
          <div className={`p-3.5 space-y-1.5 ${cardCls}`}>
            <div className="font-bold">Account protection</div>
            <div className="text-[11px] opacity-80">Local Museum Account active. Windows Hello PIN & Dynamic Lock ready.</div>
          </div>
        )}

        {area === 'health' && (
          <div className={`p-3.5 space-y-1.5 ${cardCls}`}>
            <div className="font-bold">Device performance & health</div>
            <div className="text-[11px] text-emerald-600 font-semibold">Health report: Storage capacity, battery life, and apps have no issues.</div>
          </div>
        )}

        {area === 'family' && (
          <div className={`p-3.5 space-y-1.5 ${cardCls}`}>
            <div className="font-bold">Family options</div>
            <div className="text-[11px] opacity-80">Screen-time limits, web filters, and purchase approval controls are available locally.</div>
          </div>
        )}
      </main>
      </AdaptiveDrawerLayout>
    </div>
  );
};
