/**
 * Phase 6A-2C: Sculpted 9-Era Hardware Monitor Hosting 60fps `<EraLiveCinemaCanvas />`
 * - Subtle ±2.5° 3D perspective parallax tilt + pointer-tracked glass specular sheen
 *   (auto-disabled on coarse/touch pointers and when `reducedMotion` is ON).
 * - Crisp `● LIVE` / `PAUSE` bezel pill (`data-testid="diorama-play-toggle"`), defaulting
 *   to paused static frame when `reducedMotion` is ON while allowing manual Play.
 * - Real `DEGAUSS` chromatic wave warp + shake + mute-safe SFX on CRT eras (`1.0`–`xp`).
 * - Preserves live `Chime` 14-bar analyser waveform, live ticking `HH:MM` clock, glowing
 *   hardware power LED, and all 9 balanced right-side preview controls.
 * - Double-clicking inside the mini cinema enters that Windows era cleanly.
 * - Zero Unicode emojis, zero raw dingbats, zero raw URLs.
 */
import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import type { EraId } from '../../kernel/types';
import type { Win31ColorSchemeOption } from '../../system/systemSettingsStore';
import { EraLiveCinemaCanvas } from './EraLiveCinemaCanvas';

export interface EraDioramaMonitorProps {
  era: EraId;
  win9xEdition: '95' | '98';
  onChangeWin9xEdition: (ed: '95' | '98') => void;
  win8Edition: '8' | '8.1';
  onChangeWin8Edition: (ed: '8' | '8.1') => void;
  xpVariant: string;
  onChangeXpVariant: (v: string) => void;
  darkMode: boolean;
  onChangeDarkMode: (dark: boolean) => void;
  win31Scheme: Win31ColorSchemeOption;
  onChangeWin31Scheme: (s: Win31ColorSchemeOption) => void;
  auditioning: boolean;
  onAudition: () => void;
  isFa: boolean;
  accentHex: string;
  muted: boolean;
  reducedMotion: boolean;
  compact?: boolean;
  isActive?: boolean;
  onDoubleClickEnter?: () => void;
}

const DIORAMA_CSS = `
@keyframes edm-degauss-shake {
  0%   { transform: translate(0, 0) scale(1); filter: none; }
  12%  { transform: translate(-3px, 1px) scale(1.02) skewX(-2.5deg); filter: hue-rotate(48deg) saturate(1.9) contrast(1.18); }
  26%  { transform: translate(3px, -1px) scale(0.985) skewX(2.2deg); filter: hue-rotate(-36deg) saturate(1.6) brightness(1.12); }
  44%  { transform: translate(-2px, 0) scale(1.01) skewX(-1.2deg); filter: hue-rotate(22deg) saturate(1.3); }
  64%  { transform: translate(1.5px, 0.5px) scale(0.995) skewX(0.6deg); filter: hue-rotate(-10deg); }
  84%  { transform: translate(-0.8px, 0) scale(1.002); filter: saturate(1.1); }
  100% { transform: translate(0, 0) scale(1); filter: none; }
}
@keyframes edm-degauss-rgb {
  0%   { opacity: 0; }
  18%  { opacity: 0.55; transform: translateX(-3px); }
  45%  { opacity: 0.35; transform: translateX(3px); }
  75%  { opacity: 0.14; transform: translateX(-1px); }
  100% { opacity: 0; transform: translateX(0); }
}
@keyframes edm-live-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%      { opacity: 0.45; transform: scale(0.84); }
}
.edm-degauss-active {
  animation: edm-degauss-shake 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.edm-degauss-rgb-active {
  animation: edm-degauss-rgb 700ms ease-out both;
}
.edm-live-dot {
  animation: edm-live-pulse 1.6s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .edm-degauss-active, .edm-degauss-rgb-active, .edm-live-dot { animation: none !important; }
}
`;

const XP_THEME_SWATCHES: Array<{ id: string; bg: string }> = [
  { id: 'Luna Blue', bg: 'linear-gradient(135deg, #3B82F6, #1D4ED8 55%, #1E3A8A)' },
  { id: 'Olive Green', bg: 'linear-gradient(135deg, #A3E635, #65A30D 55%, #3F6212)' },
  { id: 'Silver', bg: 'linear-gradient(135deg, #F1F5F9, #94A3B8 55%, #475569)' },
  { id: 'Royale', bg: 'linear-gradient(135deg, #60A5FA 0%, #1E3A8A 48%, #091534 52%, #2563EB 100%)' },
  { id: 'Windows Classic', bg: 'linear-gradient(135deg, #ECE9D8, #B8B4A6 55%, #6B7280)' },
];

