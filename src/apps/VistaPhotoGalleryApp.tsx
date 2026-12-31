/**
 * Phase 5H-Final: Windows Vista `Windows Photo Gallery`
 * - Glossy Emerald-Obsidian Aero Glass organizer scanning ALL real image nodes in Shared VFS
 *   (excluding Recycle Bin): `C:\Pictures`, `E:\` posters, Paint art, Snips, Yahoo Doodles & uploads.
 * - Live Thumbnail Size slider, Search, 5-Star Rating filter & inline rating widget,
 *   Custom Tagging persisted in `localStorage` (`win_sim_photo_meta_v1`),
 *   and 1-click `Set as Desktop Wallpaper`.
 * - REAL Live `Fix` Non-Destructive Canvas Image Editor:
 *   Exposure, Contrast, Color Temperature, Tint, Saturation, Sepia/B&W, Auto Adjust, Rotate 90°,
 *   saving actual edited `.PNG` straight back into `C:\Pictures` in Shared VFS!
 * - Fullscreen Ken Burns Pan-and-Fade Slideshow (`Esc`, `Play/Pause`, `Prev`, `Next`).
 * - Zero Unicode emojis, zero raw URLs, unified z-stack, cancels timers on unmount.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRealismStore } from '../components/realismStore';
import { VFS_IDS, useVFS } from '../kernel/vfs';
import { Z_LAYERS } from '../kernel/zLayers';
import { emitOsNotification } from '../system/EraNotificationToast';
import { createFile, isImageNode, setCustomWallpaperDataUrl } from '../system/vfsStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';

export const PHOTO_GALLERY_OPEN_EVENT = 'wes:open-photo-gallery';

export function openPhotoGallery(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PHOTO_GALLERY_OPEN_EVENT));
}

interface PhotoMeta {
  rating: number;
  tags: string[];
}

interface FixParams {
  exposure: number; // -50..50
  contrast: number; // -50..50
  temp: number; // -50..50
  tint: number; // -50..50
  saturation: number; // -100..100
  effect: 'none' | 'sepia' | 'bw';
  rotate: 0 | 90 | 180 | 270;
}

const DEFAULT_FIX: FixParams = {
  exposure: 0,
  contrast: 0,
  temp: 0,
  tint: 0,
  saturation: 0,
  effect: 'none',
  rotate: 0,
};

const PHOTO_META_KEY = 'win_sim_photo_meta_v1';

function loadPhotoMeta(): Record<string, PhotoMeta> {
  try {
    const raw = localStorage.getItem(PHOTO_META_KEY);
    if (raw) return JSON.parse(raw) as Record<string, PhotoMeta>;
  } catch {
    /* ignore */
  }
  return {};
}

const StarRow: React.FC<{ value: number; onChange: (v: number) => void; size?: number }> = ({
  value,
  onChange,
  size = 13,
}) => (
  <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onChange(value === n ? 0 : n)}
        aria-label={`Rate ${n} stars`}
        className="cursor-pointer leading-none"
      >
        <svg width={size} height={size} viewBox="0 0 16 16" fill={n <= value ? '#FACC15' : 'none'} stroke="#FACC15" strokeWidth="1.2">
          <polygon points="8,1.5 10,5.8 14.7,6.3 11.2,9.4 12.2,14 8,11.6 3.8,14 4.8,9.4 1.3,6.3 6,5.8" />
        </svg>
      </button>
    ))}
  </div>
);

