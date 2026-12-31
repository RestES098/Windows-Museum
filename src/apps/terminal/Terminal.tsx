/**
 * Phase 5B-2: Ground-Up 9-Era Terminal Ecosystem
 * - Win 1.0/3.1: MS-DOS Prompt (pitch black, #AAAAAA, blinking underscore)
 * - Win 95/98 SE: MS-DOS Prompt with classic #C0C0C0 beveled toolbar (Font, Copy, Paste, Help)
 * - Win XP: Command Prompt (cmd.exe 5.1.2600)
 * - Win Vista/7: CMD <-> Iconic Navy Blue Windows PowerShell 2.0 (#012456)
 * - Win 8/8.1: Razor-flat 0px CMD <-> PowerShell 4.0
 * - Win 10: Acrylic Console with Profile & Theme switcher
 * - Win 11: Flagship Fluent 2 Mica Tabbed Windows Terminal (up to 5 live tabs, Profile menu,
 *           real Horizontal/Vertical Split Panes, 5 Color Schemes, font size & Acrylic settings)
 * - Full AbortController cleanup on Ctrl+C / tab close / window close (zero leaked timers).
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSystem } from '../../kernel/system';
import type { AppId } from '../../kernel/types';
import { VFS_IDS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { useViewport } from '../../system/viewportEngine';
import {
  TERMINAL_COLOR_SCHEMES,
  autocompleteTerminalInput,
  createInitialSession,
  executeTerminalLine,
  getEraBanner,
  getEraPrompt,
  runBatchScript,
  type TerminalOutputLine,
  type TerminalProfileId,
  type TerminalSessionState,
} from '../../system/terminalEngine';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

interface PaneModel {
  id: string;
  profile: TerminalProfileId;
  session: TerminalSessionState;
  lines: TerminalOutputLine[];
  bg: string;
  fg: string;
  title: string;
  running: boolean;
  matrixActive: boolean;
}

interface TabModel {
  id: string;
  panes: PaneModel[];
  splitDir: null | 'vertical' | 'horizontal';
  activePaneId: string;
}

interface TermPrefs {
  schemeId: string;
  fontSize: number;
  acrylic: boolean;
}

const PREFS_KEY = 'win_sim_term_prefs_v1';
const HISTORY_KEY = 'win_sim_term_history_v1';

function loadPrefs(): TermPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<TermPrefs>;
      return {
        schemeId: typeof p.schemeId === 'string' ? p.schemeId : 'campbell',
        fontSize: typeof p.fontSize === 'number' ? Math.max(11, Math.min(18, p.fontSize)) : 12,
        acrylic: typeof p.acrylic === 'boolean' ? p.acrylic : true,
      };
    }
  } catch {
    /* ignore */
  }
  return { schemeId: 'campbell', fontSize: 12, acrylic: true };
}

function loadHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(-60) : [];
  } catch {
    return [];
  }
}

