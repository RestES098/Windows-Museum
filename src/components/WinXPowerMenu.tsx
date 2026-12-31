/**
 * Phase 5F-2C: Authentic Win + X Power User Menu (Win 8/8.1, Win 10, Win 11)
 * - Triggered by right-clicking the Start button OR pressing Alt+X OR Run -> `winx`.
 * - Adapts chrome across Metro Charcoal (8/8.1), Fluent Sharp (10), and Rounded Acrylic/Mica (11).
 * - 14 100% live OS actions with crisp inline SVGs (zero Unicode emojis or dingbats).
 */
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { openEventViewer } from '../apps/EventViewerApp';
import { soundEngine } from '../audio/soundEngine';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useEraSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const WINX_MENU_EVENT = 'wes:toggle-winx-menu';

export interface WinXEventDetail {
  x?: number;
  y?: number;
  toggle?: boolean;
}

export function openWinXPowerMenu(detail: WinXEventDetail = { toggle: true }): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<WinXEventDetail>(WINX_MENU_EVENT, { detail }));
}

const WinXIcon: React.FC<{ kind: string }> = ({ kind }) => {
  const c = {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    className: 'shrink-0 opacity-85',
    'aria-hidden': true as const,
  };
  switch (kind) {
    case 'apps':
      return <svg {...c}><rect x="2" y="2" width="5" height="5" /><rect x="9" y="2" width="5" height="5" /><rect x="2" y="9" width="5" height="5" /><rect x="9" y="9" width="5" height="5" /></svg>;
    case 'power':
      return <svg {...c}><path d="M8 1.8v6M4.2 4.2a5.5 5.5 0 1 0 7.6 0" strokeLinecap="round" /></svg>;
    case 'event':
      return <svg {...c}><rect x="2" y="2.5" width="12" height="11" rx="1" /><path d="M4.5 6h7M4.5 9h5" strokeLinecap="round" /></svg>;
    case 'system':
      return <svg {...c}><rect x="2" y="3" width="12" height="8" rx="1" /><path d="M5.5 13h5M8 11v2" strokeLinecap="round" /></svg>;
    case 'devmgr':
      return <svg {...c}><rect x="4" y="4" width="8" height="8" rx="1" /><path d="M6 1.8v2.2M10 1.8v2.2M6 12v2.2M10 12v2.2M1.8 6H4M1.8 10H4M12 6h2.2M12 10h2.2" /></svg>;
    case 'defrag':
      return <svg {...c}><rect x="2" y="4" width="12" height="8" rx="1" /><path d="M4.5 7h2.5M9 7h2.5M4.5 9.5h5" strokeLinecap="round" /></svg>;
    case 'terminal':
      return <svg {...c}><rect x="2" y="3" width="12" height="10" rx="1" /><path d="M4.5 6.5L7 8.5l-2.5 2M8.5 10.5H11" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case 'taskmgr':
      return <svg {...c}><path d="M2 9h3l1.5-4.5L9 11.5 11 7l1.5 2H14" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case 'settings':
      return <svg {...c}><circle cx="8" cy="8" r="2.3" /><path d="M8 2v2M8 12v2M2 8h2M12 8h2M3.8 3.8l1.4 1.4M10.8 10.8l1.4 1.4M12.2 3.8l-1.4 1.4M5.2 10.8l-1.4 1.4" strokeLinecap="round" /></svg>;
    case 'explorer':
      return <svg {...c}><path d="M2 4.5h4.5l1.3 1.5H14v6.5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z" strokeLinejoin="round" /></svg>;
    case 'search':
      return <svg {...c}><circle cx="7" cy="7" r="4.2" /><path d="M10.2 10.2L14 14" strokeLinecap="round" /></svg>;
    case 'run':
      return <svg {...c}><rect x="2" y="3.5" width="12" height="9" rx="1" /><path d="M6 6.2L10 8l-4 1.8Z" fill="currentColor" stroke="none" /></svg>;
    default:
      return <svg {...c}><rect x="2" y="3" width="12" height="9" rx="1" /><path d="M2 10h12" /></svg>;
  }
};

