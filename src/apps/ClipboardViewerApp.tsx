/**
 * Phase 5G-2A: Authentic `Clipboard Viewer` (`CLIPBRD.EXE` — Windows 1.0 / 3.1)
 * - Wired 100% LIVE to `clipboardStore` (`useClipboardHistory()`, displays text & Snipping Tool images!)
 * - Menu bar: File (Save As .CLP/.TXT to Shared VFS, Exit), Edit (Delete, Clear Unpinned, Copy Sample),
 *   Display (Auto / Text / OEM Fixedsys), View (Refresh)
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { claimTopZIndex } from '../system/windowStackStore';
import {
  clearUnpinnedClipboard,
  getClipboardItems,
  pushClipboardText,
  removeClipboardItem,
  toggleClipboardPin,
  useClipboardHistory,
} from '../system/clipboardStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { createFile as vfsCreateFile } from '../system/vfsStore';

export const CLIPBOARD_VIEWER_OPEN_EVENT = 'wes:open-clipboard-viewer';

export function openClipboardViewer(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CLIPBOARD_VIEWER_OPEN_EVENT));
}

type DisplayMode = 'auto' | 'text' | 'oem';

export const ClipboardViewerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const items = useClipboardHistory();

  const [open, setOpen] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [pos, setPos] = useState({ x: 112, y: 92 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('auto');
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | 'display' | 'view' | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const onOpen = () => {
      setZIndex(claimTopZIndex());
      setOpen(true);
      setOpenMenu(null);
      setRefreshTick((v) => v + 1);
    };
    window.addEventListener(CLIPBOARD_VIEWER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CLIPBOARD_VIEWER_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const isWin1 = era === '1.0';
  const activeItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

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

  const handleSaveAs = (ext: 'clp' | 'txt') => {
    if (!activeItem) {
      setStatus(isFa ? 'محتوایی برای ذخیره وجود ندارد' : 'Clipboard is empty');
      setOpenMenu(null);
      return;
    }
    const content =
      ext === 'clp'
        ? JSON.stringify({ format: 'CLIPBRD.EXE', savedAt: Date.now(), item: activeItem }, null, 2)
        : activeItem.kind === 'text'
          ? activeItem.text ?? ''
          : `[IMAGE DATA] ${activeItem.label}\n${activeItem.imageDataUrl ?? ''}`;
    const name = `Clipboard_${Date.now().toString().slice(-4)}.${ext}`;
    const created = vfsCreateFile(VFS_IDS.documents, name, content, 'text');
    if (created) {
      setStatus(isFa ? `ذخیره شد: C:\\Documents\\${created.name}` : `Saved C:\\Documents\\${created.name}`);
      emitOsNotification({
        title: isFa ? 'کلیپ‌بورد ذخیره شد' : 'Clipboard Saved',
        body: `C:\\Documents\\${created.name}`,
        appName: 'CLIPBRD.EXE',
        iconKind: 'system',
      });
    }
    setOpenMenu(null);
  };

  const handleCopySample = () => {
    const sample = `Windows Museum · Collector's Edition (${era.toUpperCase()}) — Sample clip captured via CLIPBRD.EXE at ${new Date().toLocaleTimeString()}`;
    pushClipboardText(sample, 'CLIPBRD.EXE');
    setStatus(isFa ? 'نمونه متن در کلیپ‌بورد کپی شد' : 'Sample text copied to clipboard');
    setOpenMenu(null);
  };

  const handleDeleteSelected = () => {
    if (activeItem) {
      removeClipboardItem(activeItem.id);
      setSelectedId(null);
      setStatus(isFa ? 'مورد انتخاب‌شده حذف شد' : 'Selected item deleted');
    }
    setOpenMenu(null);
  };

  const handleRefresh = () => {
    const fresh = getClipboardItems();
    setRefreshTick((t) => t + 1);
    setStatus(isFa ? `${fresh.length} مورد بازخوانی شد` : `Refreshed (${fresh.length} items)`);
    setOpenMenu(null);
  };

  const textStyle: React.CSSProperties =
    displayMode === 'oem'
      ? { fontFamily: 'Consolas, "Courier New", monospace', fontSize: 13, letterSpacing: '0.03em' }
      : displayMode === 'text'
        ? { fontFamily: '"Segoe UI", Tahoma, sans-serif', fontSize: 12.5 }
        : { fontFamily: '"Courier New", monospace', fontSize: 12 };

  return (
    <div
      data-testid="clipboard-viewer-app"
      className="fixed w-[500px] max-w-[96vw] flex flex-col select-none text-xs text-black bg-[#C0C0C0]"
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
            <rect x="2.5" y="2.5" width="11" height="12" rx="1" fill="#A16207" stroke="#000000" strokeWidth="1" />
            <rect x="4" y="4" width="8" height="9" fill="#FFFFFF" />
            <rect x="5.5" y="1" width="5" height="2.6" fill="#CBD5E1" stroke="#000000" strokeWidth="0.9" />
            <line x1="5.2" y1="6.5" x2="10.8" y2="6.5" stroke="#000080" strokeWidth="1" />
            <line x1="5.2" y1="9" x2="10.2" y2="9" stroke="#334155" strokeWidth="1" />
          </svg>
          <span>{isFa ? 'نمایشگر کلیپ‌بورد (CLIPBRD.EXE)' : 'Clipboard Viewer'}</span>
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
                onClick={() => handleSaveAs('clp')}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Save As (.CLP)...
              </button>
              <button
                type="button"
                onClick={() => handleSaveAs('txt')}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Save As (.TXT)...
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
            onClick={() => setOpenMenu((m) => (m === 'edit' ? null : 'edit'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="absolute left-0 top-full w-44 bg-white border border-black shadow-md z-30 py-0.5">
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  clearUnpinnedClipboard();
                  setStatus(isFa ? 'موارد پین‌نشده پاک شدند' : 'Cleared unpinned items');
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Clear Unpinned
              </button>
              <button
                type="button"
                onClick={handleCopySample}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Copy Sample Text
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'display' ? null : 'display'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Display
          </button>
          {openMenu === 'display' && (
            <div className="absolute left-0 top-full w-40 bg-white border border-black shadow-md z-30 py-0.5">
              {(['auto', 'text', 'oem'] as DisplayMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setDisplayMode(mode);
                    setOpenMenu(null);
                  }}
                  className={`w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer ${
                    displayMode === mode ? 'font-bold bg-[#DBEAFE]' : ''
                  }`}
                >
                  {mode === 'auto' ? 'Auto' : mode === 'text' ? 'Text' : 'OEM Fixedsys'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={handleRefresh}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Refresh
          </button>
        </div>

        <span className="ml-auto text-[10px] font-mono text-slate-700">
          {displayMode.toUpperCase()}
        </span>
      </div>

      {/* Main Viewer Pane */}
      <div className="flex-1 min-h-[180px] max-h-[260px] m-1.5 p-2 bg-white border-2 border-t-[#404040] border-l-[#404040] border-r-white border-b-white overflow-auto">
        {!activeItem ? (
          <div className="h-full flex items-center justify-center text-slate-500 text-xs">
            {isFa ? 'کلیپ‌بورد خالی است.' : '(Clipboard is empty)'}
          </div>
        ) : activeItem.kind === 'image' && activeItem.imageDataUrl ? (
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold text-[#000080]">
              CF_BITMAP — {activeItem.label} ({activeItem.sourceApp})
            </div>
            <img
              src={activeItem.imageDataUrl}
              alt={activeItem.label}
              className="max-w-full max-h-[200px] border border-black object-contain bg-[#E5E7EB]"
            />
          </div>
        ) : (
          <pre
            key={refreshTick}
            className="whitespace-pre-wrap break-words select-text m-0 text-black"
            style={textStyle}
          >
            {activeItem.text ?? ''}
          </pre>
        )}
      </div>

      {/* Clipboard History Selector Strip */}
      <div className="px-1.5 pb-1.5 shrink-0">
        <div className="flex items-center justify-between text-[10px] font-bold mb-1">
          <span>{isFa ? `تاریخچه زنده کلیپ‌بورد (${items.length}):` : `Live History (${items.length}):`}</span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={handleCopySample}
              className="px-1.5 py-0.5 bg-[#D4D0C8] border border-black cursor-pointer hover:bg-white text-[9.5px]"
            >
              {isFa ? 'کپی نمونه' : 'Copy Sample'}
            </button>
            {activeItem && (
              <button
                type="button"
                onClick={() => toggleClipboardPin(activeItem.id)}
                className="px-1.5 py-0.5 bg-[#D4D0C8] border border-black cursor-pointer hover:bg-white text-[9.5px]"
              >
                {activeItem.pinned ? (isFa ? 'برداشتن پین' : 'Unpin') : isFa ? 'پین' : 'Pin'}
              </button>
            )}
          </div>
        </div>
        <div className="max-h-24 overflow-y-auto bg-white border border-black divide-y divide-slate-200">
          {items.map((item) => {
            const selected = activeItem?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left px-2 py-1 flex items-center justify-between gap-2 text-[10.5px] cursor-pointer ${
                  selected ? 'bg-[#000080] text-white' : 'hover:bg-[#DBEAFE] text-black'
                }`}
              >
                <span className="truncate font-mono">
                  [{item.kind === 'image' ? 'IMG' : 'TXT'}] {item.label || item.text?.slice(0, 40)}
                </span>
                <span className="shrink-0 text-[9px] opacity-80">
                  {item.pinned ? 'PIN ' : ''}
                  {item.sourceApp}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Bar */}
      <div className="px-2 py-0.5 bg-[#D4D0C8] border-t border-black flex items-center justify-between text-[10px] shrink-0">
        <span className="truncate">{status || (activeItem ? `${activeItem.sourceApp} | ${activeItem.kind.toUpperCase()}` : 'Ready')}</span>
        <span className="font-mono shrink-0">CLIPBRD.EXE</span>
      </div>
    </div>
  );
};
