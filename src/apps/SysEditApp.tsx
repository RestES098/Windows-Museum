/**
 * Phase 5G-2A: Authentic `SysEdit` (`SYSEDIT.EXE` — Windows 3.1 / 95 / 98)
 * - 4-pane cascading MDI System Configuration Editor inside #808080 workspace:
 *   C:\AUTOEXEC.BAT, C:\CONFIG.SYS, C:\WINDOWS\WIN.INI, C:\WINDOWS\SYSTEM.INI
 * - Backed by real editable Shared VFS files (seeded on open if absent!)
 * - Working File -> Save / Save All, Window -> Cascade / Tile, dirty (*) indicator
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { claimTopZIndex } from '../system/windowStackStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import {
  VFS_WINDOWS_ID,
  createFile as vfsCreateFile,
  getNode as vfsGetNode,
  readFile as vfsReadFile,
  writeFile as vfsWriteFile,
} from '../system/vfsStore';

export const SYSEDIT_OPEN_EVENT = 'wes:open-sysedit';

export function openSysEdit(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SYSEDIT_OPEN_EVENT));
}

type PaneId = 'autoexec' | 'config' | 'winini' | 'systemini';

interface PaneSpec {
  id: PaneId;
  title: string;
  fileName: string;
  parentId: string;
  defaultContent: string;
}

const PANE_SPECS: PaneSpec[] = [
  {
    id: 'autoexec',
    title: 'C:\\AUTOEXEC.BAT',
    fileName: 'AUTOEXEC.BAT',
    parentId: VFS_IDS.rootC,
    defaultContent: [
      '@ECHO OFF',
      'PROMPT $P$G',
      'PATH C:\\WINDOWS;C:\\DOS;C:\\MUSEUM',
      'SET TEMP=C:\\TEMP',
      'LH C:\\DOS\\SMARTDRV.EXE /X',
      'LH C:\\DOS\\MSCDEX.EXE /D:MSCD001',
      'LH C:\\MOUSE\\MOUSE.COM',
      'REM Windows Museum · Collector\'s Edition Environment Ready',
    ].join('\n'),
  },
  {
    id: 'config',
    title: 'C:\\CONFIG.SYS',
    fileName: 'CONFIG.SYS',
    parentId: VFS_IDS.rootC,
    defaultContent: [
      'DEVICE=C:\\WINDOWS\\HIMEM.SYS',
      'DEVICE=C:\\WINDOWS\\EMM386.EXE NOEMS',
      'DOS=HIGH,UMB',
      'FILES=40',
      'BUFFERS=20',
      'STACKS=9,256',
      'SHELL=C:\\COMMAND.COM C:\\ /P',
    ].join('\n'),
  },
  {
    id: 'winini',
    title: 'C:\\WINDOWS\\WIN.INI',
    fileName: 'WIN.INI',
    parentId: VFS_WINDOWS_ID,
    defaultContent: [
      '[windows]',
      'load=',
      'run=',
      'Beep=yes',
      'Spooler=yes',
      'NullPort=None',
      'DoubleClickSpeed=452',
      '',
      '[Desktop]',
      'Wallpaper=(None)',
      'TileWallpaper=1',
      'Pattern=(None)',
      '',
      '[Museum]',
      'Edition=Windows Museum · Collector\'s Edition',
      'Curator=Hossein Eslami',
    ].join('\n'),
  },
  {
    id: 'systemini',
    title: 'C:\\WINDOWS\\SYSTEM.INI',
    fileName: 'SYSTEM.INI',
    parentId: VFS_WINDOWS_ID,
    defaultContent: [
      '[boot]',
      'shell=progman.exe',
      'mouse.drv=mouse.drv',
      'display.drv=vga.drv',
      'sound.drv=mmsound.drv',
      'system.drv=system.drv',
      '',
      '[386Enh]',
      '32BitDiskAccess=ON',
      'EGA80WOA.FON=EGA80WOA.FON',
      'MaxBPs=768',
      'MinTimeSlice=20',
    ].join('\n'),
  },
];

interface PaneState {
  id: PaneId;
  nodeId: string | null;
  content: string;
  dirty: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

function resolveOrSeedNode(spec: PaneSpec): { nodeId: string | null; content: string } {
  const tryPaths =
    spec.parentId === VFS_IDS.rootC
      ? [`C:\\${spec.fileName}`, `C:/${spec.fileName}`]
      : [`C:\\WINDOWS\\${spec.fileName}`, `C:/WINDOWS/${spec.fileName}`];
  for (const p of tryPaths) {
    const existing = vfsGetNode(p);
    if (existing && existing.kind === 'file') {
      return { nodeId: existing.id, content: vfsReadFile(existing.id) ?? spec.defaultContent };
    }
  }
  const parentExists = vfsGetNode(spec.parentId);
  const targetParent = parentExists ? spec.parentId : VFS_IDS.rootC;
  const created = vfsCreateFile(targetParent, spec.fileName, spec.defaultContent, 'text');
  return { nodeId: created ? created.id : null, content: spec.defaultContent };
}

function cascadeRects(): Array<Pick<PaneState, 'x' | 'y' | 'w' | 'h' | 'z'>> {
  return PANE_SPECS.map((_, idx) => ({
    x: 10 + idx * 24,
    y: 10 + idx * 22,
    w: 440,
    h: 230,
    z: idx + 1,
  }));
}

function tileRects(): Array<Pick<PaneState, 'x' | 'y' | 'w' | 'h' | 'z'>> {
  return [
    { x: 4, y: 4, w: 282, h: 158, z: 1 },
    { x: 290, y: 4, w: 282, h: 158, z: 2 },
    { x: 4, y: 166, w: 282, h: 158, z: 3 },
    { x: 290, y: 166, w: 282, h: 158, z: 4 },
  ];
}

export const SysEditApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [pos, setPos] = useState({ x: 66, y: 66 });
  const [panes, setPanes] = useState<PaneState[]>([]);
  const [topZ, setTopZ] = useState(5);
  const [openMenu, setOpenMenu] = useState<'file' | 'window' | null>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const onOpen = () => {
      const rects = cascadeRects();
      const loaded: PaneState[] = PANE_SPECS.map((spec, idx) => {
        const res = resolveOrSeedNode(spec);
        return {
          id: spec.id,
          nodeId: res.nodeId,
          content: res.content,
          dirty: false,
          ...rects[idx],
        };
      });
      setPanes(loaded);
      setTopZ(5);
      setOpenMenu(null);
      setZIndex(claimTopZIndex());
      setOpen(true);
    };
    window.addEventListener(SYSEDIT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(SYSEDIT_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const isWin1 = era === '1.0';
  const highestZ = panes.reduce((m, p) => Math.max(m, p.z), 0);
  const activePane = panes.find((p) => p.z === highestZ) ?? panes[0];

  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = pos.x;
    const oy = pos.y;
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: Math.max(4, Math.min(window.innerWidth - 300, ox + (ev.clientX - sx))),
        y: Math.max(24, Math.min(window.innerHeight - 180, oy + (ev.clientY - sy))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const focusPane = (id: PaneId) => {
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    setPanes((prev) => prev.map((p) => (p.id === id ? { ...p, z: nextZ } : p)));
  };

  const savePane = (pane: PaneState) => {
    const spec = PANE_SPECS.find((s) => s.id === pane.id);
    if (!spec) return;
    if (pane.nodeId) {
      vfsWriteFile(pane.nodeId, pane.content);
    } else {
      const parent = vfsGetNode(spec.parentId) ? spec.parentId : VFS_IDS.rootC;
      const created = vfsCreateFile(parent, spec.fileName, pane.content, 'text');
      if (created) {
        setPanes((prev) => prev.map((p) => (p.id === pane.id ? { ...p, nodeId: created.id, dirty: false } : p)));
        return;
      }
    }
    setPanes((prev) => prev.map((p) => (p.id === pane.id ? { ...p, dirty: false } : p)));
    setStatus(isFa ? `ذخیره شد: ${spec.title}` : `Saved ${spec.title}`);
  };

  const saveAll = () => {
    panes.forEach((p) => savePane(p));
    emitOsNotification({
      title: isFa ? 'تنظیمات سیستم ذخیره شد' : 'SysEdit Saved',
      body: 'AUTOEXEC.BAT, CONFIG.SYS, WIN.INI, SYSTEM.INI',
      appName: 'SYSEDIT.EXE',
      iconKind: 'system',
    });
    setStatus(isFa ? 'تمام ۴ فایل پیکربندی در VFS ذخیره شدند' : 'All 4 config files saved to Shared VFS');
    setOpenMenu(null);
  };

  const applyLayout = (mode: 'cascade' | 'tile') => {
    const rects = mode === 'cascade' ? cascadeRects() : tileRects();
    setPanes((prev) => prev.map((p, idx) => ({ ...p, ...rects[idx] })));
    setOpenMenu(null);
  };

  return (
    <div
      data-testid="sysedit-app"
      className="fixed w-[584px] max-w-[97vw] h-[418px] max-h-[85dvh] flex flex-col select-none text-xs text-black bg-[#C0C0C0]"
      style={{
        left: pos.x,
        top: Math.max(56, pos.y),
        zIndex,
        border: isWin1 ? '2px solid #000000' : '2px outset #FFFFFF',
        boxShadow: isWin1 ? '4px 4px 0 #000000' : '3px 3px 0 rgba(0,0,0,0.45)',
      }}
      onPointerDown={() => setZIndex(claimTopZIndex())}
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Titlebar */}
      <div
        onPointerDown={startDrag}
        className="px-2 py-1 flex items-center justify-between text-white font-bold cursor-move shrink-0"
        style={{ background: isWin1 ? '#0000AA' : '#000080' }}
      >
        <div className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="1.5" y="1.5" width="9" height="9" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
            <rect x="3.5" y="3.5" width="9" height="9" fill="#E2E8F0" stroke="#000000" strokeWidth="1" />
            <rect x="5.5" y="5.5" width="9" height="9" fill="#FFFFFF" stroke="#000080" strokeWidth="1" />
            <rect x="5.5" y="5.5" width="9" height="2.4" fill="#000080" />
          </svg>
          <span>{isFa ? 'ویرایشگر پیکربندی سیستم (SYSEDIT.EXE)' : 'System Configuration Editor'}</span>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setOpen(false)}
          className="px-1.5 bg-[#C0C0C0] text-black border border-black font-bold leading-tight cursor-pointer"
        >
          x
        </button>
      </div>

      {/* Menu Bar */}
      <div
        className="px-1.5 py-0.5 bg-[#E5E7EB] border-b border-black flex items-center gap-2 relative shrink-0 text-[11px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'file' ? null : 'file'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full w-40 bg-white border border-black shadow-md z-40 py-0.5">
              <button
                type="button"
                onClick={() => {
                  if (activePane) savePane(activePane);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Save Active
              </button>
              <button
                type="button"
                onClick={saveAll}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Save All
              </button>
              <div className="my-0.5 border-t border-slate-300" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'window' ? null : 'window'))}
            className="px-1.5 hover:bg-[#000080] hover:text-white cursor-pointer"
          >
            Window
          </button>
          {openMenu === 'window' && (
            <div className="absolute left-0 top-full w-44 bg-white border border-black shadow-md z-40 py-0.5">
              <button
                type="button"
                onClick={() => applyLayout('cascade')}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Cascade
              </button>
              <button
                type="button"
                onClick={() => applyLayout('tile')}
                className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Tile
              </button>
              <div className="my-0.5 border-t border-slate-300" />
              {PANE_SPECS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    focusPane(s.id);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#000080] hover:text-white cursor-pointer text-[10px]"
                >
                  {s.title}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => applyLayout('cascade')}
            className="px-1.5 bg-[#D4D0C8] border border-black text-[10px] cursor-pointer hover:bg-white"
          >
            Cascade
          </button>
          <button
            type="button"
            onClick={() => applyLayout('tile')}
            className="px-1.5 bg-[#D4D0C8] border border-black text-[10px] cursor-pointer hover:bg-white"
          >
            Tile
          </button>
          <button
            type="button"
            onClick={saveAll}
            className="px-2 bg-[#000080] text-white border border-black text-[10px] cursor-pointer font-bold"
          >
            Save All
          </button>
        </div>
      </div>

      {/* MDI Workspace */}
      <div className="flex-1 min-h-0 relative bg-[#808080] overflow-auto">
        {panes
          .slice()
          .sort((a, b) => a.z - b.z)
          .map((pane) => {
            const spec = PANE_SPECS.find((s) => s.id === pane.id)!;
            const isTop = pane.z === highestZ;
            return (
              <div
                key={pane.id}
                onPointerDown={() => focusPane(pane.id)}
                className="absolute flex flex-col bg-white border-2 border-black shadow-md"
                style={{
                  left: pane.x,
                  top: pane.y,
                  width: pane.w,
                  maxWidth: 'calc(100% - 10px)',
                  height: pane.h,
                  zIndex: pane.z,
                }}
              >
                <div
                  className={`px-2 py-0.5 flex items-center justify-between text-[10.5px] font-bold shrink-0 ${
                    isTop ? 'bg-[#000080] text-white' : 'bg-[#D4D0C8] text-black'
                  }`}
                >
                  <span>
                    {spec.title}
                    {pane.dirty ? ' *' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      savePane(pane);
                    }}
                    className="px-1.5 bg-[#C0C0C0] text-black border border-black text-[9px] cursor-pointer"
                  >
                    Save
                  </button>
                </div>
                <textarea
                  value={pane.content}
                  onFocus={() => focusPane(pane.id)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPanes((prev) => prev.map((p) => (p.id === pane.id ? { ...p, content: val, dirty: true } : p)));
                  }}
                  spellCheck={false}
                  className="flex-1 w-full p-1.5 font-mono text-[11px] leading-snug bg-white text-black outline-none resize-none select-text"
                />
              </div>
            );
          })}
      </div>

      {/* Status Bar */}
      <div className="px-2 py-0.5 bg-[#D4D0C8] border-t border-black flex items-center justify-between text-[10px] shrink-0">
        <span className="truncate">{status || (isFa ? 'متصل به فایل‌های واقعی Shared VFS' : 'Live-backed by Shared VFS (C:\\ & C:\\WINDOWS)')}</span>
        <span className="font-mono shrink-0">SYSEDIT.EXE</span>
      </div>
    </div>
  );
};
