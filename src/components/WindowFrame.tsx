import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { playSnapPop } from '../browser/retroBrowserAudio';
import { useRealismStore } from './realismStore';
import { EraIcon } from '../eras/icons';
import { emitWireframeDrag, emitZoomRect } from '../shell/WindowPhysics';
import { APP_META } from '../kernel/appMeta';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { computeTiling, workArea } from '../kernel/geometry';
import { SIM_REG_PATH, getValue, useRegistry } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { Rect, SnapZone, WindowState } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { emitOsNotification } from '../system/EraNotificationToast';
import { SnapLayoutsFlyout } from '../system/SnapOverlayEffects';
import { FLASH_WINDOW_EVENT } from '../system/shellVerbRegistry';
import { getSystemSettings } from '../system/systemSettingsStore';
import {
  createAeroShakeDetector,
  detectEdgeSnapZone,
  supportsAeroShake,
  supportsAeroSnap,
} from '../system/windowSnapEngine';

interface WindowFrameProps {
  win: WindowState;
  active: boolean;
  hidden?: boolean;
  tiledRect?: Rect;
  tileIds?: string[];
  maximizedTopClearance?: number;
  onSnapPreview: (zone: SnapZone | null) => void;
  children: React.ReactNode;
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const RESIZE_HANDLES: Array<{ dir: ResizeDir; style: React.CSSProperties }> = [
  { dir: 'n', style: { top: -3, left: 8, right: 8, height: 6, cursor: 'ns-resize' } },
  { dir: 's', style: { bottom: -3, left: 8, right: 8, height: 6, cursor: 'ns-resize' } },
  { dir: 'w', style: { left: -3, top: 8, bottom: 8, width: 6, cursor: 'ew-resize' } },
  { dir: 'e', style: { right: -3, top: 8, bottom: 8, width: 6, cursor: 'ew-resize' } },
  { dir: 'nw', style: { top: -4, left: -4, width: 10, height: 10, cursor: 'nwse-resize' } },
  { dir: 'ne', style: { top: -4, right: -4, width: 10, height: 10, cursor: 'nesw-resize' } },
  { dir: 'sw', style: { bottom: -4, left: -4, width: 10, height: 10, cursor: 'nesw-resize' } },
  { dir: 'se', style: { bottom: -4, right: -4, width: 10, height: 10, cursor: 'nwse-resize' } },
];

export const WindowFrame: React.FC<WindowFrameProps> = ({
  win,
  active,
  hidden = false,
  tiledRect,
  tileIds,
  maximizedTopClearance = 0,
  onSnapPreview,
  children,
}) => {
  const era = useSystem((s) => s.era);
  const xray = useSystem((s) => s.xray);
  const aeroPeek = useSystem((s) => s.aeroPeek);
  const cfg = ERA_CONFIG[era];
  const meta = APP_META[win.appId];
  const isTiling = !cfg.overlap && Boolean(tiledRect);
  const frameRef = useRef<HTMLDivElement>(null);
  const [snapPopupOpen, setSnapPopupOpen] = useState(false);
  const [ctrlMenuOpen, setCtrlMenuOpen] = useState(false);
  const [flashPulse, setFlashPulse] = useState(false);
  const snapShowTimer = useRef<number | null>(null);
  const snapHideTimer = useRef<number | null>(null);

  useEffect(() => {
    let timers: number[] = [];
    const clearAll = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    };
    const onFlash = (ev: Event) => {
      const detail = (ev as CustomEvent<{ windowId?: string }>).detail;
      if (detail?.windowId !== win.id) return;
      clearAll();
      setFlashPulse(true);
      timers.push(window.setTimeout(() => setFlashPulse(false), 180));
      timers.push(window.setTimeout(() => setFlashPulse(true), 320));
      timers.push(window.setTimeout(() => setFlashPulse(false), 540));
    };
    window.addEventListener(FLASH_WINDOW_EVENT, onFlash);
    return () => {
      clearAll();
      window.removeEventListener(FLASH_WINDOW_EVENT, onFlash);
    };
  }, [win.id]);

  useEffect(() => {
    if (!hidden) return;
    setSnapPopupOpen(false);
    setCtrlMenuOpen(false);
  }, [hidden]);

  const isPeekWireframe =
    aeroPeek === 'desktop' || (aeroPeek !== null && aeroPeek !== win.id);

