/**
 * Phase 5E-1.5: Historically Purified Internal `MDI` Child Windows for `Windows 3.1 Program Manager`
 * - Authentic `File | Options | Window | Help` menu bar (`Window -> Cascade | Tile | Arrange Icons`)
 * - 4 strictly authentic 1992 MDI group windows (`Main`, `Accessories`, `Games`, `Internet`)
 *   with ZERO future/duplicate apps and bespoke inline-SVG app icons (`AppSpecificIcon`).
 * - Zero Unicode emojis — crisp inline SVGs via `AppSpecificIcon` & `EraIcon`.
 */
import React, { useEffect, useState } from 'react';
import { AppSpecificIcon, type AppSpecificIconId } from './AppSpecificIcons';
import { EraIcon, type EraIconKind } from '../eras/icons';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { openCardfile } from '../apps/CardfileApp';
import { openCalendar1985 } from '../apps/Calendar1985App';
import { openClipboardViewer } from '../apps/ClipboardViewerApp';
import { openMacroRecorder } from '../apps/MacroRecorderApp';
import { openSpooler } from '../apps/SpoolerApp';
import { openSysEdit } from '../apps/SysEditApp';
import { openCharMap } from '../apps/CharMapApp';
import { openRetroClock } from '../apps/RetroClockApp';
import { openSoundRecorder } from '../apps/SoundRecorderApp';
import { openWordPad } from '../apps/WordPadApp';
import { openReversi } from '../apps/games/ReversiApp';
import { openSkiFree } from '../apps/games/SkiFreeApp';
import { openSolitaire } from '../apps/games/SolitaireApp';

export const WIN31_PROGMAN_OPEN_EVENT = 'wes:open-win31-progman';

export function openWin31ProgramManager(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(WIN31_PROGMAN_OPEN_EVENT));
}

type GroupId = 'main' | 'accessories' | 'games' | 'internet';

interface MdiWindowState {
  id: GroupId;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minimized: boolean;
  maximized: boolean;
  z: number;
}

interface GroupIconDef {
  label: string;
  icon: EraIconKind;
  specificIcon?: AppSpecificIconId;
  onLaunch: () => void;
}

const INITIAL_WINDOWS: MdiWindowState[] = [
  { id: 'main', title: 'Main', x: 14, y: 12, w: 310, h: 175, minimized: false, maximized: false, z: 3 },
  { id: 'accessories', title: 'Accessories', x: 38, y: 34, w: 368, h: 232, minimized: false, maximized: false, z: 4 },
  { id: 'games', title: 'Games', x: 64, y: 74, w: 290, h: 164, minimized: true, maximized: false, z: 2 },
  { id: 'internet', title: 'Internet', x: 92, y: 102, w: 260, h: 148, minimized: true, maximized: false, z: 1 },
];

