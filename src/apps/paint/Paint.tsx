/**
 * Phase 5C-1: Ground-Up 9-Era Authentic MS Paint / Paintbrush Studio
 * - Win 1.0 / 3.1 Paintbrush: 16-bit sharp chrome, 2-col tool box, VGA 16-color bar
 * - Win 95 / 98 SE / XP MS Paint: beveled #C0C0C0 / Luna #ECE9D8 chrome, 28-color swatch bar
 * - Win Vista / 7 / 8 / 10 Ribbon Paint: Home | View ribbon groups + Edit Colors
 * - Win 11 Fluent 2 Paint: rounded Mica Light/Dark toolbar + REAL 3-Layer Panel + Retro Filter Studio
 * - Iterative scanline Flood-Fill, Airbrush, Calligraphy, Shapes, Selection/Crop/Move, Inline Text (FA/EN),
 *   Magnifier (100-800%) + Pixel Grid, 25-step Undo/Redo (Ctrl+Z/Y), Real PC Drag-and-Drop photo import,
 *   Shared VFS Open/Save (.png), Export PNG to PC, and 1-Click Set as Desktop Wallpaper.
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFS_IDS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  createFile as vfsCreateFile,
  getNode as vfsGetNode,
  setCustomWallpaperDataUrl,
  writeFile as vfsWriteFile,
} from '../../system/vfsStore';
import { VfsFileDialog } from '../explorer/VfsFileDialog';
import {
  applyCanvasFilter,
  compositeLayers,
  drawAirbrush,
  drawCalligraphyStroke,
  drawPixelLine,
  drawShapePreview,
  floodFillCanvas,
  pickCanvasColor,
  transformCanvas,
  type PaintFilterId,
  type PaintLayerMeta,
  type PaintShapeTool,
  type PaintToolId,
  type ShapeFillMode,
} from './paintCanvasEngine';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

const DEFAULT_W = 800;
const DEFAULT_H = 500;
const MAX_UNDO = 25;

const VGA_16 = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080',
  '#FFFFFF', '#C0C0C0', '#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF',
];

const CLASSIC_28 = [
  '#000000', '#7F7F7F', '#880015', '#ED1C24', '#FF7F27', '#FFF200', '#22B14C', '#00A2E8', '#3F48CC', '#A349A4',
  '#FFFFFF', '#C3C3C3', '#B97A57', '#FFAEC9', '#FFC90E', '#EFE4B0', '#B5E61D', '#99D9EA', '#7092BE', '#C8BFE7',
  '#1F2937', '#475569', '#0F766E', '#0EA5E9', '#6366F1', '#EC4899', '#84CC16', '#F97316',
];

const SHAPE_TOOLS: PaintShapeTool[] = [
  'line', 'curve', 'rect', 'roundrect', 'ellipse', 'triangle', 'star', 'arrow',
];

const FILTER_OPTIONS: Array<{ id: PaintFilterId; labelEn: string; labelFa: string }> = [
  { id: 'pixel8', labelEn: '8-Bit Pixel Art', labelFa: 'پیکسل ۸‌بیتی' },
  { id: 'crt', labelEn: 'CRT Scanlines', labelFa: 'خطوط CRT' },
  { id: 'dither1bit', labelEn: '1-Bit Dither (1985)', labelFa: 'دیتر تک‌بیت ۱۹۸۵' },
  { id: 'invert', labelEn: 'Invert Colors', labelFa: 'معکوس رنگ' },
  { id: 'grayscale', labelEn: 'Grayscale', labelFa: 'سیاه‌وسفید' },
  { id: 'sepia', labelEn: 'Warm Sepia', labelFa: 'سپیا گرم' },
  { id: 'emboss', labelEn: 'Emboss', labelFa: 'برجسته' },
];

const TOOL_LABELS: Record<PaintToolId, string> = {
  select: 'Select',
  pencil: 'Pencil',
  brush: 'Brush',
  calligraphy: 'Calligraphy',
  airbrush: 'Airbrush',
  eraser: 'Eraser',
  fill: 'Fill',
  eyedropper: 'Picker',
  text: 'Text',
  magnifier: 'Zoom',
  line: 'Line',
  curve: 'Curve',
  rect: 'Rect',
  roundrect: 'Round Rect',
  ellipse: 'Ellipse',
  triangle: 'Triangle',
  star: 'Star',
  arrow: 'Arrow',
};

const ToolIcon: React.FC<{ tool: PaintToolId; size?: number }> = ({ tool, size = 14 }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (tool) {
    case 'select':
      return <svg {...common}><rect x="2.5" y="2.5" width="11" height="11" strokeDasharray="2.5 2" /></svg>;
    case 'pencil':
      return <svg {...common}><path d="M11.2 2.2l2.6 2.6-8.4 8.4-3.1.6.6-3.1 8.3-8.5Z" /></svg>;
    case 'brush':
      return <svg {...common}><path d="M12.5 2.5l1 1-5.8 5.8-1-1 5.8-5.8Z" /><path d="M7 9.4C5 9.2 3.3 10.6 3.2 12.8c1.9.1 3.9-.6 4.4-2.5" fill="currentColor" /></svg>;
    case 'calligraphy':
      return <svg {...common}><path d="M3 13l3.2-1.2 6.8-6.8-2-2-6.8 6.8L3 13Z" /><path d="M4.2 11.8l1.6-1.6" strokeWidth="2.4" /></svg>;
    case 'airbrush':
      return <svg {...common}><rect x="4" y="6.5" width="6" height="7" rx="1" /><path d="M7 6.5V4.8h2v1.7M11.5 3.8h.01M13 5.2h.01M12.8 3h.01M14 4.2h.01" strokeWidth="1.9" /></svg>;
    case 'eraser':
      return <svg {...common}><path d="M6 13H2.8l-.6-1.6 6.2-6.6 4.2 4-4.1 4.2H6Z" /><path d="M6 13l6.6-4.2" /></svg>;
    case 'fill':
      return <svg {...common}><path d="M3 8.8l4.8-4.8 4.4 4.4L7.4 13.2 3 8.8Z" /><path d="M6.2 2.5l2.3 2.3M13 10.5s1.4 1.6 1.4 2.4a1.4 1.4 0 0 1-2.8 0c0-.8 1.4-2.4 1.4-2.4Z" /></svg>;
    case 'eyedropper':
      return <svg {...common}><path d="M12.5 2.5l1 1-1.6 1.6.9.9-1 1-.9-.9-5.3 5.3-2.6.8.8-2.6 5.3-5.3-.9-.9 1-1 .9.9 1.6-1.6Z" /></svg>;
    case 'text':
      return <svg {...common}><path d="M3.5 3.5h9M8 3.5v9.5M6 13h4" strokeWidth="1.8" /></svg>;
    case 'magnifier':
      return <svg {...common}><circle cx="7" cy="7" r="4.2" /><path d="M10.2 10.2L13.5 13.5" /></svg>;
    case 'line':
      return <svg {...common}><path d="M2.5 13.5l11-11" /></svg>;
    case 'curve':
      return <svg {...common}><path d="M2.5 12.5C5 2.5 11 13.5 13.5 3.5" /></svg>;
    case 'rect':
      return <svg {...common}><rect x="2.5" y="3.5" width="11" height="9" /></svg>;
    case 'roundrect':
      return <svg {...common}><rect x="2.5" y="3.5" width="11" height="9" rx="2.8" /></svg>;
    case 'ellipse':
      return <svg {...common}><ellipse cx="8" cy="8" rx="5.6" ry="4.2" /></svg>;
    case 'triangle':
      return <svg {...common}><path d="M8 2.5l5.5 10.5h-11L8 2.5Z" /></svg>;
    case 'star':
      return <svg {...common}><path d="M8 2l1.8 3.8L14 6.3l-3 2.9.8 4.2L8 11.4l-3.8 2 .8-4.2-3-2.9 4.2-.5L8 2Z" /></svg>;
    case 'arrow':
      return <svg {...common}><path d="M2.5 8h10M9 4.5L13 8l-4 3.5" /></svg>;
  }
};

function createOffscreenCanvas(w: number, h: number, fillWhite: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  if (fillWhite) {
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
  }
  return c;
}

function encodeCanvasForVfs(canvas: HTMLCanvasElement): string {
  const png = canvas.toDataURL('image/png');
  if (png.length <= 900_000) return png;
  const jpg = canvas.toDataURL('image/jpeg', 0.85);
  return jpg.length <= 950_000 ? jpg : canvas.toDataURL('image/jpeg', 0.65);
}

interface SelectionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface UndoEntry {
  layerIdx: number;
  width: number;
  height: number;
  data: ImageData;
}

interface TextDraft {
  x: number;
  y: number;
  value: string;
}

export const Paint: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const activeWinId = useWindowManager((s) => s.activeId);
  const setTitle = useWindowManager((s) => s.setTitle);

  const is16Bit = era === '1.0' || era === '3.1';
  const isClassic9x = era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin8 = era === '8';
  const isWin10 = era === '10';
  const isWin11 = era === '11';
  const isRibbonEra = isAero || isWin8 || isWin10;
  const isModernDark = (isWin10 || isWin11) && darkMode === 1;

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const layersRef = useRef<PaintLayerMeta[]>([
    { id: 'bg', name: 'Background', visible: true, opacity: 1, canvas: createOffscreenCanvas(DEFAULT_W, DEFAULT_H, true) },
  ]);
  const [layersUi, setLayersUi] = useState<Array<{ id: string; name: string; visible: boolean; opacity: number }>>([
    { id: 'bg', name: 'Background', visible: true, opacity: 1 },
  ]);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);

  const [canvasSize, setCanvasSize] = useState({ w: DEFAULT_W, h: DEFAULT_H });
  const [tool, setTool] = useState<PaintToolId>('pencil');
  const [primaryColor, setPrimaryColor] = useState('#000000');
  const [secondaryColor, setSecondaryColor] = useState('#FFFFFF');
  const [brushSize, setBrushSize] = useState(3);
  const [fillMode, setFillMode] = useState<ShapeFillMode>('outline');
  const [zoom, setZoom] = useState<1 | 2 | 4 | 8>(1);
  const [showGrid, setShowGrid] = useState(false);
  const [ribbonTab, setRibbonTab] = useState<'home' | 'view'>('home');
  const [layersOpen, setLayersOpen] = useState(era === '11');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | 'view' | 'image' | 'filters' | null>(null);
  const [dialogMode, setDialogMode] = useState<'open' | 'save' | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);
  const [fileName, setFileName] = useState('Painting_01.png');
  const [dirty, setDirty] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [statusFlash, setStatusFlash] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState<TextDraft | null>(null);
  const [textFontSize, setTextFontSize] = useState(22);
  const [textBold, setTextBold] = useState(false);
  const [selection, setSelection] = useState<SelectionRect | null>(null);

  const undoRef = useRef<UndoEntry[]>([]);
  const redoRef = useRef<UndoEntry[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  const drawStateRef = useRef<{
    drawing: boolean;
    button: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movingSel: boolean;
    selMoveOrigin: { x: number; y: number } | null;
    floatingData: ImageData | null;
    selStartRect: SelectionRect | null;
  }>({
    drawing: false,
    button: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movingSel: false,
    selMoveOrigin: null,
    floatingData: null,
    selStartRect: null,
  });

  const flash = useCallback((msg: string) => {
    setStatusFlash(msg);
    window.setTimeout(() => setStatusFlash((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const syncLayerUi = useCallback(() => {
    setLayersUi(layersRef.current.map(({ id, name, visible, opacity }) => ({ id, name, visible, opacity })));
  }, []);

  const redrawDisplay = useCallback(() => {
    const disp = displayCanvasRef.current;
    if (!disp) return;
    if (disp.width !== layersRef.current[0].canvas.width || disp.height !== layersRef.current[0].canvas.height) {
      disp.width = layersRef.current[0].canvas.width;
      disp.height = layersRef.current[0].canvas.height;
    }
    const ctx = disp.getContext('2d');
    if (!ctx) return;
    compositeLayers(ctx, layersRef.current, true);
  }, []);

  const clearOverlay = useCallback(() => {
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d');
    ctx?.clearRect(0, 0, ov.width, ov.height);
  }, []);

  const drawSelectionMarquee = useCallback((rect: SelectionRect | null) => {
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, ov.width, ov.height);
    if (!rect || rect.w < 2 || rect.h < 2) return;
    ctx.save();
    ctx.strokeStyle = '#0067C0';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w, rect.h);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineDashOffset = 4.5;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w, rect.h);
    ctx.restore();
  }, []);

  useEffect(() => {
    redrawDisplay();
  }, [redrawDisplay, canvasSize]);

  useEffect(() => {
    const appLabel = is16Bit ? 'Paintbrush' : 'Paint';
    setTitle(windowId, `${dirty ? '* ' : ''}${fileName} - ${appLabel}`);
  }, [windowId, fileName, dirty, is16Bit, setTitle]);

  useEffect(() => {
    setLayersOpen(era === '11');
  }, [era]);

  const getActiveLayer = useCallback((): PaintLayerMeta => {
    const arr = layersRef.current;
    return arr[Math.min(activeLayerIdx, arr.length - 1)] ?? arr[0];
  }, [activeLayerIdx]);

  const pushUndo = useCallback((layerIdx = activeLayerIdx) => {
    const layer = layersRef.current[Math.min(layerIdx, layersRef.current.length - 1)];
    if (!layer) return;
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;
    const entry: UndoEntry = {
      layerIdx: Math.min(layerIdx, layersRef.current.length - 1),
      width: layer.canvas.width,
      height: layer.canvas.height,
      data: ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height),
    };
    undoRef.current = [...undoRef.current.slice(-(MAX_UNDO - 1)), entry];
    redoRef.current = [];
    setUndoCount(undoRef.current.length);
    setRedoCount(0);
  }, [activeLayerIdx]);

  const handleUndo = useCallback(() => {
    const stack = undoRef.current;
    if (stack.length === 0) return;
    const last = stack[stack.length - 1];
    undoRef.current = stack.slice(0, -1);
    const layer = layersRef.current[Math.min(last.layerIdx, layersRef.current.length - 1)];
    if (layer) {
      const ctx = layer.canvas.getContext('2d');
      if (ctx) {
        redoRef.current = [
          ...redoRef.current.slice(-(MAX_UNDO - 1)),
          {
            layerIdx: last.layerIdx,
            width: layer.canvas.width,
            height: layer.canvas.height,
            data: ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height),
          },
        ];
        if (layer.canvas.width !== last.width || layer.canvas.height !== last.height) {
          for (const l of layersRef.current) {
            l.canvas.width = last.width;
            l.canvas.height = last.height;
          }
          setCanvasSize({ w: last.width, h: last.height });
        }
        ctx.putImageData(last.data, 0, 0);
      }
    }
    setUndoCount(undoRef.current.length);
    setRedoCount(redoRef.current.length);
    redrawDisplay();
  }, [redrawDisplay]);

  const handleRedo = useCallback(() => {
    const stack = redoRef.current;
    if (stack.length === 0) return;
    const last = stack[stack.length - 1];
    redoRef.current = stack.slice(0, -1);
    const layer = layersRef.current[Math.min(last.layerIdx, layersRef.current.length - 1)];
    if (layer) {
      const ctx = layer.canvas.getContext('2d');
      if (ctx) {
        undoRef.current = [
          ...undoRef.current.slice(-(MAX_UNDO - 1)),
          {
            layerIdx: last.layerIdx,
            width: layer.canvas.width,
            height: layer.canvas.height,
            data: ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height),
          },
        ];
        if (layer.canvas.width !== last.width || layer.canvas.height !== last.height) {
          for (const l of layersRef.current) {
            l.canvas.width = last.width;
            l.canvas.height = last.height;
          }
          setCanvasSize({ w: last.width, h: last.height });
        }
        ctx.putImageData(last.data, 0, 0);
      }
    }
    setUndoCount(undoRef.current.length);
    setRedoCount(redoRef.current.length);
    redrawDisplay();
  }, [redrawDisplay]);

  const loadImageSourceOntoCanvas = useCallback((src: string, nextName?: string, nextFileId?: string | null) => {
    const img = new Image();
    img.onload = () => {
      pushUndo(0);
      const maxW = 1024;
      const maxH = 720;
      const scale = Math.min(1, maxW / Math.max(1, img.width), maxH / Math.max(1, img.height));
      const tw = Math.max(64, Math.round(img.width * scale));
      const th = Math.max(64, Math.round(img.height * scale));
      const bg = layersRef.current[0];
      bg.canvas.width = tw;
      bg.canvas.height = th;
      const bctx = bg.canvas.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#FFFFFF';
        bctx.fillRect(0, 0, tw, th);
        bctx.drawImage(img, 0, 0, tw, th);
      }
      layersRef.current = [bg];
      setActiveLayerIdx(0);
      syncLayerUi();
      setCanvasSize({ w: tw, h: th });
      if (nextName) setFileName(nextName);
      if (nextFileId !== undefined) setFileId(nextFileId);
      setDirty(nextFileId === null);
      setSelection(null);
      clearOverlay();
      window.setTimeout(redrawDisplay, 0);
      flash(isFa ? 'تصویر بارگذاری شد' : 'Image loaded');
    };
    img.onerror = () => flash(isFa ? 'خطا در خواندن تصویر' : 'Failed to load image');
    img.src = src;
  }, [pushUndo, syncLayerUi, redrawDisplay, clearOverlay, flash, isFa]);

  // Auto-open file passed from Explorer `Edit with Paint` or VfsFileViewerModal
  const loadedPropRef = useRef<string | null>(null);
  useEffect(() => {
    const fid = typeof props.fileId === 'string' ? props.fileId : null;
    if (!fid || loadedPropRef.current === fid) return;
    const node = vfsGetNode(fid);
    if (!node || !node.content) return;
    loadedPropRef.current = fid;
    const raw = node.content;
    const src = raw.startsWith('data:image/')
      ? raw
      : raw.trim().startsWith('<svg')
        ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`
        : '';
    if (src) loadImageSourceOntoCanvas(src, node.name, node.id);
  }, [props.fileId, loadImageSourceOntoCanvas]);

  const handleSaveToVfs = useCallback((saveAs = false) => {
    const disp = displayCanvasRef.current;
    if (!disp) return;
    if (saveAs || !fileId) {
      setDialogMode('save');
      return;
    }
    const url = encodeCanvasForVfs(disp);
    const ok = vfsWriteFile(fileId, url);
    if (ok) {
      setDirty(false);
      flash(isFa ? 'در VFS ذخیره شد' : 'Saved to VFS');
      emitOsNotification({
        title: isFa ? 'تصویر ذخیره شد' : 'Image Saved',
        body: fileName,
        appName: 'Paint',
        iconKind: 'system',
      });
    } else {
      setDialogMode('save');
    }
  }, [fileId, fileName, flash, isFa]);

  const handleExportPng = useCallback(() => {
    const disp = displayCanvasRef.current;
    if (!disp) return;
    const url = disp.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.toLowerCase().endsWith('.png') ? fileName : `${fileName.replace(/\.[^.]+$/, '')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    flash(isFa ? 'PNG دانلود شد' : 'PNG exported');
  }, [fileName, flash, isFa]);

  const handleSetWallpaper = useCallback(() => {
    const disp = displayCanvasRef.current;
    if (!disp) return;
    const url = encodeCanvasForVfs(disp);
    setCustomWallpaperDataUrl(url);
    flash(isFa ? 'پس‌زمینه دسکتاپ تنظیم شد' : 'Wallpaper applied');
    emitOsNotification({
      title: isFa ? 'پس‌زمینه دسکتاپ تغییر کرد' : 'Desktop Wallpaper Updated',
      body: isFa
        ? `اثر «${fileName}» روی دسکتاپ قرار گرفت.`
        : `"${fileName}" is now your desktop background.`,
      appName: 'Paint',
      iconKind: 'system',
    });
  }, [fileName, flash, isFa]);

  const handleImportPcFile = useCallback((file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) {
      flash(isFa ? 'فقط فایل تصویری مجاز است' : 'Please select an image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadImageSourceOntoCanvas(reader.result, file.name.replace(/\.[^.]+$/, '.png'), null);
      }
    };
    reader.readAsDataURL(file);
  }, [loadImageSourceOntoCanvas, flash, isFa]);

  const handleApplyFilter = (id: PaintFilterId) => {
    const layer = getActiveLayer();
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;
    pushUndo(activeLayerIdx);
    applyCanvasFilter(ctx, id);
    setDirty(true);
    setFiltersOpen(false);
    setOpenMenu(null);
    redrawDisplay();
    flash(isFa ? 'فیلتر اعمال شد' : 'Filter applied');
  };

  const handleTransform = (op: 'rotate90' | 'flipH' | 'flipV') => {
    pushUndo(0);
    for (const l of layersRef.current) {
      transformCanvas(l.canvas, op);
    }
    const nw = layersRef.current[0].canvas.width;
    const nh = layersRef.current[0].canvas.height;
    setCanvasSize({ w: nw, h: nh });
    setDirty(true);
    setOpenMenu(null);
    window.setTimeout(redrawDisplay, 0);
  };

  const handleNewCanvas = () => {
    pushUndo(0);
    layersRef.current = [
      { id: 'bg', name: 'Background', visible: true, opacity: 1, canvas: createOffscreenCanvas(DEFAULT_W, DEFAULT_H, true) },
    ];
    setActiveLayerIdx(0);
    syncLayerUi();
    setCanvasSize({ w: DEFAULT_W, h: DEFAULT_H });
    setFileId(null);
    setFileName('Painting_01.png');
    setDirty(false);
    setSelection(null);
    clearOverlay();
    setOpenMenu(null);
    window.setTimeout(redrawDisplay, 0);
  };

  const handleCropToSelection = () => {
    if (!selection || selection.w < 8 || selection.h < 8) {
      flash(isFa ? 'ابتدا بخشی را انتخاب کنید' : 'Select an area first');
      return;
    }
    pushUndo(0);
    const { x, y, w, h } = selection;
    for (const l of layersRef.current) {
      const tmp = createOffscreenCanvas(w, h, false);
      const tctx = tmp.getContext('2d');
      tctx?.drawImage(l.canvas, x, y, w, h, 0, 0, w, h);
      l.canvas.width = w;
      l.canvas.height = h;
      const lctx = l.canvas.getContext('2d');
      lctx?.drawImage(tmp, 0, 0);
    }
    setCanvasSize({ w, h });
    setSelection(null);
    clearOverlay();
    setDirty(true);
    window.setTimeout(redrawDisplay, 0);
  };

  const handleAddLayer = () => {
    if (layersRef.current.length >= 3) return;
    const idx = layersRef.current.length;
    layersRef.current = [
      ...layersRef.current,
      {
        id: `layer-${Date.now()}`,
        name: `Layer ${idx}`,
        visible: true,
        opacity: 1,
        canvas: createOffscreenCanvas(canvasSize.w, canvasSize.h, false),
      },
    ];
    setActiveLayerIdx(idx);
    syncLayerUi();
  };

  const handleMergeDown = () => {
    if (activeLayerIdx <= 0 || layersRef.current.length < 2) return;
    const upper = layersRef.current[activeLayerIdx];
    const lower = layersRef.current[activeLayerIdx - 1];
    pushUndo(activeLayerIdx - 1);
    const lctx = lower.canvas.getContext('2d');
    if (lctx && upper.visible) {
      lctx.save();
      lctx.globalAlpha = upper.opacity;
      lctx.drawImage(upper.canvas, 0, 0);
      lctx.restore();
    }
    layersRef.current = layersRef.current.filter((_, i) => i !== activeLayerIdx);
    setActiveLayerIdx(Math.max(0, activeLayerIdx - 1));
    syncLayerUi();
    setDirty(true);
    redrawDisplay();
  };

  const handleClearActiveLayer = () => {
    const layer = getActiveLayer();
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;
    pushUndo(activeLayerIdx);
    if (activeLayerIdx === 0) {
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(0, 0, layer.canvas.width, layer.canvas.height);
    } else {
      ctx.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
    }
    setDirty(true);
    redrawDisplay();
  };

  const commitTextDraft = useCallback(() => {
    if (!textDraft || !textDraft.value.trim()) {
      setTextDraft(null);
      return;
    }
    const layer = getActiveLayer();
    const ctx = layer.canvas.getContext('2d');
    if (ctx) {
      pushUndo(activeLayerIdx);
      ctx.save();
      ctx.fillStyle = primaryColor;
      const isRtlText = /[\u0600-\u06FF]/.test(textDraft.value);
      ctx.direction = isRtlText ? 'rtl' : 'ltr';
      ctx.textAlign = isRtlText ? 'right' : 'left';
      ctx.font = `${textBold ? 'bold ' : ''}${textFontSize}px ${isRtlText ? 'Vazirmatn, Tahoma' : 'Segoe UI, Tahoma'}, sans-serif`;
      const lines = textDraft.value.split('\n');
      lines.forEach((ln, i) => {
        ctx.fillText(ln, textDraft.x, textDraft.y + textFontSize + i * (textFontSize * 1.25));
      });
      ctx.restore();
      setDirty(true);
      redrawDisplay();
    }
    setTextDraft(null);
  }, [textDraft, getActiveLayer, activeLayerIdx, pushUndo, primaryColor, textBold, textFontSize, redrawDisplay]);

  // Keyboard shortcuts while Paint window is focused
  useEffect(() => {
    if (activeWinId !== windowId) return;
    const onKey = (e: KeyboardEvent) => {
      if (textDraft) return;
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveToVfs(true);
      } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveToVfs(false);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selection && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        const layer = getActiveLayer();
        const ctx = layer.canvas.getContext('2d');
        if (ctx) {
          pushUndo(activeLayerIdx);
          if (activeLayerIdx === 0) {
            ctx.fillStyle = secondaryColor;
            ctx.fillRect(selection.x, selection.y, selection.w, selection.h);
          } else {
            ctx.clearRect(selection.x, selection.y, selection.w, selection.h);
          }
          setSelection(null);
          clearOverlay();
          setDirty(true);
          redrawDisplay();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeWinId, windowId, textDraft, handleUndo, handleRedo, handleSaveToVfs, selection, getActiveLayer, activeLayerIdx, pushUndo, secondaryColor, clearOverlay, redrawDisplay]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(canvasSize.w - 1, ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvasSize.w));
    const y = Math.max(0, Math.min(canvasSize.h - 1, ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvasSize.h));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setOpenMenu(null);
    setFiltersOpen(false);
    const { x, y } = getCanvasPoint(e);
    const isRight = e.button === 2;
    const strokeCol = isRight ? secondaryColor : primaryColor;
    const fillCol = isRight ? primaryColor : secondaryColor;

    if (tool === 'magnifier') {
      setZoom((z) => (isRight ? (z === 1 ? 1 : ((z / 2) as 1 | 2 | 4 | 8)) : (z === 8 ? 1 : ((z * 2) as 1 | 2 | 4 | 8))));
      return;
    }

    if (tool === 'eyedropper') {
      const disp = displayCanvasRef.current;
      const ctx = disp?.getContext('2d');
      if (ctx) {
        const picked = pickCanvasColor(ctx, x, y);
        if (isRight) setSecondaryColor(picked);
        else setPrimaryColor(picked);
        flash(`${picked}`);
      }
      return;
    }

    if (tool === 'text') {
      if (textDraft) commitTextDraft();
      setTextDraft({ x, y, value: '' });
      return;
    }

    const layer = getActiveLayer();
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;

    if (tool === 'fill') {
      pushUndo(activeLayerIdx);
      floodFillCanvas(ctx, x, y, strokeCol, 28);
      setDirty(true);
      redrawDisplay();
      return;
    }

    if (tool === 'select') {
      if (
        selection &&
        x >= selection.x &&
        x <= selection.x + selection.w &&
        y >= selection.y &&
        y <= selection.y + selection.h
      ) {
        pushUndo(activeLayerIdx);
        const floating = ctx.getImageData(selection.x, selection.y, selection.w, selection.h);
        if (activeLayerIdx === 0) {
          ctx.fillStyle = secondaryColor;
          ctx.fillRect(selection.x, selection.y, selection.w, selection.h);
        } else {
          ctx.clearRect(selection.x, selection.y, selection.w, selection.h);
        }
        drawStateRef.current = {
          drawing: true,
          button: e.button,
          startX: x,
          startY: y,
          lastX: x,
          lastY: y,
          movingSel: true,
          selMoveOrigin: { x, y },
          floatingData: floating,
          selStartRect: { ...selection },
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
      setSelection(null);
      clearOverlay();
      drawStateRef.current = {
        drawing: true,
        button: e.button,
        startX: x,
        startY: y,
        lastX: x,
        lastY: y,
        movingSel: false,
        selMoveOrigin: null,
        floatingData: null,
        selStartRect: null,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    pushUndo(activeLayerIdx);
    drawStateRef.current = {
      drawing: true,
      button: e.button,
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      movingSel: false,
      selMoveOrigin: null,
      floatingData: null,
      selStartRect: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);

    if (tool === 'pencil') {
      drawPixelLine(ctx, x, y, x, y, Math.max(1, Math.min(8, brushSize)), strokeCol);
      setDirty(true);
      redrawDisplay();
    } else if (tool === 'brush') {
      ctx.save();
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.5, brushSize * 0.9), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      setDirty(true);
      redrawDisplay();
    } else if (tool === 'calligraphy') {
      drawCalligraphyStroke(ctx, x, y, x, y, brushSize, strokeCol);
      setDirty(true);
      redrawDisplay();
    } else if (tool === 'airbrush') {
      drawAirbrush(ctx, x, y, brushSize * 3, strokeCol, 28);
      setDirty(true);
      redrawDisplay();
    } else if (tool === 'eraser') {
      ctx.save();
      if (activeLayerIdx === 0) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(x - brushSize * 2, y - brushSize * 2, brushSize * 4, brushSize * 4);
      } else {
        ctx.clearRect(x - brushSize * 2, y - brushSize * 2, brushSize * 4, brushSize * 4);
      }
      ctx.restore();
      setDirty(true);
      redrawDisplay();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasPoint(e);
    setCursorPos({ x: Math.round(x), y: Math.round(y) });
    const st = drawStateRef.current;
    if (!st.drawing) return;

    const isRight = st.button === 2;
    const strokeCol = isRight ? secondaryColor : primaryColor;
    const fillCol = isRight ? primaryColor : secondaryColor;

    if (tool === 'select') {
      if (st.movingSel && st.selMoveOrigin && st.floatingData && st.selStartRect) {
        const dx = Math.round(x - st.selMoveOrigin.x);
        const dy = Math.round(y - st.selMoveOrigin.y);
        const nx = st.selStartRect.x + dx;
        const ny = st.selStartRect.y + dy;
        redrawDisplay();
        const ov = overlayCanvasRef.current;
        const octx = ov?.getContext('2d');
        if (octx) {
          octx.clearRect(0, 0, octx.canvas.width, octx.canvas.height);
          octx.putImageData(st.floatingData, nx, ny);
          octx.save();
          octx.strokeStyle = '#0067C0';
          octx.setLineDash([5, 4]);
          octx.strokeRect(nx, ny, st.selStartRect.w, st.selStartRect.h);
          octx.restore();
        }
        return;
      }
      drawSelectionMarquee({
        x: Math.round(Math.min(st.startX, x)),
        y: Math.round(Math.min(st.startY, y)),
        w: Math.round(Math.abs(x - st.startX)),
        h: Math.round(Math.abs(y - st.startY)),
      });
      return;
    }

    if (SHAPE_TOOLS.includes(tool as PaintShapeTool)) {
      const ov = overlayCanvasRef.current;
      const octx = ov?.getContext('2d');
      if (octx) {
        octx.clearRect(0, 0, octx.canvas.width, octx.canvas.height);
        drawShapePreview(octx, tool as PaintShapeTool, st.startX, st.startY, x, y, {
          strokeColor: strokeCol,
          fillColor: fillCol,
          lineWidth: brushSize,
          fillMode,
        });
      }
      return;
    }

    const layer = getActiveLayer();
    const ctx = layer.canvas.getContext('2d');
    if (!ctx) return;

    if (tool === 'pencil') {
      drawPixelLine(ctx, st.lastX, st.lastY, x, y, Math.max(1, Math.min(8, brushSize)), strokeCol);
    } else if (tool === 'brush') {
      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = Math.max(2, brushSize * 1.8);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(st.lastX, st.lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
    } else if (tool === 'calligraphy') {
      drawCalligraphyStroke(ctx, st.lastX, st.lastY, x, y, brushSize, strokeCol);
    } else if (tool === 'airbrush') {
      drawAirbrush(ctx, x, y, brushSize * 3, strokeCol, 22);
    } else if (tool === 'eraser') {
      ctx.save();
      ctx.lineWidth = brushSize * 4;
      ctx.lineCap = 'square';
      if (activeLayerIdx === 0) {
        ctx.strokeStyle = fillCol;
        ctx.beginPath();
        ctx.moveTo(st.lastX, st.lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.beginPath();
        ctx.moveTo(st.lastX, st.lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    st.lastX = x;
    st.lastY = y;
    redrawDisplay();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = drawStateRef.current;
    if (!st.drawing) return;
    st.drawing = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const { x, y } = getCanvasPoint(e);
    const isRight = st.button === 2;
    const strokeCol = isRight ? secondaryColor : primaryColor;
    const fillCol = isRight ? primaryColor : secondaryColor;

    if (tool === 'select') {
      if (st.movingSel && st.selMoveOrigin && st.floatingData && st.selStartRect) {
        const dx = Math.round(x - st.selMoveOrigin.x);
        const dy = Math.round(y - st.selMoveOrigin.y);
        const nx = st.selStartRect.x + dx;
        const ny = st.selStartRect.y + dy;
        const layer = getActiveLayer();
        const ctx = layer.canvas.getContext('2d');
        ctx?.putImageData(st.floatingData, nx, ny);
        const nextRect = { x: nx, y: ny, w: st.selStartRect.w, h: st.selStartRect.h };
        setSelection(nextRect);
        drawSelectionMarquee(nextRect);
        setDirty(true);
        redrawDisplay();
      } else {
        const r = {
          x: Math.round(Math.min(st.startX, x)),
          y: Math.round(Math.min(st.startY, y)),
          w: Math.round(Math.abs(x - st.startX)),
          h: Math.round(Math.abs(y - st.startY)),
        };
        if (r.w >= 4 && r.h >= 4) {
          setSelection(r);
          drawSelectionMarquee(r);
        } else {
          setSelection(null);
          clearOverlay();
        }
      }
      st.movingSel = false;
      st.floatingData = null;
      return;
    }

    if (SHAPE_TOOLS.includes(tool as PaintShapeTool)) {
      const layer = getActiveLayer();
      const ctx = layer.canvas.getContext('2d');
      if (ctx) {
        drawShapePreview(ctx, tool as PaintShapeTool, st.startX, st.startY, x, y, {
          strokeColor: strokeCol,
          fillColor: fillCol,
          lineWidth: brushSize,
          fillMode,
        });
      }
      clearOverlay();
      setDirty(true);
      redrawDisplay();
    }
  };

  // Era palette styling
  const palette = is16Bit ? VGA_16 : CLASSIC_28;
  const chromeBg = is16Bit
    ? 'bg-white text-black border-black'
    : isClassic9x
      ? 'bg-[#C0C0C0] text-black border-[#808080]'
      : isXP
        ? 'bg-[#ECE9D8] text-black border-[#ACA899]'
        : isAero
          ? 'bg-gradient-to-b from-[#EDF4FC] to-[#DCE8F6] text-slate-900 border-[#9AB3CE]'
          : isModernDark
            ? 'bg-[#202024] text-slate-100 border-white/12'
            : isWin11
              ? 'bg-[#F3F5F9] text-slate-900 border-black/10'
              : 'bg-[#F5F6F7] text-slate-900 border-[#DADADA]';

  const toolBtnCls = (active: boolean) =>
    is16Bit
      ? active
        ? 'bg-black text-white border border-black'
        : 'bg-white text-black border border-black hover:bg-neutral-200'
      : isClassic9x || isXP
        ? active
          ? 'bg-white border-2 border-t-[#404040] border-l-[#404040] border-r-white border-b-white shadow-inner'
          : 'border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] hover:bg-white/60'
        : isWin11
          ? active
            ? 'bg-[#0067C0] text-white rounded-lg shadow-sm'
            : isModernDark
              ? 'hover:bg-white/10 rounded-lg'
              : 'hover:bg-black/8 rounded-lg'
          : active
            ? 'bg-sky-200/80 border border-sky-500 text-sky-950 rounded-sm'
            : 'border border-transparent hover:bg-black/8 rounded-sm';

  const stageBg = isModernDark
    ? 'bg-[#121216]'
    : is16Bit
      ? 'bg-[#008080]'
      : isClassic9x || isXP
        ? 'bg-[#808080]'
        : 'bg-[#DCE3EE]';

  const CLASSIC_TOOLS: PaintToolId[] = [
    'select', 'eraser', 'fill', 'eyedropper', 'magnifier', 'pencil',
    'brush', 'calligraphy', 'airbrush', 'text', 'line', 'curve',
    'rect', 'roundrect', 'ellipse', 'triangle', 'star', 'arrow',
  ];

  const pixelGridStyle: React.CSSProperties | undefined =
    showGrid && zoom >= 4
      ? {
          backgroundImage:
            'linear-gradient(to right, rgba(0,0,0,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.18) 1px, transparent 1px)',
          backgroundSize: `${zoom}px ${zoom}px`,
        }
      : undefined;

  return (
    <div
      data-testid="paint-app"
      className={`h-full w-full min-h-0 flex flex-col select-none text-xs overflow-hidden ${chromeBg}`}
      onPointerDown={() => {
        if (openMenu) setOpenMenu(null);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files?.[0];
        handleImportPcFile(f);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleImportPcFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Classic Menu Bar (Win 1.0–XP) */}
      {(is16Bit || isClassic9x || isXP) && (
        <div className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 border-b border-black/20 relative z-30 overflow-x-auto whitespace-nowrap">
          {(
            [
              ['file', isFa ? 'فایل' : 'File'],
              ['edit', isFa ? 'ویرایش' : 'Edit'],
              ['view', isFa ? 'نما' : 'View'],
              ['image', isFa ? 'تصویر' : 'Image'],
              ['filters', isFa ? 'فیلترها' : 'Filters'],
            ] as const
          ).map(([id, label]) => (
            <div key={id} className="relative">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setOpenMenu((m) => (m === id ? null : id))}
                className={`px-2 py-0.5 cursor-pointer ${openMenu === id ? 'bg-[#000080] text-white' : 'hover:bg-black/10'}`}
              >
                {label}
              </button>
              {openMenu === id && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute start-0 top-full w-52 bg-white text-black border border-black shadow-xl py-1 text-[11px] z-50"
                >
                  {id === 'file' && (
                    <>
                      <button type="button" onClick={handleNewCanvas} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'جدید' : 'New'}</button>
                      <button type="button" onClick={() => { setOpenMenu(null); setDialogMode('open'); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'باز کردن از VFS...' : 'Open from VFS...'}</button>
                      <button type="button" onClick={() => { setOpenMenu(null); fileInputRef.current?.click(); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'وارد کردن عکس از کامپیوتر...' : 'Import Photo from PC...'}</button>
                      <div className="my-1 border-t border-black/15" />
                      <button type="button" onClick={() => { setOpenMenu(null); handleSaveToVfs(false); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between"><span>{isFa ? 'ذخیره' : 'Save'}</span><span className="opacity-60">Ctrl+S</span></button>
                      <button type="button" onClick={() => { setOpenMenu(null); handleSaveToVfs(true); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'ذخیره به نام...' : 'Save As...'}</button>
                      <button type="button" onClick={() => { setOpenMenu(null); handleExportPng(); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'خروجی PNG به کامپیوتر' : 'Export PNG to PC'}</button>
                      <div className="my-1 border-t border-black/15" />
                      <button type="button" onClick={() => { setOpenMenu(null); handleSetWallpaper(); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer font-semibold">{isFa ? 'تنظیم به عنوان پس‌زمینه' : 'Set as Desktop Background'}</button>
                    </>
                  )}
                  {id === 'edit' && (
                    <>
                      <button type="button" onClick={() => { setOpenMenu(null); handleUndo(); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between"><span>{isFa ? 'لغو (Undo)' : 'Undo'}</span><span className="opacity-60">Ctrl+Z</span></button>
                      <button type="button" onClick={() => { setOpenMenu(null); handleRedo(); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between"><span>{isFa ? 'تکرار (Redo)' : 'Redo'}</span><span className="opacity-60">Ctrl+Y</span></button>
                      <button type="button" onClick={() => { setOpenMenu(null); handleClearActiveLayer(); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'پاک کردن بوم' : 'Clear Image'}</button>
                    </>
                  )}
                  {id === 'view' && (
                    <>
                      {([1, 2, 4, 8] as const).map((z) => (
                        <button key={z} type="button" onClick={() => { setOpenMenu(null); setZoom(z); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                          {zoom === z ? '• ' : ''}{z * 100}%
                        </button>
                      ))}
                      <div className="my-1 border-t border-black/15" />
                      <button type="button" onClick={() => { setOpenMenu(null); setShowGrid((g) => !g); }} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                        {showGrid ? '[x] ' : ''}{isFa ? 'شبکه پیکسلی (Pixel Grid)' : 'Pixel Grid'}
                      </button>
                    </>
                  )}
                  {id === 'image' && (
                    <>
                      <button type="button" onClick={handleCropToSelection} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'برش به انتخاب (Crop)' : 'Crop to Selection'}</button>
                      <button type="button" onClick={() => handleTransform('rotate90')} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'چرخش ۹۰° راست' : 'Rotate 90° Right'}</button>
                      <button type="button" onClick={() => handleTransform('flipH')} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'قرینه افقی' : 'Flip Horizontal'}</button>
                      <button type="button" onClick={() => handleTransform('flipV')} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">{isFa ? 'قرینه عمودی' : 'Flip Vertical'}</button>
                    </>
                  )}
                  {id === 'filters' && FILTER_OPTIONS.map((f) => (
                    <button key={f.id} type="button" onClick={() => handleApplyFilter(f.id)} className="w-full text-start px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                      {isFa ? f.labelFa : f.labelEn}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={handleSetWallpaper}
            className="ms-auto px-2 py-0.5 text-[10.5px] font-semibold bg-[#000080] text-white cursor-pointer shrink-0"
          >
            {isFa ? 'تنظیم پس‌زمینه' : 'Set Wallpaper'}
          </button>
        </div>
      )}

      {/* Modern Ribbon / Win 11 Fluent 2 Top Toolbar */}
      {(isRibbonEra || isWin11) && (
        <div className="shrink-0 border-b border-current/12 relative z-30">
          {/* Quick Action Strip */}
          <div className="flex items-center gap-1 px-2 py-1 border-b border-current/10 overflow-x-auto whitespace-nowrap">
            {isRibbonEra && (
              <>
                <button type="button" onClick={() => setRibbonTab('home')} className={`px-2.5 py-0.5 rounded-t text-[11px] font-semibold cursor-pointer ${ribbonTab === 'home' ? 'bg-sky-600 text-white' : 'hover:bg-black/8'}`}>
                  {isFa ? 'خانه' : 'Home'}
                </button>
                <button type="button" onClick={() => setRibbonTab('view')} className={`px-2.5 py-0.5 rounded-t text-[11px] font-semibold cursor-pointer ${ribbonTab === 'view' ? 'bg-sky-600 text-white' : 'hover:bg-black/8'}`}>
                  {isFa ? 'نما' : 'View'}
                </button>
                <span className="h-4 w-px bg-current/15 mx-1" />
              </>
            )}
            <button type="button" onClick={handleNewCanvas} className="px-2 py-0.5 rounded hover:bg-black/10 text-[11px] cursor-pointer">{isFa ? 'جدید' : 'New'}</button>
            <button type="button" onClick={() => setDialogMode('open')} className="px-2 py-0.5 rounded hover:bg-black/10 text-[11px] cursor-pointer">{isFa ? 'باز کردن' : 'Open'}</button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="px-2 py-0.5 rounded hover:bg-black/10 text-[11px] cursor-pointer">{isFa ? 'عکس از PC' : 'Import PC'}</button>
            <button type="button" onClick={() => handleSaveToVfs(false)} className="px-2 py-0.5 rounded hover:bg-black/10 text-[11px] font-semibold cursor-pointer">{isFa ? 'ذخیره VFS' : 'Save VFS'}</button>
            <button type="button" onClick={handleExportPng} className="px-2 py-0.5 rounded hover:bg-black/10 text-[11px] cursor-pointer">{isFa ? 'دانلود PNG' : 'Export PNG'}</button>
            <span className="h-4 w-px bg-current/15 mx-1" />
            <button type="button" disabled={undoCount === 0} onClick={handleUndo} className="px-2 py-0.5 rounded hover:bg-black/10 disabled:opacity-35 text-[11px] cursor-pointer">Undo ({undoCount})</button>
            <button type="button" disabled={redoCount === 0} onClick={handleRedo} className="px-2 py-0.5 rounded hover:bg-black/10 disabled:opacity-35 text-[11px] cursor-pointer">Redo</button>
            <div className="ms-auto flex items-center gap-1.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((v) => !v)}
                  className={`px-2.5 py-0.5 text-[11px] font-semibold border border-current/20 cursor-pointer ${isWin11 ? 'rounded-lg' : 'rounded-sm'} ${filtersOpen ? 'bg-indigo-600 text-white' : 'hover:bg-black/8'}`}
                >
                  {isFa ? 'فیلترها' : 'Filters'}
                </button>
                {filtersOpen && (
                  <div className={`absolute end-0 top-full mt-1 w-48 p-1.5 shadow-2xl border z-50 space-y-0.5 ${isModernDark ? 'bg-[#2B2B30] border-white/15 rounded-xl text-white' : 'bg-white border-black/15 rounded-xl text-slate-900'}`}>
                    {FILTER_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleApplyFilter(f.id)}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-sky-500 hover:text-white text-[11px] cursor-pointer"
                      >
                        {isFa ? f.labelFa : f.labelEn}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {isWin11 && (
                <button
                  type="button"
                  onClick={() => setLayersOpen((v) => !v)}
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border border-current/20 cursor-pointer ${layersOpen ? 'bg-[#0067C0] text-white' : 'hover:bg-black/8'}`}
                >
                  {isFa ? `لایه‌ها (${layersUi.length})` : `Layers (${layersUi.length})`}
                </button>
              )}
              <button
                type="button"
                onClick={handleSetWallpaper}
                className={`px-2.5 py-0.5 text-[11px] font-semibold bg-[#0067C0] text-white hover:brightness-110 cursor-pointer ${isWin11 ? 'rounded-lg' : 'rounded-sm'}`}
              >
                {isFa ? 'پس‌زمینه دسکتاپ' : 'Set Wallpaper'}
              </button>
            </div>
          </div>

          {/* Ribbon Home / Fluent Tool Deck */}
          {ribbonTab === 'home' || isWin11 ? (
            <div className="flex items-center gap-2.5 px-2.5 py-1.5 overflow-x-auto">
              {/* Image Group */}
              <div className="flex flex-col items-center gap-0.5 pe-2.5 border-e border-current/12 shrink-0">
                <div className="flex items-center gap-1">
                  <button type="button" onClick={handleCropToSelection} title="Crop to Selection" className="px-1.5 py-1 text-[10px] rounded border border-current/15 hover:bg-black/8 cursor-pointer">Crop</button>
                  <button type="button" onClick={() => handleTransform('rotate90')} title="Rotate 90°" className="px-1.5 py-1 text-[10px] rounded border border-current/15 hover:bg-black/8 cursor-pointer">90°</button>
                  <button type="button" onClick={() => handleTransform('flipH')} title="Flip Horizontal" className="px-1.5 py-1 text-[10px] rounded border border-current/15 hover:bg-black/8 cursor-pointer">FlipH</button>
                  <button type="button" onClick={() => handleTransform('flipV')} title="Flip Vertical" className="px-1.5 py-1 text-[10px] rounded border border-current/15 hover:bg-black/8 cursor-pointer">FlipV</button>
                </div>
                <span className="text-[9px] opacity-60">Image</span>
              </div>

              {/* Tools & Brushes */}
              <div className="flex flex-col items-center gap-0.5 pe-2.5 border-e border-current/12 shrink-0">
                <div className="grid grid-cols-5 gap-0.5">
                  {(['select', 'pencil', 'brush', 'calligraphy', 'airbrush', 'eraser', 'fill', 'eyedropper', 'text', 'magnifier'] as PaintToolId[]).map((t) => (
                    <button key={t} type="button" title={TOOL_LABELS[t]} onClick={() => setTool(t)} className={`w-6 h-6 flex items-center justify-center cursor-pointer ${toolBtnCls(tool === t)}`}>
                      <ToolIcon tool={t} size={13} />
                    </button>
                  ))}
                </div>
                <span className="text-[9px] opacity-60">Tools &amp; Brushes</span>
              </div>

              {/* Shapes */}
              <div className="flex flex-col items-center gap-0.5 pe-2.5 border-e border-current/12 shrink-0">
                <div className="grid grid-cols-4 gap-0.5">
                  {SHAPE_TOOLS.map((s) => (
                    <button key={s} type="button" title={TOOL_LABELS[s]} onClick={() => setTool(s)} className={`w-6 h-6 flex items-center justify-center cursor-pointer ${toolBtnCls(tool === s)}`}>
                      <ToolIcon tool={s} size={13} />
                    </button>
                  ))}
                </div>
                <span className="text-[9px] opacity-60">Shapes</span>
              </div>

              {/* Size & Fill Mode */}
              <div className="flex flex-col gap-1 pe-2.5 border-e border-current/12 shrink-0 min-w-[100px]">
                <label className="flex items-center gap-1.5 text-[10px]">
                  <span>Size {brushSize}px</span>
                  <input type="range" min={1} max={18} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-16" />
                </label>
                <div className="flex gap-1 text-[9.5px]">
                  {(['outline', 'fill', 'both'] as ShapeFillMode[]).map((m) => (
                    <button key={m} type="button" onClick={() => setFillMode(m)} className={`px-1.5 py-0.5 rounded border cursor-pointer capitalize ${fillMode === m ? 'bg-sky-600 text-white border-sky-600' : 'border-current/20 hover:bg-black/8'}`}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="relative w-8 h-8">
                    <div className="w-5 h-5 border border-black/40 absolute bottom-0 end-0 shadow-sm" style={{ background: secondaryColor }} title="Color 2 (Right-click)" />
                    <div className="w-5 h-5 border-2 border-white ring-1 ring-black/40 absolute top-0 start-0 shadow" style={{ background: primaryColor }} title="Color 1 (Left-click)" />
                  </div>
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} title="Edit Color 1" className="w-8 h-4 cursor-pointer border-0 bg-transparent p-0" />
                </div>
                <div className="grid grid-cols-10 gap-0.5">
                  {palette.slice(0, 20).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPrimaryColor(c)}
                      onContextMenu={(e) => { e.preventDefault(); setSecondaryColor(c); }}
                      style={{ background: c }}
                      className={`w-4 h-4 border cursor-pointer ${primaryColor.toUpperCase() === c.toUpperCase() ? 'ring-2 ring-sky-500 border-white' : 'border-black/30'}`}
                      title={c}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-3 py-2 overflow-x-auto text-[11px]">
              <span className="font-semibold">Zoom:</span>
              {([1, 2, 4, 8] as const).map((z) => (
                <button key={z} type="button" onClick={() => setZoom(z)} className={`px-2 py-0.5 rounded border cursor-pointer ${zoom === z ? 'bg-sky-600 text-white border-sky-600' : 'border-current/20'}`}>
                  {z * 100}%
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
                <span>{isFa ? 'شبکه پیکسلی' : 'Gridlines'}</span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Classic 2-Column Left Toolbox (Win 1.0–XP) */}
        {(is16Bit || isClassic9x || isXP) && (
          <div className="w-[58px] shrink-0 p-1 flex flex-col gap-1 border-e border-black/25 overflow-y-auto">
            <div className="grid grid-cols-2 gap-0.5">
              {CLASSIC_TOOLS.map((t) => (
                <button key={t} type="button" title={TOOL_LABELS[t]} onClick={() => setTool(t)} className={`w-6 h-6 flex items-center justify-center cursor-pointer ${toolBtnCls(tool === t)}`}>
                  <ToolIcon tool={t} size={13} />
                </button>
              ))}
            </div>
            <div className="mt-1 p-1 border border-inset border-[#808080] bg-white/60 flex flex-col items-center gap-1">
              <span className="text-[9px]">{brushSize}px</span>
              <input type="range" min={1} max={14} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-10" />
              <div className="flex flex-col gap-0.5 w-full">
                {(['outline', 'fill', 'both'] as ShapeFillMode[]).map((m) => (
                  <button key={m} type="button" onClick={() => setFillMode(m)} className={`w-full py-0.5 text-[8px] capitalize border cursor-pointer ${fillMode === m ? 'bg-[#000080] text-white border-[#000080]' : 'border-black/30'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Canvas Stage */}
        <div
          className={`flex-1 min-w-0 min-h-0 overflow-auto p-3 flex items-start justify-start relative ${stageBg}`}
          style={{ touchAction: 'none' }}
        >
          {dragOver && (
            <div className="pointer-events-none absolute inset-3 z-40 rounded-xl border-2 border-dashed border-sky-400 bg-sky-500/20 flex items-center justify-center text-white font-bold text-sm">
              {isFa ? 'تصویر را اینجا رها کنید تا وارد بوم شود' : 'Drop image here to open in Paint'}
            </div>
          )}

          <div
            className="relative bg-white shadow-xl border border-black/35 shrink-0"
            style={{
              width: canvasSize.w * zoom,
              height: canvasSize.h * zoom,
              backgroundImage:
                'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          >
            <canvas
              ref={displayCanvasRef}
              width={canvasSize.w}
              height={canvasSize.h}
              className="absolute inset-0 w-full h-full"
              style={{ imageRendering: zoom >= 2 ? 'pixelated' : 'auto' }}
            />
            <canvas
              ref={overlayCanvasRef}
              width={canvasSize.w}
              height={canvasSize.h}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute inset-0 w-full h-full cursor-crosshair"
              style={{
                touchAction: 'none',
                imageRendering: zoom >= 2 ? 'pixelated' : 'auto',
                ...pixelGridStyle,
              }}
            />

            {/* Floating Inline Text Editor (supports Persian Vazirmatn!) */}
            {textDraft && (
              <div
                className="absolute z-30 p-1 bg-white/95 border border-sky-600 shadow-lg flex flex-col gap-1"
                style={{ left: Math.min(textDraft.x * zoom, Math.max(0, canvasSize.w * zoom - 190)), top: textDraft.y * zoom }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1 text-[10px] text-black">
                  <input type="number" min={10} max={72} value={textFontSize} onChange={(e) => setTextFontSize(Math.max(10, Math.min(72, Number(e.target.value))))} className="w-11 px-1 border border-slate-400" />
                  <button type="button" onClick={() => setTextBold((b) => !b)} className={`px-1.5 font-bold border cursor-pointer ${textBold ? 'bg-sky-600 text-white' : 'border-slate-400'}`}>B</button>
                  <button type="button" onClick={commitTextDraft} className="px-1.5 bg-emerald-600 text-white font-semibold cursor-pointer">OK</button>
                  <button type="button" onClick={() => setTextDraft(null)} className="px-1.5 border border-slate-400 cursor-pointer">×</button>
                </div>
                <textarea
                  autoFocus
                  value={textDraft.value}
                  onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
                  rows={2}
                  placeholder={isFa ? 'متن را بنویسید...' : 'Type text...'}
                  className="w-44 px-1.5 py-0.5 text-black border border-slate-400 outline-none select-text"
                  style={{ fontSize: 13, fontFamily: 'Vazirmatn, Segoe UI, sans-serif' }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Win 11 Real Layers Panel (up to 3 layers) */}
        {isWin11 && layersOpen && (
          <aside className={`w-48 shrink-0 border-s border-current/12 p-2.5 flex flex-col gap-2 overflow-y-auto ${isModernDark ? 'bg-[#1B1B1F]' : 'bg-white/95'}`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[11px]">{isFa ? 'لایه‌ها' : 'Layers'}</span>
              <div className="flex gap-1">
                <button type="button" disabled={layersUi.length >= 3} onClick={handleAddLayer} className="px-1.5 py-0.5 rounded bg-[#0067C0] text-white text-[10px] disabled:opacity-35 cursor-pointer">+</button>
                <button type="button" disabled={activeLayerIdx <= 0} onClick={handleMergeDown} title="Merge Down" className="px-1.5 py-0.5 rounded border border-current/20 text-[10px] disabled:opacity-35 cursor-pointer">Merge</button>
              </div>
            </div>
            <div className="space-y-1.5">
              {[...layersUi].reverse().map((l, revIdx) => {
                const realIdx = layersUi.length - 1 - revIdx;
                const active = realIdx === activeLayerIdx;
                return (
                  <div
                    key={l.id}
                    onClick={() => setActiveLayerIdx(realIdx)}
                    className={`p-2 rounded-lg border cursor-pointer space-y-1.5 ${active ? 'border-[#0067C0] bg-[#0067C0]/12' : 'border-current/12 hover:bg-black/5'}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[11px] truncate">{l.name}</span>
                      <button
                        type="button"
                        title="Toggle visibility"
                        onClick={(e) => {
                          e.stopPropagation();
                          layersRef.current[realIdx].visible = !layersRef.current[realIdx].visible;
                          syncLayerUi();
                          redrawDisplay();
                        }}
                        className="px-1 py-0.5 text-[9.5px] rounded border border-current/20 cursor-pointer"
                      >
                        {l.visible ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5 text-[9.5px] opacity-80">
                      <span>{Math.round(l.opacity * 100)}%</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(l.opacity * 100)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          layersRef.current[realIdx].opacity = Number(e.target.value) / 100;
                          syncLayerUi();
                          redrawDisplay();
                        }}
                        className="w-full"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={handleClearActiveLayer} className="mt-auto py-1 rounded-lg border border-current/20 text-[10.5px] hover:bg-rose-500/15 hover:text-rose-600 cursor-pointer">
              {isFa ? 'پاک کردن لایه فعال' : 'Clear Active Layer'}
            </button>
          </aside>
        )}
      </div>

      {/* Classic Bottom Color Palette Bar (Win 1.0–XP) */}
      {(is16Bit || isClassic9x || isXP) && (
        <div className="shrink-0 px-2 py-1.5 border-t border-black/25 flex items-center gap-2 overflow-x-auto">
          <div className="relative w-8 h-8 shrink-0 border border-inset border-[#808080] bg-white">
            <div className="w-4 h-4 border border-black/40 absolute bottom-0.5 end-0.5" style={{ background: secondaryColor }} title="Color 2 (Right-click)" />
            <div className="w-4 h-4 border border-black absolute top-0.5 start-0.5" style={{ background: primaryColor }} title="Color 1 (Left-click)" />
          </div>
          <div className={`grid gap-0.5 shrink-0 ${is16Bit ? 'grid-cols-8' : 'grid-cols-14'}`}>
            {palette.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPrimaryColor(c)}
                onContextMenu={(e) => { e.preventDefault(); setSecondaryColor(c); }}
                style={{ background: c }}
                className="w-4 h-4 border border-black/60 cursor-pointer"
                title={c}
              />
            ))}
          </div>
          <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} title="Custom Color" className="w-6 h-6 cursor-pointer shrink-0 border-0 bg-transparent p-0" />
        </div>
      )}

      {/* Status Bar */}
      <div className="shrink-0 px-2.5 py-0.5 border-t border-current/15 flex items-center justify-between gap-2 text-[10px] font-mono">
        <div className="flex items-center gap-3">
          <span>{cursorPos ? `${cursorPos.x}, ${cursorPos.y}px` : '—'}</span>
          <span>{canvasSize.w} × {canvasSize.h}px</span>
          <span>{zoom * 100}%</span>
        </div>
        <span className="truncate font-sans font-semibold text-sky-600 dark:text-sky-400">
          {statusFlash ?? (isFa ? 'درگ عکس از PC یا کلیک راست برای رنگ دوم' : 'Drop PC photo onto canvas · Right-click for Color 2')}
        </span>
      </div>

      {/* VFS Open / Save As Dialog */}
      <VfsFileDialog
        open={dialogMode !== null}
        mode={dialogMode ?? 'open'}
        era={era}
        darkMode={darkMode === 1}
        isFa={isFa}
        initialDirId={VFS_IDS.pictures}
        defaultFileName={fileName.toLowerCase().endsWith('.png') ? fileName : `${fileName.replace(/\.[^.]+$/, '')}.png`}
        filter="image"
        onCancel={() => setDialogMode(null)}
        onConfirm={(res) => {
          const curMode = dialogMode;
          setDialogMode(null);
          if (curMode === 'open' && res.nodeId) {
            const node = vfsGetNode(res.nodeId);
            if (node?.content) {
              const src = node.content.startsWith('data:image/')
                ? node.content
                : node.content.trim().startsWith('<svg')
                  ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(node.content)}`
                  : '';
              if (src) loadImageSourceOntoCanvas(src, node.name, node.id);
            }
          } else if (curMode === 'save' && displayCanvasRef.current) {
            const dataUrl = encodeCanvasForVfs(displayCanvasRef.current);
            const saveName = res.fileName.toLowerCase().endsWith('.png') ? res.fileName : `${res.fileName}.png`;
            if (res.nodeId) {
              vfsWriteFile(res.nodeId, dataUrl);
              setFileId(res.nodeId);
              setFileName(saveName);
            } else {
              const created = vfsCreateFile(res.parentId, saveName, dataUrl, 'image');
              if (created) {
                setFileId(created.id);
                setFileName(created.name);
              }
            }
            setDirty(false);
            flash(isFa ? 'در VFS ذخیره شد' : 'Saved to VFS');
            emitOsNotification({
              title: isFa ? 'اثر نقاشی ذخیره شد' : 'Artwork Saved to VFS',
              body: saveName,
              appName: 'Paint',
              iconKind: 'system',
            });
          }
        }}
      />
    </div>
  );
};
