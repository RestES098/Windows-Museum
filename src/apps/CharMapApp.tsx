/**
 * Phase 5D-1: Ground-Up 9-Era Character Map (`charmap.exe`)
 * - 5 strictly NON-EMOJI Unicode blocks:
 *   1. Basic Latin & Punctuation
 *   2. Persian & Arabic Typography (incl. ZWNJ U+200C, Rial U+FDFC, «», Persian digits)
 *   3. DOS CP437 Box Drawing
 *   4. Math & Engineering Symbols
 *   5. Currency & Legal Symbols
 * - Font selector, Zoom Loupe, exact `U+XXXX` & `Alt+XXXX` readout,
 *   `Characters to copy` composer, Search filter, Clipboard Copy,
 *   and 1-click `Send to Notepad` (creates/opens in VFS or copies ready to paste).
 * - Zero Unicode emojis anywhere in UI or blocks!
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { emitOsNotification } from '../system/EraNotificationToast';
import { createFile as vfsCreateFile } from '../system/vfsStore';

export const CHARMAP_OPEN_EVENT = 'wes:open-charmap';

export function openCharMap(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHARMAP_OPEN_EVENT));
}

export interface CharBlockItem {
  ch: string;
  name: string;
  alt?: string;
}

export interface CharBlockGroup {
  id: 'latin' | 'persian' | 'box' | 'math' | 'currency';
  labelEn: string;
  labelFa: string;
  items: CharBlockItem[];
}

export const CHARMAP_BLOCKS: CharBlockGroup[] = [
  {
    id: 'latin',
    labelEn: 'Basic Latin & Punctuation',
    labelFa: 'لاتین و نشانه‌گذاری',
    items: [
      { ch: '!', name: 'Exclamation Mark' },
      { ch: '"', name: 'Quotation Mark' },
      { ch: '#', name: 'Number Sign' },
      { ch: '%', name: 'Percent Sign' },
      { ch: '&', name: 'Ampersand' },
      { ch: '*', name: 'Asterisk' },
      { ch: '@', name: 'Commercial At' },
      { ch: '[', name: 'Left Square Bracket' },
      { ch: '\\', name: 'Backslash' },
      { ch: ']', name: 'Right Square Bracket' },
      { ch: '^', name: 'Circumflex' },
      { ch: '_', name: 'Low Line' },
      { ch: '{', name: 'Left Curly Bracket' },
      { ch: '|', name: 'Vertical Line' },
      { ch: '}', name: 'Right Curly Bracket' },
      { ch: '~', name: 'Tilde' },
      { ch: '«', name: 'Left Guillemet', alt: 'Alt+0171' },
      { ch: '»', name: 'Right Guillemet', alt: 'Alt+0187' },
      { ch: '—', name: 'Em Dash', alt: 'Alt+0151' },
      { ch: '–', name: 'En Dash', alt: 'Alt+0150' },
      { ch: '…', name: 'Horizontal Ellipsis', alt: 'Alt+0133' },
      { ch: '•', name: 'Bullet', alt: 'Alt+0149' },
      { ch: '·', name: 'Middle Dot', alt: 'Alt+0183' },
      { ch: '“', name: 'Left Double Quote', alt: 'Alt+0147' },
      { ch: '”', name: 'Right Double Quote', alt: 'Alt+0148' },
      { ch: '‘', name: 'Left Single Quote', alt: 'Alt+0145' },
      { ch: '’', name: 'Right Single Quote', alt: 'Alt+0146' },
      { ch: '¿', name: 'Inverted Question', alt: 'Alt+0191' },
      { ch: '¡', name: 'Inverted Exclamation', alt: 'Alt+0161' },
      { ch: '¬', name: 'Not Sign', alt: 'Alt+0172' },
    ],
  },
  {
    id: 'persian',
    labelEn: 'Persian & Arabic Typography',
    labelFa: 'تایپوگرافی فارسی و عربی',
    items: [
      { ch: '\u200C', name: 'Zero Width Non-Joiner (ZWNJ / نیم‌فاصله)' },
      { ch: '\uFDFC', name: 'Rial Sign (ریال)' },
      { ch: '«', name: 'Persian Open Quote' },
      { ch: '»', name: 'Persian Close Quote' },
      { ch: '،', name: 'Arabic Comma' },
      { ch: '؛', name: 'Arabic Semicolon' },
      { ch: '؟', name: 'Arabic Question Mark' },
      { ch: '٪', name: 'Arabic Percent Sign' },
      { ch: '۰', name: 'Extended Digit Zero' },
      { ch: '۱', name: 'Extended Digit One' },
      { ch: '۲', name: 'Extended Digit Two' },
      { ch: '۳', name: 'Extended Digit Three' },
      { ch: '۴', name: 'Extended Digit Four' },
      { ch: '۵', name: 'Extended Digit Five' },
      { ch: '۶', name: 'Extended Digit Six' },
      { ch: '۷', name: 'Extended Digit Seven' },
      { ch: '۸', name: 'Extended Digit Eight' },
      { ch: '۹', name: 'Extended Digit Nine' },
      { ch: 'پ', name: 'Persian Pe' },
      { ch: 'چ', name: 'Persian Che' },
      { ch: 'ژ', name: 'Persian Zhe' },
      { ch: 'گ', name: 'Persian Gaf' },
      { ch: 'ک', name: 'Persian Keheh' },
      { ch: 'ی', name: 'Persian Yeh' },
      { ch: 'آ', name: 'Alef with Madda' },
      { ch: 'ـ', name: 'Tatweel / Kashida' },
      { ch: 'ء', name: 'Hamza' },
      { ch: 'ئ', name: 'Yeh with Hamza' },
      { ch: 'ؤ', name: 'Waw with Hamza' },
      { ch: '٬', name: 'Thousands Separator' },
    ],
  },
  {
    id: 'box',
    labelEn: 'DOS CP437 Box Drawing',
    labelFa: 'رسم کادر DOS CP437',
    items: [
      { ch: '─', name: 'Box Light Horizontal' },
      { ch: '│', name: 'Box Light Vertical' },
      { ch: '┌', name: 'Box Light Down Right' },
      { ch: '┐', name: 'Box Light Down Left' },
      { ch: '└', name: 'Box Light Up Right' },
      { ch: '┘', name: 'Box Light Up Left' },
      { ch: '├', name: 'Box Light Vertical Right' },
      { ch: '┤', name: 'Box Light Vertical Left' },
      { ch: '┬', name: 'Box Light Down Horizontal' },
      { ch: '┴', name: 'Box Light Up Horizontal' },
      { ch: '┼', name: 'Box Light Cross' },
      { ch: '═', name: 'Box Double Horizontal' },
      { ch: '║', name: 'Box Double Vertical' },
      { ch: '╔', name: 'Box Double Down Right' },
      { ch: '╗', name: 'Box Double Down Left' },
      { ch: '╚', name: 'Box Double Up Right' },
      { ch: '╝', name: 'Box Double Up Left' },
      { ch: '╠', name: 'Box Double Vertical Right' },
      { ch: '╣', name: 'Box Double Vertical Left' },
      { ch: '╦', name: 'Box Double Down Horizontal' },
      { ch: '╩', name: 'Box Double Up Horizontal' },
      { ch: '╬', name: 'Box Double Cross' },
      { ch: '░', name: 'Light Shade' },
      { ch: '▒', name: 'Medium Shade' },
      { ch: '▓', name: 'Dark Shade' },
      { ch: '█', name: 'Full Block' },
      { ch: '▄', name: 'Lower Half Block' },
      { ch: '▀', name: 'Upper Half Block' },
    ],
  },
  {
    id: 'math',
    labelEn: 'Math & Engineering',
    labelFa: 'ریاضی و مهندسی',
    items: [
      { ch: '±', name: 'Plus-Minus Sign', alt: 'Alt+0177' },
      { ch: '×', name: 'Multiplication Sign', alt: 'Alt+0215' },
      { ch: '÷', name: 'Division Sign', alt: 'Alt+0247' },
      { ch: '≠', name: 'Not Equal To' },
      { ch: '≈', name: 'Almost Equal To' },
      { ch: '≤', name: 'Less-Than or Equal' },
      { ch: '≥', name: 'Greater-Than or Equal' },
      { ch: '∞', name: 'Infinity' },
      { ch: '√', name: 'Square Root' },
      { ch: '∑', name: 'N-Ary Summation' },
      { ch: '∫', name: 'Integral' },
      { ch: '∂', name: 'Partial Differential' },
      { ch: '∆', name: 'Increment Delta' },
      { ch: 'π', name: 'Greek Small Pi' },
      { ch: 'Ω', name: 'Greek Capital Omega' },
      { ch: 'μ', name: 'Micro Sign', alt: 'Alt+0181' },
      { ch: '°', name: 'Degree Sign', alt: 'Alt+0176' },
      { ch: '∈', name: 'Element Of' },
      { ch: '∉', name: 'Not an Element Of' },
      { ch: '⊂', name: 'Subset Of' },
      { ch: '∪', name: 'Union' },
      { ch: '∩', name: 'Intersection' },
      { ch: '∀', name: 'For All' },
      { ch: '∃', name: 'There Exists' },
      { ch: '⇒', name: 'Rightwards Double Arrow' },
      { ch: '⇔', name: 'Left Right Double Arrow' },
      { ch: '‰', name: 'Per Mille', alt: 'Alt+0137' },
      { ch: '∠', name: 'Angle' },
    ],
  },
  {
    id: 'currency',
    labelEn: 'Currency & Legal',
    labelFa: 'ارزها و علائم حقوقی',
    items: [
      { ch: '$', name: 'Dollar Sign' },
      { ch: '€', name: 'Euro Sign', alt: 'Alt+0128' },
      { ch: '£', name: 'Pound Sign', alt: 'Alt+0163' },
      { ch: '¥', name: 'Yen Sign', alt: 'Alt+0165' },
      { ch: '¢', name: 'Cent Sign', alt: 'Alt+0162' },
      { ch: '﷼', name: 'Rial Sign' },
      { ch: '₹', name: 'Indian Rupee' },
      { ch: '₽', name: 'Russian Ruble' },
      { ch: '₩', name: 'Korean Won' },
      { ch: '₺', name: 'Turkish Lira' },
      { ch: '©', name: 'Copyright Sign', alt: 'Alt+0169' },
      { ch: '®', name: 'Registered Sign', alt: 'Alt+0174' },
      { ch: '™', name: 'Trade Mark Sign', alt: 'Alt+0153' },
      { ch: '§', name: 'Section Sign', alt: 'Alt+0167' },
      { ch: '¶', name: 'Pilcrow Sign', alt: 'Alt+0182' },
      { ch: '†', name: 'Dagger', alt: 'Alt+0134' },
      { ch: '‡', name: 'Double Dagger', alt: 'Alt+0135' },
      { ch: '№', name: 'Numero Sign' },
      { ch: '¤', name: 'Currency Sign', alt: 'Alt+0164' },
      { ch: 'ƒ', name: 'Florin Sign', alt: 'Alt+0131' },
    ],
  },
];

function formatCodePoint(ch: string): string {
  const cp = ch.codePointAt(0) ?? 0;
  return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
}

export const CharMapApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const openApp = useWindowManager((s) => s.open);

  const [open, setOpen] = useState(false);
  const [blockId, setBlockId] = useState<CharBlockGroup['id']>('persian');
  const [fontFamily, setFontFamily] = useState('Vazirmatn');
  const [selected, setSelected] = useState<CharBlockItem>(CHARMAP_BLOCKS[1].items[0]);
  const [composer, setComposer] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(CHARMAP_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CHARMAP_OPEN_EVENT, onOpen);
  }, []);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return CHARMAP_BLOCKS.flatMap((b) => b.items).filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          formatCodePoint(item.ch).toLowerCase().includes(q) ||
          item.ch === q,
      );
    }
    return CHARMAP_BLOCKS.find((b) => b.id === blockId)?.items ?? [];
  }, [blockId, search]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXp = era === 'xp';
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  const copyText = (text: string, label: string) => {
    if (!text) return;
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      /* ignore */
    }
    setStatus(label);
    emitOsNotification({
      title: isFa ? 'کپی شد در کلیپ‌بورد' : 'Copied to Clipboard',
      body: label,
      appName: 'Character Map',
      iconKind: 'system',
    });
  };

  const sendToNotepad = () => {
    const payload = composer || selected.ch;
    if (!payload) return;
    const file = vfsCreateFile(VFS_IDS.documents, 'CharMap_Excerpt.txt', payload, 'text');
    openApp('notepad', file ? { fileId: file.id } : undefined);
    setStatus(isFa ? 'به Notepad ارسال شد.' : 'Sent to Notepad.');
  };

  const frameCls = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-2xl'
    : isXp
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-md shadow-2xl'
      : isDark
        ? `bg-[#1F242D] text-slate-100 border border-white/15 shadow-2xl ${isWin11 ? 'rounded-xl' : ''}`
        : `bg-[#F5F7FA] text-slate-900 border border-slate-300 shadow-2xl ${isWin11 ? 'rounded-xl' : ''}`;

  const btnCls = isClassic
    ? 'px-2.5 py-1 bg-[#C0C0C0] border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] cursor-pointer text-[11px]'
    : isDark
      ? 'px-2.5 py-1 bg-white/10 hover:bg-white/18 border border-white/15 rounded cursor-pointer text-[11px]'
      : 'px-2.5 py-1 bg-white hover:bg-sky-50 border border-slate-300 rounded cursor-pointer text-[11px]';

  return (
    <div
      data-testid="charmap-app"
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 26 }}
    >
      <div
        className={`pointer-events-auto flex flex-col w-[560px] max-w-[96vw] max-h-[86dvh] overflow-hidden text-xs ${frameCls}`}
      >
        {/* Titlebar */}
        <div
          className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 select-none"
          style={{
            background: isClassic
              ? '#000080'
              : isXp
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : isDark
                  ? '#181C23'
                  : '#E8EEF5',
            color: isClassic || isXp || isDark ? '#FFFFFF' : '#0F172A',
          }}
        >
          <span className="font-semibold">
            {isFa ? 'جدول نویسه‌ها (Character Map)' : 'Character Map'}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Character Map"
            className="w-6 h-6 flex items-center justify-center hover:bg-red-600 hover:text-white rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] opacity-75">{isFa ? 'بلوک یونیکد:' : 'Unicode Block:'}</span>
              <select
                value={blockId}
                onChange={(e) => setBlockId(e.target.value as CharBlockGroup['id'])}
                className={`w-full px-2 py-1 border text-[11.5px] ${
                  isDark ? 'bg-[#14181F] border-white/15 text-white' : 'bg-white border-slate-300 text-black'
                }`}
              >
                {CHARMAP_BLOCKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {isFa ? b.labelFa : b.labelEn}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] opacity-75">{isFa ? 'فونت نمایش:' : 'Display Font:'}</span>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className={`w-full px-2 py-1 border text-[11.5px] ${
                  isDark ? 'bg-[#14181F] border-white/15 text-white' : 'bg-white border-slate-300 text-black'
                }`}
              >
                {['Vazirmatn', 'Segoe UI', 'Tahoma', 'Courier New', 'Times New Roman'].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <input
            type="text"
            placeholder={isFa ? 'جستجو با نام یا کد (مثلاً Rial, ZWNJ, U+200C)...' : 'Search by name or codepoint (e.g. Rial, ZWNJ, U+200C)...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`w-full px-2.5 py-1.5 border text-[11.5px] outline-none select-text ${
              isDark ? 'bg-[#14181F] border-white/15 text-white' : 'bg-white border-slate-300 text-black'
            }`}
          />

          {/* Grid + Zoom Loupe */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_132px] gap-2.5 items-start">
            <div
              className={`grid grid-cols-6 sm:grid-cols-7 gap-1 p-1.5 border max-h-56 overflow-auto ${
                isDark ? 'bg-[#14181F] border-white/15' : 'bg-white border-slate-300'
              }`}
            >
              {visibleItems.map((item, idx) => {
                const isSel = selected.ch === item.ch && selected.name === item.name;
                const displayGlyph = item.ch === '\u200C' ? 'ZWNJ' : item.ch;
                return (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    title={`${item.name} (${formatCodePoint(item.ch)})`}
                    onClick={() => setSelected(item)}
                    onDoubleClick={() => {
                      setSelected(item);
                      setComposer((c) => c + item.ch);
                    }}
                    className={`h-9 flex items-center justify-center border cursor-pointer transition-colors ${
                      item.ch === '\u200C' ? 'text-[9px] font-mono font-bold' : 'text-lg'
                    } ${
                      isSel
                        ? 'bg-[#0067C0] text-white border-[#0058A3]'
                        : isDark
                          ? 'border-white/10 hover:bg-white/10 text-slate-100'
                          : 'border-slate-200 hover:bg-sky-50 text-black'
                    }`}
                    style={{ fontFamily: item.ch === '\u200C' ? 'monospace' : `${fontFamily}, Vazirmatn, sans-serif` }}
                  >
                    {displayGlyph}
                  </button>
                );
              })}
            </div>

            {/* Zoom Loupe */}
            <div
              className={`p-2.5 border text-center space-y-1.5 ${
                isDark ? 'bg-[#14181F] border-white/15' : 'bg-white border-slate-300'
              }`}
            >
              <div
                className="h-16 flex items-center justify-center text-4xl font-semibold border-b border-current/12"
                style={{ fontFamily: selected.ch === '\u200C' ? 'monospace' : `${fontFamily}, Vazirmatn, sans-serif` }}
              >
                {selected.ch === '\u200C' ? (
                  <span className="text-xs font-mono">ZWNJ</span>
                ) : (
                  selected.ch
                )}
              </div>
              <div className="font-mono text-[11px] font-bold">{formatCodePoint(selected.ch)}</div>
              {selected.alt && (
                <div className="font-mono text-[10px] opacity-70">{selected.alt}</div>
              )}
              <div className="text-[10px] opacity-80 leading-tight">{selected.name}</div>
            </div>
          </div>

          {/* Composer Strip */}
          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] opacity-80 block">
              {isFa ? 'نویسه‌ها برای کپی:' : 'Characters to copy:'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              <input
                type="text"
                value={composer}
                onChange={(e) => setComposer(e.target.value)}
                className={`flex-1 min-w-[160px] px-2.5 py-1 border text-sm outline-none select-text ${
                  isDark ? 'bg-[#14181F] border-white/15 text-white' : 'bg-white border-slate-300 text-black'
                }`}
                style={{ fontFamily: `${fontFamily}, Vazirmatn, sans-serif` }}
              />
              <button
                type="button"
                className={btnCls}
                onClick={() => setComposer((c) => c + selected.ch)}
              >
                {isFa ? 'انتخاب' : 'Select'}
              </button>
              <button
                type="button"
                className={`${btnCls} font-bold !bg-[#0067C0] !text-white !border-[#0058A3]`}
                onClick={() =>
                  copyText(
                    composer || selected.ch,
                    isFa ? `کپی شد: ${formatCodePoint(selected.ch)}` : `Copied ${composer || selected.name}`,
                  )
                }
              >
                {isFa ? 'کپی' : 'Copy'}
              </button>
              <button type="button" className={btnCls} onClick={sendToNotepad}>
                {isFa ? 'ارسال به Notepad' : 'Send to Notepad'}
              </button>
              <button type="button" className={btnCls} onClick={() => setComposer('')}>
                {isFa ? 'پاک' : 'Clear'}
              </button>
            </div>
          </div>
        </div>

        {/* Status Bar */}
        <div
          className={`shrink-0 px-3 py-1 border-t text-[10.5px] flex items-center justify-between ${
            isDark ? 'border-white/12 bg-[#181C23] text-slate-300' : 'border-black/15 bg-slate-100 text-slate-700'
          }`}
        >
          <span className="font-mono">
            {formatCodePoint(selected.ch)} · {selected.name}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{status}</span>
        </div>
      </div>
    </div>
  );
};
