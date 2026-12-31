import React, { useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { openNode } from '../../kernel/commands';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useEraSetting, useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFS_IDS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { openWinXPowerMenu } from '../../components/WinXPowerMenu';
import { useRealismStore } from '../../components/realismStore';
import { useSystemSettings } from '../../system/systemSettingsStore';
import { TaskbarPeekPreview, usePeekHoverGrace } from '../../system/TaskbarPeekPreview';
import { WidgetsBoardFlyout } from '../../system/TaskbarInteractiveFlyouts';
import { EraIcon } from '../icons';
import {
  getLauncherEntries,
  openSystemFolder,
  useSearchFilter,
} from '../shellActions';

export const Win10Shell: React.FC = () => {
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
  const desktopWindows = windows.filter((w) => (w.virtualDesktopId ?? 1) === activeVirtualDesktop);
  const [hoveredWinId, setHoveredWinId] = useState<string | null>(null);
  const peekGrace = usePeekHoverGrace(160);

  const [themeVariant, setThemeVariant] = useEraSetting('10', 'ThemeVariant', 'Dark');
  const [nightLight, setNightLight] = useSimSetting<number>('NightLight', 0);
  const [focusAssist, setFocusAssist] = useSimSetting<number>('FocusAssist', 0);
  const [airplaneMode, setAirplaneMode] = useSimSetting<number>('AirplaneMode', 0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [actionCenterOpen, setActionCenterOpen] = useState(false);
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const { settings: sysSettings } = useSystemSettings();
  const [notifications, setNotifications] = useState([
    { id: 'n1', title: 'Windows Security', body: 'Temporal Hypervisor protection is active.' },
    { id: 'n2', title: 'Display & Fluent', body: 'Toggle Night Light or Light/Dark mode below.' },
  ]);

  const entries = getLauncherEntries('10');
  const filtered = useSearchFilter(searchQuery);
  const isLight = themeVariant === 'Light';

  return (
    <>
      {(searchOpen || actionCenterOpen || widgetsOpen) && (
        <div
          className="fixed inset-0"
          style={{ zIndex: Z_LAYERS.startMenu - 1 }}
          onPointerDown={() => {
            setSearchOpen(false);
            setActionCenterOpen(false);
            setWidgetsOpen(false);
          }}
        />
      )}

      {widgetsOpen && (
        <WidgetsBoardFlyout era="10" onClose={() => setWidgetsOpen(false)} />
      )}

      <EraStartMenu era="10" />

      {/* Taskbar Search Flyout */}
      {searchOpen && (
        <div
          data-testid="win10-search-flyout"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed left-12 bottom-[40px] w-80 max-h-80 overflow-y-auto p-3 shadow-2xl border text-xs select-none"
          style={{
            zIndex: Z_LAYERS.flyout,
            background: isLight ? '#FFFFFF' : '#252525',
            color: isLight ? '#111827' : '#FFFFFF',
            borderColor: '#0078D7',
          }}
        >
          <div className="font-semibold opacity-75 mb-2">
            {searchQuery.trim() ? 'Best match' : 'Top apps'}
          </div>
          <div className="space-y-1">
            {(searchQuery.trim() ? filtered.apps : entries).map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  entry.onLaunch();
                }}
                className="w-full flex items-center gap-2.5 p-1.5 hover:bg-[#0078D7] hover:text-white text-left cursor-pointer"
              >
                <EraIcon kind={entry.icon} size={18} />
                <span>{entry.label}</span>
              </button>
            ))}
            {filtered.files.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  openNode(f);
                }}
                className="w-full flex items-center gap-2.5 p-1.5 hover:bg-[#0078D7] hover:text-white text-left cursor-pointer"
              >
                <EraIcon kind="text" size={16} />
                <span className="truncate">{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Slide-in Right-Edge Action Center */}
      {actionCenterOpen && (
        <div
          data-testid="win10-action-center"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-0 right-0 bottom-[40px] w-80 p-4 flex flex-col justify-between shadow-2xl border-l select-none text-xs"
          style={{
            zIndex: Z_LAYERS.flyout,
            background: isLight ? 'rgba(243, 243, 243, 0.95)' : 'rgba(28, 28, 28, 0.94)',
            color: isLight ? '#111827' : '#FFFFFF',
            borderColor: isLight ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.14)',
            backdropFilter: 'blur(16px)',
          }}
        >
          {/* Notifications List */}
          <div className="space-y-2.5 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">Action Center</span>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => setNotifications([])}
                  className="text-[#0078D7] hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="py-16 text-center opacity-60">No new notifications</div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-2.5 border border-white/15 bg-black/10 space-y-1"
                >
                  <div className="font-semibold">{n.title}</div>
                  <div className="opacity-80">{n.body}</div>
                </div>
              ))
            )}
          </div>

          {/* Working Quick Actions Grid */}
          <div className="pt-3 border-t border-white/15">
            <div className="text-[11px] opacity-75 mb-2">Quick actions</div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="win10-nightlight-toggle"
                onClick={() => setNightLight(nightLight ? 0 : 1)}
                className={`h-14 p-2 flex flex-col justify-between text-left border cursor-pointer ${
                  nightLight
                    ? 'bg-[#0078D7] text-white border-[#0078D7]'
                    : 'bg-white/10 border-white/15 hover:bg-white/20'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
                <span className="text-[10px]">Night light</span>
              </button>

              <button
                type="button"
                data-testid="win10-darkmode-toggle"
                onClick={() => setThemeVariant(isLight ? 'Dark' : 'Light')}
                className={`h-14 p-2 flex flex-col justify-between text-left border cursor-pointer ${
                  !isLight
                    ? 'bg-[#0078D7] text-white border-[#0078D7]'
                    : 'bg-black/10 border-black/20 hover:bg-black/15'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" /></svg>
                <span className="text-[10px]">{isLight ? 'Light mode' : 'Dark mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFocusAssist(focusAssist ? 0 : 1)}
                className={`h-14 p-2 flex flex-col justify-between text-left border cursor-pointer ${
                  focusAssist
                    ? 'bg-[#0078D7] text-white border-[#0078D7]'
                    : 'bg-white/10 border-white/15 hover:bg-white/20'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" /></svg>
                <span className="text-[10px]">Focus assist</span>
              </button>

              <button
                type="button"
                onClick={() => setAirplaneMode(airplaneMode ? 0 : 1)}
                className={`h-14 p-2 flex flex-col justify-between text-left border cursor-pointer ${
                  airplaneMode
                    ? 'bg-[#0078D7] text-white border-[#0078D7]'
                    : 'bg-white/10 border-white/15 hover:bg-white/20'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" /></svg>
                <span className="text-[10px]">Airplane</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActionCenterOpen(false);
                  open('settings');
                }}
                className="h-14 p-2 flex flex-col justify-between text-left border bg-white/10 border-white/15 hover:bg-white/20 cursor-pointer"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
                <span className="text-[10px]">All settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActionCenterOpen(false);
                  openSystemFolder(VFS_IDS.computer);
                }}
                className="h-14 p-2 flex flex-col justify-between text-left border bg-white/10 border-white/15 hover:bg-white/20 cursor-pointer"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2" width="5" height="5" /><rect x="9" y="2" width="5" height="5" /><rect x="2" y="9" width="5" height="5" /><rect x="9" y="9" width="5" height="5" /></svg>
                <span className="text-[10px]">This PC</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 40px Matte Windows 10 Taskbar with Integrated Search Box */}
      <div
        data-testid="win10-taskbar"
        className="sim-taskbar fixed bottom-0 left-0 right-0 flex items-center justify-between select-none"
        style={{
          height: ERA_CONFIG['10'].taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
        }}
      >
        <div className="flex items-center h-full min-w-0 flex-1">
          {/* Start Button */}
          <button
            type="button"
            data-testid="start-button"
            title="Start (Right-click for Win+X)"
            onClick={() => {
              setSearchOpen(false);
              setActionCenterOpen(false);
              toggleStart();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSearchOpen(false);
              setActionCenterOpen(false);
              openWinXPowerMenu({ x: 4, toggle: true });
            }}
            className="w-12 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <polygon points="1,2.5 7,1.6 7,7.5 1,7.5" fill="currentColor" />
              <polygon points="8,1.5 15,0.5 15,7.5 8,7.5" fill="currentColor" />
              <polygon points="1,8.5 7,8.5 7,14.4 1,13.5" fill="currentColor" />
              <polygon points="8,8.5 15,8.5 15,15.5 8,14.5" fill="currentColor" />
            </svg>
          </button>

          {/* Integrated Taskbar Search Box */}
          {sysSettings.taskbarShowSearch && (
            <div className="h-full py-1 pr-2 shrink-0">
              <input
                type="text"
                data-testid="win10-search-input"
                placeholder="Type here to search"
                value={searchQuery}
                onFocus={() => {
                  setStartOpen(false);
                  setWidgetsOpen(false);
                  setSearchOpen(true);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                className="h-full w-48 px-2.5 bg-white text-black border border-neutral-400 focus:border-[#0078D7] outline-none text-xs select-text"
              />
            </div>
          )}

          {/* Task View Button (Virtual Desktops & Switcher) */}
          {sysSettings.taskbarShowTaskView && (
            <button
              type="button"
              data-testid="win10-task-view-btn"
              title="Task View (Alt+Q / Ctrl+Alt+Tab)"
              onClick={() => {
                const ordered = [...desktopWindows].sort((a, b) => b.z - a.z).map((w) => w.id);
                useRealismStore.getState().setSwitcher({ open: true, ids: ordered, index: 0 });
              }}
              className="w-10 h-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <rect x="1.8" y="3" width="8.4" height="6.8" rx="0.8" />
                <rect x="5.8" y="6.2" width="8.4" height="6.8" rx="0.8" fill="var(--taskbar-bg)" />
              </svg>
            </button>
          )}

          {/* Weather / Widgets Pill */}
          {sysSettings.taskbarShowWidgets && (
            <button
              type="button"
              data-testid="win10-widgets-pill"
              title="News & Widgets"
              onClick={() => {
                setStartOpen(false);
                setSearchOpen(false);
                setActionCenterOpen(false);
                setWidgetsOpen((v) => !v);
              }}
              className="hidden sm:flex items-center gap-1.5 h-full px-2.5 hover:bg-white/15 text-[11px] cursor-pointer shrink-0"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FACC15" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="#FACC15" />
                <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3" strokeLinecap="round" />
              </svg>
              <span>{sysSettings.privacyLocation ? '22°C' : 'Location off'}</span>
            </button>
          )}

          {/* Running Windows on Active Virtual Desktop */}
          <div className="flex items-center gap-0.5 h-full min-w-0 flex-1 overflow-visible">
            {desktopWindows.map((w) => {
              const isActive = w.id === activeId && !w.minimized;
              return (
                <div
                  key={w.id}
                  className="relative h-full flex items-center"
                  onMouseEnter={() => {
                    peekGrace.cancel();
                    setHoveredWinId(w.id);
                  }}
                  onMouseLeave={() => {
                    peekGrace.schedule(() => setHoveredWinId((cur) => (cur === w.id ? null : cur)));
                  }}
                >
                  <button
                    type="button"
                    data-taskbar-win={w.id}
                    data-taskbar-app={w.appId}
                    onClick={() => {
                      peekGrace.cancel();
                      setHoveredWinId(null);
                      if (w.minimized) restore(w.id);
                      else if (isActive) minimize(w.id);
                      else focus(w.id);
                    }}
                    className={`h-full flex items-center gap-2 text-xs cursor-pointer truncate relative ${
                      sysSettings.taskbarCombineMode === 'always' ? 'px-2.5 max-w-[44px] justify-center' : 'px-3 max-w-[175px]'
                    }`}
                    style={{
                      background: isActive ? 'rgba(255,255,255,0.16)' : 'transparent',
                    }}
                    title={w.title}
                  >
                    <EraIcon kind={APP_META[w.appId].icon} size={16} className="shrink-0" />
                    {sysSettings.taskbarCombineMode !== 'always' && <span className="truncate">{w.title}</span>}
                    <span
                      className="absolute bottom-0 left-1 right-1 h-[2.5px] bg-[#0078D7]"
                      style={{ opacity: isActive ? 1 : 0.65 }}
                    />
                  </button>
                  {hoveredWinId === w.id && (
                    <TaskbarPeekPreview
                      era="10"
                      windows={[w]}
                      onMouseEnterPopup={peekGrace.cancel}
                      onMouseLeavePopup={() => peekGrace.schedule(() => setHoveredWinId(null))}
                      onFocus={(winId) => {
                        peekGrace.cancel();
                        setHoveredWinId(null);
                        restore(winId);
                      }}
                      onClose={(winId) => {
                        peekGrace.cancel();
                        setHoveredWinId(null);
                        void close(winId);
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* System Tray + Quick Settings + Action Center + Show Desktop Sliver */}
        <EraSystemTray
          era="10"
          win10NotifCount={notifications.length}
          onToggleWin10ActionCenter={() => {
            setStartOpen(false);
            setSearchOpen(false);
            setActionCenterOpen((v) => !v);
          }}
        />
      </div>
    </>
  );
};
