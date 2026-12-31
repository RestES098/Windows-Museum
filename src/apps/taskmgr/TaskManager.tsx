/**
 * Phase 5F-2C-Ultra: Ground-Up 100% REAL 9-Era Windows Task Manager
 * - Unified engine powering BOTH WindowManager (`appId: 'taskmgr'`) and
 *   Ctrl+Shift+Esc / Win+X modal (`EraTaskManager.tsx`).
 * - Authentic era morphing:
 *     1.0 / 3.1 : Task List (Switch To, End Task, Cascade, Tile)
 *     95 / 98SE : Close Program (#C0C0C0 3D beveled dialog)
 *     XP/Vista/7: 5-tab Task Manager + 60fps black-grid #00FF00 oscilloscope Canvas
 *     8 / 10    : Fewer/More Details + Heatmap shading + 5 live Canvas charts + live Startup sync
 *     11        : Fluent 2 Mica Light/Dark + Left Nav Rail + Search + Efficiency Mode Leaf
 * - Zero Unicode emojis or UI dingbats — crisp inline SVGs & Canvas only.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playSnapPop } from '../../browser/retroBrowserAudio';
import { useRealismStore } from '../../components/realismStore';
import { useUserProfile } from '../../data/eraAvatars';
import { EraIcon } from '../../eras/icons';
import { APP_META } from '../../kernel/appMeta';
import { useEraSetting, useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import type { AppId, EraId } from '../../kernel/types';
import { useVFS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { getPowerPerfFactor } from '../../system/LiveOsEffectsLayer';
import { logOsEvent } from '../../system/osEventLogStore';
import { useSystemSettings } from '../../system/systemSettingsStore';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export interface TaskManagerCoreProps {
  modal?: boolean;
  onClose?: () => void;
}

const STARTUP_STORAGE_KEY = 'win_sim_startup_v1';

interface StartupItemDef {
  id: string;
  name: string;
  publisher: string;
  impact: 'High' | 'Medium' | 'Low' | 'Not measured';
  impactSec: number;
  defaultEnabled: boolean;
}

const STARTUP_ITEMS: StartupItemDef[] = [
  { id: 'sec-notif', name: 'Windows Security Notification', publisher: 'Microsoft Corp.', impact: 'Low', impactSec: 0.2, defaultEnabled: true },
  { id: 'edge-auto', name: 'Microsoft Edge Auto-Launch', publisher: 'Microsoft Corp.', impact: 'High', impactSec: 1.4, defaultEnabled: true },
  { id: 'onedrive', name: 'OneDrive Sync Engine', publisher: 'Microsoft Corp.', impact: 'High', impactSec: 1.4, defaultEnabled: true },
  { id: 'winamp-agent', name: 'Winamp Classic Agent', publisher: 'Nullsoft Museum', impact: 'Low', impactSec: 0.2, defaultEnabled: false },
  { id: 'spotify-helper', name: 'Spotify Web Helper', publisher: 'Spotify AB', impact: 'Medium', impactSec: 0.7, defaultEnabled: true },
  { id: 'museum-audio', name: 'Museum Audio Synthesizer', publisher: 'Windows Museum · Collector\'s Edition', impact: 'Not measured', impactSec: 0.0, defaultEnabled: true },
];

const ERA_SPECS: Record<
  EraId,
  {
    cpuName: string;
    baseGhz: number;
    cores: string;
    ramMb: number;
    diskName: string;
    gpuName: string;
    netName: string;
  }
> = {
  '1.0': { cpuName: 'Intel 8088 @ 4.77 MHz', baseGhz: 0.005, cores: '1 Core', ramMb: 1, diskName: 'Floppy 360K (A:)', gpuName: 'CGA Display Adapter', netName: 'Serial COM1' },
  '3.1': { cpuName: 'Intel 80386DX @ 33 MHz', baseGhz: 0.033, cores: '1 Core', ramMb: 4, diskName: 'IDE HDD (C:)', gpuName: 'VGA 16-Color', netName: 'NE2000 ISA' },
  '95': { cpuName: 'Intel Pentium @ 133 MHz', baseGhz: 0.133, cores: '1 Core', ramMb: 32, diskName: 'Quantum Fireball (C:)', gpuName: 'S3 Trio64V+ PCI', netName: '56K Dial-Up Modem' },
  xp: { cpuName: 'Intel Pentium 4 @ 2.40 GHz', baseGhz: 2.4, cores: '1 Core / 2 HT', ramMb: 512, diskName: 'WD Caviar 80GB (C:)', gpuName: 'GeForce4 Ti 4200', netName: 'Realtek 100Mbps LAN' },
  vista: { cpuName: 'Intel Core 2 Duo E6600', baseGhz: 2.4, cores: '2 Cores', ramMb: 2048, diskName: 'Seagate Barracuda (C:)', gpuName: 'GeForce 8800 GTS', netName: 'Intel PRO/1000' },
  '7': { cpuName: 'Intel Core i5-2500K', baseGhz: 3.3, cores: '4 Cores', ramMb: 8192, diskName: 'Samsung 830 SSD (C:)', gpuName: 'Radeon HD 6950', netName: 'Ethernet GbE' },
  '8': { cpuName: 'Intel Core i5-3570K', baseGhz: 3.4, cores: '4 Cores', ramMb: 8192, diskName: 'Samsung 840 EVO (C:)', gpuName: 'GeForce GTX 660', netName: 'Wi-Fi (802.11n)' },
  '10': { cpuName: 'Intel Core i7-9700K', baseGhz: 3.6, cores: '8 Cores', ramMb: 16384, diskName: 'NVMe SSD 512GB (C:)', gpuName: 'GeForce RTX 2070', netName: 'Wi-Fi 5 (802.11ac)' },
  '11': { cpuName: 'Intel Core Ultra 9 185H', baseGhz: 5.1, cores: '16 Cores / 22 LP', ramMb: 32768, diskName: 'NVMe Gen4 SSD (C:)', gpuName: 'RTX 4070 / Arc GPU', netName: 'Wi-Fi 6E' },
};

type ProcTab = 'applications' | 'processes' | 'performance' | 'networking' | 'history' | 'startup' | 'users' | 'details' | 'services';
type PerfMetric = 'cpu' | 'memory' | 'disk' | 'wifi' | 'gpu';

interface ProcessEntry {
  id: string;
  name: string;
  imageName: string;
  pid: number;
  category: 'app' | 'background' | 'windows';
  status: string;
  cpu: number;
  memMb: number;
  diskMbps: number;
  netMbps: number;
  gpuPct: number;
  user: string;
  description: string;
  windowId?: string;
  appId?: AppId;
  critical?: 'explorer' | 'csrss';
}

const SERVICES_LIST = [
  { name: 'AudioSrv', pid: 1420, desc: 'Windows Audio Synthesizer', status: 'Running', group: 'LocalServiceNetworkRestricted' },
  { name: 'CryptSvc', pid: 1184, desc: 'Cryptographic Services', status: 'Running', group: 'NetworkService' },
  { name: 'Dhcp', pid: 1096, desc: 'DHCP Client', status: 'Running', group: 'LocalServiceNetworkRestricted' },
  { name: 'Dnscache', pid: 1208, desc: 'DNS Client', status: 'Running', group: 'NetworkService' },
  { name: 'EventLog', pid: 944, desc: 'Windows Event Log', status: 'Running', group: 'LocalServiceNetworkRestricted' },
  { name: 'PlugPlay', pid: 880, desc: 'Plug and Play', status: 'Running', group: 'DcomLaunch' },
  { name: 'Spooler', pid: 1864, desc: 'Print Spooler', status: 'Running', group: 'SpoolerGroup' },
  { name: 'Themes', pid: 1512, desc: 'Desktop Window Manager Themes', status: 'Running', group: 'netsvcs' },
  { name: 'WinDefend', pid: 2104, desc: 'Microsoft Defender Antivirus', status: 'Running', group: 'DefendGroup' },
  { name: 'WSearch', pid: 2480, desc: 'Windows Search Indexer', status: 'Running', group: 'SearchGroup' },
  { name: 'wuauserv', pid: 0, desc: 'Windows Update', status: 'Stopped', group: 'netsvcs' },
];

function hashPid(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) | 0;
  return 1040 + (Math.abs(h) % 7800);
}

function loadStartupMap(): Record<string, boolean> {
  const defaults: Record<string, boolean> = {};
  for (const item of STARTUP_ITEMS) defaults[item.id] = item.defaultEnabled;
  try {
    const raw = localStorage.getItem(STARTUP_STORAGE_KEY);
    if (raw) return { ...defaults, ...(JSON.parse(raw) as Record<string, boolean>) };
  } catch {
    /* ignore */
  }
  return defaults;
}