const WaveformBars: React.FC<{ active: boolean; accentHex: string; reducedMotion: boolean }> = ({
  active,
  accentHex,
  reducedMotion,
}) => {
  const [levels, setLevels] = useState<number[]>(() => Array.from({ length: 14 }, (_, i) => (i % 3 === 0 ? 0.25 : 0.16)));
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      setLevels(Array.from({ length: 14 }, (_, i) => (i % 3 === 0 ? 0.24 : 0.14)));
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }
    if (reducedMotion) {
      setLevels([0.4, 0.72, 0.52, 0.88, 0.65, 0.94, 0.58, 0.82, 0.68, 0.9, 0.48, 0.74, 0.44, 0.35]);
      return;
    }

    const start = performance.now();
    const bins = new Uint8Array(64);
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const analyser = soundEngine.getAnalyser();
      let hasSignal = false;
      if (analyser) {
        analyser.getByteFrequencyData(bins);
        for (let i = 0; i < 24; i++) {
          if (bins[i] > 6) {
            hasSignal = true;
            break;
          }
        }
      }
      const next = Array.from({ length: 14 }, (_, i) => {
        if (hasSignal) {
          const val = bins[Math.min(31, i * 2 + 1)] / 255;
          return Math.max(0.16, Math.min(1, val * 1.15));
        }
        const wave = Math.abs(Math.sin(t * 7.2 + i * 0.62)) * 0.6 + Math.abs(Math.cos(t * 4.4 - i * 0.4)) * 0.32;
        return Math.max(0.16, Math.min(1, wave * (1 - Math.abs(i - 6.5) / 14)));
      });
      setLevels(next);
      rafRef.current = window.requestAnimationFrame(loop);
    };
    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [active, reducedMotion]);

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="flex items-end gap-[2px] h-5 px-1.5 py-0.5 rounded bg-black/40 border border-white/10 shrink-0"
    >
      {levels.map((lv, i) => (
        <span
          key={i}
          className="w-[2px] rounded-full transition-[height] duration-75"
          style={{
            height: `${Math.round(lv * 15)}px`,
            background: active
              ? i % 2 === 0
                ? accentHex
                : '#34D399'
              : 'rgba(148,163,184,0.35)',
            boxShadow: active ? `0 0 6px ${accentHex}88` : undefined,
          }}
        />
      ))}
    </div>
  );
};

