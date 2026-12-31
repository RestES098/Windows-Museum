/**
 * Phase 5D-1: Authentic Multi-Era Disk Defragmenter (`defrag.exe` / `dfrgui.exe`)
 * - Live VFS statistics wired straight from `useVfs()`.
 * - Win 95 / 98 SE (also 1.0/3.1): Hypnotic 64x28 (1,792-block) 2D Canvas cluster grid
 *   with Pause/Resume/Stop, Show/Hide Details, Legend, and optional mute-safe lazy HDD seek-click synth.
 * - Win XP: Authentic MMC volume table + twin Before/After striped bars + Analyze + View Report modal.
 * - Vista-11: Optimize Drives (HDD Defrag vs SSD TRIM, persisted Last run, Scheduled optimization).
 * - Cleans up all intervals/RAFs cleanly on unmount. Zero Unicode emojis.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { formatBytes, getTotalUsedBytes, useVfs } from '../system/vfsStore';

const COLS = 64;
const ROWS = 28;
const TOTAL_BLOCKS = COLS * ROWS; // 1,792 blocks

const LAST_RUN_KEY = 'win_sim_defrag_state_v1';

// Block codes: 0=free, 1=contig, 2=frag, 3=unmovable, 4=reading, 5=writing
const BLOCK_COLORS = ['#FFFFFF', '#0000CC', '#FF0000', '#008000', '#FFFF00', '#00E5FF'];

interface PersistedDefragState {
  lastRunC: string;
  lastRunD: string;
  lastRunE: string;
  scheduledOn: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
}

function loadDefragState(): PersistedDefragState {
  try {
    const raw = localStorage.getItem(LAST_RUN_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<PersistedDefragState>;
      return {
        lastRunC: p.lastRunC ?? 'Never run',
        lastRunD: p.lastRunD ?? 'Never run',
        lastRunE: p.lastRunE ?? 'Never run',
        scheduledOn: Boolean(p.scheduledOn ?? true),
        frequency: p.frequency === 'daily' || p.frequency === 'monthly' ? p.frequency : 'weekly',
      };
    }
  } catch {
    /* ignore */
  }
  return {
    lastRunC: 'Never run',
    lastRunD: 'Never run',
    lastRunE: 'Never run',
    scheduledOn: true,
    frequency: 'weekly',
  };
}

