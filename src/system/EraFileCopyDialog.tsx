import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';

const CHAOTIC_ETAS_EN = [
  '5 seconds',
  '38 minutes',
  '19 days',
  '99 years remaining!',
  '2 hours 14 minutes',
  '4 seconds',
  '1 second',
];

const CHAOTIC_ETAS_FA = [
  '۵ ثانیه',
  '۳۸ دقیقه',
  '۱۹ روز',
  '۹۹ سال باقی‌مانده!',
  '۲ ساعت و ۱۴ دقیقه',
  '۴ ثانیه',
  '۱ ثانیه',
];

export const EraFileCopyDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const open = useRealismStore((s) => s.fileCopyOpen);
  const setOpen = useRealismStore((s) => s.setFileCopyOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [pct, setPct] = useState(0);
  const [paused, setPaused] = useState(false);
  const [etaIdx, setEtaIdx] = useState(0);
  const [moreDetails, setMoreDetails] = useState(true);
  const [speedHistory, setSpeedHistory] = useState<number[]>(() => Array.from({ length: 40 }, () => 0));

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isClassic = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isModern = era === '8' || era === '10' || era === '11';

  useEffect(() => {
    if (!open) {
      setPct(0);
      setPaused(false);
      setEtaIdx(0);
      setSpeedHistory(Array.from({ length: 40 }, () => 0));
      return;
    }
    unlockAchievement('file-historian');
  }, [open, unlockAchievement]);

  useEffect(() => {
    if (!open || paused || pct >= 100) return;
    const id = window.setInterval(() => {
      setPct((p) => {
        const next = Math.min(100, p + (isModern ? 4.5 : 3.5));
        if (next >= 100) {
          try {
            soundEngine.playVolumeDing(era);
          } catch {
            /* ignore */
          }
        }
        return next;
      });
      setEtaIdx((i) => (i + 1) % CHAOTIC_ETAS_EN.length);
      setSpeedHistory((prev) => [
        ...prev.slice(1),
        Math.round(180 + Math.sin(Date.now() * 0.004) * 65 + Math.random() * 75),
      ]);
    }, 220);
    return () => window.clearInterval(id);
  }, [open, paused, pct, isModern, era]);

  useEffect(() => {
    if (!open || !isModern || !paused) return;
    const id = window.setInterval(() => {
      setSpeedHistory((prev) => [...prev.slice(1), 0]);
    }, 240);
    return () => window.clearInterval(id);
  }, [open, isModern, paused]);

  useEffect(() => {
    if (!open || !isModern) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let y = 20; y < h; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.beginPath();
    speedHistory.forEach((spd, idx) => {
      const x = (idx / (speedHistory.length - 1)) * w;
      const y = h - Math.min(1, spd / 360) * (h - 10) - 4;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = paused ? 'rgba(234, 179, 8, 0.25)' : 'rgba(16, 185, 129, 0.28)';
    ctx.fill();

    ctx.beginPath();
    speedHistory.forEach((spd, idx) => {
      const x = (idx / (speedHistory.length - 1)) * w;
      const y = h - Math.min(1, spd / 360) * (h - 10) - 4;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = paused ? '#FACC15' : '#10B981';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [open, isModern, speedHistory, paused]);

  if (!open) return null;

  const currentSpeed = paused ? 0 : speedHistory[speedHistory.length - 1] || 245;
  const currentEta = isFa ? CHAOTIC_ETAS_FA[etaIdx] : CHAOTIC_ETAS_EN[etaIdx];

  return (
    <div
      data-testid="era-file-copy-dialog"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/30 flex items-center justify-center p-2"
      style={{ zIndex: Z_LAYERS.flyout + 16 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[430px] max-w-[95vw] overflow-hidden text-xs select-none ${
          era === '95' || era === '1.0' || era === '3.1'
            ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
            : era === 'xp'
              ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
              : isAero
                ? 'bg-slate-900/86 text-white border border-white/60 rounded-xl shadow-2xl backdrop-blur-xl'
                : era === '11'
                  ? 'bg-slate-900/94 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
                  : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl'
        }`}
      >
        <div
          className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
          style={{
            background: isClassic
              ? era === 'xp'
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : '#000080'
              : isAero
                ? 'linear-gradient(90deg, rgba(16,185,129,0.72), rgba(14,116,144,0.85))'
                : 'rgba(255,255,255,0.06)',
          }}
        >
          <span>
            {pct >= 100
              ? isFa
                ? 'کپی فایل‌ها با موفقیت انجام شد!'
                : 'Copy Complete!'
              : isFa
                ? `در حال کپی ۵۰۰ مگابایت... (${Math.round(pct)}%)`
                : `Copying 500 MB... (${Math.round(pct)}%)`}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-3">
          {isClassic && (
            <>
              {/* Classic Flying Paper Sheets SVG Animation */}
              <div className="h-14 flex items-center justify-between px-6 bg-white/50 rounded border border-black/15 relative overflow-hidden">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" /></svg>
                <div className="flex-1 mx-4 relative h-8">
                  <span
                    className="absolute text-base transition-all duration-200"
                    style={{
                      left: `${(pct * 3) % 85}%`,
                      top: `${Math.sin((pct / 10) * Math.PI) * 8 + 4}px`,
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /></svg>
                  </span>
                </div>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 19V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v2" /><path d="M3 19l3-8h15l-3 8H3Z" /></svg>
              </div>

              <div className="text-[11px] space-y-0.5">
                <div className="font-semibold">
                  {isFa ? 'فایل: GTA_Vice_City_Setup_500MB.iso' : 'Copying: Nostalgia_Archive_500MB.iso'}
                </div>
                <div className="opacity-80">
                  {isFa ? 'زمان باقی‌مانده:' : 'Time remaining:'}{' '}
                  <span className="font-bold text-blue-700">
                    {pct >= 100 ? (isFa ? 'انجام شد!' : 'Done!') : currentEta}
                  </span>
                </div>
              </div>

              {/* Chunky Classic Progress Bar */}
              <div className="h-4 bg-white border border-neutral-500 p-0.5 flex gap-0.5 overflow-hidden">
                {Array.from({ length: 20 }, (_, i) => (
                  <div
                    key={i}
                    className="flex-1 h-full"
                    style={{
                      background:
                        (i + 1) * 5 <= pct
                          ? era === 'xp'
                            ? '#22C55E'
                            : '#000080'
                          : 'transparent',
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {isAero && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-semibold">
                  {isFa ? 'کپی به پوشه Desktop' : 'Copying 1 item to Desktop'}
                </span>
                <span className="font-mono text-emerald-300 font-bold">
                  {pct >= 100 ? 'Done' : `${Math.round(currentSpeed / 5)}.4 MB/s`}
                </span>
              </div>
              <div className="h-4 rounded bg-black/45 border border-white/30 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-xs transition-all duration-200"
                  style={{
                    width: `${pct}%`,
                    background: 'linear-gradient(90deg, #059669 0%, #34D399 55%, #10B981 100%)',
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => setMoreDetails((m) => !m)}
                className="text-[11px] text-sky-300 hover:underline cursor-pointer"
              >
                {moreDetails
                  ? isFa
                    ? 'جزئیات کمتر ▴'
                    : 'Fewer details ▴'
                  : isFa
                    ? 'جزئیات بیشتر ▾'
                    : 'More details ▾'}
              </button>
              {moreDetails && (
                <div className="p-2.5 rounded bg-white/5 border border-white/15 text-[11px] space-y-1 opacity-90">
                  <div>{isFa ? 'نام فایل: Windows7_ISO_Backup.iso' : 'Name: Windows7_ISO_Backup.iso'}</div>
                  <div>{isFa ? 'از: D:\\Media → به: C:\\Desktop' : 'From: D:\\Media → To: C:\\Desktop'}</div>
                </div>
              )}
            </>
          )}

          {isModern && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">
                  {pct >= 100
                    ? isFa
                      ? '۱۰۰٪ تکمیل شد'
                      : '100% Complete'
                    : `${Math.round(pct)}% — ${currentSpeed} MB/s`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pct >= 100}
                    onClick={() => setPaused((p) => !p)}
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40 cursor-pointer"
                  >
                    {paused ? (isFa ? '▶ ادامه' : '▶ Resume') : isFa ? '⏸ توقف موقت' : '⏸ Pause'}
                  </button>
                </div>
              </div>

              <canvas
                ref={canvasRef}
                width={390}
                height={104}
                className="w-full h-26 rounded-lg border border-white/15"
              />

              <div className="text-[11px] opacity-80 flex items-center justify-between">
                <span>{isFa ? 'مسیر: C:\\Users\\Desktop' : 'Destination: C:\\Users\\Desktop'}</span>
                <span className="tabular-nums">{Math.round(pct * 5)} / 500 MB</span>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-1">
            {pct >= 100 ? (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                {isFa ? 'بستن' : 'Close'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1 rounded bg-black/15 hover:bg-black/25 cursor-pointer"
              >
                {isFa ? 'لغو (Cancel)' : 'Cancel'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
