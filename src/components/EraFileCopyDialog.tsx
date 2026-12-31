import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

const CLASSIC_ETAS = [
  '14 seconds',
  '42 minutes',
  '19 years',
  '3 hours 11 minutes',
  '6 seconds',
  '1 second',
];

export const EraFileCopyDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const open = useRealismStore((s) => s.fileCopyOpen);
  const setOpen = useRealismStore((s) => s.setFileCopyOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [pct, setPct] = useState(0);
  const [paused, setPaused] = useState(false);
  const [etaIdx, setEtaIdx] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [graphPts, setGraphPts] = useState<number[]>(() => Array.from({ length: 34 }, () => 62));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open) return;
    setPct(0);
    setPaused(false);
    setEtaIdx(0);
    setGraphPts(Array.from({ length: 34 }, () => 58));
    unlockAchievement('file-historian');
  }, [open, unlockAchievement]);

  useEffect(() => {
    if (!open || paused || pct >= 100) return;
    const id = window.setInterval(() => {
      setPct((p) => {
        const next = Math.min(100, p + 4);
        if (next >= 100) {
          try {
            soundEngine.playDing();
          } catch {
            /* audio unavailable */
          }
        }
        return next;
      });
      setEtaIdx((i) => (i + 1) % CLASSIC_ETAS.length);
      setGraphPts((prev) => [...prev.slice(1), 50 + Math.round(Math.random() * 40)]);
    }, 240);
    return () => window.clearInterval(id);
  }, [open, paused, pct]);

  // Flatline throughput graph while paused
  useEffect(() => {
    if (!open || !paused) return;
    const id = window.setInterval(() => {
      setGraphPts((prev) => [...prev.slice(1), 2]);
    }, 240);
    return () => window.clearInterval(id);
  }, [open, paused]);

  const isModern = era === '8' || era === '10' || era === '11';

  useEffect(() => {
    if (!open || !isModern || !detailsOpen) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E2E8F0';
    for (let y = 16; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.beginPath();
    graphPts.forEach((v, idx) => {
      const px = (idx / Math.max(1, graphPts.length - 1)) * w;
      const py = h - (v / 100) * (h - 6) - 3;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [open, isModern, detailsOpen, graphPts]);

  if (!open) return null;

  const isAero = era === 'vista' || era === '7';

  // 8 / 10 / 11 Modern Live Throughput Graph + Pause/Resume
  if (isModern) {
    return (
      <div
        data-testid="era-file-copy-dialog"
        className="fixed bottom-12 right-4 w-[410px] max-w-[94vw] bg-white text-slate-900 border border-slate-300 rounded-xl shadow-2xl overflow-hidden text-xs select-none"
        style={{ zIndex: Z_LAYERS.flyout + 18 }}
      >
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between font-semibold">
          <span>{pct >= 100 ? 'Copied 500 MB (Complete)' : `${Math.round(pct)}% complete — Copying 500 MB`}</span>
          <div className="flex items-center gap-1.5">
            {pct < 100 && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-[11px] cursor-pointer"
              >
                {paused ? '▶ Resume' : '⏸ Pause'}
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} className="px-2 py-0.5 rounded hover:bg-rose-600 hover:text-white cursor-pointer">
              ×
            </button>
          </div>
        </div>
        <div className="p-4 space-y-2.5">
          <div className="flex justify-between text-[11px]">
            <span>From: Local Disk (C:) → Data (D:)</span>
            <span className="font-semibold text-emerald-700">{paused ? '0 MB/s (Paused)' : '312 MB/s'}</span>
          </div>
          {detailsOpen && (
            <canvas ref={canvasRef} width={370} height={74} className="w-full h-18 border border-slate-300 rounded" />
          )}
          <div className="flex items-center justify-between pt-1">
            <button type="button" onClick={() => setDetailsOpen((d) => !d)} className="text-sky-700 hover:underline cursor-pointer text-[11px]">
              {detailsOpen ? '⌃ Fewer details' : '⌄ More details'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="px-3 py-1 rounded bg-sky-600 text-white font-semibold cursor-pointer">
              {pct >= 100 ? 'Done' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Vista / 7 Aero Glass Shimmering Emerald Progress Bar
  if (isAero) {
    return (
      <div
        data-testid="era-file-copy-dialog"
        className="fixed bottom-12 right-4 w-[400px] max-w-[94vw] rounded-lg border border-white/80 bg-white/95 text-slate-900 shadow-2xl backdrop-blur-xl overflow-hidden text-xs select-none"
        style={{ zIndex: Z_LAYERS.flyout + 18 }}
      >
        <div className="px-3.5 py-2 bg-gradient-to-b from-[#CBE3F9] to-[#94C5F2] font-semibold flex justify-between">
          <span>Copying 142 items (500 MB)</span>
          <button type="button" onClick={() => setOpen(false)} className="cursor-pointer font-bold">×</button>
        </div>
        <div className="p-4 space-y-3">
          <div className="text-[11px]">
            {pct >= 100 ? 'Copy complete!' : `About ${Math.max(1, Math.round((100 - pct) / 10))} seconds remaining • Speed: 48.2 MB/s`}
          </div>
          <div className="h-4 rounded bg-slate-200 border border-slate-400 overflow-hidden">
            <div
              className="h-full bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-700 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between items-center">
            <button type="button" onClick={() => setDetailsOpen((d) => !d)} className="text-sky-700 hover:underline cursor-pointer text-[11px]">
              {detailsOpen ? 'Fewer details ▴' : 'More details ▾'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="px-3 py-1 rounded border border-slate-400 bg-slate-100 cursor-pointer font-semibold">
              {pct >= 100 ? 'OK' : 'Cancel'}
            </button>
          </div>
          {detailsOpen && (
            <div className="text-[11px] text-slate-600 border-t border-slate-200 pt-2">
              Name: Windows_Archive_Backup.iso • Items remaining: {Math.max(0, Math.round((100 - pct) * 1.4))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 95 / 98 / XP Flying Paper Sheets + Absurd Fluctuating ETA
  return (
    <div
      data-testid="era-file-copy-dialog"
      className="fixed bottom-12 right-4 w-[380px] max-w-[94vw] bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl text-xs select-none"
      style={{ zIndex: Z_LAYERS.flyout + 18 }}
    >
      <div className="px-3 py-1 bg-[#000080] text-white font-bold flex justify-between">
        <span>Copying...</span>
        <button type="button" onClick={() => setOpen(false)} className="cursor-pointer">×</button>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between px-4 py-2 bg-white border border-neutral-400 rounded">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" /></svg>
          <span className="inline-flex items-center gap-1.5 animate-bounce" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /></svg><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /></svg></span>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 19V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v2" /><path d="M3 19l3-8h15l-3 8H3Z" /></svg>
        </div>
        <div className="text-[11px] font-medium">
          {pct >= 100 ? 'Done! 500 MB copied.' : `Time remaining: ${CLASSIC_ETAS[etaIdx]}`}
        </div>
        <div className="h-4 border border-neutral-600 bg-white p-0.5">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={() => setOpen(false)} className="min-w-[74px] py-1 bg-[#E1E1E1] border border-neutral-600 cursor-pointer font-semibold">
            {pct >= 100 ? 'Close' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};
