/**
 * Phase 5F-2A: Ground-Up 100% Real `CD Burning ROM` (`cdburner`)
 * - Dual Mode: `Audio CD (80 min / 700 MB)` & `Data CD-R (ISO-9660)`
 * - Connected live to `Shared VFS` (`C:\Music`, `C:\Desktop`, `C:\Documents`, `C:\Pictures`)
 *   PLUS real PC Drag-and-Drop / File Picker (audio registered via `registerRuntimeMedia`).
 * - Live 700 MB Capacity Ruler Bar, Write Speed (4x-40x), `Simulate` vs `Write`,
 *   `Burn-Proof` Buffer Gauge & Animated Spinning Iridescent Optical Laser CD-R SVG!
 * - Real Result: mounts burned files/tracks directly onto **Drive `D:`** via `vfsStore.ts`,
 *   with 1-click `Open Drive D:`, `Restore Original OS CD`, and `Export Disc Image (.ZIP)`!
 * - ZERO Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playCdBurnDone, playCdSpinUp } from '../audio/retroBootAudio';
import { useRealismStore } from '../components/realismStore';
import { VFS_IDS, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { registerRuntimeMedia } from '../system/mediaDspEngine';
import {
  VFS_MUSIC_ID,
  VFS_PARTITION_E_ID,
  mountBurnedCdToOptical,
  restoreDefaultDriveD,
  useBurnedCd,
} from '../system/vfsStore';
import { createZipBytes } from '../system/zipEngine';

interface BurnQueueItem {
  id: string;
  name: string;
  sizeBytes: number;
  displayMb: number;
  content: string;
  fileType: 'text' | 'image' | 'exe' | 'system';
  source: 'vfs' | 'pc' | 'synth';
}

const BURNER_CSS = `
@keyframes cdr-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.cdr-spin-fast { animation: cdr-spin 0.9s linear infinite; transform-origin: 48px 48px; }
.cdr-spin-idle { animation: cdr-spin 12s linear infinite; transform-origin: 48px 48px; }
@media (prefers-reduced-motion: reduce) {
  .cdr-spin-fast, .cdr-spin-idle { animation: none !important; }
}
`;

const OpticalDiscSVG: React.FC<{ spinning: boolean; progress: number }> = ({
  spinning,
  progress,
}) => {
  const laserX = 24 + (progress / 100) * 18;
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="cdr-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="28%" stopColor="#7DD3FC" />
          <stop offset="52%" stopColor="#F5D0FE" />
          <stop offset="76%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      <g className={spinning ? 'cdr-spin-fast' : 'cdr-spin-idle'}>
        <circle cx="48" cy="48" r="42" fill="url(#cdr-sheen)" stroke="#334155" strokeWidth="1.6" />
        <circle cx="48" cy="48" r="32" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1" />
        <circle cx="48" cy="48" r="22" fill="none" stroke="rgba(15,23,42,0.18)" strokeWidth="1" />
        <path d="M48 6 A42 42 0 0 1 88 38 L58 44 A12 12 0 0 0 48 36 Z" fill="#FFFFFF" opacity="0.32" />
        <path d="M48 90 A42 42 0 0 1 8 58 L38 52 A12 12 0 0 0 48 60 Z" fill="#38BDF8" opacity="0.28" />
        <circle cx="48" cy="48" r="13" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
        <circle cx="48" cy="48" r="6" fill="#0F172A" />
      </g>
      {spinning && (
        <g>
          <line x1={laserX} y1="78" x2={laserX + 2} y2="54" stroke="#EF4444" strokeWidth="2.2" />
          <circle cx={laserX + 2} cy="54" r="4" fill="#EF4444" opacity="0.7" />
          <circle cx={laserX + 2} cy="54" r="1.8" fill="#FEF08A" />
        </g>
      )}
    </svg>
  );
};

export const RetroCdBurner: React.FC<{ windowId: string; props: Record<string, unknown> }> = () => {
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const pushNotification = useRealismStore((s) => s.pushNotification);
  const nodes = useVFS((s) => s.nodes);
  const burnedCd = useBurnedCd();

  const [mode, setMode] = useState<'audio' | 'data'>('audio');
  const [volumeLabel, setVolumeLabel] = useState('SUMMER_MIX_99');
  const [speed, setSpeed] = useState<'4x' | '8x' | '16x' | '24x' | '40x'>('16x');
  const [simulateOnly, setSimulateOnly] = useState(false);
  const [queue, setQueue] = useState<BurnQueueItem[]>([]);
  const [burning, setBurning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [bufferPct, setBufferPct] = useState(0);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const burnTimerRef = useRef<number | null>(null);

  const vfsPool = useMemo<BurnQueueItem[]>(() => {
    const out: BurnQueueItem[] = [];
    const targetFolders =
      mode === 'audio'
        ? [VFS_MUSIC_ID, VFS_PARTITION_E_ID]
        : [VFS_IDS.desktop, VFS_IDS.documents, VFS_IDS.pictures, VFS_MUSIC_ID, VFS_PARTITION_E_ID];

    for (const n of Object.values(nodes)) {
      if (n.kind !== 'file' || !n.parentId || !targetFolders.includes(n.parentId)) continue;
      if (mode === 'audio' && !/\.(mp3|wav|ogg|mid|wma)$/i.test(n.name)) continue;
      const content = n.content ?? '';
      const rawBytes = Math.max(512, content.length);
      const displayMb = mode === 'audio'
        ? Number((3.6 + (n.name.length % 5) * 0.7).toFixed(1))
        : Number(Math.max(0.2, rawBytes / 1024 / 24).toFixed(1));
      out.push({
        id: n.id,
        name: n.name,
        sizeBytes: rawBytes,
        displayMb,
        content,
        fileType: n.fileType ?? 'text',
        source: content.startsWith('__MUSEUM_TRACK__:') ? 'synth' : 'vfs',
      });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }, [nodes, mode]);

  // Seed default queue cleanly when switching mode if queue is empty
  useEffect(() => {
    setQueue((cur) => {
      if (cur.length > 0) return cur;
      return vfsPool.slice(0, 3);
    });
  }, [vfsPool]);

  useEffect(() => {
    return () => {
      if (burnTimerRef.current !== null) window.clearInterval(burnTimerRef.current);
    };
  }, []);

  const usedMb = Number(queue.reduce((acc, item) => acc + item.displayMb, 0).toFixed(1));
  const capacityPct = Math.min(100, (usedMb / 700) * 100);
  const overburn = usedMb > 700;

  const toggleItem = (item: BurnQueueItem) => {
    if (burning) return;
    setQueue((prev) =>
      prev.some((q) => q.id === item.id)
        ? prev.filter((q) => q.id !== item.id)
        : [...prev, item],
    );
  };

  const ingestPcFiles = (files: FileList | null) => {
    if (!files || burning) return;
    Array.from(files).forEach((file) => {
      const isAudio = /\.(mp3|wav|ogg|m4a|webm)$/i.test(file.name);
      if (isAudio) {
        const rmId = registerRuntimeMedia(file, file.name, 'audio');
        const next: BurnQueueItem = {
          id: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeBytes: file.size,
          displayMb: Number(Math.max(0.5, file.size / (1024 * 1024)).toFixed(1)),
          content: `__RUNTIME_MEDIA__:${rmId}`,
          fileType: 'system',
          source: 'pc',
        };
        setQueue((prev) => [...prev, next]);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          const text = typeof reader.result === 'string' ? reader.result : `[Binary: ${file.name}]`;
          const next: BurnQueueItem = {
            id: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            sizeBytes: file.size,
            displayMb: Number(Math.max(0.2, file.size / (1024 * 1024)).toFixed(1)),
            content: text.slice(0, 120_000),
            fileType: file.type.startsWith('image/') ? 'image' : 'text',
            source: 'pc',
          };
          setQueue((prev) => [...prev, next]);
        };
        if (file.type.startsWith('image/')) reader.readAsDataURL(file);
        else reader.readAsText(file);
      }
    });
  };

  const startBurn = () => {
    if (burning || queue.length === 0 || overburn) return;
    setDoneMsg(null);
    setProgress(0);
    setBufferPct(62);
    setBurning(true);
    playCdSpinUp();

    const stepMs =
      speed === '40x' ? 60 : speed === '24x' ? 85 : speed === '16x' ? 110 : speed === '8x' ? 145 : 190;
    const cleanLabel =
      volumeLabel.trim().toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 16) || 'CD_DISC_99';

    burnTimerRef.current = window.setInterval(() => {
      setBufferPct(84 + Math.floor(Math.random() * 15));
      setProgress((p) => {
        const next = p + 5;
        if (next >= 100) {
          if (burnTimerRef.current !== null) {
            window.clearInterval(burnTimerRef.current);
            burnTimerRef.current = null;
          }
          setBurning(false);
          setBufferPct(0);
          playCdBurnDone();
          if (!simulateOnly) {
            mountBurnedCdToOptical(
              cleanLabel,
              queue.map((q) => ({
                name: q.name,
                content: q.content,
                fileType: q.fileType,
                sizeBytes: q.sizeBytes,
              })),
              mode,
            );
            unlockAchievement('mixtape-burner');
            pushNotification(
              'CD Burning ROM',
              `Burned "${cleanLabel}" (${queue.length} items) at ${speed} and mounted onto Optical Drive F:.`,
            );
            setDoneMsg(`Burn Complete! Mounted "${cleanLabel} (F:)" in My Computer.`);
          } else {
            setDoneMsg(`Simulation Complete at ${speed}! Zero buffer underruns.`);
          }
          return 100;
        }
        return next;
      });
    }, stepMs);
  };

  const exportZipImage = async () => {
    if (queue.length === 0 || exportBusy) return;
    setExportBusy(true);
    try {
      const enc = new TextEncoder();
      const entries = queue.map((q) => ({
        path: q.name,
        data: enc.encode(
          q.content.startsWith('__')
            ? `Windows Museum CD-R Track Reference\nTitle: ${q.name}\nSource: ${q.content}\n`
            : q.content,
        ),
      }));
      const zipBytes = await createZipBytes(entries);
      const blob = new Blob([zipBytes as unknown as BlobPart], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanName = volumeLabel.trim().replace(/[^A-Z0-9_-]/gi, '_') || 'disc_image';
      a.download = `${cleanName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setExportBusy(false);
    }
  };

  return (
    <div
      data-testid="retro-cd-burner"
      className="h-full flex flex-col bg-[#D4D0C8] text-black text-[11px] select-none overflow-hidden p-2.5 gap-2"
      style={{ fontFamily: '"MS Sans Serif", Tahoma, sans-serif' }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        ingestPcFiles(e.dataTransfer.files);
      }}
    >
      <style>{BURNER_CSS}</style>

      {/* Top Authentic 1999 CD Authoring Header (Zero Emojis) */}
      <div className="shrink-0 flex items-center justify-between bg-[#000080] text-white px-2.5 py-1.5 font-bold">
        <div className="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="#7DD3FC" stroke="#FFFFFF" strokeWidth="1.2" />
            <circle cx="12" cy="12" r="3.4" fill="#000080" stroke="#E0F2FE" strokeWidth="1" />
          </svg>
          <span>CD Burning ROM 4.0 — ISO/Audio Authoring</span>
        </div>
        <span className="text-[10px] font-normal text-sky-200">
          {burnedCd ? `Mounted F: ${burnedCd.label}` : 'CD-R 700 MB / 80 min'}
        </span>
      </div>

      {/* Mode Tabs + Disc Volume Label */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#ECE9D8] border border-[#808080] px-2.5 py-1.5">
        <div className="flex items-center gap-1">
          {(['audio', 'data'] as const).map((m) => (
            <button
              key={m}
              type="button"
              disabled={burning}
              onClick={() => {
                setMode(m);
                setQueue([]);
                setDoneMsg(null);
              }}
              className={`px-2.5 py-1 border cursor-pointer font-bold ${
                mode === m
                  ? 'bg-[#000080] text-white border-black'
                  : 'bg-[#C0C0C0] border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
              }`}
            >
              {m === 'audio' ? 'Audio CD (80 min)' : 'Data CD-R (ISO-9660)'}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-1.5">
          <span className="font-bold">Volume Label:</span>
          <input
            type="text"
            value={volumeLabel}
            disabled={burning}
            onChange={(e) =>
              setVolumeLabel(e.target.value.toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 16))
            }
            className="w-36 px-1.5 py-0.5 bg-white border-2 border-inset border-[#808080] font-mono outline-none select-text"
          />
        </label>
      </div>

      {/* Dual Pane: Available VFS Pool + Spinning Optical Laser Stage */}
      <div className={`flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[1fr_210px] gap-2 overflow-hidden`}>
        <div
          className={`flex flex-col min-h-0 bg-white border-2 ${
            dragOver ? 'border-sky-500 bg-sky-50' : 'border-inset border-[#808080]'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between px-2 py-1 bg-[#E5E7EB] border-b border-[#808080]">
            <span className="font-bold text-[#000080]">
              {mode === 'audio' ? 'C:\\Music & PC Audio Tracks' : 'Shared VFS & PC Files'} ({queue.length} queued)
            </span>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={mode === 'audio' ? 'audio/*' : '*/*'}
                className="hidden"
                onChange={(e) => ingestPcFiles(e.target.files)}
              />
              <button
                type="button"
                disabled={burning}
                onClick={() => fileInputRef.current?.click()}
                className="px-2 py-0.5 bg-[#C0C0C0] border border-[#404040] text-[10px] font-bold cursor-pointer"
              >
                + Add PC Files...
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-auto p-1.5 space-y-0.5">
            {vfsPool.map((item) => {
              const checked = queue.some((q) => q.id === item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-center justify-between gap-2 px-2 py-1 cursor-pointer ${
                    checked ? 'bg-[#D6E8FF]' : 'hover:bg-neutral-100'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={burning}
                      onChange={() => toggleItem(item)}
                    />
                    <span className="truncate font-mono">{item.name}</span>
                  </span>
                  <span className="text-[10px] text-neutral-600 shrink-0 tabular-nums">
                    {item.displayMb.toFixed(1)} MB
                  </span>
                </label>
              );
            })}
            {queue
              .filter((q) => q.source === 'pc')
              .map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-2 py-1 bg-emerald-50 border border-emerald-200"
                >
                  <span className="truncate font-mono">[PC] {item.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] tabular-nums">{item.displayMb.toFixed(1)} MB</span>
                    <button
                      type="button"
                      disabled={burning}
                      onClick={() => setQueue((prev) => prev.filter((x) => x.id !== item.id))}
                      className="text-rose-700 font-bold cursor-pointer"
                    >
                      x
                    </button>
                  </div>
                </div>
              ))}
            {vfsPool.length === 0 && queue.length === 0 && (
              <div className="p-4 text-center text-neutral-500">
                Drop files from your PC here or switch mode.
              </div>
            )}
          </div>
        </div>

        {/* Spinning Laser CD-R Visual & Write Settings */}
        <div className="flex flex-col items-center justify-between gap-2 bg-[#ECE9D8] border border-[#808080] p-2.5">
          <OpticalDiscSVG spinning={burning} progress={progress} />

          <div className="w-full space-y-1.5 text-[10.5px]">
            <div className="flex items-center justify-between">
              <span className="font-bold">Write Speed:</span>
              <select
                value={speed}
                disabled={burning}
                onChange={(e) => setSpeed(e.target.value as typeof speed)}
                className="px-1.5 py-0.5 bg-white border border-[#808080]"
              >
                {(['4x', '8x', '16x', '24x', '40x'] as const).map((sp) => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateOnly}
                disabled={burning}
                onChange={(e) => setSimulateOnly(e.target.checked)}
              />
              <span>Simulate before write</span>
            </label>
            <div className="space-y-0.5">
              <div className="flex justify-between">
                <span>Burn-Proof Buffer:</span>
                <span className="tabular-nums font-bold">{bufferPct}%</span>
              </div>
              <div className="h-2.5 bg-white border border-[#808080] overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${bufferPct}%` }} />
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between">
                <span>Burn Progress:</span>
                <span className="tabular-nums font-bold">{progress}%</span>
              </div>
              <div className="h-3 bg-white border border-[#808080] overflow-hidden">
                <div className="h-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live 700 MB Capacity Ruler Bar */}
      <div className="shrink-0 bg-[#ECE9D8] border border-[#808080] px-2.5 py-1.5 space-y-1">
        <div className="flex justify-between text-[10px] font-bold">
          <span>Disc Capacity Ruler (0 MB — 650 MB — 700 MB)</span>
          <span className={overburn ? 'text-rose-700' : 'text-emerald-800'}>
            {usedMb.toFixed(1)} MB / 700.0 MB
          </span>
        </div>
        <div className="relative h-3 bg-white border border-[#808080] overflow-hidden">
          <div
            className="h-full transition-all"
            style={{
              width: `${capacityPct}%`,
              background: overburn ? '#DC2626' : usedMb > 650 ? '#F59E0B' : '#16A34A',
            }}
          />
          <div className="absolute inset-y-0 left-[92.8%] w-px bg-amber-700" title="650 MB mark" />
        </div>
      </div>

      {doneMsg && (
        <div className="shrink-0 text-center font-bold text-emerald-900 bg-emerald-100 border border-emerald-500 px-2 py-1">
          {doneMsg}
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => useWindowManager.getState().open('explorer', { folderId: VFS_IDS.rootD })}
            className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            Open Optical (F:)
          </button>
          <button
            type="button"
            disabled={!burnedCd || burning}
            onClick={() => {
              restoreDefaultDriveD();
              setDoneMsg('Restored original OS Setup CD onto Optical Drive F:.');
            }}
            className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] disabled:opacity-45 cursor-pointer"
          >
            Restore Original OS CD
          </button>
          <button
            type="button"
            disabled={queue.length === 0 || exportBusy}
            onClick={() => void exportZipImage()}
            className="px-2.5 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] disabled:opacity-45 cursor-pointer"
          >
            {exportBusy ? 'Exporting...' : 'Export Disc Image (.ZIP)'}
          </button>
        </div>

        <button
          type="button"
          data-testid="cd-burner-start-btn"
          onClick={startBurn}
          disabled={burning || queue.length === 0 || overburn}
          className="px-4 py-1 bg-[#000080] text-white border-t-2 border-l-2 border-sky-300 border-r-2 border-b-2 border-r-black border-b-black font-bold cursor-pointer disabled:opacity-45"
        >
          {burning ? `Burning (${progress}%)...` : simulateOnly ? 'Simulate Burn' : 'Burn Disc'}
        </button>
      </div>
    </div>
  );
};
