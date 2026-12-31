/**
 * Phase 5G-2A: Authentic `Print Spooler` (`SPOOLER.EXE`) & `PIF Editor` (`PIFEDIT.EXE` — Win 1.0 / 3.1)
 * - Print Spooler: LPT1 queue persisted in localStorage + merged with VFS printer logs,
 *   Pause / Resume / Terminate / Purge All / Send Test Page (dot-matrix sound + VFS log)
 * - PIF Editor: DOS Program Information File editor saving real .PIF JSON to C:\Documents + Test Launch
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playPrinterFeed } from '../audio/retroBootAudio';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { claimTopZIndex } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { createFile as vfsCreateFile, useVfs } from '../system/vfsStore';

export const SPOOLER_OPEN_EVENT = 'wes:open-spooler';

export interface SpoolerOpenPayload {
  mode?: 'spooler' | 'pif';
}

export function openSpooler(mode: 'spooler' | 'pif' = 'spooler'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SpoolerOpenPayload>(SPOOLER_OPEN_EVENT, { detail: { mode } }));
}

const JOBS_STORAGE_KEY = 'win_sim_spooler_jobs_v1';

interface SpoolJob {
  id: string;
  docName: string;
  printer: string;
  status: 'Spooling' | 'Printing' | 'Paused' | 'Completed';
  pages: string;
  sizeKb: number;
  time: string;
}

function loadJobs(): SpoolJob[] {
  try {
    const raw = localStorage.getItem(JOBS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as SpoolJob[];
    }
  } catch {
    /* ignore */
  }
  return [
    {
      id: 'seed-job-1',
      docName: 'README.TXT',
      printer: 'Epson FX-80 (LPT1:)',
      status: 'Completed',
      pages: '1 / 1',
      sizeKb: 14,
      time: '09:12:04',
    },
  ];
}

