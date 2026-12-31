import React, { useEffect, useRef, useState } from 'react';
import { useSimSetting } from '../kernel/registry';
import { Z_LAYERS } from '../kernel/zLayers';

export interface FreezeStampDetail {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
}

export const FreezeTrailCanvas: React.FC = () => {
  const [freezeMode, setFreezeMode] = useSimSetting<number>('FreezeTrailMode', 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasTrails, setHasTrails] = useState(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasTrails(false);
    }
  };

  useEffect(() => {
    if (freezeMode !== 1) {
      setHasTrails(false);
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const syncSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    const onStamp = (ev: Event) => {
      const detail = (ev as CustomEvent<FreezeStampDetail>).detail;
      if (!detail) return;
      const { x, y, w, h, title } = detail;

      // Draw authentic 1998 cascading frozen window frame trail
      ctx.fillStyle = '#C0C0C0';
      ctx.fillRect(x, y, w, h);

      // 3D bevel highlights & shadows
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);

      // Classic #000080 -> #1084D0 frozen titlebar
      const grad = ctx.createLinearGradient(x + 3, y + 3, x + w - 3, y + 3);
      grad.addColorStop(0, '#000080');
      grad.addColorStop(1, '#1084D0');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + 3, Math.max(10, w - 6), 21);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px Tahoma, sans-serif';
      ctx.fillText(`${title} (Not Responding)`, x + 9, y + 17, Math.max(20, w - 36));

      // Frozen client ghost area
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x + 4, y + 26, Math.max(10, w - 8), Math.max(10, h - 30));

      setHasTrails(true);
    };

    window.addEventListener('winsim:freeze-stamp', onStamp);
    return () => {
      window.removeEventListener('winsim:freeze-stamp', onStamp);
      window.removeEventListener('resize', syncSize);
    };
  }, [freezeMode]);

  if (freezeMode !== 1) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        data-testid="freeze-trail-canvas"
        className="fixed inset-0 pointer-events-none"
        style={{ zIndex: Z_LAYERS.freezeCanvas }}
      />

      <div
        className="fixed top-26 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/90 text-amber-100 border border-amber-400/60 shadow-lg text-[11px] select-none"
        style={{ zIndex: Z_LAYERS.xray }}
      >
        <span>1998 Freeze Trail Active (Drag any window!)</span>
        {hasTrails && (
          <button
            type="button"
            data-testid="clear-freeze-trails"
            onClick={clearCanvas}
            className="px-1.5 py-0.5 rounded bg-amber-500/30 hover:bg-amber-500/50 cursor-pointer"
          >
            Clear
          </button>
        )}
        <button
          type="button"
          onClick={() => setFreezeMode(0)}
          className="px-1.5 py-0.5 rounded bg-red-600/80 hover:bg-red-500 text-white cursor-pointer"
        >
          Off
        </button>
      </div>
    </>
  );
};