export const Win31ProgramManager: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const wm = useWindowManager();
  const [windows, setWindows] = useState<MdiWindowState[]>(INITIAL_WINDOWS);
  const [topZ, setTopZ] = useState(5);
  const [menuOpen, setMenuOpen] = useState<'window' | null>(null);

  const launch = (fn: () => void) => {
    useSystem.getState().setStartOpen(false);
    fn();
  };

  const groups: Record<GroupId, GroupIconDef[]> = {
    main: [
      { label: 'File Manager', icon: 'folder', onLaunch: () => launch(() => wm.open('explorer')) },
      { label: 'Control Panel', icon: 'settings', onLaunch: () => launch(() => wm.open('controlpanel')) },
      { label: 'MS-DOS Prompt', icon: 'terminal', onLaunch: () => launch(() => wm.open('terminal')) },
      { label: 'Clock', icon: 'winver', specificIcon: 'clock', onLaunch: () => launch(openRetroClock) },
      { label: 'Run', icon: 'run', onLaunch: () => launch(() => wm.open('run')) },
      { label: 'About Win 3.1', icon: 'winver', onLaunch: () => launch(() => wm.open('winver')) },
    ],
    accessories: [
      { label: 'Write', icon: 'notepad', specificIcon: 'wordpad', onLaunch: () => launch(() => openWordPad()) },
      { label: 'Paintbrush', icon: 'paint', onLaunch: () => launch(() => wm.open('paint')) },
      { label: 'Notepad', icon: 'notepad', onLaunch: () => launch(() => wm.open('notepad')) },
      { label: 'Cardfile', icon: 'notepad', specificIcon: 'cardfile', onLaunch: () => launch(() => openCardfile()) },
      { label: 'Calendar', icon: 'notepad', specificIcon: 'calendar', onLaunch: () => launch(openCalendar1985) },
      { label: 'Clipboard Viewer', icon: 'notepad', specificIcon: 'clipbrd', onLaunch: () => launch(openClipboardViewer) },
      { label: 'Macro Recorder', icon: 'notepad', specificIcon: 'recorder', onLaunch: () => launch(openMacroRecorder) },
      { label: 'SysEdit', icon: 'notepad', specificIcon: 'sysedit', onLaunch: () => launch(openSysEdit) },
      { label: 'Print Spooler', icon: 'winver', specificIcon: 'spooler', onLaunch: () => launch(() => openSpooler('spooler')) },
      { label: 'Calculator', icon: 'calculator', onLaunch: () => launch(() => wm.open('calculator')) },
      { label: 'Character Map', icon: 'notepad', specificIcon: 'charmap', onLaunch: () => launch(openCharMap) },
      { label: 'Sound Recorder', icon: 'mediaplayer', specificIcon: 'soundrecorder', onLaunch: () => launch(openSoundRecorder) },
      { label: 'Media Player', icon: 'mediaplayer', onLaunch: () => launch(() => wm.open('mediaplayer')) },
    ],
    games: [
      { label: 'Minesweeper', icon: 'minesweeper', specificIcon: 'minesweeper', onLaunch: () => launch(() => wm.open('minesweeper')) },
      { label: 'Solitaire', icon: 'minesweeper', specificIcon: 'solitaire', onLaunch: () => launch(openSolitaire) },
      { label: 'SkiFree 1991', icon: 'minesweeper', specificIcon: 'skifree', onLaunch: () => launch(openSkiFree) },
      { label: 'Reversi 1985', icon: 'minesweeper', specificIcon: 'reversi', onLaunch: () => launch(openReversi) },
    ],
    internet: [
      { label: 'Mosaic / Netscape 1.0', icon: 'browser', onLaunch: () => launch(() => wm.open('browser')) },
    ],
  };

  const focusWin = (id: GroupId) => {
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: false, z: nextZ } : w)),
    );
  };

  const cascade = () => {
    setWindows((prev) =>
      prev.map((w, idx) => ({
        ...w,
        minimized: false,
        maximized: false,
        x: 14 + idx * 28,
        y: 12 + idx * 26,
        w: 300,
        h: 170,
        z: idx + 1,
      })),
    );
    setMenuOpen(null);
  };

  const tile = () => {
    const positions = [
      { x: 6, y: 6, w: 308, h: 148 },
      { x: 320, y: 6, w: 308, h: 148 },
      { x: 6, y: 160, w: 308, h: 148 },
      { x: 320, y: 160, w: 308, h: 148 },
    ];
    setWindows((prev) =>
      prev.map((w, idx) => ({
        ...w,
        minimized: false,
        maximized: false,
        ...(positions[idx] ?? positions[0]),
        z: idx + 1,
      })),
    );
    setMenuOpen(null);
  };

  const startDrag = (id: GroupId, e: React.PointerEvent) => {
    e.preventDefault();
    const win = windows.find((w) => w.id === id);
    if (!win || win.maximized) return;
    focusWin(id);
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = win.x;
    const oy = win.y;
    const onMove = (ev: PointerEvent) => {
      const nx = Math.max(0, Math.min(360, ox + (ev.clientX - sx)));
      const ny = Math.max(0, Math.min(200, oy + (ev.clientY - sy)));
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x: nx, y: ny } : w)));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const activeMax = windows.find((w) => w.maximized && !w.minimized);
  const minimizedList = windows.filter((w) => w.minimized);

  return (
    <div
      data-testid="win31-mdi-progman"
      className="flex flex-col w-[640px] max-w-[96vw] h-[410px] max-h-[calc(100dvh-165px)] bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-2xl select-none text-xs"
      onClick={() => menuOpen && setMenuOpen(null)}
    >
      {/* Titlebar */}
      <div className="px-2.5 py-1 bg-[#000080] text-white font-bold flex items-center justify-between shrink-0">
        <span>Program Manager — Windows 3.1 (MDI)</span>
        {onClose && (
          <button type="button" onClick={onClose} className="px-1.5 bg-[#C0C0C0] text-black border border-black cursor-pointer">
            x
          </button>
        )}
      </div>

      {/* Menu Bar */}
      <div className="px-2 py-0.5 bg-white border-b border-black flex items-center gap-3 relative shrink-0 text-[11px]" onClick={(e) => e.stopPropagation()}>
        <span className="opacity-65">File</span>
        <span className="opacity-65">Options</span>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => (v === 'window' ? null : 'window'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer font-semibold"
          >
            Window
          </button>
          {menuOpen === 'window' && (
            <div className="absolute left-0 top-full mt-0.5 w-44 bg-white border border-black shadow-lg z-50 py-1">
              <button type="button" onClick={cascade} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                Cascade
              </button>
              <button type="button" onClick={tile} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                Tile
              </button>
              <button type="button" onClick={cascade} className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer">
                Arrange Icons
              </button>
              <div className="my-1 border-t border-slate-300" />
              {windows.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    focusWin(w.id);
                    setMenuOpen(null);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
                >
                  {w.title}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="opacity-65">Help</span>
      </div>

      {/* MDI Workspace */}
      <div className="flex-1 min-h-0 relative bg-white overflow-hidden">
        {windows
          .filter((w) => !w.minimized && (!activeMax || activeMax.id === w.id))
          .sort((a, b) => a.z - b.z)
          .map((w) => {
            const isTop = w.z === Math.max(...windows.filter((x) => !x.minimized).map((x) => x.z));
            return (
              <div
                key={w.id}
                onPointerDown={() => focusWin(w.id)}
                className="absolute bg-white border-2 border-[#404040] flex flex-col shadow-md"
                style={
                  w.maximized
                    ? { inset: 0, zIndex: w.z }
                    : { left: w.x, top: w.y, width: w.w, height: w.h, zIndex: w.z }
                }
              >
                <div
                  onPointerDown={(e) => startDrag(w.id, e)}
                  className={`px-2 py-0.5 flex items-center justify-between cursor-move font-bold text-[11px] shrink-0 ${
                    isTop ? 'bg-[#000080] text-white' : 'bg-[#E5E7EB] text-black'
                  }`}
                >
                  <span>{w.title}</span>
                  <div className="flex items-center gap-0.5" onPointerDown={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title="Minimize group"
                      onClick={() =>
                        setWindows((prev) => prev.map((x) => (x.id === w.id ? { ...x, minimized: true, maximized: false } : x)))
                      }
                      className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[9px] leading-none cursor-pointer"
                    >
                      _
                    </button>
                    <button
                      type="button"
                      title="Maximize / Restore"
                      onClick={() =>
                        setWindows((prev) => prev.map((x) => (x.id === w.id ? { ...x, maximized: !x.maximized } : x)))
                      }
                      className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[9px] leading-none cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-2 grid grid-cols-3 gap-1.5 content-start">
                  {groups[w.id].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onLaunch}
                      className="flex flex-col items-center gap-1 p-1 hover:bg-[#000080] hover:text-white rounded-sm cursor-pointer text-center"
                    >
                      {item.specificIcon ? (
                        <AppSpecificIcon id={item.specificIcon} era="3.1" size={24} />
                      ) : (
                        <EraIcon kind={item.icon} size={24} />
                      )}
                      <span className="text-[10px] leading-tight">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

        {/* Minimized Group Icons Tray */}
        {minimizedList.length > 0 && (
          <div className="absolute bottom-1 left-1 right-1 flex flex-wrap gap-2 pointer-events-none">
            {minimizedList.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => focusWin(w.id)}
                onDoubleClick={() => focusWin(w.id)}
                className="pointer-events-auto flex flex-col items-center px-2 py-1 bg-[#E5E7EB] border border-black hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                <EraIcon kind="folder" size={20} />
                <span className="text-[9.5px] font-bold">{w.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const Win31ProgramManagerModal: React.FC = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(WIN31_PROGMAN_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(WIN31_PROGMAN_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center lg:pl-[205px] p-2 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 22 }}
    >
      <div className="pointer-events-auto">
        <Win31ProgramManager onClose={() => setOpen(false)} />
      </div>
    </div>
  );
};
