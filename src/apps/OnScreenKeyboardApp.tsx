/**
 * Phase 5G-2D: Live Clickable `On-Screen Keyboard` (`osk.exe`)
 * - Floating draggable window using `useWindowDragResize` + `claimTopZIndex()`.
 * - Tracks the last-focused `<input>`, `<textarea>`, or `[contenteditable]` across the OS.
 * - `onMouseDown={(e) => e.preventDefault()}` prevents buttons from stealing target focus!
 * - Injects real characters via native prototype value setter + `input` event so React
 *   controlled inputs (`Notepad`, `WordPad`, `Terminal`, `Run`, `Messenger`) update live!
 * - Full `EN | FA` Persian layout toggle, `Shift`, `Caps Lock`, `Backspace`, `Enter`, `Space`, `Tab`, `Arrows`.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { playArcadeSfx } from '../system/arcadeScoresStore';
import { useWindowDragResize } from '../system/windowStackStore';

export const OSK_OPEN_EVENT = 'wes:open-osk';

export function openOnScreenKeyboard(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OSK_OPEN_EVENT));
}

const EN_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

const FA_ROWS = [
  ['۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '۰', '-', '='],
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'چ'],
  ['ش', 'س', 'ی', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ک', 'گ'],
  ['ظ', 'ط', 'ز', 'ر', 'ذ', 'د', 'پ', 'و', 'ژ', '.'],
];

function injectText(target: HTMLElement | null, text: string, special?: 'bksp' | 'enter' | 'tab'): void {
  if (!target) return;
  try {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      const start = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      let nextVal = target.value;
      let nextCaret = start;

      if (special === 'bksp') {
        if (start !== end) {
          nextVal = nextVal.slice(0, start) + nextVal.slice(end);
          nextCaret = start;
        } else if (start > 0) {
          nextVal = nextVal.slice(0, start - 1) + nextVal.slice(end);
          nextCaret = start - 1;
        }
      } else if (special === 'enter') {
        if (target instanceof HTMLTextAreaElement) {
          nextVal = nextVal.slice(0, start) + '\n' + nextVal.slice(end);
          nextCaret = start + 1;
        } else {
          target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          return;
        }
      } else if (special === 'tab') {
        nextVal = nextVal.slice(0, start) + '  ' + nextVal.slice(end);
        nextCaret = start + 2;
      } else {
        nextVal = nextVal.slice(0, start) + text + nextVal.slice(end);
        nextCaret = start + text.length;
      }

      const proto = target instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(target, nextVal);
      else target.value = nextVal;
      target.setSelectionRange(nextCaret, nextCaret);
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (target.isContentEditable) {
      target.focus();
      if (special === 'bksp') document.execCommand('delete');
      else if (special === 'enter') document.execCommand('insertLineBreak');
      else document.execCommand('insertText', false, special === 'tab' ? '  ' : text);
    }
  } catch {
    /* ignore target errors */
  }
}

