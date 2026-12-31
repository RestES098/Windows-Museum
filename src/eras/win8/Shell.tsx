import React, { useEffect, useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { openNode } from '../../kernel/commands';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { openWinXPowerMenu } from '../../components/WinXPowerMenu';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFS_IDS, useVFS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { EraIcon } from '../icons';
import {
  getLauncherEntries,
  openSystemFolder,
  useClockDisplay,
  useSearchFilter,
} from '../shellActions';

export const Win8Shell: React.FC = () => {
  const setStartOpen = useSystem((s) => s.setStartOpen);
  const toggleStart = useSystem((s) => s.toggleStart);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const open = useWindowManager((s) => s.open);

  const nodes = useVFS((s) => s.nodes);
  const [volume, setVolume] = useSimSetting<number>('SoundVolume', 70);
  const [brightness, setBrightness] = useSimSetting<number>('ScreenBrightness', 100);
  const { timeText, dateText, now } = useClockDisplay();

  const [charmsOpen, setCharmsOpen] = useState(false);
  const [charmPane, setCharmPane] = useState<'search' | 'share' | 'devices' | 'settings' | null>(null);
  const [search, setSearch] = useState('');
  const [hotCornerHover, setHotCornerHover] = useState(false);
  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const onEd = (ev: Event) => {
      const next = (ev as CustomEvent<'8' | '8.1'>).detail;
      if (next === '8' || next === '8.1') {
        setWin8Edition(next);
        setHotCornerHover(false);
      }
    };
    window.addEventListener('wes:win8-edition', onEd);
    return () => window.removeEventListener('wes:win8-edition', onEd);
  }, []);

  const entries = getLauncherEntries('8');
  const filtered = useSearchFilter(search);

  return (
    <>
      {/* Top-Right & Bottom-Right Hot-Corner Sensors for Windows 8 Charms Bar */}
      <div
        data-testid="win8-hot-corner-top"
        onMouseEnter={() => setCharmsOpen(true)}
        className="fixed top-0 right-0 w-3 h-10"
        style={{ zIndex: Z_LAYERS.charms }}
      />
      <div
        data-testid="win8-hot-corner-bottom"
        onMouseEnter={() => setCharmsOpen(true)}
        className="fixed bottom-10 right-0 w-3 h-10"
        style={{ zIndex: Z_LAYERS.charms }}
      />

      {/* Fullscreen Metro Start Screen */}
      <EraStartMenu
        era="8"
        onOpenCharmsSearch={() => {
          setCharmsOpen(true);
          setCharmPane('search');
        }}
      />

      {/* Slide-out Right-Edge Charms Bar + Bottom-Left Corner Clock Overlay */}
      {(charmsOpen || charmPane) && (
        <>
          <div
            className="fixed inset-0"
            style={{ zIndex: Z_LAYERS.charms - 1 }}
            onPointerDown={() => {
              setCharmsOpen(false);
              setCharmPane(null);
            }}
          />

          {/* Large Translucent Metro Corner Clock Overlay */}
          <div
            data-testid="win8-charms-clock"
            className="fixed left-8 bottom-14 px-7 py-5 bg-[#111111]/90 text-white flex items-center gap-6 select-none pointer-events-none"
            style={{
              zIndex: Z_LAYERS.charms,
              fontFamily: '"Segoe UI Light", "Segoe UI", sans-serif',
            }}
          >
            <div className="text-5xl font-light tracking-tight">{timeText}</div>
            <div className="flex flex-col text-sm opacity-90">
              <span>{now.toLocaleDateString([], { weekday: 'long' })}</span>
              <span>{dateText}</span>
            </div>
          </div>

          {/* Slide-out Charm Flyout Pane */}
          {charmPane && (
            <div
              data-testid={`win8-charm-pane-${charmPane}`}
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed top-0 bottom-0 right-[86px] w-72 bg-[#1F1F1F] text-white p-5 flex flex-col gap-4 border-l border-white/15 select-none"
              style={{ zIndex: Z_LAYERS.charms }}
            >
              <div className="text-2xl font-light capitalize border-b border-white/15 pb-2">
                {charmPane}
              </div>

              {charmPane === 'search' && (
                <div className="flex flex-col gap-3 flex-1 overflow-auto">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Everywhere"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white text-black border-2 border-[#2D89EF] outline-none text-xs select-text"
                  />
                  <div className="space-y-1 text-xs">
                    {(search.trim() ? filtered.apps : entries).map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          setCharmPane(null);
                          setCharmsOpen(false);
                          e.onLaunch();
                        }}
                        className="w-full flex items-center gap-2.5 p-2 hover:bg-[#2D89EF] text-left cursor-pointer"
                      >
                        <EraIcon kind={e.icon} size={20} />
                        <span>{e.label}</span>
                      </button>
                    ))}
                    {filtered.files.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setCharmPane(null);
                          setCharmsOpen(false);
                          setStartOpen(false);
                          openNode(f);
                        }}
                        className="w-full flex items-center gap-2.5 p-2 hover:bg-[#2D89EF] text-left cursor-pointer"
                      >
                        <EraIcon kind="text" size={18} />
                        <span className="truncate">{f.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {charmPane === 'share' && (
                <div className="text-xs space-y-3 opacity-90">
                  <div>Active workspace state ready to share across temporal snapshots:</div>
                  <div className="p-3 bg-white/10 space-y-1">
                    <div>Open Windows: {windows.length}</div>
                    <div>VFS Nodes: {Object.keys(nodes).length}</div>
                  </div>
                </div>
              )}

              {charmPane === 'devices' && (
                <div className="space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setCharmPane(null);
                      setCharmsOpen(false);
                      openSystemFolder(VFS_IDS.rootD);
                    }}
                    className="w-full p-2.5 bg-white/10 hover:bg-[#2D89EF] text-left cursor-pointer"
                  >
                    Optical Drive (D:\ Upgrade Media)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCharmPane(null);
                      setCharmsOpen(false);
                      setStartOpen(false);
                      open('settings');
                    }}
                    className="w-full p-2.5 bg-white/10 hover:bg-[#2D89EF] text-left cursor-pointer"
                  >
                    Second Screen / Display Settings
                  </button>
                </div>
              )}

              {charmPane === 'settings' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <div className="mb-1">Volume ({volume}%)</div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="w-full accent-[#2D89EF]"
                    />
                  </div>
                  <div>
                    <div className="mb-1">Brightness ({brightness}%)</div>
                    <input
                      type="range"
                      min={35}
                      max={100}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-[#2D89EF]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCharmPane(null);
                      setCharmsOpen(false);
                      setStartOpen(false);
                      useRealismStore.getState().setPersonalizeOpen(true);
                    }}
                    className="w-full py-2 bg-[#2D89EF] hover:brightness-110 font-semibold cursor-pointer"
                  >
                    Personalize / Control Panel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCharmPane(null);
                      setCharmsOpen(false);
                      setShutDownOpen(true);
                    }}
                    className="w-full py-2 bg-white/10 hover:bg-red-600 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 3v9M6.4 6.8a8 8 0 1 0 11.2 0" />
                    </svg>
                    <span>Power</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Right Vertical 86px Black Charms Bar */}
          <div
            data-testid="win8-charms-bar"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseLeave={() => {
              if (!charmPane) setCharmsOpen(false);
            }}
            className="fixed top-0 bottom-0 right-0 w-[86px] bg-[#111111] text-white flex flex-col items-center justify-center gap-5 select-none"
            style={{ zIndex: Z_LAYERS.charms }}
          >
            {(
              [
                { id: 'search', label: 'Search' },
                { id: 'share', label: 'Share' },
                { id: 'start', label: 'Start' },
                { id: 'devices', label: 'Devices' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                data-charm={c.id}
                onClick={() => {
                  if (c.id === 'start') {
                    setCharmsOpen(false);
                    setCharmPane(null);
                    toggleStart();
                  } else {
                    setCharmPane((cur) => (cur === c.id ? null : c.id));
                  }
                }}
                className={`w-full py-2 flex flex-col items-center gap-1 cursor-pointer hover:bg-white/15 ${
                  charmPane === c.id ? 'bg-[#2D89EF]' : ''
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {c.id === 'search' && <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>}
                  {c.id === 'share' && <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4" /></>}
                  {c.id === 'start' && <><rect x="4" y="4" width="7" height="7" /><rect x="13" y="4" width="7" height="7" /><rect x="4" y="13" width="7" height="7" /><rect x="13" y="13" width="7" height="7" /></>}
                  {c.id === 'devices' && <><rect x="3" y="5" width="12" height="9" rx="1" /><rect x="17" y="8" width="4" height="10" rx="1" /></>}
                  {c.id === 'settings' && <><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" /></>}
                </svg>
                <span className="text-[11px]">{c.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Windows 8.0 Bottom-Left Hot Corner Start Screen Thumbnail (No Taskbar Start Button) */}
      {win8Edition === '8' && (
        <>
          <div
            data-testid="win8-start-hot-corner"
            onMouseEnter={() => setHotCornerHover(true)}
            onMouseLeave={() => setHotCornerHover(false)}
            onClick={() => {
              setHotCornerHover(false);
              toggleStart();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setHotCornerHover(false);
              openWinXPowerMenu({ x: 4, toggle: true });
            }}
            className="fixed bottom-0 left-0 w-7 h-10 cursor-pointer"
            style={{ zIndex: Z_LAYERS.taskbar + 5 }}
          />
          {hotCornerHover && (
            <button
              type="button"
              data-testid="win8-hot-corner-preview"
              onMouseEnter={() => setHotCornerHover(true)}
              onMouseLeave={() => setHotCornerHover(false)}
              onClick={() => {
                setHotCornerHover(false);
                toggleStart();
              }}
              className="fixed bottom-1 left-1 w-28 h-20 bg-[#180052] border-2 border-white/60 shadow-2xl p-2 flex flex-col justify-between cursor-pointer text-white text-left"
              style={{ zIndex: Z_LAYERS.taskbar + 12 }}
              title="Start"
            >
              <div className="text-[9px] font-light tracking-tight">Start</div>
              <div className="grid grid-cols-3 gap-1">
                <div className="h-3.5 bg-[#2D89EF]" />
                <div className="h-3.5 bg-[#00ABA9]" />
                <div className="h-3.5 bg-[#DA532C]" />
                <div className="h-3.5 bg-[#00A300] col-span-2" />
                <div className="h-3.5 bg-[#603CBA]" />
              </div>
            </button>
          )}
        </>
      )}

      {/* Windows 8 / 8.1 Desktop Taskbar (Win+X unified via WinXPowerMenu) */}
      <div
        data-testid="win8-taskbar"
        className="fixed bottom-0 left-0 right-0 flex items-center justify-between select-none"
        style={{
          height: ERA_CONFIG['8'].taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
        }}
      >
        <div className="flex items-center gap-1 h-full min-w-0 flex-1 pl-1">
          {win8Edition === '8.1' && (
            <button
              type="button"
              data-testid="start-button"
              title={isFa ? 'کلیک راست: منوی Win+X' : 'Start (Right-click for Win+X)'}
              onClick={toggleStart}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openWinXPowerMenu({ x: 4, toggle: true });
              }}
              className="w-12 h-full flex items-center justify-center hover:bg-[#00ADEF]/25 hover:text-[#00ADEF] cursor-pointer transition-colors shrink-0"
            >
              <EraIcon kind="winver" size={20} />
            </button>
          )}

          <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto h-full py-1">
            {windows.map((w) => {
              const isActive = w.id === activeId && !w.minimized;
              return (
                <button
                  key={w.id}
                  type="button"
                  data-taskbar-win={w.id}
                  data-taskbar-app={w.appId}
                  onClick={() => {
                    if (w.minimized) restore(w.id);
                    else if (isActive) minimize(w.id);
                    else focus(w.id);
                  }}
                  className="h-full px-3 flex items-center gap-2 max-w-[180px] text-xs cursor-pointer truncate"
                  style={{
                    background: isActive ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.07)',
                    borderBottom: '2px solid #2D89EF',
                  }}
                >
                  <EraIcon kind={APP_META[w.appId].icon} size={16} />
                  <span className="truncate">{w.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <EraSystemTray era="8" onToggleWin8Charms={() => setCharmsOpen((v) => !v)} />
      </div>
    </>
  );
};