function saveDefragState(next: PersistedDefragState): void {
  try {
    localStorage.setItem(LAST_RUN_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

function createInitialClusters(): Uint8Array {
  const arr = new Uint8Array(TOTAL_BLOCKS);
  for (let i = 0; i < TOTAL_BLOCKS; i++) {
    if (i < 42 || (i > 480 && i < 508) || (i > 1180 && i < 1196)) {
      arr[i] = 3; // Unmovable system cluster
    } else {
      const r = Math.random();
      if (r < 0.34) arr[i] = 1;
      else if (r < 0.62) arr[i] = 2;
      else arr[i] = 0;
    }
  }
  return arr;
}

export const DiskDefragmenter: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [muted] = useSimSetting<number>('Muted', 0);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const { nodes } = useVfs();

  const vfsStats = useMemo(() => {
    const all = Object.values(nodes);
    const files = all.filter((n) => n.kind === 'file');
    const folders = all.filter((n) => n.kind === 'folder');
    const usedBytes = getTotalUsedBytes(nodes);
    return { fileCount: files.length, folderCount: folders.length, usedBytes };
  }, [nodes]);

  const [selectedDrive, setSelectedDrive] = useState<'C' | 'D' | 'E'>('C');
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<'idle' | 'analyzing' | 'defragging' | 'done'>('idle');
  const [pct, setPct] = useState(0);
  const [showDetails, setShowDetails] = useState(true);
  const [hddClicks, setHddClicks] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [fragPct, setFragPct] = useState(28);
  const [persisted, setPersisted] = useState<PersistedDefragState>(() => loadDefragState());
  const [xpBeforeSnapshot, setXpBeforeSnapshot] = useState<number[]>(() =>
    Array.from({ length: 80 }, (_, i) => (i < 5 ? 3 : i % 4 === 0 ? 2 : i % 5 === 0 ? 0 : 1)),
  );
  const [xpAfterSnapshot, setXpAfterSnapshot] = useState<number[]>(() =>
    Array.from({ length: 80 }, (_, i) => (i < 5 ? 3 : i % 4 === 0 ? 2 : i % 5 === 0 ? 0 : 1)),
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clustersRef = useRef<Uint8Array>(createInitialClusters());
  const tickTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    unlockAchievement('defrag-zen');
  }, [unlockAchievement]);

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const cellW = canvas.width / COLS;
    const cellH = canvas.height / ROWS;
    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const data = clustersRef.current;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const code = data[r * COLS + c] ?? 0;
        ctx.fillStyle = BLOCK_COLORS[code] ?? '#FFFFFF';
        const x = Math.floor(c * cellW);
        const y = Math.floor(r * cellH);
        ctx.fillRect(x, y, Math.max(1, Math.floor(cellW - 1)), Math.max(1, Math.floor(cellH - 1)));
      }
    }
  };

  useEffect(() => {
    if (showDetails) {
      rafRef.current = window.requestAnimationFrame(drawCanvas);
    }
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [showDetails, era]);

  const updatePersisted = (patch: Partial<PersistedDefragState>) => {
    setPersisted((prev) => {
      const next = { ...prev, ...patch };
      saveDefragState(next);
      return next;
    });
  };

  const finishRun = () => {
    setRunning(false);
    setMode('done');
    setPct(100);
    setFragPct(0);
    const stamp = new Date().toLocaleString();
    if (selectedDrive === 'C') updatePersisted({ lastRunC: stamp });
    else if (selectedDrive === 'D') updatePersisted({ lastRunD: stamp });
    else updatePersisted({ lastRunE: stamp });
  };

  useEffect(() => {
    if (!running) return;
    const stepMs = mode === 'analyzing' ? 90 : 85;
    tickTimerRef.current = window.setInterval(() => {
      if (mode === 'analyzing') {
        setPct((prev) => {
          const next = Math.min(100, prev + 8);
          if (next >= 100) {
            setRunning(false);
            setMode('idle');
            setFragPct(18 + Math.round(Math.random() * 24));
            const snap = Array.from({ length: 80 }, (_, i) =>
              i < 5 ? 3 : i % 4 === 0 ? 2 : i % 3 === 0 ? 0 : 1,
            );
            setXpBeforeSnapshot(snap);
            setXpAfterSnapshot(snap);
          }
          return next;
        });
        return;
      }

      // Advance multiple clusters per tick for smooth visual flow
      const data = clustersRef.current;
      let moved = 0;
      for (let i = 0; i < TOTAL_BLOCKS; i++) {
        if (data[i] === 4) data[i] = 0;
        else if (data[i] === 5) data[i] = 1;
      }
      for (let k = 0; k < 18; k++) {
        let fragIdx = -1;
        for (let i = 0; i < TOTAL_BLOCKS; i++) {
          if (data[i] === 2) {
            fragIdx = i;
            break;
          }
        }
        if (fragIdx === -1) break;
        let dest = -1;
        for (let j = 0; j < fragIdx; j++) {
          if (data[j] === 0) {
            dest = j;
            break;
          }
        }
        data[fragIdx] = k === 0 ? 4 : 0;
        if (dest >= 0) data[dest] = k === 0 ? 5 : 1;
        else data[fragIdx] = 1;
        moved++;
      }

      let remainingFrag = 0;
      for (let i = 0; i < TOTAL_BLOCKS; i++) {
        if (data[i] === 2) remainingFrag++;
      }
      const nextFragPct = Math.round((remainingFrag / TOTAL_BLOCKS) * 100);
      setFragPct(nextFragPct);
      drawCanvas();

      // Update XP after stripe bar smoothly
      setXpAfterSnapshot((prev) =>
        prev.map((_, idx) => {
          if (idx < 5) return 3;
          const solidCount = Math.floor(((100 - nextFragPct) / 100) * 58) + 5;
          if (idx < solidCount) return 1;
          if (idx < solidCount + Math.ceil(remainingFrag / 120)) return 2;
          return 0;
        }),
      );

      if (hddClicks && muted !== 1) {
        try {
          soundEngine.playHddTick();
        } catch {
          /* audio unavailable */
        }
      }

      if (moved === 0 || remainingFrag === 0) {
        for (let i = 0; i < TOTAL_BLOCKS; i++) {
          if (data[i] === 4 || data[i] === 5 || data[i] === 2) data[i] = 1;
        }
        drawCanvas();
        finishRun();
      } else {
        setPct((p) => Math.min(99, Math.max(p + 2.4, Math.round((1 - remainingFrag / 520) * 100))));
      }
    }, stepMs);

    return () => {
      if (tickTimerRef.current !== null) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, hddClicks, muted, selectedDrive]);

  useEffect(() => {
    return () => {
      if (tickTimerRef.current !== null) window.clearInterval(tickTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startDefrag = () => {
    if (mode === 'done') {
      clustersRef.current = createInitialClusters();
      drawCanvas();
      setPct(0);
    }
    setMode('defragging');
    setRunning(true);
  };

  const startAnalyze = () => {
    setPct(0);
    setMode('analyzing');
    setRunning(true);
  };

  const stopAndReset = () => {
    setRunning(false);
    setMode('idle');
    setPct(0);
    clustersRef.current = createInitialClusters();
    setFragPct(28);
    drawCanvas();
  };

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isDark = (era === '10' || era === '11') && darkMode === 1;

  // Vista – Win 11 Optimize Drives
  if (!isClassic && !isXP) {
    const drives = [
      {
        letter: 'C' as const,
        name: 'Local Disk (C:)',
        media: 'Solid state drive (NVMe)',
        actionLabel: 'TRIM / Optimize',
        lastRun: persisted.lastRunC,
        status:
          selectedDrive === 'C' && mode === 'defragging'
            ? `Trimming (${Math.round(pct)}%)...`
            : selectedDrive === 'C' && mode === 'analyzing'
              ? `Analyzing (${Math.round(pct)}%)...`
              : `OK (${persisted.lastRunC === 'Never run' ? 'Ready' : '0% fragmented'})`,
      },
      {
        letter: 'D' as const,
        name: 'Data Archive (D:)',
        media: 'Hard disk drive',
        actionLabel: 'Defragment',
        lastRun: persisted.lastRunD,
        status:
          selectedDrive === 'D' && mode === 'defragging'
            ? `Pass 1: Consolidating (${Math.round(pct)}%)`
            : `${fragPct}% fragmented`,
      },
      {
        letter: 'E' as const,
        name: 'Museum USB (E:)',
        media: 'Removable flash',
        actionLabel: 'Retrim',
        lastRun: persisted.lastRunE,
        status: selectedDrive === 'E' && mode === 'done' ? 'OK (0% fragmented)' : 'Needs optimization',
      },
    ];

    return (
      <div
        data-testid="disk-defrag-app"
        className={`flex-1 flex flex-col p-4 gap-3.5 text-xs select-none h-full overflow-auto ${
          isDark ? 'bg-[#1F242D] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">
              {isFa ? 'بهینه‌سازی درایوها (Optimize Drives)' : 'Optimize Drives'}
            </h2>
            <p className="text-[11px] opacity-70 mt-0.5">
              {isFa
                ? `داده زنده VFS: ${vfsStats.fileCount} فایل · ${vfsStats.folderCount} پوشه · ${formatBytes(vfsStats.usedBytes)}`
                : `Live VFS telemetry: ${vfsStats.fileCount} files · ${vfsStats.folderCount} folders · ${formatBytes(vfsStats.usedBytes)}`}
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
            <input
              type="checkbox"
              checked={hddClicks}
              onChange={(e) => setHddClicks(e.target.checked)}
            />
            <span>{isFa ? 'صدای مکانیکی HDD' : 'HDD Seek Synth'}</span>
          </label>
        </div>

        <div
          className={`border rounded-lg overflow-hidden ${
            isDark ? 'border-white/15' : 'border-slate-300'
          }`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11.5px]">
              <thead className={isDark ? 'bg-white/5 border-b border-white/12' : 'bg-slate-100 border-b border-slate-300'}>
                <tr>
                  <th className="py-2 px-3 font-semibold">Drive</th>
                  <th className="py-2 px-2 font-semibold">Media type</th>
                  <th className="py-2 px-2 font-semibold">Last run</th>
                  <th className="py-2 px-2 font-semibold">Current status</th>
                </tr>
              </thead>
              <tbody>
                {drives.map((d) => {
                  const sel = selectedDrive === d.letter;
                  return (
                    <tr
                      key={d.letter}
                      onClick={() => setSelectedDrive(d.letter)}
                      className={`border-b last:border-0 cursor-pointer ${
                        isDark ? 'border-white/10' : 'border-slate-200'
                      } ${sel ? (isDark ? 'bg-[#0067C0]/30' : 'bg-sky-50') : ''}`}
                    >
                      <td className="py-2.5 px-3 font-medium">{d.name}</td>
                      <td className="py-2.5 px-2 opacity-75">{d.media}</td>
                      <td className="py-2.5 px-2 font-mono text-[10.5px] opacity-80">{d.lastRun}</td>
                      <td className="py-2.5 px-2 font-medium">{d.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] opacity-80">
            <span>
              {selectedDrive === 'C'
                ? 'TRIM Pass (NVMe Flash Blocks)'
                : `Defragmentation Progress (${selectedDrive}:)`}
            </span>
            <span className="font-mono">{Math.round(pct)}%</span>
          </div>
          <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
            <div
              className="h-full bg-[#0067C0] transition-all"
              style={{ width: `${Math.round(pct)}%` }}
            />
          </div>
        </div>

        {/* Scheduled Optimization Card */}
        <div
          className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
            isDark ? 'bg-white/5 border-white/12' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <label className="inline-flex items-center gap-2 cursor-pointer text-[11.5px]">
            <input
              type="checkbox"
              checked={persisted.scheduledOn}
              onChange={(e) => updatePersisted({ scheduledOn: e.target.checked })}
            />
            <span className="font-semibold">
              {isFa ? 'بهینه‌سازی زمان‌بندی‌شده' : 'Scheduled optimization'}
            </span>
          </label>
          <select
            value={persisted.frequency}
            disabled={!persisted.scheduledOn}
            onChange={(e) =>
              updatePersisted({ frequency: e.target.value as 'daily' | 'weekly' | 'monthly' })
            }
            className={`px-2 py-1 border rounded text-[11px] ${
              isDark ? 'bg-[#171B22] border-white/15 text-white' : 'bg-white border-slate-300 text-black'
            }`}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 mt-auto pt-2 border-t border-current/12">
          <button
            type="button"
            onClick={startAnalyze}
            disabled={running}
            className={`px-3 py-1.5 rounded border text-[11.5px] font-semibold cursor-pointer disabled:opacity-50 ${
              isDark ? 'bg-white/8 border-white/15 hover:bg-white/15' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
            }`}
          >
            {isFa ? 'تحلیل' : 'Analyze'}
          </button>
          <button
            type="button"
            onClick={running ? () => setRunning(false) : startDefrag}
            className="px-4 py-1.5 rounded bg-[#0067C0] hover:bg-[#0058A3] text-white text-[11.5px] font-semibold cursor-pointer"
          >
            {running
              ? isFa
                ? 'توقف موقت'
                : 'Pause'
              : selectedDrive === 'C'
                ? isFa
                  ? 'اجرای TRIM / بهینه‌سازی'
                  : 'Optimize (TRIM)'
                : isFa
                  ? 'شروع بهینه‌سازی'
                  : 'Optimize'}
          </button>
          <button
            type="button"
            onClick={stopAndReset}
            className={`px-3 py-1.5 rounded border text-[11.5px] cursor-pointer ${
              isDark ? 'bg-white/8 border-white/15 hover:bg-white/15' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
            }`}
          >
            {isFa ? 'بازنشانی' : 'Reset'}
          </button>
        </div>
      </div>
    );
  }

  // Windows XP MMC Disk Defragmenter
  if (isXP) {
    const colorOf = (code: number) =>
      code === 3 ? '#16A34A' : code === 2 ? '#EF4444' : code === 1 ? '#2563EB' : '#FFFFFF';
    return (
      <div
        data-testid="disk-defrag-app"
        className="flex-1 flex flex-col bg-[#ECE9D8] text-black text-xs p-3 gap-2.5 select-none h-full overflow-auto relative"
      >
        {/* MMC Volume Table */}
        <div className="bg-white border border-[#7F9DB9] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead className="bg-[#ECE9D8] border-b border-[#ACA899]">
              <tr>
                <th className="py-1 px-2">Volume</th>
                <th className="py-1 px-2">File System</th>
                <th className="py-1 px-2">Capacity</th>
                <th className="py-1 px-2">Free Space</th>
                <th className="py-1 px-2">% Free</th>
              </tr>
            </thead>
            <tbody>
              {[
                { l: 'C' as const, name: 'Local Disk (C:)', fs: 'NTFS', cap: '40.0 GB', free: '28.4 GB', pctFree: '71%' },
                { l: 'D' as const, name: 'Data (D:)', fs: 'FAT32', cap: '12.0 GB', free: '8.1 GB', pctFree: '67%' },
              ].map((v) => (
                <tr
                  key={v.l}
                  onClick={() => setSelectedDrive(v.l)}
                  className={`cursor-pointer border-b border-slate-200 ${
                    selectedDrive === v.l ? 'bg-[#316AC5] text-white' : ''
                  }`}
                >
                  <td className="py-1 px-2 font-semibold">{v.name}</td>
                  <td className="py-1 px-2">{v.fs}</td>
                  <td className="py-1 px-2">{v.cap}</td>
                  <td className="py-1 px-2">{v.free}</td>
                  <td className="py-1 px-2">{v.pctFree}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Twin Before / After Striped Bars */}
        <div className="p-2.5 bg-white border border-[#7F9DB9] space-y-2">
          <div>
            <div className="text-[11px] font-semibold mb-1">
              Estimated disk usage before defragmentation ({selectedDrive}:):
            </div>
            <div className="h-6 border border-black flex overflow-hidden">
              {xpBeforeSnapshot.map((code, i) => (
                <div key={i} className="flex-1" style={{ background: colorOf(code) }} />
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold mb-1">
              Estimated disk usage after defragmentation ({Math.round(pct)}%):
            </div>
            <div className="h-6 border border-black flex overflow-hidden">
              {xpAfterSnapshot.map((code, i) => (
                <div key={i} className="flex-1" style={{ background: colorOf(code) }} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-[11px]">
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[#EF4444] border border-black" /> Fragmented files</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[#2563EB] border border-black" /> Contiguous files</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[#16A34A] border border-black" /> Unmovable files</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-white border border-black" /> Free space</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-auto pt-2 border-t border-[#ACA899]">
          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
            <input type="checkbox" checked={hddClicks} onChange={(e) => setHddClicks(e.target.checked)} />
            <span>HDD Seek Ticks</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={startAnalyze} className="px-3 py-1 bg-[#F4F3EE] border border-[#003C74] rounded-sm cursor-pointer font-semibold">
              Analyze
            </button>
            <button type="button" onClick={running ? () => setRunning(false) : startDefrag} className="px-3 py-1 bg-[#F4F3EE] border border-[#003C74] rounded-sm cursor-pointer font-semibold">
              {running ? 'Pause' : 'Defragment'}
            </button>
            <button type="button" onClick={stopAndReset} className="px-3 py-1 bg-[#F4F3EE] border border-[#003C74] rounded-sm cursor-pointer">
              Stop
            </button>
            <button type="button" onClick={() => setReportOpen(true)} className="px-3 py-1 bg-[#F4F3EE] border border-[#003C74] rounded-sm cursor-pointer">
              View Report
            </button>
          </div>
        </div>

        {reportOpen && (
          <div className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-20" onPointerDown={() => setReportOpen(false)}>
            <div className="w-96 max-w-full bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3 space-y-2 text-[11px]" onPointerDown={(e) => e.stopPropagation()}>
              <div className="font-bold">Analysis Report — Volume ({selectedDrive}:)</div>
              <div className="bg-white border border-[#ACA899] p-2 font-mono space-y-1">
                <div>VFS Files Indexed: {vfsStats.fileCount}</div>
                <div>VFS Folders Indexed: {vfsStats.folderCount}</div>
                <div>Active Payload Size: {formatBytes(vfsStats.usedBytes)}</div>
                <div>Fragmented Space: {fragPct}%</div>
                <div>Defragmentation Status: {mode === 'done' ? 'Complete (0% fragmented)' : `${Math.round(pct)}%`}</div>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => setReportOpen(false)} className="px-3 py-1 bg-[#F4F3EE] border border-[#003C74] cursor-pointer font-semibold">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Win 1.0 / 3.1 / 95 / 98 SE Hypnotic 64×28 (1,792-block) 2D Canvas Defragmenter
  return (
    <div
      data-testid="disk-defrag-app"
      className="flex-1 flex flex-col bg-[#C0C0C0] text-black text-[11px] p-3 gap-2 select-none h-full overflow-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
        <span>
          Defragmenting Drive ({selectedDrive}:) — {Math.round(pct)}% Complete · {fragPct}% Fragmented
        </span>
        <label className="inline-flex items-center gap-1 font-normal cursor-pointer">
          <input type="checkbox" checked={hddClicks} onChange={(e) => setHddClicks(e.target.checked)} />
          <span>HDD Seek Audio</span>
        </label>
      </div>

      {showDetails && (
        <div className="p-1.5 bg-[#DFDFDF] border-t-2 border-l-2 border-[#808080] border-r-2 border-b-2 border-r-white border-b-white">
          <canvas
            ref={canvasRef}
            width={640}
            height={280}
            className="w-full h-auto block"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-[#404040]">
            <span>{TOTAL_BLOCKS.toLocaleString()} Clusters ({COLS}x{ROWS})</span>
            <span>VFS: {vfsStats.fileCount} files ({formatBytes(vfsStats.usedBytes)})</span>
          </div>
        </div>
      )}

      <div className="h-4 border-t-2 border-l-2 border-[#808080] border-r-2 border-b-2 border-r-white border-b-white bg-white p-0.5">
        <div className="h-full bg-[#000080] transition-all" style={{ width: `${Math.round(pct)}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 mt-auto">
        <div className="flex flex-wrap gap-2 text-[10px]">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#0000CC] border border-black" /> Contiguous</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#FF0000] border border-black" /> Fragmented</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#008000] border border-black" /> Unmovable</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#FFFF00] border border-black" /> Reading</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#00E5FF] border border-black" /> Writing</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={running ? () => setRunning(false) : startDefrag}
            className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer font-semibold"
          >
            {running ? 'Pause' : mode === 'done' ? 'Restart' : 'Start'}
          </button>
          <button
            type="button"
            onClick={stopAndReset}
            className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            Stop
          </button>
          <button
            type="button"
            onClick={() => setShowDetails((d) => !d)}
            className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            {showDetails ? 'Hide Details' : 'Show Details'}
          </button>
        </div>
      </div>
    </div>
  );
};