export const SpoolerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { nodes } = useVfs();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'spooler' | 'pif'>('spooler');
  const [pos, setPos] = useState({ x: 98, y: 84 });
  const [jobs, setJobs] = useState<SpoolJob[]>(loadJobs);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [status, setStatus] = useState('');
  const timersRef = useRef<number[]>([]);

  // PIF Editor state
  const [pifProgram, setPifProgram] = useState('COMMAND.COM');
  const [pifTitle, setPifTitle] = useState('MS-DOS Prompt');
  const [pifParams, setPifParams] = useState('');
  const [pifDir, setPifDir] = useState('C:\\');
  const [pifMemReq, setPifMemReq] = useState(128);
  const [pifMemDes, setPifMemDes] = useState(640);
  const [pifVideo, setPifVideo] = useState<'text' | 'graphics'>('text');
  const [pifDirectMod, setPifDirectMod] = useState<Record<string, boolean>>({
    screen: true,
    keyboard: false,
    com1: false,
    com2: false,
  });
  const [pifCloseExit, setPifCloseExit] = useState(true);

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<SpoolerOpenPayload>).detail;
      setMode(detail?.mode ?? 'spooler');
      setZIndex(claimTopZIndex());
      setOpen(true);
    };
    window.addEventListener(SPOOLER_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(SPOOLER_OPEN_EVENT, onOpen);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(JOBS_STORAGE_KEY, JSON.stringify(jobs.slice(0, 30)));
    } catch {
      /* ignore */
    }
  }, [jobs]);

  const vfsPrintLogs = useMemo(
    () =>
      Object.values(nodes ?? {}).filter(
        (n) => n && n.kind === 'file' && /print.*test.*page|spooler.*test/i.test(n.name),
      ),
    [nodes],
  );

  if (!open) return null;

  const isWin1 = era === '1.0';
  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = pos.x;
    const oy = pos.y;
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: Math.max(4, Math.min(window.innerWidth - 280, ox + (ev.clientX - sx))),
        y: Math.max(24, Math.min(window.innerHeight - 160, oy + (ev.clientY - sy))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSendTestPage = () => {
    playPrinterFeed();
    const id = `spool-${Date.now()}`;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const entry: SpoolJob = {
      id,
      docName: `Test_Page_${id.slice(-4)}.txt`,
      printer: isWin1 ? 'Epson FX-80 (LPT1:)' : 'HP LaserJet 4 (LPT1:)',
      status: paused ? 'Paused' : 'Spooling',
      pages: '0 / 1',
      sizeKb: 22,
      time,
    };
    setJobs((prev) => [entry, ...prev]);
    setSelectedJobId(id);
    setStatus(paused ? 'Queue paused — job queued' : 'Spooling to LPT1:...');

    if (!paused) {
      const t1 = window.setTimeout(() => {
        setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status: 'Printing', pages: '1 / 1' } : j)));
      }, 450);
      const t2 = window.setTimeout(() => {
        setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status: 'Completed', pages: '1 / 1' } : j)));
        vfsCreateFile(
          VFS_IDS.documents,
          'Spooler_Test_Page.txt',
          `Windows Museum · Collector's Edition — SPOOLER.EXE Test Page\nPrinter: ${entry.printer}\nTime: ${time}\nStatus: COMPLETED OK\n`,
          'text',
        );
        emitOsNotification({
          title: isFa ? 'چاپ صفحه آزمایشی انجام شد' : 'Spooler Test Page Printed',
          body: `${entry.printer} — C:\\Documents\\Spooler_Test_Page.txt`,
          appName: 'SPOOLER.EXE',
          iconKind: 'system',
        });
        setStatus(isFa ? 'چاپ کامل شد' : 'Test page completed');
      }, 1150);
      timersRef.current.push(t1, t2);
    }
  };

  const handleTogglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      setJobs((list) =>
        list.map((j) =>
          j.status === 'Spooling' || j.status === 'Printing'
            ? next
              ? { ...j, status: 'Paused' }
              : j
            : j.status === 'Paused' && !next
              ? { ...j, status: 'Completed', pages: '1 / 1' }
              : j,
        ),
      );
      setStatus(next ? 'Queue paused' : 'Queue resumed');
      return next;
    });
  };

  const handleTerminate = () => {
    if (!selectedJobId) return;
    setJobs((prev) => prev.filter((j) => j.id !== selectedJobId));
    setSelectedJobId(null);
    setStatus('Job terminated');
  };

  const handleSavePif = () => {
    const base = pifProgram.replace(/\.[^.]+$/, '') || 'PROGRAM';
    const fileName = `${base.toUpperCase()}.PIF`;
    const payload = JSON.stringify(
      {
        format: 'PIFEDIT.EXE',
        program: pifProgram,
        title: pifTitle,
        params: pifParams,
        initialDir: pifDir,
        memoryRequiredKb: pifMemReq,
        memoryDesiredKb: pifMemDes,
        videoMode: pifVideo,
        directlyModifies: pifDirectMod,
        closeOnExit: pifCloseExit,
      },
      null,
      2,
    );
    const created = vfsCreateFile(VFS_IDS.documents, fileName, payload, 'text');
    if (created) {
      setStatus(`Saved C:\\Documents\\${created.name}`);
      emitOsNotification({
        title: isFa ? 'فایل PIF ذخیره شد' : 'PIF File Saved',
        body: `C:\\Documents\\${created.name}`,
        appName: 'PIFEDIT.EXE',
        iconKind: 'system',
      });
    }
  };

  return (
    <div
      data-testid="spooler-app"
      className="fixed w-[500px] max-w-[96vw] flex flex-col select-none text-xs text-black bg-[#C0C0C0]"
      onPointerDown={() => setZIndex(claimTopZIndex())}
      style={{
        left: pos.x,
        top: Math.max(56, pos.y),
        maxHeight: '85dvh',
        zIndex,
        border: isWin1 ? '2px solid #000000' : '2px outset #FFFFFF',
        boxShadow: isWin1 ? '4px 4px 0 #000000' : '3px 3px 0 rgba(0,0,0,0.45)',
      }}
    >
      {/* Titlebar */}
      <div
        onPointerDown={startDrag}
        className="px-2 py-1 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{ background: isWin1 ? '#0000AA' : '#000080' }}
      >
        <div className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="4" y="1.5" width="8" height="4" fill="#FFFFFF" stroke="#000000" strokeWidth="0.9" />
            <rect x="1.5" y="5.5" width="13" height="6" fill="#D4D0C8" stroke="#000000" strokeWidth="1" />
            <rect x="4" y="10" width="8" height="4.5" fill="#FFFFFF" stroke="#000000" strokeWidth="0.9" />
            <circle cx="12" cy="7.8" r="0.9" fill="#16A34A" />
          </svg>
          <span>
            {mode === 'spooler'
              ? isFa ? 'صف چاپ (SPOOLER.EXE)' : 'Print Manager / Spooler'
              : isFa ? 'ویرایشگر PIF (PIFEDIT.EXE)' : 'PIF Editor — DOS Program Settings'}
          </span>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setOpen(false)}
          className="px-1.5 bg-[#C0C0C0] text-black border border-black font-bold leading-tight cursor-pointer"
        >
          x
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="px-2 py-1 bg-[#E5E7EB] border-b border-black flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setMode('spooler')}
          className={`px-2.5 py-0.5 border border-black text-[11px] font-bold cursor-pointer ${
            mode === 'spooler' ? 'bg-white text-[#000080]' : 'bg-[#D4D0C8]'
          }`}
        >
          {isFa ? 'صف چاپ (SPOOLER)' : 'Spooler Queue'}
        </button>
        <button
          type="button"
          onClick={() => setMode('pif')}
          className={`px-2.5 py-0.5 border border-black text-[11px] font-bold cursor-pointer ${
            mode === 'pif' ? 'bg-white text-[#000080]' : 'bg-[#D4D0C8]'
          }`}
        >
          {isFa ? 'ویرایشگر PIF (DOS)' : 'PIF Editor'}
        </button>
      </div>

      {mode === 'spooler' ? (
        <div className="p-2 space-y-2 flex-1 min-h-0 flex flex-col">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePause}
              className="px-2.5 py-1 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={handleTerminate}
              disabled={!selectedJobId}
              className="px-2.5 py-1 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] disabled:opacity-50 cursor-pointer"
            >
              Terminate
            </button>
            <button
              type="button"
              onClick={() => {
                setJobs([]);
                setSelectedJobId(null);
                setStatus('Queue purged');
              }}
              className="px-2.5 py-1 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"
            >
              Purge All
            </button>
            <button
              type="button"
              onClick={handleSendTestPage}
              className="ml-auto px-2.5 py-1 bg-[#000080] text-white border border-black font-bold cursor-pointer"
            >
              Send Test Page
            </button>
          </div>

          <div className="text-[10.5px] font-bold">
            LPT1: {isWin1 ? 'Epson FX-80 Dot Matrix' : 'HP LaserJet 4'} — [{paused ? 'PAUSED' : 'ACTIVE'}]
          </div>

          <div className="flex-1 min-h-[140px] max-h-[210px] overflow-y-auto bg-white border-2 border-t-[#404040] border-l-[#404040] border-r-white border-b-white">
            {jobs.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-[11px]">
                {isFa ? 'صف چاپ خالی است.' : 'No active jobs in spooler.'}
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-[10.5px] font-mono">
                <thead className="bg-[#D4D0C8] border-b border-black">
                  <tr>
                    <th className="px-2 py-1">Document</th>
                    <th className="px-2 py-1">Status</th>
                    <th className="px-2 py-1">Pages</th>
                    <th className="px-2 py-1">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((j) => {
                    const sel = selectedJobId === j.id;
                    return (
                      <tr
                        key={j.id}
                        onClick={() => setSelectedJobId(j.id)}
                        className={`cursor-pointer border-b border-slate-200 ${sel ? 'bg-[#000080] text-white' : 'hover:bg-[#DBEAFE]'}`}
                      >
                        <td className="px-2 py-1">{j.docName}</td>
                        <td className="px-2 py-1">{j.status}</td>
                        <td className="px-2 py-1">{j.pages}</td>
                        <td className="px-2 py-1">{j.sizeKb} KB</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {vfsPrintLogs.length > 0 && (
            <div className="text-[10px] bg-[#E5E7EB] border border-slate-600 px-2 py-1">
              VFS Logs: {vfsPrintLogs.map((l) => l.name).join(', ')}
            </div>
          )}
        </div>
      ) : (
        <div className="p-2.5 space-y-2 text-[11px] overflow-y-auto">
          <div className="grid grid-cols-[130px_1fr] gap-y-1.5 gap-x-2 items-center">
            <label className="font-bold">Program Filename:</label>
            <input
              value={pifProgram}
              onChange={(e) => setPifProgram(e.target.value)}
              className="bg-white border border-black px-1.5 py-0.5 font-mono select-text"
            />
            <label className="font-bold">Window Title:</label>
            <input
              value={pifTitle}
              onChange={(e) => setPifTitle(e.target.value)}
              className="bg-white border border-black px-1.5 py-0.5 select-text"
            />
            <label className="font-bold">Optional Parameters:</label>
            <input
              value={pifParams}
              onChange={(e) => setPifParams(e.target.value)}
              className="bg-white border border-black px-1.5 py-0.5 font-mono select-text"
            />
            <label className="font-bold">Initial Directory:</label>
            <input
              value={pifDir}
              onChange={(e) => setPifDir(e.target.value)}
              className="bg-white border border-black px-1.5 py-0.5 font-mono select-text"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 border border-black p-2 bg-[#E5E7EB]">
            <div className="space-y-1">
              <div className="font-bold">Memory Requirements:</div>
              <label className="flex items-center justify-between gap-2">
                <span>KB Required:</span>
                <input
                  type="number"
                  min={32}
                  max={640}
                  value={pifMemReq}
                  onChange={(e) => setPifMemReq(Number(e.target.value))}
                  className="w-16 bg-white border border-black px-1"
                />
              </label>
              <label className="flex items-center justify-between gap-2">
                <span>KB Desired:</span>
                <input
                  type="number"
                  min={64}
                  max={640}
                  value={pifMemDes}
                  onChange={(e) => setPifMemDes(Number(e.target.value))}
                  className="w-16 bg-white border border-black px-1"
                />
              </label>
            </div>
            <div className="space-y-1">
              <div className="font-bold">Screen / Video:</div>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={pifVideo === 'text'}
                  onChange={() => setPifVideo('text')}
                />
                <span>Text (80x25)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={pifVideo === 'graphics'}
                  onChange={() => setPifVideo('graphics')}
                />
                <span>Graphics / CGA</span>
              </label>
            </div>
          </div>

          <div className="border border-black p-2 bg-[#E5E7EB] space-y-1">
            <div className="font-bold">Directly Modifies:</div>
            <div className="flex flex-wrap gap-3">
              {(['screen', 'keyboard', 'com1', 'com2'] as const).map((k) => (
                <label key={k} className="flex items-center gap-1 cursor-pointer uppercase">
                  <input
                    type="checkbox"
                    checked={Boolean(pifDirectMod[k])}
                    onChange={(e) => setPifDirectMod((prev) => ({ ...prev, [k]: e.target.checked }))}
                  />
                  <span>{k}</span>
                </label>
              ))}
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={pifCloseExit}
                onChange={(e) => setPifCloseExit(e.target.checked)}
              />
              <span>Close Window on Exit</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => useWindowManager.getState().open('terminal', { initialProfile: 'dos' })}
              className="px-3 py-1 bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"
            >
              Test Launch DOS
            </button>
            <button
              type="button"
              onClick={handleSavePif}
              className="px-3 py-1 bg-[#000080] text-white border border-black font-bold cursor-pointer"
            >
              Save .PIF to VFS
            </button>
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div className="px-2 py-0.5 bg-[#D4D0C8] border-t border-black flex items-center justify-between text-[10px] shrink-0">
        <span className="truncate">{status || `${jobs.length} job(s) recorded`}</span>
        <span className="font-mono shrink-0">{mode === 'spooler' ? 'SPOOLER.EXE' : 'PIFEDIT.EXE'}</span>
      </div>
    </div>
  );
};