  const rawBounds: Rect = tiledRect ?? { x: win.x, y: win.y, w: win.w, h: win.h };
  const clampTop =
    win.maximized && !tiledRect && maximizedTopClearance > 0 && rawBounds.y < maximizedTopClearance
      ? maximizedTopClearance
      : 0;
  const bounds: Rect =
    clampTop > 0
      ? {
          x: rawBounds.x,
          y: clampTop,
          w: rawBounds.w,
          h: Math.max(240, rawBounds.h - (clampTop - rawBounds.y)),
        }
      : rawBounds;
  const canResize = meta.resizable !== false && !win.maximized && !isTiling;

  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const toggleMaximize = useWindowManager((s) => s.toggleMaximize);
  const close = useWindowManager((s) => s.close);
  const setBounds = useWindowManager((s) => s.setBounds);
  const snap = useWindowManager((s) => s.snap);
  const restoreFromSnapOrMax = useWindowManager((s) => s.restoreFromSnapOrMax);
  const aeroShakeToggle = useWindowManager((s) => s.aeroShakeToggle);
  const swapTileOrder = useWindowManager((s) => s.swapTileOrder);
  const tileRatio = useWindowManager((s) => s.tileRatio);

  const onTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    focus(win.id);

    const el = frameRef.current;
    if (!el) return;

    const startX = e.clientX;
    const startY = e.clientY;
    let baseRect: Rect = { ...bounds };
    let restoredOnDrag = false;
    let latestX = startX;
    let latestY = startY;
    let rafId = 0;
    let activeSnapZone: SnapZone | null = null;
    let moved = false;

    // Phase 5A Aero Shake tracking (Win 7–11: >=3 reversals in 650ms, >=28px swing)
    const shakeDetector = createAeroShakeDetector(startX);

    const vp = { w: window.innerWidth, h: window.innerHeight };

    const applyFrame = () => {
      rafId = 0;
      const dx = latestX - startX;
      const dy = latestY - startY;
      if (era === '3.1') {
        emitWireframeDrag({
          x: Math.round(baseRect.x + dx),
          y: Math.round(Math.max(0, baseRect.y + dy)),
          w: baseRect.w,
          h: baseRect.h,
        });
        return;
      }
      if (isTiling) {
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        el.style.opacity = '0.85';
        return;
      }
      if ((win.maximized || win.snapped) && !restoredOnDrag && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        const nextRect = restoreFromSnapOrMax(win.id, latestX, latestY);
        if (nextRect) {
          baseRect = nextRect;
          restoredOnDrag = true;
          el.style.left = `${nextRect.x}px`;
          el.style.top = `${nextRect.y}px`;
          el.style.width = `${nextRect.w}px`;
          el.style.height = `${nextRect.h}px`;
        }
      }
      const curDx = restoredOnDrag ? latestX - (baseRect.x + baseRect.w / 2) : dx;
      const curDy = restoredOnDrag ? latestY - (baseRect.y + 12) : dy;
      el.style.transform = `translate3d(${Math.round(curDx)}px, ${Math.round(curDy)}px, 0)`;

      const freezeOn =
        Number(getValue(useRegistry.getState().tree, SIM_REG_PATH, 'FreezeTrailMode')?.data ?? 0) === 1;
      if (freezeOn) {
        window.dispatchEvent(
          new CustomEvent('winsim:freeze-stamp', {
            detail: {
              x: Math.round(baseRect.x + curDx),
              y: Math.round(baseRect.y + curDy),
              w: baseRect.w,
              h: baseRect.h,
              title: win.title,
            },
          }),
        );
      }

      if (supportsAeroSnap(era) && getSystemSettings().snapEnabled) {
        const nextZone = detectEdgeSnapZone(latestX, latestY, vp, era);
        if (nextZone !== activeSnapZone) {
          activeSnapZone = nextZone;
          onSnapPreview(nextZone);
        }
      }
    };

