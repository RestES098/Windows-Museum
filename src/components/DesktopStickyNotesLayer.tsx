/**
 * Phase 5C-1: Persistent Desktop Sticky Notes Layer + Sticky Notes Manager
 * - Pinned notes live directly on Desktop (above icons, below open windows: Z_LAYERS.gadgets + 1)
 * - Era-authentic skins:
 *   * Win 1.0–XP: Beveled #FFF6A0 classic memo pad
 *   * Win Vista/7: Iconic translucent curled-shadow Sticky Notes
 *   * Win 8/10: Crisp flat cards with slim top color bar
 *   * Win 11: Soft rounded Fluent 2 translucent notes supporting Charcoal Dark Mode
 * - Pointer drag-to-move (clamped inside viewport) + bottom-right corner resize handle
 * - Inline toolbar: +, 6 Color dots, B/I/U/Checklist, Export to VFS (.txt), Hide, Delete (confirm if non-empty)
 * - Sticky Notes Manager window toggled via `wes:open-sticky-notes`
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useRealismStore } from './realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  STICKY_COLOR_META,
  STICKY_COLOR_ORDER,
  STICKY_MANAGER_EVENT,
  createStickyNote,
  deleteStickyNote,
  exportStickyNoteToVfs,
  getLocalizedStarterNoteText,
  isStickyNotesForceShownForEra,
  markStickyNotesOpenedForEra,
  toggleStickyPin,
  updateStickyNote,
  useStickyNotes,
  type StickyNoteItem,
} from '../system/stickyNotesStore';

const SingleStickyNote: React.FC<{
  note: StickyNoteItem;
  era: string;
  isFa: boolean;
  gadgetsVisible: boolean;
}> = ({ note, era, isFa, gadgetsVisible }) => {
  const palette = STICKY_COLOR_META[note.color] ?? STICKY_COLOR_META.yellow;
  const [confirmDel, setConfirmDel] = useState(false);
  const [colorsOpen, setColorsOpen] = useState(false);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; mode: 'move' | 'resize'; ow: number; oh: number } | null>(null);
  const localized = getLocalizedStarterNoteText(note, isFa);
  const displayTitle = localized.title;
  const displayBody = localized.body;
  const noteDir: 'rtl' | 'ltr' = localized.isLocalizedStarter
    ? isFa ? 'rtl' : 'ltr'
    : /[\u0600-\u06FF]/.test(displayBody) ? 'rtl' : 'ltr';

  const isClassic = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const onMoveStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: note.x,
      oy: note.y,
      ow: note.w,
      oh: note.h,
      mode: 'move',
    };
    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const maxX = Math.max(0, window.innerWidth - note.w - 8);
      const maxY = Math.max(48, window.innerHeight - note.h - 48);
      const nx = Math.max(4, Math.min(maxX, d.ox + (ev.clientX - d.sx)));
      const ny = Math.max(44, Math.min(maxY, d.oy + (ev.clientY - d.sy)));
      updateStickyNote(note.id, { x: Math.round(nx), y: Math.round(ny) });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const onResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: note.x,
      oy: note.y,
      ow: note.w,
      oh: note.h,
      mode: 'resize',
    };
    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const nw = Math.max(185, Math.min(460, d.ow + (ev.clientX - d.sx)));
      const nh = Math.max(140, Math.min(420, d.oh + (ev.clientY - d.sy)));
      updateStickyNote(note.id, { w: Math.round(nw), h: Math.round(nh) });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const reserveGadgetsRight = (era === '7' || era === 'vista') && gadgetsVisible;
  const maxAllowedX = reserveGadgetsRight
    ? Math.max(205, vw - note.w - 250)
    : Math.max(4, vw - note.w - 8);
  const minAllowedX = vw >= 900 ? Math.min(205, maxAllowedX) : 4;
  const safeX = Math.max(minAllowedX, Math.min(note.x, maxAllowedX));
  const safeY = Math.max(44, Math.min(note.y, vh - note.h - 48));

  const lines = displayBody.split('\n');

  return (
    <div
      data-testid={`sticky-note-${note.id}`}
      dir={noteDir}
      style={{
        left: safeX,
        top: safeY,
        width: note.w,
        height: note.h,
        zIndex: Z_LAYERS.gadgets + 1,
        background: palette.bg,
        color: palette.fg,
        borderColor: palette.border,
        boxShadow: isAero
          ? '0 10px 22px rgba(0,0,0,0.28), 2px 6px 0 rgba(0,0,0,0.06)'
          : isWin11
            ? '0 12px 28px rgba(0,0,0,0.26)'
            : '3px 4px 10px rgba(0,0,0,0.22)',
      }}
      className={`fixed flex flex-col border text-xs select-none overflow-visible ${
        isWin11 ? 'rounded-xl backdrop-blur-md' : isClassic ? 'rounded-none border-2' : 'rounded-xs'
      }`}
    >
      {/* Top Drag Header Strip */}
      <div
        onPointerDown={onMoveStart}
        style={{ background: palette.bar }}
        className={`shrink-0 h-7 px-1.5 flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing ${
          isWin11 ? 'rounded-t-xl' : ''
        }`}
      >
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title={isFa ? 'یادداشت جدید' : 'New note'}
            onClick={() => createStickyNote({ color: note.color })}
            className="w-5 h-5 rounded hover:bg-black/15 flex items-center justify-center cursor-pointer"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 2v8M2 6h8" />
            </svg>
          </button>
          <button
            type="button"
            title={isFa ? 'رنگ یادداشت' : 'Note color'}
            onClick={() => setColorsOpen((v) => !v)}
            className="w-5 h-5 rounded hover:bg-black/15 flex items-center justify-center cursor-pointer"
          >
            <span className="w-2.5 h-2.5 rounded-full border border-black/30" style={{ background: palette.dot }} />
          </button>
        </div>

        <span className="text-[10px] font-bold opacity-70 truncate max-w-[90px]">{displayTitle}</span>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title={isFa ? 'مخفی کردن از دسکتاپ' : 'Hide from desktop'}
            onClick={() => toggleStickyPin(note.id)}
            className="w-5 h-5 rounded hover:bg-black/15 flex items-center justify-center cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 8h8" />
            </svg>
          </button>
          <button
            type="button"
            title={isFa ? 'حذف یادداشت' : 'Delete note'}
            onClick={() => {
              if (note.body.trim()) setConfirmDel((v) => !v);
              else deleteStickyNote(note.id);
            }}
            className="w-5 h-5 rounded hover:bg-rose-600 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.7">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      {/* Inline Color Picker */}
      {colorsOpen && (
        <div
          className="absolute top-7 start-1.5 z-30 flex items-center gap-1 p-1.5 rounded-lg bg-white/95 border border-black/15 shadow-lg"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {STICKY_COLOR_ORDER.map((c) => (
            <button
              key={c}
              type="button"
              title={isFa ? STICKY_COLOR_META[c].labelFa : STICKY_COLOR_META[c].labelEn}
              onClick={() => {
                updateStickyNote(note.id, { color: c });
                setColorsOpen(false);
              }}
              className={`w-4 h-4 rounded-full border cursor-pointer ${
                note.color === c ? 'ring-2 ring-sky-500 border-white' : 'border-black/30'
              }`}
              style={{ background: STICKY_COLOR_META[c].dot }}
            />
          ))}
        </div>
      )}

      {/* Inline Delete Confirmation */}
      {confirmDel && (
        <div className="shrink-0 px-2 py-1 bg-rose-600 text-white text-[10px] flex items-center justify-between gap-1">
          <span>{isFa ? 'حذف شود؟' : 'Delete note?'}</span>
          <div className="flex gap-1">
            <button type="button" onClick={() => deleteStickyNote(note.id)} className="px-1.5 py-0.5 bg-white text-rose-700 font-bold rounded cursor-pointer">
              {isFa ? 'بله' : 'Yes'}
            </button>
            <button type="button" onClick={() => setConfirmDel(false)} className="px-1.5 py-0.5 bg-black/20 rounded cursor-pointer">
              {isFa ? 'خیر' : 'No'}
            </button>
          </div>
        </div>
      )}

      {/* Note Body / Checklist */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 flex flex-col">
        {note.checklist ? (
          <div className="space-y-1 flex-1">
            {lines.map((ln, idx) => {
              const checked = /^\[x\]/i.test(ln.trim());
              const clean = ln.replace(/^\[(x|\s)\]\s*/i, '');
              return (
                <label key={idx} className="flex items-start gap-1.5 cursor-pointer text-[11.5px]">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const nextLines = [...lines];
                      nextLines[idx] = `${checked ? '[ ]' : '[x]'} ${clean}`;
                      updateStickyNote(note.id, { body: nextLines.join('\n') });
                    }}
                    className="mt-0.5 shrink-0"
                  />
                  <span
                    className={`break-words leading-snug ${checked ? 'line-through opacity-55' : ''}`}
                    style={{
                      fontWeight: note.bold ? 700 : 400,
                      fontStyle: note.italic ? 'italic' : 'normal',
                      textDecoration: checked ? 'line-through' : note.underline ? 'underline' : 'none',
                    }}
                  >
                    {clean}
                  </span>
                </label>
              );
            })}
            <button
              type="button"
              onClick={() => updateStickyNote(note.id, { body: `${displayBody}\n[ ] ` })}
              className="text-[10px] font-semibold opacity-70 hover:opacity-100 underline cursor-pointer pt-1"
            >
              + {isFa ? 'افزودن مورد' : 'Add item'}
            </button>
          </div>
        ) : (
          <textarea
            value={displayBody}
            onChange={(e) => updateStickyNote(note.id, { body: e.target.value })}
            placeholder={isFa ? 'یادداشت بنویسید...' : 'Take a note...'}
            className="flex-1 w-full bg-transparent outline-none resize-none text-[11.5px] leading-relaxed select-text"
            style={{
              fontWeight: note.bold ? 700 : 400,
              fontStyle: note.italic ? 'italic' : 'normal',
              textDecoration: note.underline ? 'underline' : 'none',
              fontFamily: noteDir === 'rtl' ? 'Vazirmatn, Tahoma, sans-serif' : 'Segoe UI, Tahoma, sans-serif',
            }}
          />
        )}
      </div>

      {/* Bottom Formatting & Export Strip */}
      <div className="shrink-0 px-1.5 py-1 border-t border-black/10 flex items-center justify-between gap-1 text-[10px] relative">
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={() => updateStickyNote(note.id, { bold: !note.bold })} className={`w-5 h-5 rounded font-bold cursor-pointer ${note.bold ? 'bg-black/20' : 'hover:bg-black/10'}`} title="Bold">B</button>
          <button type="button" onClick={() => updateStickyNote(note.id, { italic: !note.italic })} className={`w-5 h-5 rounded italic cursor-pointer ${note.italic ? 'bg-black/20' : 'hover:bg-black/10'}`} title="Italic">I</button>
          <button type="button" onClick={() => updateStickyNote(note.id, { underline: !note.underline })} className={`w-5 h-5 rounded underline cursor-pointer ${note.underline ? 'bg-black/20' : 'hover:bg-black/10'}`} title="Underline">U</button>
          <button
            type="button"
            onClick={() => updateStickyNote(note.id, { checklist: !note.checklist })}
            className={`px-1 h-5 rounded cursor-pointer flex items-center ${note.checklist ? 'bg-black/20' : 'hover:bg-black/10'}`}
            title={isFa ? 'حالت چک‌لیست' : 'Checklist'}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="1.5" y="1.5" width="9" height="9" rx="1.5" />
              <path d="M3.5 6l1.7 1.7 3.3-3.5" />
            </svg>
          </button>
        </div>

        <button
          type="button"
          onClick={() => exportStickyNoteToVfs(note.id, isFa)}
          title={isFa ? 'ذخیره به فایل .txt در دسکتاپ' : 'Export to C:\\Desktop (.txt)'}
          className="px-1.5 h-5 rounded hover:bg-black/12 text-[9.5px] font-semibold cursor-pointer me-3"
        >
          .txt
        </button>

        {/* Bottom-right corner resize grip */}
        <div
          onPointerDown={onResizeStart}
          className="w-3.5 h-3.5 absolute bottom-0 end-0 cursor-nwse-resize opacity-45 hover:opacity-90 flex items-end justify-end p-0.5"
          title="Resize"
        >
          <svg width="8" height="8" viewBox="0 0 8 8" stroke="currentColor" strokeWidth="1.2">
            <path d="M7 2L2 7M7 5L5 7" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export const DesktopStickyNotesLayer: React.FC<{ hidden?: boolean }> = ({ hidden = false }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const isFa = lang === 'fa';
  const notes = useStickyNotes();

  const [managerOpen, setManagerOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onOpen = () => {
      markStickyNotesOpenedForEra(useSystem.getState().era);
      setManagerOpen(true);
    };
    window.addEventListener(STICKY_MANAGER_EVENT, onOpen);
    return () => window.removeEventListener(STICKY_MANAGER_EVENT, onOpen);
  }, []);

  const isAutoShowEra = era === '7' || era === '8' || era === '10' || era === '11';
  const shouldShowDesktopNotes = isAutoShowEra || isStickyNotesForceShownForEra(era);
  if (!shouldShowDesktopNotes && !managerOpen) return null;

  const pinned = notes.filter((n) => n.pinnedOnDesktop);
  const filtered = notes.filter((n) => {
    const loc = getLocalizedStarterNoteText(n, isFa);
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return loc.title.toLowerCase().includes(q) || loc.body.toLowerCase().includes(q);
  });

  return (
    <>
      {!hidden &&
        shouldShowDesktopNotes &&
        pinned.map((note) => (
          <SingleStickyNote
            key={note.id}
            note={note}
            era={era}
            isFa={isFa}
            gadgetsVisible={gadgetsVisible}
          />
        ))}

      {/* Sticky Notes Manager Window */}
      {managerOpen && (
        <div
          data-testid="sticky-notes-manager"
          className="fixed inset-0 bg-black/40 flex items-center justify-center p-3"
          style={{ zIndex: Z_LAYERS.flyout + 10 }}
          onPointerDown={() => setManagerOpen(false)}
        >
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-[380px] max-w-[94vw] max-h-[82dvh] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-[#1D2026] text-slate-100 text-xs"
          >
            <div className="shrink-0 px-3.5 py-2.5 bg-[#15181E] border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <span className="w-3 h-3 rounded-xs bg-[#F5DF4D] inline-block" />
                <span>{isFa ? 'مدیریت یادداشت‌های چسبان' : 'Sticky Notes Manager'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => createStickyNote({ pinnedOnDesktop: true })}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[10.5px] hover:bg-amber-300 cursor-pointer"
                >
                  + {isFa ? 'جدید' : 'New'}
                </button>
                <button
                  type="button"
                  onClick={() => setManagerOpen(false)}
                  className="w-6 h-6 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                >
                  <svg width="11" height="11" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.7">
                    <path d="M2 2l6 6M8 2L2 8" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="shrink-0 p-2.5 border-b border-white/10">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isFa ? 'جستجو در یادداشت‌ها...' : 'Search sticky notes...'}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs outline-none select-text"
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
              {filtered.length === 0 ? (
                <div className="text-center text-slate-400 py-8">
                  {isFa ? 'یادداشتی یافت نشد.' : 'No sticky notes found.'}
                </div>
              ) : (
                filtered.map((n) => {
                  const pal = STICKY_COLOR_META[n.color] ?? STICKY_COLOR_META.yellow;
                  const loc = getLocalizedStarterNoteText(n, isFa);
                  return (
                    <div
                      key={n.id}
                      style={{ background: pal.bg, color: pal.fg, borderColor: pal.border }}
                      className="p-2.5 rounded-xl border space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[11px] truncate">{loc.title}</span>
                        <div className="flex items-center gap-1 shrink-0 text-[10px]">
                          <button
                            type="button"
                            onClick={() => toggleStickyPin(n.id)}
                            className="px-2 py-0.5 rounded bg-black/15 hover:bg-black/25 font-semibold cursor-pointer"
                          >
                            {n.pinnedOnDesktop ? (isFa ? 'مخفی' : 'Hide') : (isFa ? 'نمایش' : 'Show')}
                          </button>
                          <button
                            type="button"
                            onClick={() => exportStickyNoteToVfs(n.id, isFa)}
                            className="px-1.5 py-0.5 rounded bg-black/15 hover:bg-black/25 font-semibold cursor-pointer"
                          >
                            .txt
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStickyNote(n.id)}
                            className="px-1.5 py-0.5 rounded bg-rose-600/85 text-white font-semibold cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                      <p className="text-[10.5px] opacity-85 line-clamp-2 whitespace-pre-wrap">{loc.body || '(Empty)'}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
