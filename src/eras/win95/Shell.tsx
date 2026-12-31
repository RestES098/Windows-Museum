import React, { useEffect, useState } from 'react';
import { AppSpecificIcon } from '../../components/AppSpecificIcons';
import { getSystemSettings, updateSystemSettings } from '../../system/systemSettingsStore';
import { APP_META } from '../../kernel/appMeta';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';
import { EraIcon } from '../icons';

export const Win95Shell: React.FC = () => {
  const startOpen = useSystem((s) => s.startOpen);
  const toggleStart = useSystem((s) => s.toggleStart);

  const windows = useWindowManager((s) => s.windows);
  const activeId = useWindowManager((s) => s.activeId);
  const focus = useWindowManager((s) => s.focus);
  const minimize = useWindowManager((s) => s.minimize);
  const restore = useWindowManager((s) => s.restore);
  const minimizeAll = useWindowManager((s) => s.minimizeAll);
  const open = useWindowManager((s) => s.open);

  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });

  useEffect(() => {
    const onEd = (ev: Event) => {
      const next = (ev as CustomEvent<'95' | '98'>).detail;
      if (next === '95' || next === '98') setWin9xEdition(next);
    };
    window.addEventListener('wes:win9x-edition', onEd);
    return () => window.removeEventListener('wes:win9x-edition', onEd);
  }, []);

  const bevelRaised: React.CSSProperties = {
    borderTop: '1px solid #FFFFFF',
    borderLeft: '1px solid #FFFFFF',
    borderRight: '1px solid #404040',
    borderBottom: '1px solid #404040',
    boxShadow: 'inset -1px -1px 0 #808080, inset 1px 1px 0 #DFDFDF',
  };

  const bevelSunken: React.CSSProperties = {
    borderTop: '1px solid #808080',
    borderLeft: '1px solid #808080',
    borderRight: '1px solid #FFFFFF',
    borderBottom: '1px solid #FFFFFF',
  };

  return (
    <>
      <EraStartMenu era="95" />

      {/* 28px Beveled Windows 95 / 98 Taskbar */}
      <div
        data-testid="win95-taskbar"
        className="fixed bottom-0 left-0 right-0 flex items-center justify-between px-1 select-none"
        style={{
          height: ERA_CONFIG['95'].taskbar.height,
          zIndex: Z_LAYERS.taskbar,
          background: 'var(--taskbar-bg)',
          color: 'var(--taskbar-fg)',
          borderTop: '1px solid #FFFFFF',
          boxShadow: 'inset 0 1px 0 #DFDFDF',
        }}
      >
        <div className="flex items-center gap-1 min-w-0 flex-1 h-full py-0.5">
          {/* Raised Start Button */}
          <button
            type="button"
            data-testid="start-button"
            onClick={toggleStart}
            className="h-[22px] px-2 flex items-center gap-1.5 font-bold text-xs cursor-pointer shrink-0"
            style={{
              background: 'var(--button-bg)',
              ...(startOpen ? bevelSunken : bevelRaised),
            }}
          >
            <EraIcon kind="winver" size={15} />
            <span>Start</span>
          </button>

          {/* Windows 98 Quick Launch Toolbar (Hidden on Classic Windows 95) */}
          {win9xEdition === '98' && (
            <>
              <div className="h-5 w-px bg-[#808080] border-r border-white mx-0.5 shrink-0" />
              <div
                data-testid="win98-quick-launch"
                className="flex items-center gap-0.5 shrink-0"
              >
                <button
                  type="button"
                  title="Show Desktop"
                  onClick={minimizeAll}
                  className="w-5 h-5 flex items-center justify-center hover:bg-white/40 cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <rect x="2" y="3" width="12" height="10" fill="#008080" stroke="#404040" strokeWidth="1" />
                    <rect x="3" y="4" width="7" height="5" fill="#FFFFFF" stroke="#000080" strokeWidth="1" />
                    <rect x="6" y="7" width="7" height="5" fill="#DFDFDF" stroke="#808080" strokeWidth="1" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="Internet Explorer"
                  data-taskbar-app="browser"
                  onClick={() => open('browser')}
                  className="w-5 h-5 flex items-center justify-center hover:bg-white/40 cursor-pointer"
                >
                  <EraIcon kind="browser" size={14} />
                </button>
                <button
                  type="button"
                  title="My Computer"
                  data-taskbar-app="explorer"
                  onClick={() => open('explorer')}
                  className="w-5 h-5 flex items-center justify-center hover:bg-white/40 cursor-pointer"
                >
                  <EraIcon kind="computer" size={14} />
                </button>
                <button
                  type="button"
                  title="Winamp 2.91"
                  data-taskbar-app="winamp"
                  onClick={() => open('winamp')}
                  className="w-5 h-5 flex items-center justify-center hover:bg-white/40 cursor-pointer"
                >
                  <AppSpecificIcon id="winamp" era="95" size={14} />
                </button>
                <button
                  type="button"
                  title="View Channels (Active Desktop Channel Bar)"
                  data-testid="win98-quicklaunch-channels"
                  onClick={() =>
                    updateSystemSettings({
                      win98ChannelBar: !getSystemSettings().win98ChannelBar,
                    })
                  }
                  className="w-5 h-5 flex items-center justify-center hover:bg-white/40 cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <rect x="2" y="3" width="12" height="10" rx="1" fill="#1F2937" stroke="#000000" strokeWidth="0.9" />
                    <path d="M5 10.5a4 4 0 0 1 6-3.4" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
                    <circle cx="8" cy="10.5" r="1.2" fill="#FACC15" />
                  </svg>
                </button>
              </div>
              <div className="h-5 w-px bg-[#808080] border-r border-white mx-0.5 shrink-0" />
            </>
          )}

          {/* Running Windows */}
          <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto">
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
                  className="h-[22px] px-2 flex items-center gap-1.5 min-w-[90px] max-w-[165px] text-xs cursor-pointer truncate"
                  style={{
                    background: isActive ? '#DFDFDF' : 'var(--button-bg)',
                    fontWeight: isActive ? 700 : 400,
                    ...(isActive ? bevelSunken : bevelRaised),
                  }}
                >
                  <EraIcon kind={APP_META[w.appId].icon} size={14} className="shrink-0" />
                  <span className="truncate">{w.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sunken System Tray */}
        <EraSystemTray era="95" />
      </div>
    </>
  );
};
