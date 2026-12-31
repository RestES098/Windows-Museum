/**
 * Phase 5A-F2: Era-Authentic Interactive Taskbar Flyouts & Win 10/11 Widgets Board
 * Zero Unicode emojis — crisp inline SVGs only, bilingual FA/EN!
 * Exports:
 * - Accurate Jalali (Shamsi) ↔ Gregorian calendar conversion helpers
 * - TaskbarCalendarFlyout (Real Jalali/Gregorian month grid, firstDayOfWeek, live analog/digital clock, Win 11 Focus 25m bar)
 * - TaskbarNetworkFlyout (Live Wi-Fi, Airplane Mode synced to Browser Offline/Dino, DNS, Metered, simulated Wi-Fi list)
 * - TaskbarVolumeFlyout (Live Master/System/Browser/Media faders, Mute, System Sounds, test chime)
 * - TaskbarPowerFlyout (Live Power Plan, Energy Saver, CPU GHz & battery estimate)
 * - WidgetsBoardFlyout (Win 10/11 frosted Weather + Hardware Telemetry + Focus + Era Trivia board)
 */
import React, { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { resolveEraHardwareProfile } from '../data/eraHardwareRegistry';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { getPowerPerfFactor } from './LiveOsEffectsLayer';
import { triggerMediaSessionAction, useMediaSession } from './mediaDspEngine';
import { useSystemSettings, type PowerPlanOption } from './systemSettingsStore';

/* ============================================================================
 * ACCURATE PURE-TS JALALI (SHAMSI) ↔ GREGORIAN CALENDAR MATH
 * ============================================================================ */

export const JALALI_MONTHS_FA = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];
export const JALALI_MONTHS_EN = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand',
];
export const GREG_MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const GREG_MONTHS_FA = [
  'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
  'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر',
];

