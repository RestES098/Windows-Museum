import React, { useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { TaskbarPeekPreview, usePeekHoverGrace } from '../../system/TaskbarPeekPreview';
import { EraIcon } from '../icons';

export const VistaShell: React.FC = () => {
  const startOpen = useSystem((s) => s.startOpen);
  const toggleStart = useSystem((s) => s.toggleStart);
  const toggleFlip3D = useSystem((s) => s.toggleFlip3D);
  const setAeroPeek = useSystem((s) => s.setAeroPeek);

  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const minimizeAll = useWindowManager((s) => s.minimizeAll);
  const close = useWindowManager((s) => s.close);

  const [hoveredWinId, setHoveredWinId] = useState<string | null>(null);
  const peekGrace = usePeekHoverGrace(160);

  return (
    <>
      <EraStartMenu era="vista" />

      {/* 40px Obsidian Translucent Glass Taskbar */}
      <div
        data-testid="vista-taskbar"
        className="sim-taskbar fixed bottom-0 left-0 right-0 flex items-center justify-between px-2 border-t border-white/25 select-none"
        style={{
          height: ERA_CONFIG.vista.taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background:
            'linear-gradient(180deg, rgba(16,32,42,0.88) 0%, rgba(5,14,22,0.96) 50%, rgba(8,22,30,0.94) 100%)',
          color: '#FFFFFF',
          backdropFilter: 'blur(16px)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 h-full">
          {/* Overflowing Round Glowing Vista Start Orb */}
          <button
            type="button"
            data-testid="start-button"
            title="Start"
            onClick={toggleStart}
            className="relative -mt-1.5 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer shrink-0 transition-transform hover:scale-105"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #38BDF8 0%, #0D4F6B 55%, #041524 100%)',
              border: '1.5px solid rgba(186, 230, 253, 0.75)',
              boxShadow: startOpen
                ? '0 0 16px rgba(56, 189, 248, 0.9), inset 0 2px 4px rgba(255,255,255,0.6)'
                : '0 0 10px rgba(45, 212, 191, 0.55), inset 0 2px 4px rgba(255,255,255,0.45)',
            }}
          >
            <EraIcon kind="winver" size={22} />
          </button>

          {/* Vista Quick Launch: Flip 3D + Show Desktop + Explorer */}
          <div className="flex items-center gap-1 pr-2 border-r border-white/15 shrink-0">
            <button
              type="button"
              data-testid="vista-flip3d-btn"
              title="Switch between windows (Ctrl+Alt+F / Ctrl+Shift+Tab)"
              onClick={toggleFlip3D}
              className="px-2 py-1 rounded hover:bg-white/15 flex items-center gap-1 text-[11px] text-teal-200 border border-teal-400/30 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <polygon points="2,4 9,2 9,12 2,14" fill="#38BDF8" opacity="0.7" />
                <polygon points="5,5 13,3 13,13 5,15" fill="#2DD4BF" stroke="#FFFFFF" strokeWidth="0.8" />
              </svg>
              <span>Flip 3D</span>
            </button>
            <button
              type="button"
              title="Show Desktop"
              onClick={minimizeAll}
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <EraIcon kind="computer" size={16} />
            </button>
          </div>

          {/* Running Windows */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-visible">
            {windows.map((w) => {
              const isActive = w.id === activeId && !w.minimized;
              return (
                <div
                  key={w.id}
                  className="relative flex items-center"
                  onMouseEnter={() => {
                    peekGrace.cancel();
                    setHoveredWinId(w.id);
                    setAeroPeek(w.id);
                  }}
                  onMouseLeave={() => {
                    peekGrace.schedule(() => {
                      setHoveredWinId((cur) => (cur === w.id ? null : cur));
                      setAeroPeek(null);
                    });
                  }}
                >
                  <button
                    type="button"
                    data-taskbar-win={w.id}
                    data-taskbar-app={w.appId}
                    onClick={() => {
                      setHoveredWinId(null);
                      setAeroPeek(null);
                      if (w.minimized) restore(w.id);
                      else if (isActive) minimize(w.id);
                      else focus(w.id);
                    }}
                    className="h-[30px] px-3 rounded flex items-center gap-2 min-w-[110px] max-w-[185px] text-xs cursor-pointer truncate transition-colors"
                    style={{
                      background: isActive
                        ? 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(56,189,248,0.22) 100%)'
                        : 'rgba(255,255,255,0.08)',
                      border: isActive
                        ? '1px solid rgba(186,230,253,0.65)'
                        : '1px solid rgba(255,255,255,0.16)',
                    }}
                  >
                    <EraIcon kind={APP_META[w.appId].icon} size={16} className="shrink-0" />
                    <span className="truncate">{w.title}</span>
                  </button>

                  {hoveredWinId === w.id && (
                    <TaskbarPeekPreview
                      era="vista"
                      windows={[w]}
                      onMouseEnterPopup={peekGrace.cancel}
                      onMouseLeavePopup={() => {
                        peekGrace.schedule(() => {
                          setHoveredWinId(null);
                          setAeroPeek(null);
                        });
                      }}
                      onFocus={(winId) => {
                        peekGrace.cancel();
                        setHoveredWinId(null);
                        setAeroPeek(null);
                        restore(winId);
                      }}
                      onClose={(winId) => {
                        peekGrace.cancel();
                        setHoveredWinId(null);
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

        {/* System Tray */}
        <EraSystemTray era="vista" />
      </div>
    </>
  );
};