export const OnScreenKeyboardApp: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [layout, setLayout] = useState<'en' | 'fa'>('en');
  const [shift, setShift] = useState(false);
  const [caps, setCaps] = useState(false);
  const lastTargetRef = useRef<HTMLElement | null>(null);
  const oskRootRef = useRef<HTMLDivElement | null>(null);

  const win = useWindowDragResize({
    open,
    defaultWidth: 624,
    defaultHeight: 248,
    minWidth: 400,
    minHeight: 210,
  });

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(OSK_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OSK_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || oskRootRef.current?.contains(t)) return;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t.isContentEditable) {
        lastTargetRef.current = t;
      }
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);

  if (!open) return null;

  const rows = layout === 'en' ? EN_ROWS : FA_ROWS;
  const press = (ch: string, special?: 'bksp' | 'enter' | 'tab') => {
    playArcadeSfx('click');
    const out = layout === 'en' && (shift !== caps) ? ch.toUpperCase() : ch;
    injectText(lastTargetRef.current, out, special);
    if (shift) setShift(false);
  };

  return (
    <div
      ref={oskRootRef}
      data-testid="osk-app"
      style={{ ...win.windowStyle, height: 'auto' }}
      onPointerDown={win.bringToFront}
      onMouseDown={(e) => e.preventDefault()}
      className="bg-[#1E293B]/96 backdrop-blur-xl text-white border border-slate-400/50 rounded-xl shadow-2xl overflow-hidden select-none text-[11px]"
    >
      <div
        onPointerDown={win.startDrag}
        className="h-7 px-3 flex items-center justify-between bg-[#0F172A] border-b border-white/15 cursor-move"
      >
        <span className="font-bold">On-Screen Keyboard (osk.exe)</span>
        <div className="flex items-center gap-1.5" data-no-drag="true">
          <button
            type="button"
            onClick={() => setLayout((l) => (l === 'en' ? 'fa' : 'en'))}
            className="px-2 py-0.5 rounded bg-sky-600 text-white font-bold text-[10px] cursor-pointer"
          >
            {layout === 'en' ? 'EN -> FA' : 'FA -> EN'}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close On-Screen Keyboard"
            className="w-6 h-5 rounded hover:bg-red-600 flex items-center justify-center cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      <div className="p-2 space-y-1">
        {rows.map((row, rIdx) => (
          <div key={rIdx} className="flex items-center justify-center gap-1">
            {rIdx === 1 && (
              <button
                type="button"
                onClick={() => press('', 'tab')}
                className="px-2.5 h-8 rounded bg-slate-700 hover:bg-slate-600 font-semibold cursor-pointer text-[10px]"
              >
                Tab
              </button>
            )}
            {rIdx === 2 && (
              <button
                type="button"
                onClick={() => setCaps((v) => !v)}
                className={`px-2.5 h-8 rounded font-semibold cursor-pointer text-[10px] ${caps ? 'bg-sky-500 text-white' : 'bg-slate-700 hover:bg-slate-600'}`}
              >
                Caps
              </button>
            )}
            {rIdx === 3 && (
              <button
                type="button"
                onClick={() => setShift((v) => !v)}
                className={`px-3 h-8 rounded font-semibold cursor-pointer text-[10px] ${shift ? 'bg-sky-500 text-white' : 'bg-slate-700 hover:bg-slate-600'}`}
              >
                Shift
              </button>
            )}
            {row.map((k) => {
              const display = layout === 'en' && shift !== caps ? k.toUpperCase() : k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => press(k)}
                  className="min-w-[34px] flex-1 h-8 rounded bg-slate-800 hover:bg-slate-600 active:bg-sky-500 border border-white/15 font-mono font-bold cursor-pointer"
                >
                  {display}
                </button>
              );
            })}
            {rIdx === 0 && (
              <button
                type="button"
                onClick={() => press('', 'bksp')}
                className="px-2.5 h-8 rounded bg-rose-700 hover:bg-rose-600 font-semibold cursor-pointer text-[10px]"
              >
                Bksp
              </button>
            )}
            {rIdx === 2 && (
              <button
                type="button"
                onClick={() => press('', 'enter')}
                className="px-3 h-8 rounded bg-emerald-700 hover:bg-emerald-600 font-semibold cursor-pointer text-[10px]"
              >
                Enter
              </button>
            )}
          </div>
        ))}

        <div className="flex items-center justify-center gap-1 pt-0.5">
          <button
            type="button"
            onClick={() => setLayout((l) => (l === 'en' ? 'fa' : 'en'))}
            className="px-3 h-8 rounded bg-slate-700 hover:bg-slate-600 font-semibold cursor-pointer text-[10px]"
          >
            {layout.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => press(' ')}
            className="flex-1 max-w-[320px] h-8 rounded bg-slate-800 hover:bg-slate-600 active:bg-sky-500 border border-white/15 font-semibold cursor-pointer text-[10px]"
          >
            Space
          </button>
          <button
            type="button"
            onClick={() => {
              const el = lastTargetRef.current;
              if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
                const pos = Math.max(0, (el.selectionStart ?? 0) - 1);
                el.setSelectionRange(pos, pos);
              }
            }}
            className="px-2.5 h-8 rounded bg-slate-700 hover:bg-slate-600 font-mono cursor-pointer"
            title="Left"
          >
            &lt;
          </button>
          <button
            type="button"
            onClick={() => {
              const el = lastTargetRef.current;
              if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
                const pos = Math.min(el.value.length, (el.selectionStart ?? 0) + 1);
                el.setSelectionRange(pos, pos);
              }
            }}
            className="px-2.5 h-8 rounded bg-slate-700 hover:bg-slate-600 font-mono cursor-pointer"
            title="Right"
          >
            &gt;
          </button>
        </div>
      </div>
    </div>
  );
};