    const onMove = (ev: PointerEvent) => {
      if (!moved && (Math.abs(ev.clientX - startX) > 3 || Math.abs(ev.clientY - startY) > 3)) {
        moved = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      if (!moved) return;
      latestX = ev.clientX;
      latestY = ev.clientY;

      if (supportsAeroShake(era) && getSystemSettings().aeroShakeEnabled && shakeDetector.push(ev.clientX)) {
        useRealismStore.getState().unlockAchievement('aero-acrobat');
        const outcome = aeroShakeToggle(win.id);
        const isFa = useRealismStore.getState().lang === 'fa';
        if (outcome === 'minimized') {
          emitOsNotification({
            title: isFa ? 'لرزش پنجره (Aero Shake)!' : 'Aero Shake Activated!',
            body: isFa
              ? 'سایر پنجره‌ها جمع شدند. دوباره تکان دهید تا بازگردند.'
              : 'Other open windows minimized. Shake again to restore them.',
            appName: 'Window Manager',
            iconKind: 'system',
          });
        } else if (outcome === 'restored') {
          emitOsNotification({
            title: isFa ? 'پنجره‌ها بازگردانده شدند' : 'Aero Shake Restored',
            body: isFa ? 'تمام پنجره‌های قبلی دوباره باز شدند.' : 'Previously minimized windows restored.',
            appName: 'Window Manager',
            iconKind: 'system',
          });
        }
      }

      if (!rafId) {
        rafId = requestAnimationFrame(applyFrame);
      }
    };

    const onUp = (ev: PointerEvent) => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (moved) {
        try {
          el.releasePointerCapture(ev.pointerId);
        } catch {
          // ignore if already released
        }
      }

      el.style.transform = '';
      el.style.opacity = '';
      emitWireframeDrag(null);
      onSnapPreview(null);

      if (!moved) return;

      if (isTiling && tileIds && tileIds.length > 1) {
        const tiles = computeTiling(tileIds, workArea(vp, era), tileRatio);
        for (const tid of tileIds) {
          const r = tiles[tid];
          if (
            r &&
            ev.clientX >= r.x &&
            ev.clientX <= r.x + r.w &&
            ev.clientY >= r.y &&
            ev.clientY <= r.y + r.h
          ) {
            if (tid !== win.id) swapTileOrder(win.id, tid);
            break;
          }
        }
        return;
      }

      if (supportsAeroSnap(era)) {
        const zone = detectEdgeSnapZone(ev.clientX, ev.clientY, vp, era);
        if (zone) {
          const isMuted =
            Number(getValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data ?? 0) === 1;
          playSnapPop(isMuted);
          snap(win.id, zone);
          return;
        }
      }

      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const finalX = restoredOnDrag ? ev.clientX - baseRect.w / 2 : baseRect.x + dx;
      const finalY = restoredOnDrag ? ev.clientY - 12 : baseRect.y + dy;
      setBounds(win.id, {
        x: Math.round(finalX),
        y: Math.round(finalY),
        w: baseRect.w,
        h: baseRect.h,
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const onResizePointerDown = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !canResize) return;
    e.preventDefault();
    e.stopPropagation();
    focus(win.id);

    const el = frameRef.current;
    if (!el) return;
    const handleEl = e.currentTarget;
    handleEl.setPointerCapture(e.pointerId);

    const startX = e.clientX;
    const startY = e.clientY;
    const startRect: Rect = { ...bounds };
    const minW = meta.minSize.w;
    const minH = meta.minSize.h;
    let latestX = startX;
    let latestY = startY;
    let rafId = 0;

    const computeRect = (): Rect => {
      const dx = latestX - startX;
      const dy = latestY - startY;
      let { x, y, w, h } = startRect;

      if (dir.includes('e')) {
        w = Math.max(minW, startRect.w + dx);
      }
      if (dir.includes('s')) {
        h = Math.max(minH, startRect.h + dy);
      }
      if (dir.includes('w')) {
        const nextW = Math.max(minW, startRect.w - dx);
        x = startRect.x + (startRect.w - nextW);
        w = nextW;
      }
      if (dir.includes('n')) {
        const nextH = Math.max(minH, startRect.h - dy);
        const clampedY = Math.max(0, startRect.y + (startRect.h - nextH));
        h = startRect.y + startRect.h - clampedY;
        y = clampedY;
        if (h < minH) {
          h = minH;
          y = startRect.y + startRect.h - minH;
        }
      }
      return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
    };

    const applyResize = () => {
      rafId = 0;
      const r = computeRect();
      el.style.left = `${r.x}px`;
      el.style.top = `${r.y}px`;
      el.style.width = `${r.w}px`;
      el.style.height = `${r.h}px`;
    };

    const onMove = (ev: PointerEvent) => {
      latestX = ev.clientX;
      latestY = ev.clientY;
      if (!rafId) rafId = requestAnimationFrame(applyResize);
    };

    const onUp = (ev: PointerEvent) => {
      if (rafId) cancelAnimationFrame(rafId);
      handleEl.removeEventListener('pointermove', onMove);
      handleEl.removeEventListener('pointerup', onUp);
      handleEl.removeEventListener('pointercancel', onUp);
      try {
        handleEl.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
      setBounds(win.id, computeRect());
    };

    handleEl.addEventListener('pointermove', onMove);
    handleEl.addEventListener('pointerup', onUp);
    handleEl.addEventListener('pointercancel', onUp);
  };

  const isDialog = win.appId === 'msgbox' || win.appId === 'run' || win.appId === 'winver' || win.appId === 'properties';

  return (
    <div
      ref={frameRef}
      data-window-id={win.id}
      data-active={active ? 'true' : 'false'}
      data-minimized={win.minimized ? 'true' : 'false'}
      data-peek-wireframe={isPeekWireframe ? 'true' : 'false'}
      aria-hidden={hidden ? 'true' : undefined}
      className={`wm-window ${flashPulse ? 'ring-2 ring-amber-400/90 shadow-[0_0_24px_rgba(251,191,36,0.55)]' : ''}`}
      style={{
        left: bounds.x,
        top: bounds.y,
        width: bounds.w,
        height: bounds.h,
        zIndex: win.z,
        display: hidden ? 'none' : undefined,
        pointerEvents: hidden ? 'none' : undefined,
      }}
      onPointerDown={() => {
        focus(win.id);
        if (ctrlMenuOpen) setCtrlMenuOpen(false);
      }}
    >
      <div
        className="wm-titlebar select-none relative overflow-hidden"
        style={
          era === 'vista'
            ? {
                height: cfg.titlebarHeight,
                background: active
                  ? 'linear-gradient(180deg, rgba(16, 28, 36, 0.90) 0%, rgba(8, 16, 22, 0.94) 100%)'
                  : 'linear-gradient(180deg, rgba(28, 42, 52, 0.78) 0%, rgba(16, 26, 34, 0.84) 100%)',
                color: '#FFFFFF',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28)',
                backdropFilter: 'blur(12px)',
              }
            : { height: cfg.titlebarHeight }
        }
        onPointerDown={onTitlePointerDown}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          if (!isDialog && cfg.overlap) toggleMaximize(win.id);
        }}
      >
        {(era === 'vista' || era === '7') && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(125deg, transparent 15%, rgba(255,255,255,0.22) 28%, rgba(255,255,255,0.06) 34%, transparent 45%, transparent 62%, rgba(255,255,255,0.16) 72%, transparent 80%)',
            }}
          />
        )}
        <div className="flex items-center gap-1.5 min-w-0 flex-1 relative z-[1]">
          {era === '3.1' ? (
            <button
              type="button"
              aria-label="Control Menu"
              title="Control Menu (Double-click to close)"
              onClick={() => setCtrlMenuOpen((v) => !v)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                void close(win.id);
              }}
              className="w-4 h-4 bg-[#C0C0C0] text-black border border-black inline-flex items-center justify-center text-[10px] leading-none shrink-0 cursor-pointer"
            >
              —
            </button>
          ) : (
            <button
              type="button"
              aria-label="Window Icon"
              title="Double-click to close"
              onDoubleClick={(e) => {
                e.stopPropagation();
                void close(win.id);
              }}
              className="inline-flex items-center justify-center shrink-0 p-0 bg-transparent border-0 cursor-pointer"
            >
              {win.appId === 'controlpanel' &&
              (era === '10' || era === '11') &&
              (win.title === 'Settings' || win.title === 'تنظیمات') ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M19.4 13.5c.04-.49.06-.99.06-1.5s-.02-1.01-.06-1.5l2.11-1.65-2-3.46-2.49 1a7.4 7.4 0 0 0-2.6-1.5L14 2h-4l-.42 2.89a7.4 7.4 0 0 0-2.6 1.5l-2.49-1-2 3.46 2.11 1.65c-.04.49-.06.99-.06 1.5s.02 1.01.06 1.5l-2.11 1.65 2 3.46 2.49-1a7.4 7.4 0 0 0 2.6 1.5L10 22h4l.42-2.89a7.4 7.4 0 0 0 2.6-1.5l2.49 1 2-3.46-2.11-1.65Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <EraIcon kind={meta.icon} size={15} className="shrink-0" />
              )}
            </button>
          )}
          <span
            className={`truncate font-semibold leading-normal py-0.5 ${
              era === '3.1' || era === '8' ? 'flex-1 text-center' : ''
            }`}
          >
            {win.title}
          </span>
        </div>

        <div
          className={`flex items-center shrink-0 ${
            era === 'vista' || era === '7'
              ? 'gap-0 rounded-b overflow-hidden border border-white/45 bg-white/15'
              : era === '10' || era === '11'
                ? 'gap-0'
                : 'gap-1'
          }`}
        >
          {!isDialog && (
            <button
              type="button"
              aria-label="Minimize"
              title="Minimize"
              onClick={() => {
                if (era === '95') {
                  emitZoomRect(bounds, {
                    x: Math.round(bounds.x),
                    y: Math.max(0, window.innerHeight - 30),
                    w: 140,
                    h: 24,
                  });
                }
                minimize(win.id);
              }}
              className={`win-btn !p-0 inline-flex items-center justify-center ${
                era === '10' || era === '11'
                  ? `w-9 h-7 !bg-transparent !border-0 hover:!bg-black/10 ${era === '11' ? 'rounded-md' : ''}`
                  : era === 'vista' || era === '7'
                    ? 'w-7 h-5 !bg-transparent !border-0 !border-r !border-white/30 hover:!bg-sky-400/35'
                    : era === 'xp'
                      ? 'w-5 h-5 rounded-[3px] !border-white/80'
                      : 'w-5 h-5'
              }`}
              style={
                era === '10' || era === '11' || era === 'vista' || era === '7'
                  ? { color: 'inherit' }
                  : era === 'xp'
                    ? { background: 'linear-gradient(180deg, #5A8DEE, #1D55C8)', color: '#FFFFFF' }
                    : undefined
              }
            >
              {era === '3.1' ? (
                <span className="text-[9px] leading-none">▼</span>
              ) : (
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                  <rect x="1.5" y="7" width="7" height="1.5" fill="currentColor" />
                </svg>
              )}
            </button>
          )}
          {!isDialog && meta.resizable !== false && cfg.overlap && (
            <div
              className="relative inline-flex"
              onMouseEnter={() => {
                if (era !== '11' || !getSystemSettings().snapLayoutsEnabled) return;
                if (snapHideTimer.current) window.clearTimeout(snapHideTimer.current);
                if (snapShowTimer.current) window.clearTimeout(snapShowTimer.current);
                snapShowTimer.current = window.setTimeout(() => {
                  setSnapPopupOpen(true);
                }, 320);
              }}
              onMouseLeave={() => {
                if (era !== '11') return;
                if (snapShowTimer.current) {
                  window.clearTimeout(snapShowTimer.current);
                  snapShowTimer.current = null;
                }
                snapHideTimer.current = window.setTimeout(() => setSnapPopupOpen(false), 240);
              }}
            >
              <button
                type="button"
                aria-label={win.maximized ? 'Restore' : 'Maximize'}
                title={win.maximized ? 'Restore' : 'Maximize'}
                onClick={() => {
                  setSnapPopupOpen(false);
                  soundEngine.playWindowMaximize(era);
                  toggleMaximize(win.id);
                }}
                className={`win-btn !p-0 inline-flex items-center justify-center ${
                  era === '10' || era === '11'
                    ? `w-9 h-7 !bg-transparent !border-0 hover:!bg-black/10 ${era === '11' ? 'rounded-md' : ''}`
                    : era === 'vista' || era === '7'
                      ? 'w-7 h-5 !bg-transparent !border-0 !border-r !border-white/30 hover:!bg-sky-400/35'
                      : era === 'xp'
                        ? 'w-5 h-5 rounded-[3px] !border-white/80'
                        : 'w-5 h-5'
                }`}
                style={
                  era === '10' || era === '11' || era === 'vista' || era === '7'
                    ? { color: 'inherit' }
                    : era === 'xp'
                      ? { background: 'linear-gradient(180deg, #5A8DEE, #1D55C8)', color: '#FFFFFF' }
                      : undefined
                }
              >
                {era === '3.1' ? (
                  <span className="text-[9px] leading-none">{win.maximized ? '◆' : '▲'}</span>
                ) : win.maximized ? (
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <rect x="3" y="1" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    <rect x="1" y="3" width="6" height="6" fill="var(--button-bg)" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                ) : (
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <rect x="1.5" y="1.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                )}
              </button>
              {era === '11' && snapPopupOpen && (
                <SnapLayoutsFlyout
                  windowId={win.id}
                  onClose={() => setSnapPopupOpen(false)}
                />
              )}
            </div>
          )}
          <button
            type="button"
            aria-label="Close"
            title="Close"
            onClick={() => void close(win.id)}
            className={`win-btn !p-0 inline-flex items-center justify-center ${
              era === '10' || era === '11'
                ? `w-9 h-7 !bg-transparent !border-0 hover:!bg-[#E81123] hover:!text-white ${era === '11' ? 'rounded-md' : ''}`
                : era === 'vista' || era === '7'
                  ? 'w-10 h-5 !border-0 hover:brightness-125'
                  : era === 'xp'
                    ? 'w-5 h-5 rounded-[3px] !border-white/85'
                    : 'w-5 h-5'
            }`}
            style={
              era === 'xp'
                ? { background: 'linear-gradient(180deg, #F06D52 0%, #D0351E 100%)', color: '#FFFFFF' }
                : era === 'vista' || era === '7'
                  ? { background: 'linear-gradient(180deg, #F27C6B 0%, #C42B1C 60%, #9E1B10 100%)', color: '#FFFFFF' }
                  : era === '8'
                    ? { background: '#C75050', color: '#FFFFFF', border: 'none' }
                    : era === '10' || era === '11'
                      ? { color: 'inherit' }
                      : undefined
            }
          >
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <line x1="2" y1="2" x2="8" y2="8" stroke="currentColor" strokeWidth="1.5" />
              <line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>

        {/* Win 3.1 Top-Left Control Menu Dropdown */}
        {era === '3.1' && ctrlMenuOpen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="win-menu absolute left-0 top-full w-36 py-1 border border-black z-30 text-xs"
          >
            <button
              type="button"
              disabled={!win.maximized}
              onClick={() => {
                setCtrlMenuOpen(false);
                toggleMaximize(win.id);
              }}
              className="win-menu-item w-full text-left px-3 py-1 disabled:opacity-45"
            >
              Restore
            </button>
            {!isDialog && (
              <button
                type="button"
                onClick={() => {
                  setCtrlMenuOpen(false);
                  minimize(win.id);
                }}
                className="win-menu-item w-full text-left px-3 py-1"
              >
                Minimize
              </button>
            )}
            {!isDialog && meta.resizable !== false && (
              <button
                type="button"
                disabled={win.maximized}
                onClick={() => {
                  setCtrlMenuOpen(false);
                  toggleMaximize(win.id);
                }}
                className="win-menu-item w-full text-left px-3 py-1 disabled:opacity-45"
              >
                Maximize
              </button>
            )}
            <div className="my-1 border-t border-black/30" />
            <button
              type="button"
              onClick={() => {
                setCtrlMenuOpen(false);
                void close(win.id);
              }}
              className="win-menu-item w-full text-left px-3 py-1 font-bold"
            >
              Close
            </button>
          </div>
        )}
      </div>

      <div className="wm-body">{children}</div>

      {xray && (
        <div
          className="pointer-events-none absolute bottom-1 right-1 px-1.5 py-0.5 text-[10px] font-mono bg-cyan-950/85 text-cyan-300 border border-cyan-400/60 rounded"
          style={{ zIndex: 2 }}
        >
          {bounds.w}×{bounds.h} · r:{cfg.designDNA.cornerRadius.split(' ')[0]}
        </div>
      )}

      {canResize &&
        RESIZE_HANDLES.map((h) => (
          <div
            key={h.dir}
            data-resize={h.dir}
            className="absolute"
            style={{ ...h.style, zIndex: 5 }}
            onPointerDown={onResizePointerDown(h.dir)}
          />
        ))}
    </div>
  );
};
