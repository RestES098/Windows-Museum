/**
 * Phase 5A-R1: Live Interactive Windows Defender Antivirus Engine
 * Dedicated authentic skins for:
 * - vista / win7: Aero blue-silver header + Silver Shield over Blue Brick Wall
 * - win8: Flat 0px Metro full-width green/amber/red status banner + Flat Blue Fortress Shield
 */
import React, { useEffect, useRef, useState } from 'react';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  Vista7DefenderBrickShieldSvg,
  Win8DefenderFortressShieldSvg,
} from './AuthenticEraIcons';

export interface DefenderThreatV2 {
  id: string;
  name: string;
  category: string;
  path: string;
  severity: 'High' | 'Medium' | 'Low';
  status: 'active' | 'quarantined' | 'allowed' | 'removed';
}

export interface DefenderV2State {
  realTimeProtection: boolean;
  definitionsVersion: string;
  lastUpdated: string;
  lastScanAt: string | null;
  threats: DefenderThreatV2[];
}

const STORAGE_KEY = 'win_sim_defender_v2';
export const DEFENDER_V2_EVENT = 'wes:defender-v2-change';

const DEFAULT_THREATS: DefenderThreatV2[] = [
  {
    id: 'ie6-toolbar',
    name: 'Adware:Win32/IE6ToolbarPack',
    category: 'Browser Hijacker',
    path: 'C:\\Windows\\System32\\IE6ToolbarPack.dll',
    severity: 'Medium',
    status: 'active',
  },
  {
    id: 'bonzi-buddy',
    name: 'PUA:Win32/BonziBuddy_Classic',
    category: 'Unwanted Companion',
    path: 'C:\\Users\\Museum\\AppData\\Local\\Temp\\BonziBuddy_Setup.exe',
    severity: 'High',
    status: 'active',
  },
];

const SCAN_PATHS = [
  'C:\\Windows\\System32\\ntoskrnl.exe',
  'C:\\Windows\\System32\\dwm.exe',
  'C:\\Windows\\explorer.exe',
  'C:\\Program Files\\Internet Explorer\\iexplore.exe',
  'C:\\Windows\\System32\\drivers\\tcpip.sys',
  'C:\\Windows\\System32\\wscsvc.dll',
  'C:\\Windows\\System32\\IE6ToolbarPack.dll',
  'C:\\Windows\\Fonts\\segoeui.ttf',
  'C:\\Users\\Museum\\AppData\\Local\\Temp\\BonziBuddy_Setup.exe',
  'C:\\Windows\\System32\\shell32.dll',
  'C:\\Windows\\System32\\winlogon.exe',
  'C:\\Windows\\System32\\kernel32.dll',
];

function defaultState(): DefenderV2State {
  return {
    realTimeProtection: true,
    definitionsVersion: '1.159.420.0',
    lastUpdated: new Date().toLocaleDateString(),
    lastScanAt: null,
    threats: DEFAULT_THREATS.map((t) => ({ ...t })),
  };
}

export function loadDefenderV2State(): DefenderV2State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<DefenderV2State>;
    return {
      realTimeProtection: parsed.realTimeProtection ?? true,
      definitionsVersion: parsed.definitionsVersion ?? '1.159.420.0',
      lastUpdated: parsed.lastUpdated ?? new Date().toLocaleDateString(),
      lastScanAt: parsed.lastScanAt ?? null,
      threats:
        Array.isArray(parsed.threats) && parsed.threats.length > 0
          ? parsed.threats
          : DEFAULT_THREATS.map((t) => ({ ...t })),
    };
  } catch {
    return defaultState();
  }
}

function saveState(next: DefenderV2State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(DEFENDER_V2_EVENT, { detail: next }));
  window.dispatchEvent(new Event('win-sim-security-change'));
}

function bumpDefinitions(ver: string): string {
  const parts = ver.split('.');
  const last = Number(parts[2] ?? 420);
  parts[2] = String(Number.isFinite(last) ? last + 1 : 421);
  return parts.join('.');
}

