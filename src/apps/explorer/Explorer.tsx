import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { ContextMenu, ContextMenuItem } from '../../components/ContextMenu';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from '../../components/EraFileIcons';
import { ShellContextMenu } from '../../components/ShellContextMenu';
import { useRealismStore } from '../../components/realismStore';
import { openNode } from '../../kernel/commands';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import type { AppId, VFSNode } from '../../kernel/types';
import {
  getChildren,
  getDisplayName,
  getNodeSizeBytes,
  getPath,
  resolvePath,
  useVFS,
  VFS_IDS,
} from '../../kernel/vfs';
import { Z_LAYERS } from '../../kernel/zLayers';
import { useWindowManager } from '../../kernel/windowManager';
import { requestRegMerge } from '../../system/registryStore';
import { requestUacElevation, shouldPromptUac } from '../../system/uacStore';
import { openWordPad } from '../WordPadApp';
import { openArchiveStudio } from '../ArchiveStudioApp';
import { openCardfile } from '../CardfileApp';
import { openMovieMaker } from '../MovieMakerApp';
import { compressNodesToZip, createFile as vfsCreateFile, createFolder as vfsCreateFolder, VFS_DOWNLOADS_ID } from '../../system/vfsStore';
import { decodeUtf8Bytes, extractZipEntries, resolveZipNodeBytes, verifyZipIntegrity } from '../../system/zipEngine';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { useFileClipboard } from '../../system/fileClipboard';
import {
  type ShellVerb,
  openFilePropertiesDialog,
  openShellActionModal,
  togglePinStart,
  togglePinTaskbar,
  useShellPins,
} from '../../system/shellVerbRegistry';
import { useSystemSettings } from '../../system/systemSettingsStore';
import {
  checkReservedDeviceNameError,
  copyNodes,
  exportNodeToRealPc,
  getEffectiveDriveD,
  getVfsPath,
  importRealFiles,
  isImageNode,
  openImageViewer,
  redoVfs,
  rotateImageNode,
  setCustomWallpaperDataUrl,
  undoVfs,
  useBurnedCd,
  VFS_PARTITION_D_ID,
  VFS_PARTITION_E_ID,
  VFS_ROOT_E_ID,
} from '../../system/vfsStore';
import { VistaExplorer, Win7Explorer } from './AeroExplorers';
import { Win1Explorer, Win31Explorer, Win98Explorer, WinXPExplorer } from './ClassicExplorers';
import { ExplorerDriveDialog, type DrivePropsTarget } from './ExplorerDriveDialog';
import { getEraStorageSpec } from './explorerDriveMeta';
import { Win10Explorer, Win11Explorer, Win8Explorer } from './ModernExplorers';
import type { ExplorerController, ExplorerViewMode } from './types';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const Explorer: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const initialFolder = typeof props.folderId === 'string' ? props.folderId : VFS_IDS.computer;

  const era = useSystem((s) => s.era);
  const setDialUpOpen = useSystem((s) => s.setDialUpOpen);
  const nodes = useVFS((s) => s.nodes);
  const createFolder = useVFS((s) => s.createFolder);
  const createFile = useVFS((s) => s.createFile);
  const renameVFS = useVFS((s) => s.rename);
  const recycleVFS = useVFS((s) => s.recycle);
  const restoreVFS = useVFS((s) => s.restore);
  const removeForever = useVFS((s) => s.removeForever);

  const setTitle = useWindowManager((s) => s.setTitle);
  const showMessageBox = useWindowManager((s) => s.showMessageBox);

  const setSystemPropsOpen = useRealismStore((s) => s.setSystemPropsOpen);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const setRecycleConfirmOpen = useRealismStore((s) => s.setRecycleConfirmOpen);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const usbInserted = useRealismStore((s) => s.usbInserted);
  const setUsbInserted = useRealismStore((s) => s.setUsbInserted);
  const pins = useShellPins();
  const { settings: sysSettings, update: updateSys } = useSystemSettings();

  const stripExt = (name: string, kind: VFSNode['kind']) => {
    if (sysSettings.showFileExtensions || kind !== 'file') return name;
    return name.replace(/\.(txt|exe|sys|ini|bmp|mid|rar|bat|cfg)$/i, '');
  };

  const getEraHiddenFiles = (): VFSNode[] => {
    const names =
      era === '1.0' || era === '3.1' || era === '95'
        ? ['IO.SYS', 'MSDOS.SYS', 'CONFIG.SYS', 'AUTOEXEC.BAT']
        : era === 'xp' || era === 'vista' || era === '7'
          ? ['boot.ini', 'ntldr', 'pagefile.sys', 'desktop.ini']
          : ['hiberfil.sys', 'pagefile.sys', 'swapfile.sys', '$Recycle.Bin', 'desktop.ini'];
    return names.map((nm, i) => ({
      id: `hidden:${era}:${nm}`,
      name: nm,
      kind: nm === '$Recycle.Bin' ? 'folder' : 'file',
      fileType: 'system',
      parentId: VFS_IDS.rootC,
      size: 64 * 1024 * (i + 1),
      createdAt: Date.now() - 86400_000 * 365,
      modifiedAt: Date.now() - 86400_000 * 30,
      props: { hiddenSystem: true },
    }));
  };

  const clipboardMode = useFileClipboard((s) => s.mode);
  const clipboardIds = useFileClipboard((s) => s.itemIds);
  const setClipboardCopy = useFileClipboard((s) => s.setCopy);
  const setClipboardCut = useFileClipboard((s) => s.setCut);
  const pasteInto = useFileClipboard((s) => s.pasteInto);
  const recordUndo = useFileClipboard((s) => s.recordUndo);

  const [history, setHistory] = useState<string[]>([initialFolder]);
  const [histIdx, setHistIdx] = useState(0);
  const currentId = history[histIdx] ?? VFS_IDS.computer;

  const [viewMode, setViewMode] = useState<ExplorerViewMode>('icons');
  const [sortField, setSortField] = useState<'name' | 'size' | 'type' | 'date'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [addressDraft, setAddressDraft] = useState(() => getPath(nodes, currentId, era));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedIdRaw] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [permDeleteIds, setPermDeleteIds] = useState<string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null);
  const [shellMenu, setShellMenu] = useState<{
    x: number;
    y: number;
    node: VFSNode | null;
    isBackground?: boolean;
    driveLetter?: 'A' | 'C' | 'D' | 'E' | 'F' | 'G';
    expanded: boolean;
  } | null>(null);
  const [drivePropsTarget, setDrivePropsTarget] = useState<DrivePropsTarget | null>(null);
  const [dragOverFiles, setDragOverFiles] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const explorerRootRef = useRef<HTMLDivElement>(null);
  const typeAheadRef = useRef<{ buf: string; ts: number }>({ buf: '', ts: 0 });
  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('win_sim_dark_mode') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const on9x = (ev: Event) => {
      const next = (ev as CustomEvent<'95' | '98'>).detail;
      if (next === '95' || next === '98') setWin9xEdition(next);
    };
    const onTheme = () => {
      try {
        const regRaw = localStorage.getItem('wes.reg.v1');
        if (regRaw) {
          setDarkMode(regRaw.includes('"DarkMode","data":1') || regRaw.includes('"DarkMode":1'));
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('wes:win9x-edition', on9x);
    window.addEventListener('storage', onTheme);
    return () => {
      window.removeEventListener('wes:win9x-edition', on9x);
      window.removeEventListener('storage', onTheme);
    };
  }, []);

  const storageSpec = useMemo(
    () => getEraStorageSpec(era, win9xEdition, sysSettings.storageUsedGb, usbInserted),
    [era, win9xEdition, sysSettings.storageUsedGb, usbInserted],
  );

  const setSelectedId = (id: string | null) => {
    setSelectedIdRaw(id);
    setSelectedIds(id ? [id] : []);
  };

  const burnedCd = useBurnedCd();
  const driveD = useMemo(() => getEffectiveDriveD(era), [era, burnedCd]);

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
      if (next === '8' || next === '8.1') setWin8Edition(next);
    };
    window.addEventListener('wes:win8-edition', onEd);
    return () => window.removeEventListener('wes:win8-edition', onEd);
  }, []);

  useEffect(() => {
    setAddressDraft(getPath(nodes, currentId, era));
    let label = ERA_CONFIG[era].folderAliases.computer;
    if (era === '8' && currentId === VFS_IDS.computer) {
      label = win8Edition === '8' ? 'Computer' : 'This PC';
    }
    if (currentId === VFS_IDS.rootD) label = driveD.drive.name;
    else if (currentId === VFS_PARTITION_D_ID) label = storageSpec.dDriveTitle || 'Games & Archive (D:)';
    else if (currentId === VFS_PARTITION_E_ID) label = storageSpec.eDriveTitle || 'Media Vault (E:)';
    else if (nodes[currentId]) label = getDisplayName(nodes[currentId], era);

    if (era === '1.0') setTitle(windowId, `MS-DOS Executive - ${label}`);
    else if (era === '3.1') setTitle(windowId, `File Manager - [${label}]`);
    else setTitle(windowId, label);
  }, [currentId, era, win8Edition, nodes, driveD.drive.name, setTitle, windowId]);

  const navigateTo = (folderId: string) => {
    if (folderId === VFS_IDS.rootD && driveD.drive.props?.empty) {
      void showMessageBox({
        title: 'CD Drive (D:)',
        message: 'Please insert a disk into drive D:.',
        icon: 'info',
        buttons: ['OK'],
      });
      return;
    }
    try {
      soundEngine.playNavClick();
    } catch {
      /* audio unavailable */
    }
    if (folderId === currentId) return;
    const nextHist = [...history.slice(0, histIdx + 1), folderId];
    setHistory(nextHist);
    setHistIdx(nextHist.length - 1);
    setSelectedId(null);
    setRenamingId(null);
    setSearchQuery('');
  };

  const canBack = histIdx > 0;
  const canForward = histIdx < history.length - 1;
  const canUp = currentId !== VFS_IDS.computer;

  const goBack = () => {
    if (!canBack) return;
    setHistIdx((i) => i - 1);
    setSelectedId(null);
  };

  const goForward = () => {
    if (!canForward) return;
    setHistIdx((i) => i + 1);
    setSelectedId(null);
  };

  const goUp = () => {
    if (!canUp) return;
    if (
      currentId === VFS_IDS.rootC ||
      currentId === VFS_IDS.rootD ||
      currentId === VFS_PARTITION_D_ID ||
      currentId === VFS_PARTITION_E_ID ||
      currentId === VFS_IDS.recycle
    ) {
      navigateTo(VFS_IDS.computer);
      return;
    }
    const node = nodes[currentId];
    navigateTo(node?.parentId ?? VFS_IDS.computer);
  };

  const rawItems = useMemo<VFSNode[]>(() => {
    if (currentId === VFS_IDS.computer) {
      return [
        nodes[VFS_IDS.rootC],
        storageSpec.hasHardDiskD ? nodes[VFS_PARTITION_D_ID] : null,
        storageSpec.hasHardDiskE ? nodes[VFS_PARTITION_E_ID] : null,
        storageSpec.hasOpticalD ? driveD.drive : null,
      ].filter(Boolean) as VFSNode[];
    }
    if (currentId === VFS_IDS.rootD) {
      return driveD.children;
    }
    const base = getChildren(nodes, currentId, era);
    if (currentId === VFS_IDS.rootC && sysSettings.showHiddenFiles) {
      return [...base, ...getEraHiddenFiles()];
    }
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, era, nodes, driveD, sysSettings.showHiddenFiles]);

  const items = useMemo<VFSNode[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? rawItems
      : rawItems.filter((n) => getDisplayName(n, era).toLowerCase().includes(q));
    return [...filtered].sort((a, b) => {
      // Keep folders/drives above files when sorting by name
      if (sortField === 'name') {
        const aRank = a.kind === 'drive' ? 0 : a.kind === 'folder' ? 1 : 2;
        const bRank = b.kind === 'drive' ? 0 : b.kind === 'folder' ? 1 : 2;
        if (aRank !== bRank) return sortDir === 'asc' ? aRank - bRank : bRank - aRank;
      }
      let cmp = 0;
      if (sortField === 'name') {
        cmp = getDisplayName(a, era).localeCompare(getDisplayName(b, era));
      } else if (sortField === 'size') {
        cmp = getNodeSizeBytes(nodes, a.id) - getNodeSizeBytes(nodes, b.id);
      } else if (sortField === 'type') {
        const at = a.kind === 'drive' ? 'Drive' : a.kind === 'folder' ? 'Folder' : a.fileType ?? 'File';
        const bt = b.kind === 'drive' ? 'Drive' : b.kind === 'folder' ? 'Folder' : b.fileType ?? 'File';
        cmp = at.localeCompare(bt);
      } else {
        cmp = (a.modifiedAt ?? 0) - (b.modifiedAt ?? 0);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rawItems, searchQuery, era, sortField, sortDir, nodes]);

  const toggleSort = (field: 'name' | 'size' | 'type' | 'date') => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const isRecycleView = currentId === VFS_IDS.recycle;
  const isReadOnlyView = currentId === VFS_IDS.computer || currentId === VFS_IDS.rootD || isRecycleView;

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hit = resolvePath(nodes, addressDraft, era);
    if (!hit) {
      void showMessageBox({
        title: 'Address',
        message: `Windows cannot find '${addressDraft}'. Check the spelling and try again.`,
        icon: 'error',
        buttons: ['OK'],
      });
      return;
    }
    if (hit.kind === 'folder' || hit.kind === 'drive') {
      navigateTo(hit.id);
    } else {
      openNode(hit);
    }
  };

  const handleItemOpen = (item: VFSNode) => {
    if (item.id === VFS_IDS.rootD && item.props?.empty) {
      void showMessageBox({
        title: 'CD Drive (D:)',
        message: 'Please insert a disk into drive D:.',
        icon: 'info',
        buttons: ['OK'],
      });
      return;
    }
    if (item.kind === 'folder' || item.kind === 'drive') {
      navigateTo(item.id);
      return;
    }
    const lowerName = item.name.toLowerCase();
    const upperName = item.name.toUpperCase();

    if (isImageNode(item) || /\.(svg|png|jpe?g|bmp|gif|webp)$/i.test(lowerName)) {
      openImageViewer(item.id);
      return;
    }
    if (item.kind === 'file' && (lowerName.endsWith('.bat') || lowerName.endsWith('.cmd'))) {
      useWindowManager.getState().open('terminal', { initialScriptPath: getVfsPath(item.id, era) });
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.reg')) {
      const doMerge = () => requestRegMerge({ fileName: item.name, content: item.content ?? '' });
      if ((era === 'vista' || era === '7') && shouldPromptUac(era, sysSettings, true).prompt) {
        requestUacElevation({
          appName: 'Registry Editor (regedit.exe)',
          appId: 'regedit',
          publisher: 'Microsoft Windows',
          verified: true,
          commandLine: `regedit.exe /s "${getVfsPath(item.id, era)}"`,
          isAppChange: true,
          onAllow: doMerge,
        });
      } else {
        doMerge();
      }
      return;
    }
    if (item.kind === 'file' && (lowerName.endsWith('.rtf') || lowerName.endsWith('.wri'))) {
      openWordPad({ nodeId: item.id, fileName: item.name, content: item.content ?? '' });
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.crd')) {
      openCardfile({ nodeId: item.id, fileName: item.name });
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.cal')) {
      window.dispatchEvent(new CustomEvent('wes:open-calendar-1985', { detail: { nodeId: item.id } }));
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.rec')) {
      window.dispatchEvent(new CustomEvent('wes:open-macro-recorder', { detail: { nodeId: item.id } }));
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.pif')) {
      window.dispatchEvent(new CustomEvent('wes:open-spooler', { detail: { mode: 'pif' } }));
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.mswmm')) {
      openMovieMaker({ nodeId: item.id, fileName: item.name });
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.scr')) {
      const mode = lowerName.includes('maze')
        ? 'maze3d'
        : lowerName.includes('pipe')
          ? 'pipes'
          : lowerName.includes('myst')
            ? 'mystify'
            : lowerName.includes('ribbon')
              ? 'ribbons'
              : lowerName.includes('bubble')
                ? 'bubbles'
                : 'starfield';
      window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode } }));
      return;
    }
    if (item.kind === 'file' && lowerName.endsWith('.thm')) {
      const isSpace = lowerName.includes('space');
      const isInside = lowerName.includes('inside');
      const themeTitle = isSpace
        ? 'Microsoft Plus! Space'
        : isInside
          ? 'Microsoft Plus! Inside Your PC'
          : 'Microsoft Plus! Mystery Creatures';
      const svgBg = isSpace
        ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><radialGradient id="g" cx="50%" cy="40%" r="70%"><stop offset="0%" stop-color="#1E3A8A"/><stop offset="100%" stop-color="#020617"/></radialGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="140" cy="95" r="2" fill="#FFF"/><circle cx="290" cy="140" r="1.5" fill="#E0F2FE"/><circle cx="610" cy="80" r="2.2" fill="#FDE047"/><circle cx="480" cy="180" r="1.6" fill="#FFF"/><circle cx="710" cy="240" r="2" fill="#FFF"/><circle cx="580" cy="310" r="46" fill="#0EA5E9" opacity="0.8"/><ellipse cx="580" cy="310" rx="88" ry="18" fill="none" stroke="#FDE047" stroke-width="5" opacity="0.7" transform="rotate(-14 580 310)"/><text x="28" y="470" fill="#BAE6FD" font-family="Tahoma" font-size="14">Microsoft Plus! Space</text></svg>'
        : isInside
          ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#062B28"/><g stroke="#14B8A6" stroke-width="2" fill="none" opacity="0.65"><path d="M0 120H240L290 170H540L600 110H800"/><path d="M0 300H180L230 250H460L520 310H800"/><path d="M120 0V200L160 240V500"/><path d="M620 0V180L560 240V500"/></g><rect x="330" y="180" width="140" height="140" rx="8" fill="#0F172A" stroke="#5EEAD4" stroke-width="3"/><text x="400" y="256" text-anchor="middle" fill="#99F6E4" font-family="Courier New" font-size="18" font-weight="bold">CPU 98</text></svg>'
          : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2E1065"/><stop offset="100%" stop-color="#0F172A"/></linearGradient></defs><rect width="800" height="500" fill="url(#c)"/><circle cx="620" cy="130" r="68" fill="#FDE68A" opacity="0.88"/><path d="M0 360 Q220 260 440 340 Q620 280 800 350 L800 500 L0 500 Z" fill="#1E1B4B"/><text x="28" y="470" fill="#DDD6FE" font-family="Tahoma" font-size="14">Microsoft Plus! Mystery Creatures</text></svg>';
      setCustomWallpaperDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgBg)}`);
      emitOsNotification({
        title: isFa ? 'تم Microsoft Plus! اعمال شد' : 'Microsoft Plus! Theme Applied',
        body: isFa
          ? `تم «${themeTitle}» با موفقیت روی دسکتاپ اعمال شد.`
          : `Applied "${themeTitle}" to your desktop.`,
        appName: 'Plus! Themes',
        iconKind: 'system',
      });
      try {
        soundEngine.playStartupChime(era);
      } catch {
        /* ignore */
      }
      return;
    }
    if (item.props?.launchHover || upperName === 'HOVER.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-hover-game'));
      return;
    }
    if (upperName === 'INKBALL.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-inkball'));
      return;
    }
    if (upperName === 'MAHJONG.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-mahjong-titans'));
      return;
    }
    if (upperName === 'JDBGMGR.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-retro-easter-egg', { detail: { mode: 'bear' } }));
      return;
    }
    if (upperName === 'PINBALL.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-space-pinball'));
      return;
    }
    if (upperName === 'CHESS.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-chess-titans'));
      return;
    }
    if (upperName === 'CONTROL.EXE') {
      useWindowManager.getState().open('controlpanel');
      return;
    }
    if (upperName === 'NOTEPAD.EXE') {
      useWindowManager.getState().open('notepad');
      return;
    }
    if (upperName === 'WINMINE.EXE') {
      useWindowManager.getState().open('minesweeper');
      return;
    }
    if (upperName === 'SOL.EXE') {
      window.dispatchEvent(new CustomEvent('wes:open-solitaire'));
      return;
    }
    if (upperName === 'CALC.EXE') {
      useWindowManager.getState().open('calculator');
      return;
    }
    if (upperName === 'PAINT.EXE' || upperName === 'MSPAINT.EXE') {
      useWindowManager.getState().open('paint');
      return;
    }
    if (upperName === 'REGEDIT.EXE') {
      useWindowManager.getState().open('regedit');
      return;
    }
    if (typeof item.props?.appLaunch === 'string') {
      const target = item.props.appLaunch;
      if (target === 'pinball') {
        window.dispatchEvent(new CustomEvent('wes:open-space-pinball'));
        return;
      }
      if (target === 'chesstitans') {
        window.dispatchEvent(new CustomEvent('wes:open-chess-titans'));
        return;
      }
      if (target === 'inkball') {
        window.dispatchEvent(new CustomEvent('wes:open-inkball'));
        return;
      }
      if (target === 'mahjong') {
        window.dispatchEvent(new CustomEvent('wes:open-mahjong-titans'));
        return;
      }
    }
    if (item.kind === 'file' && /\.(mp3|wav|ogg|mid|wma|m3u|pls|webm|mp4)$/i.test(lowerName)) {
      const isVideo = /\.(webm|mp4)$/i.test(lowerName);
      const targetApp =
        isVideo || era === '3.1' || era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11'
          ? 'mediaplayer'
          : 'winamp';
      useWindowManager.getState().open(targetApp, { fileId: item.id });
      return;
    }
    if (item.kind === 'file' && (lowerName.endsWith('.zip') || lowerName.endsWith('.rar') || lowerName.endsWith('.cab'))) {
      openArchiveStudio({ nodeId: item.id, fileName: item.name });
      return;
    }
    if (
      item.kind === 'file' &&
      /\.(txt|md|ini|log|json|csv|sys|cfg|inf|nfo|html?|xml|js|ts|css)$/i.test(lowerName)
    ) {
      useWindowManager.getState().open('notepad', { fileId: item.id, title: `${item.name} - Notepad` });
      return;
    }
    openNode(item);
  };

  const createNewFolder = () => {
    const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
    const created = createFolder(target, ERA_CONFIG[era].newFolderName);
    recordUndo({ kind: 'create', ids: [created.id] });
    if (target === currentId) {
      setSelectedId(created.id);
      setRenamingId(created.id);
      setRenameDraft(created.name);
    }
  };

  const createNewTextFile = () => {
    const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
    const created = createFile(target, 'New Text Document.txt', '', 'text');
    recordUndo({ kind: 'create', ids: [created.id] });
    if (target === currentId) {
      setSelectedId(created.id);
      setRenamingId(created.id);
      setRenameDraft(created.name);
    }
  };

  const commitRename = (id: string) => {
    setRenamingId(null);
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    const reservedErr = checkReservedDeviceNameError(trimmed, isFa);
    if (reservedErr) {
      void showMessageBox({
        title: isFa ? 'نام دستگاه رزروشده' : 'Invalid File Name',
        message: reservedErr,
        icon: 'error',
        buttons: ['OK'],
      });
      return;
    }
    const oldName = nodes[id]?.name ?? '';
    const res = renameVFS(id, trimmed);
    if (!res.error) {
      if (trimmed.toLowerCase() === "and now, the moment you've all been waiting for") {
        window.dispatchEvent(new CustomEvent('wes:open-retro-easter-egg', { detail: { mode: 'credits95' } }));
      }
      if (oldName && oldName !== trimmed) {
        recordUndo({ kind: 'rename', id, oldName, newName: trimmed });
      }
    } else {
      void showMessageBox({
        title: 'Rename',
        message: res.error,
        icon: 'error',
        buttons: ['OK'],
      });
    }
  };

  const activeDeletableSelection = () => {
    const pool = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
    return pool.filter((id) => {
      const n = nodes[id];
      return Boolean(n && !n.systemFolder && n.kind !== 'drive');
    });
  };

  const deleteSelected = () => {
    if (isReadOnlyView) return;
    const targets = activeDeletableSelection();
    if (targets.length === 0) return;
    recordUndo({ kind: 'delete', ids: targets });
    for (const id of targets) recycleVFS(id);
    setSelectedId(null);
    try {
      soundEngine.playRecycleCrunch();
    } catch {
      /* ignore */
    }
  };

  const restoreSelected = () => {
    if (!selectedId || !isRecycleView) return;
    restoreVFS(selectedId);
    setSelectedId(null);
  };

  useEffect(() => {
    const onAction = (ev: Event) => {
      const detail = (ev as CustomEvent<{ windowId: string; action: string }>).detail;
      if (!detail || detail.windowId !== windowId) return;
      const targets = (selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []).filter(
        (id) => {
          const n = nodes[id];
          return Boolean(n && !n.systemFolder && n.kind !== 'drive');
        },
      );
      if (detail.action === 'select-all') {
        const allIds = items.map((i) => i.id);
        setSelectedIdRaw(allIds[0] ?? null);
        setSelectedIds(allIds);
      } else if (detail.action === 'copy') {
        if (targets.length > 0) setClipboardCopy(targets);
      } else if (detail.action === 'cut') {
        if (!isReadOnlyView && targets.length > 0) setClipboardCut(targets);
      } else if (detail.action === 'paste') {
        if (!isReadOnlyView) {
          const pasted = pasteInto(currentId);
          if (pasted.length > 0) {
            setSelectedIdRaw(pasted[0]);
            setSelectedIds(pasted);
          }
        }
      } else if (detail.action === 'new-folder') {
        if (!isReadOnlyView) createNewFolder();
      } else if (detail.action === 'rename') {
        startRenameSelected();
      } else if (detail.action === 'delete') {
        deleteSelected();
      } else if (detail.action === 'perm-delete') {
        if (targets.length > 0) setPermDeleteIds(targets);
      }
    };
    window.addEventListener('winsim:explorer-action', onAction);
    return () => window.removeEventListener('winsim:explorer-action', onAction);
  });

  useEffect(() => {
    if (permDeleteIds.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPermDeleteIds([]);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        for (const id of permDeleteIds) removeForever(id);
        setPermDeleteIds([]);
        setSelectedId(null);
        try {
          soundEngine.playRecycleCrunch();
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [permDeleteIds, removeForever]);

  const startRenameSelected = () => {
    if (!selectedId || isReadOnlyView) return;
    const node = nodes[selectedId];
    if (!node) return;
    setRenamingId(node.id);
    setRenameDraft(node.name);
  };

  const openContextMenu = (e: React.MouseEvent, target?: VFSNode) => {
    e.preventDefault();
    e.stopPropagation();

    if (target) {
      setSelectedId(target.id);
      setCtxMenu(null);
      setShellMenu({ x: e.clientX, y: e.clientY, node: target, isBackground: false, expanded: false });
      return;
    }

    setCtxMenu(null);
    setShellMenu({ x: e.clientX, y: e.clientY, node: null, isBackground: true, expanded: false });
  };

  useEffect(() => {
    const onExplorerKeyDown = (e: KeyboardEvent) => {
      if (useWindowManager.getState().activeId !== windowId) return;
      if (renamingId || shellMenu || permDeleteIds.length > 0 || drivePropsTarget) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.tagName === 'SELECT' ||
          t.isContentEditable)
      ) {
        return;
      }

      const navList: VFSNode[] =
        currentId === VFS_IDS.computer
          ? [
              nodes[VFS_IDS.rootC],
              storageSpec.hasHardDiskD ? nodes[VFS_PARTITION_D_ID] : null,
              storageSpec.hasHardDiskE ? nodes[VFS_PARTITION_E_ID] : null,
              storageSpec.hasOpticalD ? driveD.drive : null,
              usbInserted && nodes[VFS_ROOT_E_ID] ? nodes[VFS_ROOT_E_ID] : null,
            ].filter(Boolean) as VFSNode[]
          : items;

      const selectAndScroll = (id: string) => {
        setSelectedId(id);
        const el = document.querySelector(`[data-vfs-item-id="${CSS.escape(id)}"]`) as HTMLElement | null;
        el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      };

      const curIdx = selectedId ? navList.findIndex((n) => n.id === selectedId) : -1;

      // Alt + Navigation / Properties
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goBack();
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          goForward();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          goUp();
          return;
        }
        if (e.key === 'Enter' && selectedId && nodes[selectedId]) {
          e.preventDefault();
          const sel = nodes[selectedId];
          if (sel.kind === 'drive') {
            const dl: 'A' | 'C' | 'D' | 'E' | 'F' | 'G' =
              sel.id === VFS_PARTITION_D_ID
                ? 'D'
                : sel.id === VFS_PARTITION_E_ID
                  ? 'E'
                  : sel.id === VFS_IDS.rootD
                    ? storageSpec.opticalLetter
                    : sel.id === VFS_ROOT_E_ID
                      ? 'G'
                      : 'C';
            setDrivePropsTarget({ letter: dl, label: getDisplayName(sel, era) });
          } else {
            openFilePropertiesDialog(sel.id, 'general');
          }
          return;
        }
      }

      // Context Menu via Shift+F10 or ContextMenu key
      if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedId && nodes[selectedId]) {
          const el = document.querySelector(`[data-vfs-item-id="${CSS.escape(selectedId)}"]`);
          const rect = el?.getBoundingClientRect();
          setShellMenu({
            x: rect ? Math.round(rect.left + Math.min(rect.width, 80)) : Math.round(window.innerWidth * 0.42),
            y: rect ? Math.round(rect.top + Math.min(rect.height, 28)) : Math.round(window.innerHeight * 0.42),
            node: nodes[selectedId],
            isBackground: false,
            expanded: false,
          });
        } else {
          setShellMenu({
            x: Math.round(window.innerWidth * 0.42),
            y: Math.round(window.innerHeight * 0.42),
            node: null,
            isBackground: true,
            expanded: false,
          });
        }
        return;
      }

      // Ctrl shortcuts
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'a') {
          e.preventDefault();
          const allIds = navList.map((n) => n.id);
          setSelectedIdRaw(allIds[0] ?? null);
          setSelectedIds(allIds);
          return;
        }
        if (k === 'c') {
          const targets = activeDeletableSelection();
          if (targets.length > 0) {
            e.preventDefault();
            setClipboardCopy(targets);
          }
          return;
        }
        if (k === 'x' && !isReadOnlyView) {
          const targets = activeDeletableSelection();
          if (targets.length > 0) {
            e.preventDefault();
            setClipboardCut(targets);
          }
          return;
        }
        if (k === 'v' && !isReadOnlyView) {
          e.preventDefault();
          const pasted = pasteInto(currentId);
          if (pasted.length > 0) {
            setSelectedIdRaw(pasted[0]);
            setSelectedIds(pasted);
          }
          return;
        }
        if (k === 'z') {
          e.preventDefault();
          undoVfs(isFa);
          return;
        }
        if (k === 'y') {
          e.preventDefault();
          redoVfs(isFa);
          return;
        }
      }

      if (e.key === 'F5') {
        e.preventDefault();
        try {
          soundEngine.playNavClick();
        } catch {
          /* ignore */
        }
        setSelectedId(null);
        return;
      }

      if (e.key === 'F2' && selectedId && !isReadOnlyView) {
        e.preventDefault();
        startRenameSelected();
        return;
      }

      if (e.key === 'Delete' && !isReadOnlyView) {
        const targets = activeDeletableSelection();
        if (targets.length > 0) {
          e.preventDefault();
          if (e.shiftKey) setPermDeleteIds(targets);
          else deleteSelected();
        }
        return;
      }

      if (e.key === 'Backspace' && canUp) {
        e.preventDefault();
        goUp();
        return;
      }

      if (e.key === 'Enter' && selectedId && nodes[selectedId]) {
        e.preventDefault();
        handleItemOpen(nodes[selectedId]);
        return;
      }

      // Arrow / Home / End navigation
      if (navList.length > 0 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const rootW = explorerRootRef.current?.clientWidth ?? 720;
        const cols =
          viewMode !== 'icons'
            ? 1
            : era === '10' || era === '11' || era === '8'
              ? rootW >= 768
                ? 6
                : rootW >= 540
                  ? 4
                  : 3
              : rootW >= 768
                ? 4
                : rootW >= 540
                  ? 3
                  : 2;

        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = curIdx < 0 ? 0 : Math.min(navList.length - 1, curIdx + 1);
          selectAndScroll(navList[next].id);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = curIdx < 0 ? 0 : Math.max(0, curIdx - 1);
          selectAndScroll(navList[next].id);
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = curIdx < 0 ? 0 : Math.min(navList.length - 1, curIdx + cols);
          selectAndScroll(navList[next].id);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          const next = curIdx < 0 ? 0 : Math.max(0, curIdx - cols);
          selectAndScroll(navList[next].id);
          return;
        }
        if (e.key === 'Home') {
          e.preventDefault();
          selectAndScroll(navList[0].id);
          return;
        }
        if (e.key === 'End') {
          e.preventDefault();
          selectAndScroll(navList[navList.length - 1].id);
          return;
        }

        // Live Type-Ahead filename search
        if (e.key.length === 1 && /^[a-z0-9._\- ]$/i.test(e.key)) {
          const nowTs = Date.now();
          const nextBuf = nowTs - typeAheadRef.current.ts > 700 ? e.key : typeAheadRef.current.buf + e.key;
          typeAheadRef.current = { buf: nextBuf, ts: nowTs };
          const needle = nextBuf.toLowerCase();
          const hit = navList.find((n) => getDisplayName(n, era).toLowerCase().startsWith(needle));
          if (hit) {
            selectAndScroll(hit.id);
          }
        }
      }
    };
    window.addEventListener('keydown', onExplorerKeyDown);
    return () => window.removeEventListener('keydown', onExplorerKeyDown);
  });

  const openDriveContextMenu = (e: React.MouseEvent, letter: 'A' | 'C' | 'D' | 'E' | 'F' | 'G') => {
    e.preventDefault();
    e.stopPropagation();
    setCtxMenu(null);
    const id =
      letter === 'C'
        ? VFS_IDS.rootC
        : letter === 'D'
          ? VFS_PARTITION_D_ID
          : letter === 'E'
            ? storageSpec.hasHardDiskE ? VFS_PARTITION_E_ID : VFS_IDS.rootD
            : letter === 'F'
              ? VFS_IDS.rootD
              : letter === 'G'
                ? VFS_ROOT_E_ID
                : 'virtual-drive-a';
    const existing = nodes[id];
    const virtualNode: VFSNode = existing ?? {
      id,
      name:
        letter === 'A'
          ? '3½ Floppy (A:)'
          : letter === 'G'
            ? storageSpec.usbLabel || 'Museum USB (G:)'
            : letter === 'F'
              ? storageSpec.opticalLabel || 'CD Drive (F:)'
              : letter === 'E'
                ? storageSpec.hasHardDiskE ? storageSpec.eDriveTitle : storageSpec.opticalLabel || 'CD Drive (E:)'
                : letter === 'D'
                  ? storageSpec.dDriveTitle || 'Games & Archive (D:)'
                  : 'Local Disk (C:)',
      kind: 'drive',
      parentId: VFS_IDS.computer,
      createdAt: Date.now(),
      modifiedAt: Date.now(),
    };
    if (existing) setSelectedId(existing.id);
    setShellMenu({ x: e.clientX, y: e.clientY, node: virtualNode, driveLetter: letter, expanded: false });
  };

  const handleShellVerbAction = (node: VFSNode | null, verbId: string, overrideLetter?: 'A' | 'C' | 'D' | 'E' | 'F' | 'G') => {
    const wm = useWindowManager.getState();

    // Background (empty folder area) verbs
    if (!node) {
      switch (verbId) {
        case 'view-icons':
          setViewMode('icons');
          return;
        case 'view-list':
          setViewMode('list');
          return;
        case 'view-details':
          setViewMode('details');
          return;
        case 'sort-name':
          toggleSort('name');
          return;
        case 'sort-date':
          toggleSort('date');
          return;
        case 'sort-type':
          toggleSort('type');
          return;
        case 'sort-size':
          toggleSort('size');
          return;
        case 'bg-refresh':
          try {
            soundEngine.playNavClick();
          } catch {
            /* ignore */
          }
          setSelectedId(null);
          return;
        case 'bg-paste':
          if (!isReadOnlyView && clipboardIds.length > 0) {
            const pasted = pasteInto(currentId);
            if (pasted.length > 0) {
              setSelectedIdRaw(pasted[0]);
              setSelectedIds(pasted);
            }
          }
          return;
        case 'bg-new-folder':
          if (!isReadOnlyView) createNewFolder();
          return;
        case 'bg-new-txt':
          if (!isReadOnlyView) createNewTextFile();
          return;
        case 'bg-new-rtf': {
          const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
          const created = vfsCreateFile(
            target,
            'New Rich Text.rtf',
            '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}}\\f0\\fs22 New document}',
            'text',
          );
          if (created && target === currentId) {
            setSelectedId(created.id);
            setRenamingId(created.id);
            setRenameDraft(created.name);
          }
          return;
        }
        case 'bg-new-bat': {
          const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
          const created = vfsCreateFile(target, 'New_Script.bat', '@echo off\r\necho Hello from Windows Museum · Collector\'s Edition!\r\n', 'text');
          if (created && target === currentId) {
            setSelectedId(created.id);
            setRenamingId(created.id);
            setRenameDraft(created.name);
          }
          return;
        }
        case 'bg-new-zip': {
          const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
          const seedTxt = vfsCreateFile(target, 'README_Archive.txt', 'Windows Museum · Collector\'s Edition ZIP Archive\r\n', 'text');
          if (seedTxt) {
            void compressNodesToZip([seedTxt.id], target, 'New_Archive.zip').then((zipNode) => {
              if (zipNode) {
                emitOsNotification({
                  title: isFa ? 'آرشیو ZIP ایجاد شد' : 'New ZIP Archive Created',
                  body: zipNode.name,
                  appName: 'Archive Studio 3.30',
                  iconKind: 'system',
                });
              }
            });
          }
          return;
        }
        case 'bg-import':
          importInputRef.current?.click();
          return;
        case 'bg-open-terminal':
          wm.open('terminal', { initialCwd: currentId });
          return;
        case 'bg-empty-recycle':
          setRecycleConfirmOpen(true);
          return;
        case 'bg-props':
          if (currentId === VFS_IDS.computer) setSystemPropsOpen(true);
          else openFilePropertiesDialog(currentId, 'general');
          return;
      }
      return;
    }

    const targetAppId = ((node.props?.appId as AppId | undefined) ?? 'explorer') as AppId;
    const isScript =
      node.kind === 'file' &&
      (node.name.toLowerCase().endsWith('.bat') || node.name.toLowerCase().endsWith('.cmd'));
    const driveLetter: 'A' | 'C' | 'D' | 'E' | 'F' | 'G' =
      overrideLetter ??
      (node.id === VFS_IDS.rootD
        ? storageSpec.opticalLetter
        : node.id === VFS_PARTITION_D_ID
          ? 'D'
          : node.id === VFS_PARTITION_E_ID
            ? 'E'
            : node.id === VFS_ROOT_E_ID
              ? 'G'
              : 'C');

    switch (verbId) {
      case 'open':
        if (driveLetter === 'A' && node.kind === 'drive') {
          try {
            soundEngine.playFloppyRattle();
          } catch {
            /* ignore */
          }
          useRealismStore.getState().setFloppyModalOpen(true);
        } else if (driveLetter === 'G' && node.kind === 'drive') {
          if (nodes[VFS_ROOT_E_ID]) navigateTo(VFS_ROOT_E_ID);
          else setDrivePropsTarget({ letter: 'G', label: getDisplayName(node, era) });
        } else {
          handleItemOpen(node);
        }
        break;
      case 'open-new-tab':
        wm.open('explorer', { folderId: node.id, forceNewWindow: true });
        break;
      case 'run':
        wm.open('terminal', { initialScriptPath: getVfsPath(node.id, era) });
        break;
      case 'run-admin':
        if (era === 'vista' || era === '7') {
          requestUacElevation({
            appName: node.name,
            appId: isScript ? 'terminal' : targetAppId,
            publisher: 'Microsoft Windows',
            verified: true,
            commandLine: getVfsPath(node.id, era),
            isAppChange: true,
            onAllow: () => {
              if (isScript) wm.open('terminal', { initialScriptPath: getVfsPath(node.id, era), uacApproved: true });
              else handleItemOpen(node);
            },
          });
        } else {
          useSystem.getState().setUACRequest({
            appId: isScript ? 'terminal' : targetAppId,
            props: isScript
              ? { initialScriptPath: getVfsPath(node.id, era), uacApproved: true }
              : { uacApproved: true },
          });
        }
        break;
      case 'copy-path': {
        const p = getVfsPath(node.id, era);
        try {
          void navigator.clipboard?.writeText(p);
        } catch {
          /* ignore */
        }
        emitOsNotification({
          title: isFa ? 'مسیر کپی شد' : 'Path Copied',
          body: p,
          appName: 'Windows Explorer',
          iconKind: 'system',
        });
        break;
      }
      case 'test-crc': {
        const bytes = resolveZipNodeBytes(node);
        if (!bytes) break;
        void verifyZipIntegrity(bytes).then((report) => {
          const okCount = report.filter((r) => r.ok).length;
          emitOsNotification({
            title: isFa ? 'بررسی سلامت CRC-32' : 'CRC-32 Integrity Check',
            body: `${okCount}/${report.length} entries verified OK`,
            appName: 'Archive Studio 3.30',
            iconKind: 'system',
          });
        });
        break;
      }
      case 'open-media-center':
        window.dispatchEvent(new CustomEvent('wes:open-media-center'));
        break;
      case 'add-burn-list':
        window.dispatchEvent(new CustomEvent('wes:open-cd-burner', { detail: { nodeId: node.id } }));
        break;
      case 'config-screensaver':
        setPersonalizeOpen(true);
        break;
      case 'find-in-folder':
        window.dispatchEvent(new CustomEvent('wes:open-find-files', { detail: { query: '' } }));
        break;
      case 'scandisk':
        window.dispatchEvent(new CustomEvent('wes:open-scandisk'));
        break;
      case 'burn-disc':
        window.dispatchEvent(new CustomEvent('wes:open-cd-burner'));
        break;
      case 'create-shortcut':
        copyNodes([node.id], VFS_IDS.desktop);
        emitOsNotification({
          title: isFa ? 'میان‌بر ساخته شد' : 'Shortcut Created',
          body: `${node.name} -> Desktop`,
          appName: 'Windows Shell',
          iconKind: 'system',
        });
        break;
      case 'edit':
      case 'openwith-notepad':
        wm.open('notepad', { fileId: node.id });
        break;
      case 'merge-reg': {
        const doMerge = () => requestRegMerge({ fileName: node.name, content: node.content ?? '' });
        if ((era === 'vista' || era === '7') && shouldPromptUac(era, sysSettings, true).prompt) {
          requestUacElevation({
            appName: 'Registry Editor (regedit.exe)',
            appId: 'regedit',
            publisher: 'Microsoft Windows',
            verified: true,
            commandLine: `regedit.exe /s "${getVfsPath(node.id, era)}"`,
            isAppChange: true,
            onAllow: doMerge,
          });
        } else {
          doMerge();
        }
        break;
      }
      case 'inspect-regedit':
        wm.open('regedit');
        break;
      case 'open-wordpad':
        openWordPad({ nodeId: node.id, fileName: node.name, content: node.content ?? '' });
        break;
      case 'open-cardfile':
        openCardfile({ nodeId: node.id, fileName: node.name });
        break;
      case 'open-moviemaker':
        openMovieMaker({ nodeId: node.id, fileName: node.name });
        break;
      case 'open-archive':
        openArchiveStudio({ nodeId: node.id, fileName: node.name });
        break;
      case 'extract-here':
      case 'extract-to': {
        const bytes = resolveZipNodeBytes(node);
        if (!bytes) break;
        const folderName = node.name.replace(/\.(zip|rar)$/i, '') || 'Extracted';
        const baseParent = verbId === 'extract-to' ? VFS_DOWNLOADS_ID : (node.parentId ?? VFS_DOWNLOADS_ID);
        const destFolder = vfsCreateFolder(baseParent, folderName);
        const destId = destFolder?.id ?? baseParent;
        void extractZipEntries(bytes).then((items) => {
          items.forEach(({ entry, data }) => {
            const leaf = entry.name.split('/').pop() || entry.name;
            vfsCreateFile(destId, leaf, decodeUtf8Bytes(data), 'text');
          });
          emitOsNotification({
            title: isFa ? 'استخراج انجام شد' : 'ZIP Extracted',
            body: `${items.length} file(s) -> ${folderName}`,
            appName: 'Archive Studio 3.30',
            iconKind: 'system',
          });
        });
        break;
      }
      case 'compress-zip': {
        const targetParent = node.parentId ?? VFS_IDS.documents;
        const baseName = node.name.replace(/\.[^.]+$/, '') || 'Archive';
        void compressNodesToZip([node.id], targetParent, `${baseName}.zip`).then((zipNode) => {
          if (zipNode) {
            emitOsNotification({
              title: isFa ? 'فایل ZIP ساخته شد' : 'Compressed to ZIP',
              body: zipNode.name,
              appName: 'Archive Studio 3.30',
              iconKind: 'system',
            });
          }
        });
        break;
      }
      case 'edit-paint':
        wm.open('paint', { fileId: node.id }, { w: 860, h: 560 });
        break;
      case 'play-winamp':
        wm.open('winamp', { fileId: node.id }, { w: 460, h: 540 });
        window.dispatchEvent(new CustomEvent('wes:winamp-command', { detail: { action: 'play', nodeId: node.id } }));
        break;
      case 'enqueue-winamp':
        wm.open('winamp', { fileId: node.id }, { w: 460, h: 540 });
        window.dispatchEvent(new CustomEvent('wes:winamp-command', { detail: { action: 'enqueue', nodeId: node.id } }));
        break;
      case 'play-wmp':
        wm.open('mediaplayer', { fileId: node.id }, { w: 680, h: 480 });
        break;
      case 'openwith-viewer':
        openImageViewer(node.id);
        break;
      case 'openwith-browser':
      case 'open-browser': {
        const html = node.content ?? '';
        const url = html.startsWith('http') ? html : 'http://info.cern.ch';
        wm.open('browser', { url });
        break;
      }
      case 'openwith-terminal':
      case 'inspect-terminal':
        wm.open('terminal', { initialScriptPath: undefined, initialCommand: `type "${getVfsPath(node.id, era)}"` });
        break;
      case 'open-terminal':
        wm.open('terminal', { initialCwd: node.id });
        break;
      case 'openwith-dialog':
        openShellActionModal({ kind: 'open-with', nodeId: node.id });
        break;
      case 'open-location':
        if (node.parentId) navigateTo(node.parentId);
        break;
      case 'set-wallpaper': {
        const raw = node.content ?? '';
        const dataUrl = raw.startsWith('data:image/')
          ? raw
          : raw.trim().startsWith('<svg')
            ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`
            : '';
        if (dataUrl) {
          setCustomWallpaperDataUrl(dataUrl);
          emitOsNotification({
            title: isFa ? 'پس‌زمینه به‌روز شد' : 'Desktop background updated',
            body: node.name,
            appName: 'Personalization',
            iconKind: 'system',
          });
        }
        break;
      }
      case 'rotate-right':
        void rotateImageNode(node.id, 90);
        break;
      case 'rotate-left':
        void rotateImageNode(node.id, -90);
        break;
      case 'print':
        openShellActionModal({ kind: 'print-preview', nodeId: node.id });
        break;
      case 'send-desktop':
        copyNodes([node.id], VFS_IDS.desktop);
        break;
      case 'send-documents':
        copyNodes([node.id], VFS_IDS.documents);
        break;
      case 'send-usb':
        copyNodes([node.id], VFS_ROOT_E_ID);
        break;
      case 'send-mail':
        wm.open('browser', { url: 'http://www.hotmail.com' });
        break;
      case 'cut':
        if (!isReadOnlyView && !node.systemFolder && node.kind !== 'drive') setClipboardCut([node.id]);
        break;
      case 'copy':
        if (!node.systemFolder && node.kind !== 'drive') setClipboardCopy([node.id]);
        break;
      case 'export':
        if (node.kind === 'file') exportNodeToRealPc(node.id);
        break;
      case 'rename':
        if (!isReadOnlyView && !node.systemFolder) {
          setRenamingId(node.id);
          setRenameDraft(node.name);
        }
        break;
      case 'delete':
        if (!isReadOnlyView && !node.systemFolder) {
          recordUndo({ kind: 'delete', ids: [node.id] });
          recycleVFS(node.id);
          setSelectedId(null);
          try {
            soundEngine.playRecycleCrunch();
          } catch {
            /* ignore */
          }
        }
        break;
      case 'restore':
        restoreVFS(node.id);
        break;
      case 'perm-delete':
        removeForever(node.id);
        break;
      case 'pin-start':
        togglePinStart(targetAppId);
        break;
      case 'pin-taskbar':
        togglePinTaskbar(targetAppId);
        break;
      case 'eject':
        if (driveLetter === 'G' || driveLetter === 'E') setUsbInserted(false);
        emitOsNotification({
          title: isFa ? 'خارج کردن ایمن' : 'Safe To Remove Hardware',
          body: isFa ? `درایو ${driveLetter}: با ایمنی خارج شد.` : `Drive (${driveLetter}:) ejected safely.`,
          appName: 'Windows Shell',
          iconKind: 'system',
        });
        break;
      case 'defrag':
        wm.open('defrag', { driveLetter });
        break;
      case 'cleanup':
        setDrivePropsTarget({ letter: driveLetter, label: getDisplayName(node, era) });
        break;
      case 'format':
        openShellActionModal({ kind: 'format-drive', driveLetter: driveLetter === 'A' ? 'A' : 'E' });
        break;
      case 'compat':
        openFilePropertiesDialog(node.id, 'compatibility');
        break;
      case 'properties':
        if (node.kind === 'drive') {
          setDrivePropsTarget({ letter: driveLetter, label: getDisplayName(node, era) });
        } else {
          openFilePropertiesDialog(node.id, 'general');
        }
        break;
    }
  };

  const ctrl: ExplorerController = {
    windowId,
    era,
    currentId,
    items,
    nodes,
    selectedId,
    selectedIds,
    cutIds: clipboardMode === 'cut' ? clipboardIds : [],
    setSelectedId,
    renamingId,
    renameDraft,
    setRenameDraft,
    commitRename,
    cancelRename: () => setRenamingId(null),
    viewMode,
    setViewMode,
    addressDraft,
    setAddressDraft,
    handleAddressSubmit,
    searchQuery,
    setSearchQuery,
    canBack,
    canForward,
    canUp,
    goBack,
    goForward,
    goUp,
    navigateTo,
    handleItemOpen,
    isRecycleView,
    isReadOnlyView,
    createNewFolder,
    createNewTextFile,
    deleteSelected,
    restoreSelected,
    emptyRecycle: () => setRecycleConfirmOpen(true),
    openContextMenu,
    openDriveContextMenu,
    openSystemProperties: () => setSystemPropsOpen(true),
    openDisplayProperties: () => setPersonalizeOpen(true),
    openDialUp: () => setDialUpOpen(true),
    openControlPanel: () => useWindowManager.getState().open('settings'),
    openProgramsFeatures: () => useWindowManager.getState().open('upgrade'),
    startRenameSelected,
    driveDName: storageSpec.opticalLabel || driveD.drive.name,
    driveDEmpty: Boolean(driveD.drive.props?.empty),
    singleClickOpen: sysSettings.singleClickOpen,
    showFileExtensions: sysSettings.showFileExtensions,
    showHiddenFiles: sysSettings.showHiddenFiles,
    toggleHiddenFiles: () => updateSys({ showHiddenFiles: !sysSettings.showHiddenFiles }),
    toggleFileExtensions: () => updateSys({ showFileExtensions: !sysSettings.showFileExtensions }),
    formatLabel: stripExt,
    storageSpec,
    openDriveProperties: (target) => setDrivePropsTarget(target),
    usbInserted,
    win9xEdition,
    darkMode,
    statusText: `${items.length} item${items.length === 1 ? '' : 's'}`,
    ctxMenu,
    closeContextMenu: () => setCtxMenu(null),
  };

  return (
    <div
      ref={explorerRootRef}
      className="flex-1 min-h-0 flex flex-col relative outline-none"
      tabIndex={0}
      onDragOver={(e) => {
        if (!isReadOnlyView && e.dataTransfer?.types.includes('Files')) {
          e.preventDefault();
          setDragOverFiles(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOverFiles(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        setDragOverFiles(false);
        const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
        void importRealFiles(target, e.dataTransfer.files, isFa);
      }}
    >
      <input
        ref={importInputRef}
        type="file"
        multiple
        accept="text/*,image/*,.txt,.md,.json,.csv,.bat,.ini,.log,.svg,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            const target = isReadOnlyView ? VFS_IDS.desktop : currentId;
            void importRealFiles(target, e.target.files, isFa);
          }
          e.target.value = '';
        }}
      />
      {dragOverFiles && (
        <div className="pointer-events-none absolute inset-2 z-50 rounded-xl border-2 border-dashed border-[#0078D7] bg-[#0078D7]/15 backdrop-blur-sm flex items-center justify-center">
          <div className="px-4 py-2 rounded-lg bg-[#0F172A]/90 text-white text-xs font-bold shadow-xl">
            {isFa ? 'فایل را اینجا رها کنید تا وارد VFS شود' : 'Drop files here to import into VFS'}
          </div>
        </div>
      )}
      {/* Phase 5A-F4: Foreign white/blue top bar & storage strip removed; controls live natively inside each era! */}

      {/* Living Recycle Bin Action Banner when inside Recycle Bin */}
      {isRecycleView && (
        <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 text-slate-800 text-[11px] flex items-center justify-between gap-2 shrink-0">
          <span className="flex items-center gap-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="2" aria-hidden="true">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
            Recycle Bin ({items.length} item{items.length === 1 ? '' : 's'})
          </span>
          <div className="flex items-center gap-1.5">
            {selectedId && (
              <button
                type="button"
                onClick={restoreSelected}
                className="px-2 py-0.5 rounded bg-sky-600 text-white font-semibold cursor-pointer"
              >
                Restore selected
              </button>
            )}
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => setRecycleConfirmOpen(true)}
              className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold disabled:opacity-40 cursor-pointer"
            >
              Empty Recycle Bin
            </button>
          </div>
        </div>
      )}

      {viewMode !== 'icons' ? (
        <div
          className="flex-1 min-h-0 overflow-auto bg-white text-slate-900 text-xs select-none"
          onClick={() => setSelectedId(null)}
          onContextMenu={(e) => openContextMenu(e)}
        >
          {viewMode === 'list' ? (
            <div className="p-3 columns-2 sm:columns-3 gap-3">
              {items.length === 0 ? (
                <div className="p-4 text-slate-500">
                  {isFa ? 'این پوشه خالی است.' : 'This folder is empty.'}
                </div>
              ) : (
                items.map((item) => {
                  const sel = selectedIds.includes(item.id) || selectedId === item.id;
                  const cut = clipboardMode === 'cut' && clipboardIds.includes(item.id);
                  const label = stripExt(getDisplayName(item, era), item.kind);
                  const isHiddenSys = Boolean(item.props?.hiddenSystem);
                  return (
                    <div
                      key={item.id}
                      data-vfs-item-id={item.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(item.id);
                        if (sysSettings.singleClickOpen && !isHiddenSys) handleItemOpen(item);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (!sysSettings.singleClickOpen && !isHiddenSys) handleItemOpen(item);
                      }}
                      onContextMenu={(e) => openContextMenu(e, item)}
                      className={`px-2 py-1 rounded flex items-center gap-2 cursor-pointer break-inside-avoid mb-1 group ${
                        cut || isHiddenSys ? 'opacity-55' : ''
                      } ${sel ? 'bg-[#0078D4]/20 border border-[#0078D4]' : 'hover:bg-slate-100 border border-transparent'}`}
                    >
                      {item.kind === 'drive' ? (
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284C7" strokeWidth="2" className="shrink-0" aria-hidden="true">
                          <rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="17" cy="12" r="1" />
                        </svg>
                      ) : item.kind === 'folder' ? (
                        <EraSpecialFolderIcon era={era} folderKind={detectSpecialFolderKind(item)} size={16} />
                      ) : (
                        <EraFileIcon era={era} node={item} size={16} />
                      )}
                      {renamingId === item.id ? (
                        <input
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => commitRename(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(item.id);
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="px-1 bg-white border border-sky-500 text-black outline-none w-full"
                        />
                      ) : (
                        <span className={`truncate ${sysSettings.singleClickOpen ? 'group-hover:underline' : ''}`}>
                          {label}
                        </span>
                      )}
                      {isHiddenSys && (
                        <span className="ms-auto px-1 rounded bg-slate-200 text-slate-600 text-[9px]">Hidden</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <table className="w-full border-collapse text-[11px]" dir={isFa ? 'rtl' : 'ltr'}>
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-300 text-slate-700">
                <tr>
                  {(
                    [
                      ['name', isFa ? 'نام' : 'Name'],
                      ['date', isFa ? 'تاریخ ویرایش' : 'Date modified'],
                      ['type', isFa ? 'نوع' : 'Type'],
                      ['size', isFa ? 'حجم' : 'Size'],
                    ] as const
                  ).map(([col, lbl]) => (
                    <th
                      key={col}
                      onClick={() => toggleSort(col)}
                      className="text-start px-3 py-1.5 font-semibold cursor-pointer hover:bg-slate-200 select-none border-e border-slate-200 last:border-e-0"
                    >
                      {lbl}{' '}
                      {sortField === col ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-500">
                      {isFa ? 'این پوشه خالی است.' : 'This folder is empty.'}
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const sel = selectedIds.includes(item.id) || selectedId === item.id;
                    const cut = clipboardMode === 'cut' && clipboardIds.includes(item.id);
                    const label = stripExt(getDisplayName(item, era), item.kind);
                    const isHiddenSys = Boolean(item.props?.hiddenSystem);
                    const bytes = getNodeSizeBytes(nodes, item.id);
                    const sizeStr =
                      item.kind === 'folder'
                        ? ''
                        : bytes > 1024 * 1024
                          ? `${Math.round(bytes / (1024 * 1024))} MB`
                          : `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
                    const typeStr =
                      item.kind === 'drive'
                        ? 'Local Disk'
                        : item.kind === 'folder'
                          ? 'File folder'
                          : `${(item.fileType ?? 'TXT').toUpperCase()} File`;
                    const dateStr = item.modifiedAt
                      ? new Date(item.modifiedAt).toLocaleDateString()
                      : '—';
                    return (
                      <tr
                        key={item.id}
                        data-vfs-item-id={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(item.id);
                          if (sysSettings.singleClickOpen && !isHiddenSys) handleItemOpen(item);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (!sysSettings.singleClickOpen && !isHiddenSys) handleItemOpen(item);
                        }}
                        onContextMenu={(e) => openContextMenu(e, item)}
                        className={`cursor-pointer border-b border-slate-100 group ${
                          cut || isHiddenSys ? 'opacity-55' : ''
                        } ${sel ? 'bg-[#0078D4]/20 text-slate-950 font-medium' : 'hover:bg-slate-50'}`}
                      >
                        <td className="px-3 py-1.5 flex items-center gap-2">
                          {item.kind === 'drive' ? (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284C7" strokeWidth="2" className="shrink-0" aria-hidden="true">
                              <rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="17" cy="12" r="1" />
                            </svg>
                          ) : item.kind === 'folder' ? (
                            <EraSpecialFolderIcon era={era} folderKind={detectSpecialFolderKind(item)} size={16} />
                          ) : (
                            <EraFileIcon era={era} node={item} size={16} />
                          )}
                          {renamingId === item.id ? (
                            <input
                              autoFocus
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onBlur={() => commitRename(item.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(item.id);
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="px-1 bg-white border border-sky-500 text-black outline-none w-40"
                            />
                          ) : (
                            <span className={`truncate ${sysSettings.singleClickOpen ? 'group-hover:underline' : ''}`}>
                              {label}
                            </span>
                          )}
                          {isHiddenSys && (
                            <span className="px-1 rounded bg-slate-200 text-slate-600 text-[9px]">Hidden</span>
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-slate-600">{dateStr}</td>
                        <td className="px-3 py-1.5 text-slate-600">{typeStr}</td>
                        <td className="px-3 py-1.5 text-slate-600 tabular-nums">{sizeStr}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      ) : era === '1.0' ? (
        <Win1Explorer ctrl={ctrl} />
      ) : era === '3.1' ? (
        <Win31Explorer ctrl={ctrl} />
      ) : era === '95' ? (
        <Win98Explorer ctrl={ctrl} />
      ) : era === 'xp' ? (
        <WinXPExplorer ctrl={ctrl} />
      ) : era === 'vista' ? (
        <VistaExplorer ctrl={ctrl} />
      ) : era === '7' ? (
        <Win7Explorer ctrl={ctrl} />
      ) : era === '8' ? (
        <Win8Explorer ctrl={ctrl} />
      ) : era === '10' ? (
        <Win10Explorer ctrl={ctrl} />
      ) : (
        <Win11Explorer ctrl={ctrl} />
      )}

      {ctxMenu && (
        <ContextMenu x={ctxMenu.x} y={ctxMenu.y} items={ctxMenu.items} onClose={() => setCtxMenu(null)} />
      )}

      {shellMenu && (() => {
        const buildVerbs = (): ShellVerb[] => {
          const isWin11Compact = era === '11' && !shellMenu.expanded;
          const wrapWin11 = (primary: ShellVerb[], full: ShellVerb[]): ShellVerb[] =>
            isWin11Compact
              ? [
                  ...primary,
                  {
                    id: '__show_more__',
                    labelEn: 'Show more options',
                    labelFa: 'نمایش گزینه‌های بیشتر',
                    separatorBefore: true,
                    iconKind: 'open',
                  },
                ]
              : full;

          // Empty folder area context menu
          if (shellMenu.isBackground || !shellMenu.node) {
            const bgVerbs: ShellVerb[] = [
              {
                id: 'view-menu',
                labelEn: 'View',
                labelFa: 'نمایش',
                iconKind: 'open',
                submenu: [
                  { id: 'view-icons', labelEn: viewMode === 'icons' ? '* Large Icons' : 'Large Icons', labelFa: viewMode === 'icons' ? '* آیکون‌های بزرگ' : 'آیکون‌های بزرگ' },
                  { id: 'view-list', labelEn: viewMode === 'list' ? '* List' : 'List', labelFa: viewMode === 'list' ? '* فهرست' : 'فهرست' },
                  { id: 'view-details', labelEn: viewMode === 'details' ? '* Details' : 'Details', labelFa: viewMode === 'details' ? '* جزئیات' : 'جزئیات' },
                ],
              },
              {
                id: 'sort-menu',
                labelEn: 'Sort by',
                labelFa: 'مرتب‌سازی بر اساس',
                iconKind: 'open',
                submenu: [
                  { id: 'sort-name', labelEn: sortField === 'name' ? `* Name (${sortDir})` : 'Name', labelFa: 'نام' },
                  { id: 'sort-date', labelEn: sortField === 'date' ? `* Date modified (${sortDir})` : 'Date modified', labelFa: 'تاریخ ویرایش' },
                  { id: 'sort-type', labelEn: sortField === 'type' ? `* Type (${sortDir})` : 'Type', labelFa: 'نوع فایل' },
                  { id: 'sort-size', labelEn: sortField === 'size' ? `* Size (${sortDir})` : 'Size', labelFa: 'حجم' },
                ],
              },
              { id: 'bg-refresh', labelEn: 'Refresh', labelFa: 'تازه‌سازی', iconKind: 'rotate' },
              {
                id: 'bg-paste',
                labelEn: 'Paste',
                labelFa: 'چسباندن (Paste)',
                iconKind: 'copy',
                disabled: isReadOnlyView || clipboardIds.length === 0,
                separatorBefore: true,
              },
              {
                id: 'new-menu',
                labelEn: 'New',
                labelFa: 'جدید',
                iconKind: 'edit',
                disabled: isReadOnlyView,
                separatorBefore: true,
                submenu: [
                  { id: 'bg-new-folder', labelEn: 'Folder', labelFa: 'پوشه جدید' },
                  { id: 'bg-new-txt', labelEn: 'Text Document (.txt)', labelFa: 'سند متنی (.txt)' },
                  { id: 'bg-new-rtf', labelEn: 'Rich Text Document (.rtf)', labelFa: 'سند Rich Text (.rtf)' },
                  { id: 'bg-new-bat', labelEn: 'Batch Script (.bat)', labelFa: 'اسکریپت دستوری (.bat)' },
                  { id: 'bg-new-zip', labelEn: 'Compressed (zipped) Folder (.zip)', labelFa: 'آرشیو فشرده (.zip)' },
                ],
              },
              { id: 'bg-import', labelEn: 'Import from PC...', labelFa: 'وارد کردن از رایانه...', iconKind: 'share', disabled: isReadOnlyView },
              { id: 'bg-open-terminal', labelEn: 'Open in Terminal here', labelFa: 'باز کردن در ترمینال', iconKind: 'terminal', separatorBefore: true },
              ...(isRecycleView
                ? [{ id: 'bg-empty-recycle', labelEn: 'Empty Recycle Bin', labelFa: 'خالی کردن سطل زباله', iconKind: 'delete' as const, disabled: items.length === 0 }]
                : []),
              { id: 'bg-props', labelEn: 'Properties', labelFa: 'ویژگی‌ها', iconKind: 'props', separatorBefore: true },
            ];
            return wrapWin11(bgVerbs.slice(0, 5), bgVerbs);
          }

          const node = shellMenu.node;
          const low = node.name.toLowerCase();
          const isRecycleItem = isRecycleView;

          if (isRecycleItem) {
            return [
              { id: 'restore', labelEn: 'Restore', labelFa: 'بازیابی', bold: true, iconKind: 'restore' },
              { id: 'cut', labelEn: 'Cut', labelFa: 'برش', iconKind: 'cut' },
              { id: 'perm-delete', labelEn: 'Delete permanently', labelFa: 'حذف دائمی', iconKind: 'delete', separatorBefore: true },
              { id: 'properties', labelEn: 'Properties', labelFa: 'ویژگی‌ها', iconKind: 'props', separatorBefore: true },
            ];
          }

          if (node.kind === 'drive') {
            const dl =
              shellMenu.driveLetter ??
              (node.id === VFS_IDS.rootD
                ? storageSpec.opticalLetter
                : node.id === VFS_PARTITION_D_ID
                  ? 'D'
                  : node.id === VFS_PARTITION_E_ID
                    ? 'E'
                    : node.id === VFS_ROOT_E_ID
                      ? 'G'
                      : 'C');
            const full: ShellVerb[] = [
              { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
              ...(era === '95' || era === 'xp' ? [{ id: 'open-new-tab', labelEn: 'Explore', labelFa: 'کاوش', iconKind: 'open' as const }] : []),
              { id: 'find-in-folder', labelEn: 'Search / Find...', labelFa: 'جستجو...', iconKind: 'open' },
              ...(dl === 'C' || dl === 'D' || dl === 'E'
                ? [
                    { id: 'scandisk', labelEn: 'ScanDisk / Check Disk', labelFa: 'بررسی دیسک', iconKind: 'compat' as const, separatorBefore: true },
                    { id: 'defrag', labelEn: 'Defragment / Optimize', labelFa: 'یکپارچه‌سازی دیسک', iconKind: 'defrag' as const },
                    { id: 'cleanup', labelEn: 'Disk Cleanup', labelFa: 'پاکسازی دیسک', iconKind: 'cleanup' as const },
                  ]
                : []),
              ...(dl === 'F'
                ? [
                    { id: 'burn-disc', labelEn: 'Burn Files to Disc', labelFa: 'رایت روی دیسک', iconKind: 'share' as const, separatorBefore: true },
                    { id: 'eject', labelEn: 'Eject Disc', labelFa: 'خروج دیسک', iconKind: 'eject' as const },
                  ]
                : []),
              ...(dl === 'G'
                ? [
                    { id: 'eject', labelEn: 'Safely Remove / Eject', labelFa: 'خارج کردن ایمن', iconKind: 'eject' as const, separatorBefore: true },
                    { id: 'format', labelEn: 'Format Removable Disk...', labelFa: 'فرمت فلش...', iconKind: 'format' as const },
                  ]
                : []),
              ...(dl === 'A'
                ? [{ id: 'format', labelEn: 'Format 3 1/2 Floppy (A:)...', labelFa: 'فرمت فلاپی...', iconKind: 'format' as const, separatorBefore: true }]
                : []),
              { id: 'properties', labelEn: 'Properties', labelFa: 'ویژگی‌ها', iconKind: 'props', separatorBefore: true },
            ];
            return wrapWin11(full.slice(0, 4), full);
          }

          if (node.kind === 'folder') {
            const full: ShellVerb[] = [
              { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
              ...(era === '11' ? [{ id: 'open-new-tab', labelEn: 'Open in new window / tab', labelFa: 'باز کردن در تب جدید', iconKind: 'open' as const }] : []),
              { id: 'find-in-folder', labelEn: 'Search / Find in folder...', labelFa: 'جستجو در پوشه...', iconKind: 'open' },
              { id: 'open-terminal', labelEn: 'Open in Terminal here', labelFa: 'باز کردن در ترمینال', iconKind: 'terminal', separatorBefore: true },
              { id: 'compress-zip', labelEn: 'Compress to ZIP', labelFa: 'فشرده‌سازی به ZIP', iconKind: 'send' },
              { id: 'copy-path', labelEn: 'Copy as path', labelFa: 'کپی مسیر', iconKind: 'copy' },
              { id: 'cut', labelEn: 'Cut', labelFa: 'برش', iconKind: 'cut', disabled: isReadOnlyView || Boolean(node.systemFolder), separatorBefore: true },
              { id: 'copy', labelEn: 'Copy', labelFa: 'کپی', iconKind: 'copy', disabled: Boolean(node.systemFolder) },
              { id: 'delete', labelEn: 'Delete', labelFa: 'حذف', iconKind: 'delete', disabled: isReadOnlyView || Boolean(node.systemFolder) },
              { id: 'rename', labelEn: 'Rename', labelFa: 'تغییر نام', iconKind: 'rename', disabled: isReadOnlyView || Boolean(node.systemFolder) },
              { id: 'properties', labelEn: 'Properties', labelFa: 'ویژگی‌ها', iconKind: 'props', separatorBefore: true },
            ];
            return wrapWin11(full.slice(0, 5), full);
          }

          // File-type-specific menus
          const sendToSub: ShellVerb[] = [
            { id: 'send-desktop', labelEn: 'Desktop (create copy)', labelFa: 'دسکتاپ' },
            { id: 'send-documents', labelEn: 'My Documents', labelFa: 'اسناد من' },
            { id: 'compress-zip', labelEn: 'Compressed (zipped) folder', labelFa: 'پوشه فشرده (ZIP)' },
            { id: 'send-usb', labelEn: 'Museum USB (G:)', labelFa: 'فلش موزه (G:)' },
          ];
          const commonTail: ShellVerb[] = [
            { id: 'copy-path', labelEn: 'Copy as path', labelFa: 'کپی مسیر', iconKind: 'copy' },
            { id: 'send-to', labelEn: 'Send to', labelFa: 'ارسال به', iconKind: 'send', submenu: sendToSub },
            { id: 'cut', labelEn: 'Cut', labelFa: 'برش', iconKind: 'cut', disabled: isReadOnlyView, separatorBefore: true },
            { id: 'copy', labelEn: 'Copy', labelFa: 'کپی', iconKind: 'copy' },
            { id: 'export', labelEn: 'Download to PC', labelFa: 'دانلود به سیستم واقعی', iconKind: 'share' },
            { id: 'delete', labelEn: 'Delete', labelFa: 'حذف', iconKind: 'delete', disabled: isReadOnlyView, separatorBefore: true },
            { id: 'rename', labelEn: 'Rename', labelFa: 'تغییر نام', iconKind: 'rename', disabled: isReadOnlyView },
            { id: 'properties', labelEn: 'Properties', labelFa: 'ویژگی‌ها', iconKind: 'props', separatorBefore: true },
          ];

          let head: ShellVerb[] = [];
          if (/\.(txt|md|ini|log|json|csv|sys|cfg|inf|nfo)$/i.test(low)) {
            head = [
              { id: 'edit', labelEn: 'Open in Notepad', labelFa: 'باز کردن در Notepad', bold: true, iconKind: 'edit' },
              { id: 'open-wordpad', labelEn: 'Open in WordPad', labelFa: 'باز کردن در WordPad', iconKind: 'open' },
              {
                id: 'open-with',
                labelEn: 'Open with',
                labelFa: 'باز کردن با',
                iconKind: 'open',
                submenu: [
                  { id: 'openwith-notepad', labelEn: 'Notepad', labelFa: 'Notepad' },
                  { id: 'open-wordpad', labelEn: 'WordPad', labelFa: 'WordPad' },
                  { id: 'openwith-terminal', labelEn: 'Terminal View', labelFa: 'نمایش در ترمینال' },
                ],
              },
              { id: 'print', labelEn: 'Print', labelFa: 'چاپ', iconKind: 'print' },
            ];
          } else if (/\.(rtf|wri)$/i.test(low)) {
            head = [
              { id: 'open-wordpad', labelEn: 'Open in WordPad', labelFa: 'باز کردن در WordPad', bold: true, iconKind: 'edit' },
              { id: 'edit', labelEn: 'Open raw text in Notepad', labelFa: 'ویرایش متن خام در Notepad', iconKind: 'open' },
            ];
          } else if (/\.(bat|cmd)$/i.test(low)) {
            head = [
              { id: 'run', labelEn: 'Run in Terminal', labelFa: 'اجرا در ترمینال', bold: true, iconKind: 'run' },
              { id: 'run-admin', labelEn: 'Run as administrator', labelFa: 'اجرا به عنوان مدیر', iconKind: 'shield', uacShield: true },
              { id: 'edit', labelEn: 'Edit in Notepad', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
            ];
          } else if (low.endsWith('.reg')) {
            head = [
              { id: 'merge-reg', labelEn: 'Merge into Registry', labelFa: 'ادغام در رجیستری', bold: true, iconKind: 'shield', uacShield: era === 'vista' || era === '7' },
              { id: 'edit', labelEn: 'Edit in Notepad', labelFa: 'ویرایش در Notepad', iconKind: 'edit' },
              { id: 'inspect-regedit', labelEn: 'Open Registry Editor', labelFa: 'باز کردن RegEdit', iconKind: 'open' },
            ];
          } else if (/\.(zip|rar|cab)$/i.test(low)) {
            head = [
              { id: 'open-archive', labelEn: 'Open in Archive Studio', labelFa: 'باز کردن در آرشیوساز', bold: true, iconKind: 'open' },
              { id: 'extract-here', labelEn: 'Extract All...', labelFa: 'استخراج همه...', iconKind: 'send' },
              { id: 'test-crc', labelEn: 'Test Archive Integrity (CRC-32)', labelFa: 'آزمایش سلامت آرشیو (CRC-32)', iconKind: 'compat' },
            ];
          } else if (isImageNode(node) || /\.(svg|png|jpe?g|bmp|gif|webp)$/i.test(low)) {
            head = [
              { id: 'openwith-viewer', labelEn: 'Preview in Photo Viewer', labelFa: 'نمایش در Photo Viewer', bold: true, iconKind: 'open' },
              { id: 'set-wallpaper', labelEn: 'Set as desktop background', labelFa: 'تنظیم به عنوان پس‌زمینه', iconKind: 'wallpaper' },
              { id: 'edit-paint', labelEn: 'Edit in MS Paint', labelFa: 'ویرایش در Paint', iconKind: 'edit' },
              { id: 'open-moviemaker', labelEn: 'Add to Movie Maker', labelFa: 'افزودن به Movie Maker', iconKind: 'run' },
              { id: 'rotate-right', labelEn: 'Rotate right 90 deg', labelFa: 'چرخش ۹۰ درجه راست', iconKind: 'rotate' },
            ];
          } else if (/\.(mp3|wav|ogg|mid|wma|m3u|pls)$/i.test(low)) {
            head = [
              { id: 'play-wmp', labelEn: 'Play in Windows Media Player', labelFa: 'پخش در Media Player', bold: true, iconKind: 'run' },
              { id: 'play-winamp', labelEn: 'Play in Winamp', labelFa: 'پخش در Winamp', iconKind: 'run' },
              { id: 'add-burn-list', labelEn: 'Add to Audio CD Burn List', labelFa: 'افزودن به لیست رایت CD', iconKind: 'share' },
            ];
          } else if (/\.(webm|mp4)$/i.test(low)) {
            head = [
              { id: 'play-wmp', labelEn: 'Play in Windows Media Player', labelFa: 'پخش در Media Player', bold: true, iconKind: 'run' },
              { id: 'open-media-center', labelEn: 'Open in Media Center', labelFa: 'باز کردن در Media Center', iconKind: 'open' },
            ];
          } else if (low.endsWith('.exe')) {
            head = [
              { id: 'open', labelEn: 'Open / Run', labelFa: 'اجرا', bold: true, iconKind: 'run' },
              { id: 'run-admin', labelEn: 'Run as administrator', labelFa: 'اجرا به عنوان مدیر', iconKind: 'shield', uacShield: true },
              {
                id: 'pin-start',
                labelEn: pins.pinnedStartApps.includes(((node.props?.appId as AppId | undefined) ?? 'explorer'))
                  ? 'Unpin from Start'
                  : 'Pin to Start',
                labelFa: 'سنجاق به منوی شروع',
                iconKind: 'pin',
              },
              { id: 'create-shortcut', labelEn: 'Create shortcut on Desktop', labelFa: 'ساخت میان‌بر روی دسکتاپ', iconKind: 'send' },
            ];
          } else if (low.endsWith('.scr')) {
            head = [
              { id: 'open', labelEn: 'Test Screensaver', labelFa: 'اجرای آزمایشی محافظ صفحه', bold: true, iconKind: 'run' },
              { id: 'config-screensaver', labelEn: 'Configure Screensaver...', labelFa: 'تنظیمات محافظ صفحه...', iconKind: 'props' },
            ];
          } else if (low.endsWith('.thm')) {
            head = [
              { id: 'open', labelEn: 'Apply Plus! Theme', labelFa: 'اعمال تم Microsoft Plus!', bold: true, iconKind: 'wallpaper' },
              { id: 'edit', labelEn: 'Inspect Theme in Notepad', labelFa: 'مشاهده تنظیمات تم در Notepad', iconKind: 'edit' },
            ];
          } else {
            head = [
              { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
              { id: 'edit', labelEn: 'Open in Notepad', labelFa: 'باز کردن در Notepad', iconKind: 'edit' },
            ];
          }

          const full = [...head, ...commonTail];
          return wrapWin11(head.slice(0, 4).concat([{ id: 'properties', labelEn: 'Properties', labelFa: 'ویژگی‌ها', iconKind: 'props', separatorBefore: true }]), full);
        };

        return (
          <ShellContextMenu
            x={shellMenu.x}
            y={shellMenu.y}
            era={era}
            isFa={isFa}
            darkMode={darkMode}
            expanded={shellMenu.expanded}
            onToggleExpand={() =>
              setShellMenu((cur) => (cur ? { ...cur, expanded: !cur.expanded } : null))
            }
            verbs={buildVerbs()}
            onAction={(verbId) => handleShellVerbAction(shellMenu.node, verbId, shellMenu.driveLetter)}
            onClose={() => setShellMenu(null)}
          />
        );
      })()}

      {drivePropsTarget && (
        <ExplorerDriveDialog
          era={era}
          target={drivePropsTarget}
          spec={storageSpec}
          darkMode={darkMode}
          isFa={isFa}
          onClose={() => setDrivePropsTarget(null)}
        />
      )}

      {permDeleteIds.length > 0 && (
        <div
          className="fixed inset-0 bg-black/45 flex items-center justify-center"
          style={{ zIndex: Z_LAYERS.flyout + 25 }}
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={() => setPermDeleteIds([])}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="wm-window !static w-[380px] max-w-[92vw] text-xs"
          >
            <div
              className="wm-titlebar h-7"
              style={{ background: 'var(--title-active-bg)', color: 'var(--title-active-fg)' }}
            >
              <span className="font-semibold px-1">
                {isFa ? 'حذف دائمی (Permanent Delete)' : 'Delete File'}
              </span>
              <button
                type="button"
                onClick={() => setPermDeleteIds([])}
                className="win-btn !p-0 w-5 h-5 inline-flex items-center justify-center"
              >
                ×
              </button>
            </div>
            <div className="wm-body p-4 gap-4">
              <div className="flex items-start gap-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" className="shrink-0" aria-hidden="true">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01" />
                </svg>
                <span>
                  {isFa
                    ? `آیا مطمئنید می‌خواهید این ${permDeleteIds.length} مورد را برای همیشه حذف کنید؟`
                    : `Are you sure you want to permanently delete ${permDeleteIds.length} item(s)?`}
                </span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    for (const id of permDeleteIds) removeForever(id);
                    setPermDeleteIds([]);
                    setSelectedId(null);
                    try {
                      soundEngine.playRecycleCrunch();
                    } catch {
                      /* ignore */
                    }
                  }}
                  className="win-btn min-w-[74px] font-semibold"
                >
                  {isFa ? 'بله' : 'Yes'}
                </button>
                <button
                  type="button"
                  onClick={() => setPermDeleteIds([])}
                  className="win-btn min-w-[70px]"
                >
                  {isFa ? 'خیر' : 'No'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
