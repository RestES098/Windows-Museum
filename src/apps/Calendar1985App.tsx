/**
 * Phase 5G-2A: Authentic `Calendar` (`CALENDAR.EXE` — Windows 1.0 / 3.1)
 * - Day View (F8) with hourly slots 00:00-23:00 + 3-line scratch pad
 * - Month View (F9) synced to Gregorian / Jalali calendar preference
 * - Alarm toggle (F5) per hour + working Test Alarm (mute-safe chime + OS notification)
 * - Real VFS persistence (.CAL files in C:\Documents) + localStorage auto-save
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { claimTopZIndex } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { useSystemSettings } from '../system/systemSettingsStore';
import {
  createFile as vfsCreateFile,
  readFile as vfsReadFile,
  useVfs,
  writeFile as vfsWriteFile,
} from '../system/vfsStore';

export const CALENDAR_1985_OPEN_EVENT = 'wes:open-calendar-1985';

export function openCalendar1985(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CALENDAR_1985_OPEN_EVENT));
}

const STORAGE_KEY = 'win_sim_calendar1985_v1';

interface DaySchedule {
  slots: Record<string, string>;
  alarms: string[];
  scratch: string;
}

type CalendarData = Record<string, DaySchedule>;

const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);

const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_FA = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];

const JALALI_MONTHS_FA = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toJalali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

function loadInitialData(): CalendarData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object') return parsed as CalendarData;
    }
  } catch {
    /* ignore */
  }
  const today = dateKey(new Date());
  return {
    [today]: {
      slots: {
        '09:00': 'Boot Windows 1.01 MS-DOS Executive',
        '14:00': 'Check BBS 2400 BAUD messages',
        '18:00': 'Test Alarm Bell (F5)',
      },
      alarms: ['09:00', '18:00'],
      scratch: 'Windows Museum · Collector\'s Edition — Press F8 Day View, F9 Month View, F5 Alarm.',
    },
  };
}

const BellSvg: React.FC<{ active: boolean }> = ({ active }) => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M8 2a4 4 0 0 0-4 4v3l-1.5 2h11L12 9V6a4 4 0 0 0-4-4Z"
      fill={active ? '#DC2626' : 'none'}
      stroke={active ? '#7F1D1D' : '#64748B'}
      strokeWidth="1.2"
    />
    <path d="M6.5 12a1.5 1.5 0 0 0 3 0" stroke={active ? '#7F1D1D' : '#64748B'} strokeWidth="1.2" />
  </svg>
);

