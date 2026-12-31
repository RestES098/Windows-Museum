/**
 * Phase 5B-1 / 5G-2C: Era-Authentic Image Viewer (`Windows Picture and Fax Viewer` / `Photo Viewer` / `Photos`)
 * Floating draggable & resizable window in the unified global z-stack (NO dimmed blocking backdrop).
 * Supports Zoom 50%-200%, Rotate 90deg, Export/Download, Edit in Paint, and 1-Click Set as Desktop Wallpaper.
 * Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { useVFS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  VFS_IMAGE_VIEWER_EVENT,
  exportNodeToRealPc,
  resetCustomWallpaper,
  setCustomWallpaperDataUrl,
  useVfs,
} from '../../system/vfsStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';

export const VfsFileViewerModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const { nodes } = useVfs();

  const [nodeId, setNodeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  const win = useWindowDragResize({
    open: Boolean(nodeId),
    defaultWidth: 780,
    defaultHeight: 540,
    minWidth: 360,
    minHeight: 280,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<{ nodeId?: string }>).detail?.nodeId;
      if (!id) return;
      const latestNodes = useVFS.getState().nodes;
      if (latestNodes[id]) {
        setNodeId(id);
        setZoom(100);
        setRotation(0);
        win.bringToFront();
      }
    };
    window.addEventListener(VFS_IMAGE_VIEWER_EVENT, onOpen);
    return () => window.removeEventListener(VFS_IMAGE_VIEWER_EVENT, onOpen);
  }, [win.bringToFront]);

  useEffect(() => {
    if (!nodeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNodeId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nodeId]);

  const node = nodeId ? nodes[nodeId] : undefined;
  if (!nodeId || !node) return null;

  const raw = node.content ?? '';
  const src = raw.startsWith('data:image/')
    ? raw
    : raw.trim().startsWith('<svg')
      ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`
      : '';

  const isModernDark = (era === '10' || era === '11') && darkMode === 1;
  const appTitle =
    era === 'xp'
      ? 'Windows Picture and Fax Viewer'
      : era === 'vista' || era === '7'
        ? 'Windows Photo Viewer'
        : era === '10' || era === '11'
          ? 'Photos'
          : isFa
            ? 'نمایشگر تصویر'
            : 'Image Viewer';

  const handleSetWallpaper = () => {
    if (!src) return;
    setCustomWallpaperDataUrl(src);
    emitOsNotification({
      title: isFa ? 'پس‌زمینه دسکتاپ تغییر کرد' : 'Desktop Wallpaper Updated',
      body: isFa
        ? `${node.name} به عنوان پس‌زمینه دسکتاپ تنظیم شد.`
        : `${node.name} is now set as your desktop background.`,
      appName: appTitle,
      iconKind: 'system',
    });
  };

  const handleResetWallpaper = () => {
    resetCustomWallpaper();
    emitOsNotification({
      title: isFa ? 'پس‌زمینه پیش‌فرض بازگردانی شد' : 'Default Wallpaper Restored',
      body: isFa ? 'تصویر پس‌زمینه اصلی دوره بازگردانده شد.' : 'Restored the era default desktop wallpaper.',
      appName: appTitle,
      iconKind: 'system',
    });
  };

  return (
    <div
      data-testid="vfs-image-viewer"
      dir={isFa ? 'rtl' : 'ltr'}
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className={`flex flex-col overflow-hidden shadow-2xl border ${
        isModernDark
          ? 'bg-[#1F1F1F] text-white border-white/15 rounded-xl'
          : era === '11'
            ? 'bg-[#F3F3F3] text-slate-900 border-black/15 rounded-xl'
            : era === 'xp'
              ? 'bg-[#EEF2FB] text-slate-900 border-2 border-[#0054E3] rounded-t-lg'
              : era === '95' || era === '3.1' || era === '1.0'
                ? 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
                : 'bg-[#F0F0F0] text-slate-900 border-2 border-slate-500'
      }`}
    >
      {/* Draggable Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="shrink-0 px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-semibold cursor-move select-none"
        style={{
          background:
            era === 'xp'
              ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
              : era === 'vista' || era === '7'
                ? 'linear-gradient(180deg, #1E3240 0%, #0E1B24 100%)'
                : era === '95' || era === '3.1'
                  ? '#000080'
                  : era === '1.0'
                    ? '#0000AA'
                    : isModernDark
                      ? '#181818'
                      : '#E6E9EE',
          color:
            era === 'xp' || era === 'vista' || era === '7' || era === '95' || era === '3.1' || era === '1.0' || isModernDark
              ? '#FFFFFF'
              : '#111111',
        }}
      >
        <span className="truncate">
          {node.name} — {appTitle}
        </span>
        <div className="flex items-center gap-1 shrink-0" data-no-drag="true">
          <button
            type="button"
            onClick={win.toggleMaximize}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/20 cursor-pointer"
            aria-label="Maximize"
            title={win.maximized ? 'Restore' : 'Maximize'}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4">
              {win.maximized ? (
                <>
                  <rect x="2.5" y="1" width="6.5" height="6.5" />
                  <rect x="1" y="2.5" width="6.5" height="6.5" />
                </>
              ) : (
                <rect x="1.5" y="1.5" width="7" height="7" />
              )}
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setNodeId(null)}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-red-600 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <svg width="11" height="11" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      {/* Canvas Stage */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center overflow-auto p-4 ${
          isModernDark ? 'bg-[#121212]' : 'bg-[#D8DEE8]'
        }`}
      >
        {src ? (
          <img
            src={src}
            alt={node.name}
            className="max-w-full max-h-full object-contain transition-transform duration-150 shadow-lg bg-white"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
            }}
          />
        ) : (
          <div className="text-xs opacity-65">
            {isFa ? 'فرمت تصویر قابل نمایش نیست.' : 'Unable to preview image data.'}
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div
        className={`shrink-0 px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-t text-[11px] ${
          isModernDark ? 'bg-[#1B1B1B] border-white/10' : 'bg-[#EEF2F6] border-black/15'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(50, z - 25))}
            className="px-2.5 py-1 border border-black/20 rounded hover:bg-black/10 cursor-pointer font-bold"
            title="Zoom Out"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => setZoom(100)}
            className="px-2 py-1 border border-black/20 rounded hover:bg-black/10 cursor-pointer font-mono"
            title="Reset Zoom"
          >
            {zoom}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(200, z + 25))}
            className="px-2.5 py-1 border border-black/20 rounded hover:bg-black/10 cursor-pointer font-bold"
            title="Zoom In"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="px-2.5 py-1 border border-black/20 rounded hover:bg-black/10 cursor-pointer flex items-center gap-1"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M13 8a5 5 0 1 1-1.6-3.7L13 6" />
              <path d="M13 2.5V6H9.5" />
            </svg>
            <span>90 deg</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pe-4">
          <button
            type="button"
            onClick={() => {
              useWindowManager.getState().open('paint', { fileId: node.id }, { w: 860, h: 560 });
              setNodeId(null);
            }}
            className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold hover:brightness-110 cursor-pointer"
          >
            {isFa ? 'ویرایش در نقاشی' : 'Edit in Paint'}
          </button>
          <button
            type="button"
            onClick={handleSetWallpaper}
            className="px-3 py-1 rounded bg-[#0067C0] text-white font-semibold hover:brightness-110 cursor-pointer"
          >
            {isFa ? 'تنظیم به عنوان پس‌زمینه' : 'Set as Desktop Wallpaper'}
          </button>
          <button
            type="button"
            onClick={handleResetWallpaper}
            className="px-2.5 py-1 rounded border border-black/20 hover:bg-black/10 cursor-pointer"
          >
            {isFa ? 'بازنشانی پس‌زمینه' : 'Reset Default'}
          </button>
          <button
            type="button"
            onClick={() => exportNodeToRealPc(node.id)}
            className="px-2.5 py-1 rounded border border-black/20 hover:bg-black/10 cursor-pointer flex items-center gap-1"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M8 2v8M4.5 6.8L8 10.3l3.5-3.5M2.5 13h11" />
            </svg>
            <span>{isFa ? 'دانلود' : 'Download'}</span>
          </button>
        </div>
      </div>

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isModernDark} />}
    </div>
  );
};
