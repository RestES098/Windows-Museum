import React, { useEffect, useState } from 'react';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const TaskbarClockFlyout: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.clockFlyoutOpen);
  const setOpen = useRealismStore((s) => s.setClockFlyoutOpen);

  const [now, setNow] = useState(() => new Date());
  const [viewDate, setViewDate] = useState(() => new Date());

  // Global listener on [data-testid="taskbar-clock"]
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const clockEl = e.target.closest('[data-testid="taskbar-clock"]');
      if (clockEl) {
        e.stopPropagation();
        setOpen(!useRealismStore.getState().clockFlyoutOpen);
        return;
      }
      if (
        useRealismStore.getState().clockFlyoutOpen &&
        !e.target.closest('[data-testid="taskbar-clock-flyout"]')
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useRealismStore.getState().clockFlyoutOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('click', onDocClick, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('click', onDocClick, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    setViewDate(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayMatch = year === now.getFullYear() && month === now.getMonth();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const chromeClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[3px_3px_0_rgba(0,0,0,0.4)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-md shadow-xl'
      : isAero
        ? 'bg-slate-900/80 text-white border border-white/60 rounded-lg shadow-[0_14px_36px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/88 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  const bottomOffset = Math.max(34, ERA_CONFIG[era].taskbar.height + 6);

  return (
    <div
      data-testid="taskbar-clock-flyout"
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed right-2.5 w-[312px] p-3.5 text-xs select-none ${chromeClass}`}
      style={{ bottom: bottomOffset, zIndex: Z_LAYERS.flyout + 5 }}
    >
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-current/15">
        <span className="font-semibold">Date and Time</span>
        <span className="tabular-nums opacity-80">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Live SVG Analog Clock */}
        <div className="shrink-0 flex flex-col items-center gap-1">
          <svg
            width="92"
            height="92"
            viewBox="0 0 100 100"
            className="drop-shadow"
            aria-label="Analog clock"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill={isClassic || isXP ? '#FFFFFF' : '#0F172A'}
              stroke={isAero ? '#7DD3FC' : isClassic ? '#404040' : '#38BDF8'}
              strokeWidth="3"
            />
            {Array.from({ length: 12 }, (_, i) => {
              const ang = (i * 30 * Math.PI) / 180;
              const x1 = 50 + Math.sin(ang) * 36;
              const y1 = 50 - Math.cos(ang) * 36;
              const x2 = 50 + Math.sin(ang) * 40;
              const y2 = 50 - Math.cos(ang) * 40;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isClassic || isXP ? '#1E293B' : '#CBD5E1'}
                  strokeWidth={i % 3 === 0 ? 2.2 : 1.2}
                />
              );
            })}
            {/* Hour hand */}
            <line
              x1="50"
              y1="50"
              x2={50 + Math.sin((hr * 30 * Math.PI) / 180) * 23}
              y2={50 - Math.cos((hr * 30 * Math.PI) / 180) * 23}
              stroke={isClassic || isXP ? '#0F172A' : '#FFFFFF'}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Minute hand */}
            <line
              x1="50"
              y1="50"
              x2={50 + Math.sin((min * 6 * Math.PI) / 180) * 33}
              y2={50 - Math.cos((min * 6 * Math.PI) / 180) * 33}
              stroke={isClassic || isXP ? '#1E293B' : '#E2E8F0'}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Second hand */}
            <line
              x1="50"
              y1="50"
              x2={50 + Math.sin((sec * 6 * Math.PI) / 180) * 37}
              y2={50 - Math.cos((sec * 6 * Math.PI) / 180) * 37}
              stroke="#EF4444"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="3" fill="#EF4444" />
          </svg>
          <span className="text-[10px] opacity-75">
            {now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>

        {/* Interactive Monthly Calendar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="px-1.5 py-0.5 rounded hover:bg-black/15 cursor-pointer"
              aria-label="Previous month"
            >
              ‹
            </button>
            <span className="font-semibold text-[11px]">
              {MONTHS[month]} {year}
            </span>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="px-1.5 py-0.5 rounded hover:bg-black/15 cursor-pointer"
              aria-label="Next month"
            >
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[10px]">
            {DAYS.map((d) => (
              <span key={d} className="font-semibold opacity-65 py-0.5">
                {d}
              </span>
            ))}
            {cells.map((day, i) => {
              const isToday = todayMatch && day === now.getDate();
              return (
                <span
                  key={i}
                  className={`py-0.5 rounded ${
                    isToday
                      ? isClassic
                        ? 'bg-[#000080] text-white font-bold'
                        : 'bg-sky-500 text-white font-bold'
                      : day
                        ? 'opacity-90'
                        : ''
                  }`}
                >
                  {day ?? ''}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
