import React, { useEffect, useState } from 'react';
import type { Rect } from '../kernel/types';
import { Z_LAYERS } from '../kernel/zLayers';

const WIREFRAME_EVENT = 'winsim:wireframe-drag';
const ZOOM_RECT_EVENT = 'winsim:zoom-rect';

export function emitWireframeDrag(rect: Rect | null): void {
  window.dispatchEvent(new CustomEvent<Rect | null>(WIREFRAME_EVENT, { detail: rect }));
}

export function emitZoomRect(from: Rect, to: Rect): void {
  window.dispatchEvent(
    new CustomEvent<{ from: Rect; to: Rect }>(ZOOM_RECT_EVENT, { detail: { from, to } }),
  );
}

interface ZoomFrame {
  rect: Rect;
  key: number;
}

export const WindowPhysicsOverlay: React.FC = () => {
  const [wireframe, setWireframe] = useState<Rect | null>(null);
  const [zoomFrames, setZoomFrames] = useState<ZoomFrame[]>([]);

  useEffect(() => {
    const onWire = (e: Event) => {
      const ce = e as CustomEvent<Rect | null>;
      setWireframe(ce.detail);
    };

    const timers: number[] = [];
    const onZoom = (e: Event) => {
      const ce = e as CustomEvent<{ from: Rect; to: Rect }>;
      const { from, to } = ce.detail;
      const steps = 5;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const cur: Rect = {
          x: Math.round(from.x + (to.x - from.x) * t),
          y: Math.round(from.y + (to.y - from.y) * t),
          w: Math.max(24, Math.round(from.w + (to.w - from.w) * t)),
          h: Math.max(14, Math.round(from.h + (to.h - from.h) * t)),
        };
        const tid = window.setTimeout(() => {
          setZoomFrames([{ rect: cur, key: Date.now() + i }]);
        }, i * 32);
        timers.push(tid);
      }
      const clearTid = window.setTimeout(() => {
        setZoomFrames([]);
      }, steps * 32 + 30);
      timers.push(clearTid);
    };

    window.addEventListener(WIREFRAME_EVENT, onWire);
    window.addEventListener(ZOOM_RECT_EVENT, onZoom);
    return () => {
      window.removeEventListener(WIREFRAME_EVENT, onWire);
      window.removeEventListener(ZOOM_RECT_EVENT, onZoom);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return (
    <>
      {/* Windows 3.1 Wireframe Outline Drag */}
      {wireframe && (
        <div
          data-testid="win31-wireframe-drag"
          className="fixed pointer-events-none"
          style={{
            left: wireframe.x,
            top: wireframe.y,
            width: wireframe.w,
            height: wireframe.h,
            zIndex: Z_LAYERS.snapPreview + 20,
            border: '2px dashed #FFFFFF',
            mixBlendMode: 'difference',
          }}
        />
      )}

      {/* Windows 95/98 Classic Minimize/Restore Zoom Rectangles */}
      {zoomFrames.map((f) => (
        <div
          key={f.key}
          data-testid="win95-zoom-rect"
          className="fixed pointer-events-none"
          style={{
            left: f.rect.x,
            top: f.rect.y,
            width: f.rect.w,
            height: f.rect.h,
            zIndex: Z_LAYERS.snapPreview + 20,
            border: '2px dotted #FFFFFF',
            mixBlendMode: 'difference',
          }}
        />
      ))}
    </>
  );
};