export const Calendar1985App: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { settings } = useSystemSettings();
  const { nodes } = useVfs();

  const [open, setOpen] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [pos, setPos] = useState({ x: 86, y: 78 });
  const [view, setView] = useState<'day' | 'month'>('day');
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [selectedHour, setSelectedHour] = useState<string>('09:00');
  const [data, setData] = useState<CalendarData>(loadInitialData);
  const [openMenu, setOpenMenu] = useState<'file' | 'view' | 'alarm' | 'options' | null>(null);
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const [currentFileName, setCurrentFileName] = useState('Schedule_1985.cal');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const onOpen = () => {
      setZIndex(claimTopZIndex());
      setOpen(true);
      setOpenMenu(null);
    };
    window.addEventListener(CALENDAR_1985_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CALENDAR_1985_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  }, [data]);

  const activeKey = dateKey(selectedDate);
  const daySched: DaySchedule = data[activeKey] ?? { slots: {}, alarms: [], scratch: '' };
  const isJalali = settings.calendarType === 'jalali';

  const calFiles = useMemo(
    () =>
      Object.values(nodes ?? {}).filter(
        (n) => n && n.kind === 'file' && n.name.toLowerCase().endsWith('.cal'),
      ),
    [nodes],
  );

  const toggleAlarm = (hour: string) => {
    setData((prev) => {
      const cur = prev[activeKey] ?? { slots: {}, alarms: [], scratch: '' };
      const has = cur.alarms.includes(hour);
      const alarms = has ? cur.alarms.filter((h) => h !== hour) : [...cur.alarms, hour];
      return { ...prev, [activeKey]: { ...cur, alarms } };
    });
    setStatusMsg(isFa ? `زنگ ساعت ${hour} تغییر کرد` : `Alarm toggled for ${hour}`);
  };

  const triggerTestAlarm = () => {
    soundEngine.unlock();
    soundEngine.syncVolume();
    soundEngine.playExclamation(era === '1.0' ? '1.0' : '3.1');
    const text = daySched.slots[selectedHour] || (isFa ? 'یادآور تقویم ۱۹۸۵' : 'Calendar 1985 reminder');
    emitOsNotification({
      title: isFa ? `زنگ تقویم — ${selectedHour}` : `Calendar Alarm — ${selectedHour}`,
      body: text,
      appName: 'CALENDAR.EXE',
      iconKind: 'system',
    });
    setStatusMsg(isFa ? `آلارم آزمایشی پخش شد (${selectedHour})` : `Test alarm fired (${selectedHour})`);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F8') {
        e.preventDefault();
        setView('day');
      } else if (e.key === 'F9') {
        e.preventDefault();
        setView('month');
      } else if (e.key === 'F5') {
        e.preventDefault();
        toggleAlarm(selectedHour);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const isWin1 = era === '1.0';
  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = pos.x;
    const oy = pos.y;
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: Math.max(4, Math.min(window.innerWidth - 260, ox + (ev.clientX - sx))),
        y: Math.max(24, Math.min(window.innerHeight - 160, oy + (ev.clientY - sy))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const updateSlot = (hour: string, value: string) => {
    setData((prev) => {
      const cur = prev[activeKey] ?? { slots: {}, alarms: [], scratch: '' };
      return {
        ...prev,
        [activeKey]: {
          ...cur,
          slots: { ...cur.slots, [hour]: value },
        },
      };
    });
  };

  const updateScratch = (value: string) => {
    setData((prev) => {
      const cur = prev[activeKey] ?? { slots: {}, alarms: [], scratch: '' };
      return { ...prev, [activeKey]: { ...cur, scratch: value } };
    });
  };

  const saveToVfs = () => {
    const payload = JSON.stringify({ format: 'CALENDAR.EXE', version: 1, data }, null, 2);
    const existing = calFiles.find((f) => f.name.toLowerCase() === currentFileName.toLowerCase());
    if (existing) {
      vfsWriteFile(existing.id, payload);
      setStatusMsg(isFa ? `ذخیره شد: ${existing.name}` : `Saved ${existing.name} to C:\\Documents`);
    } else {
      const created = vfsCreateFile(VFS_IDS.documents, currentFileName, payload, 'text');
      if (created) {
        setStatusMsg(isFa ? `ساخته شد: ${created.name}` : `Created C:\\Documents\\${created.name}`);
      }
    }
    emitOsNotification({
      title: isFa ? 'تقویم ذخیره شد' : 'Calendar Saved',
      body: `C:\\Documents\\${currentFileName}`,
      appName: 'CALENDAR.EXE',
      iconKind: 'system',
    });
    setOpenMenu(null);
  };

  const loadFromVfs = (nodeId: string, name: string) => {
    const raw = vfsReadFile(nodeId);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        const candidate = obj.data && typeof obj.data === 'object' ? (obj.data as CalendarData) : (obj as CalendarData);
        setData(candidate);
        setCurrentFileName(name);
        setStatusMsg(isFa ? `بارگذاری شد: ${name}` : `Loaded ${name}`);
      }
    } catch {
      setStatusMsg(isFa ? 'فایل .CAL نامعتبر است' : 'Invalid .CAL file');
    }
    setFilePickerOpen(false);
    setOpenMenu(null);
  };

  const shiftDay = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d);
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(selectedDate);
    d.setMonth(d.getMonth() + delta);
    setSelectedDate(d);
  };

  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const jal = toJalali(year, month + 1, selectedDate.getDate());

  return (
    <div
      data-testid="calendar-1985-app"
      className="fixed w-[470px] max-w-[96vw] flex flex-col select-none text-xs font-mono text-black bg-white"
      style={{
        left: pos.x,
        top: Math.max(56, pos.y),
        maxHeight: '84dvh',
        zIndex,
        border: isWin1 ? '2px solid #000000' : '2px outset #FFFFFF',
        boxShadow: isWin1 ? '4px 4px 0 #000000' : '3px 3px 0 rgba(0,0,0,0.45)',
      }}
      onPointerDown={() => setZIndex(claimTopZIndex())}
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Titlebar */}
      <div
        onPointerDown={startDrag}
        className="px-2 py-1 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{ background: isWin1 ? '#0000AA' : '#000080' }}
      >
        <div className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="1.5" y="2.5" width="13" height="12" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
            <rect x="1.5" y="2.5" width="13" height="3.2" fill="#DC2626" />
            <rect x="4" y="7.5" width="2.2" height="2" fill="#000080" />
            <rect x="7" y="7.5" width="2.2" height="2" fill="#000000" />
            <rect x="10" y="7.5" width="2.2" height="2" fill="#000000" />
            <rect x="4" y="10.8" width="2.2" height="2" fill="#000000" />
            <rect x="7" y="10.8" width="2.2" height="2" fill="#DC2626" />
          </svg>
          <span>{isFa ? `تقویم ۱۹۸۵ — ${currentFileName}` : `Calendar — ${currentFileName}`}</span>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setOpen(false)}
          className="px-1.5 bg-[#C0C0C0] text-black border border-black font-bold leading-tight cursor-pointer"
        >
          x
        </button>
      </div>

      {/* Menu Bar */}
      <div
        className="px-1.5 py-0.5 bg-[#E5E7EB] border-b border-black flex items-center gap-2 relative shrink-0 text-[11px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'file' ? null : 'file'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full w-44 bg-white border border-black shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={() => {
                  setData({ [dateKey(new Date())]: { slots: {}, alarms: [], scratch: '' } });
                  setCurrentFileName(`Schedule_${Date.now().toString().slice(-4)}.cal`);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                New
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilePickerOpen(true);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Open (.CAL)...
              </button>
              <button
                type="button"
                onClick={saveToVfs}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Save to VFS (.CAL)
              </button>
              <div className="my-0.5 border-t border-slate-300" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'view' ? null : 'view'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="absolute left-0 top-full w-40 bg-white border border-black shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={() => {
                  setView('day');
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Day (F8)
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('month');
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Month (F9)
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'alarm' ? null : 'alarm'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Alarm
          </button>
          {openMenu === 'alarm' && (
            <div className="absolute left-0 top-full w-44 bg-white border border-black shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={() => {
                  toggleAlarm(selectedHour);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Set/Toggle Alarm (F5)
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerTestAlarm();
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Test Alarm Sound
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'options' ? null : 'options'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Options
          </button>
          {openMenu === 'options' && (
            <div className="absolute left-0 top-full w-44 bg-white border border-black shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(new Date());
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Jump to Today
              </button>
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setView(view === 'day' ? 'month' : 'day')}
            className="px-2 py-0.2 bg-[#C0C0C0] border border-black text-[10px] cursor-pointer hover:bg-white"
          >
            {view === 'day' ? 'Month F9' : 'Day F8'}
          </button>
          <button
            type="button"
            onClick={triggerTestAlarm}
            className="px-2 py-0.2 bg-[#C0C0C0] border border-black text-[10px] cursor-pointer hover:bg-white flex items-center gap-1"
          >
            <BellSvg active />
            <span>{isFa ? 'تست' : 'Alarm'}</span>
          </button>
        </div>
      </div>

      {/* Date Header Strip */}
      <div className="px-2 py-1.5 bg-[#D4D0C8] border-b border-black flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => (view === 'day' ? shiftDay(-1) : shiftMonth(-1))}
            className="px-2 py-0.5 bg-white border border-black cursor-pointer font-bold"
          >
            &lt;
          </button>
          <button
            type="button"
            onClick={() => (view === 'day' ? shiftDay(1) : shiftMonth(1))}
            className="px-2 py-0.5 bg-white border border-black cursor-pointer font-bold"
          >
            &gt;
          </button>
        </div>
        <div className="text-center">
          <div className="font-bold text-[12px]">
            {WEEKDAYS_EN[selectedDate.getDay()]}, {MONTHS_EN[month]} {selectedDate.getDate()}, {year}
          </div>
          {isJalali && (
            <div className="text-[10px] text-[#000080] font-semibold" dir="rtl">
              {jal.jd} {JALALI_MONTHS_FA[jal.jm - 1]} {jal.jy}
            </div>
          )}
        </div>
        <div className="text-[10px] font-bold text-[#000080]">
          {daySched.alarms.length} ALM
        </div>
      </div>

      {/* File Picker Overlay */}
      {filePickerOpen && (
        <div className="p-2 bg-[#FFFBEB] border-b border-black space-y-1 shrink-0">
          <div className="flex items-center justify-between font-bold text-[10px]">
            <span>{isFa ? 'فایل‌های .CAL ذخیره شده در VFS:' : 'Saved .CAL files in Shared VFS:'}</span>
            <button type="button" onClick={() => setFilePickerOpen(false)} className="px-1 border border-black cursor-pointer">
              x
            </button>
          </div>
          {calFiles.length === 0 ? (
            <div className="text-[10px] text-slate-600">{isFa ? 'هیچ فایل .CAL پیدا نشد.' : 'No .CAL files found yet. Use File -> Save to VFS.'}</div>
          ) : (
            <div className="flex flex-wrap gap-1">
              {calFiles.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => loadFromVfs(f.id, f.name)}
                  className="px-2 py-0.5 bg-white border border-black hover:bg-[#000080] hover:text-white cursor-pointer text-[10px]"
                >
                  {f.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Body */}
      {view === 'day' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-[210px] max-h-[270px] overflow-y-auto divide-y divide-slate-300 bg-white">
            {HOURS.map((hour) => {
              const hasAlarm = daySched.alarms.includes(hour);
              const isSelected = selectedHour === hour;
              return (
                <div
                  key={hour}
                  onClick={() => setSelectedHour(hour)}
                  className={`flex items-center gap-1.5 px-2 py-0.5 ${isSelected ? 'bg-[#DBEAFE]' : ''}`}
                >
                  <button
                    type="button"
                    title="Toggle Alarm (F5)"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedHour(hour);
                      toggleAlarm(hour);
                    }}
                    className="w-5 h-5 flex items-center justify-center shrink-0 cursor-pointer border border-transparent hover:border-black"
                  >
                    <BellSvg active={hasAlarm} />
                  </button>
                  <span className="w-11 shrink-0 font-bold text-[11px]">{hour}</span>
                  <input
                    type="text"
                    value={daySched.slots[hour] ?? ''}
                    onChange={(e) => updateSlot(hour, e.target.value)}
                    onFocus={() => setSelectedHour(hour)}
                    placeholder=""
                    className="flex-1 min-w-0 bg-transparent outline-none text-[11px] select-text"
                  />
                </div>
              );
            })}
          </div>
          <div className="border-t-2 border-black bg-[#F8FAFC] p-1.5 shrink-0">
            <div className="text-[10px] font-bold text-[#000080] mb-0.5">
              {isFa ? 'یادداشت سریع (Scratch Pad):' : 'Scratch Pad:'}
            </div>
            <textarea
              rows={2}
              value={daySched.scratch}
              onChange={(e) => updateScratch(e.target.value)}
              className="w-full bg-white border border-black p-1 text-[11px] outline-none resize-none select-text"
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 p-2.5 bg-white">
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10px] border-b border-black pb-1 mb-1">
            {(isFa ? WEEKDAYS_FA : WEEKDAYS_EN).map((wd) => (
              <span key={wd}>{wd}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDow }, (_, i) => (
              <div key={`pad-${i}`} className="h-9" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const dayNum = i + 1;
              const d = new Date(year, month, dayNum);
              const k = dateKey(d);
              const info = data[k];
              const hasNotes = Boolean(info && Object.values(info.slots).some((v) => v.trim().length > 0));
              const hasAlarms = Boolean(info && info.alarms.length > 0);
              const isSelected = dayNum === selectedDate.getDate();
              const isToday = k === dateKey(new Date());
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setView('day');
                  }}
                  className={`h-9 border text-[11px] font-bold flex flex-col items-center justify-center cursor-pointer relative ${
                    isSelected
                      ? 'bg-[#000080] text-white border-black'
                      : isToday
                        ? 'bg-[#FEF08A] text-black border-black'
                        : 'bg-white text-black border-slate-400 hover:bg-[#DBEAFE]'
                  }`}
                >
                  <span>{dayNum}</span>
                  {(hasNotes || hasAlarms) && (
                    <span className="flex items-center gap-0.5 mt-0.5">
                      {hasNotes && <span className={`w-1.5 h-1.5 ${isSelected ? 'bg-white' : 'bg-[#0000AA]'}`} />}
                      {hasAlarms && <span className="w-1.5 h-1.5 bg-[#DC2626]" />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div className="px-2 py-0.5 bg-[#D4D0C8] border-t border-black flex items-center justify-between text-[10px] shrink-0">
        <span className="truncate">{statusMsg || (isFa ? 'F8 روزانه | F9 ماهانه | F5 آلارم' : 'F8 Day | F9 Month | F5 Alarm')}</span>
        <span className="font-bold shrink-0">{isJalali ? 'SHAMSI' : 'GREG'}</span>
      </div>
    </div>
  );
};
