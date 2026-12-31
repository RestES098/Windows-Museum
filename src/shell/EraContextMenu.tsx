import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import type { EraId, IconSizeVariant } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';
import { openGadgetGallery } from './Win7DesktopGadgets';

interface EraContextMenuProps {
  x: number;
  y: number;
  era: EraId;
  iconSize: IconSizeVariant;
  autoArrange: boolean;
  showDesktopIcons?: boolean;
  onToggleShowDesktopIcons?: () => void;
  currentWallpaperLabel: string;
  personalizeLabel: string;
  onClose: () => void;
  onRefresh: () => void;
  onCycleWallpaper: () => void;
  onNewTextDocument: () => void;
  onNewFolder: () => void;
  onSortByName: () => void;
  onResetLayout: () => void;
  onSetIconSize: (size: IconSizeVariant) => void;
  onToggleAutoArrange: () => void;
  onOpenTerminal: () => void;
  onOpenPersonalize: () => void;
  onPreviewScreensaver: () => void;
  onSimulateFileCopy: () => void;
  onSimulateFreezeGlitch?: () => void;
  gadgetsVisible?: boolean;
  onToggleGadgets?: () => void;
  canPaste?: boolean;
  onPaste?: () => void;
  win9xEdition?: '95' | '98';
  win98ChannelBar?: boolean;
  onToggleWin98ChannelBar?: () => void;
}

interface ChromeStyle {
  container: string;
  item: string;
  divider: string;
  subArrow: string;
  isAeroGutter: boolean;
}

function getEraChrome(era: EraId, darkMode: boolean, showLegacyWin11: boolean): ChromeStyle {
  if (era === '1.0' || era === '3.1' || era === '95') {
    return {
      container:
        'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[2px_2px_0_rgba(0,0,0,0.4)] py-1',
      item: 'hover:bg-[#000080] hover:text-white px-2.5 py-1',
      divider: 'my-1 border-t border-[#808080] border-b border-white',
      subArrow: '▸',
      isAeroGutter: false,
    };
  }
  if (era === 'xp') {
    return {
      container:
        'bg-white text-neutral-900 border border-[#ACA899] shadow-[2px_2px_5px_rgba(0,0,0,0.28)] py-1',
      item: 'hover:bg-[#316AC5] hover:text-white px-2.5 py-1',
      divider: 'my-1 border-t border-[#ACA899]/60',
      subArrow: '▸',
      isAeroGutter: false,
    };
  }
  if (era === 'vista' || era === '7') {
    return {
      container:
        'bg-[#F4F7FC]/96 text-slate-900 border border-white/85 shadow-[0_8px_24px_rgba(0,0,0,0.34),inset_0_0_0_1px_rgba(0,0,0,0.12)] backdrop-blur-xl py-1 rounded-[3px]',
      item: 'hover:bg-gradient-to-b hover:from-sky-100 hover:to-sky-200/90 hover:text-slate-950 rounded-[3px] mx-1 border border-transparent hover:border-sky-300',
      divider: 'my-1 mx-2 border-t border-[#D9E2EC]',
      subArrow: '▸',
      isAeroGutter: true,
    };
  }
  if (era === '8' || era === '10' || (era === '11' && showLegacyWin11)) {
    return {
      container: darkMode
        ? 'bg-[#2B2B2B]/96 text-white border border-white/15 shadow-2xl backdrop-blur-xl py-1'
        : 'bg-[#F2F2F2]/96 text-neutral-900 border border-[#CCCCCC] shadow-[0_6px_18px_rgba(0,0,0,0.22)] py-1',
      item: darkMode ? 'hover:bg-white/12 px-3 py-1.5' : 'hover:bg-[#91C9F7]/45 px-3 py-1.5',
      divider: darkMode ? 'my-1 mx-2 border-t border-white/15' : 'my-1 mx-2 border-t border-neutral-300',
      subArrow: '›',
      isAeroGutter: false,
    };
  }
  return {
    container: darkMode
      ? 'bg-slate-900/92 text-slate-100 border border-white/15 shadow-[0_14px_38px_rgba(0,0,0,0.52)] backdrop-blur-2xl py-1.5 rounded-xl'
      : 'bg-white/92 text-slate-900 border border-black/12 shadow-[0_14px_38px_rgba(0,0,0,0.22)] backdrop-blur-2xl py-1.5 rounded-xl',
    item: darkMode
      ? 'hover:bg-white/12 rounded-lg mx-1.5 px-2.5 py-1.5'
      : 'hover:bg-black/[0.06] rounded-lg mx-1.5 px-2.5 py-1.5',
    divider: darkMode ? 'my-1 mx-2.5 border-t border-white/10' : 'my-1 mx-2.5 border-t border-black/10',
    subArrow: '›',
    isAeroGutter: false,
  };
}

