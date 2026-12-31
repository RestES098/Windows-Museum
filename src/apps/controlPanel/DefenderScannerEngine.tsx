/**
 * Phase 5A-3: Real Interactive Windows Defender Antivirus Engine
 * Styled authentically for:
 * - vista / win7: Aero silver/blue header + DefenderBrickShieldSvg (Home | Scan | History | Tools)
 * - win8: Razor-sharp flat Metro window + DefenderFortressShieldSvg + full-width Green/Amber/Red banner
 */
import React, { useEffect, useRef, useState } from 'react';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { DefenderBrickShieldSvg, DefenderFortressShieldSvg } from './AeroMetroIcons';

export interface DefenderThreat {
  id: string;
  name: string;
  severity: 'High' | 'Medium';
  path: string;
  descEn: string;
  descFa: string;
}

interface DefenderPersistedState {
  realtime: boolean;
  defVersion: string;
  lastUpdated: string;
  quarantined: DefenderThreat[];
  allowedIds: string[];
  cleanedIds: string[];
}

const DEF_KEY = 'win_sim_defender_v1';
export const DEFENDER_EVENT = 'wes:defender-updated';

const MUSEUM_THREATS: DefenderThreat[] = [
  {
    id: 'ie6-toolbar',
    name: 'Adware:Win32/IE6ToolbarPack',
    severity: 'Medium',
    path: 'C:\\Windows\\System32\\IE6ToolbarPack.dll',
    descEn: 'Cluttered 2004 browser toolbar bundle (museum simulation sample).',
    descFa: 'بسته نوار ابزار قدیمی ۲۰۰۴ مرورگر (نمونه شبیه‌سازی‌شده موزه).',
  },
  {
    id: 'bonzi-classic',
    name: 'PUA:Win32/BonziBuddy_Classic',
    severity: 'High',
    path: 'C:\\Users\\Explorer\\AppData\\Local\\Temp\\BonziBuddy_Setup.exe',
    descEn: 'Nostalgic purple desktop assistant installer (harmless museum sample).',
    descFa: 'فایل نصبی دستیار بنفش نوستالژیک (نمونه بی‌خطر موزه).',
  },
];

const SCAN_FILES = [
  'C:\\Windows\\System32\\ntoskrnl.exe',
  'C:\\Windows\\System32\\dwm.exe',
  'C:\\Windows\\explorer.exe',
  'C:\\Program Files\\Internet Explorer\\iexplore.exe',
  'C:\\Windows\\System32\\drivers\\tcpip.sys',
  'C:\\Windows\\System32\\IE6ToolbarPack.dll',
  'C:\\Windows\\System32\\shell32.dll',
  'C:\\Users\\Explorer\\AppData\\Local\\Temp\\BonziBuddy_Setup.exe',
  'C:\\Windows\\System32\\winlogon.exe',
  'C:\\Windows\\System32\\services.exe',
];

export function loadDefenderState(): DefenderPersistedState {
  try {
    const raw = localStorage.getItem(DEF_KEY);
    if (!raw) {
      return {
        realtime: true,
        defVersion: '1.153.2048.0',
        lastUpdated: 'Today, 09:42 AM',
        quarantined: [],
        allowedIds: [],
        cleanedIds: [],
      };
    }
    const p = JSON.parse(raw) as Partial<DefenderPersistedState>;
    return {
      realtime: p.realtime !== false,
      defVersion: typeof p.defVersion === 'string' ? p.defVersion : '1.153.2048.0',
      lastUpdated: typeof p.lastUpdated === 'string' ? p.lastUpdated : 'Today, 09:42 AM',
      quarantined: Array.isArray(p.quarantined) ? p.quarantined : [],
      allowedIds: Array.isArray(p.allowedIds) ? p.allowedIds : [],
      cleanedIds: Array.isArray(p.cleanedIds) ? p.cleanedIds : [],
    };
  } catch {
    return {
      realtime: true,
      defVersion: '1.153.2048.0',
      lastUpdated: 'Today, 09:42 AM',
      quarantined: [],
      allowedIds: [],
      cleanedIds: [],
    };
  }
}

function saveDefenderState(next: DefenderPersistedState): void {
  try {
    localStorage.setItem(DEF_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DEFENDER_EVENT, { detail: next }));
  } catch {
    /* ignore */
  }
}

