import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { EraId, IconSizeVariant } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';

interface DesktopContextMenuProps {
  x: number;
  y: number;
  era: EraId;
  iconSize: IconSizeVariant;
  autoArrange: boolean;
  currentWallpaperLabel: string;
  personalizeLabel: string;
  onClose: () => void;
  onRefresh: () => void;
  onCycleWallpaper: () => void;
  onNewTextDocument: () => void;
  onNewFolder: () => void;
  onSortByName: () => void;
  onSetIconSize: (size: IconSizeVariant) => void;
  onToggleAutoArrange: () => void;
  onOpenTerminal: () => void;
  onOpenPersonalize: () => void;
  onPreviewScreensaver: () => void;
  onSimulateFileCopy: () => void;
  onSimulateFreezeGlitch?: () => void;
  gadgetsVisible?: boolean;
  onToggleGadgets?: () => void;
}

interface ChromeStyle {
  container: string;
  item: string;
  divider: string;
  subArrow: string;
  rounded: boolean;
}

function getEraChrome(era: EraId): ChromeStyle {
  if (era === '1.0' || era === '3.1' || era === '95') {
    return {
      container:
        'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[2px_2px_0_rgba(0,0,0,0.4)] py-1',
      item: 'hover:bg-[#000080] hover:text-white px-2.5 py-1',
      divider: 'my-1 border-t border-[#808080] border-b border-white',
      subArrow: '▸',
      rounded: false,
    };
  }
  if (era === 'xp') {
    return {
      container:
        'bg-white text-neutral-900 border border-[#ACA899] shadow-[2px_2px_4px_rgba(0,0,0,0.28)] py-1',
      item: 'hover:bg-[#316AC5] hover:text-white px-2.5 py-1',
      divider: 'my-1 border-t border-[#ACA899]/60',
      subArrow: '▸',
      rounded: false,
    };
  }
  if (era === 'vista' || era === '7') {
    return {
      container:
        'bg-[#F0F4FA]/90 text-slate-900 border border-white/75 shadow-[0_8px_24px_rgba(0,0,0,0.32),inset_0_0_0_1px_rgba(0,0,0,0.12)] backdrop-blur-xl py-1 rounded-[3px]',
      item: 'hover:bg-sky-500/25 hover:text-slate-950 rounded-[2px] mx-1 px-2 py-1',
      divider: 'my-1 mx-2 border-t border-slate-400/45',
      subArrow: '▸',
      rounded: true,
    };
  }
  if (era === '8' || era === '10') {
    return {
      container:
        'bg-[#F2F2F2] text-neutral-900 border border-[#CCCCCC] shadow-[0_6px_18px_rgba(0,0,0,0.22)] py-1',
      item: 'hover:bg-[#91C9F7]/45 px-3 py-1.5',
      divider: 'my-1 mx-2 border-t border-neutral-300',
      subArrow: '›',
      rounded: false,
    };
  }
  // Windows 11 Mica / Fluent rounded glass
  return {
    container:
      'bg-slate-900/85 text-slate-100 border border-white/15 shadow-[0_14px_38px_rgba(0,0,0,0.5)] backdrop-blur-2xl py-1.5 rounded-xl',
    item: 'hover:bg-white/12 rounded-lg mx-1.5 px-2.5 py-1.5',
    divider: 'my-1 mx-2.5 border-t border-white/10',
    subArrow: '›',
    rounded: true,
  };
}