function heatmapBg(val: number, maxHigh: number, dark: boolean): string | undefined {
  const ratio = Math.min(1, val / maxHigh);
  if (ratio < 0.08) return undefined;
  if (dark) {
    if (ratio < 0.35) return 'rgba(202, 138, 4, 0.22)';
    if (ratio < 0.65) return 'rgba(234, 88, 12, 0.34)';
    return 'rgba(220, 38, 38, 0.44)';
  }
  if (ratio < 0.35) return '#FEF9C3';
  if (ratio < 0.65) return '#FDE68A';
  return '#FDBA74';
}

function formatUptime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Inline crisp SVGs (zero emojis, zero dingbats)
const LeafSvg: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M13.5 2.5C7 2.5 3.5 6.5 3.5 11.5c0 .7.1 1.4.2 2 1.2-.2 2.4-.2 3.3-.2 5 0 6.5-4.3 6.5-10.8Z" fill="#22C55E" stroke="#15803D" strokeWidth="1" strokeLinejoin="round" />
    <path d="M3 13.5C5.5 10.5 8 8 11.5 5" stroke="#14532D" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

const NavGlyph: React.FC<{ id: ProcTab }> = ({ id }) => {
  switch (id) {
    case 'processes':
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="0.8" /><rect x="9" y="2" width="5" height="5" rx="0.8" /><rect x="2" y="9" width="5" height="5" rx="0.8" /><rect x="9" y="9" width="5" height="5" rx="0.8" /></svg>;
    case 'performance':
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 9.5h3l2-6 3 9 2-3h3" /></svg>;
    case 'history':
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3.2l2.2 1.3" /></svg>;
    case 'startup':
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2v7M5 5l3-3 3 3M3 11.5v1.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.5" /></svg>;
    case 'users':
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c0-2.6 2.2-4.2 5-4.2s5 1.6 5 4.2" strokeLinecap="round" /></svg>;
    case 'details':
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h8" /></svg>;
    default:
      return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="8" cy="8" r="2.4" /><path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.7 3.7l1.1 1.1M11.2 11.2l1.1 1.1M12.3 3.7l-1.1 1.1M4.8 11.2l-1.1 1.1" strokeLinecap="round" /></svg>;
  }
};