export const DefenderScannerEngine: React.FC<{
  variant: 'vista' | 'win7' | 'win8';
  isFa: boolean;
  muted: boolean;
  onBack?: () => void;
}> = ({ variant, isFa, muted, onBack }) => {
  const isMetro = variant === 'win8';
  const [state, setState] = useState<DefenderPersistedState>(() => loadDefenderState());
  const [tab, setTab] = useState<'home' | 'scan' | 'history' | 'tools'>('home');
  const [scanType, setScanType] = useState<'quick' | 'full' | 'custom'>('quick');
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [itemsScanned, setItemsScanned] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [currentFile, setCurrentFile] = useState('');
  const [detected, setDetected] = useState<DefenderThreat[]>([]);
  const [updatingDefs, setUpdatingDefs] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
  }, []);

  const persist = (next: DefenderPersistedState) => {
    setState(next);
    saveDefenderState(next);
  };

  const hasActiveDetections = detected.length > 0;
  const overallStatus: 'ok' | 'warn' | 'alert' = !state.realtime
    ? 'alert'
    : hasActiveDetections
      ? 'warn'
      : 'ok';

  const startScan = () => {
    if (scanning) return;
    setTab('scan');
    setScanning(true);
    setScanProgress(0);
    setItemsScanned(0);
    setElapsedSec(0);
    setDetected([]);
    const startTs = Date.now();
    let step = 0;
    const totalSteps = scanType === 'full' ? 28 : scanType === 'custom' ? 18 : 21;
    const targetItems = scanType === 'full' ? 18420 : scanType === 'custom' ? 6240 : 11280;

    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      setScanProgress(pct);
      setItemsScanned(Math.round((step / totalSteps) * targetItems));
      setElapsedSec(Math.max(1, Math.floor((Date.now() - startTs) / 1000)));
      setCurrentFile(SCAN_FILES[step % SCAN_FILES.length]);

      if (step >= totalSteps) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setScanning(false);
        const remaining = MUSEUM_THREATS.filter(
          (t) => !state.cleanedIds.includes(t.id) && !state.allowedIds.includes(t.id),
        );
        setDetected(remaining);
        playHardwarePlugChime(muted);
        emitOsNotification({
          title:
            remaining.length > 0
              ? isFa
                ? `${remaining.length} مورد مشکوک یافت شد`
                : `${remaining.length} Threat(s) Detected`
              : isFa
                ? 'اسکن کامل شد — سیستم ایمن است'
                : 'Scan Complete — No Threats Found',
          body:
            remaining.length > 0
              ? isFa
                ? 'برای قرنطینه یا حذف نمونه‌های قدیمی روی Clean کلیک کنید.'
                : 'Review and Clean / Quarantine museum detections in Windows Defender.'
              : `${targetItems.toLocaleString()} items scanned cleanly.`,
          appName: 'Windows Defender',
          iconKind: 'system',
        });
      }
    }, 180);
  };

  const handleQuarantine = (t: DefenderThreat) => {
    const next: DefenderPersistedState = {
      ...state,
      quarantined: [...state.quarantined.filter((q) => q.id !== t.id), t],
      cleanedIds: Array.from(new Set([...state.cleanedIds, t.id])),
    };
    persist(next);
    setDetected((prev) => prev.filter((x) => x.id !== t.id));
    playSnapPop(muted);
    emitOsNotification({
      title: isFa ? 'تهدید قرنطینه شد' : 'Threat Quarantined',
      body: `${t.name} moved to Quarantine.`,
      appName: 'Windows Defender',
      iconKind: 'system',
    });
  };

  const handleAllow = (t: DefenderThreat) => {
    const next: DefenderPersistedState = {
      ...state,
      allowedIds: Array.from(new Set([...state.allowedIds, t.id])),
    };
    persist(next);
    setDetected((prev) => prev.filter((x) => x.id !== t.id));
    playSnapPop(muted);
  };

  const handleRestore = (t: DefenderThreat) => {
    const next: DefenderPersistedState = {
      ...state,
      quarantined: state.quarantined.filter((q) => q.id !== t.id),
      cleanedIds: state.cleanedIds.filter((id) => id !== t.id),
    };
    persist(next);
    playSnapPop(muted);
  };

  const handleUpdateDefs = () => {
    if (updatingDefs) return;
    setUpdatingDefs(true);
    window.setTimeout(() => {
      const parts = state.defVersion.split('.');
      const patch = Number(parts[2] ?? '2048') + 1;
      const nextVer = `${parts[0]}.${parts[1]}.${patch}.0`;
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      persist({ ...state, defVersion: nextVer, lastUpdated: `Today, ${stamp}` });
      setUpdatingDefs(false);
      playHardwarePlugChime(muted);
      emitOsNotification({
        title: isFa ? 'تعاریف ضدویروس به‌روز شد' : 'Definitions Updated',
        body: `Windows Defender definitions updated to v${nextVer}.`,
        appName: 'Windows Defender',
        iconKind: 'system',
      });
    }, 1150);
  };

  const toggleRealtime = () => {
    const nextVal = !state.realtime;
    persist({ ...state, realtime: nextVal });
    if (!nextVal) {
      emitOsNotification({
        title: isFa ? 'هشدار امنیتی: سیستم در معرض خطر' : 'PC Status: At Risk',
        body: isFa
          ? 'محافظت لحظه‌ای Windows Defender خاموش شد!'
          : 'Real-time protection is turned off. Your PC might be at risk.',
        appName: 'Windows Defender',
        iconKind: 'system',
      });
    } else {
      playHardwarePlugChime(muted);
    }
  };

  const bannerColor =
    overallStatus === 'ok'
      ? isMetro
        ? '#107C10'
        : '#3A9A2F'
      : overallStatus === 'warn'
        ? '#D83B01'
        : '#C50F1F';

  const tabs = isMetro
    ? ([
        ['home', isFa ? 'خانه' : 'Home'],
        ['scan', isFa ? 'اسکن' : 'Update'],
        ['history', isFa ? 'تاریخچه' : 'History'],
        ['tools', isFa ? 'تنظیمات' : 'Settings'],
      ] as const)
    : ([
        ['home', isFa ? 'خانه' : 'Home'],
        ['scan', isFa ? 'اسکن' : 'Scan'],
        ['history', isFa ? 'تاریخچه' : 'History'],
        ['tools', isFa ? 'ابزارها' : 'Tools'],
      ] as const);

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      data-testid={`defender-engine-${variant}`}
      className={`h-full w-full flex flex-col overflow-hidden text-xs ${
        isMetro ? 'bg-white text-slate-900 rounded-none' : 'bg-[#F5F9FD] text-slate-900 rounded-md border border-[#9BB9D8]'
      }`}
    >
      {/* Top Status Banner */}
      <div
        className={`shrink-0 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2 ${
          isMetro ? '' : 'shadow-inner'
        }`}
        style={{
          background: isMetro
            ? bannerColor
            : variant === 'vista'
              ? `linear-gradient(180deg, ${overallStatus === 'ok' ? '#1E7A6E' : '#B91C1C'} 0%, #0F4742 100%)`
              : `linear-gradient(180deg, ${overallStatus === 'ok' ? '#2563EB' : overallStatus === 'warn' ? '#D97706' : '#DC2626'} 0%, #1E3A8A 100%)`,
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          {isMetro ? (
            <DefenderFortressShieldSvg size={40} status={overallStatus} />
          ) : (
            <DefenderBrickShieldSvg size={40} />
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight">
              {overallStatus === 'ok'
                ? isFa
                  ? isMetro
                    ? 'محافظت‌شده (PC Status: Protected)'
                    : 'رایانه شما در وضعیت عادی است'
                  : isMetro
                    ? 'PC status: Protected'
                    : 'Your computer is running normally'
                : overallStatus === 'warn'
                  ? isFa
                    ? 'نیاز به بررسی تهدیدهای یافت‌شده'
                    : 'Action recommended: threats detected'
                  : isFa
                    ? 'هشدار: سیستم در معرض خطر است!'
                    : 'PC status: At risk — real-time protection is off'}
            </div>
            <div className="text-[10.5px] opacity-90 font-mono mt-0.5">
              Definitions v{state.defVersion} · {state.lastUpdated}
            </div>
          </div>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="px-2.5 py-1 text-[11px] font-semibold bg-white/20 hover:bg-white/30 border border-white/40 cursor-pointer"
          >
            {isFa ? '← بازگشت' : '← Back'}
          </button>
        )}
      </div>

      {/* Tabs Strip */}
      <div
        className={`shrink-0 flex items-center gap-1 px-3 pt-2 border-b ${
          isMetro ? 'bg-[#F3F3F3] border-[#D4D4D4]' : 'bg-[#E6EFF8] border-[#B2CAE2]'
        }`}
      >
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
              tab === id
                ? isMetro
                  ? 'bg-white text-[#0072C6] border border-[#D4D4D4] border-b-white -mb-px'
                  : 'bg-white text-[#003399] rounded-t border border-[#9BB9D8] border-b-white -mb-px'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
        {(tab === 'home' || tab === 'scan') && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white border border-slate-200">
              <div className="space-y-1.5">
                <div className="font-bold text-xs">
                  {isFa ? 'نوع اسکن ضدبدافزار:' : 'Scan options:'}
                </div>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  {(['quick', 'full', 'custom'] as const).map((t) => (
                    <label key={t} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" name={`def-scan-${variant}`} checked={scanType === t} onChange={() => setScanType(t)} />
                      <span className="capitalize">{t}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={updatingDefs}
                  onClick={handleUpdateDefs}
                  className={`px-3 py-1.5 text-[11px] font-semibold border cursor-pointer disabled:opacity-60 ${
                    isMetro
                      ? 'bg-[#E5E5E5] border-[#B4B4B4] hover:bg-[#D5D5D5]'
                      : 'rounded bg-white border-[#9BB9D8] hover:bg-sky-50'
                  }`}
                >
                  {updatingDefs
                    ? isFa
                      ? 'در حال دریافت...'
                      : 'Updating...'
                    : isFa
                      ? 'به‌روزرسانی تعاریف'
                      : 'Update definitions'}
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={startScan}
                  className={`px-4 py-1.5 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60 ${
                    isMetro ? 'bg-[#0072C6] hover:bg-[#005A9E]' : 'rounded bg-[#1E6BA8] hover:brightness-110'
                  }`}
                >
                  {scanning ? (isFa ? 'در حال اسکن...' : 'Scanning...') : isFa ? 'شروع اسکن (Scan now)' : 'Scan now'}
                </button>
              </div>
            </div>

            {scanning && (
              <div className="p-3 bg-white border border-slate-300 space-y-2">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>{isFa ? `در حال بررسی (${scanType})...` : `Running ${scanType} scan...`}</span>
                  <span className="font-mono">{scanProgress}%</span>
                </div>
                <div className="h-3 bg-slate-200 overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${scanProgress}%`, background: bannerColor }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-600">
                  <span className="truncate max-w-[340px]">{currentFile}</span>
                  <span>
                    {itemsScanned.toLocaleString()} items · {elapsedSec}s
                  </span>
                </div>
              </div>
            )}

            {detected.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-rose-700 text-xs">
                  {isFa ? 'موارد شناسایی‌شده (نمونه شبیه‌سازی موزه):' : 'Detected items (harmless museum samples):'}
                </div>
                {detected.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 bg-rose-50 border border-rose-300 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-bold text-rose-900">
                        {t.name} ({t.severity})
                      </div>
                      <div className="text-[10px] font-mono text-slate-600 truncate">{t.path}</div>
                      <div className="text-[10.5px] text-slate-700">{isFa ? t.descFa : t.descEn}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuarantine(t)}
                        className="px-2.5 py-1 bg-[#107C10] text-white text-[10.5px] font-bold cursor-pointer"
                      >
                        {isFa ? 'پاک‌سازی / قرنطینه' : 'Clean / Quarantine'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAllow(t)}
                        className="px-2.5 py-1 bg-white border border-slate-400 text-[10.5px] cursor-pointer"
                      >
                        {isFa ? 'اجازه (Allow)' : 'Allow'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!scanning && detected.length === 0 && itemsScanned > 0 && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 font-semibold text-[11px]">
                {isFa
                  ? 'تمام فایل‌های بررسی‌شده پاک هستند یا به قرنطینه منتقل شدند.'
                  : 'No active threats remain on your computer.'}
              </div>
            )}
          </>
        )}

        {tab === 'history' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold">
                {isFa ? `موارد قرنطینه‌شده (${state.quarantined.length})` : `Quarantined items (${state.quarantined.length})`}
              </div>
              {state.quarantined.length > 0 && (
                <button
                  type="button"
                  onClick={() => persist({ ...state, quarantined: [] })}
                  className="px-2.5 py-1 bg-rose-600 text-white text-[10.5px] font-semibold cursor-pointer"
                >
                  {isFa ? 'حذف همه' : 'Remove All'}
                </button>
              )}
            </div>
            {state.quarantined.length === 0 ? (
              <div className="p-6 text-center bg-white border border-slate-200 text-slate-500">
                {isFa ? 'هیچ موردی در قرنطینه نیست.' : 'No quarantined items.'}
              </div>
            ) : (
              state.quarantined.map((q) => (
                <div key={q.id} className="p-2.5 bg-white border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold">{q.name}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">{q.path}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestore(q)}
                    className="px-2.5 py-1 bg-white border border-slate-400 hover:bg-slate-100 text-[10.5px] cursor-pointer shrink-0"
                  >
                    {isFa ? 'بازگردانی' : 'Restore'}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'tools' && (
          <div className="p-3.5 bg-white border border-slate-200 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="font-bold">
                  {isFa ? 'محافظت لحظه‌ای (Real-time protection)' : 'Real-time protection'}
                </div>
                <div className="text-[10.5px] text-slate-600">
                  {isFa
                    ? 'بررسی مداوم فایل‌ها و هشدار هنگام خاموش شدن.'
                    : 'Alerts you when suspicious activity is detected.'}
                </div>
              </div>
              <input type="checkbox" checked={state.realtime} onChange={toggleRealtime} className="w-4 h-4 accent-[#107C10]" />
            </label>
            <div className="pt-2 border-t border-slate-200 text-[10.5px] text-slate-600">
              {isFa
                ? 'وضعیت تعاریف: به‌روز (شبیه‌سازی آفلاین موزه ویندوز).'
                : 'Engine status: 100% client-side museum simulation.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
