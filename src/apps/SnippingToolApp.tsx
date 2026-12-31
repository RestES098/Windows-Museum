/**
 * Phase 5E-2: Live Interactive `Snipping Tool` (`snippingtool.exe` — Vista -> Win 11)
 * - Era-adaptive chrome (`Vista/7` Aero glass -> `Win 10` Snip & Sketch -> `Win 11` Fluent 2).
 * - `+ New` triggers a portal-mounted full-viewport Crosshair Selection Overlay
 *   with `Rectangular`, `Window`, and `Full-Screen` modes + `0s / 3s / 5s` countdown delay!
 * - Composites a genuine crisp visual snapshot of the active Windows Museum scene
 *   (era wallpaper palette, open window bounds/titles, taskbar/clock, crop region)
 *   onto an interactive HTML5 Markup Canvas with Pen (4 colors + size), Translucent
 *   Yellow Highlighter, Eraser, Undo, Copy to Clipboard History (`clipboardStore`),
 *   Save `.PNG` to `C:\Pictures` (`VFS`), Edit in MS Paint, and Download `.PNG` to PC!
 * - Zero Unicode emojis.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppSpecificIcon } from '../components/AppSpecificIcons';
import { useRealismStore } from '../components/realismStore';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { playArcadeSfx } from '../system/arcadeScoresStore';
import { pushClipboardImage } from '../system/clipboardStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { createFile } from '../system/vfsStore';

export const SNIPPING_TOOL_OPEN_EVENT = 'wes:open-snipping-tool';

export function openSnippingTool(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SNIPPING_TOOL_OPEN_EVENT));
}

type SnipMode = 'rect' | 'window' | 'fullscreen';
type DrawTool = 'pen' | 'highlighter' | 'eraser';

const ERA_SNAPSHOT_PALETTE: Record<EraId, [string, string]> = {
  '1.0': ['#008080', '#005757'],
  '3.1': ['#008080', '#000080'],
  '95': ['#008080', '#0F4C81'],
  xp: ['#2563EB', '#4ADE80'],
  vista: ['#0C4A6E', '#10B981'],
  '7': ['#0369A1', '#38BDF8'],
  '8': ['#180052', '#0078D7'],
  '10': ['#0F172A', '#0078D7'],
  '11': ['#1E3A8A', '#60A5FA'],
};

function composeLiveSceneCapture(
  era: EraId,
  cropRect: { x: number; y: number; w: number; h: number },
): string {
  const vw = Math.max(320, window.innerWidth);
  const vh = Math.max(240, window.innerHeight);

  // Build full scene canvas first
  const full = document.createElement('canvas');
  full.width = vw;
  full.height = vh;
  const ctx = full.getContext('2d');
  if (!ctx) return '';

  const [c1, c2] = ERA_SNAPSHOT_PALETTE[era] ?? ['#0F172A', '#0284C7'];
  const bg = ctx.createLinearGradient(0, 0, vw, vh);
  bg.addColorStop(0, c1);
  bg.addColorStop(1, c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, vw, vh);

  // Subtle decorative era curves
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(vw * 0.55, vh * 0.62, vw * 0.45, vh * 0.28, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Draw live open windows at their real bounds
  const wins = [...useWindowManager.getState().windows]
    .filter((w) => !w.minimized)
    .sort((a, b) => a.z - b.z);

  for (const w of wins) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeRect(w.x, w.y, w.w, w.h);

    ctx.fillStyle = '#0054E3';
    ctx.fillRect(w.x, w.y, w.w, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Segoe UI, Tahoma, sans-serif';
    ctx.fillText(w.title.slice(0, 36), w.x + 10, w.y + 18);

    ctx.fillStyle = '#475569';
    ctx.font = '11px monospace';
    ctx.fillText(`Window: ${w.appId} (${Math.round(w.w)}x${Math.round(w.h)})`, w.x + 14, w.y + 54);
    ctx.restore();
  }

  // Watermark badge + live taskbar strip
  const tbH = ERA_CONFIG[era].taskbar.height;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(0, vh - tbH, vw, tbH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 11px Segoe UI, Tahoma, sans-serif';
  ctx.fillText(`${ERA_CONFIG[era].label} · Windows Museum · Collector's Edition`, 14, vh - tbH / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), vw - 14, vh - tbH / 2 + 4);
  ctx.textAlign = 'left';

  // Crop to requested rectangle
  const cx = Math.max(0, Math.min(vw - 20, Math.round(cropRect.x)));
  const cy = Math.max(0, Math.min(vh - 20, Math.round(cropRect.y)));
  const cw = Math.max(80, Math.min(vw - cx, Math.round(cropRect.w)));
  const ch = Math.max(60, Math.min(vh - cy, Math.round(cropRect.h)));

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d');
  if (!octx) return '';
  octx.drawImage(full, cx, cy, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}

export const SnippingToolApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SnipMode>('rect');
  const [delaySec, setDelaySec] = useState<0 | 3 | 5>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [dragBox, setDragBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [tool, setTool] = useState<DrawTool>('pen');
  const [penColor, setPenColor] = useState('#EF4444');
  const [penWidth, setPenWidth] = useState(3);
  const [history, setHistory] = useState<string[]>([]);
  const [drawing, setDrawing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const delayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(SNIPPING_TOOL_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(SNIPPING_TOOL_OPEN_EVENT, onOpen);
      if (delayTimerRef.current !== null) window.clearInterval(delayTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!imageUrl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      baseImgRef.current = img;
      canvas.width = Math.min(900, img.width);
      canvas.height = Math.round((img.height / Math.max(1, img.width)) * canvas.width);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCapturing(false);
        setDragBox(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capturing]);

  const finishCapture = (rect: { x: number; y: number; w: number; h: number }) => {
    setCapturing(false);
    setDragBox(null);
    playArcadeSfx('shutter');
    const url = composeLiveSceneCapture(era, rect);
    if (url) {
      setHistory([]);
      setImageUrl(url);
    }
  };

  const triggerNewCapture = () => {
    if (delayTimerRef.current !== null) {
      window.clearInterval(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    const startOverlay = () => {
      if (mode === 'fullscreen') {
        finishCapture({ x: 0, y: 0, w: window.innerWidth, h: window.innerHeight });
        return;
      }
      if (mode === 'window') {
        const wm = useWindowManager.getState();
        const active = wm.windows.find((w) => w.id === wm.activeId && !w.minimized);
        if (active) {
          finishCapture({ x: active.x, y: active.y, w: active.w, h: active.h });
        } else {
          finishCapture({
            x: Math.round(window.innerWidth * 0.12),
            y: Math.round(window.innerHeight * 0.12),
            w: Math.round(window.innerWidth * 0.76),
            h: Math.round(window.innerHeight * 0.68),
          });
        }
        return;
      }
      setCapturing(true);
      setDragBox(null);
    };

    if (delaySec === 0) {
      startOverlay();
      return;
    }
    let left = delaySec;
    setCountdown(left);
    delayTimerRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (delayTimerRef.current !== null) {
          window.clearInterval(delayTimerRef.current);
          delayTimerRef.current = null;
        }
        setCountdown(null);
        startOverlay();
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * c.width,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * c.height,
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    setHistory((prev) => [...prev.slice(-14), c.toDataURL('image/png')]);
    lastPtRef.current = getCanvasPoint(e);
    setDrawing(true);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !canvasRef.current || !lastPtRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'highlighter') {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
      ctx.lineWidth = penWidth * 4;
    } else if (tool === 'eraser') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = penWidth * 4;
    } else {
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const endDraw = () => {
    setDrawing(false);
    lastPtRef.current = null;
  };

  const handleUndo = () => {
    if (history.length === 0 || !canvasRef.current) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    const ctx = canvasRef.current.getContext('2d');
    const img = new Image();
    img.onload = () => {
      if (!ctx || !canvasRef.current) return;
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      ctx.drawImage(img, 0, 0, canvasRef.current.width, canvasRef.current.height);
    };
    img.src = last;
  };

  const exportDataUrl = (): string | null =>
    canvasRef.current ? canvasRef.current.toDataURL('image/png') : imageUrl;

  const handleCopyToClipboard = () => {
    const data = exportDataUrl();
    if (!data) return;
    pushClipboardImage(data, `Snip_${era}_${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 'Snipping Tool');
    emitOsNotification({
      title: isFa ? 'کپی در کلیپ‌بورد' : 'Copied to Clipboard History',
      body: isFa ? 'برای مشاهده Alt+V را فشار دهید.' : 'Press Alt+V anytime to view or paste this snip.',
      appName: 'Snipping Tool',
      iconKind: 'system',
    });
  };

  const handleSaveToVfs = () => {
    const data = exportDataUrl();
    if (!data) return null;
    const name = `Snip_${era}_${Date.now().toString().slice(-4)}.png`;
    const node = createFile(VFS_IDS.pictures, name, data, 'image');
    if (node) {
      emitOsNotification({
        title: isFa ? 'ذخیره در C:\\Pictures' : 'Saved to C:\\Pictures',
        body: name,
        appName: 'Snipping Tool',
        iconKind: 'system',
      });
    }
    return node;
  };

  const handleEditInPaint = () => {
    const node = handleSaveToVfs();
    setOpen(false);
    useWindowManager.getState().open('paint', node ? { fileId: node.id } : undefined, { w: 860, h: 560 });
  };

  const handleDownloadPc = () => {
    const data = exportDataUrl();
    if (!data) return;
    const a = document.createElement('a');
    a.href = data;
    a.download = `WindowsMuseum_Snip_${era}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (!open) return null;

  const isAero = era === 'vista' || era === '7';
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  const captureOverlay =
    capturing && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-testid="snipping-crosshair-overlay"
            className="fixed inset-0 cursor-crosshair select-none"
            style={{ zIndex: Z_LAYERS.flyout + 45, background: 'rgba(15, 23, 42, 0.34)' }}
            onPointerDown={(e) => {
              setDragBox({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY });
            }}
            onPointerMove={(e) => {
              setDragBox((prev) => (prev ? { ...prev, x1: e.clientX, y1: e.clientY } : null));
            }}
            onPointerUp={() => {
              if (!dragBox) return;
              const x = Math.min(dragBox.x0, dragBox.x1);
              const y = Math.min(dragBox.y0, dragBox.y1);
              const w = Math.abs(dragBox.x1 - dragBox.x0);
              const h = Math.abs(dragBox.y1 - dragBox.y0);
              if (w >= 24 && h >= 20) finishCapture({ x, y, w, h });
              else setDragBox(null);
            }}
          >
            <div className="fixed top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-slate-950/90 text-white border border-sky-400/60 text-xs font-semibold shadow-2xl pointer-events-none">
              {isFa ? 'ناحیه دلخواه را بکشید و رها کنید (Esc لغو)' : 'Drag to select capture area · Esc to cancel'}
            </div>
            {dragBox && (
              <div
                className="fixed border-2 border-red-500 bg-sky-400/15 pointer-events-none"
                style={{
                  left: Math.min(dragBox.x0, dragBox.x1),
                  top: Math.min(dragBox.y0, dragBox.y1),
                  width: Math.abs(dragBox.x1 - dragBox.x0),
                  height: Math.abs(dragBox.y1 - dragBox.y0),
                }}
              >
                <span className="absolute -bottom-6 right-0 px-1.5 py-0.5 bg-slate-950 text-white text-[10px] font-mono rounded">
                  {Math.round(Math.abs(dragBox.x1 - dragBox.x0))} x {Math.round(Math.abs(dragBox.y1 - dragBox.y0))}
                </span>
              </div>
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {captureOverlay}
      <div
        data-testid="snipping-tool-app"
        className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
        style={{ zIndex: Z_LAYERS.windowBase + 38 }}
      >
        <div
          dir={isFa ? 'rtl' : 'ltr'}
          className={`pointer-events-auto flex flex-col w-[680px] max-w-[97vw] ${
            imageUrl ? 'h-[540px]' : 'h-[260px]'
          } max-h-[88dvh] overflow-hidden shadow-2xl border text-xs ${
            isAero
              ? 'bg-[#EEF5FC]/95 border-[#5B8AB6] rounded-lg text-slate-900 backdrop-blur-md'
              : isDark
                ? `bg-[#1F242D] border-white/15 text-slate-100 ${isWin11 ? 'rounded-xl' : ''}`
                : `bg-[#F8FAFC] border-slate-300 text-slate-900 ${isWin11 ? 'rounded-xl' : ''}`
          }`}
        >
          {/* Titlebar */}
          <div
            className="px-3 py-1.5 flex items-center justify-between font-bold shrink-0"
            style={{
              background: isAero
                ? 'linear-gradient(180deg, #CFE4FA 0%, #8CBBE8 100%)'
                : isDark
                  ? '#151921'
                  : '#E2E8F0',
            }}
          >
            <span className="flex items-center gap-2">
              <AppSpecificIcon id="snippingtool" size={16} era={era} />
              <span>{era === '10' ? 'Snip & Sketch' : isFa ? 'ابزار برش صفحه (Snipping Tool)' : 'Snipping Tool'}</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-6 h-6 rounded hover:bg-red-600 hover:text-white flex items-center justify-center cursor-pointer"
            >
              x
            </button>
          </div>

          {/* Capture Toolbar */}
          <div className={`px-3 py-2 border-b flex flex-wrap items-center gap-2 shrink-0 ${isDark ? 'border-white/10 bg-[#181C23]' : 'border-slate-300 bg-white/80'}`}>
            <button
              type="button"
              data-testid="snipping-new-btn"
              onClick={triggerNewCapture}
              className="px-3 py-1.5 rounded-md bg-[#0067C0] hover:bg-[#0284C7] text-white font-bold cursor-pointer"
            >
              {countdown !== null ? `${countdown}s...` : isFa ? '+ برش جدید' : '+ New'}
            </button>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as SnipMode)}
              className={`px-2 py-1 rounded border text-[11px] ${isDark ? 'bg-slate-800 border-white/20 text-white' : 'bg-white border-slate-300'}`}
            >
              <option value="rect">{isFa ? 'مستطیلی' : 'Rectangular'}</option>
              <option value="window">{isFa ? 'پنجره فعال' : 'Window'}</option>
              <option value="fullscreen">{isFa ? 'تمام صفحه' : 'Full-Screen'}</option>
            </select>
            <select
              value={delaySec}
              onChange={(e) => setDelaySec(Number(e.target.value) as 0 | 3 | 5)}
              className={`px-2 py-1 rounded border text-[11px] ${isDark ? 'bg-slate-800 border-white/20 text-white' : 'bg-white border-slate-300'}`}
            >
              <option value={0}>{isFa ? 'بدون تاخیر' : 'Delay: None'}</option>
              <option value={3}>Delay: 3s</option>
              <option value={5}>Delay: 5s</option>
            </select>

            {imageUrl && (
              <div className="flex flex-wrap items-center gap-1 ms-auto">
                {(['pen', 'highlighter', 'eraser'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTool(t)}
                    className={`px-2 py-1 rounded text-[10.5px] font-semibold border cursor-pointer capitalize ${
                      tool === t ? 'bg-amber-400 text-slate-950 border-amber-500' : 'border-current/20 hover:bg-black/5'
                    }`}
                  >
                    {t}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="px-2 py-1 rounded border border-current/20 cursor-pointer disabled:opacity-40"
                >
                  Undo
                </button>
              </div>
            )}
          </div>

          {/* Pen Color Row when image loaded */}
          {imageUrl && (
            <div className={`px-3 py-1 border-b flex items-center gap-2 shrink-0 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              {['#EF4444', '#2563EB', '#111827', '#16A34A'].map((col) => (
                <button
                  key={col}
                  type="button"
                  aria-label={`Color ${col}`}
                  onClick={() => {
                    setPenColor(col);
                    setTool('pen');
                  }}
                  className={`w-5 h-5 rounded-full border cursor-pointer ${penColor === col && tool === 'pen' ? 'ring-2 ring-sky-400 scale-110' : 'border-slate-400'}`}
                  style={{ background: col }}
                />
              ))}
              <select
                value={penWidth}
                onChange={(e) => setPenWidth(Number(e.target.value))}
                className={`px-1.5 py-0.5 rounded border text-[10.5px] ${isDark ? 'bg-slate-800 border-white/20 text-white' : 'bg-white border-slate-300'}`}
              >
                <option value={2}>Thin</option>
                <option value={3}>Med</option>
                <option value={6}>Thick</option>
              </select>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-3">
            {imageUrl ? (
              <canvas
                ref={canvasRef}
                onPointerDown={startDraw}
                onPointerMove={moveDraw}
                onPointerUp={endDraw}
                onPointerLeave={endDraw}
                className="max-w-full max-h-full rounded shadow-xl border border-slate-400 bg-white cursor-crosshair touch-none"
              />
            ) : (
              <div className="text-center space-y-2 max-w-sm opacity-85">
                <AppSpecificIcon id="snippingtool" size={44} era={era} />
                <div className="font-bold text-sm">
                  {isFa ? 'آماده ثبت و حاشیه‌نویسی تصویر صفحه' : 'Ready to capture & annotate'}
                </div>
                <p className="text-[11px] leading-relaxed">
                  {isFa
                    ? 'روی «+ برش جدید» کلیک کنید تا کادر انتخاب ظاهر شود، سپس با قلم یا هایلایتر علامت‌گذاری کرده و در C:\\Pictures یا کلیپ‌بورد ذخیره کنید.'
                    : 'Click "+ New" to select a region, annotate with Pen or Highlighter, copy to Clipboard History (Alt+V), save to C:\\Pictures, or open in MS Paint.'}
                </p>
              </div>
            )}
          </div>

          {imageUrl && (
            <div className={`px-3 py-2 border-t flex flex-wrap items-center justify-end gap-1.5 shrink-0 ${isDark ? 'border-white/10 bg-[#181C23]' : 'border-slate-300 bg-white/85'}`}>
              <button type="button" onClick={handleCopyToClipboard} className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer">
                {isFa ? 'کپی به کلیپ‌بورد' : 'Copy (Alt+V)'}
              </button>
              <button type="button" onClick={handleSaveToVfs} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer">
                {isFa ? 'ذخیره در C:\\Pictures' : 'Save to C:\\Pictures'}
              </button>
              <button type="button" onClick={handleEditInPaint} className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-semibold cursor-pointer">
                {isFa ? 'ویرایش در Paint' : 'Edit in Paint'}
              </button>
              <button type="button" onClick={handleDownloadPc} className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white font-semibold cursor-pointer">
                {isFa ? 'دانلود PNG' : 'Download PNG'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
