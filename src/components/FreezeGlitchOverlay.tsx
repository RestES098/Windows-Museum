import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const FreezeGlitchOverlay: React.FC = () => {
  const open = useRealismStore((s) => s.freezeGlitchOpen);
  const setOpen = useRealismStore((s) => s.setFreezeGlitchOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [pos, setPos] = useState({ x: 180, y: 120 });
  const [trails, setTrails] = useState<Array<{ x: number; y: number }>>([]);
  const lastStampRef = useRef({ x: 180, y: 120 });

  useEffect(() => {
    if (!open) {
      setTrails([]);
      setPos({
        x: Math.max(40, Math.round(window.innerWidth / 2 - 180)),
        y: Math.max(60, Math.round(window.innerHeight / 2 - 90)),
      });
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const finishGlitch = () => {
    try {
      soundEngine.playDing();
    } catch {
      /* audio unavailable */
    }
    setOpen(false);
  };

  const onDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const base = { ...pos };

    const onMove = (ev: PointerEvent) => {
      const nx = Math.max(0, Math.min(window.innerWidth - 360, base.x + (ev.clientX - startX)));
      const ny = Math.max(0, Math.min(window.innerHeight - 150, base.y + (ev.clientY - startY)));
      setPos({ x: nx, y: ny });

      if (Math.hypot(nx - lastStampRef.current.x, ny - lastStampRef.current.y) > 10) {
        lastStampRef.current = { x: nx, y: ny };
        setTrails((prev) => [...prev.slice(-90), { x: nx, y: ny }]);
        unlockAchievement('glitch-artist');
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const renderWindowCard = (x: number, y: number, isGhost: boolean, key?: number) => (
    <div
      key={key}
      style={{ left: x, top: y, zIndex: isGhost ? Z_LAYERS.flyout + 18 : Z_LAYERS.flyout + 19 }}
      className={`fixed w-[360px] max-w-[92vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] text-xs select-none ${
        isGhost ? 'pointer-events-none' : 'shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
      }`}
    >
      <div
        onPointerDown={isGhost ? undefined : onDragStart}
        className="flex items-center justify-between px-2 py-1 bg-[#000080] text-white font-bold cursor-move"
      >
        <span>Program.exe (Not Responding)</span>
        <button
          type="button"
          onClick={finishGlitch}
          className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none flex items-center justify-center cursor-pointer"
        >
          ×
        </button>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#FACC15" stroke="#713F12" strokeWidth="1.6" strokeLinejoin="round" className="shrink-0" aria-hidden="true"><path d="M12 3L2 20h20L12 3Z" /><path d="M12 9v5M12 17h.01" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" /></svg>
          <div className="space-y-1">
            <div className="font-bold">This program is not responding.</div>
            <p className="text-[11px] text-neutral-700">
              Drag this titlebar around the desktop to paint the classic 1998 video-buffer trail! Click{' '}
              <b>End Now</b> to recover.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={finishGlitch}
            className="min-w-[76px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
          >
            End Now
          </button>
          <button
            type="button"
            onClick={finishGlitch}
            className="min-w-[76px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div data-testid="freeze-glitch-overlay">
      {trails.map((t, idx) => renderWindowCard(t.x, t.y, true, idx))}
      {renderWindowCard(pos.x, pos.y, false)}
    </div>
  );
};