export const VistaPhotoGalleryApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const nodes = useVFS((s) => s.nodes);

  const [open, setOpen] = useState(false);
  const [meta, setMeta] = useState<Record<string, PhotoMeta>>(() => loadPhotoMeta());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [thumbSize, setThumbSize] = useState(144);
  const [minStars, setMinStars] = useState(0);
  const [activeTag, setActiveTag] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [newTagText, setNewTagText] = useState('');
  const [fixOpen, setFixOpen] = useState(false);
  const [fix, setFix] = useState<FixParams>(DEFAULT_FIX);
  const [slideOpen, setSlideOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [slidePlaying, setSlidePlaying] = useState(true);
  const [status, setStatus] = useState('');

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const win = useWindowDragResize({
    open,
    defaultWidth: 920,
    defaultHeight: 620,
    minWidth: 480,
    minHeight: 400,
  });

  useEffect(() => {
    try {
      localStorage.setItem(PHOTO_META_KEY, JSON.stringify(meta));
    } catch {
      /* ignore */
    }
  }, [meta]);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(PHOTO_GALLERY_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(PHOTO_GALLERY_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  const allImages = useMemo(
    () =>
      Object.values(nodes).filter(
        (n) =>
          isImageNode(n) &&
          n.parentId !== VFS_IDS.recycle &&
          typeof n.content === 'string' &&
          n.content.startsWith('data:image/'),
      ),
    [nodes],
  );

  const allTags = useMemo(() => {
    const set = new Set<string>(['Landscape', 'Retro Art', 'Screenshots']);
    Object.values(meta).forEach((m) => m.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [meta]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allImages.filter((n) => {
      const m = meta[n.id] ?? { rating: 0, tags: [] };
      if (m.rating < minStars) return false;
      if (activeTag !== 'all' && !m.tags.includes(activeTag)) return false;
      if (q && !n.name.toLowerCase().includes(q) && !m.tags.some((t) => t.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [allImages, meta, minStars, activeTag, search]);

  const selectedImg = filtered.find((n) => n.id === selectedId) ?? allImages.find((n) => n.id === selectedId) ?? filtered[0] ?? null;

  const setPhotoRating = (id: string, rating: number) => {
    setMeta((prev) => ({
      ...prev,
      [id]: { rating, tags: prev[id]?.tags ?? [] },
    }));
  };

  const addTagToPhoto = (id: string, tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    setMeta((prev) => {
      const cur = prev[id] ?? { rating: 0, tags: [] };
      if (cur.tags.includes(clean)) return prev;
      return { ...prev, [id]: { ...cur, tags: [...cur.tags, clean] } };
    });
    setNewTagText('');
  };

  // Render live Canvas Fix preview
  useEffect(() => {
    if (!open || !fixOpen || !selectedImg || !selectedImg.content) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      const rotated = fix.rotate === 90 || fix.rotate === 270;
      const maxW = 540;
      const maxH = 380;
      const srcW = rotated ? img.height : img.width;
      const srcH = rotated ? img.width : img.height;
      const scale = Math.min(1, maxW / Math.max(1, srcW), maxH / Math.max(1, srcH));
      canvas.width = Math.max(1, Math.round(srcW * scale));
      canvas.height = Math.max(1, Math.round(srcH * scale));

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bright = 100 + fix.exposure * 1.4;
      const contrast = 100 + fix.contrast * 1.4;
      const sat = Math.max(0, 100 + fix.saturation);
      const parts = [
        `brightness(${bright}%)`,
        `contrast(${contrast}%)`,
        `saturate(${fix.effect === 'bw' ? 0 : sat}%)`,
      ];
      if (fix.effect === 'sepia') parts.push('sepia(85%)');
      if (fix.tint !== 0) parts.push(`hue-rotate(${Math.round(fix.tint * 1.6)}deg)`);
      ctx.filter = parts.join(' ');
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((fix.rotate * Math.PI) / 180);
      const drawW = rotated ? canvas.height : canvas.width;
      const drawH = rotated ? canvas.width : canvas.height;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Temperature tint wash
      if (fix.temp !== 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle =
          fix.temp > 0
            ? `rgba(255,165,60,${Math.min(0.45, fix.temp / 110)})`
            : `rgba(80,170,255,${Math.min(0.45, -fix.temp / 110)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    };
    img.src = selectedImg.content;
  }, [open, fixOpen, selectedImg, fix]);

  // Ken Burns slideshow auto-advance
  useEffect(() => {
    if (!slideOpen || !slidePlaying || filtered.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % filtered.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [slideOpen, slidePlaying, filtered.length]);

  useEffect(() => {
    if (!slideOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSlideOpen(false);
      else if (e.key === 'ArrowRight') setSlideIdx((i) => (i + 1) % Math.max(1, filtered.length));
      else if (e.key === 'ArrowLeft') setSlideIdx((i) => (i - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length));
      else if (e.key === ' ') {
        e.preventDefault();
        setSlidePlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slideOpen, filtered.length]);

  const saveEditedPng = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !selectedImg) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const base = selectedImg.name.replace(/\.(png|jpg|jpeg|svg|bmp|webp)$/i, '');
      const name = `${base}_fixed_${Date.now().toString().slice(-4)}.png`;
      const created = createFile(VFS_IDS.pictures, name, dataUrl, 'image');
      if (created) {
        setStatus(isFa ? `کپی PNG ذخیره شد: C:\\Pictures\\${name}` : `Saved C:\\Pictures\\${name}`);
        emitOsNotification({
          title: isFa ? 'تصویر ویرایش‌شده ذخیره شد' : 'Edited Photo Saved',
          body: `C:\\Pictures\\${name}`,
          appName: 'Windows Photo Gallery',
          iconKind: 'system',
        });
      }
    } catch {
      setStatus(isFa ? 'خطا در خروجی گرفتن PNG.' : 'Unable to export edited PNG.');
    }
  };

  if (!open) return null;

  const slideImg = filtered[slideIdx % Math.max(1, filtered.length)];

  return (
    <>
      <div
        data-testid="photo-gallery-app"
        style={win.windowStyle}
        onPointerDown={win.bringToFront}
        dir={isFa ? 'rtl' : 'ltr'}
        className="flex flex-col overflow-hidden shadow-2xl border border-teal-300/50 rounded-lg bg-[#0C2126]/95 text-slate-100 backdrop-blur-md select-none text-xs"
      >
        {/* Vista Aero Titlebar */}
        <div
          onPointerDown={win.startDrag}
          onDoubleClick={win.toggleMaximize}
          className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 cursor-move font-semibold"
          style={{ background: 'linear-gradient(180deg, #1E5A5E 0%, #0E3136 100%)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="3" width="20" height="18" rx="3" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1.5" />
              <circle cx="8" cy="9" r="2.2" fill="#FDE047" />
              <path d="M4 18l5-6 4 4 3-3 4 5H4Z" fill="#15803D" />
            </svg>
            <span className="truncate">{isFa ? 'گالری عکس ویندوز ویستا (Windows Photo Gallery)' : 'Windows Photo Gallery'}</span>
          </div>
          <div className="flex items-center gap-1.5" data-no-drag="true">
            <button
              type="button"
              disabled={!selectedImg}
              onClick={() => {
                setFix(DEFAULT_FIX);
                setFixOpen((v) => !v);
              }}
              className={`px-2.5 py-0.5 rounded cursor-pointer font-semibold ${fixOpen ? 'bg-amber-400 text-slate-950' : 'bg-white/15 hover:bg-white/25'}`}
            >
              {isFa ? 'ویرایش (Fix)' : 'Fix'}
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => {
                setSlideIdx(0);
                setSlidePlaying(true);
                setSlideOpen(true);
              }}
              className="px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 font-semibold cursor-pointer disabled:opacity-40"
            >
              {isFa ? 'اسلایدشو' : 'Slide Show'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Photo Gallery"
              className="ms-1 w-6 h-5 flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
                <path d="M2 2l6 6M8 2L2 8" />
              </svg>
            </button>
          </div>
        </div>

        {/* Vista Search & Toolbar */}
        <div className="px-3 py-1.5 bg-[#102C32] border-b border-white/12 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'جستجوی عکس یا تگ...' : 'Search photos or tags...'}
              className="px-2 py-0.5 rounded bg-[#08171B] border border-teal-300/35 text-white outline-none w-40"
            />
            <select
              value={String(minStars)}
              onChange={(e) => setMinStars(Number(e.target.value))}
              className="px-2 py-0.5 rounded bg-[#08171B] border border-teal-300/35 text-white outline-none"
            >
              <option value="0">{isFa ? 'همه امتیازها' : 'All Ratings'}</option>
              {[1, 2, 3, 4, 5].map((s) => (
                <option key={s} value={String(s)}>{s}+ Stars</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span>{isFa ? 'اندازه:' : 'Size:'}</span>
            <input
              type="range"
              min={96}
              max={220}
              value={thumbSize}
              onChange={(e) => setThumbSize(Number(e.target.value))}
              className="w-24 accent-teal-400"
            />
            <button
              type="button"
              disabled={!selectedImg}
              onClick={() => {
                if (selectedImg?.content) {
                  setCustomWallpaperDataUrl(selectedImg.content);
                  setStatus(isFa ? 'به‌عنوان پس‌زمینه دسکتاپ اعمال شد!' : 'Set as Desktop Wallpaper!');
                  emitOsNotification({
                    title: isFa ? 'پس‌زمینه دسکتاپ تغییر کرد' : 'Desktop Wallpaper Updated',
                    body: selectedImg.name,
                    appName: 'Windows Photo Gallery',
                    iconKind: 'system',
                  });
                }
              }}
              className="px-2.5 py-0.5 rounded bg-sky-700 hover:bg-sky-600 cursor-pointer disabled:opacity-40"
            >
              {isFa ? 'اعمال به‌عنوان والپیپر' : 'Set as Wallpaper'}
            </button>
          </div>
        </div>

        {/* Main Split */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Tags Sidebar */}
          <aside className="w-40 shrink-0 bg-[#0A1B1F] border-e border-white/10 p-2.5 space-y-1.5 overflow-y-auto">
            <div className="text-[10.5px] font-bold text-teal-300">{isFa ? 'برچسب‌ها (Tags)' : 'Tags'}</div>
            <button
              type="button"
              onClick={() => setActiveTag('all')}
              className={`w-full px-2 py-1 rounded text-start cursor-pointer ${activeTag === 'all' ? 'bg-teal-600 text-white font-semibold' : 'hover:bg-white/10'}`}
            >
              {isFa ? 'همه عکس‌ها' : 'All Pictures'} ({allImages.length})
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTag(t)}
                className={`w-full px-2 py-1 rounded text-start truncate cursor-pointer ${activeTag === t ? 'bg-teal-600 text-white font-semibold' : 'hover:bg-white/10'}`}
              >
                {t}
              </button>
            ))}

            {selectedImg && (
              <div className="pt-3 border-t border-white/10 space-y-1.5">
                <div className="text-[10px] text-teal-200/80 font-semibold truncate">{selectedImg.name}</div>
                <StarRow
                  value={meta[selectedImg.id]?.rating ?? 0}
                  onChange={(r) => setPhotoRating(selectedImg.id, r)}
                />
                <div className="flex gap-1">
                  <input
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    placeholder={isFa ? 'تگ جدید...' : 'Add tag...'}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addTagToPhoto(selectedImg.id, newTagText);
                    }}
                    className="min-w-0 flex-1 px-1.5 py-0.5 rounded bg-[#051013] border border-white/20 text-[10px] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addTagToPhoto(selectedImg.id, newTagText)}
                    className="px-1.5 rounded bg-teal-600 text-white cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* Gallery Grid OR Live Fix Editor */}
          {fixOpen && selectedImg ? (
            <div className="flex-1 min-w-0 flex flex-col sm:flex-row overflow-hidden">
              <div className="flex-1 bg-[#050C0E] flex items-center justify-center p-4 overflow-auto">
                <canvas ref={previewCanvasRef} className="max-w-full max-h-full rounded shadow-2xl border border-white/15" />
              </div>
              <div className="w-full sm:w-64 shrink-0 bg-[#0E2429] border-s border-white/12 p-3 space-y-2.5 overflow-y-auto text-[11px]">
                <div className="font-bold text-amber-300">{isFa ? 'ویرایشگر زنده Fix' : 'Live Fix Editor'}</div>
                {([
                  ['exposure', isFa ? 'نوردهی' : 'Exposure', -50, 50],
                  ['contrast', isFa ? 'کنتراست' : 'Contrast', -50, 50],
                  ['temp', isFa ? 'دمای رنگ' : 'Color Temp', -50, 50],
                  ['tint', isFa ? 'ته رنگ' : 'Tint', -50, 50],
                  ['saturation', isFa ? 'اشباع رنگ' : 'Saturation', -100, 100],
                ] as const).map(([key, label, min, max]) => (
                  <label key={key} className="block space-y-0.5">
                    <div className="flex justify-between">
                      <span>{label}</span>
                      <span className="font-mono">{fix[key]}</span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={fix[key]}
                      onChange={(e) => setFix((f) => ({ ...f, [key]: Number(e.target.value) }))}
                      className="w-full accent-teal-400"
                    />
                  </label>
                ))}

                <div className="flex gap-1">
                  {(['none', 'sepia', 'bw'] as const).map((eff) => (
                    <button
                      key={eff}
                      type="button"
                      onClick={() => setFix((f) => ({ ...f, effect: eff }))}
                      className={`flex-1 py-1 rounded border cursor-pointer ${fix.effect === eff ? 'bg-teal-500 text-slate-950 font-bold border-white' : 'bg-white/10 border-white/15'}`}
                    >
                      {eff === 'none' ? 'Color' : eff === 'sepia' ? 'Sepia' : 'B&W'}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFix((f) => ({ ...f, exposure: 10, contrast: 14, saturation: 18, temp: 6 }))}
                    className="py-1 rounded bg-sky-700 hover:bg-sky-600 cursor-pointer font-semibold"
                  >
                    {isFa ? 'تنظیم خودکار' : 'Auto Adjust'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFix((f) => ({ ...f, rotate: ((f.rotate + 90) % 360) as FixParams['rotate'] }))}
                    className="py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                  >
                    {isFa ? 'چرخش ۹۰°' : 'Rotate 90'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFix(DEFAULT_FIX)}
                    className="py-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    {isFa ? 'بازنشانی' : 'Reset'}
                  </button>
                  <button
                    type="button"
                    onClick={saveEditedPng}
                    className="py-1 rounded bg-emerald-500 text-slate-950 font-bold cursor-pointer"
                  >
                    {isFa ? 'ذخیره PNG' : 'Save Copy (.PNG)'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-w-0 overflow-y-auto p-3">
              {filtered.length === 0 ? (
                <div className="p-8 text-center text-teal-100/70">
                  {isFa ? 'تصویری یافت نشد. با Paint یا Snipping Tool عکس بسازید!' : 'No images match this filter. Create art in Paint or Snipping Tool!'}
                </div>
              ) : (
                <div
                  className="grid gap-3"
                  style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${thumbSize}px, 1fr))` }}
                >
                  {filtered.map((img) => {
                    const isSel = selectedImg?.id === img.id;
                    const rating = meta[img.id]?.rating ?? 0;
                    return (
                      <div
                        key={img.id}
                        onClick={() => setSelectedId(img.id)}
                        onDoubleClick={() => {
                          setSelectedId(img.id);
                          setFix(DEFAULT_FIX);
                          setFixOpen(true);
                        }}
                        className={`rounded-lg overflow-hidden border p-1.5 cursor-pointer transition-all flex flex-col gap-1 ${
                          isSel ? 'bg-teal-500/30 border-teal-300 ring-2 ring-teal-300/60' : 'bg-white/5 border-white/12 hover:bg-white/12'
                        }`}
                      >
                        <div className="aspect-[4/3] rounded overflow-hidden bg-black/40">
                          <img src={img.content} alt={img.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="text-[10.5px] font-semibold truncate">{img.name}</div>
                        <StarRow value={rating} onChange={(r) => setPhotoRating(img.id, r)} size={11} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="px-3 py-1 pe-6 bg-[#081518] border-t border-white/10 flex items-center justify-between text-[10.5px]">
          <span>{filtered.length} {isFa ? 'تصویر' : 'item(s)'}</span>
          <span className="text-emerald-300 font-semibold truncate">{status}</span>
        </div>

        {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light />}
      </div>

      {/* Fullscreen Ken Burns Slideshow */}
      {slideOpen && slideImg && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden select-none"
          style={{ zIndex: Z_LAYERS.screensaver - 5 }}
        >
          <img
            key={slideImg.id}
            src={slideImg.content}
            alt={slideImg.name}
            className="w-full h-full object-contain transition-transform duration-[3600ms] ease-linear"
            style={{
              transform: slidePlaying ? 'scale(1.08) translate(1%, -1%)' : 'scale(1)',
            }}
          />
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-black/65 border border-white/25 backdrop-blur-md text-white text-xs">
            <button type="button" onClick={() => setSlideIdx((i) => (i - 1 + filtered.length) % filtered.length)} className="px-2 py-1 hover:bg-white/20 rounded cursor-pointer">
              Prev
            </button>
            <button type="button" onClick={() => setSlidePlaying((p) => !p)} className="px-3 py-1 bg-teal-600 hover:bg-teal-500 rounded font-bold cursor-pointer">
              {slidePlaying ? 'Pause' : 'Play'}
            </button>
            <button type="button" onClick={() => setSlideIdx((i) => (i + 1) % filtered.length)} className="px-2 py-1 hover:bg-white/20 rounded cursor-pointer">
              Next
            </button>
            <span className="px-2 font-mono opacity-80">{slideIdx + 1}/{filtered.length}</span>
            <button type="button" onClick={() => setSlideOpen(false)} className="px-2 py-1 bg-rose-600/85 hover:bg-rose-500 rounded font-bold cursor-pointer">
              Exit (Esc)
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};