export const EraDioramaMonitor: React.FC<EraDioramaMonitorProps> = ({
  era,
  win9xEdition,
  onChangeWin9xEdition,
  win8Edition,
  onChangeWin8Edition,
  xpVariant,
  onChangeXpVariant,
  darkMode,
  onChangeDarkMode,
  win31Scheme,
  onChangeWin31Scheme,
  auditioning,
  onAudition,
  isFa,
  accentHex,
  muted,
  reducedMotion,
  compact = false,
  isActive = true,
  onDoubleClickEnter,
}) => {
  const [degaussing, setDegaussing] = useState(false);
  const [degaussSeq, setDegaussSeq] = useState(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !reducedMotion);
  const [crtPhosphor, setCrtPhosphor] = useState<'teal' | 'amber'>('teal');
  const [vistaTint, setVistaTint] = useState<'aurora' | 'obsidian'>('aurora');
  const [win7Tint, setWin7Tint] = useState<'harmony' | 'sapphire'>('harmony');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 28, gy: 18, active: false });
  const [clockLabel, setClockLabel] = useState<string>(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const degaussTimerRef = useRef<number | null>(null);
  const isCoarsePointerRef = useRef(false);

  useEffect(() => {
    isCoarsePointerRef.current = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const tick = () => {
      const d = new Date();
      setClockLabel(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    };
    const id = window.setInterval(tick, 15000);
    return () => {
      window.clearInterval(id);
      if (degaussTimerRef.current !== null) window.clearTimeout(degaussTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setIsPlaying(false);
      setTilt({ rx: 0, ry: 0, gx: 28, gy: 18, active: false });
    }
  }, [reducedMotion]);

  const isCrtEra = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isAeroEra = era === 'vista' || era === '7';
  const isMetroEra = era === '8';

  const triggerDioramaDegauss = () => {
    if (!muted) {
      try {
        soundEngine.unlock();
        soundEngine.syncVolume();
        soundEngine.playDegauss();
      } catch {
        /* audio unavailable */
      }
    }
    if (reducedMotion) return;
    setDegaussSeq((n) => n + 1);
    setDegaussing(true);
    if (degaussTimerRef.current !== null) window.clearTimeout(degaussTimerRef.current);
    degaussTimerRef.current = window.setTimeout(() => setDegaussing(false), 740);
  };

  const handleBezelMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || isCoarsePointerRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    setTilt({
      rx: -ny * 2.5,
      ry: nx * 2.5,
      gx: Math.round(((e.clientX - r.left) / r.width) * 100),
      gy: Math.round(((e.clientY - r.top) / r.height) * 100),
      active: true,
    });
  };

  const handleBezelLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 28, gy: 18, active: false });
  };

  const rFrame = isMetroEra ? 'rounded-none' : isAeroEra ? 'rounded-2xl' : 'rounded-xl';
  const rInner = isMetroEra ? 'rounded-none' : 'rounded-md';
  const rCtrl = isMetroEra ? 'rounded-none' : 'rounded-lg';

  return (
    <div className="flex flex-col gap-2">
      <style>{DIORAMA_CSS}</style>

      {/* Sculpted Hardware Monitor Frame with Subtle 3D Parallax Tilt */}
      <div
        dir="ltr"
        onMouseMove={handleBezelMove}
        onMouseLeave={handleBezelLeave}
        style={{
          transform: reducedMotion
            ? undefined
            : `perspective(920px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transition: tilt.active ? 'transform 90ms ease-out' : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative p-2 flex flex-col will-change-transform ${rFrame} ${
          isCrtEra
            ? 'bg-gradient-to-b from-slate-600/80 via-slate-700/90 to-slate-800/95 border-2 border-slate-500/70 shadow-inner'
            : isAeroEra
              ? 'bg-sky-900/35 border border-sky-200/45 shadow-[0_0_26px_rgba(56,189,248,0.22)] backdrop-blur-md'
              : isMetroEra
                ? 'bg-[#0E121B] border border-[#00ADEF]/65 shadow-2xl'
                : 'bg-slate-900/95 border border-white/22 shadow-2xl'
        }`}
      >
        {isMetroEra && (
          <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-[2px] bg-[#00ADEF]" />
        )}

        <div
          className={`group relative overflow-hidden border border-black/60 ${compact ? 'h-[150px]' : 'h-[172px]'} ${rInner} ${
            degaussing ? 'edm-degauss-active' : ''
          }`}
        >
          <EraLiveCinemaCanvas
            era={era}
            win9xEdition={win9xEdition}
            win8Edition={win8Edition}
            xpVariant={xpVariant}
            darkMode={darkMode}
            win31Scheme={win31Scheme}
            crtPhosphor={crtPhosphor}
            vistaTint={vistaTint}
            win7Tint={win7Tint}
            clockLabel={clockLabel}
            isPlaying={isPlaying}
            isActive={isActive}
            reducedMotion={reducedMotion}
            degaussSeq={degaussSeq}
            accentHex={accentHex}
            onDoubleClickEnter={onDoubleClickEnter}
          />

          {/* Subtle CRT Scanlines Overlay */}
          {isCrtEra && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-18"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 3px)',
              }}
            />
          )}

          {/* Chromatic RGB Degauss Flash Overlay */}
          {degaussing && (
            <div
              aria-hidden="true"
              className="edm-degauss-rgb-active pointer-events-none absolute inset-0 mix-blend-screen"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,0,100,0.45), rgba(0,255,180,0.35), rgba(0,140,255,0.45))',
              }}
            />
          )}

          {/* Moving Diagonal Glass Specular Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              background: isAeroEra
                ? `radial-gradient(180px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 70%), linear-gradient(135deg, rgba(255,255,255,0.18), transparent 46%)`
                : `radial-gradient(160px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.12), transparent 70%), linear-gradient(135deg, rgba(255,255,255,0.1), transparent 44%)`,
            }}
          />

          {/* Subtle Hover Interaction Hint */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200`}
          >
            <span className={`px-2 py-0.5 text-[8px] font-medium bg-black/75 border border-white/20 text-slate-100 backdrop-blur-sm whitespace-nowrap ${isMetroEra ? 'rounded-none' : 'rounded-full'}`}>
              {isFa ? 'کلیک: تعامل زنده · دابل‌کلیک: ورود' : 'Click to interact · Double-click to enter'}
            </span>
          </div>
        </div>

        {/* Sculpted Hardware Bezel Chin with Glowing Power LED, ● LIVE / Pause & DEGAUSS (ALL 9 Eras) */}
        <div className="pt-1.5 px-1 flex items-center justify-between gap-1.5 text-[8.5px] text-slate-300 font-mono">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isCrtEra
                  ? 'bg-emerald-400 shadow-[0_0_7px_#34d399]'
                  : 'bg-cyan-200 shadow-[0_0_7px_rgba(165,243,252,0.95)]'
              }`}
            />
            <span className="truncate">
              {isCrtEra
                ? era === '1.0' ? 'CRT CGA/EGA' : era === '3.1' ? 'CRT VGA' : 'CRT SVGA'
                : era === 'vista'
                  ? 'AERO GLASS HD'
                  : era === '7'
                    ? 'AERO CLEAR LCD'
                    : era === '8'
                      ? win8Edition === '8.1' ? 'METRO IPS 8.1' : 'METRO IPS 8.0'
                      : era === '10'
                        ? 'FLUENT LED FHD'
                        : 'FLUENT 2 HDR'}
            </span>
          </span>

          <div className="inline-flex items-center gap-1 shrink-0">
            {/* ● LIVE / PAUSE Toggle */}
            <button
              type="button"
              data-testid="diorama-play-toggle"
              onClick={() => setIsPlaying((v) => !v)}
              title={isPlaying ? (isFa ? 'توقف پیش‌نمایش زنده' : 'Pause Live Preview') : (isFa ? 'پخش پیش‌نمایش زنده' : 'Play Live Preview')}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 border text-[8px] font-bold cursor-pointer transition-colors ${
                isMetroEra ? 'rounded-none' : 'rounded'
              } ${
                isPlaying
                  ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/55 text-emerald-200'
                  : 'bg-white/10 hover:bg-white/20 border-white/25 text-slate-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isPlaying ? 'bg-emerald-400' : 'bg-slate-400'
                } ${isPlaying && !reducedMotion ? 'edm-live-dot' : ''}`}
              />
              <span>{isPlaying ? 'LIVE' : 'PAUSED'}</span>
              {isPlaying ? (
                <svg width="7.5" height="7.5" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                  <rect x="2.2" y="2" width="2.6" height="8" />
                  <rect x="7.2" y="2" width="2.6" height="8" />
                </svg>
              ) : (
                <svg width="7.5" height="7.5" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                  <polygon points="3,1.8 10,6 3,10.2" />
                </svg>
              )}
            </button>

            {isCrtEra ? (
              <button
                type="button"
                data-testid="diorama-degauss-btn"
                onClick={triggerDioramaDegauss}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/55 text-amber-200 text-[8px] font-bold cursor-pointer transition-colors"
              >
                <svg width="8.5" height="8.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M8.8 1.8L3.5 9h4l-.8 5.2 5.8-7.4h-4l.3-5Z" />
                </svg>
                <span>DEGAUSS</span>
              </button>
            ) : (
              <span className="hidden sm:inline text-[8px] text-slate-400 tabular-nums">
                {era === 'vista' || era === '7' ? '1280x800' : era === '11' ? '3840x2160' : '1920x1080'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Inline Audition Chime + Live 14-Bar Waveform + Era-Native Live Switches */}
      <div className={`flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5 bg-white/[0.045] border border-white/12 ${rCtrl}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            data-testid="diorama-chime-btn"
            onClick={onAudition}
            className={`inline-flex items-center gap-1.5 px-2 py-1 bg-white/10 hover:bg-white/20 border border-white/16 text-[10.5px] font-semibold text-white cursor-pointer transition-colors whitespace-nowrap ${rCtrl}`}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke={accentHex} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6.5h2.2l3-2.5v8l-3-2.5H3V6.5Z" />
              <path d="M11 5.3a3.6 3.6 0 0 1 0 5.4M12.8 3.5a6 6 0 0 1 0 9" />
            </svg>
            <span>{isFa ? 'صدای شروع' : 'Chime'}</span>
          </button>
          <WaveformBars active={auditioning} accentHex={accentHex} reducedMotion={reducedMotion} />
        </div>

        {era === '1.0' && (
          <div dir="ltr" data-testid="diorama-10-phosphor" className={`inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] ${rCtrl}`}>
            {([
              ['teal', 'Teal'],
              ['amber', 'Amber CRT'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCrtPhosphor(id)}
                className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                  crtPhosphor === id
                    ? id === 'amber'
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'bg-teal-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {era === '3.1' && (
          <div dir="ltr" className={`inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] ${rCtrl}`}>
            {([
              ['default', 'Default'],
              ['hotdog', 'Hot Dog'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeWin31Scheme(id)}
                className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                  win31Scheme === id
                    ? id === 'hotdog'
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'bg-teal-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {era === '95' && (
          <div dir="ltr" className={`inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] ${rCtrl}`}>
            <button
              type="button"
              onClick={() => onChangeWin9xEdition('95')}
              className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                win9xEdition === '95' ? 'bg-slate-200 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              95
            </button>
            <button
              type="button"
              onClick={() => onChangeWin9xEdition('98')}
              className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                win9xEdition === '98' ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              98 SE
            </button>
          </div>
        )}

        {era === 'xp' && (
          <div dir="ltr" data-testid="diorama-xp-swatches" className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-full bg-black/40 border border-white/15">
            {XP_THEME_SWATCHES.map((sw) => {
              const sel = xpVariant === sw.id;
              return (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.id}
                  aria-label={sw.id}
                  onClick={() => onChangeXpVariant(sw.id)}
                  className={`w-3.5 h-3.5 rounded-full border cursor-pointer transition-transform ${
                    sel ? 'scale-115 border-white ring-2 ring-white/60' : 'border-white/40 opacity-85 hover:opacity-100'
                  }`}
                  style={{ background: sw.bg }}
                />
              );
            })}
          </div>
        )}

        {era === 'vista' && (
          <div dir="ltr" data-testid="diorama-vista-tint" className={`inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] ${rCtrl}`}>
            {([
              ['aurora', 'Aurora'],
              ['obsidian', 'Obsidian'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setVistaTint(id)}
                className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                  vistaTint === id
                    ? id === 'aurora'
                      ? 'bg-teal-400 text-slate-950 font-bold'
                      : 'bg-slate-200 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {era === '7' && (
          <div dir="ltr" data-testid="diorama-win7-tint" className={`inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] ${rCtrl}`}>
            {([
              ['harmony', 'Harmony'],
              ['sapphire', 'Sapphire'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setWin7Tint(id)}
                className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                  win7Tint === id
                    ? id === 'harmony'
                      ? 'bg-sky-400 text-slate-950 font-bold'
                      : 'bg-blue-600 text-white font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {era === '8' && (
          <div dir="ltr" className="inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] rounded-none">
            <button
              type="button"
              onClick={() => onChangeWin8Edition('8')}
              className={`px-2 py-0.5 cursor-pointer rounded-none ${
                win8Edition === '8' ? 'bg-[#7C3AED] text-white font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              8.0
            </button>
            <button
              type="button"
              onClick={() => onChangeWin8Edition('8.1')}
              className={`px-2 py-0.5 cursor-pointer rounded-none ${
                win8Edition === '8.1' ? 'bg-[#00ADEF] text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              8.1
            </button>
          </div>
        )}

        {(era === '10' || era === '11') && (
          <div dir="ltr" className={`inline-flex bg-black/45 border border-white/15 p-0.5 text-[9.5px] ${rCtrl}`}>
            <button
              type="button"
              onClick={() => onChangeDarkMode(false)}
              className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                !darkMode ? 'bg-white text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => onChangeDarkMode(true)}
              className={`px-2 py-0.5 cursor-pointer ${rCtrl} ${
                darkMode ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Dark
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
