/**
 * Phase 5F-2B-Final: True 3D-Perspective Windows Flip 3D Cascade (Vista / Win 7)
 * - Diagonal perspective(1200px) rotateY(32deg) glass stack with reflections underneath.
 * - Mouse wheel, Arrow keys, Tab / Shift+Tab, direct card click, Enter & Esc support.
 * - Rear Desktop card minimizes all open windows to reveal the desktop cleanly.
 * - Subtle mute-safe Web Audio airy whoosh SFX on every cycle step.
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { EraIcon } from '../eras/icons';
import { APP_META } from '../kernel/appMeta';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';

let flipAudioCtx: AudioContext | null = null;
function playFlipWhoosh(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!flipAudioCtx) flipAudioCtx = new AudioCtor();
    const ctx = flipAudioCtx;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    /* ignore */
  }
}

const FlipStackSvg: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 5.5 7 3v12l-5-2.5Z" fill="currentColor" fillOpacity="0.22" />
    <path d="M7.2 6.5 11.5 4.2v9.6l-4.3-2.1" />
    <path d="M11.6 7.5 15.8 5.5v7l-4.2 2" />
  </svg>
);

export const Flip3DOverlay: React.FC = () => {
  const flip3DOpen = useSystem((s) => s.flip3DOpen);
  const setFlip3DOpen = useSystem((s) => s.setFlip3DOpen);
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const windows = useWindowManager((s) => s.windows);
  const restore = useWindowManager((s) => s.restore);
  const minimizeAll = useWindowManager((s) => s.minimizeAll);

  const [frontIdx, setFrontIdx] = useState(0);

  // Include ALL open windows plus a trailing Desktop card slot
  const ordered = [...windows].sort((a, b) => b.z - a.z);
  const winCount = ordered.length;
  const totalSlots = winCount + 1;
  const isFa = lang === 'fa';

  useEffect(() => {
    if (flip3DOpen) {
      setFrontIdx(0);
      playFlipWhoosh(muted === 1);
    }
  }, [flip3DOpen, muted]);

  const stepForward = () => {
    if (totalSlots <= 1) return;
    playFlipWhoosh(muted === 1);
    setFrontIdx((i) => (i + 1) % totalSlots);
  };

  const stepBack = () => {
    if (totalSlots <= 1) return;
    playFlipWhoosh(muted === 1);
    setFrontIdx((i) => (i - 1 + totalSlots) % totalSlots);
  };

  useEffect(() => {
    if (!flip3DOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setFlip3DOpen(false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        stepForward();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) {
        e.preventDefault();
        stepBack();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setFlip3DOpen(false);
        if (frontIdx === winCount) {
          minimizeAll();
        } else if (ordered[frontIdx]) {
          restore(ordered[frontIdx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flip3DOpen, totalSlots, frontIdx, winCount, muted]);

  if (!flip3DOpen) return null;

  return (
    <div
      data-testid="vista-flip3d-overlay"
      onWheel={(e) => {
        if (totalSlots <= 1) return;
        if (e.deltaY > 0) stepForward();
        else stepBack();
      }}
      onClick={() => setFlip3DOpen(false)}
      className="fixed inset-0 flex flex-col items-center justify-center select-none overflow-hidden"
      style={{
        zIndex: Z_LAYERS.flip3d,
        perspective: '1200px',
        background:
          era === '7'
            ? 'radial-gradient(circle at 50% 45%, rgba(14, 116, 144, 0.45) 0%, rgba(2, 6, 23, 0.78) 100%)'
            : 'radial-gradient(circle at 50% 45%, rgba(15, 76, 84, 0.46) 0%, rgba(2, 6, 18, 0.84) 100%)',
        backdropFilter: 'blur(10px)',
      }}
    >
      {/* Header Pill */}
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="fixed top-14 flex items-center gap-3 px-4 py-1.5 rounded-full bg-slate-900/88 text-sky-100 border border-sky-400/45 shadow-xl text-xs max-w-[92vw] flex-wrap justify-center z-20"
      >
        <span className="font-bold text-teal-300 inline-flex items-center gap-1.5">
          <FlipStackSvg size={14} />
          <span>{era === '7' ? 'Windows 7 Flip 3D' : 'Windows Vista Flip 3D'}</span>
        </span>
        <span className="opacity-80">
          {isFa
            ? 'اسکرول / جهت‌ها برای ورق‌زدن · کلیک یا Enter برای انتخاب · Esc خروج'
            : 'Scroll / Arrows to flip · Click card or Enter to focus · Esc to exit'}
        </span>
        {totalSlots > 1 && (
          <button
            type="button"
            data-testid="flip3d-next-btn"
            onClick={stepForward}
            className="px-2.5 py-0.5 rounded-full bg-teal-500/25 hover:bg-teal-500/40 border border-teal-300/40 cursor-pointer font-semibold inline-flex items-center gap-1"
          >
            <FlipStackSvg size={12} />
            <span>{isFa ? 'بعدی' : 'Cycle'}</span>
          </button>
        )}
      </div>

      {/* True 3D-Perspective Diagonal Cascade */}
      <div
        className="relative w-[540px] max-w-[86vw] h-[340px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {ordered.map((win, idx) => {
          const rel = (idx - frontIdx + totalSlots) % totalSlots;
          const tx = rel * 86 - 70;
          const ty = -rel * 38 + 22;
          const tz = -rel * 135;
          const isFront = rel === 0;
          return (
            <div
              key={win.id}
              data-flip3d-card={win.id}
              onClick={(e) => {
                e.stopPropagation();
                if (!isFront) {
                  playFlipWhoosh(muted === 1);
                  setFrontIdx(idx);
                  return;
                }
                setFlip3DOpen(false);
                restore(win.id);
              }}
              className="absolute inset-0 rounded-xl border cursor-pointer transition-all duration-300 ease-out flex flex-col overflow-hidden"
              style={{
                zIndex: totalSlots + 2 - rel,
                transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateY(32deg)`,
                borderColor: isFront ? 'rgba(94, 234, 212, 0.92)' : 'rgba(255, 255, 255, 0.42)',
                background: 'rgba(15, 23, 42, 0.88)',
                boxShadow: isFront
                  ? '0 28px 70px rgba(0, 0, 0, 0.72), 0 0 32px rgba(45, 212, 191, 0.36)'
                  : '0 14px 34px rgba(0, 0, 0, 0.52)',
                opacity: rel > 5 ? 0.25 : 1,
                WebkitBoxReflect: 'below 8px linear-gradient(transparent 72%, rgba(255,255,255,0.16))',
              }}
            >
              <div
                className="px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-white border-b border-white/25"
                style={{
                  background:
                    era === '7'
                      ? 'linear-gradient(180deg, rgba(125, 211, 252, 0.52), rgba(12, 74, 110, 0.72))'
                      : 'linear-gradient(180deg, rgba(45, 212, 191, 0.36), rgba(8, 30, 38, 0.82))',
                }}
              >
                <div className="flex items-center gap-2 truncate">
                  <EraIcon kind={APP_META[win.appId].icon} size={16} />
                  <span className="truncate">{win.title}</span>
                </div>
                <span className="text-[10px] opacity-80">{win.w}×{win.h}</span>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-slate-900/80 to-slate-800/85 text-white relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(125deg, transparent 20%, rgba(255,255,255,0.12) 34%, transparent 48%)',
                  }}
                />
                <EraIcon kind={APP_META[win.appId].icon} size={62} />
                <div className="text-sm font-semibold text-center">{win.title}</div>
                <div className="text-[11px] text-sky-200/85">
                  {win.minimized
                    ? isFa
                      ? 'کوچک‌شده — کلیک برای بازگردانی'
                      : 'Minimized — click to restore'
                    : isFront
                      ? isFa
                        ? 'کلیک برای فعال‌سازی پنجره'
                        : 'Click again or press Enter to focus'
                      : isFa
                        ? 'کلیک برای آوردن به جلو'
                        : 'Click to bring to front'}
                </div>
              </div>
            </div>
          );
        })}

        {/* Rear Desktop Glass Card */}
        {(() => {
          const rel = (winCount - frontIdx + totalSlots) % totalSlots;
          const isFront = rel === 0;
          return (
            <div
              data-flip3d-card="desktop"
              onClick={(e) => {
                e.stopPropagation();
                setFlip3DOpen(false);
                minimizeAll();
              }}
              className="absolute inset-0 rounded-xl border cursor-pointer transition-all duration-300 ease-out flex flex-col items-center justify-center gap-3 p-6 text-white"
              style={{
                zIndex: totalSlots + 2 - rel,
                transform: `translate3d(${rel * 86 - 70}px, ${-rel * 38 + 22}px, ${-rel * 135}px) rotateY(32deg)`,
                borderColor: isFront ? 'rgba(94, 234, 212, 0.92)' : 'rgba(255, 255, 255, 0.45)',
                background:
                  era === '7'
                    ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.72), rgba(12, 74, 110, 0.90))'
                    : 'linear-gradient(135deg, rgba(13, 148, 136, 0.68), rgba(15, 23, 42, 0.92))',
                WebkitBoxReflect: 'below 8px linear-gradient(transparent 72%, rgba(255,255,255,0.16))',
              }}
            >
              <EraIcon kind="computer" size={58} />
              <div className="text-base font-semibold">
                {isFa ? 'دسکتاپ ویندوز' : 'Windows Desktop'}
              </div>
              <div className="text-xs text-slate-100 text-center">
                {winCount === 0
                  ? isFa
                    ? 'چند پنجره باز کنید تا در نمای سه‌بعدی بین آن‌ها ورق بزنید.'
                    : 'Open multiple windows to flip through them in 3D space.'
                  : isFa
                    ? 'کلیک برای کوچک‌کردن همه پنجره‌ها و نمایش دسکتاپ'
                    : 'Click to minimize all windows and show Desktop'}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