const MetricCanvasChart: React.FC<{
  data: number[];
  dataSecondary?: number[];
  color: string;
  fillColor: string;
  mode: 'oscilloscope' | 'modern';
  height?: number;
  maxValue?: number;
}> = ({ data, dataSecondary, color, fillColor, mode, height = 148, maxValue = 100 }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (mode === 'oscilloscope') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#005A00';
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }
      if (dataSecondary && dataSecondary.length > 1) {
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        dataSecondary.forEach((v, idx) => {
          const x = (idx / (dataSecondary.length - 1)) * w;
          const y = h - (Math.min(maxValue, v) / maxValue) * (h - 6) - 3;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.strokeStyle = '#00FF00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      data.forEach((v, idx) => {
        const x = (idx / Math.max(1, data.length - 1)) * w;
        const y = h - (Math.min(maxValue, v) / maxValue) * (h - 6) - 3;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    } else {
      ctx.fillStyle = fillColor === 'dark' ? '#18181B' : '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = fillColor === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i += 1) {
        const x = (i / 6) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 1; j <= 3; j += 1) {
        const y = (j / 4) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.beginPath();
      data.forEach((v, idx) => {
        const x = (idx / Math.max(1, data.length - 1)) * w;
        const y = h - (Math.min(maxValue, v) / maxValue) * (h - 8) - 4;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = color.replace('1)', '0.18)');
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      data.forEach((v, idx) => {
        const x = (idx / Math.max(1, data.length - 1)) * w;
        const y = h - (Math.min(maxValue, v) / maxValue) * (h - 8) - 4;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }, [data, dataSecondary, color, fillColor, mode, maxValue]);

  return (
    <canvas
      ref={ref}
      width={560}
      height={height}
      className="w-full h-full block"
      style={{ border: mode === 'oscilloscope' ? '1px solid #404040' : `1px solid ${color.replace('1)', '0.45)')}` }}
    />
  );
};

export const WindowsTaskManagerCore: React.FC<TaskManagerCoreProps> = ({ modal = false, onClose }) => {
  const era = useSystem((s) => s.era);
  const triggerBSOD = useSystem((s) => s.triggerBSOD);
  const [themeVariant] = useEraSetting(era, 'ThemeVariant', 'Default');
  const [darkModeReg] = useSimSetting<number>('DarkMode', 0);
  const [mutedReg] = useSimSetting<number>('Muted', 0);
  const isMuted = mutedReg === 1;
  const [freezeTrail, setFreezeTrail] = useSimSetting<number>('FreezeTrailMode', 0);

  const windows = useWindowManager((s) => s.windows);
  const forceClose = useWindowManager((s) => s.forceClose);
  const focus = useWindowManager((s) => s.focus);
  const restore = useWindowManager((s) => s.restore);
  const setBounds = useWindowManager((s) => s.setBounds);
  const openApp = useWindowManager((s) => s.open);

  const nodeCount = useVFS((s) => Object.keys(s.nodes).length);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const fileCopyOpen = useRealismStore((s) => s.fileCopyOpen);
  const setShellRestarting = useRealismStore((s) => s.setShellRestarting);
  const pushNotification = useRealismStore((s) => s.pushNotification);
  const { settings } = useSystemSettings();
  const profile = useUserProfile();
  const perfFactor = getPowerPerfFactor(settings.powerPlan, settings.energySaver, settings.gameMode);

  const isLegacyTaskList = era === '1.0' || era === '3.1';
  const isWin9x = era === '95';
  const isXpVista7 = era === 'xp' || era === 'vista' || era === '7';
  const isWin8or10 = era === '8' || era === '10';
  const isWin11 = era === '11';
  const isDarkWin11 = isWin11 && (themeVariant === 'Dark' || darkModeReg === 1);
  const isDarkModern = isDarkWin11 || (era === '10' && darkModeReg === 1);

  const [tab, setTab] = useState<ProcTab>(isXpVista7 ? 'processes' : 'processes');
  const [moreDetails, setMoreDetails] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [perfMetric, setPerfMetric] = useState<PerfMetric>('cpu');
  const [searchQuery, setSearchQuery] = useState('');
  const [efficiencyIds, setEfficiencyIds] = useState<Record<string, boolean>>({});
  const [startupMap, setStartupMap] = useState<Record<string, boolean>>(() => loadStartupMap());
  const [csrssConfirmOpen, setCsrssConfirmOpen] = useState(false);
  const [runTaskOpen, setRunTaskOpen] = useState(false);
  const [runInput, setRunInput] = useState('notepad');
  const [uptimeSec, setUptimeSec] = useState(412);
  const [tick, setTick] = useState(0);

  const [cpuSeries, setCpuSeries] = useState<number[]>(() => Array.from({ length: 48 }, () => 12 + Math.round(Math.random() * 14)));
  const [kernelSeries, setKernelSeries] = useState<number[]>(() => Array.from({ length: 48 }, () => 4 + Math.round(Math.random() * 4)));
  const [memSeries, setMemSeries] = useState<number[]>(() => Array.from({ length: 48 }, () => 34 + Math.round(Math.random() * 5)));
  const [diskSeries, setDiskSeries] = useState<number[]>(() => Array.from({ length: 48 }, () => 4 + Math.round(Math.random() * 8)));
  const [netSeries, setNetSeries] = useState<number[]>(() => Array.from({ length: 48 }, () => 3 + Math.round(Math.random() * 6)));
  const [gpuSeries, setGpuSeries] = useState<number[]>(() => Array.from({ length: 48 }, () => 8 + Math.round(Math.random() * 10)));

  const spec = ERA_SPECS[era];

  useEffect(() => {
    const syncStartup = (ev: StorageEvent) => {
      if (ev.key === STARTUP_STORAGE_KEY) setStartupMap(loadStartupMap());
    };
    window.addEventListener('storage', syncStartup);
    return () => window.removeEventListener('storage', syncStartup);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setUptimeSec((s) => s + 1);
      setTick((t) => t + 1);
      const scale = perfFactor > 1 ? (1 / perfFactor) * 1.15 : perfFactor;
      const cpuNext = Math.min(98, Math.max(3, Math.round((8 + windows.length * 7 + (fileCopyOpen ? 28 : 0) + Math.random() * 14) * scale)));
      const kernNext = Math.max(1, Math.round(cpuNext * 0.24));
      const memNext = Math.min(94, Math.round(24 + windows.length * 6 + Math.min(18, nodeCount * 0.25) + Math.random() * 4));
      const diskNext = fileCopyOpen ? 68 + Math.round(Math.random() * 24) : Math.max(1, Math.round(3 + windows.length * 1.5 + Math.random() * 6));
      const netNext = settings.airplaneMode ? 0 : Math.max(1, Math.round(2 + (windows.some((w) => w.appId === 'browser') ? 18 : 2) + Math.random() * 10));
      const gpuNext = Math.min(95, Math.max(2, Math.round(5 + windows.length * 4 + (settings.gameMode ? 18 : 0) + Math.random() * 8)));
      setCpuSeries((p) => [...p.slice(1), cpuNext]);
      setKernelSeries((p) => [...p.slice(1), kernNext]);
      setMemSeries((p) => [...p.slice(1), memNext]);
      setDiskSeries((p) => [...p.slice(1), diskNext]);
      setNetSeries((p) => [...p.slice(1), netNext]);
      setGpuSeries((p) => [...p.slice(1), gpuNext]);
    }, 680);
    return () => window.clearInterval(id);
  }, [windows, fileCopyOpen, nodeCount, perfFactor, settings.airplaneMode, settings.gameMode]);

  const processes = useMemo<ProcessEntry[]>(() => {
    const userLabel = profile.displayName || 'User';
    const liveApps: ProcessEntry[] = windows.map((w, idx) => {
      const pid = hashPid(w.id);
      const throttled = Boolean(efficiencyIds[w.id]);
      const baseCpu = 1.4 + ((idx * 3 + tick) % 6) * 0.8 + (w.appId === 'browser' ? 4.2 : 0.9);
      const cpu = Number((throttled ? baseCpu * 0.4 : baseCpu).toFixed(1));
      const memBase = era === '1.0' ? 0.1 : era === '3.1' ? 0.5 : era === '95' ? 4 : 42;
      const memMb = Number((memBase + (pid % 110) * (era === '11' ? 2.4 : era === '95' ? 0.08 : 0.6)).toFixed(1));
      return {
        id: w.id,
        name: w.title,
        imageName: `${w.appId}.exe`,
        pid,
        category: 'app',
        status: throttled ? 'Efficiency mode' : 'Running',
        cpu,
        memMb,
        diskMbps: fileCopyOpen && w.appId === 'explorer' ? 48.2 : Number(((idx + tick) % 3) * 0.2),
        netMbps: settings.airplaneMode ? 0 : w.appId === 'browser' ? Number((0.4 + ((tick % 5) * 0.3)).toFixed(1)) : 0,
        gpuPct: w.appId === 'mediaplayer' || w.appId === 'browser' ? Number((2.2 + (tick % 4) * 0.7).toFixed(1)) : 0.1,
        user: userLabel,
        description: APP_META[w.appId]?.title(era) ?? w.title,
        windowId: w.id,
        appId: w.appId,
      };
    });

    const sysRows: ProcessEntry[] = [
      { id: 'sys-explorer', name: era === '1.0' || era === '3.1' ? 'Program Manager' : 'Windows Explorer', imageName: 'explorer.exe', pid: 4120, category: 'windows', status: 'Running', cpu: Number((1.1 + (tick % 3) * 0.4).toFixed(1)), memMb: era === '95' ? 3.2 : 84.5, diskMbps: 0.2, netMbps: 0, gpuPct: 1.4, user: userLabel, description: 'Windows Shell', critical: 'explorer' },
      { id: 'sys-system', name: 'System', imageName: 'ntoskrnl.exe', pid: 4, category: 'windows', status: 'Running', cpu: Number((0.6 + (tick % 4) * 0.3).toFixed(1)), memMb: era === '95' ? 1.8 : 14.2, diskMbps: 0.4, netMbps: 0, gpuPct: 0, user: 'SYSTEM', description: 'NT Kernel & System' },
      { id: 'sys-smss', name: 'Session Manager Subsystem', imageName: 'smss.exe', pid: 348, category: 'windows', status: 'Running', cpu: 0, memMb: 1.2, diskMbps: 0, netMbps: 0, gpuPct: 0, user: 'SYSTEM', description: 'Session Manager' },
      { id: 'sys-csrss', name: 'Client Server Runtime Process', imageName: 'csrss.exe', pid: 520, category: 'windows', status: 'Running', cpu: 0.2, memMb: 5.4, diskMbps: 0, netMbps: 0, gpuPct: 0, user: 'SYSTEM', description: 'Critical OS Runtime', critical: 'csrss' },
      { id: 'sys-winlogon', name: 'Windows Logon Application', imageName: 'winlogon.exe', pid: 696, category: 'windows', status: 'Running', cpu: 0, memMb: 7.8, diskMbps: 0, netMbps: 0, gpuPct: 0, user: 'SYSTEM', description: 'Winlogon' },
      { id: 'sys-svchost', name: 'Service Host: Local System', imageName: 'svchost.exe', pid: 1084, category: 'background', status: 'Running', cpu: Number((0.8 + (tick % 2) * 0.3).toFixed(1)), memMb: 38.4, diskMbps: 0.1, netMbps: settings.airplaneMode ? 0 : 0.1, gpuPct: 0, user: 'SYSTEM', description: 'Host Process for Windows Services' },
    ];
    if (era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11') {
      sysRows.push({ id: 'sys-dwm', name: 'Desktop Window Manager', imageName: 'dwm.exe', pid: 1292, category: 'windows', status: 'Running', cpu: Number((1.4 + (tick % 3) * 0.5).toFixed(1)), memMb: 92.6, diskMbps: 0, netMbps: 0, gpuPct: 2.8, user: 'DWM-1', description: 'Desktop Compositor' });
    }
    if (era === '8' || era === '10' || era === '11') {
      sysRows.push({ id: 'sys-defend', name: 'Antimalware Service Executable', imageName: 'MsMpEng.exe', pid: 2988, category: 'background', status: 'Running', cpu: 0.9, memMb: 164.2, diskMbps: 0.3, netMbps: 0, gpuPct: 0, user: 'SYSTEM', description: 'Microsoft Defender Service' });
    }
    if (era === '10' || era === '11') {
      sysRows.push({ id: 'sys-rb', name: 'Runtime Broker', imageName: 'RuntimeBroker.exe', pid: 5512, category: 'background', status: 'Running', cpu: 0.2, memMb: 28.1, diskMbps: 0, netMbps: 0, gpuPct: 0, user: userLabel, description: 'App Permission Broker' });
    }
    return [...liveApps, ...sysRows];
  }, [windows, tick, efficiencyIds, era, fileCopyOpen, profile.displayName, settings.airplaneMode]);

  const query = searchQuery.trim().toLowerCase();
  const filteredProcesses = useMemo(
    () => (query ? processes.filter((p) => p.name.toLowerCase().includes(query) || p.imageName.toLowerCase().includes(query) || String(p.pid).includes(query)) : processes),
    [processes, query],
  );
  const filteredServices = useMemo(
    () => (query ? SERVICES_LIST.filter((s) => s.name.toLowerCase().includes(query) || s.desc.toLowerCase().includes(query)) : SERVICES_LIST),
    [query],
  );
  const filteredStartup = useMemo(
    () => (query ? STARTUP_ITEMS.filter((s) => s.name.toLowerCase().includes(query) || s.publisher.toLowerCase().includes(query)) : STARTUP_ITEMS),
    [query],
  );

  const selectedProc = processes.find((p) => p.id === selectedId) ?? processes[0] ?? null;
  const curCpu = cpuSeries[cpuSeries.length - 1] ?? 12;
  const curMem = memSeries[memSeries.length - 1] ?? 34;
  const curDisk = diskSeries[diskSeries.length - 1] ?? 4;
  const curNet = settings.airplaneMode ? 0 : netSeries[netSeries.length - 1] ?? 3;
  const curGpu = gpuSeries[gpuSeries.length - 1] ?? 8;

  const biosTime = useMemo(() => {
    let total = 2.1;
    for (const item of STARTUP_ITEMS) if (startupMap[item.id]) total += item.impactSec;
    return total;
  }, [startupMap]);

  const toggleStartupItem = (id: string) => {
    setStartupMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(STARTUP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    playSnapPop(isMuted);
  };

  const handleEndTask = (proc: ProcessEntry | null) => {
    if (!proc) return;
    if (proc.critical === 'csrss') {
      setCsrssConfirmOpen(true);
      return;
    }
    if (proc.critical === 'explorer') {
      setShellRestarting(true);
      logOsEvent({
        log: 'System',
        level: 'Warning',
        eventId: 1002,
        source: 'Windows Task Manager',
        message: 'Windows Explorer (explorer.exe) was terminated and restarted.',
        era,
      });
      window.setTimeout(() => {
        setShellRestarting(false);
        pushNotification(isFa ? 'بازیابی پوسته ویندوز' : 'Shell Restored', isFa ? 'فرایند explorer.exe مجدداً راه‌اندازی شد.' : 'explorer.exe restarted cleanly.');
      }, 2200);
      return;
    }
    if (proc.windowId) {
      forceClose(proc.windowId);
      logOsEvent({
        log: 'Application',
        level: 'Warning',
        eventId: 1002,
        source: 'Application Hang',
        message: `Ended task ${proc.name} (${proc.imageName}).`,
        era,
      });
      playSnapPop(isMuted);
      setSelectedId(null);
    }
  };

  const handleSwitchTo = (proc: ProcessEntry | null) => {
    if (!proc?.windowId) return;
    restore(proc.windowId);
    focus(proc.windowId);
    if (modal && onClose) onClose();
  };

  const handleRunNewTask = () => {
    const cmd = runInput.trim().toLowerCase().replace(/\.exe$/, '');
    const map: Record<string, AppId> = {
      notepad: 'notepad',
      calc: 'calculator',
      calculator: 'calculator',
      cmd: 'terminal',
      terminal: 'terminal',
      powershell: 'terminal',
      paint: 'paint',
      mspaint: 'paint',
      explorer: 'explorer',
      regedit: 'regedit',
      control: 'controlpanel',
      browser: 'browser',
      iexplore: 'browser',
      winamp: 'winamp',
      wmplayer: 'mediaplayer',
      mediaplayer: 'mediaplayer',
      taskmgr: 'taskmgr',
      run: 'run',
    };
    const appId = map[cmd];
    if (appId) {
      openApp(appId);
      logOsEvent({ log: 'Application', level: 'Information', eventId: 4001, source: 'Task Manager', message: `Started new task: ${cmd}.exe`, era });
      setRunTaskOpen(false);
      playSnapPop(isMuted);
    } else if (cmd === 'winver') {
      useRealismStore.getState().setWinverOpen(true);
      setRunTaskOpen(false);
    } else {
      pushNotification(isFa ? 'برنامه یافت نشد' : 'Cannot find program', `${runInput.trim()} is not recognized.`);
    }
  };

  const handleCascadeWindows = () => {
    windows.forEach((w, idx) => {
      restore(w.id);
      setBounds(w.id, { x: 48 + idx * 28, y: 112 + idx * 26, w: Math.min(540, window.innerWidth - 140), h: Math.min(360, window.innerHeight - 190) });
    });
  };

  const handleTileWindows = () => {
    const count = Math.max(1, windows.length);
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const cellW = Math.floor((window.innerWidth - 40) / cols);
    const cellH = Math.floor((window.innerHeight - 160) / rows);
    windows.forEach((w, idx) => {
      restore(w.id);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      setBounds(w.id, { x: 20 + col * cellW, y: 108 + row * cellH, w: Math.max(240, cellW - 8), h: Math.max(180, cellH - 8) });
    });
  };

  // Overlay dialogs shared across eras
  const overlays = (
    <>
      {csrssConfirmOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[16000]">
          <div className={`max-w-sm w-full p-4 border shadow-2xl space-y-3 text-xs ${isDarkModern ? 'bg-[#2B2B30] border-rose-500/60 text-white rounded-xl' : 'bg-[#ECE9D8] border-[#0054E3] text-black'}`}>
            <div className="font-bold text-rose-600">{isFa ? 'هشدار سیستم حیاتی' : 'Critical System Process Warning'}</div>
            <p className="leading-relaxed">
              {isFa
                ? 'پایان دادن به فرایند csrss.exe باعث توقف کامل ویندوز و صفحه آبی (BSOD) می‌شود. آیا ادامه می‌دهید؟'
                : 'Ending critical system process csrss.exe will cause Windows to crash (Blue Screen of Death). Continue?'}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCsrssConfirmOpen(false)} className="px-3 py-1 border border-slate-400 bg-white text-black cursor-pointer">{isFa ? 'انصراف' : 'Cancel'}</button>
              <button type="button" onClick={() => { setCsrssConfirmOpen(false); triggerBSOD(); }} className="px-3 py-1 bg-rose-600 text-white font-semibold cursor-pointer">{isFa ? 'پایان دادن' : 'End Process'}</button>
            </div>
          </div>
        </div>
      )}
      {runTaskOpen && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-[16000]">
          <div className={`max-w-sm w-full p-4 border shadow-2xl space-y-3 text-xs ${isDarkModern ? 'bg-[#2B2B30] border-white/20 text-white rounded-xl' : 'bg-white border-slate-400 text-black'}`}>
            <div className="font-semibold text-sm">{isFa ? 'اجرای تسک جدید' : 'Create new task'}</div>
            <p className="opacity-75 text-[11px]">{isFa ? 'نام برنامه را وارد کنید (مثلاً notepad, calc, cmd, paint, explorer):' : 'Type the name of a program (notepad, calc, cmd, paint, explorer, regedit, control, browser):'}</p>
            <input
              autoFocus
              value={runInput}
              onChange={(e) => setRunInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleRunNewTask(); if (e.key === 'Escape') setRunTaskOpen(false); }}
              className={`w-full px-2.5 py-1.5 border outline-none text-xs select-text ${isDarkModern ? 'bg-[#1F1F24] border-white/20 text-white' : 'bg-white border-slate-400 text-black'}`}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRunTaskOpen(false)} className="px-3 py-1 border border-slate-400 cursor-pointer">{isFa ? 'انصراف' : 'Cancel'}</button>
              <button type="button" onClick={handleRunNewTask} className="px-3 py-1 bg-[#0067C0] text-white font-semibold cursor-pointer">OK</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // =========================================================================
  // 1. WINDOWS 1.0 / 3.1 — AUTHENTIC TASK LIST DIALOG
  // =========================================================================
  if (isLegacyTaskList) {
    return (
      <div data-testid="taskmgr-legacy-list" className="flex flex-col h-full p-3 bg-[#C0C0C0] text-black text-xs select-none font-mono gap-2.5">
        <div className="font-bold border-b border-black pb-1">
          {era === '1.0' ? 'Windows 1.0 Task List' : 'Task List — Program Manager'}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto bg-white border-2 border-black p-1 space-y-0.5">
          {windows.length === 0 ? (
            <div className="p-2 text-neutral-600">Program Manager</div>
          ) : (
            windows.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedId(w.id)}
                onDoubleClick={() => handleSwitchTo(processes.find((p) => p.windowId === w.id) ?? null)}
                className={`w-full text-left px-2 py-1 cursor-pointer ${selectedId === w.id ? 'bg-[#000080] text-white' : 'hover:bg-neutral-200'}`}
              >
                {w.title}
              </button>
            ))
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button type="button" onClick={() => handleSwitchTo(selectedProc)} className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-black border-r-black cursor-pointer font-bold">Switch To</button>
          <button type="button" onClick={() => handleEndTask(selectedProc)} className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-black border-r-black cursor-pointer">End Task</button>
          <button type="button" onClick={() => onClose?.()} className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-black border-r-black cursor-pointer">Cancel</button>
          <button type="button" onClick={handleCascadeWindows} className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-black border-r-black cursor-pointer">Cascade</button>
          <button type="button" onClick={handleTileWindows} className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-black border-r-black cursor-pointer">Tile</button>
          <button type="button" onClick={() => setRunTaskOpen(true)} className="px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-black border-r-black cursor-pointer">Run...</button>
        </div>
        {overlays}
      </div>
    );
  }

  // =========================================================================
  // 2. WINDOWS 95 / 98 SE — AUTHENTIC CLOSE PROGRAM DIALOG
  // =========================================================================
  if (isWin9x) {
    const closeRows: ProcessEntry[] = [
      ...processes.filter((p) => p.category === 'app'),
      { id: 'sys-explorer', name: 'Explorer', imageName: 'explorer.exe', pid: 4120, category: 'windows', status: 'Running', cpu: 1, memMb: 3.2, diskMbps: 0, netMbps: 0, gpuPct: 0, user: 'User', description: 'Shell', critical: 'explorer' },
      { id: 'sys-systray', name: 'Systray', imageName: 'systray.exe', pid: 1012, category: 'windows', status: 'Running', cpu: 0, memMb: 1.1, diskMbps: 0, netMbps: 0, gpuPct: 0, user: 'User', description: 'Tray' },
      { id: 'sys-csrss', name: 'Kernel32 / Core Runtime', imageName: 'csrss.exe', pid: 520, category: 'windows', status: 'Running', cpu: 0, memMb: 2.0, diskMbps: 0, netMbps: 0, gpuPct: 0, user: 'SYSTEM', description: 'Critical', critical: 'csrss' },
    ];
    const activeRow = closeRows.find((r) => r.id === selectedId) ?? closeRows[0] ?? null;

    return (
      <div data-testid="taskmgr-win9x-close" className="flex flex-col h-full p-3 bg-[#C0C0C0] text-black text-xs select-none gap-2.5" style={{ fontFamily: 'Tahoma, sans-serif' }}>
        <div className="flex-1 min-h-0 overflow-y-auto bg-white border-2 border-t-[#808080] border-l-[#808080] border-b-white border-r-white p-1 space-y-0.5">
          {closeRows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelectedId(row.id)}
              onDoubleClick={() => handleSwitchTo(row)}
              className={`w-full text-left px-2 py-1 flex items-center justify-between cursor-pointer ${
                activeRow?.id === row.id ? 'bg-[#000080] text-white' : 'hover:bg-[#E0E0E0]'
              }`}
            >
              <span className="truncate">{row.name}</span>
              <span className="text-[10px] opacity-70">{row.status}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFreezeTrail(freezeTrail === 1 ? 0 : 1)}
            className={`px-2 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-[#404040] border-r-[#404040] cursor-pointer text-[11px] ${freezeTrail === 1 ? 'font-bold text-[#800000]' : ''}`}
          >
            {freezeTrail === 1 ? 'Freeze Trail: ON' : 'Freeze Trail'}
          </button>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => handleEndTask(activeRow)} className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-[#404040] border-r-[#404040] cursor-pointer font-semibold">End Task</button>
            <button type="button" onClick={() => useSystem.getState().setShutDownOpen(true)} className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-[#404040] border-r-[#404040] cursor-pointer">Shut Down</button>
            <button type="button" onClick={() => onClose?.()} className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-b-[#404040] border-r-[#404040] cursor-pointer">Cancel</button>
          </div>
        </div>
        <p className="text-[10.5px] leading-snug text-neutral-800 border-t border-[#808080] pt-1.5">
          WARNING: Pressing CTRL+ALT+DEL again will restart your computer. You will lose unsaved information in all programs that are running.
        </p>
        {overlays}
      </div>
    );
  }

  // =========================================================================
  // 3. WINDOWS XP / VISTA / 7 — CLASSIC 5-TAB + GREEN-ON-BLACK OSCILLOSCOPE
  // =========================================================================
  if (isXpVista7) {
    const xpTabs: Array<{ id: ProcTab; label: string }> = [
      { id: 'applications', label: 'Applications' },
      { id: 'processes', label: 'Processes' },
      { id: 'services', label: 'Services' },
      { id: 'performance', label: 'Performance' },
      { id: 'networking', label: 'Networking' },
    ];
    const activeTab: ProcTab = xpTabs.some((t) => t.id === tab) ? tab : 'processes';
    const isAero = era === 'vista' || era === '7';

    return (
      <div
        data-testid={`taskmgr-${era}`}
        className={`flex flex-col h-full text-[11px] select-none ${isAero ? 'bg-[#F0F4F8] text-slate-900' : 'bg-[#ECE9D8] text-black'}`}
        style={{ fontFamily: isAero ? '"Segoe UI", sans-serif' : 'Tahoma, sans-serif' }}
      >
        <div className={`flex items-center gap-0.5 px-2 pt-1.5 border-b ${isAero ? 'bg-[#DFE8F2] border-[#99B0CC]' : 'bg-[#ECE9D8] border-[#ACA899]'}`}>
          {xpTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 border border-b-0 rounded-t-sm cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white font-semibold border-[#ACA899] -mb-px pb-1.5 border-t-2 border-t-[#E68B2C]'
                  : 'bg-black/5 border-transparent hover:bg-white/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 flex flex-col p-2.5 gap-2 overflow-hidden">
          {activeTab === 'applications' && (
            <>
              <div className="flex-1 min-h-0 overflow-auto bg-white border border-[#7F9DB9]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#ECE9D8] border-b border-[#ACA899] sticky top-0">
                    <tr><th className="p-1.5">Task</th><th className="p-1.5">Status</th></tr>
                  </thead>
                  <tbody>
                    {processes.filter((p) => p.category === 'app').map((p) => (
                      <tr key={p.id} onClick={() => setSelectedId(p.id)} onDoubleClick={() => handleSwitchTo(p)} className={`cursor-pointer ${selectedProc?.id === p.id ? 'bg-[#316AC5] text-white' : 'hover:bg-blue-50'}`}>
                        <td className="p-1.5 flex items-center gap-2">{p.appId && <EraIcon kind={APP_META[p.appId]?.icon ?? 'notepad'} size={14} />}<span className="truncate">{p.name}</span></td>
                        <td className="p-1.5">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={() => handleEndTask(selectedProc)} className="px-3 py-1 border border-[#7F9DB9] bg-white hover:bg-sky-50 cursor-pointer">End Task</button>
                <button type="button" onClick={() => handleSwitchTo(selectedProc)} className="px-3 py-1 border border-[#7F9DB9] bg-white hover:bg-sky-50 cursor-pointer">Switch To</button>
                <button type="button" onClick={() => setRunTaskOpen(true)} className="px-3 py-1 border border-[#7F9DB9] bg-white hover:bg-sky-50 cursor-pointer">New Task...</button>
              </div>
            </>
          )}

          {activeTab === 'processes' && (
            <>
              <div className="flex-1 min-h-0 overflow-auto bg-white border border-[#7F9DB9]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#ECE9D8] border-b border-[#ACA899] sticky top-0">
                    <tr><th className="p-1">Image Name</th><th className="p-1">User Name</th><th className="p-1 text-right">CPU</th><th className="p-1 text-right">Mem Usage</th></tr>
                  </thead>
                  <tbody>
                    {processes.map((p) => (
                      <tr key={p.id} onClick={() => setSelectedId(p.id)} className={`cursor-pointer border-b border-neutral-100 ${selectedProc?.id === p.id ? 'bg-[#316AC5] text-white' : 'hover:bg-blue-50'}`}>
                        <td className="p-1 font-mono">{p.imageName}</td>
                        <td className="p-1">{p.user}</td>
                        <td className="p-1 text-right font-mono">{Math.round(p.cpu)}</td>
                        <td className="p-1 text-right font-mono">{Math.round(p.memMb * 1024).toLocaleString()} K</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => setFreezeTrail(freezeTrail === 1 ? 0 : 1)} className="px-2.5 py-1 border border-[#7F9DB9] bg-white hover:bg-sky-50 cursor-pointer">
                  {freezeTrail === 1 ? 'Freeze Trail: ON' : 'Freeze Trail'}
                </button>
                <button type="button" onClick={() => handleEndTask(selectedProc)} className="px-3 py-1 border border-[#7F9DB9] bg-white hover:bg-rose-50 font-semibold cursor-pointer">
                  End Process
                </button>
              </div>
            </>
          )}

          {activeTab === 'services' && (
            <div className="flex-1 min-h-0 overflow-auto bg-white border border-[#7F9DB9]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#ECE9D8] border-b border-[#ACA899] sticky top-0">
                  <tr><th className="p-1">Name</th><th className="p-1">PID</th><th className="p-1">Description</th><th className="p-1">Status</th></tr>
                </thead>
                <tbody>
                  {SERVICES_LIST.map((s) => (
                    <tr key={s.name} className="border-b border-neutral-100">
                      <td className="p-1 font-mono">{s.name}</td>
                      <td className="p-1 font-mono">{s.pid || ''}</td>
                      <td className="p-1">{s.desc}</td>
                      <td className="p-1">{s.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] gap-2.5">
                <div className="bg-black border border-[#404040] p-2 flex flex-col items-center justify-end gap-1 h-32">
                  <div className="w-full flex items-end justify-center gap-1 flex-1">
                    <div className="w-4 bg-[#00FF00] transition-all" style={{ height: `${Math.max(4, curCpu)}%` }} />
                    <div className="w-4 bg-[#DC2626] transition-all" style={{ height: `${Math.max(2, Math.round(curCpu * 0.25))}%` }} />
                  </div>
                  <span className="font-mono text-[#00FF00] font-bold">{curCpu}%</span>
                </div>
                <div className="h-32">
                  <MetricCanvasChart data={cpuSeries} dataSecondary={kernelSeries} mode="oscilloscope" color="rgba(0,255,0,1)" fillColor="black" height={128} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] gap-2.5">
                <div className="bg-black border border-[#404040] p-2 flex flex-col items-center justify-end gap-1 h-28">
                  <div className="w-8 bg-[#00FF00] transition-all" style={{ height: `${Math.max(8, curMem)}%` }} />
                  <span className="font-mono text-[#00FF00] font-bold">{Math.round((curMem / 100) * spec.ramMb)} MB</span>
                </div>
                <div className="h-28">
                  <MetricCanvasChart data={memSeries} mode="oscilloscope" color="rgba(0,255,0,1)" fillColor="black" height={112} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono bg-white border border-[#7F9DB9] p-2">
                <div>Handles: {1420 + windows.length * 145}</div>
                <div>Total RAM: {(spec.ramMb * 1024).toLocaleString()} K</div>
                <div>Threads: {280 + windows.length * 18}</div>
                <div>Available: {Math.round(((100 - curMem) / 100) * spec.ramMb * 1024).toLocaleString()} K</div>
                <div>Processes: {processes.length}</div>
                <div>Up Time: {formatUptime(uptimeSec)}</div>
              </div>
            </div>
          )}

          {activeTab === 'networking' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2">
              <div className="h-36">
                <MetricCanvasChart data={netSeries} mode="oscilloscope" color="rgba(0,255,0,1)" fillColor="black" height={144} maxValue={40} />
              </div>
              <div className="bg-white border border-[#7F9DB9] p-2 text-[11px] flex justify-between">
                <span>{spec.netName}</span>
                <span className="font-mono">{settings.airplaneMode ? 'Disconnected' : `${curNet} Mbps`}</span>
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 px-2.5 py-1 border-t border-[#ACA899] bg-[#ECE9D8] flex items-center justify-between text-[10.5px]">
          <span>Processes: {processes.length}</span>
          <span>CPU Usage: {curCpu}%</span>
          <span>Physical Memory: {curMem}%</span>
        </div>
        {overlays}
      </div>
    );
  }

  // =========================================================================
  // 4. WINDOWS 8 / 10 / 11 — MODERN HEATMAP, 5-METRIC CANVAS, STARTUP SYNC & MICA
  // =========================================================================
  const modernTabs: Array<{ id: ProcTab; label: string }> = [
    { id: 'processes', label: isFa ? 'پردازش‌ها' : 'Processes' },
    { id: 'performance', label: isFa ? 'عملکرد' : 'Performance' },
    { id: 'history', label: isFa ? 'تاریخچه' : 'App history' },
    { id: 'startup', label: isFa ? 'راه‌اندازی' : 'Startup apps' },
    { id: 'users', label: isFa ? 'کاربران' : 'Users' },
    { id: 'details', label: isFa ? 'جزئیات' : 'Details' },
    { id: 'services', label: isFa ? 'سرویس‌ها' : 'Services' },
  ];
  const activeTab: ProcTab = modernTabs.some((t) => t.id === tab) ? tab : 'processes';

  const perfCards: Array<{ id: PerfMetric; label: string; value: string; sub: string; series: number[]; color: string; max: number }> = [
    { id: 'cpu', label: 'CPU', value: `${curCpu}%`, sub: `${(spec.baseGhz * (0.65 + curCpu / 220)).toFixed(2)} GHz`, series: cpuSeries, color: 'rgba(14, 165, 233, 1)', max: 100 },
    { id: 'memory', label: 'Memory', value: `${curMem}%`, sub: `${((curMem / 100) * (spec.ramMb / 1024)).toFixed(1)}/${spec.ramMb / 1024} GB`, series: memSeries, color: 'rgba(139, 92, 246, 1)', max: 100 },
    { id: 'disk', label: 'Disk 0 (C:)', value: `${curDisk}%`, sub: fileCopyOpen ? 'Active copy' : 'SSD', series: diskSeries, color: 'rgba(16, 185, 129, 1)', max: 100 },
    { id: 'wifi', label: 'Wi-Fi', value: settings.airplaneMode ? '0 Kbps' : `${curNet} Mbps`, sub: settings.airplaneMode ? 'Airplane Mode' : 'Connected', series: netSeries, color: 'rgba(245, 158, 11, 1)', max: 40 },
    { id: 'gpu', label: 'GPU 0', value: `${curGpu}%`, sub: '3D Engine', series: gpuSeries, color: 'rgba(236, 72, 153, 1)', max: 100 },
  ];
  const activePerf = perfCards.find((c) => c.id === perfMetric) ?? perfCards[0];

  const surfaceCls = isDarkModern ? 'bg-[#1F1F24] text-slate-100' : isWin11 ? 'bg-[#F3F6FA] text-slate-900' : 'bg-white text-slate-900';
  const cardCls = isDarkModern ? 'bg-[#2B2B30] border-white/10' : 'bg-white border-slate-200';

  const renderMainBody = () => {
    if (isWin8or10 && !moreDetails) {
      return (
        <div className="flex-1 min-h-0 flex flex-col p-3 gap-2">
          <div className="flex-1 min-h-0 overflow-y-auto border border-current/12 divide-y divide-current/8">
            {processes.filter((p) => p.category === 'app').map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full px-3 py-2 flex items-center gap-2.5 text-left cursor-pointer ${selectedProc?.id === p.id ? 'bg-[#0078D4]/20' : 'hover:bg-current/5'}`}
              >
                {p.appId && <EraIcon kind={APP_META[p.appId]?.icon ?? 'notepad'} size={20} />}
                <span className="font-medium truncate">{p.name}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setMoreDetails(true)} className="px-2.5 py-1 border border-current/20 hover:bg-current/10 cursor-pointer">More details</button>
            <button type="button" onClick={() => handleEndTask(selectedProc)} className="px-3 py-1 bg-[#0078D4] text-white font-semibold cursor-pointer">End task</button>
          </div>
        </div>
      );
    }

    if (activeTab === 'processes') {
      return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className={`sticky top-0 z-10 border-b ${isDarkModern ? 'bg-[#25252B] border-white/10' : 'bg-[#F8FAFC] border-slate-200'}`}>
                <tr>
                  <th className="p-2 font-semibold">{isFa ? 'نام' : 'Name'}</th>
                  <th className="p-2 font-semibold">{isFa ? 'وضعیت' : 'Status'}</th>
                  <th className="p-2 font-semibold text-right">CPU<div className="text-[10px] font-bold opacity-80">{curCpu}%</div></th>
                  <th className="p-2 font-semibold text-right">Memory<div className="text-[10px] font-bold opacity-80">{curMem}%</div></th>
                  <th className="p-2 font-semibold text-right hidden sm:table-cell">Disk<div className="text-[10px] font-bold opacity-80">{curDisk}%</div></th>
                  <th className="p-2 font-semibold text-right hidden md:table-cell">Network<div className="text-[10px] font-bold opacity-80">{curNet} Mbps</div></th>
                </tr>
              </thead>
              <tbody>
                {filteredProcesses.map((p) => {
                  const eff = Boolean(p.windowId && efficiencyIds[p.windowId]);
                  const selected = selectedProc?.id === p.id;
                  return (
                    <tr
                      key={p.id}
                      data-taskmgr-row={p.imageName}
                      onClick={() => setSelectedId(p.id)}
                      onDoubleClick={() => handleSwitchTo(p)}
                      className={`border-b cursor-pointer ${isDarkModern ? 'border-white/5' : 'border-slate-100'} ${selected ? 'bg-[#0078D4]/22' : 'hover:bg-current/5'}`}
                    >
                      <td className="px-2 py-1.5 flex items-center gap-2 max-w-[210px]">
                        {p.appId ? <EraIcon kind={APP_META[p.appId]?.icon ?? 'notepad'} size={15} className="shrink-0" /> : <span className="w-3.5 h-3.5 rounded-sm bg-sky-500/25 border border-sky-500/40 shrink-0" />}
                        <span className="truncate font-medium">{p.name}</span>
                        {eff && <span title="Efficiency mode active"><LeafSvg size={12} /></span>}
                      </td>
                      <td className="px-2 py-1.5 opacity-75">{p.status}</td>
                      <td className="px-2 py-1.5 text-right font-mono" style={{ backgroundColor: heatmapBg(p.cpu, 12, isDarkModern) }}>{p.cpu.toFixed(1)}%</td>
                      <td className="px-2 py-1.5 text-right font-mono" style={{ backgroundColor: heatmapBg(p.memMb, 180, isDarkModern) }}>{p.memMb.toFixed(1)} MB</td>
                      <td className="px-2 py-1.5 text-right font-mono hidden sm:table-cell" style={{ backgroundColor: heatmapBg(p.diskMbps, 30, isDarkModern) }}>{p.diskMbps.toFixed(1)} MB/s</td>
                      <td className="px-2 py-1.5 text-right font-mono hidden md:table-cell" style={{ backgroundColor: heatmapBg(p.netMbps, 3, isDarkModern) }}>{p.netMbps.toFixed(1)} Mbps</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {isWin8or10 && (
            <div className={`shrink-0 px-3 py-1.5 border-t flex items-center justify-between ${cardCls}`}>
              <button type="button" onClick={() => setMoreDetails(false)} className="px-2 py-0.5 hover:bg-current/10 cursor-pointer">Fewer details</button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setRunTaskOpen(true)} className="px-2.5 py-1 border border-current/20 hover:bg-current/10 cursor-pointer">Run new task</button>
                <button type="button" data-testid="taskmgr-end-task" onClick={() => handleEndTask(selectedProc)} className="px-3 py-1 bg-[#0078D4] text-white font-semibold cursor-pointer">End task</button>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'performance') {
      return (
        <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[175px_1fr] overflow-hidden">
          <div className={`border-r overflow-y-auto p-1.5 space-y-1 ${isDarkModern ? 'border-white/10' : 'border-slate-200'}`}>
            {perfCards.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPerfMetric(c.id)}
                className={`w-full p-2 text-left flex items-center gap-2 cursor-pointer transition-colors ${isWin11 ? 'rounded-lg' : 'rounded-none'} ${
                  activePerf.id === c.id ? (isDarkModern ? 'bg-white/12' : 'bg-[#0078D4]/15') : 'hover:bg-current/6'
                }`}
              >
                <div className="w-12 h-8 shrink-0 overflow-hidden">
                  <MetricCanvasChart data={c.series} mode="modern" color={c.color} fillColor={isDarkModern ? 'dark' : 'light'} height={32} maxValue={c.max} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold truncate">{c.label}</div>
                  <div className="text-[10px] opacity-75 truncate">{c.value} · {c.sub}</div>
                </div>
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 p-3 flex flex-col gap-2.5 overflow-y-auto">
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-lg font-semibold">{activePerf.label}</div>
              <div className="text-[11px] opacity-75 truncate">
                {activePerf.id === 'cpu' ? spec.cpuName : activePerf.id === 'memory' ? `${spec.ramMb / 1024} GB RAM` : activePerf.id === 'disk' ? spec.diskName : activePerf.id === 'wifi' ? spec.netName : spec.gpuName}
              </div>
            </div>
            <div className="h-44 sm:h-52 shrink-0">
              <MetricCanvasChart data={activePerf.series} mode="modern" color={activePerf.color} fillColor={isDarkModern ? 'dark' : 'light'} height={200} maxValue={activePerf.max} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className={`p-2 border ${isWin11 ? 'rounded-lg' : ''} ${cardCls}`}><div className="opacity-65 text-[10px]">Utilization</div><div className="font-bold text-sm">{activePerf.value}</div></div>
              <div className={`p-2 border ${isWin11 ? 'rounded-lg' : ''} ${cardCls}`}><div className="opacity-65 text-[10px]">Processes</div><div className="font-bold text-sm">{processes.length}</div></div>
              <div className={`p-2 border ${isWin11 ? 'rounded-lg' : ''} ${cardCls}`}><div className="opacity-65 text-[10px]">Up time</div><div className="font-bold text-sm font-mono">{formatUptime(uptimeSec)}</div></div>
              <div className={`p-2 border ${isWin11 ? 'rounded-lg' : ''} ${cardCls}`}><div className="opacity-65 text-[10px]">Spec</div><div className="font-bold text-[11px] truncate">{activePerf.id === 'cpu' ? spec.cores : activePerf.sub}</div></div>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'startup') {
      return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className={`px-3 py-2 border-b flex items-center justify-between text-[11px] ${cardCls}`}>
            <span className="font-semibold">{isFa ? 'برنامه‌های راه‌اندازی (همگام با Settings)' : 'Startup apps (Synced with Settings)'}</span>
            <span className="font-mono">{isFa ? 'آخرین زمان BIOS:' : 'Last BIOS time:'} <b>{biosTime.toFixed(1)}s</b></span>
          </div>
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className={`sticky top-0 border-b ${cardCls}`}>
                <tr><th className="p-2">Name</th><th className="p-2 hidden sm:table-cell">Publisher</th><th className="p-2">Status</th><th className="p-2">Impact</th><th className="p-2 text-right">Action</th></tr>
              </thead>
              <tbody>
                {filteredStartup.map((item) => {
                  const enabled = Boolean(startupMap[item.id]);
                  return (
                    <tr key={item.id} className="border-b border-current/8">
                      <td className="p-2 font-medium">{item.name}</td>
                      <td className="p-2 opacity-70 hidden sm:table-cell">{item.publisher}</td>
                      <td className="p-2">{enabled ? 'Enabled' : 'Disabled'}</td>
                      <td className="p-2">{item.impact}</td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => toggleStartupItem(item.id)}
                          className={`px-2.5 py-0.5 border cursor-pointer text-[10.5px] ${isWin11 ? 'rounded-md' : ''} ${enabled ? 'border-rose-500/40 text-rose-500 hover:bg-rose-500/10' : 'border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'}`}
                        >
                          {enabled ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (activeTab === 'history') {
      return (
        <div className="flex-1 min-h-0 overflow-auto p-3">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead><tr className="border-b border-current/15"><th className="p-2">App</th><th className="p-2 text-right">CPU time</th><th className="p-2 text-right">Network</th></tr></thead>
            <tbody>
              {processes.filter((p) => p.category === 'app' || p.imageName === 'explorer.exe').map((p) => (
                <tr key={p.id} className="border-b border-current/8">
                  <td className="p-2 font-medium">{p.name}</td>
                  <td className="p-2 text-right font-mono">{Math.round(uptimeSec * (0.02 + p.cpu * 0.01))}s</td>
                  <td className="p-2 text-right font-mono">{(p.netMbps * 12.4).toFixed(1)} MB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeTab === 'users') {
      return (
        <div className="flex-1 min-h-0 overflow-auto p-3 space-y-2 text-[11.5px]">
          <div className={`p-3 border flex items-center justify-between ${isWin11 ? 'rounded-xl' : ''} ${cardCls}`}>
            <div>
              <div className="font-semibold">{profile.displayName || 'User'} (Active)</div>
              <div className="text-[10.5px] opacity-65">Console Session 1 · {windows.length} open windows</div>
            </div>
            <div className="font-mono text-right">
              <div>CPU: {curCpu}%</div>
              <div>Mem: {curMem}%</div>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'details') {
      return (
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left border-collapse text-[11px] font-mono">
            <thead className={`sticky top-0 border-b ${cardCls}`}>
              <tr><th className="p-2">Name</th><th className="p-2">PID</th><th className="p-2">Status</th><th className="p-2">User</th><th className="p-2 text-right">Memory</th></tr>
            </thead>
            <tbody>
              {filteredProcesses.map((p) => (
                <tr key={p.id} onClick={() => setSelectedId(p.id)} className={`border-b border-current/8 cursor-pointer ${selectedProc?.id === p.id ? 'bg-[#0078D4]/22' : 'hover:bg-current/5'}`}>
                  <td className="p-1.5 px-2">{p.imageName}</td>
                  <td className="p-1.5 px-2">{p.pid}</td>
                  <td className="p-1.5 px-2">{p.status}</td>
                  <td className="p-1.5 px-2">{p.user}</td>
                  <td className="p-1.5 px-2 text-right">{Math.round(p.memMb * 1024).toLocaleString()} K</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return (
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className={`sticky top-0 border-b ${cardCls}`}>
            <tr><th className="p-2">Name</th><th className="p-2">PID</th><th className="p-2">Description</th><th className="p-2">Status</th></tr>
          </thead>
          <tbody>
            {filteredServices.map((s) => (
              <tr key={s.name} className="border-b border-current/8">
                <td className="p-1.5 px-2 font-mono">{s.name}</td>
                <td className="p-1.5 px-2 font-mono">{s.pid || '-'}</td>
                <td className="p-1.5 px-2">{s.desc}</td>
                <td className="p-1.5 px-2">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  if (isWin11) {
    return (
      <div data-testid="taskmgr-win11" className={`flex h-full text-xs select-none overflow-hidden ${surfaceCls}`} style={{ fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' }}>
        {/* Left Navigation Rail */}
        <aside className={`w-12 sm:w-44 shrink-0 border-r p-1.5 flex flex-col gap-0.5 ${isDarkWin11 ? 'bg-[#18181B] border-white/10' : 'bg-[#EFF4F9] border-black/8'}`}>
          {modernTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                title={t.label}
                className={`relative px-2.5 py-2 rounded-md flex items-center gap-2.5 cursor-pointer text-[11.5px] transition-colors ${
                  active ? 'bg-current/12 font-semibold' : 'opacity-80 hover:opacity-100 hover:bg-current/6'
                }`}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0067C0]" />}
                <NavGlyph id={t.id} />
                <span className="hidden sm:inline truncate">{t.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Fluent 2 Workspace */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className={`shrink-0 px-3 py-2 border-b flex flex-wrap items-center gap-2 ${isDarkWin11 ? 'border-white/10 bg-[#202024]' : 'border-black/8 bg-white/80'}`}>
            <div className="relative flex-1 min-w-[140px] max-w-xs">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-55" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isFa ? 'جستجو در نام، PID یا ناشر...' : 'Type a name, publisher, or PID to search'}
                className={`w-full pl-8 pr-2.5 py-1 rounded-md border text-[11px] outline-none select-text ${isDarkWin11 ? 'bg-[#2B2B30] border-white/15' : 'bg-[#F3F4F6] border-black/10'}`}
              />
            </div>
            <div className="flex items-center gap-1.5 ml-auto text-[11px]">
              <button type="button" onClick={() => setRunTaskOpen(true)} className={`px-2.5 py-1 rounded-md border cursor-pointer ${isDarkWin11 ? 'border-white/15 hover:bg-white/10' : 'border-black/12 hover:bg-black/5'}`}>
                {isFa ? 'اجرای جدید' : 'Run new task'}
              </button>
              <button
                type="button"
                data-testid="taskmgr-efficiency-btn"
                disabled={!selectedProc?.windowId}
                onClick={() => {
                  if (!selectedProc?.windowId) return;
                  setEfficiencyIds((prev) => ({ ...prev, [selectedProc.windowId!]: !prev[selectedProc.windowId!] }));
                  playSnapPop(isMuted);
                }}
                className={`px-2.5 py-1 rounded-md border flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                  selectedProc?.windowId && efficiencyIds[selectedProc.windowId]
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-500 font-semibold'
                    : isDarkWin11 ? 'border-white/15 hover:bg-white/10' : 'border-black/12 hover:bg-black/5'
                }`}
              >
                <LeafSvg size={12} />
                <span>{isFa ? 'بهره‌وری' : 'Efficiency mode'}</span>
              </button>
              <button
                type="button"
                data-testid="taskmgr-end-task"
                disabled={!selectedProc}
                onClick={() => handleEndTask(selectedProc)}
                className="px-3 py-1 rounded-md bg-[#0067C0] hover:bg-[#005BA9] text-white font-semibold cursor-pointer disabled:opacity-40"
              >
                {isFa ? 'پایان' : 'End task'}
              </button>
            </div>
          </div>
          {renderMainBody()}
        </div>
        {overlays}
      </div>
    );
  }

  // Win 8 / Win 10 Ribbon Top Tabs
  return (
    <div data-testid={`taskmgr-${era}`} className={`flex flex-col h-full text-xs select-none overflow-hidden ${surfaceCls}`} style={{ fontFamily: '"Segoe UI", system-ui, sans-serif' }}>
      {(!isWin8or10 || moreDetails) && (
        <div className={`shrink-0 flex items-center gap-0.5 px-2 pt-1 border-b overflow-x-auto ${isDarkModern ? 'bg-[#202020] border-white/10' : 'bg-[#F0F0F0] border-[#D9D9D9]'}`}>
          {modernTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-[11px] border border-b-0 whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? isDarkModern ? 'bg-[#1F1F24] border-white/15 font-semibold -mb-px' : 'bg-white border-[#D9D9D9] font-semibold -mb-px'
                  : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      {renderMainBody()}
      {overlays}
    </div>
  );
};

export const TaskManager: React.FC<AppWindowProps> = () => <WindowsTaskManagerCore />;
