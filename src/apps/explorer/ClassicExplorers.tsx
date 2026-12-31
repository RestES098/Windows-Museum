/**
 * Phase 5A-F4: Authentic Classic Explorers (Win 1.0, Win 3.1, Win 95/98 SE, Win XP)
 * Zero Unicode emojis — bespoke crisp inline SVGs, native View dropdowns synced to SystemSettingsStore,
 * unified era storageSpec capacities, real Optical/Floppy/USB drives & live Pie Chart!
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playFloppySeek } from '../../audio/retroBootAudio';
import { soundEngine } from '../../audio/soundEngine';
import { AdaptiveDrawerLayout } from '../../components/AdaptiveDrawerLayout';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../../components/EraFileIcons';
import { useRealismStore } from '../../components/realismStore';
import { XpRoverCompanion } from '../../components/XpRoverCompanion';
import { XpRoverArt } from '../../components/XpSearchCompanions';
import { useEraSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { VFSNode } from '../../kernel/types';
import { getChildren, getDisplayName, getNodeSizeBytes, VFS_IDS } from '../../kernel/vfs';
import { VFS_PARTITION_D_ID, VFS_PARTITION_E_ID } from '../../system/vfsStore';
import { useWindowManager } from '../../kernel/windowManager';
import { useFileClipboard } from '../../system/fileClipboard';
import { createFile as vfsCreateFile, formatBytes, getVfsPath } from '../../system/vfsStore';
import { useUserProfile } from '../../data/eraAvatars';
import { openDialUpNetworking } from '../DialUpNetworkingApp';
import { openPrintersFolder } from '../PrintersFolderApp';
import {
  FloppyDriveSVG,
  OpticalDriveSVG,
  UsbDriveSVG,
  Win98ItemSVG,
  Win98PieChartSVG,
  WinXPItemSVG,
} from './explorerArt';
import { makeExplorerLongPressProps, renderSmartFilename, type ExplorerController } from './types';

function fmtLabel(ctrl: ExplorerController, item: VFSNode): string {
  const raw = getDisplayName(item, ctrl.era);
  return ctrl.formatLabel ? ctrl.formatLabel(raw, item.kind) : raw;
}

function renderVfsList(ctrl: ExplorerController, itemTextClass = 'text-black') {
  if (ctrl.items.length === 0) {
    return <div className="p-6 text-xs text-neutral-500">This folder is empty.</div>;
  }
  return (
    <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 content-start">
      {ctrl.items.map((item) => {
        const selected = ctrl.selectedIds?.includes(item.id) ?? ctrl.selectedId === item.id;
        const cutGhosted = ctrl.cutIds?.includes(item.id) ?? false;
        const isHidden = Boolean(item.props?.hiddenSystem);
        const label = fmtLabel(ctrl, item);
        const kind =
          item.id === VFS_IDS.rootC ||
          item.id === VFS_PARTITION_D_ID ||
          item.id === VFS_PARTITION_E_ID ||
          item.kind === 'drive'
            ? 'hdd'
            : item.kind === 'folder'
              ? 'folder'
              : 'file';
        const lp = makeExplorerLongPressProps((cx, cy) => {
          const fake = { clientX: cx, clientY: cy, preventDefault() {}, stopPropagation() {} } as unknown as React.MouseEvent;
          ctrl.openContextMenu(fake, item);
        });
        return (
          <div
            key={item.id}
            data-vfs-item-id={item.id}
            onClick={(e) => {
              if (lp.didFireLongPress()) return;
              e.stopPropagation();
              ctrl.setSelectedId(item.id);
              if (ctrl.singleClickOpen && !isHidden) ctrl.handleItemOpen(item);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (!ctrl.singleClickOpen && !isHidden) ctrl.handleItemOpen(item);
            }}
            onContextMenu={(e) => ctrl.openContextMenu(e, item)}
            onTouchStart={lp.onTouchStart}
            onTouchMove={lp.onTouchMove}
            onTouchEnd={lp.onTouchEnd}
            onTouchCancel={lp.onTouchCancel}
            className={`flex flex-col items-center p-1.5 cursor-pointer select-none group ${
              cutGhosted || isHidden ? 'opacity-55' : ''
            } ${
              selected ? 'bg-[#000080] text-white outline-1 outline-dotted outline-white' : `${itemTextClass} hover:bg-black/5`
            }`}
          >
            {item.id === VFS_IDS.rootD ? (
              <OpticalDriveSVG size={ctrl.era === 'xp' ? 38 : 34} />
            ) : kind === 'hdd' ? (
              ctrl.era === 'xp' ? <WinXPItemSVG kind="hdd" size={36} /> : <Win98ItemSVG kind="hdd" size={32} />
            ) : item.kind === 'folder' ? (
              <EraSpecialFolderIcon
                era={ctrl.era}
                folderKind={detectSpecialFolderKind(item)}
                populated={Object.values(ctrl.nodes).some((n) => n.parentId === item.id)}
                size={ctrl.era === 'xp' ? 38 : 34}
              />
            ) : (
              <EraFileIcon era={ctrl.era} node={item} size={ctrl.era === 'xp' ? 36 : 32} />
            )}
            {ctrl.renamingId === item.id ? (
              <input
                autoFocus
                value={ctrl.renameDraft}
                onChange={(e) => ctrl.setRenameDraft(e.target.value)}
                onBlur={() => ctrl.commitRename(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') ctrl.commitRename(item.id);
                  if (e.key === 'Escape') ctrl.cancelRename();
                }}
                className="w-full mt-1 px-1 text-[11px] bg-white text-black border border-black outline-none"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className={`mt-1 text-[11px] text-center leading-snug break-normal w-full line-clamp-2 ${ctrl.singleClickOpen ? 'group-hover:underline' : ''}`}>
                {renderSmartFilename(label)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 1. WINDOWS 1.0 — MS-DOS EXECUTIVE (Authentic 1985: A: & C: only, ZERO D:/E:)
 * ========================================================================== */
const WIN1_ROOT_ENTRIES: Array<{ name: string; isDir: boolean; hidden?: boolean }> = [
  { name: 'WINDOWS', isDir: true },
  { name: 'DOS', isDir: true },
  { name: 'DESKTOP', isDir: true },
  { name: 'MYDOCS', isDir: true },
  { name: 'WIN.COM', isDir: false },
  { name: 'COMMAND.COM', isDir: false },
  { name: 'CONTROL.EXE', isDir: false },
  { name: 'NOTEPAD.EXE', isDir: false },
  { name: 'CONFIG.SYS', isDir: false },
  { name: 'AUTOEXEC.BAT', isDir: false },
  { name: 'IO.SYS', isDir: false, hidden: true },
  { name: 'MSDOS.SYS', isDir: false, hidden: true },
];