let seq = 1;
function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${seq++}`;
}

function defaultColorsFor(profile: TerminalProfileId, schemeBg: string, schemeFg: string): { bg: string; fg: string } {
  if (profile === 'powershell') return { bg: '#012456', fg: '#F1F5F9' };
  if (profile === 'dos') return { bg: '#000000', fg: '#AAAAAA' };
  if (profile === 'museum') return { bg: '#081320', fg: '#E0F2FE' };
  return { bg: schemeBg, fg: schemeFg };
}

const ProfileGlyph: React.FC<{ profile: TerminalProfileId }> = ({ profile }) => {
  if (profile === 'powershell') {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
        <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="#012456" stroke="#60A5FA" strokeWidth="1.2" />
        <path d="M4.5 6l3 2-3 2M8.5 10h3" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (profile === 'dos') {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
        <rect x="1.5" y="2.5" width="13" height="11" fill="#000000" stroke="#AAAAAA" strokeWidth="1.2" />
        <path d="M4 6l2.5 2L4 10M7.5 10h4" stroke="#AAAAAA" strokeWidth="1.3" />
      </svg>
    );
  }
  if (profile === 'museum') {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
        <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="1.2" />
        <path d="M5 8h6M8 5v6" stroke="#7DD3FC" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="11" rx="1" fill="#111111" stroke="#94A3B8" strokeWidth="1.2" />
      <path d="M4.5 6l2.6 2-2.6 2M8 10h3.5" stroke="#E2E8F0" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
};

const PROFILE_LABEL: Record<TerminalProfileId, string> = {
  powershell: 'PowerShell',
  cmd: 'Command Prompt',
  dos: 'MS-DOS',
  museum: 'Museum Shell',
};

const MatrixRain: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const resize = () => {
      const p = canvas.parentElement;
      if (p) {
        canvas.width = Math.max(240, p.clientWidth);
        canvas.height = Math.max(160, p.clientHeight);
      }
    };
    resize();
    const fs = 13;
    const cols = Math.floor(canvas.width / fs);
    const drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -20));
    const glyphs = '01WINDOWS19852026MUSEUMABCDEF';
    const timer = window.setInterval(() => {
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#16C60C';
      ctx.font = `${fs}px monospace`;
      for (let i = 0; i < drops.length; i++) {
        ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * fs, drops[i] * fs);
        if (drops[i] * fs > canvas.height && Math.random() > 0.96) drops[i] = 0;
        drops[i] += 1;
      }
    }, 45);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div onClick={onExit} className="relative w-full h-full bg-black cursor-pointer overflow-hidden" data-testid="terminal-matrix-canvas">
      <canvas ref={ref} className="block w-full h-full" />
      <div className="absolute top-2 end-2 px-2 py-0.5 bg-black/80 text-emerald-400 border border-emerald-500/40 font-mono text-[10px]">
        MATRIX RAIN — Ctrl+C or Click to exit
      </div>
    </div>
  );
};

export const Terminal: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const era = useSystem((s) => s.era);
  const triggerBSOD = useSystem((s) => s.triggerBSOD);
  const setShellRestarting = useRealismStore((s) => s.setShellRestarting);
  const closeWin = useWindowManager((s) => s.close);
  const openWin = useWindowManager((s) => s.open);
  const setTitle = useWindowManager((s) => s.setTitle);

  const [prefs, setPrefs] = useState<TermPrefs>(() => loadPrefs());
  const scheme = TERMINAL_COLOR_SCHEMES.find((s) => s.id === prefs.schemeId) ?? TERMINAL_COLOR_SCHEMES[0];

  const defaultProfile: TerminalProfileId =
    props.initialProfile === 'powershell' ||
    props.initialProfile === 'cmd' ||
    props.initialProfile === 'dos' ||
    props.initialProfile === 'museum'
      ? props.initialProfile
      : era === '1.0' || era === '3.1' || era === '95'
        ? 'dos'
        : era === '11'
          ? 'powershell'
          : 'cmd';

  const makePane = useCallback(
    (profile: TerminalProfileId): PaneModel => {
      const colors = defaultColorsFor(profile, scheme.bg, scheme.fg);
      const banner = getEraBanner(era, profile).map((text) => ({ id: nextId('ln'), text }));
      return {
        id: nextId('pane'),
        profile,
        session: createInitialSession(VFS_IDS.rootC),
        lines: banner,
        bg: colors.bg,
        fg: colors.fg,
        title: PROFILE_LABEL[profile],
        running: false,
        matrixActive: false,
      };
    },
    [era, scheme.bg, scheme.fg],
  );

  const [tabs, setTabs] = useState<TabModel[]>(() => {
    const p = makePane(defaultProfile);
    return [{ id: nextId('tab'), panes: [p], splitDir: null, activePaneId: p.id }];
  });
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id ?? '');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<string[]>(() => loadHistory());
  const [histCursor, setHistCursor] = useState<number>(-1);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [gearOpen, setGearOpen] = useState(false);
  const [dosFont, setDosFont] = useState<'auto' | '8x12' | '10x18'>('auto');

  const abortersRef = useRef<Record<string, AbortController>>({});
  const pauseResolversRef = useRef<Record<string, () => void>>({});
  const autoRanScriptRef = useRef(false);
  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;

  const isWin11 = era === '11';
  const isWin10 = era === '10';
  const isWin9x = era === '95';
  const isPsCapable = era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11';

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const activePane = activeTab?.panes.find((p) => p.id === activeTab.activePaneId) ?? activeTab?.panes[0];
  const vp = useViewport();

  const updatePrefs = (patch: Partial<TermPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    return () => {
      Object.values(abortersRef.current).forEach((ac) => ac.abort());
      abortersRef.current = {};
      Object.values(pauseResolversRef.current).forEach((fn) => fn());
      pauseResolversRef.current = {};
    };
  }, []);

  useEffect(() => {
    const label =
      era === '11'
        ? `${activePane?.title ?? 'Windows Terminal'} - Windows Terminal`
        : era === '1.0' || era === '3.1' || era === '95'
          ? 'MS-DOS Prompt'
          : activePane?.profile === 'powershell'
            ? 'Windows PowerShell'
            : 'Command Prompt';
    setTitle(windowId, label);
  }, [era, activePane?.title, activePane?.profile, windowId, setTitle]);

  const mutatePane = useCallback((paneId: string, updater: (p: PaneModel) => PaneModel) => {
    setTabs((prev) =>
      prev.map((t) => ({
        ...t,
        panes: t.panes.map((p) => (p.id === paneId ? updater(p) : p)),
      })),
    );
  }, []);

  const appendLines = useCallback(
    (paneId: string, items: Array<string | Omit<TerminalOutputLine, 'id'>>) => {
      mutatePane(paneId, (p) => ({
        ...p,
        lines: [
          ...p.lines.slice(-400),
          ...items.map((it) =>
            typeof it === 'string'
              ? { id: nextId('ln'), text: it }
              : { id: nextId('ln'), ...it },
          ),
        ],
      }));
      window.setTimeout(() => {
        const el = scrollRefs.current[paneId];
        if (el) el.scrollTop = el.scrollHeight;
      }, 0);
    },
    [mutatePane],
  );

  const runOnPane = useCallback(
    async (paneId: string, commandText: string, asBatchPath?: string) => {
      const targetTab = tabsRef.current.find((t) => t.panes.some((p) => p.id === paneId));
      const pane = targetTab?.panes.find((p) => p.id === paneId);
      if (!pane) return;

      const trimmed = commandText.trim();
      if (!asBatchPath) {
        const promptStr = getEraPrompt(pane.session.cwdId, era, pane.profile, pane.session.promptTemplate);
        appendLines(paneId, [{ text: `${promptStr}${commandText}`, tone: 'accent' }]);
        if (!trimmed) return;
        setHistory((prev) => {
          const next = [...prev.filter((h) => h !== trimmed), trimmed].slice(-60);
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
        setHistCursor(-1);
      }

      abortersRef.current[paneId]?.abort();
      const ac = new AbortController();
      abortersRef.current[paneId] = ac;
      mutatePane(paneId, (p) => ({ ...p, running: true }));

      const host = {
        era,
        profile: pane.profile,
        history,
        signal: ac.signal,
        onPrint: (items: Array<string | Omit<TerminalOutputLine, 'id'>>) => appendLines(paneId, items),
        onClear: () => mutatePane(paneId, (p) => ({ ...p, lines: [] })),
        onColor: (bg: string, fg: string) => mutatePane(paneId, (p) => ({ ...p, bg, fg })),
        onTitle: (title: string) => mutatePane(paneId, (p) => ({ ...p, title })),
        onExit: () => {
          void closeWin(windowId);
        },
        onMatrixStart: () => mutatePane(paneId, (p) => ({ ...p, matrixActive: true })),
        onPauseRequest: () =>
          new Promise<void>((resolve) => {
            pauseResolversRef.current[paneId] = resolve;
          }),
        onLaunchApp: (appId: AppId, launchProps?: Record<string, unknown>) => {
          openWin(appId, launchProps);
        },
        onReloadExplorer: () => {
          setShellRestarting(true);
          window.setTimeout(() => setShellRestarting(false), 2000);
        },
        onTriggerBsod: () => triggerBSOD(),
      };

      try {
        if (asBatchPath) {
          appendLines(paneId, [{ text: `Executing batch script: ${asBatchPath}`, tone: 'info' }]);
          await runBatchScript(asBatchPath, pane.session, host);
        } else {
          await executeTerminalLine(trimmed, pane.session, host);
        }
      } finally {
        mutatePane(paneId, (p) => ({ ...p, running: false }));
      }
    },
    [appendLines, closeWin, era, history, mutatePane, openWin, setShellRestarting, triggerBSOD, windowId],
  );

  // Auto-run initialScriptPath or initialCommand if launched from Desktop / Explorer / Notepad!
  useEffect(() => {
    const scriptPath = typeof props.initialScriptPath === 'string' ? props.initialScriptPath : '';
    const initCmd = typeof props.initialCommand === 'string' ? props.initialCommand : '';
    if ((scriptPath || initCmd) && activePane && !autoRanScriptRef.current) {
      autoRanScriptRef.current = true;
      if (scriptPath) void runOnPane(activePane.id, '', scriptPath);
      else void runOnPane(activePane.id, initCmd);
    }
  }, [props.initialScriptPath, props.initialCommand, activePane, runOnPane]);

  useEffect(() => {
    const onOpenTab = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        initialProfile?: TerminalProfileId;
        initialScriptPath?: string;
        initialCommand?: string;
      }>).detail;
      const profile: TerminalProfileId =
        detail?.initialProfile === 'powershell' ||
        detail?.initialProfile === 'cmd' ||
        detail?.initialProfile === 'dos' ||
        detail?.initialProfile === 'museum'
          ? detail.initialProfile
          : defaultProfile;
      const p = makePane(profile);
      const t: TabModel = { id: nextId('tab'), panes: [p], splitDir: null, activePaneId: p.id };
      setTabs((prev) => (prev.length >= 5 ? [...prev.slice(0, 4), t] : [...prev, t]));
      setActiveTabId(t.id);
      window.setTimeout(() => {
        inputRefs.current[p.id]?.focus();
        if (detail?.initialScriptPath) void runOnPane(p.id, '', detail.initialScriptPath);
        else if (detail?.initialCommand) void runOnPane(p.id, detail.initialCommand);
      }, 40);
    };
    window.addEventListener('winsim:terminal-open-tab', onOpenTab);
    return () => window.removeEventListener('winsim:terminal-open-tab', onOpenTab);
  }, [defaultProfile, makePane, runOnPane]);

  const handleAddTab = (profile: TerminalProfileId) => {
    setProfileMenuOpen(false);
    if (tabs.length >= 5) return;
    const p = makePane(profile);
    const t: TabModel = { id: nextId('tab'), panes: [p], splitDir: null, activePaneId: p.id };
    setTabs((prev) => [...prev, t]);
    setActiveTabId(t.id);
    window.setTimeout(() => inputRefs.current[p.id]?.focus(), 20);
  };

  const handleCloseTab = (tabId: string) => {
    const target = tabs.find((t) => t.id === tabId);
    target?.panes.forEach((p) => abortersRef.current[p.id]?.abort());
    if (tabs.length <= 1) {
      void closeWin(windowId);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === tabId);
    const next = tabs.filter((t) => t.id !== tabId);
    setTabs(next);
    if (activeTabId === tabId) {
      setActiveTabId(next[Math.max(0, idx - 1)].id);
    }
  };

  const handleSplitPane = (dir: 'vertical' | 'horizontal') => {
    if (!activeTab || activeTab.panes.length >= 2) return;
    const newPane = makePane(activePane?.profile ?? defaultProfile);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, panes: [...t.panes, newPane], splitDir: dir, activePaneId: newPane.id }
          : t,
      ),
    );
    window.setTimeout(() => inputRefs.current[newPane.id]?.focus(), 20);
  };

  const handleClosePane = (tabId: string, paneId: string) => {
    abortersRef.current[paneId]?.abort();
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId || t.panes.length <= 1) return t;
        const left = t.panes.filter((p) => p.id !== paneId);
        return { ...t, panes: left, splitDir: null, activePaneId: left[0].id };
      }),
    );
  };

  const handleSwitchProfileSingle = (profile: TerminalProfileId) => {
    if (!activePane) return;
    const colors = defaultColorsFor(profile, scheme.bg, scheme.fg);
    mutatePane(activePane.id, (p) => ({
      ...p,
      profile,
      bg: colors.bg,
      fg: colors.fg,
      title: PROFILE_LABEL[profile],
      lines: getEraBanner(era, profile).map((text) => ({ id: nextId('ln'), text })),
    }));
  };

  const toneColor = (tone?: TerminalOutputLine['tone'], fallback = '#CCCCCC') => {
    if (tone === 'error') return '#F87171';
    if (tone === 'warn') return '#FBBF24';
    if (tone === 'success') return '#4ADE80';
    if (tone === 'info') return '#38BDF8';
    if (tone === 'accent') return scheme.prompt;
    return fallback;
  };

  const effectiveFontSize =
    isWin9x && dosFont === '8x12' ? 11 : isWin9x && dosFont === '10x18' ? 15 : prefs.fontSize;

  return (
    <div
      data-testid="terminal-app"
      className="h-full w-full min-h-0 flex flex-col overflow-hidden select-none font-mono"
      style={{
        background: isWin11 && prefs.acrylic ? 'rgba(18, 22, 28, 0.90)' : isWin10 ? 'rgba(12, 14, 18, 0.92)' : '#0C0C0C',
        backdropFilter: isWin11 && prefs.acrylic ? 'blur(16px)' : isWin10 ? 'blur(10px)' : undefined,
        paddingBottom: 'var(--wm-kb-inset, 0px)',
      }}
      onPointerDown={() => {
        if (profileMenuOpen) setProfileMenuOpen(false);
        if (gearOpen) setGearOpen(false);
      }}
    >
      {/* Win 11 Fluent 2 Tab Bar + Profile Menu + Split Pane Controls */}
      {isWin11 && (
        <div className="shrink-0 flex items-center gap-1 px-2 pt-1.5 bg-[#1C1F26]/95 border-b border-white/10 text-[11px] text-slate-200 relative z-20">
          <div className="flex items-center gap-1 min-w-0 overflow-x-auto flex-1">
            {tabs.map((tab) => {
              const first = tab.panes[0];
              const isActive = tab.id === activeTab?.id;
              return (
                <div
                  key={tab.id}
                  onClick={() => setActiveTabId(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-t-lg cursor-pointer shrink-0 max-w-[170px] border border-b-0 ${
                    isActive
                      ? 'bg-[#0C0C0C] border-white/15 text-white font-semibold'
                      : 'bg-transparent border-transparent text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <ProfileGlyph profile={first.profile} />
                  <span className="truncate">{first.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseTab(tab.id);
                    }}
                    className="w-4 h-4 rounded hover:bg-white/15 flex items-center justify-center cursor-pointer"
                    aria-label="Close tab"
                  >
                    <svg width="8" height="8" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
                      <path d="M2 2l6 6M8 2L2 8" />
                    </svg>
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => handleAddTab('powershell')}
              className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0 mb-0.5"
              title="New Tab"
            >
              <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2v8M2 6h8" />
              </svg>
            </button>
            <div className="relative mb-0.5">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="w-6 h-7 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer"
                title="Open Profile"
              >
                <svg width="9" height="9" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6" fill="none">
                  <path d="M2 3.5l3 3 3-3" />
                </svg>
              </button>
              {profileMenuOpen && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute start-0 top-full mt-1 w-48 py-1 rounded-xl bg-[#242832] border border-white/15 shadow-2xl z-40"
                >
                  {(['powershell', 'cmd', 'dos', 'museum'] as const).map((prof) => (
                    <button
                      key={prof}
                      type="button"
                      onClick={() => handleAddTab(prof)}
                      className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-white/10 text-start cursor-pointer"
                    >
                      <ProfileGlyph profile={prof} />
                      <span>{PROFILE_LABEL[prof]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 pb-1 shrink-0 relative">
            <button
              type="button"
              disabled={(activeTab?.panes.length ?? 1) >= 2}
              onClick={() => handleSplitPane('vertical')}
              className="w-7 h-7 rounded-md hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
              title="Split Pane Side-by-Side (Alt+Shift+D)"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                <path d="M8 2.5v11" />
              </svg>
            </button>
            <button
              type="button"
              disabled={(activeTab?.panes.length ?? 1) >= 2}
              onClick={() => handleSplitPane('horizontal')}
              className="w-7 h-7 rounded-md hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
              title="Split Pane Top-Bottom"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                <path d="M2 8h12" />
              </svg>
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setGearOpen((v) => !v)}
              className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer"
              title="Color Schemes & Settings"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
            {gearOpen && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute end-0 top-full mt-1 w-60 p-3 rounded-xl bg-[#242832] border border-white/15 shadow-2xl z-40 space-y-2.5 text-[11px]"
              >
                <div className="font-bold text-white">Terminal Color Scheme</div>
                <select
                  value={prefs.schemeId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    updatePrefs({ schemeId: nextId });
                    const sc = TERMINAL_COLOR_SCHEMES.find((s) => s.id === nextId);
                    if (sc && activePane && activePane.profile === 'cmd') {
                      mutatePane(activePane.id, (p) => ({ ...p, bg: sc.bg, fg: sc.fg }));
                    }
                  }}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-white/20 text-white"
                >
                  {TERMINAL_COLOR_SCHEMES.map((sc) => (
                    <option key={sc.id} value={sc.id}>{sc.name}</option>
                  ))}
                </select>
                <label className="block space-y-1">
                  <span>Font Size: {prefs.fontSize}px</span>
                  <input type="range" min={11} max={18} value={prefs.fontSize} onChange={(e) => updatePrefs({ fontSize: Number(e.target.value) })} className="w-full" />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Acrylic Transparency</span>
                  <input type="checkbox" checked={prefs.acrylic} onChange={(e) => updatePrefs({ acrylic: e.target.checked })} />
                </label>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Win 95 / 98 SE Authentic MS-DOS Toolbar */}
      {isWin9x && (
        <div className="shrink-0 flex flex-wrap items-center gap-1.5 px-2 py-1 bg-[#C0C0C0] text-black text-[11px] border-b border-[#808080]">
          <select
            value={dosFont}
            onChange={(e) => setDosFont(e.target.value as 'auto' | '8x12' | '10x18')}
            className="px-1.5 py-0.5 bg-white border border-[#808080]"
          >
            <option value="auto">Font: Auto</option>
            <option value="8x12">8x12</option>
            <option value="10x18">10x18</option>
          </select>
          <button
            type="button"
            onClick={() => {
              const txt = (activePane?.lines ?? []).map((l) => l.text).join('\n');
              void navigator.clipboard?.writeText(txt);
            }}
            className="px-2 py-0.5 bg-[#C0C0C0] border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            Copy
          </button>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.readText().then((t) => {
                if (activePane && t) setInputs((prev) => ({ ...prev, [activePane.id]: (prev[activePane.id] ?? '') + t }));
              });
            }}
            className="px-2 py-0.5 bg-[#C0C0C0] border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            Paste
          </button>
          <button
            type="button"
            onClick={() => activePane && void runOnPane(activePane.id, 'help')}
            className="ms-auto px-2 py-0.5 bg-[#C0C0C0] border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] cursor-pointer"
          >
            Help
          </button>
        </div>
      )}

      {/* Vista / 7 / 8 / 10 Profile Switcher Strip */}
      {!isWin11 && isPsCapable && (
        <div
          className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 border-b text-[11px] ${
            era === '8' ? 'bg-[#181818] border-white/15 rounded-none' : 'bg-[#1B2430] border-white/10'
          } text-slate-200`}
        >
          {(['cmd', 'powershell', ...(isWin10 ? ['dos'] : [])] as TerminalProfileId[]).map((prof) => {
            const active = activePane?.profile === prof;
            return (
              <button
                key={prof}
                type="button"
                onClick={() => handleSwitchProfileSingle(prof)}
                className={`px-2.5 py-0.5 flex items-center gap-1.5 cursor-pointer ${
                  era === '8' ? 'rounded-none' : 'rounded'
                } ${active ? (prof === 'powershell' ? 'bg-[#012456] text-white font-semibold' : 'bg-white/20 text-white font-semibold') : 'hover:bg-white/10 text-slate-300'}`}
              >
                <ProfileGlyph profile={prof} />
                <span>{prof === 'powershell' ? (era === 'vista' || era === '7' ? 'PowerShell 2.0' : era === '8' ? 'PowerShell 4.0' : 'PowerShell') : PROFILE_LABEL[prof]}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              const txt = (activePane?.lines ?? []).map((l) => l.text).join('\n');
              void navigator.clipboard?.writeText(txt);
            }}
            className="ms-auto px-2 py-0.5 hover:bg-white/10 text-slate-300 rounded cursor-pointer"
          >
            Copy
          </button>
        </div>
      )}

      {/* Win XP Subtle Action Strip */}
      {era === 'xp' && (
        <div className="shrink-0 flex items-center justify-between px-2.5 py-0.5 bg-[#ECE9D8] text-black text-[10.5px] border-b border-[#ACA899]">
          <span>cmd.exe — Windows XP</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const txt = (activePane?.lines ?? []).map((l) => l.text).join('\n');
                void navigator.clipboard?.writeText(txt);
              }}
              className="hover:underline cursor-pointer"
            >
              Copy Output
            </button>
            <button type="button" onClick={() => activePane && void runOnPane(activePane.id, 'help')} className="hover:underline cursor-pointer">
              Quick Help
            </button>
          </div>
        </div>
      )}

      {/* Live Pane Viewport (supports Win 11 Split Pane!) */}
      <div
        className={`flex-1 min-h-0 flex overflow-hidden ${
          activeTab?.splitDir === 'horizontal' ? 'flex-col' : 'flex-row'
        }`}
      >
        {(activeTab?.panes ?? []).map((pane) => {
          const isFocused = pane.id === activeTab?.activePaneId;
          const val = inputs[pane.id] ?? '';
          const prompt = getEraPrompt(pane.session.cwdId, era, pane.profile, pane.session.promptTemplate);
          return (
            <div
              key={pane.id}
              onClick={() => {
                setTabs((prev) =>
                  prev.map((t) => (t.id === activeTab.id ? { ...t, activePaneId: pane.id } : t)),
                );
                inputRefs.current[pane.id]?.focus();
              }}
              className={`flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden ${
                activeTab.panes.length > 1
                  ? isFocused
                    ? 'ring-2 ring-inset ring-sky-500'
                    : 'opacity-90'
                  : ''
              }`}
              style={{
                background: pane.bg,
                color: pane.fg,
                fontSize: effectiveFontSize,
              }}
            >
              {activeTab.panes.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClosePane(activeTab.id, pane.id);
                  }}
                  className="absolute top-1.5 end-2 z-20 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] hover:bg-red-600 cursor-pointer"
                  title="Close pane"
                >
                  ×
                </button>
              )}

              {pane.matrixActive ? (
                <MatrixRain
                  onExit={() => mutatePane(pane.id, (p) => ({ ...p, matrixActive: false }))}
                />
              ) : (
                <div
                  ref={(el) => {
                    scrollRefs.current[pane.id] = el;
                  }}
                  className="flex-1 min-h-0 overflow-y-auto p-3 leading-snug select-text whitespace-pre-wrap break-words"
                  dir="ltr"
                >
                  {pane.lines.map((ln) => (
                    <div key={ln.id} style={{ color: toneColor(ln.tone, pane.fg) }}>
                      {ln.text || ' '}
                    </div>
                  ))}
                  <div className="flex items-center gap-1 pt-0.5">
                    <span className="shrink-0" style={{ color: pane.profile === 'powershell' ? '#FDE047' : pane.fg }}>
                      {prompt}
                    </span>
                    <input
                      ref={(el) => {
                        inputRefs.current[pane.id] = el;
                      }}
                      type="text"
                      value={val}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [pane.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        const pauseDone = pauseResolversRef.current[pane.id];
                        if (pauseDone) {
                          e.preventDefault();
                          delete pauseResolversRef.current[pane.id];
                          pauseDone();
                          return;
                        }
                        if (e.ctrlKey && e.key.toLowerCase() === 'c') {
                          e.preventDefault();
                          if (pane.running) {
                            abortersRef.current[pane.id]?.abort();
                          } else {
                            setInputs((prev) => ({ ...prev, [pane.id]: '' }));
                          }
                          return;
                        }
                        if (e.ctrlKey && e.key.toLowerCase() === 'l') {
                          e.preventDefault();
                          mutatePane(pane.id, (p) => ({ ...p, lines: [] }));
                          return;
                        }
                        if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'd' && isWin11) {
                          e.preventDefault();
                          handleSplitPane('vertical');
                          return;
                        }
                        if (e.key === 'Tab') {
                          e.preventDefault();
                          const hits = autocompleteTerminalInput(val, pane.session.cwdId, era);
                          if (hits.length > 0) {
                            setInputs((prev) => ({ ...prev, [pane.id]: hits[0] }));
                          }
                          return;
                        }
                        if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          if (history.length === 0) return;
                          const nextIdx = histCursor < 0 ? history.length - 1 : Math.max(0, histCursor - 1);
                          setHistCursor(nextIdx);
                          setInputs((prev) => ({ ...prev, [pane.id]: history[nextIdx] }));
                          return;
                        }
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          if (histCursor < 0) return;
                          const nextIdx = histCursor + 1;
                          if (nextIdx >= history.length) {
                            setHistCursor(-1);
                            setInputs((prev) => ({ ...prev, [pane.id]: '' }));
                          } else {
                            setHistCursor(nextIdx);
                            setInputs((prev) => ({ ...prev, [pane.id]: history[nextIdx] }));
                          }
                          return;
                        }
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          setInputs((prev) => ({ ...prev, [pane.id]: '' }));
                          void runOnPane(pane.id, val);
                        }
                      }}
                      spellCheck={false}
                      autoComplete="off"
                      className="flex-1 min-w-0 bg-transparent outline-none border-0 font-mono text-inherit caret-white"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Phase 5M: Slim Touch Key Accessory Bar on compact touch viewports */}
      {vp.isTouchPrimary && vp.isCompactViewport && activePane && (
        <div
          data-testid="terminal-touch-bar"
          className="shrink-0 flex items-center gap-1.5 px-2 py-1.5 bg-[#16191F] border-t border-white/15 overflow-x-auto"
          dir="ltr"
        >
          {[
            {
              label: 'Tab',
              onTap: () => {
                const cur = inputs[activePane.id] ?? '';
                const hits = autocompleteTerminalInput(cur, activePane.session.cwdId, era);
                if (hits.length > 0) setInputs((prev) => ({ ...prev, [activePane.id]: hits[0] }));
                inputRefs.current[activePane.id]?.focus();
              },
            },
            {
              label: 'Up',
              onTap: () => {
                if (history.length === 0) return;
                const nextIdx = histCursor < 0 ? history.length - 1 : Math.max(0, histCursor - 1);
                setHistCursor(nextIdx);
                setInputs((prev) => ({ ...prev, [activePane.id]: history[nextIdx] }));
                inputRefs.current[activePane.id]?.focus();
              },
            },
            {
              label: 'Down',
              onTap: () => {
                if (histCursor < 0) return;
                const nextIdx = histCursor + 1;
                if (nextIdx >= history.length) {
                  setHistCursor(-1);
                  setInputs((prev) => ({ ...prev, [activePane.id]: '' }));
                } else {
                  setHistCursor(nextIdx);
                  setInputs((prev) => ({ ...prev, [activePane.id]: history[nextIdx] }));
                }
                inputRefs.current[activePane.id]?.focus();
              },
            },
            {
              label: 'Ctrl+C',
              onTap: () => {
                if (activePane.running) abortersRef.current[activePane.id]?.abort();
                else setInputs((prev) => ({ ...prev, [activePane.id]: '' }));
                inputRefs.current[activePane.id]?.focus();
              },
            },
            {
              label: 'Clear',
              onTap: () => {
                mutatePane(activePane.id, (p) => ({ ...p, lines: [] }));
                inputRefs.current[activePane.id]?.focus();
              },
            },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.onTap}
              className="min-h-[34px] px-3 rounded bg-white/10 active:bg-sky-500/40 text-slate-100 border border-white/15 text-[11px] font-semibold shrink-0 cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
