import React, { useEffect } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

const SHORTCUTS = [
  { keys: 'Ctrl + A', en: 'Select all icons / files', fa: 'انتخاب همه آیکون‌ها یا فایل‌ها' },
  { keys: 'Delete', en: 'Move selected item(s) to Recycle Bin', fa: 'انتقال موارد انتخاب‌شده به سطل زباله' },
  { keys: 'Shift + Delete', en: 'Permanently delete selected item(s)', fa: 'حذف دائمی بدون انتقال به سطل زباله' },
  { keys: 'Ctrl + C / X / V', en: 'Copy, Cut (ghosted 50%) & Paste files', fa: 'کپی، برش (نیمه‌شفاف ۵۰٪) و چسباندن' },
  { keys: 'Ctrl + Z', en: 'Undo last delete, rename, move, or paste', fa: 'بازگردانی آخرین عملیات فایل (Undo)' },
  { keys: 'Ctrl + Shift + N', en: 'Create New Folder & rename inline', fa: 'ساخت پوشه جدید و تغییر نام آنی' },
  { keys: 'Arrows + Enter / F2', en: 'Navigate icons, Open, or Rename inline', fa: 'حرکت بین آیکون‌ها، باز کردن و تغییر نام' },
  { keys: 'F5', en: 'Classic desktop icon blink refresh', fa: 'تازه‌سازی کلاسیک دسکتاپ با چشمک آیکون' },
  { keys: 'Alt + Q / Alt + Tab', en: 'Vista/7 Flip 3D or Window Switcher', fa: 'نمای سه‌بعدی Flip 3D یا تعویض پنجره' },
  { keys: 'Alt + R / Ctrl + Shift + Esc', en: 'Run Dialog / Live Task Manager', fa: 'پنجره Run / مدیریت وظایف زنده' },
  { keys: 'Alt + F4', en: 'Close active window or open Shut Down', fa: 'بستن پنجره فعال یا پنجره خاموش کردن' },
  { keys: 'PrintScreen', en: 'Download Retro Desktop Snapshot PNG', fa: 'ذخیره عکس یادگاری دسکتاپ (PNG)' },
  { keys: 'F1', en: 'Show this Keyboard Shortcuts guide', fa: 'نمایش راهنمای کلیدهای میان‌بر' },
];

export const KeyboardShortcutsOverlay: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const open = useRealismStore((s) => s.shortcutsOpen);
  const setOpen = useRealismStore((s) => s.setShortcutsOpen);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';

  const frameClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-slate-900/88 text-white border border-white/60 rounded-xl shadow-2xl backdrop-blur-xl'
        : era === '11'
          ? 'bg-slate-900/94 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  return (
    <div
      data-testid="keyboard-shortcuts-overlay"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/45 flex items-center justify-center p-3"
      style={{ zIndex: Z_LAYERS.flyout + 25 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[560px] max-w-[96vw] overflow-hidden text-xs select-none ${frameClass}`}
      >
        <div
          className="flex items-center justify-between px-3.5 py-2 font-semibold text-white"
          style={{
            background: isClassic
              ? '#000080'
              : isXP
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : isAero
                  ? 'linear-gradient(90deg, rgba(30,136,229,0.82), rgba(14,116,144,0.88))'
                  : 'rgba(255,255,255,0.08)',
          }}
        >
          <span>{isFa ? 'راهنمای کلیدهای میان‌بر ویندوز (F1)' : 'Windows Keyboard Shortcuts Reference (F1)'}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-1.5 max-h-[72vh] overflow-y-auto">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded bg-black/5 border border-current/10"
            >
              <span className="font-medium">{isFa ? item.fa : item.en}</span>
              <kbd
                dir="ltr"
                className="px-2 py-0.5 rounded bg-black/15 border border-current/25 font-mono text-[11px] font-semibold shrink-0"
              >
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="px-4 py-2.5 border-t border-current/15 flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
          >
            {isFa ? 'متوجه شدم (Esc)' : 'Close (Esc)'}
          </button>
        </div>
      </div>
    </div>
  );
};
