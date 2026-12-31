import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

interface TrailPoint {
  id: number;
  x: number;
  y: number;
}

interface SonarPulse {
  id: number;
  x: number;
  y: number;
}

export const MouseEffectsOverlay: React.FC = () => {
  const pointerTrailsEnabled = useRealismStore((s) => s.pointerTrailsEnabled);
  const pointerTrailLength = useRealismStore((s) => s.pointerTrailLength);
  const ctrlSonarEnabled = useRealismStore((s) => s.ctrlSonarEnabled);

  const [trails, setTrails] = useState<TrailPoint[]>([]);
  const [sonars, setSonars] = useState<SonarPulse[]>([]);

  const lastPosRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth / 2) : 400,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight / 2) : 300,
  });
  const nextIdRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{ x: number; y: number } | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const ctrlSoloRef = useRef(false);

  useEffect(() => {
    if (!pointerTrailsEnabled) {
      setTrails([]);
    }
    const onPointerMove = (e: PointerEvent) => {
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      if (!pointerTrailsEnabled) return;

      pendingRef.current = { x: e.clientX, y: e.clientY };
      if (clearTimerRef.current) {
        window.clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = window.setTimeout(() => {
        setTrails([]);
      }, 150);

      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const pt = pendingRef.current;
        if (!pt) return;
        pendingRef.current = null;
        const id = nextIdRef.current++;
        setTrails((prev) => {
          const tail = prev[prev.length - 1];
          if (tail && Math.hypot(pt.x - tail.x, pt.y - tail.y) < 5) {
            return prev;
          }
          return [...prev.slice(-(Math.max(2, pointerTrailLength) - 1)), { id, x: pt.x, y: pt.y }];
        });
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    };
  }, [pointerTrailsEnabled, pointerTrailLength]);

  useEffect(() => {
    if (!ctrlSonarEnabled) {
      setSonars([]);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control' && !e.repeat) {
        ctrlSoloRef.current = true;
      } else if (e.key !== 'Control') {
        ctrlSoloRef.current = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' && ctrlSoloRef.current) {
        ctrlSoloRef.current = false;
        const pulseId = nextIdRef.current++;
        const { x, y } = lastPosRef.current;
        setSonars((prev) => [...prev.slice(-3), { id: pulseId, x, y }]);
        window.setTimeout(() => {
          setSonars((prev) => prev.filter((s) => s.id !== pulseId));
        }, 650);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [ctrlSonarEnabled]);

  if (!pointerTrailsEnabled && sonars.length === 0) return null;

  return (
    <div
      data-testid="mouse-effects-overlay"
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 11800 }}
    >
      {pointerTrailsEnabled &&
        trails.map((pt, idx) => {
          const opacity = ((idx + 1) / (trails.length + 1)) * 0.72;
          return (
            <svg
              key={pt.id}
              width="20"
              height="24"
              viewBox="0 0 20 24"
              style={{
                position: 'fixed',
                left: pt.x,
                top: pt.y,
                opacity,
                transform: 'translate(-1px, -1px)',
              }}
            >
              <path
                d="M1 1 L1 17 L5 13 L8 20 L11 19 L8 12 L14 12 Z"
                fill="#FFFFFF"
                stroke="#000000"
                strokeWidth="1.5"
                strokeLinejoin="miter"
              />
            </svg>
          );
        })}

      {sonars.map((pulse) => (
        <div
          key={pulse.id}
          style={{
            position: 'fixed',
            left: pulse.x,
            top: pulse.y,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <span
            className="block rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.65)] animate-ping"
            style={{ width: 64, height: 64, animationDuration: '620ms' }}
          />
          <span
            className="absolute inset-3 rounded-full border border-sky-300 opacity-80"
          />
        </div>
      ))}
    </div>
  );
};

export const MousePropertiesDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const open = useRealismStore((s) => s.mousePropsOpen);
  const setOpen = useRealismStore((s) => s.setMousePropsOpen);
  const pointerTrailsEnabled = useRealismStore((s) => s.pointerTrailsEnabled);
  const setPointerTrailsEnabled = useRealismStore((s) => s.setPointerTrailsEnabled);
  const pointerTrailLength = useRealismStore((s) => s.pointerTrailLength);
  const setPointerTrailLength = useRealismStore((s) => s.setPointerTrailLength);
  const ctrlSonarEnabled = useRealismStore((s) => s.ctrlSonarEnabled);
  const setCtrlSonarEnabled = useRealismStore((s) => s.setCtrlSonarEnabled);

  const [draftTrails, setDraftTrails] = useState(pointerTrailsEnabled);
  const [draftLength, setDraftLength] = useState(pointerTrailLength);
  const [draftSonar, setDraftSonar] = useState(ctrlSonarEnabled);
  const [jackOpen, setJackOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraftTrails(pointerTrailsEnabled);
    setDraftLength(pointerTrailLength);
    setDraftSonar(ctrlSonarEnabled);
  }, [open, pointerTrailsEnabled, pointerTrailLength, ctrlSonarEnabled]);

  const commitAndClose = () => {
    setPointerTrailsEnabled(draftTrails);
    setPointerTrailLength(draftLength);
    setCtrlSonarEnabled(draftSonar);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setPointerTrailsEnabled(draftTrails);
        setPointerTrailLength(draftLength);
        setCtrlSonarEnabled(draftSonar);
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [
    open,
    draftTrails,
    draftLength,
    draftSonar,
    setPointerTrailsEnabled,
    setPointerTrailLength,
    setCtrlSonarEnabled,
    setOpen,
  ]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const frameClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-slate-900/90 text-white border border-white/60 rounded-xl shadow-2xl backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/95 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  const cardClass = isClassic || isXP ? 'bg-white/65 border border-[#808080]/50' : 'bg-white/5 border border-white/15';

  return (
    <div
      data-testid="mouse-properties-dialog"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/45 flex items-center justify-center p-2"
      style={{ zIndex: Z_LAYERS.flyout + 22 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[420px] max-w-[95vw] overflow-hidden text-xs select-none ${frameClass}`}
      >
        {/* Titlebar */}
        <div
          className="flex items-center justify-between px-3 py-1.5 font-semibold"
          style={{
            background: isClassic
              ? '#000080'
              : isXP
                ? 'linear-gradient(180deg, #0058E6, #0046C7)'
                : isAero
                  ? 'linear-gradient(180deg, rgba(125,211,252,0.35), rgba(15,23,42,0.5))'
                  : 'rgba(15,23,42,0.85)',
            color: '#FFFFFF',
          }}
        >
          <span className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="2" width="8" height="12" rx="4" /><path d="M8 2v4.5" /></svg>
            <span>{isFa ? 'ویژگی‌های ماوس (Mouse Properties)' : 'Mouse Properties'}</span>
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 inline-flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3.5">
          {/* Pointer Trails Section */}
          <div className={`p-3 rounded-md flex flex-col gap-2.5 ${cardClass}`}>
            <div className="font-semibold flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2l1.6 4L14 7.5l-4 1.6L8 14l-1.6-4.9L2 7.5 6.4 6 8 2Z" /></svg>
              <span>{isFa ? 'نمایان بودن اشاره‌گر (Visibility)' : 'Visibility'}</span>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draftTrails}
                onChange={(e) => setDraftTrails(e.target.checked)}
              />
              <span>
                {isFa ? 'نمایش رد حرکت اشاره‌گر (Pointer trails)' : 'Display pointer trails'}
              </span>
            </label>

            <div className={`flex items-center gap-2 ps-5 ${draftTrails ? '' : 'opacity-45'}`}>
              <span className="text-[10px]">{isFa ? 'کوتاه' : 'Short'}</span>
              <input
                type="range"
                min={3}
                max={10}
                value={draftLength}
                disabled={!draftTrails}
                onChange={(e) => setDraftLength(Number(e.target.value))}
                className="flex-1 accent-sky-600 cursor-pointer"
                aria-label="Pointer trail length"
              />
              <span className="text-[10px]">{isFa ? 'بلند' : 'Long'}</span>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={draftSonar}
                onChange={(e) => setDraftSonar(e.target.checked)}
              />
              <span>
                {isFa
                  ? 'نمایش مکان اشاره‌گر با فشردن کلید CTRL'
                  : 'Show location of pointer when I press the CTRL key'}
              </span>
            </label>
          </div>

          {/* Interactive Double-Click Test Area */}
          <div className={`p-3 rounded-md flex items-center justify-between gap-3 ${cardClass}`}>
            <div className="flex-1">
              <div className="font-semibold mb-1">
                {isFa ? 'آزمایش سرعت دابل‌کلیک (Test Area)' : 'Double-click speed test'}
              </div>
              <div className="text-[11px] opacity-80 leading-relaxed">
                {isFa
                  ? 'برای باز و بسته شدن پوشه کلاسیک روی آن دابل‌کلیک کنید.'
                  : 'Double-click the folder to test your setting. It toggles open/closed.'}
              </div>
            </div>
            <button
              type="button"
              data-testid="mouse-dblclick-test-box"
              onDoubleClick={() => {
                setJackOpen((v) => !v);
                try {
                  soundEngine.playExplorerClick();
                } catch {
                  /* ignore */
                }
              }}
              className={`w-16 h-14 rounded flex flex-col items-center justify-center border cursor-pointer shrink-0 transition-transform active:scale-95 ${
                isClassic || isXP
                  ? 'bg-[#ECE9D8] border-[#808080]'
                  : 'bg-slate-800/80 border-white/20'
              }`}
              title={isFa ? 'اینجا دابل‌کلیک کنید' : 'Double-click here'}
            >
              <svg width="32" height="28" viewBox="0 0 32 28" aria-hidden="true">
                {jackOpen ? (
                  <>
                    <path d="M3 8 H12 L15 11 H28 V24 H3 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.4" />
                    <path d="M5 13 H30 L27 24 H3 Z" fill="#FDE047" stroke="#92400E" strokeWidth="1.4" />
                    <circle cx="17" cy="8" r="4" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
                  </>
                ) : (
                  <>
                    <path d="M3 6 H12 L15 9 H28 V24 H3 Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1.4" />
                    <line x1="3" y1="12" x2="28" y2="12" stroke="#854D0E" strokeWidth="1" />
                  </>
                )}
              </svg>
              <span className="text-[9px] opacity-75">{jackOpen ? 'Open' : 'Closed'}</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={commitAndClose}
              className={`win-btn px-4 py-1 font-semibold cursor-pointer ${
                isWin11 ? 'rounded-md bg-sky-600 text-white border-0' : ''
              }`}
            >
              OK
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`win-btn px-3 py-1 cursor-pointer ${isWin11 ? 'rounded-md' : ''}`}
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
