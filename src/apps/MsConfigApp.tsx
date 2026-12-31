/**
 * Phase 5F-2B-Ultra: Real 5-Tab System Configuration Utility (msconfig.exe)
 * - Tabs: General, BOOT.INI / Boot (live Safe Boot flag + timeout), Services (+ Hide Microsoft),
 *   Startup (synced to 'win_sim_startup_v1' + live boot time), Tools (1-click launchers w/ real UAC!).
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { useWindowDragResize } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { logOsEvent } from '../system/osEventLogStore';
import { useSystemSettings } from '../system/systemSettingsStore';
import { requestUacElevation } from '../system/uacStore';
import { openEventViewer } from './EventViewerApp';
import { openXpCascadeSandbox } from './XpCascadeSandboxApp';

export const MSCONFIG_OPEN_EVENT = 'wes:open-msconfig';

export function openMsConfig(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MSCONFIG_OPEN_EVENT));
}

const STARTUP_STORAGE_KEY = 'win_sim_startup_v1';

const STARTUP_ENTRIES = [
  { id: 'sec-notif', name: 'Windows Security Notification', publisher: 'Microsoft Corp.', impactSec: 0.2, defaultOn: true },
  { id: 'edge-auto', name: 'Microsoft Edge / IE Quick Launch', publisher: 'Microsoft Corp.', impactSec: 1.4, defaultOn: true },
  { id: 'onedrive', name: 'OneDrive / Sync Engine', publisher: 'Microsoft Corp.', impactSec: 1.4, defaultOn: true },
  { id: 'winamp-agent', name: 'Winamp Classic Agent', publisher: 'Nullsoft Museum', impactSec: 0.2, defaultOn: false },
  { id: 'spotify-helper', name: 'Audio Helper Service', publisher: 'Third-Party Publisher', impactSec: 0.7, defaultOn: true },
  { id: 'museum-audio', name: 'Museum Audio Synthesizer', publisher: 'Windows Museum · Collector\'s Edition', impactSec: 0.0, defaultOn: true },
];

interface ServiceItem {
  id: string;
  name: string;
  manufacturer: string;
  isMicrosoft: boolean;
  running: boolean;
}

const INITIAL_SERVICES: ServiceItem[] = [
  { id: 'audiosrv', name: 'Windows Audio', manufacturer: 'Microsoft Corporation', isMicrosoft: true, running: true },
  { id: 'themes', name: 'Themes / Desktop Window Manager', manufacturer: 'Microsoft Corporation', isMicrosoft: true, running: true },
  { id: 'mpssvc', name: 'Windows Firewall', manufacturer: 'Microsoft Corporation', isMicrosoft: true, running: true },
  { id: 'spooler', name: 'Print Spooler', manufacturer: 'Microsoft Corporation', isMicrosoft: true, running: true },
  { id: 'wuauserv', name: 'Windows Update', manufacturer: 'Microsoft Corporation', isMicrosoft: true, running: true },
  { id: 'windefend', name: 'Windows Defender Service', manufacturer: 'Microsoft Corporation', isMicrosoft: true, running: true },
  { id: 'museumvfs', name: 'Museum Time-Travel VFS Engine', manufacturer: 'Windows Museum · Collector\'s Edition', isMicrosoft: false, running: true },
  { id: 'winampagent', name: 'Winamp Helper Daemon', manufacturer: 'Nullsoft Museum', isMicrosoft: false, running: false },
];

function loadStartupMap(): Record<string, boolean> {
  const defaults: Record<string, boolean> = {};
  for (const s of STARTUP_ENTRIES) defaults[s.id] = s.defaultOn;
  try {
    const raw = localStorage.getItem(STARTUP_STORAGE_KEY);
    if (raw) return { ...defaults, ...(JSON.parse(raw) as Record<string, boolean>) };
  } catch {
    /* ignore */
  }
  return defaults;
}

