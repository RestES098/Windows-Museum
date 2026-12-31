/**
 * Phase 5E-2: Fluent 2 Floating `Clipboard History` Overlay (`Alt + V`)
 * - Shows pinned & recent text snippets and image snips (from Snipping Tool / Paint).
 * - 1-click Copy back to OS clipboard + toast notification, Pin/Unpin, Delete, Clear All,
 *   and quick `Open Snipping Tool` shortcut.
 * - Exports `ClipboardHistorySurface` for seamless reuse in `MobileMuseumCompanion`.
 * - Zero Unicode emojis — pure crisp inline SVGs.
 */
import React, { useEffect, useState } from 'react';
import { AppSpecificIcon } from './AppSpecificIcons';
import { useRealismStore } from './realismStore';
import { openSnippingTool } from '../apps/SnippingToolApp';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  CLIPBOARD_OPEN_EVENT,
  CLIPBOARD_TOGGLE_EVENT,
  clearUnpinnedClipboard,
  removeClipboardItem,
  toggleClipboardPin,
  useClipboardHistory,
  type ClipboardItem,
} from '../system/clipboardStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { copyTextSafely } from '../system/eraUrlSync';

export const ClipboardHistorySurface: React.FC<{
  compact?: boolean;
  onClose?: () => void;
}> = ({ compact = false, onClose }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const items = useClipboardHistory();

  const isDark = compact || ((era === '10' || era === '11') && darkMode === 1);

  const handleUseClip = async (item: ClipboardItem) => {
    if (item.kind === 'text' && item.text) {
      await copyTextSafely(item.text);
      emitOsNotification({
        title: isFa ? 'آماده چسباندن (Paste)' : 'Copied to Clipboard',
        body: item.label,
        appName: 'Clipboard',
        iconKind: 'system',
      });
    } else if (item.kind === 'image') {
      emitOsNotification({
        title: isFa ? 'تصویر آماده است' : 'Image Clip Selected',
        body: `${item.label} (${item.sourceApp})`,
        appName: 'Clipboard',
        iconKind: 'system',
      });
    }
  };

  return (
    <div
      data-testid="clipboard-history-surface"
      className={`flex-1 min-h-0 flex flex-col text-xs select-none ${
        isDark ? 'text-slate-100' : 'text-slate-900'
      }`}
    >
      <div className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${isDark ? 'border-white/12' : 'border-slate-200'}`}>
        <div className="flex items-center gap-2 font-bold min-w-0">
          <AppSpecificIcon id="clipboard" size={16} era={era} />
          <span className="truncate">{isFa ? 'تاریخچه کلیپ‌بورد (Alt+V)' : 'Clipboard History'}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={clearUnpinnedClipboard}
            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer ${
              isDark ? 'bg-white/10 hover:bg-white/20 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
            }`}
          >
            {isFa ? 'پاک‌سازی' : 'Clear all'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-6 h-6 rounded hover:bg-red-600 hover:text-white flex items-center justify-center cursor-pointer font-bold"
            >
              x
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
        {items.length === 0 ? (
          <div className="text-center py-8 opacity-75 space-y-1">
            <div className="font-semibold">{isFa ? 'کلیپ‌بورد خالی است' : 'Your clipboard is empty'}</div>
            <div className="text-[10.5px]">
              {isFa ? 'متنی را کپی کنید یا از Snipping Tool تصویر بگیرید.' : 'Copy text anywhere or capture a snip with Snipping Tool.'}
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              onClick={() => void handleUseClip(item)}
              className={`rounded-xl p-2.5 border cursor-pointer transition-all space-y-1.5 ${
                item.pinned
                  ? isDark
                    ? 'bg-sky-500/18 border-sky-400/50'
                    : 'bg-sky-50 border-sky-300'
                  : isDark
                    ? 'bg-white/8 hover:bg-white/14 border-white/12'
                    : 'bg-white hover:bg-slate-50 border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {item.kind === 'image' && item.imageDataUrl ? (
                    <img
                      src={item.imageDataUrl}
                      alt={item.label}
                      className="w-full max-h-24 object-contain rounded bg-black/25 border border-white/10"
                    />
                  ) : (
                    <p className="text-[11px] leading-snug line-clamp-3 break-words font-medium">
                      {item.text}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    title={item.pinned ? 'Unpin' : 'Pin'}
                    onClick={() => toggleClipboardPin(item.id)}
                    className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                      item.pinned
                        ? 'bg-amber-400 text-slate-950'
                        : isDark
                          ? 'bg-white/10 hover:bg-white/20 text-slate-200'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M5 2.5h6l-1 4.5 2 2H4l2-2L5 2.5ZM8 9v5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => removeClipboardItem(item.id)}
                    className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                      isDark ? 'bg-white/10 hover:bg-rose-600 text-slate-200' : 'bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-700'
                    }`}
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M4 4l8 8M12 4L4 12" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-[9.5px] opacity-65">
                <span>{item.sourceApp}</span>
                <span>{item.pinned ? (isFa ? 'سنجاق‌شده' : 'Pinned') : item.kind.toUpperCase()}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {!compact && (
        <div className={`px-3 py-2 border-t shrink-0 ${isDark ? 'border-white/12' : 'border-slate-200'}`}>
          <button
            type="button"
            onClick={() => {
              onClose?.();
              openSnippingTool();
            }}
            className="w-full py-1.5 rounded-lg bg-[#0067C0] hover:bg-[#0284C7] text-white font-semibold cursor-pointer flex items-center justify-center gap-1.5"
          >
            <AppSpecificIcon id="snippingtool" size={14} era={era} />
            <span>{isFa ? 'برش صفحه جدید (Snipping Tool)' : 'Capture with Snipping Tool'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const ClipboardHistoryOverlay: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onToggle = () => setOpen((v) => !v);
    const onOpen = () => setOpen(true);
    window.addEventListener(CLIPBOARD_TOGGLE_EVENT, onToggle);
    window.addEventListener(CLIPBOARD_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(CLIPBOARD_TOGGLE_EVENT, onToggle);
      window.removeEventListener(CLIPBOARD_OPEN_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  return (
    <div
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: Z_LAYERS.flyout + 20 }}
    >
      <div
        data-testid="clipboard-history-overlay"
        dir={lang === 'fa' ? 'rtl' : 'ltr'}
        className={`pointer-events-auto fixed bottom-16 right-4 w-[348px] max-w-[94vw] h-[440px] max-h-[76dvh] flex flex-col overflow-hidden border shadow-2xl backdrop-blur-2xl ${
          isWin11 ? 'rounded-2xl' : 'rounded-lg'
        } ${
          isDark
            ? 'bg-[#1F242D]/94 border-white/18'
            : 'bg-[#F8FAFC]/95 border-slate-300'
        }`}
      >
        <ClipboardHistorySurface onClose={() => setOpen(false)} />
      </div>
    </div>
  );
};
