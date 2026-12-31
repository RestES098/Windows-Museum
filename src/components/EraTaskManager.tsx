import React, { useEffect, useRef, useState } from 'react';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const EraTaskManager: React.FC = () => {
  const era = useSystem((s) => s.era);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const open = useRealismStore((s) => s.taskMgrOpen);
  const setOpen = useRealismStore((s) => s.setTaskMgrOpen);

  const windows = useWindowManager((s) => s.windows);
  const forceClose = useWindowManager((s) => s.forceClose);
  const focus = useWindowManager((s) => s.focus);

  const [tab, setTab] = useState<'apps' | 'processes' | 'perf'>('apps');
  const [selectedWinId, setSelectedWinId] = useState<string | null>(null);
  const [cpuHist, setCpuHist] = useState<number[]>(() => Array.from({ length: 40 }, () => 14));
  const [memHist, setMemHist] = useState<number[]>(() => Array.from({ length: 40 }, () => 38));
  const cpuCanvasRef = useRef<HTMLCanvasElement>(null);
  const memCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  // Live simulated CPU & Memory samples
  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      const loadBase = 10 + windows.length * 6;
      const nextCpu = Math.max(4, Math.min(96, loadBase + Math.round((Math.random() - 0.35) * 18)));
      const nextMem = Math.max(22, Math.min(88, 30 + windows.length * 5 + Math.round((Math.random() - 0.5) * 4)));
      setCpuHist((prev) => [...prev.slice(1), nextCpu]);
      setMemHist((prev) => [...prev.slice(1), nextMem]);
    }, 650);
    return () => window.clearInterval(id);
  }, [open, windows.length]);

  const isModern = era === '8' || era === '10' || era === '11';

  // Draw scrolling <canvas> performance graphs
  useEffect(() => {
    if (!open || tab !== 'perf') return;
    const drawGraph = (canvas: HTMLCanvasElement | null, data: number[], stroke: string, bg: string, grid: string) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      ctx.beginPath();
      data.forEach((v, idx) => {
        const px = (idx / Math.max(1, data.length - 1)) * w;
        const py = h - (v / 100) * (h - 6) - 3;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    if (isModern) {
      drawGraph(cpuCanvasRef.current, cpuHist, '#0284C7', '#F8FAFC', '#E2E8F0');
      drawGraph(memCanvasRef.current, memHist, '#7C3AED', '#F8FAFC', '#E2E8F0');
    } else {
      drawGraph(cpuCanvasRef.current, cpuHist, '#22C55E', '#000000', '#064E3B');
      drawGraph(memCanvasRef.current, memHist, '#EAB308', '#000000', '#064E3B');
    }
  }, [open, tab, cpuHist, memHist, isModern]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const latestCpu = cpuHist[cpuHist.length - 1] ?? 14;
  const latestMem = memHist[memHist.length - 1] ?? 38;

  // 95 / 98 Compact "Close Program" Dialog
  if (isClassic) {
    return (
      <div
        data-testid="era-task-manager"
        className="fixed inset-0 bg-black/35 flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.flyout + 12 }}
        onPointerDown={() => setOpen(false)}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[340px] max-w-[92vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-xs select-none"
        >
          <div className="flex items-center justify-between px-2.5 py-1 bg-[#000080] text-white font-bold">
            <span>Close Program</span>
            <button type="button" onClick={() => setOpen(false)} className="cursor-pointer">
              ×
            </button>
          </div>
          <div className="p-3.5 space-y-3">
            <div className="border-2 border-inset border-[#808080] bg-white h-36 overflow-y-auto p-1">
              {windows.length === 0 ? (
                <div className="text-neutral-500 p-2">No running programs</div>
              ) : (
                windows.map((w) => (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWinId(w.id)}
                    className={`px-2 py-1 cursor-pointer ${
                      selectedWinId === w.id ? 'bg-[#000080] text-white' : 'hover:bg-sky-50'
                    }`}
                  >
                    {w.title}
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-between gap-2">
              <button
                type="button"
                disabled={!selectedWinId}
                onClick={() => {
                  if (selectedWinId) {
                    forceClose(selectedWinId);
                    setSelectedWinId(null);
                  }
                }}
                className="flex-1 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] disabled:opacity-50 cursor-pointer font-semibold"
              >
                End Task
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShutDownOpen(true);
                }}
                className="flex-1 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                Shut Down
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const processes = [
    { name: 'explorer.exe', cpu: '02', mem: '24,812 K', id: null },
    { name: 'dwm.exe', cpu: '04', mem: '31,104 K', id: null },
    { name: 'audiodg.exe', cpu: '01', mem: '8,420 K', id: null },
    ...windows.map((w) => ({
      name: `${w.appId}.exe`,
      cpu: '03',
      mem: `${14 + (w.title.length % 12)},240 K`,
      id: w.id,
    })),
  ];

  // XP / Vista / 7 & 8 / 10 / 11 Tabbed Task Manager
  return (
    <div
      data-testid="era-task-manager"
      className="fixed inset-0 bg-black/35 flex items-center justify-center"
      style={{ zIndex: Z_LAYERS.flyout + 12 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[450px] max-w-[95vw] text-xs select-none overflow-hidden shadow-2xl ${
          era === 'xp'
            ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg'
            : era === 'vista' || era === '7'
              ? 'bg-slate-100/94 text-slate-900 border border-white/80 rounded-lg backdrop-blur-xl'
              : era === '11'
                ? 'bg-white text-slate-900 border border-black/15 rounded-xl'
                : 'bg-white text-slate-900 border border-neutral-400'
        }`}
      >
        <div
          className="flex items-center justify-between px-3 py-1.5 font-semibold"
          style={{
            background:
              era === 'xp'
                ? 'linear-gradient(180deg, #0058EE 0%, #0054E3 100%)'
                : isModern
                  ? '#F8FAFC'
                  : 'linear-gradient(180deg, #CBE3F9, #94C5F2)',
            color: era === 'xp' ? '#FFFFFF' : '#0F172A',
          }}
        >
          <span>{isModern ? 'Task Manager' : 'Windows Task Manager'}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 flex items-center justify-center hover:bg-red-600 hover:text-white rounded-xs cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-3 space-y-3">
          <div className="flex gap-1 border-b border-neutral-300">
            {!isModern && (
              <button
                type="button"
                onClick={() => setTab('apps')}
                className={`px-3 py-1 border border-b-0 rounded-t cursor-pointer ${
                  tab === 'apps' ? 'bg-white font-semibold -mb-px pb-1.5' : 'bg-black/5 text-neutral-600'
                }`}
              >
                Applications
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('processes')}
              className={`px-3 py-1 border border-b-0 rounded-t cursor-pointer ${
                tab === 'processes' || (isModern && tab === 'apps')
                  ? 'bg-white font-semibold -mb-px pb-1.5'
                  : 'bg-black/5 text-neutral-600'
              }`}
            >
              Processes
            </button>
            <button
              type="button"
              onClick={() => setTab('perf')}
              className={`px-3 py-1 border border-b-0 rounded-t cursor-pointer ${
                tab === 'perf' ? 'bg-white font-semibold -mb-px pb-1.5' : 'bg-black/5 text-neutral-600'
              }`}
            >
              Performance
            </button>
          </div>

          {tab === 'apps' && !isModern && (
            <div className="space-y-2.5">
              <div className="border border-neutral-400 bg-white h-48 overflow-y-auto">
                <div className="grid grid-cols-[1fr_80px] px-2 py-1 bg-neutral-100 border-b font-semibold">
                  <span>Task</span>
                  <span>Status</span>
                </div>
                {windows.length === 0 ? (
                  <div className="p-3 text-neutral-500">No applications running</div>
                ) : (
                  windows.map((w) => (
                    <div
                      key={w.id}
                      onClick={() => setSelectedWinId(w.id)}
                      onDoubleClick={() => focus(w.id)}
                      className={`grid grid-cols-[1fr_80px] px-2 py-1 cursor-pointer ${
                        selectedWinId === w.id ? 'bg-[#316AC5] text-white' : 'hover:bg-sky-50'
                      }`}
                    >
                      <span className="truncate">{w.title}</span>
                      <span>Running</span>
                    </div>
                  ))
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={!selectedWinId}
                  onClick={() => {
                    if (selectedWinId) {
                      forceClose(selectedWinId);
                      setSelectedWinId(null);
                    }
                  }}
                  className="px-3 py-1 border border-neutral-500 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-45 cursor-pointer font-semibold"
                >
                  End Task
                </button>
              </div>
            </div>
          )}

          {(tab === 'processes' || (isModern && tab === 'apps')) && (
            <div className="space-y-2.5">
              <div className="border border-neutral-400 bg-white h-48 overflow-y-auto">
                <div className="grid grid-cols-[1fr_55px_85px] px-2 py-1 bg-neutral-100 border-b font-semibold">
                  <span>Image Name</span>
                  <span>CPU</span>
                  <span>Memory</span>
                </div>
                {processes.map((p, idx) => (
                  <div
                    key={`${p.name}-${idx}`}
                    onClick={() => p.id && setSelectedWinId(p.id)}
                    className={`grid grid-cols-[1fr_55px_85px] px-2 py-1 ${
                      p.id ? 'cursor-pointer' : 'opacity-80'
                    } ${p.id && selectedWinId === p.id ? 'bg-[#0078D4] text-white' : 'hover:bg-sky-50'}`}
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="tabular-nums">{p.cpu}%</span>
                    <span className="tabular-nums">{p.mem}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!selectedWinId}
                  onClick={() => {
                    if (selectedWinId) {
                      forceClose(selectedWinId);
                      setSelectedWinId(null);
                    }
                  }}
                  className="px-3 py-1 border border-neutral-500 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-45 cursor-pointer font-semibold"
                >
                  {isModern ? 'End task' : 'End Process'}
                </button>
              </div>
            </div>
          )}

          {tab === 'perf' && (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>CPU Usage History</span>
                  <span className="tabular-nums">{latestCpu}%</span>
                </div>
                <canvas ref={cpuCanvasRef} width={410} height={82} className="w-full h-20 border border-neutral-500" />
              </div>
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>{isModern ? 'Memory Usage' : 'PF Usage'}</span>
                  <span className="tabular-nums">{latestMem}%</span>
                </div>
                <canvas ref={memCanvasRef} width={410} height={82} className="w-full h-20 border border-neutral-500" />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1.5 border-t border-neutral-300 text-[11px] text-neutral-600">
            <span>Processes: {processes.length}</span>
            <span>CPU Usage: {latestCpu}%</span>
            <span>Commit Charge: {latestMem}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
