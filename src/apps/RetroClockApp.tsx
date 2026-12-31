/**
 * Phase 5E-1: Classic `CLOCK.EXE` (Windows 1.0 / 3.1)
 * - Resizable SVG Analog clockface with cyan/black 1985 tick marks + Digital LCD mode
 * - `Settings -> Analog | Digital | Seconds | Date (Jalali/Gregorian) | No Title`
 * - Zero Unicode emojis; clean interval cleanup on unmount.
 */
import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

export const RETRO_CLOCK_OPEN_EVENT = 'wes:open-retro-clock';

export function openRetroClock(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(RETRO_CLOCK_OPEN_EVENT));
}

export const RetroClockApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'analog' | 'digital'>('analog');
  const [showSeconds, setShowSeconds] = useState(true);
  const [showDate, setShowDate] = useState(true);
  const [jalali, setJalali] = useState(isFa);
  const [noTitle, setNoTitle] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(RETRO_CLOCK_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(RETRO_CLOCK_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setNow(new Date()), 250);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const sec = now.getSeconds() + now.getMilliseconds() / 1000;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const dateText = jalali
    ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'short', day: 'numeric' }).format(now)
    : now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  const digitalText = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
  });

  const isWin1 = era === '1.0';

  return (
    <div
      data-testid="retro-clock-app"
      className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 34 }}
    >
      <div
        className="pointer-events-auto w-[280px] bg-white text-black border-2 border-black shadow-[5px_5px_0_rgba(0,0,0,0.45)] flex flex-col select-none"
        onDoubleClick={() => noTitle && setNoTitle(false)}
      >
        {!noTitle && (
          <>
            <div
              className="px-2.5 py-1 flex items-center justify-between text-xs font-bold text-white"
              style={{ background: isWin1 ? '#008080' : '#000080' }}
            >
              <span>Clock (CLOCK.EXE)</span>
              <button type="button" onClick={() => setOpen(false)} className="px-1.5 bg-white text-black font-bold cursor-pointer">
                x
              </button>
            </div>
            <div className="px-2 py-0.5 bg-[#C0C0C0] border-b border-black relative text-[11px]">
              <button type="button" onClick={() => setMenuOpen((v) => !v)} className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer">
                Settings
              </button>
              {menuOpen && (
                <div className="absolute left-1 top-full mt-0.5 w-44 bg-white border border-black shadow-lg z-20 py-1">
                  <button type="button" onClick={() => { setMode('analog'); setMenuOpen(false); }} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between">
                    <span>Analog</span>{mode === 'analog' && <span>*</span>}
                  </button>
                  <button type="button" onClick={() => { setMode('digital'); setMenuOpen(false); }} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between">
                    <span>Digital</span>{mode === 'digital' && <span>*</span>}
                  </button>
                  <div className="my-1 border-t border-slate-200" />
                  <button type="button" onClick={() => { setShowSeconds((s) => !s); setMenuOpen(false); }} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between">
                    <span>Seconds</span><span>{showSeconds ? 'ON' : 'OFF'}</span>
                  </button>
                  <button type="button" onClick={() => { setShowDate((d) => !d); setMenuOpen(false); }} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between">
                    <span>Date</span><span>{showDate ? 'ON' : 'OFF'}</span>
                  </button>
                  <button type="button" onClick={() => { setJalali((j) => !j); setMenuOpen(false); }} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer flex justify-between">
                    <span>Calendar</span><span>{jalali ? 'Jalali' : 'Greg'}</span>
                  </button>
                  <button type="button" onClick={() => { setNoTitle(true); setMenuOpen(false); }} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                    No Title (dbl-click back)
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <div className="p-4 flex flex-col items-center justify-center gap-2 bg-[#DFDFDF]">
          {mode === 'analog' ? (
            <svg width="196" height="196" viewBox="0 0 200 200" aria-label="Analog clock">
              <circle cx="100" cy="100" r="92" fill="#FFFFFF" stroke="#000000" strokeWidth="3" />
              {Array.from({ length: 12 }, (_, i) => {
                const ang = (i * 30 * Math.PI) / 180;
                const x = 100 + Math.sin(ang) * 78;
                const y = 100 - Math.cos(ang) * 78;
                return (
                  <rect
                    key={i}
                    x={x - (i % 3 === 0 ? 4 : 2.5)}
                    y={y - (i % 3 === 0 ? 4 : 2.5)}
                    width={i % 3 === 0 ? 8 : 5}
                    height={i % 3 === 0 ? 8 : 5}
                    fill="#008080"
                    stroke="#000000"
                    strokeWidth="0.8"
                  />
                );
              })}
              {/* Hour Hand */}
              <line
                x1="100"
                y1="100"
                x2={100 + Math.sin((hr * 30 * Math.PI) / 180) * 48}
                y2={100 - Math.cos((hr * 30 * Math.PI) / 180) * 48}
                stroke="#000000"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Minute Hand */}
              <line
                x1="100"
                y1="100"
                x2={100 + Math.sin((min * 6 * Math.PI) / 180) * 68}
                y2={100 - Math.cos((min * 6 * Math.PI) / 180) * 68}
                stroke="#000000"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Second Hand */}
              {showSeconds && (
                <line
                  x1="100"
                  y1="100"
                  x2={100 + Math.sin((sec * 6 * Math.PI) / 180) * 76}
                  y2={100 - Math.cos((sec * 6 * Math.PI) / 180) * 76}
                  stroke="#DC2626"
                  strokeWidth="1.6"
                />
              )}
              <circle cx="100" cy="100" r="4" fill="#000000" />
            </svg>
          ) : (
            <div className="w-full py-8 px-4 bg-[#111827] border-2 border-black text-center font-mono text-3xl font-bold tracking-widest text-[#38BDF8]">
              {digitalText}
            </div>
          )}
          {showDate && (
            <div className="font-mono text-xs font-bold px-2.5 py-0.5 bg-white border border-black">
              {dateText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
