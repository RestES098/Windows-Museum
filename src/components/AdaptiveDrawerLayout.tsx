/**
 * Phase 5M: Reusable Zero-Duplication Adaptive Drawer Layout
 * - Desktop (`!isCompactViewport`, >= 768px): pure flex row (`sidebar` + `min-w-0 flex-1 children`)
 *   preserving 100% exact pixel layout of verified Phase 5B-4.
 * - Mobile / Compact (`isCompactViewport`, < 768px): collapses sidebar into an era-styled
 *   slide-over drawer toggled by a crisp >= 44px hamburger trigger bar with backdrop,
 *   Escape dismiss, and optional `autoCloseOnSelect`.
 * - Zero Unicode emojis — inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import type { EraId } from '../kernel/types';
import { useViewport } from '../system/viewportEngine';

export interface AdaptiveDrawerLayoutProps {
  era: EraId;
  sidebar: React.ReactNode;
  sidebarWidthClass?: string;
  drawerTitle: string;
  isDark?: boolean;
  isFa?: boolean;
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  autoCloseOnSelect?: boolean;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const AdaptiveDrawerLayout: React.FC<AdaptiveDrawerLayoutProps> = ({
  era,
  sidebar,
  sidebarWidthClass = 'w-56',
  drawerTitle,
  isDark = false,
  isFa = false,
  drawerOpen,
  onDrawerOpenChange,
  autoCloseOnSelect = true,
  headerExtra,
  children,
  className = '',
}) => {
  const { isCompactViewport } = useViewport();
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = typeof drawerOpen === 'boolean';
  const open = isControlled ? drawerOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onDrawerOpenChange?.(next);
  };

  useEffect(() => {
    if (!isCompactViewport || !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCompactViewport, open]);

  // Desktop (>= 768px): ZERO visual or structural overhead
  if (!isCompactViewport) {
    return (
      <div className={`flex flex-1 min-h-0 min-w-0 ${className}`}>
        {sidebar}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">{children}</div>
      </div>
    );
  }

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isWin11 = era === '11';

  const barClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-b border-[#808080]'
    : isDark
      ? 'bg-[#1F242D]/95 text-slate-100 border-b border-white/12'
      : 'bg-slate-100/95 text-slate-900 border-b border-black/12';

  const panelBg = isClassic
    ? 'bg-[#C0C0C0] text-black border-e-2 border-[#404040]'
    : isDark
      ? 'bg-[#1B2028] text-slate-100 border-e border-white/15'
      : 'bg-white text-slate-900 border-e border-black/15';

  return (
    <div className={`relative flex flex-col flex-1 min-h-0 min-w-0 ${className}`}>
      {/* Slim >= 44px Compact Drawer Trigger Strip */}
      <div
        className={`shrink-0 min-h-[44px] px-2.5 flex items-center justify-between gap-2 ${barClass}`}
        dir={isFa ? 'rtl' : 'ltr'}
      >
        <button
          type="button"
          data-testid="adaptive-drawer-trigger"
          onClick={() => setOpen(!open)}
          className={`min-h-[36px] px-2.5 flex items-center gap-2 text-xs font-semibold cursor-pointer ${
            isWin11 ? 'rounded-lg' : isClassic ? 'border border-black bg-[#DFDFDF]' : 'rounded-sm'
          } ${isDark ? 'hover:bg-white/12' : 'hover:bg-black/8'}`}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
          </svg>
          <span className="truncate max-w-[55vw]">{drawerTitle}</span>
        </button>
        {headerExtra && <div className="flex items-center gap-1.5 min-w-0">{headerExtra}</div>}
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-auto">{children}</div>

      {/* Slide-Over Drawer Backdrop & Panel */}
      {open && (
        <div
          className="absolute inset-0 z-40 flex"
          dir={isFa ? 'rtl' : 'ltr'}
          style={{ background: 'rgba(2, 6, 23, 0.48)' }}
          onPointerDown={() => setOpen(false)}
        >
          <div
            data-testid="adaptive-drawer-panel"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              if (!autoCloseOnSelect) return;
              const target = e.target as HTMLElement | null;
              if (target?.closest('button, [role="menuitem"], [role="option"]')) {
                setOpen(false);
              }
            }}
            className={`relative h-full max-w-[82vw] ${sidebarWidthClass} flex flex-col shadow-2xl overflow-y-auto ${panelBg}`}
          >
            <div className="shrink-0 min-h-[42px] px-3 flex items-center justify-between border-b border-current/12">
              <span className="text-xs font-bold truncate">{drawerTitle}</span>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                }}
                className={`w-8 h-8 flex items-center justify-center cursor-pointer ${
                  isWin11 ? 'rounded-lg hover:bg-current/12' : 'hover:bg-current/12'
                }`}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M2 2l8 8M10 2L2 10" />
                </svg>
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">{sidebar}</div>
          </div>
        </div>
      )}
    </div>
  );
};
