import React, { useEffect, useState } from 'react';
import { APP_COMPONENTS } from '../kernel/appRegistry';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { computeTiling, workArea } from '../kernel/geometry';
import { useSystem } from '../kernel/system';
import { SnapZone } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { SnapGhostOverlay } from '../system/SnapOverlayEffects';
import { supportsVirtualDesktops } from '../system/windowSnapEngine';
import { WindowFrame } from './WindowFrame';

export const WindowLayer: React.FC<{
  topClearance?: number;
  maximizedTopClearance?: number;
}> = ({ topClearance = 0, maximizedTopClearance = 0 }) => {
  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const activeVirtualDesktop = useWindowManager((s) => s.activeVirtualDesktop);
  const tileRatio = useWindowManager((s) => s.tileRatio);
  const setTileRatio = useWindowManager((s) => s.setTileRatio);
  const era = useSystem((s) => s.era);
  const [snapPreview, setSnapPreview] = useState<SnapZone | null>(null);
  const [vp, setVp] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const cfg = ERA_CONFIG[era];
  const hasVD = supportsVirtualDesktops(era);
  const visibleWindows = windows.filter(
    (w) => !w.minimized && (!hasVD || (w.virtualDesktopId ?? 1) === activeVirtualDesktop),
  );

  // Separate modal/utility dialogs from tiled panes in 1.0, or tile all non-minimized windows
  const tileable = !cfg.overlap
    ? visibleWindows.filter((w) => w.appId !== 'msgbox' && w.appId !== 'run' && w.appId !== 'filedialog')
    : [];
  const tileIds = tileable.map((w) => w.id);
  const rawArea = workArea(vp, era);
  const area =
    !cfg.overlap && topClearance > 0
      ? {
          x: rawArea.x,
          y: 0,
          w: rawArea.w,
          h: Math.max(220, rawArea.h - topClearance),
        }
      : rawArea;
  const tiledMap = !cfg.overlap ? computeTiling(tileIds, area, tileRatio) : {};

  const onDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const onMove = (ev: PointerEvent) => {
      const nextRatio = (ev.clientX - area.x) / Math.max(1, area.w);
      setTileRatio(nextRatio);
    };
    const onUp = (ev: PointerEvent) => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  };

  const dividerX = Math.round(area.w * Math.max(0.2, Math.min(0.8, tileRatio)));

  return (
    <>
      <SnapGhostOverlay zone={snapPreview} />
      {windows.map((win) => {
        const Comp = APP_COMPONENTS[win.appId];
        if (!Comp) return null;
        const isHidden = Boolean(
          win.minimized || (hasVD && (win.virtualDesktopId ?? 1) !== activeVirtualDesktop),
        );
        return (
          <WindowFrame
            key={win.id}
            win={win}
            active={win.id === activeId}
            hidden={isHidden}
            tiledRect={isHidden ? undefined : tiledMap[win.id]}
            tileIds={tileIds}
            maximizedTopClearance={maximizedTopClearance}
            onSnapPreview={setSnapPreview}
          >
            <Comp windowId={win.id} props={win.props} />
          </WindowFrame>
        );
      })}

      {!cfg.overlap && tileIds.length >= 2 && (
        <div
          data-testid="win1-tile-divider"
          title="Drag to resize tiled panes"
          onPointerDown={onDividerPointerDown}
          className="fixed cursor-ew-resize bg-black/30 hover:bg-blue-500/80 transition-colors"
          style={{
            left: dividerX - 3,
            top: area.y,
            width: 6,
            height: area.h,
            zIndex: Z_LAYERS.windowMax + 10,
          }}
        />
      )}
    </>
  );
};
