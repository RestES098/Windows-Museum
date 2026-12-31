import React, { useMemo, useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useEraSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { AppId } from '../../kernel/types';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { CopilotRibbonSvg, toggleWin11Copilot } from '../../components/Win11CopilotPanel';
import { openWinXPowerMenu } from '../../components/WinXPowerMenu';
import { useRealismStore } from '../../components/realismStore';
import { openNode } from '../../kernel/commands';
import { useSystemSettings } from '../../system/systemSettingsStore';
import { WidgetsBoardFlyout } from '../../system/TaskbarInteractiveFlyouts';
import { TaskbarPeekPreview, usePeekHoverGrace } from '../../system/TaskbarPeekPreview';
import { useShellPins } from '../../system/shellVerbRegistry';
import { EraIcon } from '../icons';
import { getLauncherEntries, useSearchFilter } from '../shellActions';

export const Win11Shell: React.FC = () => {
  const { pinnedTaskbarApps } = useShellPins();
  const setStartOpen = useSystem((s) => s.setStartOpen);
  const toggleStart = useSystem((s) => s.toggleStart);

  const windows = useWindowManager((s) => s.windows);
  const activeVirtualDesktop = useWindowManager((s) => s.activeVirtualDesktop);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const close = useWindowManager((s) => s.close);
  const open = useWindowManager((s) => s.open);

  const [themeVariant] = useEraSetting('11', 'ThemeVariant', 'Light');
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [hoveredApp, setHoveredApp] = useState<AppId | null>(null);
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const peekGrace = usePeekHoverGrace(160);
  const { settings: sysSettings } = useSystemSettings();
  const entries = getLauncherEntries('11');
  const filtered = useSearchFilter(searchQuery);

  const isDark = themeVariant === 'Dark';

  const desktopWindows = useMemo(
    () => windows.filter((w) => (w.virtualDesktopId ?? 1) === activeVirtualDesktop),
    [windows, activeVirtualDesktop],
  );

  const triggerBounce = (id: string) => {
    setBouncingId(id);
    setTimeout(() => setBouncingId((cur) => (cur === id ? null : cur)), 200);
  };

  const dockApps = useMemo(() => {
    const ids = new Set<AppId>(pinnedTaskbarApps);
    for (const w of desktopWindows) ids.add(w.appId);
    return Array.from(ids).map((appId) => ({
      appId,
      meta: APP_META[appId],
      wins: desktopWindows.filter((w) => w.appId === appId),
    }));
  }, [desktopWindows, pinnedTaskbarApps]);

  return (
    <>
      <EraStartMenu era="11" />

      {(widgetsOpen || searchOpen) && (
        <div
          className="fixed inset-0"
          style={{ zIndex: Z_LAYERS.startMenu - 1 }}
          onPointerDown={() => {
            setWidgetsOpen(false);
            setSearchOpen(false);
          }}
        />
      )}

      {widgetsOpen && <WidgetsBoardFlyout era="11" onClose={() => setWidgetsOpen(false)} />}

      {searchOpen && (
        <div
          data-testid="win11-search-flyout"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed bottom-14 left-1/2 -translate-x-1/2 w-[360px] max-w-[94vw] max-h-[60vh] overflow-y-auto rounded-2xl p-3.5 shadow-2xl border border-white/15 backdrop-blur-2xl text-xs select-none"
          style={{
            zIndex: Z_LAYERS.flyout + 20,
            background: isDark ? 'rgba(32,32,32,0.94)' : 'rgba(248,250,252,0.95)',
            color: isDark ? '#FFFFFF' : '#0F172A',
          }}
        >
          <input
            autoFocus
            type="text"
            placeholder="Search apps, files & settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 rounded-full border border-current/20 bg-white/10 outline-none mb-2.5 text-xs"
          />
          <div className="space-y-1">
            {(searchQuery.trim() ? filtered.apps : entries).slice(0, 8).map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  entry.onLaunch();
                }}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-sky-500/20 text-start cursor-pointer"
              >
                <EraIcon kind={entry.icon} size={18} />
                <span>{entry.label}</span>
              </button>
            ))}
            {filtered.files.slice(0, 4).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  openNode(f);
                }}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-sky-500/20 text-start cursor-pointer"
              >
                <EraIcon kind="text" size={16} />
                <span className="truncate">{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 48px Centered Floating Fluent 2 Taskbar */}
      <div
        data-testid="win11-taskbar"
        className="sim-taskbar fixed bottom-0 left-0 right-0 flex items-center justify-between px-3 border-t select-none"
        style={{
          height: ERA_CONFIG['11'].taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
          borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
          backdropFilter: 'var(--glass-blur)',
        }}
      >
        {/* Left Weather / Widgets Pill */}
        <div className="min-w-[88px] hidden sm:flex items-center">
          {sysSettings.taskbarShowWidgets && (
            <button
              type="button"
              data-testid="win11-widgets-pill"
              title="Widgets"
              onClick={() => {
                setStartOpen(false);
                setSearchOpen(false);
                setWidgetsOpen((v) => !v);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/15 text-[11px] font-medium cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FACC15" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="#FACC15" />
                <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3" strokeLinecap="round" />
              </svg>
              <span>{sysSettings.privacyLocation ? '22°C' : 'Location off'}</span>
            </button>
          )}
        </div>

        {/* Centered or Left-Aligned Floating Icons with Micro-Bounce */}
        <div
          className={`taskbar-center-cluster flex items-center gap-1.5 flex-1 min-w-0 ${
            sysSettings.taskbarAlignment === 'left' ? 'justify-start ps-2' : 'justify-center'
          }`}
        >
          <button
            type="button"
            data-testid="start-button"
            title="Start (Right-click for Win+X)"
            onClick={() => {
              triggerBounce('start');
              setSearchOpen(false);
              setWidgetsOpen(false);
              toggleStart();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSearchOpen(false);
              setWidgetsOpen(false);
              openWinXPowerMenu({ x: Math.max(8, Math.round(e.clientX - 40)), toggle: true });
            }}
            className={`w-10 h-10 rounded-lg hover:bg-black/5 flex items-center justify-center cursor-pointer transition-transform duration-150 shrink-0 ${
              bouncingId === 'start' ? 'scale-90' : 'scale-100'
            }`}
          >
            <EraIcon kind="winver" size={24} />
          </button>

          {/* Fluent Search Pill */}
          {sysSettings.taskbarShowSearch && (
            <button
              type="button"
              data-testid="win11-search-pill"
              title="Search"
              onClick={() => {
                triggerBounce('search');
                setStartOpen(false);
                setWidgetsOpen(false);
                setSearchOpen((v) => !v);
              }}
              className="hidden md:flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 border border-current/15 text-[11px] opacity-85 cursor-pointer shrink-0"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <span>Search</span>
            </button>
          )}

          {/* Task View Button (Virtual Desktops & Window Switcher) */}
          {sysSettings.taskbarShowTaskView && (
            <button
              type="button"
              data-testid="win11-task-view-btn"
              title="Task View (Alt+Q / Ctrl+Alt+Tab)"
              onClick={() => {
                triggerBounce('taskview');
                setStartOpen(false);
                const ordered = [...desktopWindows].sort((a, b) => b.z - a.z).map((w) => w.id);
                useRealismStore.getState().setSwitcher({ open: true, ids: ordered, index: 0 });
              }}
              className={`w-10 h-10 rounded-lg hover:bg-black/5 flex items-center justify-center cursor-pointer transition-transform duration-150 shrink-0 ${
                bouncingId === 'taskview' ? 'scale-90' : 'scale-100'
              }`}
            >
              <svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="1.8" y="3" width="8.4" height="6.8" rx="1.2" />
                <rect x="5.8" y="6.2" width="8.4" height="6.8" rx="1.2" fill="var(--taskbar-bg)" />
              </svg>
            </button>
          )}

          {dockApps.map(({ appId, meta, wins }) => {
            const hasOpen = wins.length > 0;
            const hasActive = wins.some((w) => w.id === activeId && !w.minimized);
            return (
              <div
                key={appId}
                className="relative flex items-center"
                onMouseEnter={() => {
                  peekGrace.cancel();
                  if (hasOpen) setHoveredApp(appId);
                }}
                onMouseLeave={() => {
                  peekGrace.schedule(() => setHoveredApp((cur) => (cur === appId ? null : cur)));
                }}
              >
                <button
                  type="button"
                  data-win11-dock={appId}
                  data-taskbar-app={appId}
                  title={meta.title('11')}
                  onClick={() => {
                    peekGrace.cancel();
                    setHoveredApp(null);
                    triggerBounce(appId);
                    setStartOpen(false);
                    if (wins.length === 0) {
                      open(appId);
                    } else {
                      const top = [...wins].sort((a, b) => b.z - a.z)[0];
                      if (top.minimized) restore(top.id);
                      else if (top.id === activeId && wins.length === 1) minimize(top.id);
                      else focus(top.id);
                    }
                  }}
                  className={`relative h-10 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all duration-150 ${
                    sysSettings.taskbarCombineMode !== 'always' && hasOpen ? 'px-2.5 max-w-[148px]' : 'w-10'
                  } ${
                    bouncingId === appId ? 'scale-90' : 'scale-100'
                  }`}
                  style={{
                    background: hasActive ? 'rgba(128,128,128,0.18)' : 'transparent',
                  }}
                >
                  <EraIcon kind={meta.icon} size={22} className="shrink-0" />
                  {sysSettings.taskbarCombineMode !== 'always' && hasOpen && (
                    <span className="truncate text-[11px] font-medium">{wins[0].title}</span>
                  )}
                  {hasOpen && (
                    <span
                      className="absolute bottom-1 rounded-full transition-all"
                      style={{
                        width: hasActive ? 16 : 6,
                        height: 3,
                        background: 'var(--accent)',
                      }}
                    />
                  )}
                </button>
                {hoveredApp === appId && hasOpen && (
                  <TaskbarPeekPreview
                    era="11"
                    windows={wins}
                    onMouseEnterPopup={peekGrace.cancel}
                    onMouseLeavePopup={() => peekGrace.schedule(() => setHoveredApp(null))}
                    onFocus={(winId) => {
                      peekGrace.cancel();
                      setHoveredApp(null);
                      restore(winId);
                    }}
                    onClose={(winId) => {
                      peekGrace.cancel();
                      setHoveredApp(null);
                      void close(winId);
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Right Quick Settings Pill + Date/Time Pill + Opt-In Museum Copilot (Alt+C) + Show Desktop */}
        <div className="flex items-center gap-1 h-full shrink-0">
          <EraSystemTray era="11" />
          <button
            type="button"
            data-testid="win11-copilot-btn"
            title="Museum Copilot (Alt+C)"
            onClick={() => {
              setStartOpen(false);
              setSearchOpen(false);
              setWidgetsOpen(false);
              toggleWin11Copilot();
            }}
            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <CopilotRibbonSvg size={18} />
          </button>
        </div>
      </div>
    </>
  );
};