export const MsConfigApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const openApp = useWindowManager((s) => s.open);
  const lang = useRealismStore((s) => s.lang);
  const { settings, update } = useSystemSettings();
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const win = useWindowDragResize({
    open,
    defaultWidth: 580,
    defaultHeight: 450,
    minWidth: 380,
    minHeight: 300,
  });
  const [tab, setTab] = useState<'general' | 'boot' | 'services' | 'startup' | 'tools'>('general');
  const [startupMode, setStartupMode] = useState<'normal' | 'diagnostic' | 'selective'>('normal');
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [hideMs, setHideMs] = useState(false);
  const [startupMap, setStartupMap] = useState<Record<string, boolean>>(() => loadStartupMap());
  const [selectedTool, setSelectedTool] = useState('uac');

  useEffect(() => {
    const onOpen = () => {
      setStartupMap(loadStartupMap());
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(MSCONFIG_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(MSCONFIG_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  const bootTimeSec = useMemo(() => {
    let total = 2.1;
    for (const s of STARTUP_ENTRIES) {
      if (startupMap[s.id]) total += s.impactSec;
    }
    return total;
  }, [startupMap]);

  if (!open || typeof document === 'undefined') return null;

  const isXp = era === 'xp';
  const visibleServices = hideMs ? services.filter((s) => !s.isMicrosoft) : services;

  const toggleService = (id: string) => {
    setServices((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextRunning = !s.running;
        logOsEvent({
          log: 'System',
          level: 'Information',
          eventId: 7036,
          source: 'Service Control Manager',
          message: `The ${s.name} service entered the ${nextRunning ? 'running' : 'stopped'} state.`,
          era,
        });
        return { ...s, running: nextRunning };
      }),
    );
  };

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
  };

  const TOOLS = [
    {
      id: 'uac',
      name: 'Change UAC Settings',
      desc: 'Open User Accounts to adjust UAC notification slider.',
      run: () => openApp('controlpanel', { initialTab: 'users' }, { w: 880, h: 580 }),
    },
    {
      id: 'eventvwr',
      name: 'Event Viewer',
      desc: 'Inspect live Application, Security & System logs.',
      run: () => openEventViewer(),
    },
    {
      id: 'regedit',
      name: 'Registry Editor',
      desc: 'Launch regedit.exe (triggers UAC on Vista/7).',
      run: () => openApp('regedit'),
    },
    {
      id: 'cmd',
      name: 'Command Prompt',
      desc: 'Open live Windows command interpreter.',
      run: () => openApp('terminal'),
    },
    {
      id: 'winver',
      name: 'About Windows',
      desc: 'Show OS build and version information.',
      run: () => useRealismStore.getState().setWinverOpen(true),
    },
    {
      id: 'cascade',
      name: 'XP Error Trail Cascade (Dr. Watson)',
      desc: 'Interactive nostalgic 2001 error cascade sandbox.',
      run: () => openXpCascadeSandbox(),
    },
  ];

  const handleLaunchTool = () => {
    const tool = TOOLS.find((t) => t.id === selectedTool);
    if (!tool) return;
    if ((era === 'vista' || era === '7') && tool.id === 'cmd') {
      requestUacElevation({
        appName: 'Command Prompt (Admin)',
        appId: 'terminal',
        publisher: 'Microsoft Windows',
        verified: true,
        commandLine: 'C:\\Windows\\System32\\cmd.exe',
        onAllow: tool.run,
      });
      return;
    }
    tool.run();
  };

  const modal = (
    <div
      data-testid="msconfig-modal"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      style={{
        ...win.windowStyle,
        height: 'auto',
        maxHeight: 'calc(100dvh - 110px)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, "Segoe UI", sans-serif',
      }}
      className={`rounded-t-lg overflow-hidden shadow-2xl border-2 text-xs select-none flex flex-col ${
        isXp ? 'border-[#0054E3] bg-[#ECE9D8] text-black' : 'rounded-lg border-white/75 bg-[#F0F4F8] text-slate-900'
      }`}
    >
      <div
        onPointerDown={win.startDrag}
        className="h-8 px-3 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{
            background: isXp
              ? 'linear-gradient(180deg, #0997FF 0%, #0053EE 45%, #003DD7 100%)'
              : era === 'vista'
                ? 'linear-gradient(180deg, #0F5C52 0%, #07332D 100%)'
                : 'linear-gradient(180deg, #38BDF8 0%, #0284C7 60%, #0369A1 100%)',
          }}
        >
          <span>System Configuration (msconfig.exe)</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="w-6 h-5 rounded-sm bg-rose-600/90 hover:bg-rose-500 text-white font-bold cursor-pointer flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* 5 Tabs */}
        <div className="px-3 pt-2.5 flex flex-wrap gap-0.5 border-b border-slate-400/70">
          {(
            [
              ['general', 'General'],
              ['boot', isXp ? 'BOOT.INI' : 'Boot'],
              ['services', 'Services'],
              ['startup', 'Startup'],
              ['tools', 'Tools'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-testid={`msconfig-tab-${id}`}
              onClick={() => setTab(id)}
              className={`px-3 py-1 rounded-t text-[11px] font-semibold cursor-pointer ${
                tab === id
                  ? 'bg-white border border-b-0 border-slate-400 -mb-px text-black'
                  : 'bg-black/5 hover:bg-black/10 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-4 bg-white min-h-[300px] max-h-[60vh] overflow-y-auto space-y-3">
          {tab === 'general' && (
            <div className="space-y-3">
              <fieldset className="p-3 rounded border border-slate-300 space-y-2">
                <legend className="px-1.5 font-bold text-[#003399]">Startup selection</legend>
                {(
                  [
                    ['normal', 'Normal startup', 'Load all device drivers and services'],
                    ['diagnostic', 'Diagnostic startup', 'Load basic devices and services only'],
                    ['selective', 'Selective startup', 'Choose startup services and items manually'],
                  ] as const
                ).map(([id, title, sub]) => (
                  <label key={id} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="msconfig-mode"
                      checked={startupMode === id}
                      onChange={() => setStartupMode(id)}
                    />
                    <div>
                      <div className="font-semibold">{title}</div>
                      <div className="text-[10.5px] text-slate-500">{sub}</div>
                    </div>
                  </label>
                ))}
              </fieldset>
            </div>
          )}

          {tab === 'boot' && (
            <div className="space-y-3">
              <pre className="p-2.5 rounded border border-slate-300 bg-slate-100 font-mono text-[10.5px] text-slate-800 whitespace-pre-wrap">
                {isXp
                  ? `[boot loader]\ntimeout=${settings.xpBootTimeoutSec}\ndefault=multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS\n[operating systems]\nmulti(0)disk(0)rdisk(0)partition(1)\\WINDOWS="Microsoft Windows XP Professional" /noexecute=optin /fastdetect${settings.xpBootSafeModeNext ? ' /safeboot:minimal' : ''}`
                  : `Windows Boot Manager\n--------------------\ntimeout         ${settings.xpBootTimeoutSec}\nWindows Boot Loader\n-------------------\ndescription     ${era === 'vista' ? 'Windows Vista Ultimate' : 'Windows 7 Ultimate'}\nsafeboot        ${settings.xpBootSafeModeNext ? 'Minimal' : 'Off'}`}
              </pre>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="msconfig-safemode-check"
                  checked={settings.xpBootSafeModeNext}
                  onChange={(e) => update({ xpBootSafeModeNext: e.target.checked })}
                />
                <span>Safe boot (Minimal — next boot launches in Safe Mode)</span>
              </label>
              <label className="flex items-center gap-2">
                <span>Timeout:</span>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={settings.xpBootTimeoutSec}
                  onChange={(e) => update({ xpBootTimeoutSec: Math.max(3, Math.min(30, Number(e.target.value) || 15)) })}
                  className="w-16 px-1.5 py-0.5 border border-slate-400 rounded font-mono select-text"
                />
                <span>seconds</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  if (settings.xpBootSafeModeNext && era === 'xp') {
                    window.dispatchEvent(new CustomEvent('wes:xp-safe-mode', { detail: true }));
                  }
                  setOpen(false);
                }}
                className="px-3 py-1 rounded border border-sky-700 bg-sky-50 hover:bg-sky-100 font-semibold cursor-pointer"
              >
                Apply &amp; Preview Boot Mode Now
              </button>
            </div>
          )}

          {tab === 'services' && (
            <div className="space-y-2.5">
              <div className="border border-slate-300 rounded overflow-hidden">
                <table className="w-full text-[11px] border-collapse">
                  <thead className="bg-slate-100 border-b border-slate-300">
                    <tr>
                      <th className="py-1 px-2 text-start">Service</th>
                      <th className="py-1 px-2 text-start">Manufacturer</th>
                      <th className="py-1 px-2 text-start">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleServices.map((s) => (
                      <tr key={s.id} className="border-b border-slate-100">
                        <td className="py-1 px-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={s.running} onChange={() => toggleService(s.id)} />
                            <span>{s.name}</span>
                          </label>
                        </td>
                        <td className="py-1 px-2 text-slate-600">{s.manufacturer}</td>
                        <td className={`py-1 px-2 font-semibold ${s.running ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {s.running ? 'Running' : 'Stopped'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="msconfig-hide-ms-check"
                  checked={hideMs}
                  onChange={(e) => setHideMs(e.target.checked)}
                />
                <span>Hide all Microsoft services</span>
              </label>
            </div>
          )}

          {tab === 'startup' && (
            <div className="space-y-2.5">
              <div className="px-3 py-1.5 rounded bg-sky-50 border border-sky-200 flex items-center justify-between">
                <span className="font-semibold text-sky-900">Estimated Last BIOS / Boot Time:</span>
                <span className="font-mono font-bold text-sky-700">{bootTimeSec.toFixed(1)}s</span>
              </div>
              <div className="border border-slate-300 rounded divide-y divide-slate-100">
                {STARTUP_ENTRIES.map((st) => (
                  <label key={st.id} className="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={Boolean(startupMap[st.id])} onChange={() => toggleStartupItem(st.id)} />
                      <span>
                        <div className="font-semibold">{st.name}</div>
                        <div className="text-[10px] text-slate-500">{st.publisher}</div>
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">+{st.impactSec.toFixed(1)}s</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {tab === 'tools' && (
            <div className="space-y-2.5">
              <div className="border border-slate-300 rounded divide-y divide-slate-100">
                {TOOLS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTool(t.id)}
                    onDoubleClick={() => {
                      setSelectedTool(t.id);
                      t.run();
                    }}
                    className={`w-full px-3 py-2 text-start cursor-pointer ${
                      selectedTool === t.id ? 'bg-[#316AC5] text-white' : 'hover:bg-sky-50'
                    }`}
                  >
                    <div className="font-bold">{t.name}</div>
                    <div className={`text-[10px] ${selectedTool === t.id ? 'text-white/90' : 'text-slate-500'}`}>{t.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  data-testid="msconfig-launch-tool-btn"
                  onClick={handleLaunchTool}
                  className="px-4 py-1 rounded border border-[#003C74] bg-gradient-to-b from-white to-slate-200 font-bold cursor-pointer hover:brightness-95"
                >
                  Launch
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`px-4 py-2 border-t flex justify-end gap-2 ${isXp ? 'bg-[#ECE9D8] border-[#ACA899]' : 'bg-slate-100 border-slate-300'}`}>
          <button
            type="button"
            onClick={() => {
              emitOsNotification({
                title: 'System Configuration',
                body: `Boot timeout ${settings.xpBootTimeoutSec}s, Safe boot ${settings.xpBootSafeModeNext ? 'ON' : 'OFF'}.`,
                appName: 'msconfig.exe',
                iconKind: 'system',
              });
              setOpen(false);
            }}
            className="px-4 py-1 rounded-[3px] border border-[#003C74] bg-gradient-to-b from-white to-slate-200 font-bold cursor-pointer"
          >
            OK
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-1 rounded-[3px] border border-slate-400 bg-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
    </div>
  );

  return createPortal(modal, document.body);
};
