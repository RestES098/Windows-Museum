import React, { useEffect, useState } from 'react';
import { AppSpecificIcon } from '../../components/AppSpecificIcons';
import { APP_META } from '../../kernel/appMeta';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import { VFS_IDS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { EraIcon } from '../icons';
import { getLauncherEntries, openSystemFolder } from '../shellActions';
import { EraStartMenu } from '../../shell/EraStartMenu';
import { EraSystemTray } from '../../shell/EraSystemTray';

export const Win1Shell: React.FC = () => {
  const windows = useWindowManager((s) => s.windows);
  const restore = useWindowManager((s) => s.restore);
  const open = useWindowManager((s) => s.open);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const [menuOpen, setMenuOpen] = useState<'file' | 'special' | null>(null);
  const [standaloneMin, setStandaloneMin] = useState<Array<{ id: string; title: string }>>([]);

  useEffect(() => {
    const onTrayChanged = (ev: Event) => {
      const detail = (ev as CustomEvent<{ id: string; title: string; open: boolean; minimized: boolean }>).detail;
      if (!detail || !detail.id) return;
      setStandaloneMin((prev) => {
        const rest = prev.filter((item) => item.id !== detail.id);
        if (detail.open && detail.minimized) {
          return [...rest, { id: detail.id, title: detail.title || detail.id }];
        }
        return rest;
      });
    };
    window.addEventListener('wes:standalone-tray-changed', onTrayChanged);
    return () => window.removeEventListener('wes:standalone-tray-changed', onTrayChanged);
  }, []);

  const minimized = windows.filter((w) => w.minimized);
  const apps = getLauncherEntries('1.0');
  const totalMinimized = minimized.length + standaloneMin.length;

  const handleTileWindows = () => {
    const wm = useWindowManager.getState();
    const visibleCount = wm.windows.filter((w) => !w.minimized).length;
    if (visibleCount < 2) {
      const toRestore = wm.windows.filter((w) => w.minimized).slice(0, 2 - visibleCount);
      for (const w of toRestore) wm.restore(w.id);
    }
    wm.setTileRatio(0.5);
    setMenuOpen(null);
  };

  return (
    <>
      <EraStartMenu era="1.0" />
      <div
        data-testid="win1-shell"
      className="fixed bottom-0 left-0 right-0 flex items-center justify-between px-2 border-t-2 border-black select-none"
      style={{
        height: ERA_CONFIG['1.0'].taskbar.height,
        zIndex: Z_LAYERS.taskbar,
        background: 'var(--taskbar-bg)',
        color: '#000000',
      }}
    >
      {/* MS-DOS Executive Quick Command Strip */}
      <div className="relative flex items-center gap-1.5 bg-white border-2 border-black px-2 py-1 shrink-0">
        <span className="font-bold bg-[#0000AA] text-white px-1.5 py-0.5 text-[11px]">
          MS-DOS EXEC
        </span>

        <button
          type="button"
          data-testid="win1-programs-btn"
          onClick={() => setMenuOpen((m) => (m === 'file' ? null : 'file'))}
          className={`px-2 py-0.5 border border-black text-xs cursor-pointer ${
            menuOpen === 'file' ? 'bg-[#0000AA] text-white' : 'bg-white text-black hover:bg-[#00AAAA]'
          }`}
        >
          Programs ▴
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((m) => (m === 'special' ? null : 'special'))}
          className={`px-2 py-0.5 border border-black text-xs cursor-pointer ${
            menuOpen === 'special' ? 'bg-[#0000AA] text-white' : 'bg-white text-black hover:bg-[#00AAAA]'
          }`}
        >
          Special ▴
        </button>

        <button
          type="button"
          data-testid="win1-tile-btn"
          title="Tile open windows side-by-side"
          onClick={handleTileWindows}
          className="px-2 py-0.5 border border-black text-xs cursor-pointer bg-white text-black hover:bg-[#00AAAA] flex items-center gap-1"
        >
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <rect x="1" y="1" width="10" height="10" />
            <line x1="6" y1="1" x2="6" y2="11" />
          </svg>
          <span>Tile</span>
        </button>

        {menuOpen === 'file' && (
          <div
            className="absolute bottom-full left-0 mb-1 w-52 bg-white text-black border-2 border-black py-1"
            style={{ zIndex: Z_LAYERS.startMenu }}
          >
            {apps.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setMenuOpen(null);
                  entry.onLaunch();
                }}
                className="w-full flex items-center gap-2 px-3 py-1 text-left text-xs hover:bg-[#0000AA] hover:text-white cursor-pointer"
              >
                <EraIcon kind={entry.icon} size={16} />
                <span>{entry.label}</span>
              </button>
            ))}
          </div>
        )}

        {menuOpen === 'special' && (
          <div
            className="absolute bottom-full left-24 mb-1 w-52 bg-white text-black border-2 border-black py-1"
            style={{ zIndex: Z_LAYERS.startMenu }}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(null);
                openSystemFolder(VFS_IDS.rootC);
              }}
              className="w-full text-left px-3 py-1 text-xs hover:bg-[#0000AA] hover:text-white cursor-pointer"
            >
              Change Drive [C:\]
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(null);
                openSystemFolder(VFS_IDS.rootD);
              }}
              className="w-full text-left px-3 py-1 text-xs hover:bg-[#0000AA] hover:text-white cursor-pointer"
            >
              Change Drive [D:\]
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(null);
                open('run');
              }}
              className="w-full text-left px-3 py-1 text-xs hover:bg-[#0000AA] hover:text-white cursor-pointer"
            >
              Run Command...
            </button>
            <div className="my-1 border-t border-black" />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(null);
                setShutDownOpen(true);
              }}
              className="w-full text-left px-3 py-1 text-xs hover:bg-[#0000AA] hover:text-white cursor-pointer"
            >
              End Session...
            </button>
          </div>
        )}
      </div>

      {/* Minimized App Icon Tray */}
      <div
        data-testid="win1-icon-tray"
        className="flex-1 flex items-center gap-2 px-3 overflow-x-auto"
      >
        {totalMinimized === 0 ? (
          <span className="text-xs text-black/80 font-bold">
            [ICON TRAY — Minimize windows to park icons here]
          </span>
        ) : (
          <>
            {minimized.map((w) => (
              <button
                key={w.id}
                type="button"
                data-testid={`win1-tray-item-${w.appId}`}
                onClick={() => restore(w.id)}
                className="flex flex-col items-center justify-center px-2 py-0.5 bg-white text-black border-2 border-black shadow-[1px_1px_0_#000] hover:bg-[#0000AA] hover:text-white cursor-pointer shrink-0"
                title={`Restore ${w.title}`}
              >
                <EraIcon kind={APP_META[w.appId].icon} size={20} era="1.0" />
                <span className="text-[10px] font-bold max-w-[78px] truncate">{w.title}</span>
              </button>
            ))}
            {standaloneMin.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`win1-tray-item-${item.id}`}
                onClick={() => {
                  if (item.id === 'wordpad') {
                    window.dispatchEvent(new CustomEvent('wes:wordpad-restore'));
                  }
                }}
                className="flex flex-col items-center justify-center px-2 py-0.5 bg-white text-black border-2 border-black shadow-[1px_1px_0_#000] hover:bg-[#0000AA] hover:text-white cursor-pointer shrink-0"
                title={`Restore ${item.title}`}
              >
                <AppSpecificIcon id={item.id === 'wordpad' ? 'wordpad' : 'clock'} era="1.0" size={20} />
                <span className="text-[10px] font-bold max-w-[78px] truncate">{item.title}</span>
              </button>
            ))}
          </>
        )}
      </div>

      {/* Monospace Clock + Language Tray */}
      <EraSystemTray era="1.0" />
      </div>
    </>
  );
};