function div(a: number, b: number): number {
  return ~~(a / b);
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * ((gm + 9) % 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div((j % 1461) + 4, 4) * 5 + 308;
  const gd = div((i % 153), 5) + 1;
  const gm = (div(i, 153) % 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181,
    1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
  ];
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jump = 0;
  for (let i = 1; i < breaks.length; i++) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(jump % 33, 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div((n % 33) + 3, 4);
  if (jump % 33 === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = (((n + 1) % 33) - 1) % 4;
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaliMonthDays(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function gregorianToJalali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  const jdn = g2d(gy, gm, gd);
  const g = d2g(jdn);
  let jy = g.gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(r.gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      return { jy, jm: 1 + div(k, 31), jd: (k % 31) + 1 };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: (k % 30) + 1 };
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  const r = jalCal(jy);
  const jdn = g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  return d2g(jdn);
}

function getEraFlyoutClass(era: EraId): string {
  if (era === '1.0' || era === '3.1' || era === '95') {
    return 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] rounded-none shadow-[3px_3px_0_rgba(0,0,0,0.45)]';
  }
  if (era === 'xp') {
    return 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl';
  }
  if (era === 'vista' || era === '7') {
    return 'bg-[#F0F7FD]/96 text-slate-900 border border-[#7DA2CE] rounded-xl backdrop-blur-xl shadow-2xl';
  }
  if (era === '8') {
    return 'bg-[#0072C6] text-white border border-white/25 rounded-none shadow-2xl';
  }
  if (era === '10') {
    return 'bg-[#1F1F1F]/96 text-white border border-white/15 rounded-none backdrop-blur-xl shadow-2xl';
  }
  return 'bg-[#202020]/94 text-white border border-white/15 rounded-2xl backdrop-blur-2xl shadow-2xl';
}

/* ============================================================================
 * 1. INTERACTIVE CALENDAR & CLOCK FLYOUT (JALALI / GREGORIAN + WIN 11 FOCUS)
 * ============================================================================ */

export const TaskbarCalendarFlyout: React.FC<{ era: EraId; onClose: () => void }> = ({ era }) => {
  const {
    settings,
    focusRunning,
    focusRemainingSec,
    startFocus,
    pauseFocus,
    setFocusDurationSec,
  } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');
  const [now, setNow] = useState(() => new Date());

  const todayG = { gy: now.getFullYear(), gm: now.getMonth() + 1, gd: now.getDate() };
  const todayJ = gregorianToJalali(todayG.gy, todayG.gm, todayG.gd);

  const isJalali = settings.calendarType === 'jalali';
  const [viewG, setViewG] = useState({ y: todayG.gy, m: todayG.gm });
  const [viewJ, setViewJ] = useState({ y: todayJ.jy, m: todayJ.jm });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const firstDayOffset = settings.firstDayOfWeek === 'sat' ? 6 : settings.firstDayOfWeek === 'mon' ? 1 : 0;
  const weekdayLabels = useMemo(() => {
    const baseEn = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const baseFa = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
    const src = isFa ? baseFa : baseEn;
    return Array.from({ length: 7 }, (_, i) => src[(firstDayOffset + i) % 7]);
  }, [isFa, firstDayOffset]);

  const monthData = useMemo(() => {
    if (isJalali) {
      const gStart = jalaliToGregorian(viewJ.y, viewJ.m, 1);
      const startDow = new Date(gStart.gy, gStart.gm - 1, gStart.gd).getDay();
      const leadBlanks = (startDow - firstDayOffset + 7) % 7;
      const totalDays = jalaliMonthDays(viewJ.y, viewJ.m);
      const cells: Array<number | null> = Array(leadBlanks).fill(null);
      for (let d = 1; d <= totalDays; d++) cells.push(d);
      const isCurrentMonth = viewJ.y === todayJ.jy && viewJ.m === todayJ.jm;
      const title = `${isFa ? JALALI_MONTHS_FA[viewJ.m - 1] : JALALI_MONTHS_EN[viewJ.m - 1]} ${viewJ.y}`;
      return { cells, isCurrentMonth, todayDay: todayJ.jd, title };
    }
    const startDow = new Date(viewG.y, viewG.m - 1, 1).getDay();
    const leadBlanks = (startDow - firstDayOffset + 7) % 7;
    const totalDays = new Date(viewG.y, viewG.m, 0).getDate();
    const cells: Array<number | null> = Array(leadBlanks).fill(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    const isCurrentMonth = viewG.y === todayG.gy && viewG.m === todayG.gm;
    const title = `${isFa ? GREG_MONTHS_FA[viewG.m - 1] : GREG_MONTHS_EN[viewG.m - 1]} ${viewG.y}`;
    return { cells, isCurrentMonth, todayDay: todayG.gd, title };
  }, [isJalali, viewJ, viewG, todayJ.jy, todayJ.jm, todayJ.jd, todayG.gy, todayG.gm, todayG.gd, firstDayOffset, isFa]);

  const shiftMonth = (delta: number) => {
    if (isJalali) {
      setViewJ((cur) => {
        let m = cur.m + delta;
        let y = cur.y;
        if (m < 1) {
          m = 12;
          y -= 1;
        } else if (m > 12) {
          m = 1;
          y += 1;
        }
        return { y, m };
      });
    } else {
      setViewG((cur) => {
        let m = cur.m + delta;
        let y = cur.y;
        if (m < 1) {
          m = 12;
          y -= 1;
        } else if (m > 12) {
          m = 1;
          y += 1;
        }
        return { y, m };
      });
    }
  };

  const resetToday = () => {
    setViewG({ y: todayG.gy, m: todayG.gm });
    setViewJ({ y: todayJ.jy, m: todayJ.jm });
  };

  const clockStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        ...(settings.clockShowSeconds ? { second: '2-digit' } : {}),
        hour12: !settings.clock24h,
      }).format(now);
    } catch {
      return now.toLocaleTimeString();
    }
  }, [now, isFa, settings.clock24h, settings.clockShowSeconds]);

  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;
  const fMin = String(Math.floor(focusRemainingSec / 60)).padStart(2, '0');
  const fSec = String(focusRemainingSec % 60).padStart(2, '0');

  return (
    <div
      data-testid="taskbar-calendar-flyout"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-12 right-2 w-[300px] max-w-[calc(100vw-16px)] p-3.5 text-xs space-y-3 select-none ${getEraFlyoutClass(era)}`}
      style={{ zIndex: Z_LAYERS.flyout + 20 }}
    >
      {/* Header Clock */}
      <div className="flex items-center justify-between gap-2 border-b border-current/15 pb-2.5">
        <div>
          <div className="text-xl font-mono font-semibold leading-none">{clockStr}</div>
          <div className="text-[10.5px] opacity-75 mt-1">
            {isJalali
              ? `${todayJ.jd} ${isFa ? JALALI_MONTHS_FA[todayJ.jm - 1] : JALALI_MONTHS_EN[todayJ.jm - 1]} ${todayJ.jy}`
              : `${isFa ? GREG_MONTHS_FA[todayG.gm - 1] : GREG_MONTHS_EN[todayG.gm - 1]} ${todayG.gd}, ${todayG.gy}`}
          </div>
        </div>
        {(era === 'vista' || era === '7') ? (
          <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
            <circle cx="32" cy="32" r="29" fill="#0F172A" stroke="#7DA2CE" strokeWidth="2.5" />
            <line x1="32" y1="32" x2="32" y2="18" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${hr * 30} 32 32)`} />
            <line x1="32" y1="32" x2="32" y2="12" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${min * 6} 32 32)`} />
            <line x1="32" y1="36" x2="32" y2="10" stroke="#EF4444" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${sec * 6} 32 32)`} />
            <circle cx="32" cy="32" r="2.2" fill="#EF4444" />
          </svg>
        ) : (
          <button
            type="button"
            onClick={resetToday}
            className="px-2 py-1 rounded border border-current/25 hover:bg-sky-500/20 text-[10px] font-semibold cursor-pointer"
          >
            {isFa ? 'امروز' : 'Today'}
          </button>
        )}
      </div>

      {/* Month Nav */}
      <div className="flex items-center justify-between">
        <span className="font-bold text-[12px]">{monthData.title}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label={isFa ? 'ماه قبل' : 'Previous month'}
            className="w-6 h-6 rounded border border-current/20 hover:bg-sky-500/20 flex items-center justify-center cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M10 3L5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label={isFa ? 'ماه بعد' : 'Next month'}
            className="w-6 h-6 rounded border border-current/20 hover:bg-sky-500/20 flex items-center justify-center cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 3l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10.5px]">
        {weekdayLabels.map((lbl, i) => (
          <div key={i} className="font-bold opacity-65 py-0.5">{lbl}</div>
        ))}
        {monthData.cells.map((day, idx) => {
          const isToday = day !== null && monthData.isCurrentMonth && day === monthData.todayDay;
          return (
            <div
              key={idx}
              className={`h-7 flex items-center justify-center tabular-nums ${
                era === '11' ? 'rounded-full' : 'rounded-sm'
              } ${
                day === null
                  ? ''
                  : isToday
                    ? 'bg-[#0078D4] text-white font-bold shadow'
                    : 'hover:bg-sky-500/20'
              }`}
            >
              {day ?? ''}
            </div>
          );
        })}
      </div>

      {/* Win 11 Integrated Focus 25m Bar */}
      {era === '11' && (
        <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>{isFa ? `تمرکز ${fMin}:${fSec}` : `Focus ${fMin}:${fSec}`}</span>
          </div>
          <button
            type="button"
            data-testid="win11-calendar-focus-btn"
            onClick={() => {
              if (focusRunning) {
                pauseFocus();
              } else {
                if (focusRemainingSec === 0) setFocusDurationSec(25 * 60);
                startFocus();
              }
            }}
            className="px-2.5 py-1 rounded-md bg-[#0078D4] hover:bg-[#106EBE] text-white text-[10.5px] font-semibold cursor-pointer"
          >
            {focusRunning ? (isFa ? 'توقف' : 'Pause') : (isFa ? 'شروع ۲۵ دقیقه' : 'Start 25m')}
          </button>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. INTERACTIVE NETWORK / WI-FI / AIRPLANE FLYOUT
 * ============================================================================ */

const WIFI_NETS = [
  { ssid: 'WindowsMuseum_5G', signal: 4, secured: true },
  { ssid: 'Redmond_Lab_WiFi', signal: 3, secured: true },
  { ssid: 'Nostalgia_Guest_2.4', signal: 2, secured: false },
];

export const TaskbarNetworkFlyout: React.FC<{ era: EraId; onClose: () => void }> = ({ era, onClose }) => {
  const { settings, update } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');
  const [connectedSsid, setConnectedSsid] = useState(WIFI_NETS[0].ssid);

  const online = settings.wifiEnabled && !settings.airplaneMode;

  return (
    <div
      data-testid="taskbar-network-flyout"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-12 right-2 w-[280px] max-w-[calc(100vw-16px)] p-3.5 text-xs space-y-3 select-none ${getEraFlyoutClass(era)}`}
      style={{ zIndex: Z_LAYERS.flyout + 20 }}
    >
      <div className="flex items-center justify-between border-b border-current/15 pb-2">
        <span className="font-bold flex items-center gap-2">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0" />
            <circle cx="12" cy="20" r="1" fill="currentColor" />
          </svg>
          {isFa ? 'شبکه و اینترنت' : 'Network & Internet'}
        </span>
        {settings.meteredConnection && (
          <span className="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-[9.5px] font-semibold">
            {isFa ? 'محدود' : 'Metered'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => update({ wifiEnabled: !settings.wifiEnabled, airplaneMode: false })}
          className={`py-1.5 px-2 rounded border text-[11px] font-semibold cursor-pointer ${
            online ? 'bg-[#0078D4] text-white border-[#0078D4]' : 'bg-black/10 border-current/20'
          }`}
        >
          {isFa ? `Wi-Fi: ${online ? 'روشن' : 'خاموش'}` : `Wi-Fi: ${online ? 'ON' : 'OFF'}`}
        </button>
        <button
          type="button"
          onClick={() => update({ airplaneMode: !settings.airplaneMode, wifiEnabled: settings.airplaneMode })}
          className={`py-1.5 px-2 rounded border text-[11px] font-semibold cursor-pointer ${
            settings.airplaneMode ? 'bg-amber-600 text-white border-amber-500' : 'bg-black/10 border-current/20'
          }`}
        >
          {isFa ? `پرواز: ${settings.airplaneMode ? 'روشن' : 'خاموش'}` : `Airplane: ${settings.airplaneMode ? 'ON' : 'OFF'}`}
        </button>
      </div>

      <div className="space-y-1">
        {online ? (
          WIFI_NETS.map((net) => {
            const active = net.ssid === connectedSsid;
            return (
              <button
                key={net.ssid}
                type="button"
                onClick={() => setConnectedSsid(net.ssid)}
                className={`w-full px-2.5 py-2 rounded border flex items-center justify-between text-start cursor-pointer ${
                  active ? 'bg-sky-500/20 border-sky-400/50' : 'border-transparent hover:bg-black/10'
                }`}
              >
                <div>
                  <div className="font-semibold text-[11px]">{net.ssid}</div>
                  <div className="text-[9.5px] opacity-70">
                    {active ? (isFa ? 'متصل • ایمن' : 'Connected · Secured') : net.secured ? 'WPA3' : 'Open'}
                  </div>
                </div>
                <span className="font-mono text-[10px] opacity-80">{net.signal}/4</span>
              </button>
            );
          })
        ) : (
          <div className="py-3 text-center opacity-75 text-[11px]">
            {settings.airplaneMode
              ? isFa ? 'حالت پرواز فعال است (مرورگر آفلاین / Dino)' : 'Airplane mode ON (Browser Offline / Dino)'
              : isFa ? 'Wi-Fi خاموش است' : 'Wi-Fi is turned off'}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-current/15 text-[10.5px]">
        <span className="font-mono opacity-75">DNS: {settings.dnsProfile}</span>
        <button
          type="button"
          onClick={() => {
            onClose();
            useWindowManager.getState().open('controlpanel', { initialSection: 'network' }, { w: 860, h: 580 });
          }}
          className="text-sky-400 hover:underline font-semibold cursor-pointer"
        >
          {isFa ? 'تنظیمات شبکه' : 'Network settings'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. INTERACTIVE AUDIO & PER-APP VOLUME MIXER FLYOUT
 * ============================================================================ */

export const TaskbarVolumeFlyout: React.FC<{ era: EraId; onClose: () => void }> = ({ era }) => {
  const { settings, update } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');
  const media = useMediaSession();

  const channels = [
    { key: 'volMaster' as const, label: isFa ? 'اصلی (Master)' : 'Master', val: settings.volMaster },
    { key: 'volSystem' as const, label: isFa ? 'سیستم' : 'System', val: settings.volSystem },
    { key: 'volBrowser' as const, label: isFa ? 'مرورگر' : 'Browser', val: settings.volBrowser },
    { key: 'volMedia' as const, label: isFa ? 'رسانه' : 'Media', val: settings.volMedia },
  ];

  return (
    <div
      data-testid="taskbar-volume-flyout"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-12 right-2 w-[270px] max-w-[calc(100vw-16px)] p-3.5 text-xs space-y-2.5 select-none ${getEraFlyoutClass(era)}`}
      style={{ zIndex: Z_LAYERS.flyout + 20 }}
    >
      <div className="flex items-center justify-between border-b border-current/15 pb-2">
        <span className="font-bold flex items-center gap-2">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14" />
          </svg>
          {isFa ? 'میکسر صدا' : 'Volume Mixer'}
        </span>
        <button
          type="button"
          onClick={() => soundEngine.playExplorerClick()}
          className="px-2 py-0.5 rounded border border-current/25 hover:bg-sky-500/20 text-[10px] font-semibold cursor-pointer"
        >
          {isFa ? 'تست' : 'Ding'}
        </button>
      </div>

      {/* Phase 5C-2: Live SMTC Now Playing Transport Card (Win 10 / 11) */}
      {(era === '10' || era === '11') && media.activePlayer && (
        <div
          data-testid="volume-flyout-smtc"
          className="p-2 rounded-lg bg-sky-500/15 border border-sky-400/35 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-bold truncate">{media.title}</div>
              <div className="text-[9.5px] opacity-75 truncate">
                {media.activePlayer === 'winamp' ? 'Winamp 2.91' : 'Media Player'} · {media.artist}
              </div>
            </div>
            <svg width="16" height="14" viewBox="0 0 16 14" className="shrink-0 text-sky-400" aria-hidden="true">
              <rect x="1" y={media.isPlaying ? 3 : 9} width="3" height={media.isPlaying ? 10 : 4} fill="currentColor" />
              <rect x="6" y={media.isPlaying ? 1 : 7} width="3" height={media.isPlaying ? 12 : 6} fill="currentColor" />
              <rect x="11" y={media.isPlaying ? 4 : 10} width="3" height={media.isPlaying ? 9 : 3} fill="currentColor" />
            </svg>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={() => triggerMediaSessionAction('prev')} className="px-2 py-0.5 rounded hover:bg-white/15 cursor-pointer font-bold">Prev</button>
            <button type="button" onClick={() => triggerMediaSessionAction('toggle')} className="px-3 py-0.5 rounded bg-sky-500 text-white font-bold cursor-pointer">
              {media.isPlaying ? 'Pause' : 'Play'}
            </button>
            <button type="button" onClick={() => triggerMediaSessionAction('next')} className="px-2 py-0.5 rounded hover:bg-white/15 cursor-pointer font-bold">Next</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {channels.map((ch) => (
          <label key={ch.key} className="block space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span>{ch.label}</span>
              <span className="font-mono opacity-80">{ch.val}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={ch.val}
              onChange={(e) => update({ [ch.key]: Number(e.target.value) })}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </label>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1.5 border-t border-current/15 text-[11px]">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.systemSoundsEnabled}
            onChange={(e) => update({ systemSoundsEnabled: e.target.checked })}
          />
          <span>{isFa ? 'صداهای سیستم' : 'System sounds'}</span>
        </label>
        <button
          type="button"
          onClick={() => update({ volMaster: settings.volMaster === 0 ? 75 : 0 })}
          className="px-2 py-0.5 rounded border border-current/25 text-[10px] font-semibold cursor-pointer"
        >
          {settings.volMaster === 0 ? (isFa ? 'وصل صدا' : 'Unmute') : (isFa ? 'بی‌صدا' : 'Mute')}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. INTERACTIVE POWER & BATTERY FLYOUT
 * ============================================================================ */

const POWER_PLANS: Array<{ id: PowerPlanOption; en: string; fa: string }> = [
  { id: 'saver', en: 'Power Saver', fa: 'کم‌مصرف' },
  { id: 'balanced', en: 'Balanced', fa: 'متعادل' },
  { id: 'high', en: 'High Performance', fa: 'عملکرد بالا' },
  { id: 'ultimate', en: 'Ultimate', fa: 'نهایی' },
];

export const TaskbarPowerFlyout: React.FC<{ era: EraId; onClose: () => void }> = ({ era }) => {
  const { settings, update } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');
  const perf = getPowerPerfFactor(settings.powerPlan, settings.energySaver, settings.gameMode);
  const estHours =
    settings.powerPlan === 'saver' ? '7h 45m' : settings.powerPlan === 'balanced' ? '5h 20m' : settings.powerPlan === 'high' ? '3h 40m' : '2h 55m';

  return (
    <div
      data-testid="taskbar-power-flyout"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-12 right-2 w-[265px] max-w-[calc(100vw-16px)] p-3.5 text-xs space-y-2.5 select-none ${getEraFlyoutClass(era)}`}
      style={{ zIndex: Z_LAYERS.flyout + 20 }}
    >
      <div className="flex items-center justify-between border-b border-current/15 pb-2">
        <span className="font-bold flex items-center gap-2">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="2" y="7" width="16" height="10" rx="2" />
            <path d="M22 11v2" />
            <rect x="4.5" y="9.5" width="9" height="5" fill="#22C55E" stroke="none" />
          </svg>
          {isFa ? 'باتری و انرژی' : 'Battery & Power'}
        </span>
        <span className="font-mono text-[10.5px] opacity-80">84% · {estHours}</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {POWER_PLANS.map((p) => {
          const active = settings.powerPlan === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => update({ powerPlan: p.id })}
              className={`py-1.5 px-2 rounded border text-[10.5px] font-semibold cursor-pointer ${
                active ? 'bg-[#0078D4] text-white border-[#0078D4]' : 'border-current/20 hover:bg-sky-500/15'
              }`}
            >
              {isFa ? p.fa : p.en}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-current/15 text-[11px]">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.energySaver}
            onChange={(e) => update({ energySaver: e.target.checked })}
          />
          <span>{isFa ? 'ذخیره انرژی' : 'Energy Saver'}</span>
        </label>
        <span className="font-mono text-[10.5px] text-sky-400">{(2.2 * perf).toFixed(2)} GHz</span>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. WIN 10 / 11 LIVE WIDGETS BOARD FLYOUT
 * ============================================================================ */

const ERA_TRIVIA: Record<EraId, { en: string; fa: string }> = {
  '1.0': { en: 'Windows 1.0 shipped in 1985 on five 360 KB floppy disks.', fa: 'ویندوز ۱.۰ در سال ۱۹۸۵ روی پنج فلاپی ۳۶۰ کیلوبایتی عرضه شد.' },
  '3.1': { en: 'Windows 3.1 introduced TrueType fonts and Minesweeper.', fa: 'ویندوز ۳.۱ فونت‌های TrueType و بازی Minesweeper را محبوب کرد.' },
  '95': { en: 'Brian Eno composed the iconic Windows 95 startup chime.', fa: 'آهنگ استارتاپ ماندگار ویندوز ۹۵ را برایان اینو ساخت.' },
  xp: { en: 'Bliss was photographed in Sonoma County, California in 1996.', fa: 'تصویر معروف Bliss در سال ۱۹۹۶ در کالیفرنیا عکاسی شد.' },
  vista: { en: 'Vista introduced Aero Glass, DWM compositing & Desktop Gadgets.', fa: 'ویستا شیشه Aero Glass و گجت‌های دسکتاپ را معرفی کرد.' },
  '7': { en: 'Windows 7 debuted Aero Snap, Aero Peek & Jump Lists in 2009.', fa: 'ویندوز ۷ قابلیت‌های Aero Snap و Aero Peek را در ۲۰۰۹ ارائه داد.' },
  '8': { en: 'Windows 8 introduced the Metro Start Screen and Charms Bar.', fa: 'ویندوز ۸ رابط کاربری مترو و نوار Charms را معرفی کرد.' },
  '10': { en: 'Windows 10 unified desktop and modern Settings in 2015.', fa: 'ویندوز ۱۰ دسکتاپ و Settings مدرن را در ۲۰۱۵ یکپارچه کرد.' },
  '11': { en: 'Windows 11 debuted centered taskbar, Mica & Snap Layouts.', fa: 'ویندوز ۱۱ نوار وظیفه وسط‌چین، افکت Mica و Snap Layouts را آورد.' },
};

export const WidgetsBoardFlyout: React.FC<{ era: EraId; onClose: () => void }> = ({ era, onClose }) => {
  const { settings, update, focusRunning, focusRemainingSec, startFocus, pauseFocus } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');
  const hw = resolveEraHardwareProfile(era);
  const fMin = String(Math.floor(focusRemainingSec / 60)).padStart(2, '0');
  const fSec = String(focusRemainingSec % 60).padStart(2, '0');
  const trivia = ERA_TRIVIA[era] ?? ERA_TRIVIA['11'];

  return (
    <div
      data-testid="widgets-board-flyout"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed bottom-12 left-3 w-[340px] max-w-[calc(100vw-20px)] max-h-[76vh] overflow-y-auto p-4 space-y-3 text-xs select-none ${
        era === '11'
          ? 'rounded-2xl bg-[#1C2230]/92 text-white border border-white/15 backdrop-blur-2xl shadow-2xl'
          : 'rounded-sm bg-[#1F242D]/94 text-white border border-white/15 backdrop-blur-xl shadow-2xl'
      }`}
      style={{ zIndex: Z_LAYERS.flyout + 25 }}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="font-bold text-sm flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="3" width="8" height="8" rx="1.5" />
            <rect x="13" y="3" width="8" height="8" rx="1.5" />
            <rect x="3" y="13" width="8" height="8" rx="1.5" />
            <rect x="13" y="13" width="8" height="8" rx="1.5" />
          </svg>
          <span>{isFa ? 'بورد ویجت‌ها' : 'Widgets'}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-6 h-6 rounded hover:bg-white/15 flex items-center justify-center cursor-pointer"
        >
          ×
        </button>
      </div>

      {/* Weather Widget */}
      <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10">
        {!settings.privacyLocation ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-amber-200">
              {isFa ? 'دسترسی موقعیت خاموش است' : 'Location access is off'}
            </span>
            <button
              type="button"
              onClick={() => update({ privacyLocation: true })}
              className="px-2.5 py-1 rounded bg-[#0078D4] text-white text-[10.5px] font-semibold cursor-pointer"
            >
              {isFa ? 'فعال‌سازی' : 'Allow'}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10.5px] text-sky-300 font-semibold">{isFa ? 'تهران' : 'Tehran'}</div>
              <div className="text-2xl font-light leading-tight">22°C</div>
              <div className="text-[10px] opacity-75">{isFa ? 'آفتابی و صاف' : 'Clear & sunny'}</div>
            </div>
            <svg width="46" height="40" viewBox="0 0 46 40" aria-hidden="true">
              <circle cx="18" cy="15" r="9" fill="#FACC15" />
              <ellipse cx="26" cy="25" rx="13" ry="8" fill="#FFFFFF" opacity="0.92" />
            </svg>
          </div>
        )}
      </div>

      {/* Live Museum Hardware Telemetry */}
      <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 space-y-1.5">
        <div className="text-[10.5px] uppercase tracking-wider text-slate-400 font-semibold">
          {isFa ? 'مشخصات سخت‌افزاری نسل' : 'Era Hardware Telemetry'}
        </div>
        <div className="text-[11px] font-semibold text-white truncate">{hw.cpu}</div>
        <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono opacity-85">
          <span>RAM: {hw.ram}</span>
          <span>C: {settings.storageUsedGb.toFixed(1)} / 256 GB</span>
        </div>
      </div>

      {/* Focus Timer Card */}
      <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10.5px] text-slate-300">{isFa ? 'جلسه تمرکز (Pomodoro)' : 'Focus Session'}</div>
          <div className="text-lg font-mono font-bold text-sky-300">{fMin}:{fSec}</div>
        </div>
        <button
          type="button"
          onClick={() => (focusRunning ? pauseFocus() : startFocus())}
          className="px-3 py-1.5 rounded-lg bg-[#0078D4] hover:bg-[#106EBE] text-white text-[11px] font-semibold cursor-pointer"
        >
          {focusRunning ? (isFa ? 'توقف' : 'Pause') : (isFa ? 'شروع' : 'Start')}
        </button>
      </div>

      {/* Era Trivia Card */}
      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
          {isFa ? 'دانستنی تاریخی' : 'Museum History'}
        </div>
        <p className="text-[11px] leading-relaxed opacity-85">{isFa ? trivia.fa : trivia.en}</p>
      </div>
    </div>
  );
};

/* ============================================================================
 * WIN 11 UNIFIED FLUENT 2 QUICK SETTINGS PANEL (6 Toggles + 2 Sliders + Footer)
 * ========================================================================== */

export const Win11QuickSettingsFlyout: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { settings, update } = useSystemSettings();
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');
  const [volume, setVolume] = useSimSetting<number>('SoundVolume', 70);
  const [muted, setMuted] = useSimSetting<number>('Muted', 0);
  const [brightness, setBrightness] = useSimSetting<number>('ScreenBrightness', 100);
  const [, setNightLightReg] = useSimSetting<number>('NightLight', 0);
  const [btOn, setBtOn] = useState(true);

  const isDark = win11Variant === 'Dark';
  const batteryPct = settings.energySaver ? 72 : 94;

  const tiles: Array<{
    id: string;
    label: string;
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
  }> = [
    {
      id: 'wifi',
      label: isFa ? 'وای‌فای' : 'Wi-Fi',
      active: settings.wifiEnabled && !settings.airplaneMode,
      onClick: () => update({ wifiEnabled: !settings.wifiEnabled, airplaneMode: false }),
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0" strokeLinecap="round" />
          <circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      id: 'bluetooth',
      label: isFa ? 'بلوتوث' : 'Bluetooth',
      active: btOn && !settings.airplaneMode,
      onClick: () => setBtOn((v) => !v),
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 7l10 10-5 4V3l5 4L7 17" />
        </svg>
      ),
    },
    {
      id: 'airplane',
      label: isFa ? 'حالت پرواز' : 'Airplane mode',
      active: settings.airplaneMode,
      onClick: () => update({ airplaneMode: !settings.airplaneMode }),
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
        </svg>
      ),
    },
    {
      id: 'saver',
      label: isFa ? 'ذخیره انرژی' : 'Energy saver',
      active: settings.energySaver,
      onClick: () => update({ energySaver: !settings.energySaver }),
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="7" width="16" height="10" rx="2" />
          <path d="M22 11v2M10 10c-2 0-3.5 1.8-3.5 4 2.2 0 4-1.5 4-3.5 0-.2 0-.4-.5-.5z" />
        </svg>
      ),
    },
    {
      id: 'nightlight',
      label: isFa ? 'نور شب' : 'Night light',
      active: settings.nightLightEnabled,
      onClick: () => {
        const next = !settings.nightLightEnabled;
        update({ nightLightEnabled: next });
        setNightLightReg(next ? 1 : 0);
      },
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3" />
        </svg>
      ),
    },
    {
      id: 'contrast',
      label: isFa ? 'کنتراست بالا' : 'High Contrast',
      active: settings.colorFilter !== 'none',
      onClick: () =>
        update({ colorFilter: settings.colorFilter === 'none' ? 'inverted' : 'none' }),
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
  ];

  const handleVolumeRelease = () => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playVolumeDing('11');
    } catch {
      /* audio unavailable */
    }
  };

  return (
    <div
      data-testid="win11-quick-settings-panel"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed right-3 w-[348px] max-w-[calc(100vw-20px)] rounded-2xl border shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl overflow-hidden text-xs select-none"
      style={{
        bottom: 56,
        zIndex: Z_LAYERS.flyout + 24,
        background: isDark ? 'rgba(32,34,42,0.92)' : 'rgba(244,247,252,0.95)',
        color: isDark ? '#F1F5F9' : '#0F172A',
        borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Variable", "Segoe UI", sans-serif',
      }}
    >
      {/* 6 Pill Toggles */}
      <div className="p-4 grid grid-cols-3 gap-2.5">
        {tiles.map((t) => (
          <div key={t.id} className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              data-testid={`win11-qs-${t.id}`}
              onClick={t.onClick}
              className={`w-full h-11 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                t.active
                  ? 'bg-[#0067C0] text-white border-[#60A5FA]/60'
                  : isDark
                    ? 'bg-white/[0.08] hover:bg-white/[0.14] border-white/12 text-slate-100'
                    : 'bg-white hover:bg-slate-100 border-black/10 text-slate-800'
              }`}
            >
              {t.icon}
            </button>
            <span className="text-[10.5px] leading-tight text-center font-medium opacity-90">{t.label}</span>
          </div>
        ))}
      </div>

      {/* Brightness & Volume Sliders */}
      <div className="px-4 pb-4 space-y-3">
        <div className="flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="shrink-0 opacity-85" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3" strokeLinecap="round" />
          </svg>
          <input
            type="range"
            data-testid="win11-qs-brightness"
            min={35}
            max={100}
            value={settings.brightness}
            onChange={(e) => {
              const v = Number(e.target.value);
              update({ brightness: v });
              setBrightness(v);
            }}
            className="flex-1 accent-[#0067C0] cursor-pointer"
          />
          <span className="w-8 text-end font-mono text-[10.5px] opacity-75">{Math.min(settings.brightness, brightness)}%</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="win11-qs-mute"
            onClick={() => {
              const nextMuted = muted === 1 ? 0 : 1;
              setMuted(nextMuted);
              update({ systemSoundsEnabled: nextMuted === 0 });
            }}
            className="w-5 h-5 flex items-center justify-center cursor-pointer opacity-85 hover:opacity-100 shrink-0"
            aria-label="Mute"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {muted === 1 || volume === 0 ? (
                <path d="M22 9l-6 6M16 9l6 6" />
              ) : (
                <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14" />
              )}
            </svg>
          </button>
          <input
            type="range"
            data-testid="win11-qs-volume"
            min={0}
            max={100}
            value={muted === 1 ? 0 : settings.volMaster}
            onChange={(e) => {
              const v = Number(e.target.value);
              update({ volMaster: v, systemSoundsEnabled: v > 0 });
              setVolume(v);
              if (muted === 1 && v > 0) setMuted(0);
            }}
            onPointerUp={handleVolumeRelease}
            onKeyUp={handleVolumeRelease}
            className="flex-1 accent-[#0067C0] cursor-pointer"
          />
          <span className="w-8 text-end font-mono text-[10.5px] opacity-75">{muted === 1 ? '0%' : `${settings.volMaster}%`}</span>
        </div>
      </div>

      {/* Footer: Battery % + All Settings Gear */}
      <div className={`px-4 py-2.5 border-t flex items-center justify-between text-[11px] ${
        isDark ? 'bg-black/20 border-white/10' : 'bg-black/[0.04] border-black/8'
      }`}>
        <div className="flex items-center gap-2 font-medium opacity-85">
          <svg width="18" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <rect x="2" y="7" width="16" height="10" rx="2" />
            <path d="M22 11v2" />
            <rect x="4.5" y="9.5" width={Math.max(2, Math.round((batteryPct / 100) * 11))} height="5" fill={settings.energySaver ? '#22C55E' : 'currentColor'} stroke="none" />
          </svg>
          <span>{batteryPct}%</span>
        </div>
        <button
          type="button"
          data-testid="win11-qs-settings-btn"
          title={isFa ? 'همه تنظیمات' : 'All Settings'}
          onClick={() => {
            onClose();
            useWindowManager.getState().open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
          }}
          className="w-8 h-8 rounded-lg hover:bg-current/12 flex items-center justify-center cursor-pointer"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
};
