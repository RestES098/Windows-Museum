import React, { useEffect, useState } from 'react';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

export const Flip3DOverlay: React.FC = () => {
  const flip3DOpen = useSystem((s) => s.flip3DOpen);
  const setFlip3DOpen = useSystem((s) => s.setFlip3DOpen);
  const windows = useWindowManager((s) => s.windows);
  const restore = useWindowManager((s) => s.restore);

  const [frontIdx, setFrontIdx] = useState(0);

  const ordered = [...windows].sort((a, b) => b.z - a.z);
  const count = ordered.length;

  useEffect(() => {
    if (flip3DOpen) setFrontIdx(0);
  }, [flip3DOpen]);

  useEffect(() => {
    if (!flip3DOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setFlip3DOpen(false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) {
        if (count > 0) {
          e.preventDefault();
          setFrontIdx((i) => (i + 1) % count);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) {
        if (count > 0) {
          e.preventDefault();
          setFrontIdx((i) => (i - 1 + count) % count);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = ordered[frontIdx];
        setFlip3DOpen(false);
        if (target) restore(target.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flip3DOpen, count, frontIdx, ordered, restore, setFlip3DOpen]);

  if (!flip3DOpen) return null;

  return (
    <div
      data-testid="vista-flip3d-overlay"
      onWheel={(e) => {
        if (count <= 1) return;
        setFrontIdx((i) => (e.deltaY > 0 ? (i + 1) % count : (i - 1 + count) % count));
      }}
      onClick={() => setFlip3DOpen(false)}
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-md flex flex-col items-center justify-center select-none overflow-hidden"
      style={{ zIndex: Z_LAYERS.flip3d, perspective: '1300px' }}
    >
      {/* Top Header Instruction Pill */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed top-16 flex items-center gap-3 px-4 py-1.5 rounded-full bg-slate-900/85 text-teal-100 border border-teal-400/40 shadow-xl text-xs"
      >
        <span className="font-semibold text-teal-300">Windows Aero Flip 3D</span>
        <span className="opacity-75">Scroll / Arrow keys to cycle · Click card or Enter to focus · Esc to exit</span>
        {count > 1 && (
          <button
            type="button"
            data-testid="flip3d-next-btn"
            onClick={() => setFrontIdx((i) => (i + 1) % count)}
            className="px-2 py-0.5 rounded bg-teal-500/25 hover:bg-teal-500/40 border border-teal-300/40 cursor-pointer"
          >
            Cycle ↻
          </button>
        )}
      </div>

      {/* 3D Perspective Carousel Stack */}
      <div
        className="relative w-[560px] h-[360px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {count === 0 ? (
          <div
            className="absolute inset-0 rounded-xl border border-white/50 bg-slate-900/75 text-white shadow-2xl flex flex-col items-center justify-center gap-3 p-6"
            style={{
              transform: 'rotateY(-24deg) translateZ(0px)',
            }}
          >
            <EraIcon kind="computer" size={52} />
            <div className="text-base font-semibold">Windows Vista Desktop</div>
            <div className="text-xs text-slate-300 text-center">
              Open multiple windows to cycle through them in 3D space. Click anywhere to return to Desktop.
            </div>
          </div>
        ) : (
          ordered.map((win, idx) => {
            const rel = (idx - frontIdx + count) % count;
            const tx = rel * 72 - 60;
            const ty = -rel * 38 + 20;
            const tz = -rel * 135;
            const isFront = rel === 0;
            return (
              <div
                key={win.id}
                data-flip3d-card={win.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setFlip3DOpen(false);
                  restore(win.id);
                }}
                className="absolute inset-0 rounded-xl border cursor-pointer transition-all duration-300 flex flex-col overflow-hidden"
                style={{
                  zIndex: count - rel,
                  transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateY(-28deg)`,
                  borderColor: isFront ? 'rgba(94, 234, 212, 0.9)' : 'rgba(255, 255, 255, 0.35)',
                  background: 'rgba(15, 25, 42, 0.82)',
                  boxShadow: isFront
                    ? '0 24px 60px rgba(0,0,0,0.8), 0 0 28px rgba(45, 212, 191, 0.35)'
                    : '0 16px 40px rgba(0,0,0,0.6)',
                  opacity: Math.max(0.32, 1 - rel * 0.16),
                }}
              >
                {/* Aero Glass Title Strip */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-slate-800/90 to-teal-900/60 border-b border-white/20 text-white">
                  <div className="flex items-center gap-2 truncate">
                    <EraIcon kind={APP_META[win.appId].icon} size={18} />
                    <span className="font-semibold text-sm truncate">{win.title}</span>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-teal-200">
                    {win.minimized ? 'Minimized' : `${win.w}×${win.h}`}
                  </span>
                </div>

                {/* Live Window Preview Card Body */}
                <div className="flex-1 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-800 p-6 flex flex-col items-center justify-center gap-3 relative">
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 48%)',
                    }}
                  />
                  <EraIcon kind={APP_META[win.appId].icon} size={64} />
                  <div className="text-base font-bold text-slate-900 text-center">{win.title}</div>
                  <div className="text-xs text-slate-600">
                    Click to bring {APP_META[win.appId].title('vista')} to front
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