const CheckGlyph: React.FC = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 6.5l2.8 2.8L10 3" />
  </svg>
);

const FluentIcon: React.FC<{ kind: string }> = ({ kind }) => {
  const props = {
    width: 13,
    height: 13,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    className: 'shrink-0 opacity-80',
  };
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

export const EraContextMenu: React.FC<EraContextMenuProps> = ({
  x,
  y,
  era,
  iconSize,
  autoArrange,
  showDesktopIcons = true,
  onToggleShowDesktopIcons,
  currentWallpaperLabel,
  personalizeLabel,
  onClose,
  onRefresh,
  onCycleWallpaper,
  onNewTextDocument,
  onNewFolder,
  onSortByName,
  onResetLayout,
  onSetIconSize,
  onToggleAutoArrange,
  onOpenTerminal,
  onOpenPersonalize,
  onPreviewScreensaver,
  onSimulateFileCopy,
  onSimulateFreezeGlitch,
  gadgetsVisible,
  onToggleGadgets,
  canPaste = false,
  onPaste,
  win9xEdition = '98',
  win98ChannelBar = false,
  onToggleWin98ChannelBar,
}) => {
  const lang = useRealismStore((s) => s.lang);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const isFa = lang === 'fa';

  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const [menuSize, setMenuSize] = useState({ w: 244, h: 320 });
  const [sub, setSub] = useState<'view' | 'sort' | 'new' | 'active-desktop' | null>(null);
  const [showLegacyWin11, setShowLegacyWin11] = useState(false);

  const chrome = getEraChrome(era, darkMode === 1, showLegacyWin11);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuW = rect.width || 244;
    const menuH = rect.height || 320;
    const nextX = Math.max(8, Math.min(x, window.innerWidth - menuW - 8));
    const nextY = Math.max(8, Math.min(y, window.innerHeight - menuH - 68));
    setPos({ x: nextX, y: nextY });
    setMenuSize({ w: menuW, h: menuH });
  }, [x, y, showLegacyWin11]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  const exec = (fn: () => void) => {
    fn();
    onClose();
  };

  // Auto-flip submenu horizontally based on actual viewport bounds & reading direction
  const SUB_W = 198;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const defaultOpenLeft = isFa;
  const openLeft = defaultOpenLeft
    ? pos.x - SUB_W >= 10
    : pos.x + menuSize.w + SUB_W > vw - 10;

  const getSubmenuStyle = (rowOffsetPx: number, estimatedSubH = 120): React.CSSProperties => {
    const clampedTop = Math.min(0, vh - 68 - (pos.y + rowOffsetPx + estimatedSubH));
    return {
      position: 'absolute',
      top: clampedTop,
      width: SUB_W,
      ...(openLeft
        ? { right: '100%', left: 'auto', marginRight: 2 }
        : { left: '100%', right: 'auto', marginLeft: 2 }),
      zIndex: 9510,
    };
  };

  // Dedicated 2-column grid ONLY for Vista/7 so subtle #D9E2EC gutter never touches text/icons
  const renderRow = (
    icon: React.ReactNode,
    label: React.ReactNode,
    trailing?: React.ReactNode,
  ) => {
    if (chrome.isAeroGutter) {
      return (
        <div
          className="grid items-center py-1"
          style={{ gridTemplateColumns: '30px 1fr' }}
        >
          <span className="flex items-center justify-center text-[12px] opacity-85">
            {icon}
          </span>
          <span
            className="flex items-center justify-between gap-2 min-w-0 pe-2"
            style={{
              borderInlineStart: '1px solid #D9E2EC',
              paddingInlineStart: 10,
            }}
          >
            <span className="truncate">{label}</span>
            {trailing && <span className="shrink-0 opacity-75">{trailing}</span>}
          </span>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="flex items-center gap-2 min-w-0 truncate">
          {icon}
          <span className="truncate">{label}</span>
        </span>
        {trailing && <span className="shrink-0 opacity-75">{trailing}</span>}
      </div>
    );
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      data-testid="desktop-context-menu"
      data-context-menu="true"
      dir={isFa ? 'rtl' : 'ltr'}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed text-xs select-none ${chrome.container}`}
      style={{
        position: 'fixed',
        width: 244,
        minWidth: 224,
        maxWidth: 268,
        left: pos.x,
        top: pos.y,
        zIndex: Math.max(Z_LAYERS.contextMenu, 9500),
      }}
    >
      {/* View Submenu */}
      <div
        className={`relative cursor-pointer ${chrome.item}`}
        onMouseEnter={() => setSub('view')}
        onClick={() => setSub((s) => (s === 'view' ? null : 'view'))}
      >
        {renderRow(
          era === '11' ? <FluentIcon kind="view" /> : chrome.isAeroGutter ? '▦' : null,
          isFa ? 'نمایش (View)' : 'View',
          chrome.subArrow,
        )}

        {sub === 'view' && (
          <div className={chrome.container} style={getSubmenuStyle(4, 150)}>
            {(
              [
                ['large', isFa ? 'آیکون‌های بزرگ' : 'Large icons'],
                ['medium', isFa ? 'آیکون‌های متوسط' : 'Medium icons'],
                ['small', isFa ? 'آیکون‌های کوچک' : 'Small icons'],
              ] as const
            ).map(([sz, label]) => (
              <div
                key={sz}
                onClick={(e) => {
                  e.stopPropagation();
                  exec(() => onSetIconSize(sz));
                }}
                className={`cursor-pointer ${chrome.item}`}
              >
                {renderRow(iconSize === sz ? <CheckGlyph /> : '', label)}
              </div>
            ))}
            <div className={chrome.divider} />
            <div
              onClick={(e) => {
                e.stopPropagation();
                exec(onToggleAutoArrange);
              }}
              className={`cursor-pointer ${chrome.item}`}
            >
              {renderRow(autoArrange ? <CheckGlyph /> : '', isFa ? 'تراز خودکار با شبکه' : 'Align icons to grid')}
            </div>
            {onToggleShowDesktopIcons && (
              <div
                data-testid="ctx-toggle-desktop-icons"
                onClick={(e) => {
                  e.stopPropagation();
                  exec(onToggleShowDesktopIcons);
                }}
                className={`cursor-pointer ${chrome.item}`}
              >
                {renderRow(showDesktopIcons ? <CheckGlyph /> : '', isFa ? 'نمایش آیکون‌های دسکتاپ' : 'Show desktop icons')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sort By Submenu */}
      <div
        className={`relative cursor-pointer ${chrome.item}`}
        onMouseEnter={() => setSub('sort')}
        onClick={() => setSub((s) => (s === 'sort' ? null : 'sort'))}
      >
        {renderRow(
          era === '11' ? <FluentIcon kind="sort" /> : chrome.isAeroGutter ? '⇅' : null,
          isFa ? 'مرتب‌سازی (Sort by)' : 'Sort by',
          chrome.subArrow,
        )}

        {sub === 'sort' && (
          <div className={chrome.container} style={getSubmenuStyle(32, 84)}>
            <div
              onClick={(e) => {
                e.stopPropagation();
                exec(onSortByName);
              }}
              className={`cursor-pointer ${chrome.item}`}
            >
              {renderRow('', isFa ? 'بر اساس نام' : 'Name')}
            </div>
            <div
              onClick={(e) => {
                e.stopPropagation();
                exec(onResetLayout);
              }}
              className={`cursor-pointer ${chrome.item}`}
            >
              {renderRow('', isFa ? 'بازنشانی چیدمان پیش‌فرض' : 'Reset Default Layout')}
            </div>
          </div>
        )}
      </div>

      {/* Refresh */}
      <div
        data-testid="ctx-refresh"
        onMouseEnter={() => setSub(null)}
        onClick={() => exec(onRefresh)}
        className={`cursor-pointer ${chrome.item}`}
      >
        {renderRow(
          era === '11' || chrome.isAeroGutter ? <FluentIcon kind="refresh" /> : null,
          isFa ? 'تازه‌سازی (Refresh)' : 'Refresh',
          <span className="text-[10px] font-mono">F5</span>,
        )}
      </div>

      <div className={chrome.divider} />

      {/* New Submenu */}
      <div
        className={`relative cursor-pointer ${chrome.item}`}
        onMouseEnter={() => setSub('new')}
        onClick={() => setSub((s) => (s === 'new' ? null : 'new'))}
      >
        {renderRow(
          era === '11' ? <FluentIcon kind="new" /> : chrome.isAeroGutter ? '+' : null,
          isFa ? 'جدید (New)' : 'New',
          chrome.subArrow,
        )}

        {sub === 'new' && (
          <div className={chrome.container} style={getSubmenuStyle(110, 88)}>
            <div
              data-testid="ctx-new-folder"
              onClick={(e) => {
                e.stopPropagation();
                exec(onNewFolder);
              }}
              className={`cursor-pointer ${chrome.item}`}
            >
              {renderRow(
                <svg width="13" height="13" viewBox="0 0 16 16" fill="#FACC15" stroke="#92400E" strokeWidth="1" aria-hidden="true">
                  <path d="M1.5 4h5l1.5 1.8h6.5v7.7h-13Z" />
                </svg>,
                isFa ? 'پوشه جدید (Folder)' : 'New Folder',
              )}
            </div>
            <div
              data-testid="ctx-new-txt"
              onClick={(e) => {
                e.stopPropagation();
                exec(onNewTextDocument);
              }}
              className={`cursor-pointer ${chrome.item}`}
            >
              {renderRow(
                <svg width="13" height="13" viewBox="0 0 16 16" fill="#FFFFFF" stroke="#475569" strokeWidth="1" aria-hidden="true">
                  <path d="M3 1.5h6.5L13 5v9.5H3Z" />
                  <path d="M5 8h6M5 10.8h4" stroke="#64748B" />
                </svg>,
                isFa ? 'سند متنی جدید (.txt)' : 'New Text Document',
              )}
            </div>
          </div>
        )}
      </div>

      {canPaste && onPaste && (
        <div
          data-testid="ctx-paste"
          onMouseEnter={() => setSub(null)}
          onClick={() => exec(onPaste)}
          className={`cursor-pointer ${chrome.item}`}
        >
          {renderRow(
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <rect x="3" y="3.5" width="10" height="11" rx="1" />
              <rect x="5.5" y="1.5" width="5" height="3" rx="0.6" />
            </svg>,
            isFa ? 'چسباندن (Paste)' : 'Paste',
            <span className="text-[10px] font-mono">Ctrl+V</span>,
          )}
        </div>
      )}

      {/* Next Wallpaper */}
      <div
        data-testid="ctx-next-wallpaper"
        onMouseEnter={() => setSub(null)}
        onClick={() => exec(onCycleWallpaper)}
        className={`cursor-pointer ${chrome.item}`}
      >
        {renderRow(
          era === '11' ? (
            <FluentIcon kind="wallpaper" />
          ) : chrome.isAeroGutter ? (
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <rect x="1.5" y="2.5" width="13" height="11" rx="1" />
              <path d="M3 11l3.2-3.5L9 10l2-2 2 3" />
            </svg>
          ) : null,
          isFa ? 'تصویر زمینه بعدی' : 'Next Wallpaper',
          <span className="text-[10px] truncate max-w-[72px]">{currentWallpaperLabel}</span>,
        )}
      </div>

      {era === '95' && win9xEdition === '98' && onToggleWin98ChannelBar && (
        <div
          data-testid="ctx-active-desktop"
          className={`relative cursor-pointer ${chrome.item}`}
          onMouseEnter={() => setSub('active-desktop')}
          onClick={() => setSub((s) => (s === 'active-desktop' ? null : 'active-desktop'))}
        >
          {renderRow(null, isFa ? 'دسکتاپ فعال (Active Desktop)' : 'Active Desktop', chrome.subArrow)}
          {sub === 'active-desktop' && (
            <div className={chrome.container} style={getSubmenuStyle(145, 76)}>
              <div
                data-testid="ctx-toggle-channel-bar"
                onClick={(e) => {
                  e.stopPropagation();
                  exec(onToggleWin98ChannelBar);
                }}
                className={`cursor-pointer ${chrome.item}`}
              >
                {renderRow(
                  win98ChannelBar ? <CheckGlyph /> : '',
                  isFa ? 'نمایش نوار کانال (Channel Bar)' : 'Show Channel Bar',
                )}
              </div>
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  exec(onOpenPersonalize);
                }}
                className={`cursor-pointer ${chrome.item}`}
              >
                {renderRow('', isFa ? 'شخصی‌سازی دسکتاپ...' : 'Customize My Desktop...')}
              </div>
            </div>
          )}
        </div>
      )}

      <div
        onMouseEnter={() => setSub(null)}
        onClick={() => exec(onPreviewScreensaver)}
        className={`cursor-pointer ${chrome.item}`}
      >
        {renderRow(
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
            <path d="M8 1.5l1.6 4.2L14 7.3l-4.4 1.6L8 13.5 6.4 8.9 2 7.3l4.4-1.6Z" />
          </svg>,
          isFa ? 'پیش‌نمایش محافظ صفحه' : 'Preview Screensaver',
        )}
      </div>

      <div
        onMouseEnter={() => setSub(null)}
        onClick={() => exec(onSimulateFileCopy)}
        className={`cursor-pointer ${chrome.item}`}
      >
        {renderRow(
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
            <rect x="2" y="3" width="7.5" height="9.5" rx="1" />
            <rect x="6.5" y="5" width="7.5" height="9" rx="1" fill="none" />
          </svg>,
          isFa ? 'شبیه‌سازی کپی ۵۰۰ مگابایت' : 'Simulate 500MB File Copy',
        )}
      </div>

      {(era === '95' || era === 'xp') && onSimulateFreezeGlitch && (
        <div
          onMouseEnter={() => setSub(null)}
          onClick={() => exec(onSimulateFreezeGlitch)}
          className={`cursor-pointer ${chrome.item}`}
        >
          {renderRow(
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <rect x="2" y="2.5" width="12" height="11" rx="0.8" />
              <line x1="2" y1="6" x2="14" y2="6" />
            </svg>,
            isFa ? 'شبیه‌سازی فریز پنجره' : 'Simulate Freeze Glitch',
          )}
        </div>
      )}

      {(era === 'vista' || era === '7') && onToggleGadgets && (
        <div
          data-testid="ctx-gadgets-gallery"
          onMouseEnter={() => setSub(null)}
          onClick={() => exec(openGadgetGallery)}
          className={`cursor-pointer ${chrome.item}`}
        >
          {renderRow(
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <rect x="2" y="2" width="5" height="5" />
              <rect x="9" y="2" width="5" height="5" />
              <rect x="2" y="9" width="5" height="5" />
              <circle cx="11.5" cy="11.5" r="2.5" />
            </svg>,
            era === 'vista'
              ? isFa ? 'گجت‌های نوار کناری (Sidebar)' : 'Sidebar Gadgets...'
              : isFa ? 'گجت‌های دسکتاپ' : 'Gadgets...',
            gadgetsVisible ? <CheckGlyph /> : '',
          )}
        </div>
      )}

      <div
        onMouseEnter={() => setSub(null)}
        onClick={() => exec(onOpenTerminal)}
        className={`cursor-pointer ${chrome.item}`}
      >
        {renderRow(
          era === '11' ? <FluentIcon kind="terminal" /> : chrome.isAeroGutter ? '>_': null,
          isFa ? 'باز کردن ترمینال در اینجا' : 'Open Terminal Here',
        )}
      </div>

      <div className={chrome.divider} />

      <div
        onMouseEnter={() => setSub(null)}
        onClick={() => exec(onOpenPersonalize)}
        className={`font-medium cursor-pointer ${chrome.item}`}
      >
        {renderRow(
          era === '11' ? (
            <FluentIcon kind="personalize" />
          ) : chrome.isAeroGutter ? (
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <circle cx="8" cy="8" r="5.8" />
              <circle cx="6" cy="6.2" r="1" fill="currentColor" />
              <circle cx="10" cy="6.5" r="1" fill="currentColor" />
              <circle cx="7.2" cy="10.2" r="1" fill="currentColor" />
            </svg>
          ) : null,
          isFa ? 'شخصی‌سازی و نمایش' : personalizeLabel,
        )}
      </div>

      {era === '11' && (
        <>
          <div className={chrome.divider} />
          <div
            data-testid="ctx-win11-more"
            onClick={(e) => {
              e.stopPropagation();
              setShowLegacyWin11((v) => !v);
            }}
            className={`text-[11px] opacity-85 cursor-pointer ${chrome.item}`}
          >
            {renderRow(
              null,
              showLegacyWin11
                ? isFa
                  ? 'بازگشت به منوی مدرن ویندوز ۱۱'
                  : 'Back to Windows 11 menu'
                : isFa
                  ? 'نمایش گزینه‌های بیشتر'
                  : 'Show more options',
              <span className="text-[10px] opacity-60">Shift+F10</span>,
            )}
          </div>
        </>
      )}
    </div>
  );
};
