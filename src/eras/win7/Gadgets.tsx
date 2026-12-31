import React, { useEffect, useRef, useState } from 'react';
import { useSimSetting } from '../../kernel/registry';
import { useVFS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';

function useDraggableGadget(initialRight: number, initialTop: number) {
  const [pos, setPos] = useState(() => ({
    x: Math.max(20, (typeof window !== 'undefined' ? window.innerWidth : 1024) - initialRight),
    y: initialTop,
  }));
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 150, dragRef.current.ox + (ev.clientX - dragRef.current.sx))),
        y: Math.max(8, Math.min(window.innerHeight - 190, dragRef.current.oy + (ev.clientY - dragRef.current.sy))),
      });
    };
    const onUp = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      dragRef.current = null;
      try {
        el.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
  };

  return { pos, onPointerDown };
}

export const Win7Gadgets: React.FC = () => {
  const [showGadgets, setShowGadgets] = useSimSetting<number>('ShowGadgets', 1);
  const winCount = useWindowManager((s) => s.windows.length);
  const nodeCount = useVFS((s) => Object.keys(s.nodes).length);

  const [now, setNow] = useState(() => new Date());
  const [cpuJitter, setCpuJitter] = useState(14);

  const clockDrag = useDraggableGadget(175, 58);
  const meterDrag = useDraggableGadget(175, 220);

  useEffect(() => {
    if (!showGadgets) return;
    const t = setInterval(() => {
      setNow(new Date());
      setCpuJitter(6 + Math.round(Math.random() * 18));
    }, 1000);
    return () => clearInterval(t);
  }, [showGadgets]);

  if (!showGadgets) return null;

  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const cpuPct = Math.min(96, winCount * 11 + cpuJitter);
  const ramPct = Math.min(92, 24 + winCount * 8 + Math.round(nodeCount * 0.6));

  // Map 0..100 to -125deg .. +125deg
  const cpuAngle = -125 + (cpuPct / 100) * 250;
  const ramAngle = -125 + (ramPct / 100) * 250;

  return (
    <>
      {/* Draggable Analog Clock Gadget */}
      <div
        data-testid="win7-clock-gadget"
        onPointerDown={clockDrag.onPointerDown}
        className="fixed w-36 h-36 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing group select-none"
        style={{
          left: clockDrag.pos.x,
          top: clockDrag.pos.y,
          zIndex: Z_LAYERS.gadgets,
          filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.45))',
        }}
      >
        <button
          type="button"
          title="Hide Desktop Gadgets"
          onClick={() => setShowGadgets(0)}
          className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-0 right-1 w-5 h-5 rounded bg-slate-900/80 text-white text-xs border border-white/40 cursor-pointer flex items-center justify-center"
        >
          ×
        </button>
        <svg width="136" height="136" viewBox="0 0 136 136" aria-hidden="true">
          <defs>
            <radialGradient id="g-clock-face" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="85%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#334155" />
            </radialGradient>
          </defs>
          <circle cx="68" cy="68" r="62" fill="url(#g-clock-face)" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <circle cx="68" cy="68" r="57" fill="none" stroke="rgba(56,189,248,0.35)" strokeWidth="1" />
          {Array.from({ length: 12 }, (_, i) => {
            const ang = (i * 30 * Math.PI) / 180;
            const x1 = 68 + Math.sin(ang) * 46;
            const y1 = 68 - Math.cos(ang) * 46;
            const x2 = 68 + Math.sin(ang) * 53;
            const y2 = 68 - Math.cos(ang) * 53;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#E2E8F0"
                strokeWidth={i % 3 === 0 ? 2.4 : 1.2}
              />
            );
          })}
          {/* Hour hand */}
          <line
            x1="68"
            y1="68"
            x2="68"
            y2="38"
            stroke="#F8FAFC"
            strokeWidth="3.5"
            strokeLinecap="round"
            transform={`rotate(${hr * 30} 68 68)`}
          />
          {/* Minute hand */}
          <line
            x1="68"
            y1="68"
            x2="68"
            y2="25"
            stroke="#BAE6FD"
            strokeWidth="2.4"
            strokeLinecap="round"
            transform={`rotate(${min * 6} 68 68)`}
          />
          {/* Second hand */}
          <line
            x1="68"
            y1="75"
            x2="68"
            y2="21"
            stroke="#EF4444"
            strokeWidth="1.3"
            strokeLinecap="round"
            transform={`rotate(${sec * 6} 68 68)`}
          />
          <circle cx="68" cy="68" r="3.5" fill="#F8FAFC" />
        </svg>
      </div>

      {/* Draggable CPU / RAM Dual Dial Meter Gadget */}
      <div
        data-testid="win7-cpu-gadget"
        onPointerDown={meterDrag.onPointerDown}
        className="fixed w-38 p-2.5 rounded-2xl bg-slate-950/75 text-white border border-white/35 backdrop-blur-md cursor-grab active:cursor-grabbing select-none"
        style={{
          left: meterDrag.pos.x,
          top: meterDrag.pos.y,
          zIndex: Z_LAYERS.gadgets,
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        }}
      >
        <div className="flex items-center justify-around gap-1">
          {/* CPU Big Dial */}
          <div className="flex flex-col items-center">
            <svg width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
              <circle cx="37" cy="37" r="33" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
              <path d="M14 54 A28 28 0 1 1 60 54" fill="none" stroke="#38BDF8" strokeWidth="3.5" opacity="0.6" />
              <line
                x1="37"
                y1="37"
                x2="37"
                y2="13"
                stroke="#F97316"
                strokeWidth="2.2"
                strokeLinecap="round"
                transform={`rotate(${cpuAngle} 37 37)`}
              />
              <circle cx="37" cy="37" r="3" fill="#E2E8F0" />
              <text x="37" y="57" textAnchor="middle" fontSize="10" fill="#BAE6FD" fontWeight="bold">
                {cpuPct}%
              </text>
            </svg>
            <span className="text-[10px] text-slate-300 font-semibold">CPU</span>
          </div>

          {/* RAM Dial */}
          <div className="flex flex-col items-center">
            <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="24" fill="#0F172A" stroke="#64748B" strokeWidth="1.8" />
              <path d="M12 41 A20 20 0 1 1 44 41" fill="none" stroke="#34D399" strokeWidth="3" opacity="0.6" />
              <line
                x1="28"
                y1="28"
                x2="28"
                y2="10"
                stroke="#F97316"
                strokeWidth="2"
                strokeLinecap="round"
                transform={`rotate(${ramAngle} 28 28)`}
              />
              <circle cx="28" cy="28" r="2.5" fill="#E2E8F0" />
              <text x="28" y="44" textAnchor="middle" fontSize="8.5" fill="#A7F3D0" fontWeight="bold">
                {ramPct}%
              </text>
            </svg>
            <span className="text-[10px] text-slate-300 font-semibold">RAM</span>
          </div>
        </div>
      </div>
    </>
  );
};
