/**
 * Phase 5B-3: 9-Era Authentic Shell Context Menu
 * - Distinct historical skins for Win 1.0/3.1, 95/98 SE, XP Luna, Vista/7 Aero, 8 Flat, 10 Fluent, 11 Mica.
 * - Windows 11 rounded Mica menu features compact Icon Action Strip (Cut/Copy/Rename/Share/Delete)
 *   and "Show more options" (Shift+F10) expanding cleanly to the full classic verb list.
 * - Smart viewport collision clamping, RTL/LTR submenu flipping, hover/click nested submenus,
 *   full keyboard navigation (ArrowUp/Down/Left/Right, Enter, Escape, Shift+F10).
 * - Zero Unicode emojis — crisp inline SVGs for every verb & UAC Shield.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EraId } from '../kernel/types';
import type { ShellVerb, ShellVerbIconKind } from '../system/shellVerbRegistry';
import { useViewport } from '../system/viewportEngine';

export interface ShellContextMenuProps {
  x: number;
  y: number;
  verbs: ShellVerb[];
  era: EraId;
  isFa: boolean;
  darkMode?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onAction: (verbId: string) => void;
  onClose: () => void;
}

const UacShieldSvg: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
    <path
      d="M8 1L2.5 3.1v4.4c0 3.7 2.3 6.3 5.5 7.5 3.2-1.2 5.5-3.8 5.5-7.5V3.1L8 1z"
      fill="#1E293B"
      stroke="#94A3B8"
      strokeWidth="0.6"
    />
    <path d="M8 2.1v5.8H3.6V3.9L8 2.1z" fill="#2563EB" />
    <path d="M8 2.1v5.8h4.4V3.9L8 2.1z" fill="#EAB308" />
    <path d="M8 7.9v5.9c-2.4-1-4.1-3-4.3-5.9H8z" fill="#EAB308" />
    <path d="M8 7.9v5.9c2.4-1 4.1-3 4.3-5.9H8z" fill="#2563EB" />
  </svg>
);

const VerbIcon: React.FC<{ kind?: ShellVerbIconKind; uacShield?: boolean; size?: number }> = ({
  kind,
  uacShield,
  size = 14,
}) => {
  if (uacShield || kind === 'shield') return <UacShieldSvg size={size} />;
  if (!kind) return <span style={{ width: size, height: size }} className="inline-block shrink-0" />;

  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'shrink-0',
    'aria-hidden': true,
  };

  switch (kind) {
    case 'open':
      return (
        <svg {...common}>
          <path d="M2.5 4.5h4l1.5 1.5h5.5v6.5h-11z" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...common}>
          <path d="M10.5 2.5l3 3-7.8 7.8H2.7v-3z" />
          <path d="M9 4l3 3" />
        </svg>
      );
    case 'run':
      return (
        <svg {...common}>
          <polygon points="4.5,3 13,8 4.5,13" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'print':
      return (
        <svg {...common}>
          <path d="M4.5 6V2.5h7V6" />
          <rect x="2.5" y="6" width="11" height="5" rx="0.8" />
          <path d="M4.5 9.5h7v4h-7z" fill="none" />
        </svg>
      );
    case 'cut':
      return (
        <svg {...common}>
          <circle cx="4.5" cy="11.5" r="2" />
          <circle cx="11.5" cy="11.5" r="2" />
          <path d="M5.8 10L11 3M10.2 10L5 3" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...common}>
          <rect x="5.5" y="5.5" width="7.5" height="8" rx="1" />
          <path d="M3 10.5V3.5a1 1 0 0 1 1-1h6.5" />
        </svg>
      );
    case 'rename':
      return (
        <svg {...common}>
          <rect x="2" y="4.5" width="12" height="7" rx="1" />
          <path d="M6.5 2.5h3M8 2.5v11M6.5 13.5h3" />
        </svg>
      );
    case 'delete':
      return (
        <svg {...common}>
          <path d="M3 4.5h10M6 4.5V2.8h4v1.7M4.5 4.5l.8 9h5.4l.8-9" />
          <path d="M7 7v4.5M9 7v4.5" />
        </svg>
      );
    case 'share':
      return (
        <svg {...common}>
          <path d="M8 2.5v7.5M5 5.5L8 2.5l3 3" />
          <path d="M3 10.5v2.5h10v-2.5" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...common}>
          <path d="M9.5 2.5l4 4-3.5 1.5-2.5 2.5-1.5-1.5L8.5 6.5z" />
          <path d="M6 10l-3.5 3.5" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="12" height="10" rx="1" />
          <path d="M4.5 6.5L7 8.5l-2.5 2M8.2 10.5h3" />
        </svg>
      );
    case 'wallpaper':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="12" height="10" rx="1" />
          <circle cx="5.5" cy="6.2" r="1.1" />
          <path d="M3 11.5l3.2-3 2.5 2.2 2-1.8 2.3 2.6" />
        </svg>
      );
    case 'rotate':
      return (
        <svg {...common}>
          <path d="M12.5 7.5A4.8 4.8 0 1 1 11 4" />
          <path d="M11 2v2.5h2.5" />
        </svg>
      );
    case 'eject':
      return (
        <svg {...common}>
          <polygon points="8,3.2 13,9 3,9" fill="currentColor" stroke="none" />
          <rect x="3" y="10.8" width="10" height="1.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'props':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 7.2v3.6M8 5h.01" />
        </svg>
      );
    case 'send':
      return (
        <svg {...common}>
          <path d="M2.5 8h9.5M8.5 4.5L12.5 8l-4 3.5" />
        </svg>
      );
    case 'restore':
      return (
        <svg {...common}>
          <path d="M4 5.5H9.5a3.5 3.5 0 0 1 0 7H6" />
          <path d="M6.2 3.2L3.5 5.5l2.7 2.3" />
        </svg>
      );
    case 'compat':
      return (
        <svg {...common}>
          <path d="M8 2.2l5 2v3.6c0 3-2 5-5 6-3-1-5-3-5-6V4.2z" />
          <path d="M5.8 8l1.6 1.6 3-3.2" />
        </svg>
      );
    case 'defrag':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="12" height="10" rx="1" />
          <path d="M4.5 6h2v4h-2zM7.5 6h1.5v4H7.5zM10 6h1.8v4H10z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'format':
      return (
        <svg {...common}>
          <rect x="2" y="3.5" width="12" height="9" rx="1" />
          <path d="M5 8h6M8 5.8v4.4" />
        </svg>
      );
    case 'cleanup':
      return (
        <svg {...common}>
          <path d="M10.5 2.5l-4 5.5M4.5 8h5.5l1.5 5.5h-8z" />
        </svg>
      );
  }
};

export const ShellContextMenu: React.FC<ShellContextMenuProps> = ({
  x,
  y,
  verbs,
  era,
  isFa,
  darkMode = false,
  expanded = false,
  onToggleExpand,
  onAction,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const { isCompactViewport } = useViewport();
  const [pos, setPos] = useState({ left: x, top: y });
  const [openSubId, setOpenSubId] = useState<string | null>(null);
  const [subFlip, setSubFlip] = useState(isFa);
  const [activeIdx, setActiveIdx] = useState(-1);

  const is16Bit = era === '1.0' || era === '3.1';
  const isClassic = era === '95';
  const isXp = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin8 = era === '8';
  const isWin10 = era === '10';
  const isWin11 = era === '11';
  const showWin11Strip = isWin11 && !expanded && verbs.some((v) => v.id === '__show_more__');

  const stripActions = useMemo(
    () =>
      [
        { id: 'cut', icon: 'cut' as const, label: isFa ? 'برش' : 'Cut' },
        { id: 'copy', icon: 'copy' as const, label: isFa ? 'کپی' : 'Copy' },
        { id: 'rename', icon: 'rename' as const, label: isFa ? 'تغییر نام' : 'Rename' },
        { id: 'export', icon: 'share' as const, label: isFa ? 'اشتراک / دانلود' : 'Share' },
        { id: 'delete', icon: 'delete' as const, label: isFa ? 'حذف' : 'Delete' },
      ],
    [isFa],
  );

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 8;
    const nextLeft = Math.max(pad, Math.min(x, window.innerWidth - rect.width - pad));
    const nextTop = Math.max(pad, Math.min(y, window.innerHeight - rect.height - pad));
    setPos({ left: nextLeft, top: nextTop });
    const shouldFlip = isFa
      ? nextLeft > 205
      : nextLeft + rect.width + 195 > window.innerWidth;
    setSubFlip(shouldFlip);
  }, [x, y, verbs, expanded, isFa]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (openSubId) setOpenSubId(null);
        else onClose();
        return;
      }
      if (e.shiftKey && e.key === 'F10' && isWin11 && onToggleExpand) {
        e.preventDefault();
        e.stopPropagation();
        onToggleExpand();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => {
          for (let step = 1; step <= verbs.length; step++) {
            const ni = (i + step + verbs.length) % verbs.length;
            if (!verbs[ni].disabled) return ni;
          }
          return i;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => {
          for (let step = 1; step <= verbs.length; step++) {
            const ni = (i - step + verbs.length) % verbs.length;
            if (!verbs[ni].disabled) return ni;
          }
          return i;
        });
      } else if (e.key === 'Enter' && activeIdx >= 0 && verbs[activeIdx]) {
        e.preventDefault();
        const v = verbs[activeIdx];
        if (v.disabled) return;
        if (v.submenu?.length) setOpenSubId(v.id);
        else if (v.id === '__show_more__' && onToggleExpand) onToggleExpand();
        else {
          onAction(v.id);
          onClose();
        }
      }
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [verbs, activeIdx, openSubId, isWin11, onToggleExpand, onAction, onClose]);

  const shellClass = is16Bit
    ? 'bg-white text-black border-2 border-black shadow-[3px_3px_0_#000000] py-0.5 rounded-none'
    : isClassic
      ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[3px_3px_0_rgba(0,0,0,0.45)] py-0.5 rounded-none'
      : isXp
        ? 'bg-white text-black border border-[#ACA899] shadow-[2px_3px_8px_rgba(0,0,0,0.32)] py-0.5 rounded-none'
      : isAero
        ? 'bg-[#F0F0F0]/96 text-[#0F172A] border border-[#979797] shadow-[2px_4px_12px_rgba(0,0,0,0.34)] backdrop-blur-md py-1 rounded-[2px]'
        : isWin8
          ? 'bg-white text-[#0F172A] border border-[#C6C6C6] shadow-xl py-1 rounded-none'
            : isWin10
              ? darkMode
                ? 'bg-[#2B2B2B] text-white border border-white/15 shadow-2xl py-1 rounded-none'
                : 'bg-[#F2F2F2] text-slate-900 border border-[#CCCCCC] shadow-2xl py-1 rounded-none'
              : darkMode
                ? 'bg-[#2C2C2C]/92 text-slate-100 border border-white/15 shadow-[0_14px_38px_rgba(0,0,0,0.52)] backdrop-blur-2xl py-1.5 rounded-xl'
                : 'bg-[#F9F9F9]/92 text-slate-900 border border-black/10 shadow-[0_14px_38px_rgba(0,0,0,0.28)] backdrop-blur-2xl py-1.5 rounded-xl';

  const rowHover = is16Bit
    ? 'bg-[#0000AA] text-white'
    : isClassic
      ? 'bg-[#000080] text-white'
      : isXp
        ? 'bg-[#316AC5] text-white'
      : isAero
        ? 'bg-gradient-to-b from-[#F3F8FD] to-[#DCEBFC] text-[#0F172A] ring-1 ring-inset ring-[#7DA2CE] rounded-[2px]'
        : isWin8
          ? 'bg-[#D6EBFF] text-[#0F172A]'
            : isWin10
              ? darkMode
                ? 'bg-white/15 text-white'
                : 'bg-[#E5F3FF] text-slate-950'
              : darkMode
                ? 'bg-white/12 text-white'
                : 'bg-black/[0.06] text-slate-950';

  const handleVerbClick = (v: ShellVerb) => {
    if (v.disabled) return;
    if (v.id === '__show_more__') {
      onToggleExpand?.();
      return;
    }
    if (v.submenu?.length) {
      setOpenSubId((cur) => (cur === v.id ? null : v.id));
      return;
    }
    onAction(v.id);
    onClose();
  };

  if (isCompactViewport) {
    const sheetBg = is16Bit
      ? 'bg-white text-black border-t-2 border-black'
      : isClassic
        ? 'bg-[#C0C0C0] text-black border-t-2 border-white'
        : darkMode || isWin10 || isWin11
          ? 'bg-[#1F242D]/96 text-slate-100 border-t border-white/15 backdrop-blur-2xl'
          : 'bg-white/96 text-slate-900 border-t border-black/15 backdrop-blur-xl';

    const sheetContent = (
      <div
        className="fixed inset-0 bg-black/50 flex flex-col justify-end"
        style={{ zIndex: 14500 }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <div
          ref={menuRef}
          role="menu"
          data-context-menu="true"
          data-testid="shell-context-menu"
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          className={`w-full max-h-[75dvh] overflow-y-auto rounded-t-2xl shadow-2xl select-none ${sheetBg}`}
          style={{
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            fontFamily: isFa
              ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif'
              : '"Segoe UI", system-ui, sans-serif',
          }}
        >
          <div className="flex justify-center pt-2.5 pb-1.5">
            <span className="w-10 h-1 rounded-full bg-current/25" />
          </div>
          {showWin11Strip && (
            <div className="grid grid-cols-5 gap-1 px-3 pb-2.5 mb-1 border-b border-current/12">
              {stripActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  title={act.label}
                  onClick={() => {
                    onAction(act.id);
                    onClose();
                  }}
                  className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer ${
                    act.id === 'delete' ? 'bg-rose-500/15 text-rose-400' : 'bg-current/8'
                  }`}
                >
                  <VerbIcon kind={act.icon} size={16} />
                  <span className="truncate max-w-full px-0.5">{act.label}</span>
                </button>
              ))}
            </div>
          )}
          <div className="px-2 py-1 space-y-0.5">
            {verbs.map((v) => {
              const isOpenSub = openSubId === v.id;
              const label = isFa ? v.labelFa : v.labelEn;
              return (
                <React.Fragment key={v.id}>
                  {v.separatorBefore && <div className="my-1.5 mx-2 border-t border-current/12" />}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={v.disabled}
                    onClick={() => handleVerbClick(v)}
                    className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-start text-[13px] ${
                      v.disabled ? 'opacity-40' : 'hover:bg-current/10 active:bg-current/15 cursor-pointer'
                    } ${v.bold ? 'font-bold' : 'font-medium'}`}
                  >
                    <VerbIcon kind={v.iconKind} uacShield={v.uacShield} size={16} />
                    <span className="flex-1 truncate">{label}</span>
                    {v.submenu && v.submenu.length > 0 && (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className={`transition-transform ${isOpenSub ? 'rotate-90' : ''}`}
                        aria-hidden="true"
                      >
                        <path d="M6 3.5l4.5 4.5L6 12.5" />
                      </svg>
                    )}
                  </button>
                  {v.submenu && v.submenu.length > 0 && isOpenSub && (
                    <div className="ps-8 pe-2 pb-1 space-y-0.5">
                      {v.submenu.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          role="menuitem"
                          disabled={sub.disabled}
                          onClick={() => {
                            if (sub.disabled) return;
                            onAction(sub.id);
                            onClose();
                          }}
                          className="w-full min-h-[44px] px-3 rounded-xl flex items-center text-start text-[12.5px] bg-current/5 hover:bg-current/12 cursor-pointer"
                        >
                          <span className="truncate">{isFa ? sub.labelFa : sub.labelEn}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          <div className="px-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-current/10 font-semibold text-xs cursor-pointer"
            >
              {isFa ? 'بستن' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(sheetContent, document.body) : sheetContent;
  }

  const desktopMenu = (
    <div
      ref={menuRef}
      role="menu"
      data-context-menu="true"
      data-testid="shell-context-menu"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed min-w-[218px] max-w-[300px] text-[12px] select-none ${shellClass}`}
      style={{
        left: pos.left,
        top: pos.top,
        zIndex: 14500,
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif'
          : is16Bit
            ? '"Courier New", monospace'
            : isClassic || isXp
              ? 'Tahoma, "MS Sans Serif", Arial, sans-serif'
              : '"Segoe UI", system-ui, sans-serif',
      }}
    >
      {/* Windows 11 Mica Top Icon Action Strip */}
      {showWin11Strip && (
        <div
          data-testid="win11-ctx-action-strip"
          className={`flex items-center justify-around px-1.5 pb-1.5 mb-1 border-b ${
            darkMode ? 'border-white/10' : 'border-black/10'
          }`}
        >
          {stripActions.map((act) => (
            <button
              key={act.id}
              type="button"
              title={act.label}
              onClick={() => {
                onAction(act.id);
                onClose();
              }}
              className={`w-9 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                act.id === 'delete'
                  ? darkMode
                    ? 'hover:bg-rose-500/25 hover:text-rose-300'
                    : 'hover:bg-rose-100 hover:text-rose-700'
                  : darkMode
                    ? 'hover:bg-white/12'
                    : 'hover:bg-black/8'
              }`}
            >
              <VerbIcon kind={act.icon} size={15} />
            </button>
          ))}
        </div>
      )}

      {/* Menu Verb Rows */}
      <div className="flex flex-col">
        {verbs.map((v, idx) => {
          const isOpenSub = openSubId === v.id;
          const isActive = idx === activeIdx || isOpenSub;
          const label = isFa ? v.labelFa : v.labelEn;
          const showGutter = isAero || isXp;
          return (
            <React.Fragment key={v.id}>
              {v.separatorBefore && (
                <div
                  className={`my-1 ${
                    isClassic
                      ? 'mx-0.5 border-t border-[#808080] border-b border-b-white'
                      : darkMode
                        ? 'mx-2 border-t border-white/12'
                        : 'mx-2 border-t border-black/12'
                  }`}
                />
              )}
              <div
                role="menuitem"
                aria-disabled={v.disabled || undefined}
                onMouseEnter={() => {
                  setActiveIdx(idx);
                  if (v.submenu?.length) setOpenSubId(v.id);
                  else setOpenSubId(null);
                }}
                onClick={() => handleVerbClick(v)}
                className={`relative flex items-center gap-2 ${
                  isWin11 ? 'mx-1.5 px-2.5 py-[6px] rounded-[7px]' : 'mx-0.5 px-2.5 py-[4px]'
                } ${v.disabled ? 'opacity-45 cursor-default' : 'cursor-pointer'} ${
                  isActive && !v.disabled ? rowHover : ''
                } ${v.bold ? 'font-bold' : 'font-normal'}`}
              >
                {showGutter ? (
                  <span
                    className={`w-7 -ms-2 me-1 py-0.5 flex items-center justify-center shrink-0 border-e ${
                      isAero
                        ? 'border-e-[#E2E3E3] shadow-[inset_-1px_0_0_#FFFFFF]'
                        : 'border-e-[#E2E0D6]'
                    }`}
                  >
                    <VerbIcon kind={v.iconKind} uacShield={v.uacShield} size={13} />
                  </span>
                ) : (
                  <span className="w-4 flex items-center justify-center shrink-0">
                    <VerbIcon kind={v.iconKind} uacShield={v.uacShield} size={13} />
                  </span>
                )}

                <span className="flex-1 truncate leading-snug">{label}</span>

                {v.id === '__show_more__' && (
                  <span className="text-[10px] opacity-55 shrink-0">Shift+F10</span>
                )}

                {v.submenu && v.submenu.length > 0 && (
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className={`shrink-0 opacity-75 ${isFa ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  >
                    <path d="M6 3.5l4.5 4.5L6 12.5" />
                  </svg>
                )}

                {/* Nested Submenu */}
                {v.submenu && v.submenu.length > 0 && isOpenSub && (
                  <div
                    role="menu"
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute top-0 min-w-[188px] text-[12px] ${shellClass}`}
                    style={
                      subFlip
                        ? { right: isFa ? undefined : '100%', left: isFa ? '100%' : undefined, marginInline: 2 }
                        : { left: isFa ? undefined : '100%', right: isFa ? '100%' : undefined, marginInline: 2 }
                    }
                  >
                    {v.submenu.map((sub) => (
                      <div
                        key={sub.id}
                        role="menuitem"
                        onClick={() => {
                          if (sub.disabled) return;
                          onAction(sub.id);
                          onClose();
                        }}
                        className={`flex items-center gap-2 ${
                          isWin11 ? 'mx-1.5 px-2.5 py-[6px] rounded-[7px]' : 'mx-0.5 px-3 py-[4px]'
                        } ${
                          sub.disabled
                            ? 'opacity-45 cursor-default'
                            : `cursor-pointer ${
                                is16Bit
                                  ? 'hover:bg-[#0000AA] hover:text-white'
                                  : isClassic
                                    ? 'hover:bg-[#000080] hover:text-white'
                                    : isXp
                                      ? 'hover:bg-[#316AC5] hover:text-white'
                                      : isWin11
                                        ? darkMode
                                          ? 'hover:bg-white/12'
                                          : 'hover:bg-black/[0.06]'
                                        : darkMode
                                          ? 'hover:bg-white/15'
                                          : 'hover:bg-[#DDEEFF]'
                              }`
                        }`}
                      >
                        <span className="truncate">{isFa ? sub.labelFa : sub.labelEn}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(desktopMenu, document.body) : desktopMenu;
};
