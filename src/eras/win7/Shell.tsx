import React, { useMemo, useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import { AppId, WindowState } from '../../kernel/types';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { useShellPins } from '../../system/shellVerbRegistry';
import { useTaskbarProgress } from '../../system/systemSettingsStore';
import { TaskbarPeekPreview, usePeekHoverGrace } from '../../system/TaskbarPeekPreview';
import { EraIcon } from '../icons';

const SUPERBAR_GLOW_COLORS: Record<string, string> = {
  explorer: 'rgba(251,191,36,0.72)',
  browser: 'rgba(56,189,248,0.75)',
  notepad: 'rgba(96,165,250,0.72)',
  paint: 'rgba(244,114,182,0.72)',
  terminal: 'rgba(52,211,153,0.72)',
  controlpanel: 'rgba(59,130,246,0.75)',
  winamp: 'rgba(245,158,11,0.76)',
  mediaplayer: 'rgba(251,146,60,0.74)',
  regedit: 'rgba(129,140,248,0.72)',
};

export const Win7Shell: React.FC = () => {
  const { pinnedTaskbarApps } = useShellPins();
  const toggleStart = useSystem((s) => s.toggleStart);
  const setAeroPeek = useSystem((s) => s.setAeroPeek);
  const taskbarProgress = useTaskbarProgress();

  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const close = useWindowManager((s) => s.close);
  const open = useWindowManager((s) => s.open);

  const [hoveredApp, setHoveredApp] = useState<AppId | null>(null);
  const [glowPos, setGlowPos] = useState<{ id: AppId; x: number } | null>(null);
  const peekGrace = usePeekHoverGrace(160);

  // Group windows by AppId for Windows 7 Superbar
  const superbarItems = useMemo(() => {
    const appIds = new Set<AppId>(pinnedTaskbarApps);
    for (const w of windows) appIds.add(w.appId);
    return Array.from(appIds).map((appId) => ({
      appId,
      meta: APP_META[appId],
      wins: windows.filter((w) => w.appId === appId),
    }));
  }, [windows, pinnedTaskbarApps]);

  const handleSuperbarClick = (appId: AppId, wins: WindowState[]) => {
    setHoveredApp(null);
    setAeroPeek(null);
    if (wins.length === 0) {
      open(appId);
      return;
    }
    if (wins.length === 1) {
      const w = wins[0];
      if (w.minimized) restore(w.id);
      else if (w.id === activeId) minimize(w.id);
      else focus(w.id);
      return;
    }
    const top = [...wins].sort((a, b) => b.z - a.z)[0];
    if (top.minimized) restore(top.id);
    else focus(top.id);
  };

  return (
    <>
      <EraStartMenu era="7" />

      {/* 40px Windows 7 Frosted Aero Superbar */}
      <div
        data-testid="win7-superbar"
        className="fixed bottom-0 left-0 right-0 flex items-center justify-between pl-2 border-t border-white/50 select-none"
        style={{
          height: ERA_CONFIG['7'].taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
          backdropFilter: 'var(--glass-blur)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55)',
        }}
      >
        <div className="flex items-center gap-1.5 h-full">
          {/* Glowing Windows 7 Start Orb */}
          <button
            type="button"
            data-testid="start-button"
            title="Start"
            onClick={toggleStart}
            className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-all hover:brightness-110"
            style={{
              background: 'radial-gradient(circle at 40% 35%, #7DD3FC 0%, #0284C7 60%, #0C4A6E 100%)',
              border: '1px solid rgba(255,255,255,0.8)',
              boxShadow: '0 0 12px rgba(125, 211, 252, 0.75)',
            }}
          >
            <EraIcon kind="winver" size={21} />
          </button>

          {/* Icon-Only Superbar Buttons with Radial Glow & Live Thumbnail Previews */}
          <div className="flex items-center gap-1 h-full py-0.5">
            {superbarItems.map(({ appId, meta, wins }) => {
              const hasOpen = wins.length > 0;
              const hasActive = wins.some((w) => w.id === activeId && !w.minimized);
              const isHoveredSpot = glowPos?.id === appId;
              const gx = isHoveredSpot ? glowPos.x : 24;
              const hotColor = SUPERBAR_GLOW_COLORS[appId] ?? 'rgba(186,230,253,0.68)';

              return (
                <div
                  key={appId}
                  className="relative h-full flex items-center"
                  onMouseEnter={() => {
                    peekGrace.cancel();
                    if (hasOpen) setHoveredApp(appId);
                  }}
                  onMouseLeave={() => {
                    setGlowPos((cur) => (cur?.id === appId ? null : cur));
                    peekGrace.schedule(() => {
                      setHoveredApp((cur) => (cur === appId ? null : cur));
                      setAeroPeek(null);
                    });
                  }}
                >
                  <button
                    type="button"
                    data-superbar-app={appId}
                    data-taskbar-app={appId}
                    title={meta.title('7')}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setGlowPos({ id: appId, x: Math.round(e.clientX - rect.left) });
                    }}
                    onClick={() => handleSuperbarClick(appId, wins)}
                    className="w-12 h-[34px] rounded flex items-center justify-center cursor-pointer transition-all relative overflow-hidden"
                    style={{
                      background: isHoveredSpot
                        ? `radial-gradient(circle 28px at ${gx}px 28px, ${hotColor} 0%, rgba(255,255,255,${hasActive ? '0.32' : hasOpen ? '0.18' : '0.10'}) 82%)`
                        : hasOpen
                          ? `radial-gradient(circle at 24px 30px, rgba(186,230,253,0.52) 0%, rgba(255,255,255,${hasActive ? '0.28' : '0.14'}) 75%)`
                          : 'transparent',
                      border:
                        hasOpen || isHoveredSpot
                          ? '1px solid rgba(255,255,255,0.55)'
                          : '1px solid transparent',
                      boxShadow: hasActive
                        ? `0 0 12px ${hotColor.replace('0.7', '0.45')}`
                        : isHoveredSpot
                          ? `0 0 10px ${hotColor.replace('0.7', '0.38')}`
                          : 'none',
                    }}
                  >
                    <EraIcon kind={meta.icon} size={24} className="relative z-[1]" />
                    {taskbarProgress &&
                      (taskbarProgress.appId === appId ||
                        (taskbarProgress.appId === 'controlpanel' && appId === 'controlpanel')) && (
                        <div
                          data-testid="win7-superbar-progress"
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none rounded overflow-hidden"
                        >
                          <div
                            className="h-full transition-all duration-150"
                            style={{
                              width: `${taskbarProgress.percent}%`,
                              background:
                                taskbarProgress.state === 'error'
                                  ? 'linear-gradient(180deg, rgba(252,165,165,0.75) 0%, rgba(220,38,38,0.85) 100%)'
                                  : taskbarProgress.state === 'paused'
                                    ? 'linear-gradient(180deg, rgba(253,224,71,0.75) 0%, rgba(202,138,4,0.85) 100%)'
                                    : 'linear-gradient(180deg, rgba(134,239,172,0.72) 0%, rgba(34,197,94,0.82) 55%, rgba(21,128,61,0.88) 100%)',
                            }}
                          />
                        </div>
                      )}
                    {wins.length > 1 && (
                      <span className="absolute right-0.5 top-0.5 bottom-0.5 w-1 rounded-r bg-white/50" />
                    )}
                  </button>

                  {/* Live Thumbnail Preview Card Popup */}
                  {hoveredApp === appId && hasOpen && (
                    <TaskbarPeekPreview
                      era="7"
                      windows={wins}
                      onMouseEnterPopup={peekGrace.cancel}
                      onMouseLeavePopup={() => {
                        peekGrace.schedule(() => {
                          setHoveredApp(null);
                          setAeroPeek(null);
                        });
                      }}
                      onHoverWin={(id) => setAeroPeek(id)}
                      onFocus={(winId) => {
                        peekGrace.cancel();
                        setHoveredApp(null);
                        setAeroPeek(null);
                        restore(winId);
                      }}
                      onClose={(winId) => {
                        peekGrace.cancel();
                        setAeroPeek(null);
                        void close(winId);
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* System Tray + Aero Peek Glass Sliver */}
        <EraSystemTray era="7" />
      </div>
    </>
  );
};
