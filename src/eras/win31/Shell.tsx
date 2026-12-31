import React, { useRef, useState } from 'react';
import { APP_META } from '../../kernel/appMeta';
import { useEraSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFS_IDS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';
import { Z_LAYERS } from '../../kernel/zLayers';
import { AppSpecificIcon, type AppSpecificIconId } from '../../components/AppSpecificIcons';
import { EraIcon, EraIconKind } from '../icons';
import { getLauncherEntries, openSystemFolder } from '../shellActions';
import { EraStartMenu } from '../../shell/EraStartMenu';

type MdiGroupId = 'main' | 'accessories' | 'games' | 'internet';

interface ProgItem {
  id: string;
  label: string;
  icon: EraIconKind;
  specificIcon?: AppSpecificIconId;
  action: () => void;
}

export const Win31Shell: React.FC = () => {
  const windows = useWindowManager((s) => s.windows);
  const restore = useWindowManager((s) => s.restore);
  const open = useWindowManager((s) => s.open);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const [themeVariant, setThemeVariant] = useEraSetting('3.1', 'ThemeVariant', 'Windows Default');

  const [pmMinimized, setPmMinimized] = useState(false);
  const [pmPos, setPmPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.min(215, Math.max(12, window.innerWidth - 540)) : 215,
    y: 118,
  }));
  const [activeGroup, setActiveGroup] = useState<MdiGroupId>('main');
  const [layoutMode, setLayoutMode] = useState<'tabs' | 'tile'>('tabs');
  const [menuOpen, setMenuOpen] = useState<'file' | 'options' | 'window' | 'help' | null>(null);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  const minimizedWindows = windows.filter((w) => w.minimized);
  const entries = getLauncherEntries('3.1');

  const toItem = (e: ReturnType<typeof getLauncherEntries>[number]): ProgItem => ({
    id: e.id,
    label: e.label,
    icon: e.icon,
    specificIcon: e.specificIcon,
    action: e.onLaunch,
  });

  const isInternetEntry = (e: ReturnType<typeof getLauncherEntries>[number]) =>
    e.icon === 'browser' || /mosaic|netscape|internet/i.test(e.label);

  const groups: Record<MdiGroupId, { title: string; items: ProgItem[] }> = {
    main: {
      title: 'Main',
      items: [
        ...entries
          .filter((e) => (e.category === 'main' || e.category === 'system') && !isInternetEntry(e))
          .map(toItem),
        {
          id: 'dos-drive',
          label: 'C:\\ Directory',
          icon: 'drive-c',
          action: () => openSystemFolder(VFS_IDS.rootC),
        },
        {
          id: 'hot-dog-toggle',
          label: themeVariant === 'Hot Dog Stand' ? 'Classic Gray' : 'Hot Dog Stand!',
          icon: 'settings',
          action: () =>
            setThemeVariant(themeVariant === 'Hot Dog Stand' ? 'Windows Default' : 'Hot Dog Stand'),
        },
      ],
    },
    accessories: {
      title: 'Accessories',
      items: [
        ...entries
          .filter((e) => e.category === 'accessories' && !isInternetEntry(e))
          .map(toItem),
        {
          id: 'acc-docs',
          label: 'MYDOCS',
          icon: 'documents',
          action: () => openSystemFolder(VFS_IDS.documents),
        },
        {
          id: 'acc-pics',
          label: 'PICTURES',
          icon: 'pictures',
          action: () => openSystemFolder(VFS_IDS.pictures),
        },
      ],
    },
    games: {
      title: 'Games',
      items: entries.filter((e) => e.category === 'games').map(toItem),
    },
    internet: {
      title: 'Internet',
      items: entries.filter(isInternetEntry).map(toItem),
    },
  };

  const onPmTitleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pmPos.x, oy: pmPos.y };

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setPmPos({
        x: Math.max(8, Math.min(window.innerWidth - 220, dragRef.current.ox + (ev.clientX - dragRef.current.sx))),
        y: Math.max(8, Math.min(window.innerHeight - 90, dragRef.current.oy + (ev.clientY - dragRef.current.sy))),
      });
    };
    const onUp = (ev: PointerEvent) => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      dragRef.current = null;
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
  };

  return (
    <>
      <EraStartMenu era="3.1" />
      {/* Centered Program Manager MDI Shell */}
      {!pmMinimized && (
        <div
          data-testid="win31-program-manager"
          onPointerDown={() => {
            if (menuOpen) setMenuOpen(null);
          }}
          className="fixed flex flex-col border border-black shadow-none select-none"
          style={{
            left: pmPos.x,
            top: pmPos.y,
            width: Math.min(580, (typeof window !== 'undefined' ? window.innerWidth : 900) - 40),
            height: Math.min(435, (typeof window !== 'undefined' ? window.innerHeight : 768) - 145),
            zIndex: Z_LAYERS.windowBase - 1,
            background: 'var(--frame-bg)',
            color: 'var(--frame-fg)',
            outline: '3px solid #C0C0C0',
            border: '1px solid #000000',
          }}
        >
          {/* Win 3.1 Titlebar with Control Menu [—] and Triangular Arrow [▼] */}
          <div
            onPointerDown={onPmTitleDown}
            className="flex items-center justify-between h-[22px] px-1 border-b border-black"
            style={{ background: 'var(--title-active-bg)', color: 'var(--title-active-fg)' }}
          >
            <button
              type="button"
              title="Control Menu"
              onClick={() => setMenuOpen((m) => (m === 'file' ? null : 'file'))}
              className="w-4 h-4 bg-[#C0C0C0] text-black border border-black inline-flex items-center justify-center text-[10px] leading-none cursor-pointer"
            >
              —
            </button>
            <span className="font-bold text-xs tracking-wide">
              Program Manager - [{groups[activeGroup].title}]
            </span>
            <button
              type="button"
              title="Minimize Program Manager"
              onClick={() => setPmMinimized(true)}
              className="w-4 h-4 bg-[#C0C0C0] text-black border border-black inline-flex items-center justify-center text-[9px] leading-none cursor-pointer"
            >
              ▼
            </button>
          </div>

          {/* Menu Bar */}
          <div className="relative flex items-center gap-2 px-2 py-0.5 bg-white text-black border-b border-black text-xs">
            {(['file', 'options', 'window', 'help'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setMenuOpen((cur) => (cur === m ? null : m))}
                className={`px-1.5 py-0.5 capitalize cursor-pointer ${
                  menuOpen === m ? 'bg-[#000080] text-white' : 'hover:bg-black/10'
                }`}
              >
                {m}
              </button>
            ))}

            {menuOpen && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="win-menu absolute left-1 top-full w-48 py-1 border border-black z-30"
              >
                {menuOpen === 'file' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(null);
                        open('run');
                      }}
                      className="win-menu-item w-full text-left px-3 py-1"
                    >
                      Run...
                    </button>
                    <div className="my-1 border-t border-black/30" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(null);
                        setShutDownOpen(true);
                      }}
                      className="win-menu-item w-full text-left px-3 py-1"
                    >
                      Exit Windows...
                    </button>
                  </>
                )}
                {menuOpen === 'options' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(null);
                        setThemeVariant(
                          themeVariant === 'Hot Dog Stand' ? 'Windows Default' : 'Hot Dog Stand',
                        );
                      }}
                      className="win-menu-item w-full text-left px-3 py-1"
                    >
                      {themeVariant === 'Hot Dog Stand' ? '[x] ' : '[ ] '}Hot Dog Stand Theme
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(null);
                        open('settings');
                      }}
                      className="win-menu-item w-full text-left px-3 py-1"
                    >
                      Control Panel...
                    </button>
                  </>
                )}
                {menuOpen === 'window' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setLayoutMode('tabs');
                        setMenuOpen(null);
                      }}
                      className="win-menu-item w-full text-left px-3 py-1"
                    >
                      {layoutMode === 'tabs' ? '[x] ' : '[ ] '}Cascade Active Group
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLayoutMode('tile');
                        setMenuOpen(null);
                      }}
                      className="win-menu-item w-full text-left px-3 py-1"
                    >
                      {layoutMode === 'tile' ? '[x] ' : '[ ] '}Tile All MDI Groups
                    </button>
                    <div className="my-1 border-t border-black/30" />
                    {(['main', 'accessories', 'games', 'internet'] as MdiGroupId[]).map((gid, idx) => (
                      <button
                        key={gid}
                        type="button"
                        onClick={() => {
                          setActiveGroup(gid);
                          setLayoutMode('tabs');
                          setMenuOpen(null);
                        }}
                        className="win-menu-item w-full text-left px-3 py-1"
                      >
                        {activeGroup === gid ? '[x] ' : '[ ] '}{idx + 1} {groups[gid].title}
                      </button>
                    ))}
                  </>
                )}
                {menuOpen === 'help' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(null);
                      open('winver');
                    }}
                    className="win-menu-item w-full text-left px-3 py-1"
                  >
                    About Program Manager...
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Internal MDI Workspace */}
          <div className="flex-1 min-h-0 flex flex-col p-2 bg-[#808080] overflow-hidden gap-2">
            {layoutMode === 'tile' ? (
              <div className="flex-1 grid grid-cols-2 gap-1.5 min-h-0">
                {(['main', 'accessories', 'games', 'internet'] as MdiGroupId[]).map((gid) => (
                  <div
                    key={gid}
                    onClick={() => setActiveGroup(gid)}
                    className="flex flex-col bg-white text-black border border-black overflow-hidden"
                  >
                    <div
                      className="px-1.5 py-0.5 text-[11px] font-bold border-b border-black truncate"
                      style={{
                        background: activeGroup === gid ? 'var(--title-active-bg)' : '#FFFFFF',
                        color: activeGroup === gid ? 'var(--title-active-fg)' : '#000000',
                      }}
                    >
                      {groups[gid].title}
                    </div>
                    <div className="flex-1 overflow-auto p-1.5 flex flex-wrap content-start gap-2">
                      {groups[gid].items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onDoubleClick={item.action}
                          onClick={item.action}
                          className="w-16 flex flex-col items-center gap-0.5 p-1 hover:bg-[#000080] hover:text-white cursor-pointer"
                        >
                          {item.specificIcon ? (
                            <AppSpecificIcon id={item.specificIcon} era="3.1" size={26} />
                          ) : (
                            <EraIcon kind={item.icon} size={26} />
                          )}
                          <span className="text-[10px] text-center leading-tight line-clamp-2">
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Active MDI Child Window */}
                <div className="flex-1 min-h-0 flex flex-col bg-white text-black border border-black">
                  <div
                    className="flex items-center justify-between px-2 py-0.5 text-xs font-bold border-b border-black"
                    style={{ background: 'var(--title-active-bg)', color: 'var(--title-active-fg)' }}
                  >
                    <span>— {groups[activeGroup].title}</span>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('tile')}
                      className="px-1 bg-[#C0C0C0] text-black border border-black text-[10px] cursor-pointer"
                      title="Tile MDI Groups"
                    >
                      ▲
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 flex flex-wrap content-start gap-3">
                    {groups[activeGroup].items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onDoubleClick={item.action}
                        onClick={item.action}
                        className="w-20 flex flex-col items-center gap-1 p-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
                      >
                        {item.specificIcon ? (
                          <AppSpecificIcon id={item.specificIcon} era="3.1" size={30} />
                        ) : (
                          <EraIcon kind={item.icon} size={30} />
                        )}
                        <span className="text-[11px] text-center leading-tight">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Minimized MDI Group Icons Strip at Bottom of Program Manager */}
                <div className="flex items-center gap-3 px-1 pt-0.5">
                  {(['main', 'accessories', 'games', 'internet'] as MdiGroupId[])
                    .filter((g) => g !== activeGroup)
                    .map((gid) => (
                      <button
                        key={gid}
                        type="button"
                        onClick={() => setActiveGroup(gid)}
                        className="flex items-center gap-1.5 px-2 py-0.5 bg-[#C0C0C0] text-black border border-black text-[11px] cursor-pointer hover:bg-white"
                      >
                        <EraIcon kind="folder" size={16} />
                        <span>{groups[gid].title}</span>
                      </button>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bottom Desktop Edge Standalone Minimized App Icons */}
      {(pmMinimized || minimizedWindows.length > 0) && (
        <div
          data-testid="win31-desktop-icons-bar"
          className="fixed bottom-2 left-2 flex items-end gap-2 pointer-events-none"
          style={{ zIndex: Z_LAYERS.taskbar }}
        >
          {pmMinimized && (
            <button
              type="button"
              onClick={() => setPmMinimized(false)}
              className="pointer-events-auto flex flex-col items-center gap-1 px-2 py-1 bg-white text-black border border-black cursor-pointer"
            >
              <EraIcon kind="computer" size={26} />
              <span className="text-[10px] font-bold">ProgMan</span>
            </button>
          )}
          {minimizedWindows.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => restore(w.id)}
              className="pointer-events-auto flex flex-col items-center gap-1 px-2 py-1 bg-white text-black border border-black cursor-pointer"
            >
              <EraIcon kind={APP_META[w.appId].icon} size={26} />
              <span className="text-[10px] max-w-[80px] truncate">{w.title}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
};
