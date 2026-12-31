/**
 * Phase 5A-R4: High-Craft Shared Modern OS Modules (Win 10 & Win 11)
 * Zero Unicode emojis — pure React, inline SVG & Web Audio!
 * Exports:
 * 1. FocusSessionsModule (Live Pomodoro timer + SVG progress ring + Auto-DND wired to SystemSettingsStore + daily persistence)
 * 2. StartupAppsModule (6 realistic startup apps + High/Medium/Low impact + live recalculated Last BIOS time)
 */
import React, { useMemo, useState } from 'react';
import { playSnapPop } from '../../browser/retroBrowserAudio';
import { useSystemSettings } from '../../system/systemSettingsStore';

const STARTUP_STORAGE_KEY = 'win_sim_startup_v1';

const DURATION_OPTIONS = [
  { label: '15s Demo', seconds: 15 },
  { label: '15 min', seconds: 15 * 60 },
  { label: '25 min', seconds: 25 * 60 },
  { label: '45 min', seconds: 45 * 60 },
  { label: '60 min', seconds: 60 * 60 },
  { label: '90 min', seconds: 90 * 60 },
];

export const FocusSessionsModule: React.FC<{
  era: 'win10' | 'win11';
  darkMode: boolean;
  accentColor: string;
  isFa: boolean;
  muted: boolean;
}> = ({ era, darkMode, accentColor, isFa }) => {
  const isWin11 = era === 'win11';
  const {
    focusDurationSec: totalSec,
    focusRemainingSec: remainingSec,
    focusRunning: running,
    focusAutoDnd: autoDnd,
    focusCompletedToday: completedToday,
    focusDailyGoal: dailyGoal,
    startFocus,
    pauseFocus,
    resetFocus,
    setFocusDurationSec,
    setFocusAutoDnd,
  } = useSystemSettings();

  const selectDuration = (sec: number) => {
    setFocusDurationSec(sec);
  };

  const toggleRun = () => {
    if (running) pauseFocus();
    else startFocus();
  };

  const resetTimer = () => {
    resetFocus();
  };

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const pct = totalSec > 0 ? (totalSec - remainingSec) / totalSec : 0;
  const radius = 38;
  const circum = 2 * Math.PI * radius;
  const dashOffset = circum * (1 - pct);

  const cardCls = `${isWin11 ? 'rounded-xl' : 'rounded-[2px]'} border p-4 ${
    darkMode ? 'bg-[#2B2B2B] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
  }`;

  return (
    <div className={cardCls} data-testid={`focus-sessions-${era}`}>
      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Live Circular SVG Progress Ring */}
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg width="96" height="96" viewBox="0 0 96 96" className="-rotate-90" aria-hidden="true">
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke={darkMode ? 'rgba(255,255,255,0.12)' : '#E2E8F0'}
              strokeWidth="6"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke={accentColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circum}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <span className="absolute font-mono text-base font-bold">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5 text-[11.5px] w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm">
                {isFa ? 'جلسات تمرکز (Pomodoro Focus)' : 'Focus Sessions (Pomodoro)'}
              </div>
              <div className="text-[10.5px] opacity-70">
                {isFa
                  ? `تکمیل‌شده امروز: ${completedToday} از ${dailyGoal} جلسه`
                  : `Daily goal: ${completedToday} / ${dailyGoal} sessions`}
              </div>
            </div>
            <span className={`px-2 py-0.5 text-[10px] font-bold ${isWin11 ? 'rounded-full' : ''} ${running ? 'bg-emerald-600 text-white' : 'bg-slate-400/25'}`}>
              {running ? (isFa ? 'در حال تمرکز' : 'Focusing') : (isFa ? 'آماده' : 'Idle')}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DURATION_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => selectDuration(opt.seconds)}
                className={`px-2 py-1 text-[10.5px] font-semibold border cursor-pointer ${
                  isWin11 ? 'rounded-md' : 'rounded-[2px]'
                }`}
                style={
                  totalSec === opt.seconds
                    ? { background: accentColor, color: '#FFFFFF', borderColor: accentColor }
                    : { borderColor: darkMode ? 'rgba(255,255,255,0.18)' : '#CBD5E1' }
                }
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-[11px]">
            <input
              type="checkbox"
              checked={autoDnd}
              onChange={(e) => setFocusAutoDnd(e.target.checked)}
            />
            <span>
              {isFa
                ? 'روشن کردن خودکار Do Not Disturb هنگام تمرکز'
                : 'Turn on Do Not Disturb during focus sessions'}
            </span>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleRun}
              className={`px-3.5 py-1.5 text-white text-[11px] font-semibold cursor-pointer ${
                isWin11 ? 'rounded-md' : 'rounded-[2px]'
              }`}
              style={{ background: accentColor }}
            >
              {running ? (isFa ? 'توقف موقت' : 'Pause') : (isFa ? 'شروع تمرکز' : 'Start Focus')}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className={`px-3 py-1.5 border text-[11px] font-semibold cursor-pointer ${
                isWin11 ? 'rounded-md' : 'rounded-[2px]'
              } ${darkMode ? 'border-white/20 hover:bg-white/10' : 'border-slate-300 hover:bg-slate-100'}`}
            >
              {isFa ? 'بازنشانی' : 'Reset'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. STARTUP APPS BIOS IMPACT MANAGER
 * ============================================================================ */

interface StartupItemDef {
  id: string;
  name: string;
  publisher: string;
  impact: 'High' | 'Medium' | 'Low' | 'Not measured';
  impactSec: number;
  defaultEnabled: boolean;
}

const STARTUP_ITEMS: StartupItemDef[] = [
  { id: 'sec-notif', name: 'Windows Security Notification', publisher: 'Microsoft Corp.', impact: 'Low', impactSec: 0.2, defaultEnabled: true },
  { id: 'edge-auto', name: 'Microsoft Edge Auto-Launch', publisher: 'Microsoft Corp.', impact: 'High', impactSec: 1.4, defaultEnabled: true },
  { id: 'onedrive', name: 'OneDrive Sync Engine', publisher: 'Microsoft Corp.', impact: 'High', impactSec: 1.4, defaultEnabled: true },
  { id: 'winamp-agent', name: 'Winamp Classic Agent', publisher: 'Nullsoft Museum', impact: 'Low', impactSec: 0.2, defaultEnabled: false },
  { id: 'spotify-helper', name: 'Spotify Web Helper', publisher: 'Spotify AB', impact: 'Medium', impactSec: 0.7, defaultEnabled: true },
  { id: 'museum-audio', name: 'Museum Audio Synthesizer', publisher: 'Windows Museum · Collector\'s Edition', impact: 'Not measured', impactSec: 0.0, defaultEnabled: true },
];

function loadStartupMap(): Record<string, boolean> {
  const defaults: Record<string, boolean> = {};
  for (const item of STARTUP_ITEMS) defaults[item.id] = item.defaultEnabled;
  try {
    const raw = localStorage.getItem(STARTUP_STORAGE_KEY);
    if (raw) {
      return { ...defaults, ...(JSON.parse(raw) as Record<string, boolean>) };
    }
  } catch {
    /* ignore */
  }
  return defaults;
}

export const StartupAppsModule: React.FC<{
  era: 'win10' | 'win11';
  darkMode: boolean;
  accentColor: string;
  isFa: boolean;
  muted: boolean;
}> = ({ era, darkMode, accentColor, isFa, muted }) => {
  const isWin11 = era === 'win11';
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>(() => loadStartupMap());

  const toggleItem = (id: string) => {
    setEnabledMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(STARTUP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    playSnapPop(muted);
  };

  const biosTime = useMemo(() => {
    let total = 2.1;
    for (const item of STARTUP_ITEMS) {
      if (enabledMap[item.id]) total += item.impactSec;
    }
    return total;
  }, [enabledMap]);

  const cardCls = `${isWin11 ? 'rounded-xl' : 'rounded-[2px]'} border overflow-hidden ${
    darkMode ? 'bg-[#2B2B2B] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
  }`;

  const impactColor = (impact: StartupItemDef['impact']) =>
    impact === 'High'
      ? 'bg-rose-600/20 text-rose-500 border-rose-500/35'
      : impact === 'Medium'
        ? 'bg-amber-500/20 text-amber-500 border-amber-500/35'
        : impact === 'Low'
          ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/35'
          : 'bg-slate-400/20 text-slate-400 border-slate-400/35';

  return (
    <div className="space-y-2.5 text-[11.5px]" data-testid={`startup-apps-${era}`}>
      <div className={`${cardCls} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2`}>
        <span className="font-bold">
          {isFa ? 'برنامه‌های راه‌اندازی (Startup Apps)' : 'Startup Apps'}
        </span>
        <span className="font-mono text-[11px] font-bold" style={{ color: accentColor }}>
          Last BIOS time: {biosTime.toFixed(1)} seconds
        </span>
      </div>

      <div className={`${cardCls} divide-y ${darkMode ? 'divide-white/10' : 'divide-slate-200'}`}>
        {STARTUP_ITEMS.map((item) => {
          const on = Boolean(enabledMap[item.id]);
          return (
            <div key={item.id} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold truncate">{item.name}</div>
                <div className="text-[10px] opacity-65">{item.publisher}</div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className={`px-2 py-0.5 text-[9.5px] font-bold border ${isWin11 ? 'rounded-full' : ''} ${impactColor(item.impact)}`}>
                  {item.impact}
                </span>
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <span
                    className="w-9 h-4.5 rounded-full flex items-center p-0.5 transition-all"
                    style={{
                      width: 36,
                      height: 18,
                      background: on ? accentColor : 'transparent',
                      border: `1.5px solid ${on ? accentColor : '#767676'}`,
                      justifyContent: on ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <span className="w-3 h-3 rounded-full" style={{ background: on ? '#FFFFFF' : '#767676' }} />
                  </span>
                  <span className="text-[10.5px] w-6">{on ? 'On' : 'Off'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
