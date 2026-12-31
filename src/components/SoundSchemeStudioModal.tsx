/**
 * Phase 5G-1: Interactive Bilingual 9-Era Windows Sound Scheme Studio (`mmsys.cpl`)
 * - Real-time 60fps Web Audio Waveform Oscilloscope Canvas tapped from `soundEngine.getAnalyser()`
 *   (cancels requestAnimationFrame cleanly on close/unmount!)
 * - 10 Era Selector tabs (`1.0`, `3.1`, `95`, `98 SE`, `XP`, `Vista`, `7`, `8/8.1`, `10`, `11`)
 * - 12 Audition Pads per era (always plays exact selected era with `ignoreOverride = true`)
 * - "Play All 9 Startups (1985 -> 2026)" guided tour with live highlight + clean Stop
 * - Live `Active OS Sound Scheme` override persisted to `systemSettingsStore.soundSchemeOverride`
 * - Zero Unicode emojis — pure crisp inline SVGs & Canvas.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type EraSoundId, type SoundEventKey } from '../audio/microsoftAudioEngine';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from './realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSystemSettings } from '../system/systemSettingsStore';

export const SOUND_STUDIO_OPEN_EVENT = 'wes:open-sound-scheme-studio';

export function openSoundSchemeStudio(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SOUND_STUDIO_OPEN_EVENT));
}

const STUDIO_ERAS: Array<{ id: EraSoundId; label: string; year: string; noteEn: string; noteFa: string }> = [
  { id: '1.0', label: 'Win 1.0', year: '1985', noteEn: 'PC Speaker square beeps', noteFa: 'بیپ مربعی اسپیکر داخلی' },
  { id: '3.1', label: 'Win 3.1', year: '1992', noteEn: 'Brassy TADA & CHIMES FM', noteFa: 'فن‌فار برنجی TADA و CHIMES' },
  { id: '95', label: 'Win 95', year: '1995', noteEn: 'Brian Eno-inspired ambient pad', noteFa: 'پد فضایی الهام‌گرفته از Eno' },
  { id: '98', label: 'Win 98 SE', year: '1998', noteEn: 'Warm harp & Cmaj9 string bloom', noteFa: 'آرپژ هارپ و آکورد ارکسترال' },
  { id: 'xp', label: 'Win XP', year: '2001', noteEn: 'Bright 4-note Rhodes & harp', noteFa: '۴ نت درخشان پیانو الکتریک' },
  { id: 'vista', label: 'Vista', year: '2007', noteEn: 'Crystalline glass marimba bell', noteFa: 'زنگ شیشه‌ای و ماریمبا' },
  { id: 'vista-glass', label: 'Vista Glass', year: '2008', noteEn: 'Ultimate Extra blown glass-harp resonance', noteFa: 'افزونه رسمی Ultimate: هارپ شیشه‌ای' },
  { id: 'vista-pearl', label: 'Vista Pearl', year: '2008', noteEn: 'Ultimate Extra warm ceramic-pearl bell', noteFa: 'افزونه رسمی Ultimate: زنگ گرم مروارید' },
  { id: '7', label: 'Win 7', year: '2009', noteEn: 'Ethereal sparkling Aero bells', noteFa: 'زنگ‌های کریستالی و درخشان' },
  { id: '8', label: 'Win 8/8.1', year: '2012', noteEn: 'Snappy Metro wooden marimba', noteFa: 'ماریمبای چوبی مترو' },
  { id: '10', label: 'Win 10', year: '2015', noteEn: 'Bright Fluent kalimba tri-tone', noteFa: 'کالیمبای شفاف Fluent' },
  { id: '11', label: 'Win 11', year: '2021', noteEn: 'Warm calm Rhodes Fmaj9 bloom', noteFa: 'آکورد گرم و آرام Rhodes' },
];

const SOUND_PADS: Array<{ key: SoundEventKey; en: string; fa: string; accent: string }> = [
  { key: 'startup', en: 'Startup', fa: 'شروع ویندوز', accent: '#0EA5E9' },
  { key: 'shutdown', en: 'Shutdown', fa: 'خاموش شدن', accent: '#6366F1' },
  { key: 'logon', en: 'Logon', fa: 'ورود کاربر', accent: '#22C55E' },
  { key: 'logoff', en: 'Logoff', fa: 'خروج کاربر', accent: '#14B8A6' },
  { key: 'criticalStop', en: 'Critical Stop', fa: 'خطای بحرانی', accent: '#EF4444' },
  { key: 'exclamation', en: 'Exclamation', fa: 'هشدار', accent: '#F59E0B' },
  { key: 'asterisk', en: 'Asterisk / Ding', fa: 'اعلان Ding', accent: '#3B82F6' },
  { key: 'usbInsert', en: 'USB Insert', fa: 'اتصال USB', accent: '#10B981' },
  { key: 'usbRemove', en: 'USB Remove', fa: 'قطع USB', accent: '#F97316' },
  { key: 'navClick', en: 'Explorer Click', fa: 'کلیک ناوبری', accent: '#64748B' },
  { key: 'recycleBin', en: 'Recycle Bin', fa: 'سطل بازیافت', accent: '#8B5CF6' },
  { key: 'notification', en: 'Notification', fa: 'اعلان سیستم', accent: '#EC4899' },
];

export const SoundSchemeStudioModal: React.FC = () => {
  const activeOsEra = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { settings, update } = useSystemSettings();

  const [open, setOpen] = useState(false);
  const [selectedEra, setSelectedEra] = useState<EraSoundId>('xp');
  const [activePad, setActivePad] = useState<SoundEventKey | null>(null);
  const [tourRunning, setTourRunning] = useState(false);
  const [tourIdx, setTourIdx] = useState<number>(-1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const tourTimersRef = useRef<number[]>([]);
  const padTimerRef = useRef<number | null>(null);

  const stopTour = () => {
    tourTimersRef.current.forEach((id) => window.clearTimeout(id));
    tourTimersRef.current = [];
    setTourRunning(false);
    setTourIdx(-1);
  };

  useEffect(() => {
    const onOpen = () => {
      soundEngine.unlock();
      setSelectedEra(activeOsEra === '95' ? '98' : activeOsEra);
      setOpen(true);
    };
    window.addEventListener(SOUND_STUDIO_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(SOUND_STUDIO_OPEN_EVENT, onOpen);
  }, [activeOsEra]);

  useEffect(() => {
    if (!open) {
      stopTour();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  // 60fps Live Web Audio Oscilloscope Canvas (cancels cleanly on close/unmount!)
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buffer = new Uint8Array(256);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#06111F';
      ctx.fillRect(0, 0, w, h);

      // Subtle oscilloscope grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const analyser = soundEngine.getAnalyser();
      if (analyser) {
        analyser.getByteTimeDomainData(buffer);
      } else {
        buffer.fill(128);
      }

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < buffer.length; i += 1) {
        const x = (i / (buffer.length - 1)) * w;
        const v = (buffer[i] - 128) / 128;
        const y = h / 2 + v * (h * 0.44);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open]);

  useEffect(() => () => {
    stopTour();
    if (padTimerRef.current !== null) window.clearTimeout(padTimerRef.current);
  }, []);

  if (!open) return null;

  const audition = (key: SoundEventKey, eraId: EraSoundId = selectedEra) => {
    soundEngine.unlock();
    soundEngine.syncVolume();
    soundEngine.playEvent(key, eraId, true);
    setActivePad(key);
    if (padTimerRef.current !== null) window.clearTimeout(padTimerRef.current);
    padTimerRef.current = window.setTimeout(() => setActivePad(null), 550);
  };

  const startTour = () => {
    stopTour();
    soundEngine.unlock();
    soundEngine.syncVolume();
    setTourRunning(true);
    STUDIO_ERAS.forEach((item, idx) => {
      const tid = window.setTimeout(() => {
        setTourIdx(idx);
        setSelectedEra(item.id);
        audition('startup', item.id);
        if (idx === STUDIO_ERAS.length - 1) {
          const endId = window.setTimeout(() => {
            setTourRunning(false);
            setTourIdx(-1);
          }, 2200);
          tourTimersRef.current.push(endId);
        }
      }, idx * 2400);
      tourTimersRef.current.push(tid);
    });
  };

  const eraMeta = STUDIO_ERAS.find((item) => item.id === selectedEra) ?? STUDIO_ERAS[4];

  const node = (
    <div
      className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
      style={{ zIndex: Z_LAYERS.windowBase + 46 }}
      onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div
        data-testid="sound-scheme-studio-modal"
        dir={isFa ? 'rtl' : 'ltr'}
        className="w-[740px] max-w-[96vw] max-h-[90dvh] flex flex-col rounded-2xl overflow-hidden bg-[#0B1526] text-slate-100 border border-sky-400/35 shadow-2xl"
        style={{ fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}
      >
        {/* Header */}
        <div className="shrink-0 px-4 py-3 flex items-center justify-between gap-2 bg-gradient-to-r from-[#0F294A] via-[#0B1D36] to-[#112A4C] border-b border-white/12">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {isFa ? 'استودیوی صدای ۹ نسل ویندوز' : '9-Era Windows Sound Scheme Studio'}
              </div>
              <div className="text-[10.5px] text-sky-200/75 truncate">
                {isFa ? 'سنتز چندلایه استودیویی با Hall Reverb استریو و اسیلوسکوپ زنده' : 'Studio multi-voice synthesis · Stereo Hall Reverb · Live Oscilloscope'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Sound Scheme Studio"
            className="w-8 h-8 rounded-lg hover:bg-rose-600/85 flex items-center justify-center cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M2 2l8 8M10 2L2 10" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* Live 60fps Oscilloscope + Guided Tour Controls */}
          <div className="rounded-xl overflow-hidden border border-sky-400/25 bg-[#06111F]">
            <canvas ref={canvasRef} width={680} height={108} className="w-full h-[104px] block" />
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-sky-300">{eraMeta.label} ({eraMeta.year})</span>
                <span className="opacity-70 truncate">{isFa ? eraMeta.noteFa : eraMeta.noteEn}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {tourRunning ? (
                  <button
                    type="button"
                    data-testid="sound-studio-stop-tour"
                    onClick={stopTour}
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                  >
                    {isFa ? 'توقف تور' : 'Stop Tour'} ({tourIdx + 1}/{STUDIO_ERAS.length})
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="sound-studio-play-tour"
                    onClick={startTour}
                    className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
                  >
                    {isFa ? 'پخش همه ۹ استارتاپ (۱۹۸۵ تا ۲۰۲۶)' : 'Play All Startups (1985 -> 2026)'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 10 Era Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {STUDIO_ERAS.map((item) => {
              const active = selectedEra === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`sound-studio-era-${item.id}`}
                  onClick={() => setSelectedEra(item.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-500 text-slate-950 border-white shadow'
                      : 'bg-white/[0.06] text-slate-200 border-white/12 hover:bg-white/[0.12]'
                  }`}
                >
                  {item.label} <span className="opacity-70 font-mono text-[9.5px]">{item.year}</span>
                </button>
              );
            })}
          </div>

          {/* 12 Interactive Sound Event Audition Pads */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SOUND_PADS.map((pad) => {
              const lit = activePad === pad.key;
              return (
                <button
                  key={pad.key}
                  type="button"
                  data-testid={`sound-pad-${pad.key}`}
                  onClick={() => audition(pad.key)}
                  className={`p-3 rounded-xl border text-start cursor-pointer transition-all flex flex-col gap-1.5 ${
                    lit ? 'scale-[0.98] bg-white/20 border-white' : 'bg-white/[0.05] border-white/12 hover:bg-white/[0.11]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: pad.accent }} />
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="opacity-75" aria-hidden="true">
                      <polygon points="4,2.5 13,8 4,13.5" />
                    </svg>
                  </div>
                  <div className="text-[11.5px] font-semibold leading-tight">{isFa ? pad.fa : pad.en}</div>
                </button>
              );
            })}
          </div>

          {/* Active OS Sound Scheme Override Selector */}
          <div className="p-3 rounded-xl border border-white/12 bg-white/[0.04] flex flex-wrap items-center justify-between gap-3 text-[11.5px]">
            <div>
              <div className="font-semibold text-sky-300">
                {isFa ? 'طرح صدای فعال سیستم‌عامل' : 'Active OS Sound Scheme Override'}
              </div>
              <div className="text-[10.5px] opacity-70">
                {isFa
                  ? 'مثلاً از صداهای ویندوز XP روی ویندوز ۱۱ استفاده کنید!'
                  : 'Use Auto (matches active era) or lock any era scheme across the entire OS.'}
              </div>
            </div>
            <select
              data-testid="sound-scheme-override-select"
              value={settings.soundSchemeOverride}
              onChange={(e) => {
                const val = e.target.value as 'auto' | EraSoundId;
                update({ soundSchemeOverride: val });
                soundEngine.playExplorerClick(val === 'auto' ? activeOsEra : val, true);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#0F233D] border border-sky-400/40 text-white text-[11.5px] outline-none cursor-pointer"
            >
              <option value="auto">{isFa ? 'خودکار (مطابق نسل فعال)' : 'Auto (Match Active Era)'}</option>
              {STUDIO_ERAS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label} ({e.year})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node;
};