export const LiveDefenderEngine: React.FC<{
  variant: 'vista' | 'win7' | 'win8';
  isFa: boolean;
  muted: boolean;
  onBack?: () => void;
}> = ({ variant, isFa, muted, onBack }) => {
  const [state, setState] = useState<DefenderV2State>(() => loadDefenderV2State());
  const [tab, setTab] = useState<'home' | 'scan' | 'history' | 'tools'>('home');
  const [scanMode, setScanMode] = useState<'quick' | 'full' | 'custom'>('quick');
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [filesScanned, setFilesScanned] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [currentPath, setCurrentPath] = useState('');
  const [updatingDefs, setUpdatingDefs] = useState(false);
  const [updatePct, setUpdatePct] = useState(0);
  const scanTimerRef = useRef<number | null>(null);
  const updateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => setState(loadDefenderV2State());
    window.addEventListener(DEFENDER_V2_EVENT, sync);
    return () => {
      window.removeEventListener(DEFENDER_V2_EVENT, sync);
      if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
      if (updateTimerRef.current) window.clearInterval(updateTimerRef.current);
    };
  }, []);

  const commit = (next: DefenderV2State) => {
    setState(next);
    saveState(next);
  };

  const activeThreats = state.threats.filter((t) => t.status === 'active');
  const historyThreats = state.threats.filter((t) => t.status !== 'active');
  const overallStatus: 'protected' | 'warning' | 'risk' = !state.realTimeProtection
    ? 'risk'
    : activeThreats.length > 0
      ? 'warning'
      : 'protected';

  const startScan = (mode: 'quick' | 'full' | 'custom') => {
    if (scanning) return;
    setScanMode(mode);
    setTab('scan');
    setScanning(true);
    setProgress(0);
    setFilesScanned(0);
    setElapsedSec(0);
    const stepCount = mode === 'full' ? 24 : mode === 'custom' ? 18 : 12;
    let tick = 0;

    if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
    scanTimerRef.current = window.setInterval(() => {
      tick += 1;
      const pct = Math.min(100, Math.round((tick / stepCount) * 100));
      setProgress(pct);
      setFilesScanned(tick * (mode === 'full' ? 1840 : mode === 'custom' ? 620 : 410));
      setElapsedSec(Math.round(tick * 0.25));
      setCurrentPath(SCAN_PATHS[tick % SCAN_PATHS.length]);

      if (tick >= stepCount) {
        if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
        scanTimerRef.current = null;
        setScanning(false);
        const latest = loadDefenderV2State();
        const next: DefenderV2State = {
          ...latest,
          lastScanAt: new Date().toLocaleTimeString(),
        };
        commit(next);
        playSnapPop(muted);
        const found = next.threats.filter((t) => t.status === 'active').length;
        emitOsNotification({
          title: isFa ? 'اسکن Windows Defender پایان یافت' : 'Windows Defender Scan Complete',
          body:
            found > 0
              ? isFa
                ? `${found} مورد تاریخی مشکوک شناسایی شد. برای پاک‌سازی اقدام کنید.`
                : `${found} nostalgic museum item(s) detected. Review and clean.`
              : isFa
                ? 'هیچ تهدید فعالی یافت نشد. سیستم امن است.'
                : 'No active threats found. Your PC is protected.',
          appName: 'Windows Defender',
          iconKind: 'system',
        });
      }
    }, 180);
  };

  const cancelScan = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setScanning(false);
    setCurrentPath('');
  };

  const setThreatStatus = (id: string, status: DefenderThreatV2['status']) => {
    const next: DefenderV2State = {
      ...state,
      threats: state.threats.map((t) => (t.id === id ? { ...t, status } : t)),
    };
    commit(next);
    playHardwarePlugChime(muted);
    const label =
      status === 'quarantined'
        ? isFa ? 'قرنطینه شد' : 'Quarantined'
        : status === 'allowed'
          ? isFa ? 'مجاز شناخته شد' : 'Allowed'
          : status === 'removed'
            ? isFa ? 'حذف کامل شد' : 'Removed permanently'
            : isFa ? 'بازیابی شد' : 'Restored';
    emitOsNotification({
      title: 'Windows Defender',
      body: `${id}: ${label}`,
      appName: 'Windows Defender',
      iconKind: 'system',
    });
  };

  const toggleRealTime = () => {
    const nextVal = !state.realTimeProtection;
    commit({ ...state, realTimeProtection: nextVal });
    playHardwarePlugChime(muted);
    emitOsNotification({
      title: isFa ? 'هشدار محافظت بلادرنگ Defender' : 'Windows Defender Real-Time Alert',
      body: nextVal
        ? isFa ? 'محافظت بلادرنگ دوباره فعال شد.' : 'Real-time protection is now turned ON.'
        : isFa ? 'هشدار: محافظت بلادرنگ خاموش شد! سیستم در معرض خطر است.' : 'Your PC is at risk: Real-time protection is turned OFF.',
      appName: 'Windows Defender',
      iconKind: 'system',
    });
  };

  const updateDefinitions = () => {
    if (updatingDefs) return;
    setUpdatingDefs(true);
    setUpdatePct(10);
    let p = 10;
    if (updateTimerRef.current) window.clearInterval(updateTimerRef.current);
    updateTimerRef.current = window.setInterval(() => {
      p = Math.min(100, p + 18);
      setUpdatePct(p);
      if (p >= 100) {
        if (updateTimerRef.current) window.clearInterval(updateTimerRef.current);
        updateTimerRef.current = null;
        setUpdatingDefs(false);
        const latest = loadDefenderV2State();
        commit({
          ...latest,
          definitionsVersion: bumpDefinitions(latest.definitionsVersion),
          lastUpdated: new Date().toLocaleDateString(),
        });
        playSnapPop(muted);
        emitOsNotification({
          title: 'Windows Defender',
          body: isFa ? 'امضاهای امنیتی با موفقیت به‌روز شدند.' : 'Virus & spyware definitions updated.',
          appName: 'Windows Defender',
          iconKind: 'system',
        });
      }
    }, 180);
  };

  const isMetro = variant === 'win8';
  const bannerBg = isMetro
    ? overallStatus === 'risk'
      ? '#B91C1C'
      : overallStatus === 'warning'
        ? '#D97706'
        : '#107C10'
    : overallStatus === 'risk'
      ? 'linear-gradient(90deg, #991B1B 0%, #DC2626 100%)'
      : overallStatus === 'warning'
        ? 'linear-gradient(90deg, #B45309 0%, #F59E0B 100%)'
        : 'linear-gradient(90deg, #0D5C9E 0%, #1F7FC4 55%, #38BDF8 100%)';

  const statusTitle =
    overallStatus === 'risk'
      ? isFa ? 'سیستم در معرض خطر است (محافظت خاموش)' : 'PC status: At risk (Real-time protection OFF)'
      : overallStatus === 'warning'
        ? isFa
          ? `${activeThreats.length} مورد مشکوک نیازمند بررسی`
          : `PC status: Potentially unprotected (${activeThreats.length} item(s))`
        : isFa ? 'سیستم شما به صورت عادی محافظت می‌شود' : 'Your computer is running normally';

  const tabs: Array<[typeof tab, string]> = isMetro
    ? [
        ['home', isFa ? 'خانه' : 'Home'],
        ['scan', isFa ? 'اسکن / به‌روزرسانی' : 'Update & Scan'],
        ['history', isFa ? 'تاریخچه' : 'History'],
        ['tools', isFa ? 'تنظیمات' : 'Settings'],
      ]
    : [
        ['home', isFa ? 'خانه' : 'Home'],
        ['scan', isFa ? 'اسکن' : 'Scan'],
        ['history', isFa ? 'تاریخچه' : 'History'],
        ['tools', isFa ? 'ابزارها' : 'Tools'],
      ];

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      data-testid={`live-defender-${variant}`}
      className={`flex flex-col border overflow-hidden text-xs ${
        isMetro ? 'rounded-none border-slate-300 bg-white' : 'rounded-lg border-[#8BA7C4] bg-[#F5F9FD] shadow-sm'
      }`}
    >
      {/* Era-Distinct Defender Status Header */}
      <div
        className="px-4 py-3 text-white flex flex-wrap items-center justify-between gap-3"
        style={{ background: bannerBg }}
      >
        <div className="flex items-center gap-3 min-w-0">
          {isMetro ? (
            <Win8DefenderFortressShieldSvg size={44} status={overallStatus} />
          ) : (
            <Vista7DefenderBrickShieldSvg size={44} status={overallStatus} />
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight">
              Windows Defender {variant === 'vista' ? '(Vista)' : variant === 'win7' ? '(Windows 7)' : '(Windows 8)'}
            </div>
            <div className="text-[11px] opacity-95 mt-0.5">{statusTitle}</div>
          </div>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className={`px-3 py-1 bg-white/20 hover:bg-white/30 text-white text-[11px] font-semibold cursor-pointer ${
              isMetro ? 'rounded-none' : 'rounded'
            }`}
          >
            {isFa ? '← بازگشت' : '← Back'}
          </button>
        )}
      </div>

      {/* Navigation Strip */}
      <div
        className={`flex flex-wrap border-b px-2 pt-1.5 gap-1 ${
          isMetro ? 'bg-[#F3F3F3] border-slate-300' : 'bg-[#E6F0FA] border-[#B6CBE0]'
        }`}
      >
        {tabs.map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-[11px] font-semibold cursor-pointer border-b-2 ${
                isMetro ? 'rounded-none' : 'rounded-t'
              } ${
                active
                  ? isMetro
                    ? 'bg-white border-[#0072C6] text-[#0072C6]'
                    : 'bg-white border-[#0D5C9E] text-[#0B3B6B]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
              {id === 'history' && historyThreats.length > 0 && ` (${historyThreats.length})`}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-4 space-y-3 bg-white text-slate-800">
        {tab === 'home' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`p-3 border space-y-1 ${isMetro ? 'rounded-none bg-[#F8F8F8] border-slate-300' : 'rounded bg-[#F4F8FC] border-[#CAD9EA]'}`}>
                <div className="text-[11px] font-bold text-slate-700">
                  {isFa ? 'وضعیت محافظت' : 'Protection Details'}
                </div>
                <div className="text-[11px]">
                  {isFa ? 'محافظت بلادرنگ:' : 'Real-time protection:'}{' '}
                  <strong className={state.realTimeProtection ? 'text-emerald-700' : 'text-red-600'}>
                    {state.realTimeProtection ? (isFa ? 'فعال' : 'ON') : (isFa ? 'خاموش' : 'OFF')}
                  </strong>
                </div>
                <div className="text-[11px]">
                  {isFa ? 'نسخه تعاریف:' : 'Definitions version:'}{' '}
                  <span className="font-mono">{state.definitionsVersion}</span>
                </div>
                <div className="text-[11px]">
                  {isFa ? 'آخرین به‌روزرسانی:' : 'Last updated:'} {state.lastUpdated}
                </div>
                <div className="text-[11px]">
                  {isFa ? 'آخرین اسکن:' : 'Last scan:'} {state.lastScanAt ?? (isFa ? 'هنوز انجام نشده' : 'Never')}
                </div>
              </div>

              <div className={`p-3 border flex flex-col justify-between gap-2 ${isMetro ? 'rounded-none bg-[#F8F8F8] border-slate-300' : 'rounded bg-[#F4F8FC] border-[#CAD9EA]'}`}>
                <div className="text-[11px] font-bold text-slate-700">
                  {isFa ? 'عملیات سریع' : 'Scan Options'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['quick', 'full', 'custom'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => startScan(m)}
                      className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        isMetro ? 'rounded-none' : 'rounded'
                      } ${
                        m === 'quick'
                          ? 'bg-[#0072C6] text-white hover:bg-[#005A9E]'
                          : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                      }`}
                    >
                      {m === 'quick'
                        ? isFa ? 'اسکن سریع' : 'Quick Scan'
                        : m === 'full'
                          ? isFa ? 'اسکن کامل' : 'Full Scan'
                          : isFa ? 'اسکن سفارشی' : 'Custom Scan'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={updatingDefs}
                  onClick={updateDefinitions}
                  className={`px-2.5 py-1 bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer self-start disabled:opacity-60 ${
                    isMetro ? 'rounded-none' : 'rounded'
                  }`}
                >
                  {updatingDefs
                    ? `${isFa ? 'در حال به‌روزرسانی' : 'Updating'} ${updatePct}%`
                    : isFa ? 'به‌روزرسانی تعاریف' : 'Update Definitions'}
                </button>
              </div>
            </div>

            {activeThreats.length > 0 ? (
              <div className={`p-3 border border-amber-400 bg-amber-50 space-y-2 ${isMetro ? 'rounded-none' : 'rounded'}`}>
                <div className="font-bold text-amber-900">
                  {isFa
                    ? `${activeThreats.length} مورد تاریخی مشکوک در سیستم فعال است:`
                    : `${activeThreats.length} nostalgic museum threat(s) detected:`}
                </div>
                {activeThreats.map((t) => (
                  <div
                    key={t.id}
                    className={`p-2 bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-2 ${
                      isMetro ? 'rounded-none' : 'rounded'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[11px] text-slate-900">{t.name}</div>
                      <div className="text-[10px] font-mono text-slate-600 truncate max-w-[340px]" dir="ltr">
                        {t.path}
                      </div>
                      <div className="text-[10px] text-amber-800">
                        {t.category} · Severity: {t.severity}
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setThreatStatus(t.id, 'quarantined')}
                        className={`px-2 py-1 bg-[#0072C6] text-white text-[10px] font-semibold cursor-pointer ${
                          isMetro ? 'rounded-none' : 'rounded'
                        }`}
                      >
                        {isFa ? 'قرنطینه / پاک‌سازی' : 'Clean / Quarantine'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setThreatStatus(t.id, 'allowed')}
                        className={`px-2 py-1 bg-slate-200 text-slate-800 text-[10px] font-semibold cursor-pointer ${
                          isMetro ? 'rounded-none' : 'rounded'
                        }`}
                      >
                        {isFa ? 'مجاز' : 'Allow'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`p-3 border border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold ${isMetro ? 'rounded-none' : 'rounded'}`}>
                {isFa
                  ? 'هیچ تهدید فعالی یافت نشد. سیستم کاملاً پاک است.'
                  : 'No active threats detected. All scanned files are clean.'}
              </div>
            )}
          </>
        )}

        {tab === 'scan' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {(['quick', 'full', 'custom'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={scanning}
                  onClick={() => startScan(m)}
                  className={`px-3 py-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                    isMetro ? 'rounded-none' : 'rounded'
                  } ${
                    scanMode === m ? 'bg-[#0072C6] text-white' : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {m === 'quick'
                    ? isFa ? 'اسکن سریع' : 'Quick Scan'
                    : m === 'full'
                      ? isFa ? 'اسکن کامل' : 'Full Scan'
                      : isFa ? 'اسکن سفارشی' : 'Custom Scan'}
                </button>
              ))}
              {scanning && (
                <button
                  type="button"
                  onClick={cancelScan}
                  className={`px-3 py-1.5 bg-red-600 text-white text-[11px] font-semibold cursor-pointer ${
                    isMetro ? 'rounded-none' : 'rounded'
                  }`}
                >
                  {isFa ? 'لغو اسکن' : 'Cancel Scan'}
                </button>
              )}
              <button
                type="button"
                disabled={updatingDefs}
                onClick={updateDefinitions}
                className={`px-3 py-1.5 bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60 ${
                  isMetro ? 'rounded-none' : 'rounded'
                }`}
              >
                {updatingDefs
                  ? `${isFa ? 'در حال دریافت' : 'Updating'} ${updatePct}%`
                  : isFa ? 'به‌روزرسانی تعاریف' : 'Update Definitions'}
              </button>
            </div>

            <div className={`w-full h-4 bg-slate-200 overflow-hidden border border-slate-300 ${isMetro ? 'rounded-none' : 'rounded'}`}>
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${progress}%`,
                  background: isMetro ? '#107C10' : 'linear-gradient(90deg, #16A34A, #4ADE80)',
                }}
              />
            </div>

            <div className="flex flex-wrap justify-between text-[11px] font-mono text-slate-700 gap-2">
              <span>{isFa ? 'فایل‌های بررسی‌شده:' : 'Items scanned:'} {filesScanned.toLocaleString()}</span>
              <span>{isFa ? 'زمان:' : 'Time elapsed:'} 00:{String(elapsedSec).padStart(2, '0')}</span>
              <span>{progress}%</span>
            </div>

            <div className={`p-2 bg-slate-100 border border-slate-300 font-mono text-[10px] truncate ${isMetro ? 'rounded-none' : 'rounded'}`} dir="ltr">
              {scanning
                ? currentPath
                : progress === 100
                  ? 'Scan finished successfully.'
                  : 'Ready to scan. Select Quick, Full, or Custom scan above.'}
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-2">
            {historyThreats.length === 0 ? (
              <div className="text-slate-500 text-[11px]">
                {isFa ? 'موردی در تاریخچه قرنطینه یا مجاز وجود ندارد.' : 'No quarantined, allowed, or removed items yet.'}
              </div>
            ) : (
              historyThreats.map((t) => (
                <div
                  key={t.id}
                  className={`p-2.5 border border-slate-300 bg-slate-50 flex flex-wrap items-center justify-between gap-2 ${
                    isMetro ? 'rounded-none' : 'rounded'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[11px]">{t.name}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate max-w-[300px]" dir="ltr">
                      {t.path}
                    </div>
                    <div className="text-[10px] uppercase font-semibold text-sky-700">{t.status}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setThreatStatus(t.id, 'active')}
                      className={`px-2 py-1 bg-slate-200 hover:bg-slate-300 text-[10px] font-semibold cursor-pointer ${
                        isMetro ? 'rounded-none' : 'rounded'
                      }`}
                    >
                      {isFa ? 'بازیابی' : 'Restore'}
                    </button>
                    {t.status !== 'removed' && (
                      <button
                        type="button"
                        onClick={() => setThreatStatus(t.id, 'removed')}
                        className={`px-2 py-1 bg-red-600 text-white text-[10px] font-semibold cursor-pointer ${
                          isMetro ? 'rounded-none' : 'rounded'
                        }`}
                      >
                        {isFa ? 'حذف دائم' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'tools' && (
          <div className="space-y-3">
            <div className={`p-3 border border-slate-300 flex flex-wrap items-center justify-between gap-3 ${isMetro ? 'rounded-none bg-[#F8F8F8]' : 'rounded bg-[#F4F8FC]'}`}>
              <div>
                <div className="font-bold text-[11px]">
                  {isFa ? 'محافظت بلادرنگ (Real-Time Protection)' : 'Real-Time Protection'}
                </div>
                <div className="text-[10px] text-slate-600">
                  {isFa
                    ? 'بررسی لحظه‌ای فایل‌ها و برنامه‌ها هنگام اجرا'
                    : 'Alerts you when spyware or unwanted software attempts to run.'}
                </div>
              </div>
              <button
                type="button"
                onClick={toggleRealTime}
                className={`px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                  isMetro ? 'rounded-none' : 'rounded'
                } ${state.realTimeProtection ? 'bg-emerald-700' : 'bg-red-600'}`}
              >
                {state.realTimeProtection ? (isFa ? 'فعال (ON)' : 'ON') : (isFa ? 'خاموش (OFF)' : 'OFF')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => commit(defaultState())}
              className={`px-3 py-1.5 border border-slate-400 bg-white hover:bg-slate-100 text-[11px] font-semibold cursor-pointer ${
                isMetro ? 'rounded-none' : 'rounded'
              }`}
            >
              {isFa ? 'بازنشانی شبیه‌ساز Defender' : 'Reset Museum Defender Demo State'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
