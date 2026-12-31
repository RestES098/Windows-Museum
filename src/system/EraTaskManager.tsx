/**
 * Phase 5F-2C-Ultra: Unified EraTaskManager Modal Wrapper
 * - Mounts the exact same ground-up 9-era WindowsTaskManagerCore engine
 *   used by `appId: 'taskmgr'` inside a draggable, era-framed overlay portal
 *   when triggered by Ctrl+Shift+Esc, Win+X, Taskbar context menu, or Start Menu.
 */
import React, { useEffect, useRef, useState } from 'react';
import { WindowsTaskManagerCore } from '../apps/taskmgr/TaskManager';
import { useRealismStore } from '../components/realismStore';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const EraTaskManager: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.taskMgrOpen);
  const setOpen = useRealismStore((s) => s.setTaskMgrOpen);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [themeVariant] = useEraSetting(era, 'ThemeVariant', 'Default');
  const [darkModeReg] = useSimSetting<number>('DarkMode', 0);

  const [pos, setPos] = useState({ x: 96, y: 84 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const isLegacy = era === '1.0' || era === '3.1';
  const isWin9x = era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';
  const isDark = (isWin11 && (themeVariant === 'Dark' || darkModeReg === 1)) || (era === '10' && darkModeReg === 1);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 260, dragRef.current.ox + (ev.clientX - dragRef.current.sx))),
        y: Math.max(40, Math.min(window.innerHeight - 120, dragRef.current.oy + (ev.clientY - dragRef.current.sy))),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const title = isLegacy
    ? 'Task List'
    : isWin9x
      ? 'Close Program'
      : isFa
        ? 'مدیریت وظایف ویندوز (Task Manager)'
        : 'Task Manager';

  const frameW = isLegacy || isWin9x ? 'min(420px, calc(100vw - 24px))' : 'min(780px, calc(100vw - 24px))';
  const frameH = isLegacy || isWin9x ? 'min(340px, calc(100dvh - 120px))' : 'min(520px, calc(100dvh - 110px))';

  const headerCls = isLegacy
    ? 'bg-[#000080] text-white'
    : isWin9x
      ? 'bg-gradient-to-r from-[#000080] to-[#1084D0] text-white'
      : isXP
        ? 'bg-gradient-to-b from-[#0A5EEB] via-[#0054E3] to-[#003EC4] text-white'
        : isAero
          ? 'bg-gradient-to-b from-sky-200/80 via-sky-500/45 to-slate-800/45 text-slate-900 backdrop-blur-md border-b border-white/60'
          : isWin11
            ? isDark
              ? 'bg-[#202024] text-slate-100 border-b border-white/10'
              : 'bg-[#EFF4F9] text-slate-900 border-b border-black/8'
            : isDark
              ? 'bg-[#202020] text-slate-100 border-b border-white/10'
              : 'bg-white text-slate-900 border-b border-slate-200';

  return (
    <div
      data-testid="era-task-manager-modal"
      className={`fixed flex flex-col overflow-hidden shadow-2xl border ${
        isWin11
          ? `rounded-xl ${isDark ? 'border-white/15 bg-[#1F1F24]' : 'border-black/15 bg-[#F3F6FA]'}`
          : isAero
            ? 'rounded-lg border-white/75 bg-[#E6EFF8]/95 backdrop-blur-xl'
            : isXP
              ? 'rounded-t-lg border-[#0054E3] border-2 bg-[#ECE9D8]'
              : isWin9x || isLegacy
                ? 'rounded-none border-2 border-t-white border-l-white border-b-black border-r-black bg-[#C0C0C0]'
                : isDark
                  ? 'rounded-none border-white/20 bg-[#1F1F24]'
                  : 'rounded-none border-[#0078D4] bg-white'
      }`}
      style={{
        left: typeof window !== 'undefined' ? Math.max(8, Math.min(pos.x, window.innerWidth - 320)) : pos.x,
        top: typeof window !== 'undefined' ? Math.max(40, Math.min(pos.y, window.innerHeight - 240)) : pos.y,
        width: frameW,
        height: frameH,
        zIndex: Z_LAYERS.windowBase + 42,
      }}
    >
      <div
        onPointerDown={startDrag}
        className={`shrink-0 h-8 px-2.5 flex items-center justify-between gap-2 text-[11.5px] font-semibold cursor-grab active:cursor-grabbing ${headerCls}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
            <rect x="1.5" y="2.5" width="13" height="11" rx="1.2" />
            <path d="M3.5 9.5h2l1.5-4 2 6 1.5-2h2" />
          </svg>
          <span className="truncate">{title}</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close Task Manager"
          className="w-6 h-5 flex items-center justify-center rounded-sm hover:bg-rose-600 hover:text-white cursor-pointer"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 2l8 8M10 2L2 10" />
          </svg>
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <WindowsTaskManagerCore modal onClose={() => setOpen(false)} />
      </div>
    </div>
  );
};