export const Win1Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const [viewOpen, setViewOpen] = useState(false);
  const [specialOpen, setSpecialOpen] = useState(false);
  const [selName, setSelName] = useState<string | null>(null);
  const [volLabel, setVolLabel] = useState('MS-DOS_310');
  const [win1Dialog, setWin1Dialog] = useState<'none' | 'mkdir' | 'label' | 'format'>('none');
  const [draft, setDraft] = useState('');
  const [formatPct, setFormatPct] = useState(0);
  const [formatting, setFormatting] = useState(false);
  const formatTimerRef = useRef<number | null>(null);
  const freeLabel = ctrl.storageSpec?.cFreeLabel ?? '12.4 MB';

  useEffect(() => {
    return () => {
      if (formatTimerRef.current !== null) window.clearInterval(formatTimerRef.current);
    };
  }, []);

  const startFormatA = () => {
    if (formatting) return;
    setFormatting(true);
    setFormatPct(0);
    playFloppySeek();
    let pct = 0;
    formatTimerRef.current = window.setInterval(() => {
      pct += 10;
      setFormatPct(Math.min(100, pct));
      if (pct === 40 || pct === 80) playFloppySeek();
      if (pct >= 100) {
        if (formatTimerRef.current !== null) {
          window.clearInterval(formatTimerRef.current);
          formatTimerRef.current = null;
        }
        setFormatting(false);
      }
    }, 160);
  };

  const launchWin1Entry = (item: { name: string; isDir: boolean; node?: VFSNode }) => {
    if (item.node) {
      ctrl.handleItemOpen(item.node);
      return;
    }
    const upper = item.name.toUpperCase();
    const wm = useWindowManager.getState();
    if (upper === 'CONTROL.EXE') {
      wm.open('controlpanel');
      return;
    }
    if (upper === 'NOTEPAD.EXE') {
      wm.open('notepad');
      return;
    }
    if (upper === 'WIN.COM') {
      wm.open('winver');
      return;
    }
    if (upper === 'COMMAND.COM') {
      wm.open('terminal');
      return;
    }
    if (upper === 'CONFIG.SYS' || upper === 'AUTOEXEC.BAT') {
      const existing = Object.values(ctrl.nodes).find(
        (n) => n.parentId === VFS_IDS.rootC && n.name.toUpperCase() === upper,
      );
      if (existing) {
        wm.open('notepad', { fileId: existing.id });
        return;
      }
      const defaultContent =
        upper === 'CONFIG.SYS'
          ? 'FILES=20\nBUFFERS=15\nDEVICE=C:\\DOS\\ANSI.SYS\nLASTDRIVE=E\n'
          : '@ECHO OFF\nPROMPT $P$G\nPATH C:\\DOS;C:\\WINDOWS\nVER\nWIN\n';
      const created = vfsCreateFile(VFS_IDS.rootC, upper, defaultContent, 'text');
      if (created) wm.open('notepad', { fileId: created.id });
      return;
    }
    if (upper === 'DESKTOP') {
      ctrl.navigateTo(VFS_IDS.desktop);
      return;
    }
    if (upper === 'MYDOCS') {
      ctrl.navigateTo(VFS_IDS.documents);
      return;
    }
    if (upper === 'WINDOWS' || upper === 'DOS') {
      ctrl.navigateTo(VFS_IDS.rootC);
      return;
    }
    if (upper === 'IO.SYS' || upper === 'MSDOS.SYS') {
      wm.open('notepad', {
        initialContent: `[SYSTEM FILE — ${upper}]\nMS-DOS 3.10 Kernel Module (1985)\nRead-only system boot component.`,
      });
    }
  };

  const entries = useMemo(() => {
    const base = WIN1_ROOT_ENTRIES.filter((e) => !e.hidden || ctrl.showHiddenFiles);
    const vfsExtra =
      ctrl.currentId === VFS_IDS.computer || ctrl.currentId === VFS_IDS.rootC
        ? getChildren(ctrl.nodes, VFS_IDS.rootC, '1.0')
            .filter((n) => !/system32|recycled/i.test(n.name))
            .map((n) => ({ name: fmtLabel(ctrl, n), isDir: n.kind === 'folder', hidden: false, node: n }))
        : ctrl.items.map((n) => ({ name: fmtLabel(ctrl, n), isDir: n.kind === 'folder', hidden: Boolean(n.props?.hiddenSystem), node: n }));

    const seen = new Set<string>();
    const merged: Array<{ name: string; isDir: boolean; hidden?: boolean; node?: VFSNode }> = [];
    const list = ctrl.currentId === VFS_IDS.computer || ctrl.currentId === VFS_IDS.rootC ? [...base, ...vfsExtra] : vfsExtra;
    for (const item of list) {
      const k = item.name.toUpperCase();
      if (seen.has(k)) continue;
      seen.add(k);
      merged.push(item);
    }
    return merged;
  }, [ctrl]);

  return (
    <div
      data-testid="explorer-win1"
      className="flex-1 flex flex-col bg-white text-black font-mono text-xs select-none relative"
      onClick={() => {
        setViewOpen(false);
        setSpecialOpen(false);
      }}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      <div className="flex items-center gap-4 px-2 py-0.5 border-b border-black bg-white relative">
        <button type="button" onClick={ctrl.createNewTextFile} className="hover:bg-black hover:text-white px-1 cursor-pointer">
          File
        </button>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setViewOpen((v) => !v)}
            className={`px-1 cursor-pointer ${viewOpen ? 'bg-black text-white' : 'hover:bg-black hover:text-white'}`}
          >
            View
          </button>
          {viewOpen && (
            <div className="absolute left-0 top-full mt-0.5 w-52 bg-white border-2 border-black shadow-[2px_2px_0_#000] z-30 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  ctrl.toggleHiddenFiles?.();
                  setViewOpen(false);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                [{ctrl.showHiddenFiles ? 'X' : ' '}] Show Hidden/System Files
              </button>
              <button
                type="button"
                onClick={() => {
                  ctrl.toggleFileExtensions?.();
                  setViewOpen(false);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                [{ctrl.showFileExtensions ? 'X' : ' '}] Show Extensions
              </button>
              <div className="my-1 border-t border-black" />
              <button
                type="button"
                onClick={() => {
                  ctrl.setViewMode('icons');
                  setViewOpen(false);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                [{ctrl.viewMode === 'icons' ? '*' : ' '}] Short
              </button>
              <button
                type="button"
                onClick={() => {
                  ctrl.setViewMode('details');
                  setViewOpen(false);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                [{ctrl.viewMode === 'details' ? '*' : ' '}] Long / Details
              </button>
            </div>
          )}
        </div>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            data-testid="win1-special-menu-btn"
            onClick={() => {
              setViewOpen(false);
              setSpecialOpen((v) => !v);
            }}
            className={`px-1 cursor-pointer ${specialOpen ? 'bg-black text-white' : 'hover:bg-black hover:text-white'}`}
          >
            Special
          </button>
          {specialOpen && (
            <div className="absolute left-0 top-full mt-0.5 w-52 bg-white border-2 border-black shadow-[2px_2px_0_#000] z-30 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setSpecialOpen(false);
                  setDraft('NEWDIR');
                  setWin1Dialog('mkdir');
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Create Directory...
              </button>
              <button
                type="button"
                onClick={() => {
                  setSpecialOpen(false);
                  setDraft(volLabel);
                  setWin1Dialog('label');
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Change Volume Label...
              </button>
              <button
                type="button"
                onClick={() => {
                  setSpecialOpen(false);
                  setFormatPct(0);
                  setFormatting(false);
                  setWin1Dialog('format');
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                Format Data Disk (A:)...
              </button>
              <div className="my-1 border-t border-black" />
              <button
                type="button"
                onClick={() => {
                  setSpecialOpen(false);
                  useSystem.getState().setShutDownOpen(true);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-black hover:text-white cursor-pointer"
              >
                End Session...
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Authentic 1985 Drives: A: & C: only */}
      <div className="flex items-center justify-between gap-2 px-2 py-1 border-b border-black">
        <div className="flex items-center gap-2">
          {(['A:', 'C:'] as const).map((d) => {
            const active = d === 'C:';
            return (
              <button
                key={d}
                type="button"
                onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, d === 'C:' ? 'C' : 'A')}
                onClick={() => {
                  if (d === 'C:') ctrl.navigateTo(VFS_IDS.rootC);
                  else {
                    try {
                      soundEngine.playFloppyRattle();
                    } catch {
                      /* ignore */
                    }
                    useRealismStore.getState().setFloppyModalOpen(true);
                  }
                }}
                className={`px-1.5 py-0.5 border border-black cursor-pointer font-bold ${
                  active ? 'bg-black text-white' : 'bg-white text-black'
                }`}
              >
                [{d}]
              </button>
            );
          })}
          <span className="ml-2 font-bold">
            {ctrl.currentId === VFS_IDS.computer ? 'C:\\' : ctrl.addressDraft || 'C:\\'}
          </span>
          <span className="ml-2 text-[10px] text-neutral-600">VOL: {volLabel}</span>
        </div>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="font-bold">{freeLabel.toUpperCase()} FREE ON C:</span>
          {ctrl.canUp && ctrl.currentId !== VFS_IDS.rootC && (
            <button
              type="button"
              onClick={ctrl.goUp}
              className="px-1.5 border border-black hover:bg-black hover:text-white cursor-pointer"
            >
              .. Parent
            </button>
          )}
        </div>
      </div>

      <div
        className={
          ctrl.viewMode === 'details'
            ? 'flex-1 p-2 overflow-auto space-y-0.5'
            : 'flex-1 p-3 overflow-auto columns-2 sm:columns-3 gap-4'
        }
      >
        {entries.map((item) => {
          const selected = selName === item.name;
          const display = item.isDir ? `[${item.name.toUpperCase()}]` : item.name.toUpperCase();
          const sizeBytes = item.node ? getNodeSizeBytes(ctrl.nodes, item.node.id) : item.isDir ? 0 : 12288;
          return (
            <div
              key={item.name}
              data-vfs-item-id={item.node?.id}
              onClick={() => {
                setSelName(item.name);
                if (item.node) ctrl.setSelectedId(item.node.id);
              }}
              onDoubleClick={() => launchWin1Entry(item)}
              onContextMenu={(e) => {
                if (item.node) ctrl.openContextMenu(e, item.node);
                else ctrl.openContextMenu(e);
              }}
              className={`px-1.5 py-0.5 cursor-pointer truncate ${
                ctrl.viewMode === 'details' ? 'flex items-center justify-between gap-4 border-b border-black/10' : ''
              } ${item.hidden ? 'opacity-55' : ''} ${
                selected ? 'bg-black text-white' : 'hover:bg-neutral-200'
              }`}
            >
              <span>{display}</span>
              {ctrl.viewMode === 'details' && (
                <span className="text-[10px] opacity-80 shrink-0">
                  {item.isDir ? '<DIR>' : `${sizeBytes.toLocaleString()} B`} · 11-20-85
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Inline Win 1.0 Special Menu Dialogs */}
      {win1Dialog !== 'none' && (
        <div
          className="absolute inset-0 bg-black/35 flex items-center justify-center p-3 z-40"
          onClick={() => {
            if (!formatting) setWin1Dialog('none');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-full bg-white text-black border-2 border-black shadow-[4px_4px_0_#000] p-3 space-y-2.5 text-xs"
          >
            <div className="bg-[#0000AA] text-white font-bold px-2 py-0.5">
              {win1Dialog === 'mkdir'
                ? 'Create Directory'
                : win1Dialog === 'label'
                  ? 'Change Volume Label'
                  : 'Format Data Disk (A:)'}
            </div>
            {win1Dialog === 'mkdir' && (
              <>
                <div className="text-[11px]">Directory name (DOS 8.3):</div>
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.toUpperCase().slice(0, 8))}
                  className="w-full px-1.5 py-1 border border-black outline-none select-text"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      ctrl.createNewFolder();
                      setWin1Dialog('none');
                    }}
                    className="px-2.5 py-0.5 bg-[#0000AA] text-white border border-black cursor-pointer"
                  >
                    OK
                  </button>
                  <button type="button" onClick={() => setWin1Dialog('none')} className="px-2.5 py-0.5 border border-black cursor-pointer">
                    Cancel
                  </button>
                </div>
              </>
            )}
            {win1Dialog === 'label' && (
              <>
                <div className="text-[11px]">Enter new volume label for Drive C:</div>
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 11))}
                  className="w-full px-1.5 py-1 border border-black outline-none select-text"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (draft.trim()) setVolLabel(draft.trim());
                      setWin1Dialog('none');
                    }}
                    className="px-2.5 py-0.5 bg-[#0000AA] text-white border border-black cursor-pointer"
                  >
                    OK
                  </button>
                  <button type="button" onClick={() => setWin1Dialog('none')} className="px-2.5 py-0.5 border border-black cursor-pointer">
                    Cancel
                  </button>
                </div>
              </>
            )}
            {win1Dialog === 'format' && (
              <>
                <div className="text-[11px]">
                  {formatPct >= 100
                    ? 'Format Complete — 362,496 bytes total disk space.'
                    : formatting
                      ? `Formatting Track ${Math.floor((formatPct / 100) * 40)} of 40...`
                      : 'Insert 5.25" 360KB diskette in drive A:'}
                </div>
                <div className="h-3.5 border border-black bg-white overflow-hidden">
                  <div className="h-full bg-[#0000AA] transition-all" style={{ width: `${formatPct}%` }} />
                </div>
                <div className="flex justify-end gap-2">
                  {formatPct < 100 && (
                    <button
                      type="button"
                      disabled={formatting}
                      onClick={startFormatA}
                      className="px-2.5 py-0.5 bg-[#0000AA] text-white border border-black disabled:opacity-50 cursor-pointer"
                    >
                      {formatting ? 'Formatting...' : 'Start'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={formatting}
                    onClick={() => setWin1Dialog('none')}
                    className="px-2.5 py-0.5 border border-black disabled:opacity-50 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. WINDOWS 3.1 — FILE MANAGER (WINFILE) — 3 Distinct Drives + Fixed Right Pane!
 * ========================================================================== */
const WIN31_TREE = ['WINDOWS', 'DOS', 'MYDOCS', 'DESKTOP'];

export const Win31Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const [openMenu, setOpenMenu] = useState<null | 'disk' | 'tree' | 'view' | 'help'>(null);
  const [activeTree, setActiveTree] = useState<string>('C:\\');
  const [treeExpanded, setTreeExpanded] = useState(true);
  const [volLabel31, setVolLabel31] = useState('MS-DOS_500');
  const [dialog31, setDialog31] = useState<'none' | 'label' | 'format' | 'about'>('none');
  const [draft31, setDraft31] = useState('');
  const [fmtPct, setFmtPct] = useState(0);
  const [fmtRunning, setFmtRunning] = useState(false);
  const fmtTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (fmtTimerRef.current !== null) window.clearInterval(fmtTimerRef.current);
    };
  }, []);

  const startFormat31 = () => {
    if (fmtRunning) return;
    setFmtRunning(true);
    setFmtPct(0);
    playFloppySeek();
    let pct = 0;
    fmtTimerRef.current = window.setInterval(() => {
      pct += 10;
      setFmtPct(Math.min(100, pct));
      if (pct === 40 || pct === 80) playFloppySeek();
      if (pct >= 100) {
        if (fmtTimerRef.current !== null) {
          window.clearInterval(fmtTimerRef.current);
          fmtTimerRef.current = null;
        }
        setFmtRunning(false);
      }
    }, 150);
  };

  const isDriveD = ctrl.currentId === VFS_IDS.rootD;

  const rightEntries = useMemo(() => {
    if (isDriveD) {
      return [
        { id: 'd-setup', name: 'SETUP.EXE', isDir: false, size: 421888, hidden: false },
        { id: 'd-readme', name: 'README.TXT', isDir: false, size: 14336, hidden: false },
        { id: 'd-media', name: 'MEDIA', isDir: true, size: 0, hidden: false },
      ];
    }
    const baseFiles = [
      { id: 'w31-win', name: 'WINDOWS', isDir: true, size: 0, hidden: false },
      { id: 'w31-dos', name: 'DOS', isDir: true, size: 0, hidden: false },
      { id: 'w31-mydocs', name: 'MYDOCS', isDir: true, size: 0, hidden: false },
      { id: 'w31-desktop', name: 'DESKTOP', isDir: true, size: 0, hidden: false },
      { id: 'w31-auto', name: 'AUTOEXEC.BAT', isDir: false, size: 512, hidden: false },
      { id: 'w31-cfg', name: 'CONFIG.SYS', isDir: false, size: 384, hidden: false },
      { id: 'w31-rdm', name: 'README.TXT', isDir: false, size: 4096, hidden: false },
      { id: 'w31-ini', name: 'WIN.INI', isDir: false, size: 2048, hidden: false },
      { id: 'w31-io', name: 'IO.SYS', isDir: false, size: 40960, hidden: true },
      { id: 'w31-msdos', name: 'MSDOS.SYS', isDir: false, size: 38144, hidden: true },
    ];
    if (activeTree !== 'C:\\' && activeTree !== 'WINDOWS') {
      const targetId =
        activeTree === 'MYDOCS'
          ? VFS_IDS.documents
          : activeTree === 'DESKTOP'
            ? VFS_IDS.desktop
            : VFS_IDS.rootC;
      const children = getChildren(ctrl.nodes, targetId, '3.1');
      if (children.length > 0) {
        return children.map((n) => ({
          id: n.id,
          name: fmtLabel(ctrl, n),
          isDir: n.kind === 'folder',
          size: getNodeSizeBytes(ctrl.nodes, n.id),
          hidden: Boolean(n.props?.hiddenSystem),
          node: n,
        }));
      }
    }
    return baseFiles
      .filter((f) => !f.hidden || ctrl.showHiddenFiles)
      .map((f) => ({
        ...f,
        name: ctrl.showFileExtensions || f.isDir ? f.name : f.name.replace(/\.(BAT|SYS|TXT|INI|EXE)$/i, ''),
      }));
  }, [activeTree, isDriveD, ctrl]);

  const totalKb = (rightEntries.reduce((acc, r) => acc + r.size, 0) / 1024).toFixed(1);

  return (
    <div
      data-testid="explorer-win31"
      className="flex-1 flex flex-col bg-[#C0C0C0] text-black text-xs select-none relative"
      onClick={() => setOpenMenu(null)}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      <div className="flex items-center gap-3 px-2 py-0.5 border-b border-[#808080] bg-[#C0C0C0] relative">
        <button type="button" onClick={ctrl.createNewFolder} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">
          File
        </button>

        {/* Disk Menu */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            data-testid="win31-menu-disk"
            onClick={() => setOpenMenu((m) => (m === 'disk' ? null : 'disk'))}
            className={`px-1 cursor-pointer ${openMenu === 'disk' ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
          >
            Disk
          </button>
          {openMenu === 'disk' && (
            <div className="absolute left-0 top-full w-48 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow z-30 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setDraft31(volLabel31);
                  setDialog31('label');
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Label Disk...
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setFmtPct(0);
                  setFmtRunning(false);
                  setDialog31('format');
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Format Disk (A:)...
              </button>
              <div className="my-1 border-t border-[#808080]" />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  ctrl.openDriveProperties?.({ letter: isDriveD ? 'D' : 'C', label: isDriveD ? ctrl.driveDName : volLabel31 });
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Disk Properties...
              </button>
            </div>
          )}
        </div>

        {/* Tree Menu */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            data-testid="win31-menu-tree"
            onClick={() => setOpenMenu((m) => (m === 'tree' ? null : 'tree'))}
            className={`px-1 cursor-pointer ${openMenu === 'tree' ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
          >
            Tree
          </button>
          {openMenu === 'tree' && (
            <div className="absolute left-0 top-full w-44 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow z-30 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setTreeExpanded(true);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() => {
                  setTreeExpanded(false);
                  setActiveTree('C:\\');
                  ctrl.navigateTo(VFS_IDS.rootC);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                Collapse Branch
              </button>
            </div>
          )}
        </div>

        {/* View Menu */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            data-testid="win31-menu-view"
            onClick={() => setOpenMenu((m) => (m === 'view' ? null : 'view'))}
            className={`px-1 cursor-pointer ${openMenu === 'view' ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="absolute left-0 top-full w-48 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow z-30 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  ctrl.toggleHiddenFiles?.();
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                {ctrl.showHiddenFiles ? '[x] ' : '[ ] '}Show Hidden/System Files
              </button>
              <button
                type="button"
                onClick={() => {
                  ctrl.toggleFileExtensions?.();
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                {ctrl.showFileExtensions ? '[x] ' : '[ ] '}Show File Extensions
              </button>
              <div className="my-1 border-t border-[#808080]" />
              <button
                type="button"
                onClick={() => {
                  ctrl.setViewMode('icons');
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                {ctrl.viewMode === 'icons' ? '* ' : '  '}Name
              </button>
              <button
                type="button"
                onClick={() => {
                  ctrl.setViewMode('details');
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                {ctrl.viewMode === 'details' ? '* ' : '  '}All File Details
              </button>
            </div>
          )}
        </div>

        <span>Options</span>

        {/* Help Menu */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            data-testid="win31-menu-help"
            onClick={() => setOpenMenu((m) => (m === 'help' ? null : 'help'))}
            className={`px-1 cursor-pointer ${openMenu === 'help' ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
          >
            Help
          </button>
          {openMenu === 'help' && (
            <div className="absolute left-0 top-full w-48 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow z-30 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setDialog31('about');
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                About File Manager...
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  ctrl.openSystemProperties();
                }}
                className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
              >
                System Properties...
              </button>
            </div>
          )}
        </div>

        <span className="ml-auto text-[10px] font-mono text-neutral-700 hidden sm:inline">
          [{volLabel31}]
        </span>
      </div>

      {/* 3 DISTINCT 16-bit Drive Icons: Floppy A:, Hard Disk C:, Optical CD-ROM D: */}
      <div className="flex items-center gap-1.5 px-2 py-1 border-b border-[#808080] bg-[#DFDFDF]">
        {(['A:', 'C:', 'D:'] as const).map((d) => {
          const active = (d === 'C:' && !isDriveD) || (d === 'D:' && isDriveD);
          return (
            <button
              key={d}
              type="button"
              onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, d === 'C:' ? 'C' : d === 'D:' ? 'D' : 'A')}
              onClick={() => {
                if (d === 'C:') {
                  setActiveTree('C:\\');
                  ctrl.navigateTo(VFS_IDS.rootC);
                } else if (d === 'D:') {
                  setActiveTree('D:\\');
                  ctrl.navigateTo(VFS_IDS.rootD);
                } else {
                  try {
                    soundEngine.playFloppyRattle();
                  } catch {
                    /* ignore */
                  }
                  useRealismStore.getState().setFloppyModalOpen(true);
                }
              }}
              className={`px-2 py-0.5 border flex items-center gap-1 cursor-pointer ${
                active ? 'bg-white border-black font-bold' : 'bg-[#C0C0C0] border-[#808080]'
              }`}
            >
              {d === 'A:' ? (
                <FloppyDriveSVG size={15} />
              ) : d === 'C:' ? (
                <Win98ItemSVG kind="hdd" size={15} />
              ) : (
                <OpticalDriveSVG size={15} />
              )}
              <span>{d}</span>
            </button>
          );
        })}
        <span className="ml-auto text-[10.5px] font-mono text-neutral-700">
          {ctrl.storageSpec?.cSummaryLabel ?? '68.5 MB free of 120 MB'}
        </span>
      </div>

      {/* Vertical Split-Pane */}
      <AdaptiveDrawerLayout
        era="3.1"
        drawerTitle="Directories"
        sidebarWidthClass="w-44"
        className="flex-1 min-h-0 bg-white border-t border-black"
        sidebar={
          <div className="w-44 border-r-2 border-[#808080] p-2 overflow-y-auto space-y-1 h-full bg-white">
          <div
            onClick={() => {
              setActiveTree('C:\\');
              ctrl.navigateTo(VFS_IDS.rootC);
            }}
            className={`px-1 py-0.5 cursor-pointer font-semibold flex items-center gap-1.5 ${
              activeTree === 'C:\\' && !isDriveD ? 'bg-[#000080] text-white' : ''
            }`}
          >
            <button
              type="button"
              aria-label="Toggle directory tree"
              onClick={(e) => {
                e.stopPropagation();
                setTreeExpanded((v) => !v);
              }}
              className="w-3 h-3 border border-[#808080] bg-white text-black text-[9px] leading-none flex items-center justify-center cursor-pointer"
            >
              {treeExpanded ? '-' : '+'}
            </button>
            <Win98ItemSVG kind="folder" size={14} />
            <span>C:\</span>
          </div>
          {treeExpanded &&
            WIN31_TREE.map((nm) => (
              <div key={nm}>
                <div
                  onClick={() => {
                    setActiveTree(nm);
                    if (nm === 'MYDOCS') ctrl.navigateTo(VFS_IDS.documents);
                    else if (nm === 'DESKTOP') ctrl.navigateTo(VFS_IDS.desktop);
                    else ctrl.navigateTo(VFS_IDS.rootC);
                  }}
                  className={`pl-4 pr-1 py-0.5 cursor-pointer truncate flex items-center gap-1.5 ${
                    activeTree === nm ? 'bg-[#000080] text-white' : 'hover:bg-sky-50'
                  }`}
                >
                  <Win98ItemSVG kind="folder" size={13} />
                  <span>{nm}</span>
                </div>
                {(nm === 'WINDOWS' || nm === 'DOS') && (
                  <div className="pl-8 pr-1 py-0.5 text-[10.5px] text-neutral-600 flex items-center gap-1">
                    <Win98ItemSVG kind="folder" size={11} />
                    <span>{nm === 'WINDOWS' ? 'SYSTEM' : 'UTILS'}</span>
                  </div>
                )}
              </div>
            ))}
        </div>
        }
      >

        <div
          className={
            ctrl.viewMode === 'icons'
              ? 'flex-1 overflow-auto p-2 grid grid-cols-2 sm:grid-cols-3 gap-1 content-start'
              : 'flex-1 overflow-auto p-2 space-y-0.5'
          }
        >
          {rightEntries.map((item) => {
            const selected = ctrl.selectedId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => ctrl.setSelectedId(item.id)}
                onDoubleClick={() => {
                  if ('node' in item && item.node) ctrl.handleItemOpen(item.node);
                  else if (item.isDir && WIN31_TREE.includes(item.name)) setActiveTree(item.name);
                }}
                className={`flex items-center justify-between px-2 py-0.5 cursor-pointer ${
                  item.hidden ? 'opacity-55' : ''
                } ${selected ? 'bg-[#000080] text-white' : 'hover:bg-neutral-100'}`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Win98ItemSVG kind={item.isDir ? 'folder' : 'file'} size={14} />
                  <span className="truncate">{item.isDir ? `[${item.name}]` : item.name}</span>
                </span>
                {ctrl.viewMode !== 'icons' && (
                  <span className="text-[10px] opacity-75 font-mono shrink-0 ml-2">
                    {item.isDir ? '<DIR>' : `${item.size.toLocaleString()} B · 04-06-92`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </AdaptiveDrawerLayout>

      {/* Recessed 2-cell Status Bar */}
      <div className="flex border-t border-[#808080] bg-[#C0C0C0] px-1 py-0.5 gap-1 text-[11px]">
        <div className="flex-1 px-1.5 border border-inset border-[#808080]">
          {ctrl.storageSpec?.cFreeLabel ?? '68.5 MB'} free
        </div>
        <div className="w-44 px-1.5 border border-inset border-[#808080]">
          Total {rightEntries.length} file(s), {totalKb} KB
        </div>
      </div>

      {/* Inline Win 3.1 File Manager Dialogs */}
      {dialog31 !== 'none' && (
        <div
          className="absolute inset-0 bg-black/35 flex items-center justify-center p-3 z-40"
          onClick={() => {
            if (!fmtRunning) setDialog31('none');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-80 max-w-full bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[3px_3px_0_rgba(0,0,0,0.45)] p-1 text-xs"
          >
            <div className="px-2 py-0.5 font-bold flex items-center justify-between" style={{ background: 'var(--title-active-bg, #000080)', color: 'var(--title-active-fg, #FFFFFF)' }}>
              <span>
                {dialog31 === 'label'
                  ? 'Label Disk'
                  : dialog31 === 'format'
                    ? 'Format Disk'
                    : 'About File Manager — Windows 3.1'}
              </span>
              <button
                type="button"
                disabled={fmtRunning}
                onClick={() => setDialog31('none')}
                className="w-4 h-4 bg-[#C0C0C0] text-black border border-black text-[10px] leading-none cursor-pointer disabled:opacity-50"
              >
                ×
              </button>
            </div>
            <div className="p-3 space-y-2.5">
              {dialog31 === 'label' && (
                <>
                  <div className="text-[11px]">Label for drive C:</div>
                  <input
                    autoFocus
                    value={draft31}
                    onChange={(e) => setDraft31(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 11))}
                    className="w-full px-1.5 py-1 bg-white border border-black outline-none select-text"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (draft31.trim()) setVolLabel31(draft31.trim());
                        setDialog31('none');
                      }}
                      className="px-3 py-0.5 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black font-bold cursor-pointer"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setDialog31('none')}
                      className="px-3 py-0.5 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
              {dialog31 === 'format' && (
                <>
                  <div className="text-[11px]">
                    {fmtPct >= 100
                      ? 'Format complete: 1,457,664 bytes total disk space (3.5" 1.44 MB).'
                      : fmtRunning
                        ? `Formatting track ${Math.floor((fmtPct / 100) * 80)} of 80 (${fmtPct}%)...`
                        : 'Insert 3.5" 1.44 MB diskette in drive A:.'}
                  </div>
                  <div className="h-4 border border-[#404040] bg-white overflow-hidden">
                    <div className="h-full bg-[#000080] transition-all" style={{ width: `${fmtPct}%` }} />
                  </div>
                  <div className="flex justify-end gap-2">
                    {fmtPct < 100 && (
                      <button
                        type="button"
                        disabled={fmtRunning}
                        onClick={startFormat31}
                        className="px-3 py-0.5 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black font-bold cursor-pointer disabled:opacity-50"
                      >
                        {fmtRunning ? 'Formatting...' : 'OK'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={fmtRunning}
                      onClick={() => setDialog31('none')}
                      className="px-3 py-0.5 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer disabled:opacity-50"
                    >
                      Close
                    </button>
                  </div>
                </>
              )}
              {dialog31 === 'about' && (
                <>
                  <div className="font-bold text-[12px]">Microsoft Windows 3.1 File Manager</div>
                  <div className="text-[11px] font-mono space-y-0.5 border-t border-b border-[#808080] py-2">
                    <div>386 Enhanced Mode</div>
                    <div>Memory: 3,840 KB Free</div>
                    <div>System Resources: 86% Free</div>
                    <div>Volume: {volLabel31}</div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setDialog31('none')}
                      className="px-3 py-0.5 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-black border-b-black font-bold cursor-pointer"
                    >
                      OK
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. WINDOWS 95 / 98 SE — MY COMPUTER (Web-View Pie Chart + Zero Emojis)
 * ========================================================================== */
type Win98VirtualId = 'v:floppy' | 'v:usb' | 'v:control' | 'v:printers' | 'v:dialup';

export const Win98Explorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const [virtualSel, setVirtualSel] = useState<Win98VirtualId | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const clipboardMode = useFileClipboard((s) => s.mode);
  const clipboardCount = useFileClipboard((s) => s.itemIds.length);
  const setClipboardCopy = useFileClipboard((s) => s.setCopy);
  const setClipboardCut = useFileClipboard((s) => s.setCut);
  const pasteInto = useFileClipboard((s) => s.pasteInto);
  const ed = ctrl.win9xEdition ?? '98';
  const spec = ctrl.storageSpec;
  const isRoot = ctrl.currentId === VFS_IDS.computer;

  const selectedDrive =
    ctrl.selectedId === VFS_IDS.rootC
      ? {
          letter: 'C' as const,
          name: spec?.cDriveTitle ?? 'Local Disk (C:)',
          type: `Local Disk (${spec?.fileSystem ?? 'FAT32'})`,
          usedPct: spec?.cUsedPct ?? 34,
          usedLabel: spec?.cUsedLabel ?? '1.4 GB',
          freeLabel: spec?.cFreeLabel ?? '2.6 GB',
          capLabel: spec?.cTotalLabel ?? '4.0 GB',
        }
      : ctrl.selectedId === VFS_IDS.rootD
        ? {
            letter: 'D' as const,
            name: ctrl.driveDName || spec?.opticalLabel || 'WIN98_CD (D:)',
            type: 'CD-ROM Drive (CDFS)',
            usedPct: spec?.opticalUsedPct ?? 95,
            usedLabel: spec?.opticalSizeLabel.split('/')[0]?.trim() ?? '620 MB',
            freeLabel: '0 bytes',
            capLabel: spec?.opticalSizeLabel.split('/')[1]?.trim() ?? '650 MB',
          }
        : virtualSel === 'v:usb'
          ? {
              letter: 'E' as const,
              name: spec?.usbLabel ?? 'Museum USB (E:)',
              type: 'Removable Disk (FAT32)',
              usedPct: spec?.usbUsedPct ?? 34,
              usedLabel: `${spec?.usbUsedPct ?? 34}%`,
              freeLabel: `${100 - (spec?.usbUsedPct ?? 34)}%`,
              capLabel: spec?.usbSizeLabel ?? '128 MB',
            }
          : null;

  const selectedNode: VFSNode | null = ctrl.selectedId ? ctrl.nodes[ctrl.selectedId] ?? null : null;

  const rootEntries: Array<{
    id: string;
    label: string;
    renderIcon: () => React.ReactNode;
    onOpen: () => void;
    isVirtual?: boolean;
  }> = [
    {
      id: 'v:floppy',
      label: '3½ Floppy (A:)',
      isVirtual: true,
      renderIcon: () => <FloppyDriveSVG size={34} />,
      onOpen: () => {
        try {
          soundEngine.playFloppyRattle();
        } catch {
          /* ignore */
        }
        useRealismStore.getState().setFloppyModalOpen(true);
      },
    },
    {
      id: VFS_IDS.rootC,
      label: 'Local Disk (C:)',
      renderIcon: () => <Win98ItemSVG kind="hdd" size={34} />,
      onOpen: () => ctrl.navigateTo(VFS_IDS.rootC),
    },
    ...(spec?.hasHardDiskD
      ? [
          {
            id: VFS_PARTITION_D_ID,
            label: spec.dDriveTitle,
            renderIcon: () => <Win98ItemSVG kind="hdd" size={34} />,
            onOpen: () => ctrl.navigateTo(VFS_PARTITION_D_ID),
          },
        ]
      : []),
    ...(spec?.hasHardDiskE
      ? [
          {
            id: VFS_PARTITION_E_ID,
            label: spec.eDriveTitle,
            renderIcon: () => <Win98ItemSVG kind="hdd" size={34} />,
            onOpen: () => ctrl.navigateTo(VFS_PARTITION_E_ID),
          },
        ]
      : []),
    {
      id: VFS_IDS.rootD,
      label: ctrl.driveDName || spec?.opticalLabel || 'CD Drive (F:)',
      renderIcon: () => <OpticalDriveSVG size={36} />,
      onOpen: () => ctrl.navigateTo(VFS_IDS.rootD),
    },
    ...(ed === '98' && spec?.hasUsbE
      ? [
          {
            id: 'v:usb',
            label: spec.usbLabel,
            isVirtual: true,
            renderIcon: () => <UsbDriveSVG size={36} />,
            onOpen: () => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel }),
          },
        ]
      : []),
    { id: 'v:control', label: 'Control Panel', isVirtual: true, renderIcon: () => <Win98ItemSVG kind="control" size={34} />, onOpen: ctrl.openControlPanel },
    { id: 'v:printers', label: 'Printers', isVirtual: true, renderIcon: () => <Win98ItemSVG kind="printers" size={34} />, onOpen: openPrintersFolder },
    { id: 'v:dialup', label: 'Dial-Up Networking', isVirtual: true, renderIcon: () => <Win98ItemSVG kind="dialup" size={34} />, onOpen: openDialUpNetworking },
  ];

  return (
    <div
      data-testid="explorer-win98"
      className="flex-1 flex flex-col bg-[#C0C0C0] text-black text-[11px] select-none relative"
      style={{ fontFamily: '"MS Sans Serif", Tahoma, sans-serif' }}
      onClick={() => setViewOpen(false)}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      {/* Bar 1: Menu Bar */}
      <div className="flex items-center justify-between px-1.5 py-0.5 border-b border-[#808080]">
        <div className="flex items-center gap-3 relative">
          <button type="button" onClick={ctrl.createNewTextFile} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">
            File
          </button>
          <span>Edit</span>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setViewOpen((v) => !v)}
              className={`px-1 cursor-pointer ${viewOpen ? 'bg-[#000080] text-white' : 'hover:bg-[#000080] hover:text-white'}`}
            >
              View
            </button>
            {viewOpen && (
              <div className="absolute left-0 top-full w-48 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow z-30 py-1 text-[11px]">
                {(['icons', 'list', 'details'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      ctrl.setViewMode(m);
                      setViewOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer capitalize"
                  >
                    {ctrl.viewMode === m ? '* ' : '  '}
                    {m === 'icons' ? 'Large Icons' : m}
                  </button>
                ))}
                <div className="my-1 border-t border-[#808080]" />
                <button
                  type="button"
                  onClick={() => {
                    ctrl.toggleHiddenFiles?.();
                    setViewOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
                >
                  {ctrl.showHiddenFiles ? '[x] ' : '[ ] '}Show Hidden Files
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ctrl.toggleFileExtensions?.();
                    setViewOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1 hover:bg-[#000080] hover:text-white cursor-pointer"
                >
                  {ctrl.showFileExtensions ? '[x] ' : '[ ] '}Show File Extensions
                </button>
              </div>
            )}
          </div>
          <button type="button" onClick={ctrl.goUp} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">
            Go
          </button>
          <button type="button" onClick={ctrl.openSystemProperties} className="hover:bg-[#000080] hover:text-white px-1 cursor-pointer">
            Help
          </button>
        </div>
      </div>

      {/* Bar 2: Classic 1998 Coolbar with Bespoke Inline-SVG Icons */}
      <div className="flex items-center gap-0.5 px-1.5 py-1 border-t border-white border-b border-[#808080] overflow-x-auto">
        {(
          [
            {
              id: 'back',
              label: 'Back',
              disabled: !ctrl.canBack,
              onClick: ctrl.goBack,
              svg: (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M13 8H4M7.5 4L3.5 8l4 4" fill="none" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
            {
              id: 'fwd',
              label: 'Fwd',
              disabled: !ctrl.canForward,
              onClick: ctrl.goForward,
              svg: (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
            {
              id: 'up',
              label: 'Up',
              disabled: !ctrl.canUp,
              onClick: ctrl.goUp,
              svg: (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2 5h4l1.5 1.5H14v7H2Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
                  <path d="M8 12V7.5M5.8 9.5L8 7.3l2.2 2.2" fill="none" stroke="#15803D" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              ),
            },
          ] as const
        ).map((b) => (
          <button
            key={b.id}
            type="button"
            disabled={b.disabled}
            onClick={b.onClick}
            className="min-w-[40px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] disabled:opacity-40 cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
          >
            {b.svg}
            <span>{b.label}</span>
          </button>
        ))}

        <div className="h-7 w-px bg-[#808080] border-r border-white mx-1 shrink-0" />

        <button
          type="button"
          disabled={!ctrl.selectedId || ctrl.isReadOnlyView}
          onClick={() => ctrl.selectedId && setClipboardCut([ctrl.selectedId])}
          className="min-w-[36px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] disabled:opacity-40 cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1E3A8A" strokeWidth="1.4" aria-hidden="true">
            <circle cx="4.5" cy="12" r="2" />
            <circle cx="11.5" cy="12" r="2" />
            <path d="M5.8 10.4L11 3M10.2 10.4L5 3" strokeLinecap="round" />
          </svg>
          <span>Cut</span>
        </button>
        <button
          type="button"
          disabled={!ctrl.selectedId || ctrl.isReadOnlyView}
          onClick={() => ctrl.selectedId && setClipboardCopy([ctrl.selectedId])}
          className="min-w-[38px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] disabled:opacity-40 cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2.5" y="2.5" width="7" height="9" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
            <rect x="6" y="5" width="7.5" height="9" fill="#FEF9C3" stroke="#1E3A8A" strokeWidth="1" />
          </svg>
          <span>Copy</span>
        </button>
        <button
          type="button"
          disabled={ctrl.isReadOnlyView || !clipboardMode || clipboardCount === 0}
          onClick={() => pasteInto(ctrl.currentId)}
          className="min-w-[38px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] disabled:opacity-40 cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="3" y="3.5" width="10" height="10.5" fill="#D97706" stroke="#78350F" strokeWidth="1" />
            <rect x="5" y="2" width="6" height="3" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
            <rect x="5" y="6" width="6" height="6" fill="#FFFFFF" />
          </svg>
          <span>Paste</span>
        </button>

        <div className="h-7 w-px bg-[#808080] border-r border-white mx-1 shrink-0" />

        <button
          type="button"
          onClick={ctrl.deleteSelected}
          disabled={!ctrl.selectedId || ctrl.isReadOnlyView}
          className="min-w-[40px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] disabled:opacity-40 cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#DC2626" strokeWidth="2.2" aria-hidden="true">
            <path d="M4 4l8 8M12 4L4 12" strokeLinecap="round" />
          </svg>
          <span>Delete</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (selectedDrive) {
              ctrl.openDriveProperties?.({ letter: selectedDrive.letter, label: selectedDrive.name });
            } else {
              ctrl.openSystemProperties();
            }
          }}
          className="min-w-[52px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2" y="2.5" width="12" height="11" fill="#F8FAFC" stroke="#475569" strokeWidth="1" />
            <rect x="2" y="2.5" width="12" height="3" fill="#000080" />
            <line x1="4.5" y1="8.5" x2="11.5" y2="8.5" stroke="#1E3A8A" strokeWidth="1.2" />
            <line x1="4.5" y1="11" x2="9.5" y2="11" stroke="#64748B" strokeWidth="1.2" />
          </svg>
          <span>Properties</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setViewOpen((v) => !v);
          }}
          className="min-w-[44px] px-1.5 py-0.5 border border-transparent hover:border-t-white hover:border-l-white hover:border-r-[#808080] hover:border-b-[#808080] cursor-pointer flex flex-col items-center gap-0.5 text-[10px]"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2" y="2.5" width="5" height="4.5" fill="#0284C7" />
            <rect x="9" y="2.5" width="5" height="4.5" fill="#FACC15" />
            <rect x="2" y="9" width="5" height="4.5" fill="#22C55E" />
            <rect x="9" y="9" width="5" height="4.5" fill="#EF4444" />
          </svg>
          <span>Views</span>
        </button>
      </div>

      {/* Bar 3: Address Bar */}
      <form onSubmit={ctrl.handleAddressSubmit} className="flex items-center gap-1.5 px-1.5 py-1 border-t border-white border-b border-[#808080]">
        <span className="text-neutral-700">Address</span>
        <div className="flex-1 flex items-center bg-white border-2 border-inset border-[#808080] px-1.5 py-0.5">
          <Win98ItemSVG kind="computer" size={14} />
          <input
            value={ctrl.addressDraft}
            onChange={(e) => ctrl.setAddressDraft(e.target.value)}
            className="flex-1 ml-1.5 bg-transparent text-black outline-none select-text"
          />
        </div>
        <div className="w-7 h-6 bg-black border border-[#808080] flex items-center justify-center shrink-0" title={ed === '98' ? 'Windows 98 SE' : 'Windows 95'}>
          <svg width="16" height="14" viewBox="0 0 16 14">
            <rect x="2" y="2" width="5" height="4" fill="#FF0000" />
            <rect x="8" y="3" width="5" height="4" fill="#00A800" />
            <rect x="2" y="7" width="5" height="4" fill="#0000FF" />
            <rect x="8" y="8" width="5" height="4" fill="#FFD700" />
          </svg>
        </div>
      </form>

      {/* Main Split Content */}
      {ed === '98' ? (
        <AdaptiveDrawerLayout
          era="95"
          drawerTitle="My Computer Info"
          sidebarWidthClass="w-[200px]"
          className="flex-1 min-h-0 bg-white border-2 border-inset border-[#808080]"
          sidebar={
            <div className="w-[200px] shrink-0 bg-white border-r border-neutral-300 flex flex-col overflow-y-auto h-full">
              <div className="p-3 pb-2" style={{ background: 'linear-gradient(135deg, #D6E8FF 0%, #FFFFFF 75%)' }}>
                <Win98ItemSVG kind="computer" size={32} />
                <div className="text-base font-bold mt-1 text-black">My Computer</div>
              </div>
              <div className="h-[2px] w-full shrink-0" style={{ background: 'linear-gradient(90deg, #FF0000 0%, #FFD700 33%, #00A800 66%, #0000FF 100%)' }} />
              <div className="p-3 space-y-2.5 text-[11px] leading-snug">
                {selectedDrive ? (
                  <>
                    <div className="font-bold text-black">{selectedDrive.name}</div>
                    <div className="text-neutral-600">{selectedDrive.type}</div>
                    <div className="pt-1 flex justify-center">
                      <Win98PieChartSVG usedPct={selectedDrive.usedPct} />
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 inline-block bg-[#0000FF] border border-black" />
                          Used:
                        </span>
                        <span className="font-semibold">{selectedDrive.usedLabel}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 inline-block bg-[#FF00FF] border border-black" />
                          Free:
                        </span>
                        <span className="font-semibold">{selectedDrive.freeLabel}</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-neutral-200 pt-1">
                        <span>Capacity:</span>
                        <span className="font-semibold">{selectedDrive.capLabel}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => ctrl.openDriveProperties?.({ letter: selectedDrive.letter, label: selectedDrive.name })}
                      className="w-full py-1 bg-[#C0C0C0] border border-black text-[10.5px] font-semibold cursor-pointer hover:bg-neutral-200"
                    >
                      Drive Properties...
                    </button>
                  </>
                ) : selectedNode ? (
                  <>
                    <div className="font-bold">{fmtLabel(ctrl, selectedNode)}</div>
                    <div className="text-neutral-600">{selectedNode.kind === 'folder' ? 'File Folder' : 'Document'}</div>
                    {selectedNode.kind === 'file' && <div>Size: {getNodeSizeBytes(ctrl.nodes, selectedNode.id)} bytes</div>}
                  </>
                ) : (
                  <p className="text-neutral-700">Select an item to view its description and Pie Chart.</p>
                )}
              </div>
            </div>
          }
        >
          <div
            className="flex-1 overflow-auto bg-white"
            onClick={() => {
              ctrl.setSelectedId(null);
              setVirtualSel(null);
            }}
          >
            {isRoot ? (
              <div className="p-3 grid grid-cols-3 sm:grid-cols-4 gap-3 content-start">
                {rootEntries.map((entry) => {
                  const active = ctrl.selectedId === entry.id || virtualSel === entry.id;
                  return (
                    <div
                      key={entry.id}
                      data-vfs-item-id={entry.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (entry.isVirtual) {
                          ctrl.setSelectedId(null);
                          setVirtualSel(entry.id as Win98VirtualId);
                        } else {
                          setVirtualSel(null);
                          ctrl.setSelectedId(entry.id);
                        }
                        if (ctrl.singleClickOpen) entry.onOpen();
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (!ctrl.singleClickOpen) entry.onOpen();
                      }}
                      onContextMenu={(e) => {
                        if (entry.id === 'v:floppy') ctrl.openDriveContextMenu?.(e, 'A');
                        else if (entry.id === VFS_IDS.rootC) ctrl.openDriveContextMenu?.(e, 'C');
                        else if (entry.id === VFS_PARTITION_D_ID) ctrl.openDriveContextMenu?.(e, 'D');
                        else if (entry.id === VFS_PARTITION_E_ID) ctrl.openDriveContextMenu?.(e, 'E');
                        else if (entry.id === VFS_IDS.rootD) ctrl.openDriveContextMenu?.(e, spec?.opticalLetter ?? 'F');
                        else if (entry.id === 'v:usb') ctrl.openDriveContextMenu?.(e, 'G');
                      }}
                      className="flex flex-col items-center p-2 cursor-pointer group"
                    >
                      {entry.renderIcon()}
                      <span
                        className={`mt-1 px-1 text-center leading-tight ${
                          active ? 'bg-[#000080] text-white outline-1 outline-dotted outline-white' : 'text-black'
                        }`}
                      >
                        {entry.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              renderVfsList(ctrl)
            )}
          </div>
        </AdaptiveDrawerLayout>
      ) : (
      <div className="flex-1 min-h-0 flex bg-white border-2 border-inset border-[#808080]">
        <div
          className="flex-1 overflow-auto bg-white"
          onClick={() => {
            ctrl.setSelectedId(null);
            setVirtualSel(null);
          }}
        >
          {isRoot ? (
            <div className="p-3 grid grid-cols-3 sm:grid-cols-4 gap-3 content-start">
              {rootEntries.map((entry) => {
                const active = ctrl.selectedId === entry.id || virtualSel === entry.id;
                return (
                  <div
                    key={entry.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (entry.isVirtual) {
                          ctrl.setSelectedId(null);
                          setVirtualSel(entry.id as Win98VirtualId);
                        } else {
                          setVirtualSel(null);
                          ctrl.setSelectedId(entry.id);
                        }
                        if (ctrl.singleClickOpen) entry.onOpen();
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (!ctrl.singleClickOpen) entry.onOpen();
                      }}
                      onContextMenu={(e) => {
                        if (entry.id === 'v:floppy') ctrl.openDriveContextMenu?.(e, 'A');
                        else if (entry.id === VFS_IDS.rootC) ctrl.openDriveContextMenu?.(e, 'C');
                        else if (entry.id === VFS_PARTITION_D_ID) ctrl.openDriveContextMenu?.(e, 'D');
                        else if (entry.id === VFS_PARTITION_E_ID) ctrl.openDriveContextMenu?.(e, 'E');
                        else if (entry.id === VFS_IDS.rootD) ctrl.openDriveContextMenu?.(e, spec?.opticalLetter ?? 'F');
                        else if (entry.id === 'v:usb') ctrl.openDriveContextMenu?.(e, 'G');
                      }}
                      className="flex flex-col items-center p-2 cursor-pointer group"
                  >
                    {entry.renderIcon()}
                    <span
                      className={`mt-1 px-1 text-center leading-tight ${
                        active ? 'bg-[#000080] text-white outline-1 outline-dotted outline-white' : 'text-black'
                      }`}
                    >
                      {entry.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            renderVfsList(ctrl)
          )}
        </div>
      </div>
      )}

      {/* Bottom Recessed Status Bar */}
      <div className="flex items-center border-t border-[#808080] px-1 py-0.5 gap-1">
        <div className="flex-1 px-2 py-0.5 border border-inset border-[#808080]">
          {isRoot ? `${rootEntries.length} object(s)` : ctrl.statusText}
        </div>
        <div className="w-44 px-2 py-0.5 border border-inset border-[#808080] flex items-center gap-1.5">
          <Win98ItemSVG kind="computer" size={12} />
          <span>My Computer</span>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. WINDOWS XP — MY COMPUTER (Unclipped Rover, D: in Removable, Live Details!)
 * ========================================================================== */
export const WinXPExplorer: React.FC<{ ctrl: ExplorerController }> = ({ ctrl }) => {
  const userProfile = useUserProfile();
  const setClipboardCopy = useFileClipboard((s) => s.setCopy);
  const [themeVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const [openTasks, setOpenTasks] = useState(true);
  const [openPlaces, setOpenPlaces] = useState(false);
  const [openDetails, setOpenDetails] = useState(true);
  const [viewOpen, setViewOpen] = useState(false);
  const [roverSearchMode, setRoverSearchMode] = useState(false);
  const [roverQuery, setRoverQuery] = useState('');
  const [contentQuery, setContentQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<'all' | 'media' | 'docs'>('all');
  const [searchAnimState, setSearchAnimState] = useState<'idle' | 'search' | 'found'>('idle');
  const [companionChar, setCompanionChar] = useState<'rover' | 'merlin'>('rover');
  const [companionTrick, setCompanionTrick] = useState<'hop' | 'spin' | 'wave'>('hop');
  const [companionPoseOverride, setCompanionPoseOverride] = useState<'none' | 'trick'>('none');
  const searchAnimTimerRef = React.useRef<number | null>(null);
  const trickTimerRef = React.useRef<number | null>(null);
  const [xpUsbSelected, setXpUsbSelected] = useState(false);
  const spec = ctrl.storageSpec;

  React.useEffect(() => {
    return () => {
      if (searchAnimTimerRef.current) window.clearTimeout(searchAnimTimerRef.current);
      if (trickTimerRef.current) window.clearTimeout(trickTimerRef.current);
    };
  }, []);

  const searchResults = useMemo(() => {
    if (!roverSearchMode) return [];
    const nameQ = roverQuery.trim().toLowerCase();
    const textQ = contentQuery.trim().toLowerCase();
    const mediaExts = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.bmp', '.mp3', '.wav', '.mid', '.mp4', '.webm'];
    const docExts = ['.txt', '.md', '.rtf', '.doc', '.log', '.ini', '.json', '.html', '.bat', '.crd'];
    return Object.values(ctrl.nodes)
      .filter((n) => {
        if (n.kind !== 'file' || n.parentId === VFS_IDS.recycle) return false;
        const dName = getDisplayName(n, 'xp').toLowerCase();
        if (searchCategory === 'media' && !mediaExts.some((ext) => dName.endsWith(ext))) return false;
        if (searchCategory === 'docs' && !docExts.some((ext) => dName.endsWith(ext))) return false;
        if (nameQ && !dName.includes(nameQ)) return false;
        if (textQ) {
          const body = typeof n.content === 'string' ? n.content.toLowerCase() : '';
          if (!body.includes(textQ)) return false;
        }
        return true;
      })
      .map((node) => {
        let snippet: string | null = null;
        if (textQ && typeof node.content === 'string') {
          const idx = node.content.toLowerCase().indexOf(textQ);
          if (idx >= 0) {
            const start = Math.max(0, idx - 24);
            const end = Math.min(node.content.length, idx + textQ.length + 34);
            snippet = (start > 0 ? '...' : '') + node.content.slice(start, end).replace(/\s+/g, ' ') + (end < node.content.length ? '...' : '');
          }
        }
        return { node, snippet };
      })
      .slice(0, 32);
  }, [ctrl.nodes, roverSearchMode, roverQuery, contentQuery, searchCategory]);

  const runCompanionSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (searchAnimTimerRef.current) window.clearTimeout(searchAnimTimerRef.current);
    setSearchAnimState('search');
    try {
      soundEngine.unlock();
      if (companionChar === 'rover') soundEngine.playRoverBark();
    } catch {
      /* ignore */
    }
    searchAnimTimerRef.current = window.setTimeout(() => {
      setSearchAnimState(searchResults.length > 0 ? 'found' : 'idle');
    }, 650);
  };

  const triggerCompanionTrick = () => {
    const order: Array<'hop' | 'spin' | 'wave'> = ['hop', 'spin', 'wave'];
    setCompanionTrick((t) => order[(order.indexOf(t) + 1) % order.length]);
    setCompanionPoseOverride('trick');
    try {
      soundEngine.unlock();
      soundEngine.playRoverBark();
    } catch {
      /* ignore */
    }
    if (trickTimerRef.current) window.clearTimeout(trickTimerRef.current);
    trickTimerRef.current = window.setTimeout(() => setCompanionPoseOverride('none'), 1200);
  };

  const isOlive = themeVariant === 'Olive Green';
  const isSilver = themeVariant === 'Silver';
  const isRoyale = themeVariant === 'Royale';
  const isClassic = themeVariant === 'Windows Classic';

  const paneBg = isClassic
    ? '#D4D0C8'
    : isRoyale
      ? 'linear-gradient(180deg, #4C82D8 0%, #2458B5 100%)'
      : isOlive
        ? 'linear-gradient(180deg, #C7D1A4 0%, #A4B07A 100%)'
        : isSilver
          ? 'linear-gradient(180deg, #E0E2EC 0%, #B5B9CA 100%)'
          : 'linear-gradient(180deg, #7BA2E7 0%, #6375D6 100%)';

  const cardBodyBg = isClassic
    ? '#FFFFFF'
    : isRoyale
      ? '#E7F0FD'
      : isOlive
        ? '#EDF2DF'
        : isSilver
          ? '#F3F4F8'
          : '#D6DFF7';
  const cardHdrBg = isClassic
    ? 'linear-gradient(90deg, #0A246A 0%, #3A6EA5 100%)'
    : isRoyale
      ? 'linear-gradient(90deg, #FFFFFF 0%, #BDD3F8 100%)'
      : isOlive
        ? 'linear-gradient(90deg, #FFFFFF 0%, #DCE3C1 100%)'
        : isSilver
          ? 'linear-gradient(90deg, #FFFFFF 0%, #D9DBE5 100%)'
          : 'linear-gradient(90deg, #FFFFFF 0%, #C6D3F7 100%)';
  const cardHdrText = isClassic
    ? '#FFFFFF'
    : isRoyale
      ? '#14429E'
      : isOlive
        ? '#4A5D23'
        : isSilver
          ? '#334155'
          : '#215DC6';

  const isRoot = ctrl.currentId === VFS_IDS.computer;
  const selectedNode = ctrl.selectedId ? ctrl.nodes[ctrl.selectedId] : null;
  const currentFolderNode = ctrl.nodes[ctrl.currentId] ?? null;

  return (
    <div
      data-testid="explorer-winxp"
      className="flex-1 flex flex-col bg-[#ECE9D8] text-black text-xs select-none relative"
      style={{ fontFamily: 'Tahoma, sans-serif' }}
      onClick={() => setViewOpen(false)}
      onContextMenu={(e) => ctrl.openContextMenu(e)}
    >
      {/* Menu Bar */}
      <div className="flex items-center justify-between px-2 py-0.5 border-b border-[#ACA899] relative">
        <div className="flex items-center gap-3 text-[11px]">
          <button type="button" onClick={ctrl.createNewTextFile} className="hover:bg-[#316AC5] hover:text-white px-1 cursor-pointer">
            File
          </button>
          <span>Edit</span>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setViewOpen((v) => !v)}
              className={`px-1 cursor-pointer ${viewOpen ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5] hover:text-white'}`}
            >
              View
            </button>
            {viewOpen && (
              <div className="absolute left-0 top-full w-48 bg-white border border-[#ACA899] shadow-lg z-30 py-1 text-[11px]">
                {(['icons', 'list', 'details'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      ctrl.setViewMode(m);
                      setViewOpen(false);
                    }}
                    className="w-full text-left px-3 py-1 hover:bg-[#316AC5] hover:text-white cursor-pointer capitalize"
                  >
                    {ctrl.viewMode === m ? '* ' : '  '}
                    {m === 'icons' ? 'Tiles / Icons' : m}
                  </button>
                ))}
                <div className="my-1 border-t border-neutral-300" />
                <button
                  type="button"
                  onClick={() => {
                    ctrl.toggleHiddenFiles?.();
                    setViewOpen(false);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#316AC5] hover:text-white cursor-pointer"
                >
                  {ctrl.showHiddenFiles ? '[x] ' : '[ ] '}Show Hidden Files
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ctrl.toggleFileExtensions?.();
                    setViewOpen(false);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#316AC5] hover:text-white cursor-pointer"
                >
                  {ctrl.showFileExtensions ? '[x] ' : '[ ] '}Show File Extensions
                </button>
              </div>
            )}
          </div>
          <button type="button" onClick={ctrl.openControlPanel} className="hover:bg-[#316AC5] hover:text-white px-1 cursor-pointer">
            Tools
          </button>
          <button type="button" onClick={ctrl.openSystemProperties} className="hover:bg-[#316AC5] hover:text-white px-1 cursor-pointer">
            Help
          </button>
        </div>
        <div className="px-1.5 py-0.5 bg-white border border-[#ACA899] text-[10px] font-bold text-[#003399]">
          XP
        </div>
      </div>

      {/* Standard Toolbar with Glossy Green Circle Back Button (Zero Emojis) */}
      <div className="flex items-center gap-1.5 px-2 py-1 border-b border-[#ACA899] bg-[#F1EFE2]">
        <button type="button" disabled={!ctrl.canBack} onClick={ctrl.goBack} className="flex items-center gap-1 pr-2 rounded hover:bg-white/60 disabled:opacity-45 cursor-pointer">
          <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#6EE76B] to-[#1D8A1A] border border-[#14532D] text-white flex items-center justify-center font-bold shadow">
            ←
          </span>
          <span className="text-[11px] font-medium">Back</span>
        </button>
        <button type="button" disabled={!ctrl.canForward} onClick={ctrl.goForward} className="w-6 h-6 rounded-full bg-gradient-to-b from-[#86EFAC] to-[#22C55E] border border-[#15803D] text-white flex items-center justify-center font-bold disabled:opacity-40 cursor-pointer" title="Forward">
          →
        </button>
        <button type="button" disabled={!ctrl.canUp} onClick={ctrl.goUp} className="px-2 py-1 rounded hover:bg-white/70 border border-transparent hover:border-[#ACA899] disabled:opacity-40 cursor-pointer text-[11px]">
          Up
        </button>
        <div className="h-5 w-px bg-[#ACA899] mx-0.5" />
        <button
          type="button"
          onClick={() => setRoverSearchMode((s) => !s)}
          className={`px-2 py-1 rounded text-[11px] cursor-pointer ${roverSearchMode ? 'bg-[#316AC5] text-white font-semibold' : 'hover:bg-white/70'}`}
        >
          Search
        </button>
        <button type="button" onClick={ctrl.openDisplayProperties} className="px-2 py-1 rounded hover:bg-white/70 text-[11px] cursor-pointer">
          Appearance
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setViewOpen((v) => !v);
          }}
          className="px-2 py-1 rounded hover:bg-white/70 text-[11px] cursor-pointer"
        >
          Views ▾
        </button>
      </div>

      {/* Address Bar */}
      <form onSubmit={ctrl.handleAddressSubmit} className="flex items-center gap-2 px-2 py-1 border-b border-[#ACA899]">
        <span className="text-[11px] text-neutral-600">Address</span>
        <input
          value={ctrl.addressDraft}
          onChange={(e) => ctrl.setAddressDraft(e.target.value)}
          className="flex-1 px-2 py-0.5 bg-white border border-[#7F9DB9] text-[11px] outline-none select-text"
        />
        <button type="submit" className="px-2.5 py-0.5 rounded-xs bg-gradient-to-b from-[#6EE76B] to-[#1D8A1A] border border-[#14532D] text-white font-semibold text-[11px] cursor-pointer">
          Go
        </button>
      </form>

      {/* Main Content Split */}
      <AdaptiveDrawerLayout
        era="xp"
        drawerTitle="System Tasks & Rover"
        sidebarWidthClass="w-[218px]"
        className="flex-1 min-h-0"
        sidebar={
          <div
            className={`w-[224px] shrink-0 p-2 flex flex-col gap-1.5 overflow-y-auto overflow-x-hidden h-full ${isClassic ? 'border-r-2 border-[#808080]' : ''}`}
            style={{ background: paneBg }}
          >
          {roverSearchMode ? (
            <div data-testid="xp-search-companion-pane" className="flex flex-col gap-2">
              <form
                onSubmit={runCompanionSearch}
                className="rounded-t-md overflow-hidden shadow border border-white/60"
                style={{ background: cardBodyBg }}
              >
                <div
                  className="px-2.5 py-1.5 flex items-center justify-between font-bold text-[11px]"
                  style={{ background: cardHdrBg, color: cardHdrText }}
                >
                  <span>What do you want to search for?</span>
                  <button
                    type="button"
                    onClick={() => setRoverSearchMode(false)}
                    className="w-4 h-4 rounded-sm bg-white/80 hover:bg-white text-black text-[10px] leading-none cursor-pointer"
                    aria-label="Close Search Companion"
                  >
                    ×
                  </button>
                </div>
                <div className="p-2.5 space-y-2 text-[10.5px] text-neutral-900">
                  <div className="space-y-1">
                    {(
                      [
                        ['all', 'All files and folders'],
                        ['media', 'Pictures, music, or video'],
                        ['docs', 'Documents (txt, rtf, md, bat)'],
                      ] as const
                    ).map(([id, label]) => (
                      <label key={id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="xp-search-cat"
                          checked={searchCategory === id}
                          onChange={() => setSearchCategory(id)}
                        />
                        <span className={searchCategory === id ? 'font-bold text-[#003399]' : ''}>{label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold text-[#003399]">All or part of the file name:</label>
                    <input
                      data-testid="xp-search-filename"
                      autoFocus
                      value={roverQuery}
                      onChange={(e) => {
                        setRoverQuery(e.target.value);
                        setSearchAnimState(e.target.value.trim() ? 'search' : 'idle');
                      }}
                      placeholder="e.g. readme, .png, .bat"
                      className="w-full px-1.5 py-1 bg-white border border-[#7F9DB9] text-[10.5px] outline-none select-text"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold text-[#003399]">A word or phrase in the file:</label>
                    <input
                      data-testid="xp-search-content"
                      value={contentQuery}
                      onChange={(e) => {
                        setContentQuery(e.target.value);
                        setSearchAnimState(e.target.value.trim() ? 'search' : 'idle');
                      }}
                      placeholder="Search inside text files..."
                      className="w-full px-1.5 py-1 bg-white border border-[#7F9DB9] text-[10.5px] outline-none select-text"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="submit"
                      data-testid="xp-search-submit"
                      className="flex-1 py-1 rounded-[3px] border border-[#003C74] font-bold text-black cursor-pointer hover:brightness-95"
                      style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #ECE9D8 65%, #D8D2BD 100%)' }}
                    >
                      Search
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRoverQuery('');
                        setContentQuery('');
                        setSearchCategory('all');
                        setSearchAnimState('idle');
                      }}
                      className="px-2.5 py-1 rounded-[3px] border border-[#7F9DB9] bg-white hover:bg-neutral-100 cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </form>

              {/* Animated Rover / Merlin Character Stage */}
              <div className="rounded-md bg-[#FFFFE1] border border-black/70 p-2 text-[10px] leading-snug text-neutral-900 shadow">
                <div className="font-semibold text-[#003399] mb-1">
                  {companionChar === 'rover' ? 'Rover says:' : 'Merlin says:'}
                </div>
                <div>
                  {searchAnimState === 'search'
                    ? companionChar === 'rover'
                      ? 'Sniff, sniff! Digging through your Shared VFS folders...'
                      : 'Casting a crystal-orb scrying spell across C:\\...'
                    : searchResults.length > 0
                      ? `Found ${searchResults.length} matching file(s)! Click any item to open it.`
                      : 'Type a filename or text phrase above and click Search!'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5 pt-1 border-t border-amber-300/70">
                  <button
                    type="button"
                    data-testid="xp-switch-companion-btn"
                    onClick={() => setCompanionChar((c) => (c === 'rover' ? 'merlin' : 'rover'))}
                    className="px-1.5 py-0.5 rounded bg-[#0054E3] text-white font-semibold cursor-pointer hover:brightness-110"
                  >
                    {companionChar === 'rover' ? 'Switch to Merlin' : 'Switch to Rover'}
                  </button>
                  <button
                    type="button"
                    onClick={triggerCompanionTrick}
                    className="px-1.5 py-0.5 rounded bg-amber-200 hover:bg-amber-300 border border-amber-600/40 text-amber-950 font-semibold cursor-pointer"
                  >
                    Do a Trick!
                  </button>
                </div>
              </div>

              <div className="flex justify-center pt-1 pb-2">
                <button
                  type="button"
                  onClick={triggerCompanionTrick}
                  className="bg-transparent border-0 p-0 cursor-pointer"
                  aria-label="Animate search companion"
                >
                  <XpRoverArt
                    character={companionChar}
                    pose={companionPoseOverride === 'trick' ? 'trick' : searchAnimState === 'search' ? 'digging' : searchAnimState === 'found' ? 'found' : 'idle'}
                    size={112}
                    trickKind={companionTrick}
                  />
                </button>
              </div>
            </div>
          ) : (
          <>
          <div className="shrink-0 rounded-t-md overflow-hidden shadow">
            <button
              type="button"
              onClick={() => setOpenTasks((v) => !v)}
              className="w-full px-2.5 py-1 flex items-center justify-between font-bold text-[10.5px] cursor-pointer"
              style={{ background: cardHdrBg, color: cardHdrText }}
            >
              <span>{isRoot ? 'System Tasks' : 'File and Folder Tasks'}</span>
              <span className="w-4 h-4 rounded-full bg-white/80 border border-current/25 flex items-center justify-center text-[9px]">
                {openTasks ? '⌃' : '⌄'}
              </span>
            </button>
            {openTasks && (
              <div className="p-2 space-y-1 text-[10.5px] text-[#215DC6]" style={{ background: cardBodyBg }}>
                {isRoot ? (
                  <>
                    <button type="button" onClick={ctrl.openSystemProperties} className="block hover:underline text-left cursor-pointer">
                      View system information
                    </button>
                    <button type="button" onClick={ctrl.openProgramsFeatures} className="block hover:underline text-left cursor-pointer">
                      Add or remove programs
                    </button>
                    <button type="button" onClick={ctrl.openControlPanel} className="block hover:underline text-left cursor-pointer">
                      Change a setting
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={ctrl.createNewFolder} className="block hover:underline text-left cursor-pointer">
                      Make a new folder
                    </button>
                    <button type="button" onClick={ctrl.createNewTextFile} className="block hover:underline text-left cursor-pointer">
                      Create new text file
                    </button>
                    {selectedNode && (
                      <>
                        <button type="button" onClick={() => ctrl.handleItemOpen(selectedNode)} className="block hover:underline text-left cursor-pointer">
                          Open this item
                        </button>
                        <button type="button" onClick={ctrl.startRenameSelected} className="block hover:underline text-left cursor-pointer">
                          Rename this item
                        </button>
                        <button type="button" onClick={() => setClipboardCopy([selectedNode.id])} className="block hover:underline text-left cursor-pointer">
                          Copy this item
                        </button>
                        <button type="button" onClick={ctrl.deleteSelected} className="block hover:underline text-left cursor-pointer text-red-700">
                          Delete this item
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="shrink-0 rounded-t-md overflow-hidden shadow">
            <button
              type="button"
              onClick={() => setOpenPlaces((v) => !v)}
              className="w-full px-2.5 py-1 flex items-center justify-between font-bold text-[10.5px] cursor-pointer"
              style={{ background: cardHdrBg, color: cardHdrText }}
            >
              <span>Other Places</span>
              <span className="w-4 h-4 rounded-full bg-white/80 border border-current/25 flex items-center justify-center text-[9px]">
                {openPlaces ? '⌃' : '⌄'}
              </span>
            </button>
            {openPlaces && (
              <div className="p-2 space-y-1 text-[10.5px] text-[#215DC6]" style={{ background: cardBodyBg }}>
                <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.documents)} className="block hover:underline text-left cursor-pointer">
                  My Documents
                </button>
                <button type="button" onClick={() => ctrl.navigateTo(VFS_IDS.desktop)} className="block hover:underline text-left cursor-pointer">
                  Desktop
                </button>
                <button type="button" onClick={ctrl.openControlPanel} className="block hover:underline text-left cursor-pointer">
                  Control Panel
                </button>
              </div>
            )}
          </div>

          <div className="shrink-0 rounded-t-md overflow-hidden shadow">
            <button
              type="button"
              onClick={() => setOpenDetails((v) => !v)}
              className="w-full px-2.5 py-1 flex items-center justify-between font-bold text-[10.5px] cursor-pointer"
              style={{ background: cardHdrBg, color: cardHdrText }}
            >
              <span>Details</span>
              <span className="w-4 h-4 rounded-full bg-white/80 border border-current/25 flex items-center justify-center text-[9px]">
                {openDetails ? '⌃' : '⌄'}
              </span>
            </button>
            {openDetails && (
              <div className="p-2 text-[10.5px] text-neutral-800 space-y-0.5" style={{ background: cardBodyBg }}>
                {xpUsbSelected && spec?.hasUsbE ? (
                  <>
                    <div className="font-bold break-normal">{spec.usbLabel}</div>
                    <div className="text-neutral-700 leading-snug">Removable Disk · {spec.usbSizeLabel}</div>
                  </>
                ) : selectedNode?.id === VFS_IDS.rootC ? (
                  <>
                    <div className="font-bold">Local Disk (C:)</div>
                    <div className="text-neutral-700 leading-snug">
                      Local Disk · {spec?.fileSystem ?? 'NTFS'} · {spec?.cSummaryLabel ?? '26.4 GB free of 40.0 GB'}
                    </div>
                    <button
                      type="button"
                      onClick={() => ctrl.openDriveProperties?.({ letter: 'C', label: 'Local Disk (C:)' })}
                      className="text-[#215DC6] hover:underline font-semibold cursor-pointer pt-0.5"
                    >
                      View Drive Properties...
                    </button>
                  </>
                ) : selectedNode?.id === VFS_IDS.rootD ? (
                  <>
                    <div className="font-bold">{spec?.opticalLabel || 'WINXP_CD (D:)'}</div>
                    <div className="text-neutral-700 leading-snug">CD-RW Drive · {spec?.opticalSizeLabel ?? '584 MB / 650 MB'}</div>
                  </>
                ) : selectedNode ? (
                  <>
                    <div className="font-bold break-normal">{renderSmartFilename(fmtLabel(ctrl, selectedNode))}</div>
                    <div className="text-neutral-700 leading-snug">
                      {selectedNode.kind === 'folder' ? 'File Folder' : (selectedNode.fileType || 'File')}
                    </div>
                    {selectedNode.kind === 'file' && (
                      <div className="text-neutral-700">Size: {formatBytes(getNodeSizeBytes(ctrl.nodes, selectedNode.id))}</div>
                    )}
                    <div className="text-[10px] text-neutral-600">
                      Modified: {new Date(selectedNode.modifiedAt || Date.now()).toLocaleDateString()}
                    </div>
                  </>
                ) : !isRoot && currentFolderNode ? (
                  <>
                    <div className="font-bold break-normal">{getDisplayName(currentFolderNode, 'xp')}</div>
                    <div className="text-neutral-700">File Folder · {ctrl.items.length} item(s)</div>
                  </>
                ) : (
                  <>
                    <div className="font-bold">My Computer</div>
                    <div className="text-neutral-700">System Folder</div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Unclipped Compact Rover Container */}
          <div className="shrink-0 origin-top scale-[0.92] -mb-4">
            <XpRoverCompanion
              searchMode={roverSearchMode}
              onToggleSearchMode={setRoverSearchMode}
              searchQuery={roverQuery}
              onSearchQueryChange={setRoverQuery}
              cardHdrBg={cardHdrBg}
              cardHdrText={cardHdrText}
              cardBodyBg={cardBodyBg}
            />
          </div>
          </>
          )}
        </div>
        }
      >

        {/* Right Content Area */}
        <div
          className="flex-1 bg-white overflow-y-auto p-4"
          onClick={() => {
            ctrl.setSelectedId(null);
            setXpUsbSelected(false);
          }}
        >
          {roverSearchMode ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#7DA2CE] pb-1.5">
                <div className="font-bold text-[#003399]">
                  Search Results ({searchResults.length})
                  {searchCategory !== 'all' ? ` — ${searchCategory === 'media' ? 'Media' : 'Documents'}` : ''}
                </div>
                <button type="button" onClick={() => setRoverSearchMode(false)} className="px-2 py-0.5 rounded bg-[#D6DFF7] text-[#003399] font-semibold text-[11px] cursor-pointer">
                  ← Back to My Computer
                </button>
              </div>
              {searchResults.length === 0 ? (
                <div className="text-neutral-500 py-4">
                  Search is complete. There are no results to display in Shared VFS.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5">
                  {searchResults.map(({ node: file, snippet }) => (
                    <button
                      key={file.id}
                      type="button"
                      data-testid={`xp-search-hit-${file.id}`}
                      onClick={() => ctrl.handleItemOpen(file)}
                      className="flex items-start gap-2.5 p-2 rounded hover:bg-[#316AC5] hover:text-white text-left cursor-pointer border border-neutral-200 group"
                    >
                      <WinXPItemSVG kind="file" size={28} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{renderSmartFilename(fmtLabel(ctrl, file))}</span>
                          <span className="text-[10px] opacity-70 shrink-0 font-mono">
                            {formatBytes(getNodeSizeBytes(ctrl.nodes, file.id))}
                          </span>
                        </div>
                        <div className="text-[10px] opacity-75 truncate font-mono">
                          {getVfsPath(file.id, 'xp')}
                        </div>
                        {snippet && (
                          <div className="text-[10px] mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 group-hover:bg-white/20 text-neutral-700 group-hover:text-white truncate">
                            {snippet}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : isRoot ? (
            <div className="space-y-5">
              <div>
                <div className="font-bold text-[#003399] pb-1">Files Stored on This Computer</div>
                <div className="h-px mb-3" style={{ background: 'linear-gradient(90deg, #7DA2CE 0%, transparent 85%)' }} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button type="button" onDoubleClick={() => ctrl.navigateTo(VFS_IDS.documents)} className="flex items-center gap-3 p-1.5 rounded hover:bg-[#316AC5]/10 text-left cursor-pointer">
                    <WinXPItemSVG kind="shared" size={44} />
                    <div>
                      <div className="font-medium">Shared Documents</div>
                      <div className="text-[11px] text-neutral-500">System Folder</div>
                    </div>
                  </button>
                  <button type="button" onDoubleClick={() => ctrl.navigateTo(VFS_IDS.documents)} className="flex items-center gap-3 p-1.5 rounded hover:bg-[#316AC5]/10 text-left cursor-pointer">
                    <WinXPItemSVG kind="docs" size={44} />
                    <div>
                      <div className="font-medium">{userProfile.displayName}&apos;s Documents</div>
                      <div className="text-[11px] text-neutral-500">System Folder</div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <div className="font-bold text-[#003399] pb-1">Hard Disk Drives</div>
                <div className="h-px mb-3" style={{ background: 'linear-gradient(90deg, #7DA2CE 0%, transparent 85%)' }} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setXpUsbSelected(false);
                      ctrl.setSelectedId(VFS_IDS.rootC);
                    }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootC)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'C')}
                    className={`flex items-center gap-3 p-1.5 rounded cursor-pointer ${
                      ctrl.selectedId === VFS_IDS.rootC ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5]/10'
                    }`}
                  >
                    <WinXPItemSVG kind="hdd" size={44} />
                    <div>
                      <div className="font-medium">Local Disk (C:)</div>
                      <div className={`text-[11px] ${ctrl.selectedId === VFS_IDS.rootC ? 'text-white/85' : 'text-neutral-500'}`}>
                        {spec?.cSummaryLabel ?? '26.4 GB free of 40.0 GB'}
                      </div>
                    </div>
                  </div>
                  {spec?.hasHardDiskD && (
                    <div
                      onClick={(e) => { e.stopPropagation(); setXpUsbSelected(false); ctrl.setSelectedId(VFS_PARTITION_D_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_D_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'D')}
                      className={`flex items-center gap-3 p-1.5 rounded cursor-pointer ${
                        ctrl.selectedId === VFS_PARTITION_D_ID ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5]/10'
                      }`}
                    >
                      <WinXPItemSVG kind="hdd" size={44} />
                      <div>
                        <div className="font-medium">{spec.dDriveTitle}</div>
                        <div className={`text-[11px] ${ctrl.selectedId === VFS_PARTITION_D_ID ? 'text-white/85' : 'text-neutral-500'}`}>
                          {spec.dSummaryLabel}
                        </div>
                      </div>
                    </div>
                  )}
                  {spec?.hasHardDiskE && (
                    <div
                      onClick={(e) => { e.stopPropagation(); setXpUsbSelected(false); ctrl.setSelectedId(VFS_PARTITION_E_ID); }}
                      onDoubleClick={() => ctrl.navigateTo(VFS_PARTITION_E_ID)}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'E')}
                      className={`flex items-center gap-3 p-1.5 rounded cursor-pointer ${
                        ctrl.selectedId === VFS_PARTITION_E_ID ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5]/10'
                      }`}
                    >
                      <WinXPItemSVG kind="hdd" size={44} />
                      <div>
                        <div className="font-medium">{spec.eDriveTitle}</div>
                        <div className={`text-[11px] ${ctrl.selectedId === VFS_PARTITION_E_ID ? 'text-white/85' : 'text-neutral-500'}`}>
                          {spec.eSummaryLabel}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Group 3: F: Optical & G: USB strictly under Removable Storage */}
              <div>
                <div className="font-bold text-[#003399] pb-1">Devices with Removable Storage</div>
                <div className="h-px mb-3" style={{ background: 'linear-gradient(90deg, #7DA2CE 0%, transparent 85%)' }} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onDoubleClick={() => {
                      try {
                        soundEngine.playFloppyRattle();
                      } catch {
                        /* ignore */
                      }
                      useRealismStore.getState().setFloppyModalOpen(true);
                    }}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'A')}
                    className="flex items-center gap-3 p-1.5 rounded hover:bg-[#316AC5]/10 cursor-pointer"
                  >
                    <FloppyDriveSVG size={40} />
                    <div>
                      <div className="font-medium">3½ Floppy (A:)</div>
                      <div className="text-[11px] text-neutral-500">1.44 MB Floppy Drive</div>
                    </div>
                  </div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setXpUsbSelected(false);
                      ctrl.setSelectedId(VFS_IDS.rootD);
                    }}
                    onDoubleClick={() => ctrl.navigateTo(VFS_IDS.rootD)}
                    onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'F')}
                    className={`flex items-center gap-3 p-1.5 rounded cursor-pointer ${
                      ctrl.selectedId === VFS_IDS.rootD ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5]/10'
                    }`}
                  >
                    <OpticalDriveSVG size={42} />
                    <div>
                      <div className="font-medium">{spec?.opticalLabel || 'WINXP_CD (F:)'}</div>
                      <div className={`text-[11px] ${ctrl.selectedId === VFS_IDS.rootD ? 'text-white/85' : 'text-neutral-500'}`}>
                        CD-RW · {spec?.opticalSizeLabel ?? '584 MB / 650 MB'}
                      </div>
                    </div>
                  </div>
                  {spec?.hasUsbE && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        ctrl.setSelectedId(null);
                        setXpUsbSelected(true);
                      }}
                      onDoubleClick={() => ctrl.openDriveProperties?.({ letter: 'G', label: spec.usbLabel })}
                      onContextMenu={(e) => ctrl.openDriveContextMenu?.(e, 'G')}
                      className={`flex items-center gap-3 p-1.5 rounded cursor-pointer ${
                        xpUsbSelected ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5]/10'
                      }`}
                    >
                      <UsbDriveSVG size={40} />
                      <div>
                        <div className="font-medium">{spec.usbLabel}</div>
                        <div className={`text-[11px] ${xpUsbSelected ? 'text-white/85' : 'text-neutral-500'}`}>
                          Removable · {spec.usbSizeLabel}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            renderVfsList(ctrl)
          )}
        </div>
      </AdaptiveDrawerLayout>
    </div>
  );
};
