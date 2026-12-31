/**
 * Phase 5F-2A-Final: Authentic Microsoft ScanDisk (`scandskw.exe`) for Win 95 / 98 SE
 * - Scans REAL Shared VFS drives (C:, E:) and Floppy (A:)
 * - Standard vs Thorough surface check + Automatically fix errors checkbox
 * - Animated multi-phase checks with segmented #000080 progress bar
 * - Real Results summary dialog reporting actual folder/file/byte counts & 0 bad sectors
 * - Mute-safe Web Audio completion ding; zero Unicode emojis.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playHardwarePlugChime } from '../browser/retroBrowserAudio';
import { useRealismStore } from '../components/realismStore';
import { useSimSetting } from '../kernel/registry';
import type { VFSNode } from '../kernel/types';
import { VFS_IDS, getNodeSizeBytes, useVFS } from '../kernel/vfs';
import { useWindowDragResize } from '../system/windowStackStore';
import { VFS_ROOT_E_ID, formatBytes } from '../system/vfsStore';

export const SCANDISK_EVENT = 'wes:open-scandisk';

export function openScanDisk(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SCANDISK_EVENT));
}

const ScanDiskHeaderSvg: React.FC = () => (
  <svg width="46" height="46" viewBox="0 0 46 46" fill="none" className="shrink-0" aria-hidden="true">
    <rect x="4" y="10" width="28" height="22" rx="2" fill="#D4D0C8" stroke="#000000" strokeWidth="1.5" />
    <rect x="8" y="14" width="20" height="8" fill="#808080" stroke="#404040" strokeWidth="1" />
    <circle cx="11" cy="27" r="2" fill="#22C55E" />
    <rect x="16" y="25.5" width="12" height="3" fill="#404040" />
    <circle cx="29" cy="24" r="9.5" fill="#BFDBFE" fillOpacity="0.82" stroke="#000080" strokeWidth="2.2" />
    <path d="M24.8 24.3l2.8 2.8 5.2-5.6" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="36" y1="31" x2="42" y2="37" stroke="#5C3A21" strokeWidth="3.8" strokeLinecap="round" />
  </svg>
);

interface ScanSummary {
  driveLabel: string;
  folders: number;
  files: number;
  totalBytes: number;
  totalCapacityBytes: number;
  fixedCount: number;
}

const DRIVES: Array<{ id: 'C' | 'A' | 'E'; label: string; capBytes: number }> = [
  { id: 'C', label: 'Local Disk (C:)', capBytes: 4_294_967_296 },
  { id: 'A', label: '3 1/2 Floppy (A:)', capBytes: 1_457_664 },
  { id: 'E', label: 'Removable USB (E:)', capBytes: 536_870_912 },
];

export const ScanDiskApp: React.FC<{ win9xEdition: '95' | '98' }> = ({ win9xEdition }) => {
  const lang = useRealismStore((s) => s.lang);
  const [mutedReg] = useSimSetting<number>('Muted', 0);
  const muted = mutedReg === 1;
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const win = useWindowDragResize({
    open,
    defaultWidth: 470,
    defaultHeight: 370,
    minWidth: 340,
    minHeight: 260,
  });
  const [drive, setDrive] = useState<'C' | 'A' | 'E'>('C');
  const [mode, setMode] = useState<'standard' | 'thorough'>('standard');
  const [autoFix, setAutoFix] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState('');
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<ScanSummary | null>(null);

  const intervalRef = useRef<number | null>(null);

  const stopScanTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setSummary(null);
      setProgress(0);
      setPhaseLabel('');
      win.bringToFront();
    };
    window.addEventListener(SCANDISK_EVENT, onOpen);
    return () => {
      window.removeEventListener(SCANDISK_EVENT, onOpen);
      stopScanTimer();
    };
  }, [stopScanTimer]);

  const computeDriveStats = useCallback(
    (d: 'C' | 'A' | 'E'): ScanSummary => {
      const def = DRIVES.find((item) => item.id === d) ?? DRIVES[0];
      if (d === 'A') {
        return {
          driveLabel: def.label,
          folders: 1,
          files: 3,
          totalBytes: 42_496,
          totalCapacityBytes: def.capBytes,
          fixedCount: 0,
        };
      }
      const rootId = d === 'C' ? VFS_IDS.rootC : VFS_ROOT_E_ID;
      const nodes = useVFS.getState().nodes;
      const isDescendant = (n: VFSNode): boolean => {
        let cur: VFSNode | undefined = n;
        let depth = 0;
        while (cur && depth < 16) {
          if (cur.parentId === rootId) return true;
          cur = cur.parentId ? nodes[cur.parentId] : undefined;
          depth++;
        }
        return false;
      };
      const scoped = Object.values(nodes).filter(isDescendant);
      let folders = 0;
      let files = 0;
      let totalBytes = 0;
      for (const n of scoped) {
        if (n.kind === 'folder') folders++;
        else {
          files++;
          totalBytes += getNodeSizeBytes(nodes, n.id);
        }
      }
      return {
        driveLabel: def.label,
        folders,
        files,
        totalBytes,
        totalCapacityBytes: def.capBytes,
        fixedCount: 0,
      };
    },
    [],
  );

  const startScan = () => {
    stopScanTimer();
    setSummary(null);
    setScanning(true);
    setProgress(0);

    const phases =
      mode === 'thorough'
        ? [
            'Checking media descriptor...',
            'Checking file allocation tables...',
            'Checking directory structure...',
            'Checking file system...',
            'Checking free space...',
            'Scanning disk surface (clusters)...',
          ]
        : [
            'Checking media descriptor...',
            'Checking file allocation tables...',
            'Checking directory structure...',
            'Checking file system...',
            'Checking free space...',
          ];

    let step = 0;
    const totalSteps = mode === 'thorough' ? 24 : 15;
    setPhaseLabel(phases[0]);

    intervalRef.current = window.setInterval(() => {
      step++;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      setProgress(pct);
      const pIdx = Math.min(phases.length - 1, Math.floor((pct / 100) * phases.length));
      setPhaseLabel(phases[pIdx]);

      if (step >= totalSteps) {
        stopScanTimer();
        setScanning(false);
        setPhaseLabel('Scan complete.');
        setSummary(computeDriveStats(drive));
        try {
          playHardwarePlugChime(muted);
        } catch {
          /* audio unavailable */
        }
      }
    }, 110);
  };

  if (!open) return null;

  const filledSegments = Math.round((progress / 100) * 20);

  return (
    <div
      data-testid="scandisk-app"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      className="bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] p-0.5 text-xs select-none flex flex-col overflow-hidden"
      style={{
        ...win.windowStyle,
        height: 'auto',
        maxHeight: 'calc(100dvh - 110px)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : '"MS Sans Serif", Tahoma, sans-serif',
      }}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        className="px-2 py-1 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{
            background:
              win9xEdition === '98'
                ? 'linear-gradient(90deg, #000080 0%, #1084D0 100%)'
                : '#000080',
          }}
        >
          <span>{isFa ? 'مایکروسافت اسکن‌دیسک (ScanDisk)' : 'ScanDisk - scandskw.exe'}</span>
          <button
            type="button"
            onClick={() => {
              stopScanTimer();
              setScanning(false);
              setOpen(false);
            }}
            aria-label="Close ScanDisk"
            className="w-4 h-4 bg-[#C0C0C0] text-black border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] text-[10px] leading-none flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-3.5 space-y-3">
          <div className="flex items-start gap-3">
            <ScanDiskHeaderSvg />
            <div className="text-[11px] leading-snug">
              {isFa
                ? 'درایوی را که می‌خواهید از نظر خطاهای فایل‌سیستم و ساختار پوشه‌ها (Shared VFS) بررسی شود انتخاب کنید:'
                : 'Select the drive you want to check for errors (scans real Shared VFS files & folders):'}
            </div>
          </div>

          <div className="bg-white border-t-2 border-l-2 border-[#404040] border-r-2 border-b-2 border-r-white border-b-white p-1 space-y-0.5">
            {DRIVES.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={scanning}
                onClick={() => setDrive(d.id)}
                className={`w-full flex items-center justify-between px-2 py-1 text-[11px] cursor-pointer disabled:opacity-60 ${
                  drive === d.id ? 'bg-[#000080] text-white font-bold' : 'hover:bg-[#E8F1FF]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true">
                    <rect x="1" y="2" width="12" height="8" rx="1" fill={d.id === 'A' ? '#475569' : '#D4D0C8'} stroke="#000" strokeWidth="1" />
                    <circle cx="3.5" cy="7.5" r="1" fill="#22C55E" />
                  </svg>
                  <span>{d.label}</span>
                </span>
                <span className="font-mono text-[10px] opacity-80">{formatBytes(d.capBytes)}</span>
              </button>
            ))}
          </div>

          <fieldset className="border border-[#808080] p-2.5 space-y-1.5 text-[11px]">
            <legend className="px-1 font-bold">{isFa ? 'نوع بررسی (Type of test)' : 'Type of test'}</legend>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="sd-mode"
                disabled={scanning}
                checked={mode === 'standard'}
                onChange={() => setMode('standard')}
              />
              <div>
                <div className="font-semibold">{isFa ? 'استاندارد (Standard)' : 'Standard'}</div>
                <div className="text-[10px] text-[#444]">
                  {isFa ? 'بررسی سریع فایل‌ها و پوشه‌ها.' : 'Checks files and folders for errors.'}
                </div>
              </div>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="sd-mode"
                disabled={scanning}
                checked={mode === 'thorough'}
                onChange={() => setMode('thorough')}
              />
              <div>
                <div className="font-semibold">{isFa ? 'کامل (Thorough)' : 'Thorough'}</div>
                <div className="text-[10px] text-[#444]">
                  {isFa ? 'بررسی کامل فایل‌ها به‌همراه اسکن سطح سکتورهای دیسک.' : 'Performs Standard test and scans the disk surface.'}
                </div>
              </div>
            </label>
          </fieldset>

          <label className="flex items-center gap-2 text-[11px] cursor-pointer">
            <input
              type="checkbox"
              disabled={scanning}
              checked={autoFix}
              onChange={(e) => setAutoFix(e.target.checked)}
            />
            <span>{isFa ? 'اصلاح خودکار خطاها (Automatically fix errors)' : 'Automatically fix errors'}</span>
          </label>

          {/* Segmented Progress Bar */}
          {(scanning || progress > 0) && (
            <div className="space-y-1">
              <div className="text-[10.5px] font-semibold truncate">{phaseLabel}</div>
              <div className="p-0.5 bg-white border-t border-l border-[#404040] border-r border-b border-r-white border-b-white flex gap-0.5 h-5">
                {Array.from({ length: 20 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 h-full ${idx < filledSegments ? 'bg-[#000080]' : 'bg-transparent'}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Real VFS Results Summary */}
          {summary && (
            <div
              data-testid="scandisk-results"
              className="p-2.5 bg-[#FFFFE1] border border-black text-[11px] space-y-1 font-mono"
            >
              <div className="font-bold text-[#000080]">ScanDisk Results — {summary.driveLabel}</div>
              <div>ScanDisk did not find any errors on this drive.</div>
              <div className="pt-1 border-t border-black/20 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10.5px]">
                <span>Folders checked:</span>
                <span className="text-end font-bold">{summary.folders}</span>
                <span>User files checked:</span>
                <span className="text-end font-bold">{summary.files}</span>
                <span>Total data size:</span>
                <span className="text-end font-bold">{formatBytes(summary.totalBytes)}</span>
                <span>Bad sectors:</span>
                <span className="text-end font-bold">0 bytes</span>
                <span>Auto-fix mode:</span>
                <span className="text-end font-bold">{autoFix ? 'Enabled' : 'Report only'}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#808080]">
            <button
              type="button"
              data-testid="scandisk-start-btn"
              disabled={scanning}
              onClick={startScan}
              className="min-w-[76px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black font-bold cursor-pointer disabled:opacity-50"
            >
              {isFa ? 'شروع اسکن' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (scanning) {
                  stopScanTimer();
                  setScanning(false);
                  setPhaseLabel('Scan canceled.');
                } else {
                  setOpen(false);
                }
              }}
              className="min-w-[76px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
            >
              {scanning ? (isFa ? 'لغو' : 'Cancel') : isFa ? 'بستن' : 'Close'}
            </button>
          </div>
        </div>
    </div>
  );
};