const FluentIcon: React.FC<{ kind: string }> = ({ kind }) => {
  const props = { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, className: 'shrink-0 opacity-80' };
  switch (kind) {
    case 'refresh':
      return (
        <svg {...props}>
          <path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7" strokeLinecap="round" />
          <path d="M13.5 2.5v3h-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'wallpaper':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="12" height="10" rx="1.5" />
          <path d="M3 11l3-3 2.5 2.5L11 8l2 3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sort':
      return (
        <svg {...props}>
          <path d="M3 4h10M3 8h7M3 12h4" strokeLinecap="round" />
        </svg>
      );
    case 'new':
      return (
        <svg {...props}>
          <path d="M8 3v10M3 8h10" strokeLinecap="round" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="12" height="10" rx="1.5" />
          <path d="M5 6.5L7 8 5 9.5M8.5 9.5H11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'view':
      return (
        <svg {...props}>
          <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="0.8" />
          <rect x="9" y="2.5" width="4.5" height="4.5" rx="0.8" />
          <rect x="2.5" y="9" width="4.5" height="4.5" rx="0.8" />
          <rect x="9" y="9" width="4.5" height="4.5" rx="0.8" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="4.5" />
          <circle cx="8" cy="8" r="1.3" fill="currentColor" />
        </svg>
      );
  }
};

export const DesktopContextMenu: React.FC<DesktopContextMenuProps> = ({
  x,
  y,
  era,
  iconSize,
  autoArrange,
  currentWallpaperLabel,
  personalizeLabel,
  onClose,
  onRefresh,
  onCycleWallpaper,
  onNewTextDocument,
  onNewFolder,
  onSortByName,
  onSetIconSize,
  onToggleAutoArrange,
  onOpenTerminal,
  onOpenPersonalize,
  onPreviewScreensaver,
  onSimulateFileCopy,
  onSimulateFreezeGlitch,
  gadgetsVisible,
  onToggleGadgets,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [openSub, setOpenSub] = useState<'view' | 'new' | null>(null);
  const [flipSub, setFlipSub] = useState(false);

  const chrome = getEraChrome(era);
  const showIcons = era === '11' || era === '10';

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = x;
    let top = y;
    if (left + rect.width > vw - 6) left = Math.max(6, vw - rect.width - 6);
    if (top + rect.height > vh - 6) top = Math.max(6, vh - rect.height - 6);
    setPos({ left, top });
    setFlipSub(left + rect.width + 185 > vw);
  }, [x, y]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('[data-context-menu="true"]')) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [onClose]);

  const act = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div
      ref={ref}
      data-context-menu="true"
      data-testid="desktop-context-menu"
      className={`fixed min-w-[224px] text-xs select-none ${chrome.container}`}
      style={{ left: pos.left, top: pos.top, zIndex: Z_LAYERS.contextMenu }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* View submenu */}
      <div
        className={`relative flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
        onMouseEnter={() => setOpenSub('view')}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="view" />}
          <span>View</span>
        </span>
        <span className="opacity-70">{chrome.subArrow}</span>
        {openSub === 'view' && (
          <div
            className={`absolute top-0 min-w-[175px] ${chrome.container}`}
            style={{
              left: flipSub ? undefined : 'calc(100% - 2px)',
              right: flipSub ? 'calc(100% - 2px)' : undefined,
              zIndex: Z_LAYERS.contextMenu + 1,
            }}
          >
            {(['large', 'medium', 'small'] as IconSizeVariant[]).map((sz) => (
              <div
                key={sz}
                onClick={() => act(() => onSetIconSize(sz))}
                className={`flex items-center gap-2 cursor-pointer ${chrome.item}`}
              >
                <span className="w-3 text-center text-[10px]">{iconSize === sz ? '●' : ''}</span>
                <span>{sz.charAt(0).toUpperCase() + sz.slice(1)} icons</span>
              </div>
            ))}
            <div className={chrome.divider} />
            <div
              onClick={() => act(onToggleAutoArrange)}
              className={`flex items-center gap-2 cursor-pointer ${chrome.item}`}
            >
              <span className="w-3 text-center inline-flex items-center justify-center">{autoArrange ? <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M2 6.2L4.8 9 10 3" strokeLinecap="round" strokeLinejoin="round" /></svg> : ''}</span>
              <span>Auto arrange icons</span>
            </div>
          </div>
        )}
      </div>

      {/* Sort by Name */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onSortByName)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="sort" />}
          <span>Sort by Name</span>
        </span>
      </div>

      {/* Refresh (120ms icon blink) */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onRefresh)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="refresh" />}
          <span>Refresh</span>
        </span>
      </div>

      <div className={chrome.divider} />

      {/* New submenu */}
      <div
        className={`relative flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
        onMouseEnter={() => setOpenSub('new')}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="new" />}
          <span>New</span>
        </span>
        <span className="opacity-70">{chrome.subArrow}</span>
        {openSub === 'new' && (
          <div
            className={`absolute top-0 min-w-[180px] ${chrome.container}`}
            style={{
              left: flipSub ? undefined : 'calc(100% - 2px)',
              right: flipSub ? 'calc(100% - 2px)' : undefined,
              zIndex: Z_LAYERS.contextMenu + 1,
            }}
          >
            <div onClick={() => act(onNewFolder)} className={`cursor-pointer ${chrome.item}`}>
              Folder
            </div>
            <div onClick={() => act(onNewTextDocument)} className={`cursor-pointer ${chrome.item}`}>
              Text Document
            </div>
          </div>
        )}
      </div>

      {/* Open Terminal Here */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onOpenTerminal)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="terminal" />}
          <span>Open Terminal Here</span>
        </span>
      </div>

      <div className={chrome.divider} />

      {/* Next Wallpaper / Cycle Era Theme */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onCycleWallpaper)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
        title={`Current: ${currentWallpaperLabel}`}
      >
        <span className="flex items-center gap-2 truncate">
          {showIcons && <FluentIcon kind="wallpaper" />}
          <span className="truncate">Next Wallpaper</span>
        </span>
        <span className="text-[10px] opacity-65 shrink-0 max-w-[80px] truncate">{currentWallpaperLabel}</span>
      </div>

      {/* Preview Screensaver */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onPreviewScreensaver)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="wallpaper" />}
          <span>Preview Screensaver</span>
        </span>
      </div>

      {/* Simulate 500MB File Copy */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onSimulateFileCopy)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="new" />}
          <span>Simulate 500MB File Copy</span>
        </span>
      </div>

      {/* Simulate Freeze Glitch (95 / 98 / XP) */}
      {(era === '1.0' || era === '3.1' || era === '95' || era === 'xp') && onSimulateFreezeGlitch && (
        <div
          onMouseEnter={() => setOpenSub(null)}
          onClick={() => act(onSimulateFreezeGlitch)}
          className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
        >
          <span>Simulate Freeze Glitch</span>
        </div>
      )}

      {/* Vista / 7 Gadgets Toggle */}
      {(era === 'vista' || era === '7') && onToggleGadgets && (
        <div
          onMouseEnter={() => setOpenSub(null)}
          onClick={() => act(onToggleGadgets)}
          className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
        >
          <span>Gadgets</span>
          <span className="inline-flex items-center opacity-75">{gadgetsVisible ? <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M2 6.2L4.8 9 10 3" strokeLinecap="round" strokeLinejoin="round" /></svg> : ''}</span>
        </div>
      )}

      {/* Personalize / Properties */}
      <div
        onMouseEnter={() => setOpenSub(null)}
        onClick={() => act(onOpenPersonalize)}
        className={`flex items-center justify-between gap-3 cursor-pointer ${chrome.item}`}
      >
        <span className="flex items-center gap-2">
          {showIcons && <FluentIcon kind="personalize" />}
          <span>{personalizeLabel}</span>
        </span>
      </div>
    </div>
  );
};