export const WinXPowerMenu: React.FC = () => {
  const era = useSystem((s) => s.era);
  const setStartOpen = useSystem((s) => s.setStartOpen);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const authenticBoot = useSystem((s) => s.authenticBoot);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [win10Variant] = useEraSetting('10', 'ThemeVariant', 'Dark');
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');

  const [open, setOpen] = useState(false);
  const [powerSubOpen, setPowerSubOpen] = useState(false);
  const [posX, setPosX] = useState<number | null>(null);

  const isSupported = era === '8' || era === '10' || era === '11';

  useEffect(() => {
    setOpen(false);
    setPowerSubOpen(false);
  }, [era]);

  useEffect(() => {
    const onToggle = (ev: Event) => {
      const curEra = useSystem.getState().era;
      if (curEra !== '8' && curEra !== '10' && curEra !== '11') return;
      const d = (ev as CustomEvent<WinXEventDetail>).detail ?? {};
      setStartOpen(false);
      setPowerSubOpen(false);
      if (typeof d.x === 'number') setPosX(Math.max(8, Math.min(d.x, window.innerWidth - 260)));
      else setPosX(null);
      setOpen((prev) => (d.toggle === false ? true : !prev));
    };
    window.addEventListener(WINX_MENU_EVENT, onToggle);
    return () => window.removeEventListener(WINX_MENU_EVENT, onToggle);
  }, [setStartOpen]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('[data-winx-menu="true"]')) return;
      setOpen(false);
      setPowerSubOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        setPowerSubOpen(false);
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  if (!open || !isSupported || typeof document === 'undefined' || !document.body) return null;

  const isWin8 = era === '8';
  const isWin10 = era === '10';
  const isWin11 = era === '11';
  const isDark = isWin8 ? true : isWin10 ? win10Variant !== 'Light' : win11Variant === 'Dark';
  const tbHeight = ERA_CONFIG[era].taskbar.height;

  const runAction = (fn: () => void) => {
    setOpen(false);
    setPowerSubOpen(false);
    fn();
  };

  const wm = useWindowManager.getState();

  const items: Array<
    | { type: 'sep'; id: string }
    | { type: 'item'; id: string; icon: string; en: string; fa: string; onClick: () => void }
    | { type: 'power'; id: string; icon: string; en: string; fa: string }
  > = [
    { type: 'item', id: 'apps', icon: 'apps', en: 'Installed Apps', fa: 'برنامه‌های نصب‌شده', onClick: () => wm.open('controlpanel', { initialSection: 'programs' }, { w: 860, h: 580 }) },
    { type: 'item', id: 'power-opt', icon: 'power', en: 'Power Options', fa: 'گزینه‌های انرژی', onClick: () => wm.open('controlpanel', { initialSection: 'power' }, { w: 860, h: 580 }) },
    { type: 'item', id: 'eventvwr', icon: 'event', en: 'Event Viewer', fa: 'گزارش رویدادها', onClick: () => openEventViewer() },
    { type: 'item', id: 'system', icon: 'system', en: 'System', fa: 'مشخصات سیستم', onClick: () => wm.open('controlpanel', { initialSection: 'system' }, { w: 860, h: 580 }) },
    { type: 'item', id: 'devmgr', icon: 'devmgr', en: 'Device Manager', fa: 'مدیریت دستگاه‌ها', onClick: () => wm.open('controlpanel', { initialSection: 'device-manager' }, { w: 860, h: 580 }) },
    { type: 'item', id: 'defrag', icon: 'defrag', en: 'Optimize Drives', fa: 'بهینه‌سازی درایوها', onClick: () => wm.open('defrag') },
    { type: 'sep', id: 's1' },
    { type: 'item', id: 'terminal', icon: 'terminal', en: isWin11 ? 'Terminal' : isWin10 ? 'PowerShell' : 'Command Prompt', fa: 'ترمینال / خط فرمان', onClick: () => wm.open('terminal') },
    { type: 'item', id: 'taskmgr', icon: 'taskmgr', en: 'Task Manager', fa: 'مدیریت وظایف', onClick: () => useRealismStore.getState().setTaskMgrOpen(true) },
    { type: 'item', id: 'settings', icon: 'settings', en: isWin8 ? 'Control Panel' : 'Settings', fa: 'تنظیمات', onClick: () => wm.open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 }) },
    { type: 'item', id: 'explorer', icon: 'explorer', en: 'File Explorer', fa: 'مرورگر فایل', onClick: () => wm.open('explorer', { folderId: VFS_IDS.computer }) },
    { type: 'item', id: 'search', icon: 'search', en: 'Search', fa: 'جستجو', onClick: () => setStartOpen(true) },
    { type: 'item', id: 'run', icon: 'run', en: 'Run', fa: 'اجرای دستور (Run)', onClick: () => useRealismStore.getState().setRunOpen(true) },
    { type: 'sep', id: 's2' },
    { type: 'power', id: 'shutdown-menu', icon: 'power', en: 'Shut down or sign out', fa: 'خاموش کردن یا خروج' },
    { type: 'item', id: 'desktop', icon: 'desktop', en: 'Desktop', fa: 'نمایش دسکتاپ', onClick: () => wm.minimizeAll() },
  ];

  const hoverClass = isWin8
    ? 'hover:bg-[#00ADEF] hover:text-white'
    : isWin10
      ? 'hover:bg-[#0078D7] hover:text-white'
      : isDark
        ? 'hover:bg-white/12 rounded-md'
        : 'hover:bg-black/8 rounded-md';

  const leftPos =
    posX !== null
      ? posX
      : isWin11
        ? Math.max(12, Math.round(window.innerWidth * 0.5 - 240))
        : 4;

  const menu = (
    <div
      data-winx-menu="true"
      data-testid="winx-power-menu"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed w-[240px] max-w-[92vw] py-1.5 text-xs select-none border shadow-2xl ${
        isWin11 ? 'rounded-xl px-1.5 backdrop-blur-2xl' : 'rounded-none'
      }`}
      style={{
        left: isFa && posX === null ? 'auto' : leftPos,
        right: isFa && posX === null ? 8 : 'auto',
        bottom: tbHeight + (isWin11 ? 8 : 2),
        zIndex: Z_LAYERS.startMenu + 30,
        background: isWin8
          ? '#1B1B1B'
          : isWin10
            ? isDark
              ? 'rgba(31,31,31,0.97)'
              : 'rgba(242,242,242,0.98)'
            : isDark
              ? 'rgba(38,38,44,0.92)'
              : 'rgba(248,250,252,0.94)',
        color: isDark ? '#FFFFFF' : '#0F172A',
        borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Variable", "Segoe UI", sans-serif',
      }}
    >
      {items.map((entry) => {
        if (entry.type === 'sep') {
          return <div key={entry.id} className="my-1 mx-2 border-t border-current/12" />;
        }
        if (entry.type === 'power') {
          return (
            <div key={entry.id} className="relative">
              <button
                type="button"
                data-testid="winx-power-submenu-btn"
                onMouseEnter={() => setPowerSubOpen(true)}
                onClick={() => setPowerSubOpen((v) => !v)}
                className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-start cursor-pointer transition-colors ${hoverClass}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <WinXIcon kind={entry.icon} />
                  <span className="truncate">{isFa ? entry.fa : entry.en}</span>
                </span>
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d={isFa ? 'M7.5 2.5L4 6l3.5 3.5' : 'M4.5 2.5L8 6l-3.5 3.5'} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {powerSubOpen && (
                <div
                  className={`absolute bottom-0 w-40 py-1 border shadow-2xl ${
                    isWin11 ? 'rounded-xl px-1 backdrop-blur-2xl' : 'rounded-none'
                  }`}
                  style={{
                    left: isFa ? 'auto' : '100%',
                    right: isFa ? '100%' : 'auto',
                    background: isDark ? '#24242A' : '#FFFFFF',
                    color: isDark ? '#FFFFFF' : '#0F172A',
                    borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => runAction(() => useRealismStore.getState().setLockOpen(true))}
                    className={`w-full px-3 py-1.5 text-start cursor-pointer ${hoverClass}`}
                  >
                    {isFa ? 'حالت خواب (Sleep)' : 'Sleep'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(() => {
                        try {
                          soundEngine.unlock();
                          soundEngine.playShutdownChime(era);
                        } catch {
                          /* ignore */
                        }
                        useRealismStore.getState().setLockOpen(true);
                      })
                    }
                    className={`w-full px-3 py-1.5 text-start cursor-pointer ${hoverClass}`}
                  >
                    {isFa ? 'خروج از حساب' : 'Sign out'}
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction(() => setShutDownOpen(true))}
                    className={`w-full px-3 py-1.5 text-start cursor-pointer ${hoverClass}`}
                  >
                    {isFa ? 'خاموش کردن' : 'Shut down'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(() => {
                        try {
                          soundEngine.unlock();
                          soundEngine.playShutdownChime(era);
                        } catch {
                          /* ignore */
                        }
                        if (authenticBoot) {
                          useSystem.setState({ booting: era });
                        } else {
                          useWindowManager.setState({ windows: [], activeId: null });
                        }
                      })
                    }
                    className={`w-full px-3 py-1.5 text-start cursor-pointer ${hoverClass}`}
                  >
                    {isFa ? 'راه‌اندازی مجدد' : 'Restart'}
                  </button>
                </div>
              )}
            </div>
          );
        }
        return (
          <button
            key={entry.id}
            type="button"
            data-testid={`winx-item-${entry.id}`}
            onClick={() => runAction(entry.onClick)}
            className={`w-full px-3 py-1.5 flex items-center gap-2.5 text-start cursor-pointer transition-colors ${hoverClass}`}
          >
            <WinXIcon kind={entry.icon} />
            <span className="truncate">{isFa ? entry.fa : entry.en}</span>
          </button>
        );
      })}
    </div>
  );

  return createPortal(menu, document.body);
};
