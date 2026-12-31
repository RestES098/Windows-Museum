/**
 * Phase 5B-3: 9-Era Taskbar Context Menu + Interactive Jump Lists
 * - Empty taskbar right-click: Cascade, Stacked, Side by side, Show desktop,
 *   Lock the taskbar (persisted checkmark), Task Manager, Taskbar settings.
 * - Taskbar button right-click (`[data-taskbar-app]` / `[data-taskbar-win]`):
 *   - Win 1.0–Vista: Authentic classic window control menu (Restore/Minimize/Maximize/Close).
 *   - Win 7–11: Interactive Jump List with live Recent items, Tasks (Open new window,
 *     Run as administrator), live Pin/Unpin to taskbar, and Close / Close all windows!
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { workArea } from '../kernel/geometry';
import { useSystem } from '../kernel/system';
import type { AppId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  setTaskbarLocked,
  togglePinTaskbar,
  useShellPins,
} from '../system/shellVerbRegistry';
import { useRealismStore } from './realismStore';

interface TaskbarMenuState {
  x: number;
  y: number;
  targetAppId?: AppId;
  targetWinId?: string;
}

const CheckSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="M3 8.5l3.2 3.2L13 4.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PinSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M9.5 2.5l4 4-3.5 1.5-2.5 2.5-1.5-1.5L8.5 6.5z" />
    <path d="M6 10l-3.5 3.5" strokeLinecap="round" />
  </svg>
);

const CloseSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
  </svg>
);

const ShieldMiniSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
    <path d="M8 1L2.5 3.1v4.4c0 3.7 2.3 6.3 5.5 7.5 3.2-1.2 5.5-3.8 5.5-7.5V3.1L8 1z" fill="#1E293B" />
    <path d="M8 2.1v5.8H3.6V3.9L8 2.1z" fill="#2563EB" />
    <path d="M8 2.1v5.8h4.4V3.9L8 2.1z" fill="#EAB308" />
    <path d="M8 7.9v5.9c-2.4-1-4.1-3-4.3-5.9H8z" fill="#EAB308" />
    <path d="M8 7.9v5.9c2.4-1 4.1-3 4.3-5.9H8z" fill="#2563EB" />
  </svg>
);

export const TaskbarContextMenu: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const pins = useShellPins();
  const [menu, setMenu] = useState<TaskbarMenuState | null>(null);
  const setTaskMgrOpen = useRealismStore((s) => s.setTaskMgrOpen);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const windows = useWindowManager((s) => s.windows);

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('[data-context-menu="true"]')) return;
      if (e.target.closest('[data-testid="start-button"]')) return;

      const inTaskbar = Boolean(
        e.target.closest(
          '[data-testid="baseline-taskbar"], [data-testid$="-taskbar"], [data-testid="win7-superbar"], [data-testid="win1-icon-tray"]',
        ),
      );
      const tbHeight = ERA_CONFIG[useSystem.getState().era].taskbar.height;
      const onBottomBar = tbHeight > 0 && e.clientY >= window.innerHeight - tbHeight;
      if (!inTaskbar && !onBottomBar) return;

      e.preventDefault();
      e.stopPropagation();

      const appBtn = e.target.closest('[data-taskbar-app], [data-win11-dock], [data-superbar-app]');
      const winBtn = e.target.closest('[data-taskbar-win]');
      const targetWinId = winBtn?.getAttribute('data-taskbar-win') ?? undefined;
      let targetAppId = (
        appBtn?.getAttribute('data-taskbar-app') ??
        appBtn?.getAttribute('data-win11-dock') ??
        appBtn?.getAttribute('data-superbar-app') ??
        undefined
      ) as AppId | undefined;

      if (!targetAppId && targetWinId) {
        const found = useWindowManager.getState().windows.find((w) => w.id === targetWinId);
        if (found) targetAppId = found.appId;
      }

      const estWidth = targetAppId ? 248 : 225;
      const estHeight = targetAppId ? 310 : 215;
      setMenu({
        x: Math.max(8, Math.min(e.clientX, window.innerWidth - estWidth)),
        y: Math.max(8, Math.min(e.clientY - estHeight, window.innerHeight - estHeight - tbHeight - 6)),
        targetAppId: targetAppId && APP_META[targetAppId] ? targetAppId : undefined,
        targetWinId,
      });
    };

    const onClose = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointerdown', onClose);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('pointerdown', onClose);
      window.removeEventListener('keydown', onKey, true);
    };
  }, []);

  if (!menu) return null;

  const is16Bit = era === '1.0' || era === '3.1';
  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';
  const isWin7Plus = era === '7' || era === '8' || era === '10' || era === '11';
  const isVistaPlus = era === 'vista' || isWin7Plus;

  const containerClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[3px_3px_0_rgba(0,0,0,0.45)] py-1 rounded-none'
    : isAero
      ? 'bg-[#F0F4FA]/94 text-slate-900 border border-white/85 rounded-md shadow-2xl backdrop-blur-xl py-1'
      : isWin11
        ? 'bg-[#202020]/94 text-slate-100 border border-white/15 rounded-xl shadow-[0_16px_42px_rgba(0,0,0,0.55)] backdrop-blur-2xl py-1.5'
        : era === '8'
          ? 'bg-[#1F1F1F] text-white border border-white/20 shadow-2xl py-1 rounded-none'
          : era === '10'
            ? 'bg-[#2B2B2B]/96 text-white border border-white/15 shadow-2xl py-1 rounded-none'
            : 'bg-white text-slate-900 border border-[#ACA899] shadow-xl py-1';

  const itemClass = isClassic
    ? 'px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex items-center gap-2'
    : isWin11
      ? 'mx-1.5 px-3 py-1.5 rounded-lg hover:bg-white/12 cursor-pointer flex items-center gap-2'
      : era === 'xp'
        ? 'px-3 py-1 hover:bg-[#316AC5] hover:text-white cursor-pointer flex items-center gap-2'
        : 'px-3 py-1.5 hover:bg-sky-500/20 cursor-pointer flex items-center gap-2';

  const cascadeWindows = () => {
    const wm = useWindowManager.getState();
    const area = workArea({ w: window.innerWidth, h: window.innerHeight }, era);
    const open = wm.windows.filter((w) => !w.minimized);
    open.forEach((w, idx) => {
      const step = (idx % 7) * 28;
      wm.setBounds(w.id, {
        x: area.x + 20 + step,
        y: area.y + 20 + step,
        w: Math.min(w.w, area.w - 60),
        h: Math.min(w.h, area.h - 60),
      });
    });
  };

  const tileStacked = () => {
    const wm = useWindowManager.getState();
    const area = workArea({ w: window.innerWidth, h: window.innerHeight }, era);
    const open = wm.windows.filter((w) => !w.minimized);
    if (open.length === 0) return;
    const hEach = Math.max(160, Math.floor(area.h / open.length));
    open.forEach((w, idx) => {
      wm.setBounds(w.id, { x: area.x, y: area.y + idx * hEach, w: area.w, h: hEach });
    });
  };

  const tileSideBySide = () => {
    const wm = useWindowManager.getState();
    const area = workArea({ w: window.innerWidth, h: window.innerHeight }, era);
    const open = wm.windows.filter((w) => !w.minimized);
    if (open.length === 0) return;
    const wEach = Math.max(220, Math.floor(area.w / open.length));
    open.forEach((w, idx) => {
      wm.setBounds(w.id, { x: area.x + idx * wEach, y: area.y, w: wEach, h: area.h });
    });
  };

  // TASKBAR APP BUTTON CONTEXT MENU / JUMP LIST
  if (menu.targetAppId) {
    const appId = menu.targetAppId;
    const meta = APP_META[appId];
    const appWins = windows.filter((w) => w.appId === appId);
    const singleWin = menu.targetWinId
      ? appWins.find((w) => w.id === menu.targetWinId) ?? appWins[0]
      : appWins[0];
    const isPinned = pins.pinnedTaskbarApps.includes(appId);
    const recents = pins.recentAppItems[appId] ?? [];
    const canElevate =
      isVistaPlus &&
      (appId === 'terminal' || appId === 'regedit' || appId === 'taskmgr' || appId === 'explorer');
    const wm = useWindowManager.getState();

    // Win 1.0 - Vista: Classic Window Control Menu
    if (!isWin7Plus) {
      return (
        <div
          data-context-menu="true"
          data-testid="taskbar-context-menu"
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed min-w-[205px] text-xs select-none ${containerClass}`}
          style={{ left: menu.x, top: menu.y, zIndex: Z_LAYERS.contextMenu + 8 }}
        >
          <div
            className={`${itemClass} ${!singleWin || !singleWin.minimized ? 'opacity-45 pointer-events-none' : ''}`}
            onClick={() => {
              if (singleWin) wm.restore(singleWin.id);
              setMenu(null);
            }}
          >
            {isFa ? 'بازگردانی (Restore)' : 'Restore'}
          </div>
          <div
            className={`${itemClass} ${!singleWin || singleWin.minimized ? 'opacity-45 pointer-events-none' : ''}`}
            onClick={() => {
              if (singleWin) wm.minimize(singleWin.id);
              setMenu(null);
            }}
          >
            {isFa ? 'کوچک کردن (Minimize)' : 'Minimize'}
          </div>
          <div
            className={`${itemClass} ${!singleWin || is16Bit ? 'opacity-45 pointer-events-none' : ''}`}
            onClick={() => {
              if (singleWin) wm.toggleMaximize(singleWin.id);
              setMenu(null);
            }}
          >
            {singleWin?.maximized
              ? isFa ? 'اندازه قبلی' : 'Restore Down'
              : isFa ? 'بزرگ‌نمایی (Maximize)' : 'Maximize'}
          </div>
          <div className="my-1 border-t border-current/15" />
          <div
            className={`${itemClass} font-semibold`}
            onClick={() => {
              if (singleWin && appWins.length === 1) void wm.close(singleWin.id);
              else appWins.forEach((w) => void wm.close(w.id));
              setMenu(null);
            }}
          >
            <CloseSvg />
            <span>
              {appWins.length > 1
                ? isFa ? `بستن همه (${appWins.length})` : `Close Group (${appWins.length})`
                : isFa ? 'بستن (Close)' : 'Close'}
            </span>
          </div>
        </div>
      );
    }

    // Win 7 - 11: Interactive Jump List
    return (
      <div
        data-context-menu="true"
        data-testid="taskbar-jump-list"
        dir={isFa ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className={`fixed w-[248px] text-xs select-none ${containerClass}`}
        style={{ left: menu.x, top: menu.y, zIndex: Z_LAYERS.contextMenu + 8 }}
      >
        {/* Jump List App Header */}
        <div className="px-3 py-1.5 flex items-center gap-2 border-b border-current/10 mb-1">
          <EraIcon kind={meta.icon} size={16} />
          <span className="font-bold truncate">{meta.title(era)}</span>
        </div>

        {/* Recent Items */}
        {recents.length > 0 && (
          <div className="mb-1">
            <div className="px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-60">
              {isFa ? 'موارد اخیر (Recent)' : 'Recent'}
            </div>
            {recents.slice(0, 4).map((it) => (
              <div
                key={it.id}
                className={itemClass}
                onClick={() => {
                  wm.open(appId, { ...it.payload });
                  setMenu(null);
                }}
              >
                <EraIcon kind={meta.icon} size={13} />
                <span className="truncate">{it.label}</span>
              </div>
            ))}
            <div className="my-1 border-t border-current/12" />
          </div>
        )}

        {/* Tasks */}
        <div className="px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-60">
          {isFa ? 'عملیات (Tasks)' : 'Tasks'}
        </div>
        <div
          className={itemClass}
          onClick={() => {
            wm.open(appId, { forceNewWindow: true });
            setMenu(null);
          }}
        >
          <EraIcon kind={meta.icon} size={13} />
          <span>{isFa ? 'باز کردن پنجره جدید' : 'Open new window'}</span>
        </div>
        {canElevate && (
          <div
            className={itemClass}
            onClick={() => {
              useSystem.getState().setUACRequest({ appId, props: { uacApproved: true } });
              setMenu(null);
            }}
          >
            <ShieldMiniSvg />
            <span>{isFa ? 'اجرا با دسترسی مدیر' : 'Run as administrator'}</span>
          </div>
        )}

        <div className="my-1 border-t border-current/12" />

        {/* Pin / Unpin */}
        <div
          className={itemClass}
          onClick={() => {
            togglePinTaskbar(appId);
            setMenu(null);
          }}
        >
          <PinSvg />
          <span>
            {isPinned
              ? isFa ? 'برداشتن از نوار وظیفه' : 'Unpin from taskbar'
              : isFa ? 'سنجاق به نوار وظیفه' : 'Pin to taskbar'}
          </span>
        </div>

        {/* Close Window / Close All */}
        {appWins.length > 0 && (
          <div
            className={`${itemClass} hover:!bg-rose-500/25`}
            onClick={() => {
              if (appWins.length === 1) void wm.close(appWins[0].id);
              else appWins.forEach((w) => void wm.close(w.id));
              setMenu(null);
            }}
          >
            <CloseSvg />
            <span>
              {appWins.length > 1
                ? isFa ? `بستن همه پنجره‌ها (${appWins.length})` : `Close all windows (${appWins.length})`
                : isFa ? 'بستن پنجره' : 'Close window'}
            </span>
          </div>
        )}
      </div>
    );
  }

  // EMPTY TASKBAR RIGHT-CLICK MENU
  return (
    <div
      data-context-menu="true"
      data-testid="taskbar-context-menu"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed min-w-[222px] text-xs select-none ${containerClass}`}
      style={{ left: menu.x, top: menu.y, zIndex: Z_LAYERS.contextMenu + 8 }}
    >
      <div
        onClick={() => {
          cascadeWindows();
          setMenu(null);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0" />
        <span>{isFa ? 'چیدمان آبشاری پنجره‌ها' : 'Cascade windows'}</span>
      </div>
      <div
        onClick={() => {
          tileStacked();
          setMenu(null);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0" />
        <span>{isFa ? 'چیدمان عمودی (Stacked)' : 'Show windows stacked'}</span>
      </div>
      <div
        onClick={() => {
          tileSideBySide();
          setMenu(null);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0" />
        <span>{isFa ? 'چیدمان کنار هم' : 'Show windows side by side'}</span>
      </div>
      <div
        onClick={() => {
          useWindowManager.getState().minimizeAll();
          setMenu(null);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0" />
        <span>{isFa ? 'نمایش دسکتاپ' : 'Show the desktop'}</span>
      </div>
      <div className="my-1 border-t border-current/15" />
      <div
        onClick={() => {
          setMenu(null);
          setTaskMgrOpen(true);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0" />
        <span>{isFa ? 'مدیر وظایف (Task Manager)' : 'Task Manager'}</span>
      </div>
      <div
        onClick={() => {
          setTaskbarLocked(!pins.taskbarLocked);
          setMenu(null);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0 flex items-center justify-center">
          {pins.taskbarLocked && <CheckSvg />}
        </span>
        <span>{isFa ? 'قفل کردن نوار وظیفه' : 'Lock the taskbar'}</span>
      </div>
      <div className="my-1 border-t border-current/15" />
      <div
        onClick={() => {
          setMenu(null);
          setPersonalizeOpen(true);
        }}
        className={itemClass}
      >
        <span className="w-3.5 shrink-0" />
        <span>
          {isFa
            ? era === '10' || era === '11'
              ? 'تنظیمات نوار وظیفه'
              : 'مشخصات نوار وظیفه'
            : era === '10' || era === '11'
              ? 'Taskbar settings'
              : 'Properties'}
        </span>
      </div>
    </div>
  );
};
