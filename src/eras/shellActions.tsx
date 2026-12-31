import React, { useEffect, useState } from 'react';
import { TaskbarVolumeFlyout } from '../components/TaskbarVolumeFlyout';
import { APP_META } from '../kernel/appMeta';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { AppId, EraId, VFSNode } from '../kernel/types';
import { VFS_IDS, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { EraIconKind } from './icons';
import type { AppSpecificIconId } from '../components/AppSpecificIcons';
import { openSoundRecorder } from '../apps/SoundRecorderApp';
import { openWordPad } from '../apps/WordPadApp';
import { openCharMap } from '../apps/CharMapApp';
import { openSolitaire } from '../apps/games/SolitaireApp';
import { openHoverGame } from '../apps/games/HoverGameApp';
import { openSkiFree } from '../apps/games/SkiFreeApp';
import { openArchiveStudio } from '../apps/ArchiveStudioApp';
import { openRetroMessenger } from '../apps/RetroMessengerApp';
import { openReversi } from '../apps/games/ReversiApp';
import { openCardfile } from '../apps/CardfileApp';
import { openCalendar1985 } from '../apps/Calendar1985App';
import { openClipboardViewer } from '../apps/ClipboardViewerApp';
import { openMacroRecorder } from '../apps/MacroRecorderApp';
import { openSpooler } from '../apps/SpoolerApp';
import { openSysEdit } from '../apps/SysEditApp';
import { openRetroClock } from '../apps/RetroClockApp';
import { openSpacePinball } from '../apps/games/SpacePinballApp';
import { openMovieMaker } from '../apps/MovieMakerApp';
import { openEraGuidedTour } from '../apps/EraGuidedTourApp';
import { openChessTitans } from '../apps/games/ChessTitansApp';
import { openInkBall } from '../apps/games/InkBallApp';
import { openMahjongTitans } from '../apps/games/MahjongTitansApp';
import { openDxDiag, openMsInfo32 } from '../apps/DxDiagAndSysInfoApp';
import { openOnScreenKeyboard } from '../apps/OnScreenKeyboardApp';
import { openFreeCell, openSpiderSolitaire } from '../apps/games/SolitaireApp';
import { openTinker } from '../apps/games/TinkerApp';
import { openHearts } from '../apps/games/HeartsApp';
import { openMailClient } from '../apps/OutlookExpressMailApp';
import { openPhotoGallery } from '../apps/VistaPhotoGalleryApp';
import { openMagnifier, openMobilityCenter } from '../apps/MobilityCenterApp';
import { openScanDisk } from '../apps/ScanDiskApp';
import { openStickyNotesManager } from '../system/stickyNotesStore';

export type ProgramsSubGroup = 'accessories' | 'games' | 'system-tools' | 'multimedia90s';

export interface LauncherEntry {
  id: string;
  appId?: AppId;
  label: string;
  icon: EraIconKind;
  specificIcon?: AppSpecificIconId;
  category: 'main' | 'accessories' | 'games' | 'system';
  subGroup?: ProgramsSubGroup;
  topLevel9x?: boolean;
  eraTier?: 'featured' | 'museum';
  onLaunch: () => void;
}

const INTERNAL_APPS = new Set<AppId>(['msgbox', 'filedialog', 'properties']);

function readWin9xEditionSafe(): '95' | '98' {
  try {
    return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
  } catch {
    return '98';
  }
}

export function getLauncherEntries(
  era: EraId,
  win9xEdition: '95' | '98' = readWin9xEditionSafe(),
): LauncherEntry[] {
  const wm = useWindowManager.getState();
  const sys = useSystem.getState();

  const closeAnd = (fn: () => void) => () => {
    sys.setStartOpen(false);
    fn();
  };

  const openAppEntry = (
    appId: AppId,
    label: string,
    category: LauncherEntry['category'],
    opts?: Pick<LauncherEntry, 'specificIcon' | 'subGroup' | 'topLevel9x' | 'eraTier'>,
  ): LauncherEntry | null => {
    const meta = APP_META[appId];
    if (!meta || INTERNAL_APPS.has(appId)) return null;
    return {
      id: `app-${appId}`,
      appId,
      label,
      icon: meta.icon,
      category,
      ...opts,
      onLaunch: closeAnd(() => wm.open(appId)),
    };
  };

  const pushIf = (list: LauncherEntry[], item: LauncherEntry | null) => {
    if (item) list.push(item);
  };

  // 1. Windows 1.0 (1985) — Authentic bundled era applications
  if (era === '1.0') {
    const out: LauncherEntry[] = [];
    pushIf(out, openAppEntry('explorer', 'MS-DOS Executive', 'main'));
    pushIf(out, openAppEntry('controlpanel', 'Control Panel', 'main'));
    pushIf(out, openAppEntry('browser', 'BBS Terminal', 'main'));
    out.push({
      id: 'main-spooler',
      label: 'Print Spooler',
      icon: 'winver',
      specificIcon: 'spooler',
      category: 'main',
      onLaunch: closeAnd(() => openSpooler('spooler')),
    });
    out.push({
      id: 'main-pifedit',
      label: 'PIF Editor',
      icon: 'winver',
      specificIcon: 'sysedit',
      category: 'main',
      onLaunch: closeAnd(() => openSpooler('pif')),
    });
    pushIf(out, openAppEntry('winver', 'About Windows', 'main'));
    out.push({
      id: 'acc-cardfile',
      label: 'Cardfile',
      icon: 'notepad',
      specificIcon: 'cardfile',
      category: 'accessories',
      eraTier: 'featured',
      onLaunch: closeAnd(() => openCardfile()),
    });
    out.push({
      id: 'acc-calendar-1985',
      label: 'Calendar',
      icon: 'notepad',
      specificIcon: 'calendar',
      category: 'accessories',
      eraTier: 'featured',
      onLaunch: closeAnd(() => openCalendar1985()),
    });
    out.push({
      id: 'acc-clipbrd',
      label: 'Clipboard Viewer',
      icon: 'notepad',
      specificIcon: 'clipbrd',
      category: 'accessories',
      onLaunch: closeAnd(() => openClipboardViewer()),
    });
    out.push({
      id: 'acc-retro-clock',
      label: 'Clock',
      icon: 'winver',
      specificIcon: 'clock',
      category: 'accessories',
      eraTier: 'featured',
      onLaunch: closeAnd(() => openRetroClock()),
    });
    out.push({
      id: 'util-wordpad',
      label: 'Write',
      icon: 'notepad',
      specificIcon: 'wordpad',
      category: 'accessories',
      onLaunch: closeAnd(() => openWordPad()),
    });
    pushIf(out, openAppEntry('paint', 'Paint', 'accessories'));
    pushIf(out, openAppEntry('calculator', 'Calculator', 'accessories'));
    pushIf(out, openAppEntry('notepad', 'Notepad', 'accessories'));
    out.push({
      id: 'game-reversi-1985',
      label: 'Reversi 1985',
      icon: 'minesweeper',
      specificIcon: 'reversi',
      category: 'games',
      eraTier: 'featured',
      onLaunch: closeAnd(() => openReversi()),
    });
    return out;
  }

  // 2. Windows 3.1 (1992) — Strictly authentic Program Manager applications
  if (era === '3.1') {
    const out: LauncherEntry[] = [];
    pushIf(out, openAppEntry('explorer', 'File Manager', 'main'));
    pushIf(out, openAppEntry('controlpanel', 'Control Panel', 'main'));
    pushIf(out, openAppEntry('terminal', 'MS-DOS Prompt', 'main'));
    out.push({
      id: 'acc-retro-clock',
      label: 'Clock',
      icon: 'winver',
      specificIcon: 'clock',
      category: 'main',
      onLaunch: closeAnd(() => openRetroClock()),
    });
    pushIf(out, openAppEntry('run', 'Run', 'main'));
    pushIf(out, openAppEntry('winver', 'About Win 3.1', 'main'));
    out.push({
      id: 'util-wordpad',
      label: 'Write',
      icon: 'notepad',
      specificIcon: 'wordpad',
      category: 'accessories',
      onLaunch: closeAnd(() => openWordPad()),
    });
    pushIf(out, openAppEntry('paint', 'Paintbrush', 'accessories'));
    pushIf(out, openAppEntry('notepad', 'Notepad', 'accessories'));
    out.push({
      id: 'acc-cardfile',
      label: 'Cardfile',
      icon: 'notepad',
      specificIcon: 'cardfile',
      category: 'accessories',
      onLaunch: closeAnd(() => openCardfile()),
    });
    out.push({
      id: 'acc-calendar-1985',
      label: 'Calendar',
      icon: 'notepad',
      specificIcon: 'calendar',
      category: 'accessories',
      onLaunch: closeAnd(() => openCalendar1985()),
    });
    out.push({
      id: 'acc-clipbrd',
      label: 'Clipboard Viewer',
      icon: 'notepad',
      specificIcon: 'clipbrd',
      category: 'accessories',
      onLaunch: closeAnd(() => openClipboardViewer()),
    });
    out.push({
      id: 'acc-recorder',
      label: 'Macro Recorder',
      icon: 'notepad',
      specificIcon: 'recorder',
      category: 'accessories',
      onLaunch: closeAnd(() => openMacroRecorder()),
    });
    out.push({
      id: 'acc-sysedit',
      label: 'SysEdit',
      icon: 'notepad',
      specificIcon: 'sysedit',
      category: 'accessories',
      onLaunch: closeAnd(() => openSysEdit()),
    });
    out.push({
      id: 'acc-spooler',
      label: 'Print Spooler',
      icon: 'winver',
      specificIcon: 'spooler',
      category: 'accessories',
      onLaunch: closeAnd(() => openSpooler('spooler')),
    });
    pushIf(out, openAppEntry('calculator', 'Calculator', 'accessories'));
    out.push({
      id: 'util-charmap',
      label: 'Character Map',
      icon: 'notepad',
      specificIcon: 'charmap',
      category: 'accessories',
      onLaunch: closeAnd(() => openCharMap()),
    });
    out.push({
      id: 'util-soundrecorder',
      label: 'Sound Recorder',
      icon: 'mediaplayer',
      specificIcon: 'soundrecorder',
      category: 'accessories',
      onLaunch: closeAnd(() => openSoundRecorder()),
    });
    pushIf(out, openAppEntry('mediaplayer', 'Media Player', 'accessories'));
    pushIf(out, openAppEntry('minesweeper', 'Minesweeper', 'games', { specificIcon: 'minesweeper' }));
    out.push({
      id: 'game-solitaire',
      label: 'Solitaire',
      icon: 'minesweeper',
      specificIcon: 'solitaire',
      category: 'games',
      onLaunch: closeAnd(() => openSolitaire()),
    });
    out.push({
      id: 'game-skifree',
      label: 'SkiFree 1991',
      icon: 'minesweeper',
      specificIcon: 'skifree',
      category: 'games',
      onLaunch: closeAnd(() => openSkiFree()),
    });
    out.push({
      id: 'game-reversi-1985',
      label: 'Reversi 1985',
      icon: 'minesweeper',
      specificIcon: 'reversi',
      category: 'games',
      onLaunch: closeAnd(() => openReversi()),
    });
    out.push({
      id: 'game-hearts-31',
      label: 'Microsoft Hearts',
      icon: 'minesweeper',
      specificIcon: 'hearts',
      category: 'games',
      onLaunch: closeAnd(() => openHearts()),
    });
    pushIf(out, openAppEntry('browser', 'Mosaic / Netscape 1.0', 'main'));
    return out;
  }

  // 3. Windows 95 / 98 SE — Strictly purified cascading Programs menu entries
  if (era === '95') {
    const is98 = win9xEdition === '98';
    const out: LauncherEntry[] = [
      {
        id: 'era-guided-tour',
        label: is98 ? 'Welcome to Windows 98' : 'Welcome to Windows 95',
        icon: 'winver',
        specificIcon: 'welcome95',
        category: 'main',
        topLevel9x: true,
        eraTier: 'featured',
        onLaunch: closeAnd(() => openEraGuidedTour()),
      },
    ];
    pushIf(out, openAppEntry('explorer', 'Windows Explorer', 'main', { topLevel9x: true }));
    pushIf(out, openAppEntry('terminal', 'MS-DOS Prompt', 'main', { topLevel9x: true }));
    pushIf(
      out,
      openAppEntry('browser', is98 ? 'Internet Explorer 5' : 'Internet Explorer 4', 'main', {
        topLevel9x: true,
      }),
    );

    // Accessories subfolder
    pushIf(out, openAppEntry('paint', 'Paint', 'accessories', { subGroup: 'accessories' }));
    out.push({
      id: 'util-wordpad',
      label: 'WordPad',
      icon: 'notepad',
      specificIcon: 'wordpad',
      category: 'accessories',
      subGroup: 'accessories',
      onLaunch: closeAnd(() => openWordPad()),
    });
    pushIf(out, openAppEntry('notepad', 'Notepad', 'accessories', { subGroup: 'accessories' }));
    pushIf(out, openAppEntry('calculator', 'Calculator', 'accessories', { subGroup: 'accessories' }));
    out.push({
      id: 'util-charmap',
      label: 'Character Map',
      icon: 'notepad',
      specificIcon: 'charmap',
      category: 'accessories',
      subGroup: 'accessories',
      onLaunch: closeAnd(() => openCharMap()),
    });
    out.push({
      id: 'util-soundrecorder',
      label: 'Sound Recorder',
      icon: 'mediaplayer',
      specificIcon: 'soundrecorder',
      category: 'accessories',
      subGroup: 'accessories',
      onLaunch: closeAnd(() => openSoundRecorder()),
    });
    pushIf(out, openAppEntry('mediaplayer', 'Media Player', 'accessories', { subGroup: 'accessories' }));

    // Games subfolder
    pushIf(
      out,
      openAppEntry('minesweeper', 'Minesweeper', 'games', {
        specificIcon: 'minesweeper',
        subGroup: 'games',
      }),
    );
    out.push({
      id: 'game-solitaire',
      label: 'Solitaire',
      icon: 'minesweeper',
      specificIcon: 'solitaire',
      category: 'games',
      subGroup: 'games',
      onLaunch: closeAnd(() => openSolitaire()),
    });
    out.push({
      id: 'game-hover-1995',
      label: 'Hover! 1995',
      icon: 'minesweeper',
      specificIcon: 'hover',
      category: 'games',
      subGroup: 'games',
      onLaunch: closeAnd(() => openHoverGame()),
    });
    out.push({
      id: 'game-space-pinball',
      label: '3D Space Pinball',
      icon: 'minesweeper',
      specificIcon: 'pinball',
      category: 'games',
      subGroup: 'games',
      onLaunch: closeAnd(() => openSpacePinball()),
    });
    out.push({
      id: 'game-spider-9x',
      label: 'Spider Solitaire',
      icon: 'minesweeper',
      specificIcon: 'spider',
      category: 'games',
      subGroup: 'games',
      onLaunch: closeAnd(() => openSpiderSolitaire()),
    });
    out.push({
      id: 'game-freecell-9x',
      label: 'FreeCell',
      icon: 'minesweeper',
      specificIcon: 'freecell',
      category: 'games',
      subGroup: 'games',
      onLaunch: closeAnd(() => openFreeCell()),
    });
    out.push({
      id: 'game-hearts-9x',
      label: 'Microsoft Hearts',
      icon: 'minesweeper',
      specificIcon: 'hearts',
      category: 'games',
      subGroup: 'games',
      onLaunch: closeAnd(() => openHearts()),
    });
    out.push({
      id: 'app-outlook-express-9x',
      label: 'Outlook Express',
      icon: 'browser',
      specificIcon: 'outlookexpress',
      category: 'main',
      topLevel9x: true,
      onLaunch: closeAnd(() => openMailClient('oe')),
    });
    if (is98) {
      out.push({
        id: 'acc-magnifier-98',
        label: 'Magnifier',
        icon: 'settings',
        specificIcon: 'magnifier',
        category: 'accessories',
        subGroup: 'accessories',
        onLaunch: closeAnd(() => openMagnifier()),
      });
    }
    out.push({
      id: 'tool-dxdiag-9x',
      label: 'DirectX Diagnostic',
      icon: 'system',
      specificIcon: 'dxdiag',
      category: 'system',
      subGroup: 'system-tools',
      onLaunch: closeAnd(() => openDxDiag()),
    });
    out.push({
      id: 'tool-msinfo-9x',
      label: 'System Information',
      icon: 'system',
      specificIcon: 'msinfo32',
      category: 'system',
      subGroup: 'system-tools',
      onLaunch: closeAnd(() => openMsInfo32()),
    });

    // System Tools subfolder
    pushIf(
      out,
      openAppEntry('defrag', 'Disk Defragmenter', 'system', {
        specificIcon: 'defrag',
        subGroup: 'system-tools',
      }),
    );
    out.push({
      id: 'util-scandisk',
      label: 'ScanDisk',
      icon: 'computer',
      specificIcon: 'scandisk',
      category: 'system',
      subGroup: 'system-tools',
      onLaunch: closeAnd(() => openScanDisk()),
    });
    pushIf(out, openAppEntry('regedit', 'Registry Editor', 'system', { subGroup: 'system-tools' }));
    pushIf(out, openAppEntry('taskmgr', 'Task Manager', 'system', { subGroup: 'system-tools' }));

    // Multimedia & 90s Classics subfolder (Windows 98 SE ONLY)
    if (is98) {
      pushIf(
        out,
        openAppEntry('winamp', 'Winamp 2.91', 'main', {
          specificIcon: 'winamp',
          subGroup: 'multimedia90s',
        }),
      );
      pushIf(out, openAppEntry('cdburner', 'CD Burning ROM', 'system', { subGroup: 'multimedia90s' }));
      out.push({
        id: 'util-archive-studio',
        label: 'Archive Studio 3.30',
        icon: 'folder',
        specificIcon: 'archive',
        category: 'system',
        subGroup: 'multimedia90s',
        onLaunch: closeAnd(() => openArchiveStudio()),
      });
    }

    return out;
  }

  // 4. Windows XP through Windows 11 — Zero duplicate messengers, zero Quests/Upgrade clutter
  const dispatchShellEvent = (name: string) => () => {
    sys.setStartOpen(false);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(name));
  };

  const entries: LauncherEntry[] = [];
  if (era === 'xp') {
    entries.push(
      {
        id: 'game-spider-xp',
        label: 'Spider Solitaire',
        icon: 'minesweeper',
        specificIcon: 'spider',
        category: 'games',
        onLaunch: closeAnd(() => openSpiderSolitaire()),
      },
      {
        id: 'game-freecell-xp',
        label: 'FreeCell',
        icon: 'minesweeper',
        specificIcon: 'freecell',
        category: 'games',
        onLaunch: closeAnd(() => openFreeCell()),
      },
      {
        id: 'game-hearts-xp',
        label: 'Microsoft Hearts',
        icon: 'minesweeper',
        specificIcon: 'hearts',
        category: 'games',
        onLaunch: closeAnd(() => openHearts()),
      },
      {
        id: 'app-outlook-express-xp',
        label: 'Outlook Express 6',
        icon: 'browser',
        specificIcon: 'outlookexpress',
        category: 'main',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openMailClient('oe')),
      },
      {
        id: 'era-guided-tour',
        label: 'Tour Windows XP',
        icon: 'winver',
        specificIcon: 'tourxp',
        category: 'main',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openEraGuidedTour()),
      },
      {
        id: 'media-xp-moviemaker',
        label: 'Windows Movie Maker 2.1',
        icon: 'mediaplayer',
        specificIcon: 'moviemaker',
        category: 'main',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openMovieMaker()),
      },
      {
        id: 'game-space-pinball',
        label: '3D Space Pinball',
        icon: 'minesweeper',
        specificIcon: 'pinball',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openSpacePinball()),
      },
    );
  }

  if (era === 'vista') {
    entries.push(
      {
        id: 'util-snipping-tool',
        label: 'Snipping Tool',
        icon: 'paint',
        specificIcon: 'snippingtool',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-snipping-tool'),
      },
      {
        id: 'game-purble-place',
        label: 'Purble Place',
        icon: 'minesweeper',
        specificIcon: 'purbleplace',
        category: 'games',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-purble-place'),
      },
      {
        id: 'game-chess-titans',
        label: 'Chess Titans',
        icon: 'minesweeper',
        specificIcon: 'chesstitans',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openChessTitans()),
      },
      {
        id: 'game-inkball',
        label: 'InkBall',
        icon: 'minesweeper',
        specificIcon: 'inkball',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openInkBall()),
      },
      {
        id: 'game-mahjong-vista',
        label: 'Mahjong Titans',
        icon: 'minesweeper',
        specificIcon: 'mahjong',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openMahjongTitans()),
      },
      {
        id: 'game-tinker-vista',
        label: 'Microsoft Tinker',
        icon: 'minesweeper',
        specificIcon: 'tinker',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openTinker()),
      },
      {
        id: 'game-hearts-vista',
        label: 'Microsoft Hearts',
        icon: 'minesweeper',
        specificIcon: 'hearts',
        category: 'games',
        onLaunch: closeAnd(() => openHearts()),
      },
      {
        id: 'app-winmail-vista',
        label: 'Windows Mail',
        icon: 'browser',
        specificIcon: 'outlookexpress',
        category: 'main',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openMailClient('winmail')),
      },
      {
        id: 'app-photogallery-vista',
        label: 'Windows Photo Gallery',
        icon: 'paint',
        specificIcon: 'photogallery',
        category: 'main',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openPhotoGallery()),
      },
      {
        id: 'tool-mobility-vista',
        label: 'Mobility Center',
        icon: 'settings',
        specificIcon: 'mobilitycenter',
        category: 'system',
        onLaunch: closeAnd(() => openMobilityCenter()),
      },
      {
        id: 'game-spider-vista',
        label: 'Spider Solitaire',
        icon: 'minesweeper',
        specificIcon: 'spider',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openSpiderSolitaire()),
      },
      {
        id: 'game-freecell-vista',
        label: 'FreeCell',
        icon: 'minesweeper',
        specificIcon: 'freecell',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openFreeCell()),
      },
      {
        id: 'media-center',
        label: 'Windows Media Center',
        icon: 'mediaplayer',
        specificIcon: 'mediacenter',
        category: 'main',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-media-center'),
      },
      {
        id: 'vista-dreamscene',
        label: 'Vista DreamScene',
        icon: 'settings',
        specificIcon: 'dreamscene',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-dreamscene-picker'),
      },
    );
  }

  if (era === '7') {
    entries.push(
      {
        id: 'util-snipping-tool',
        label: 'Snipping Tool',
        icon: 'paint',
        specificIcon: 'snippingtool',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-snipping-tool'),
      },
      {
        id: 'util-stickynotes',
        label: 'Sticky Notes',
        icon: 'notepad',
        specificIcon: 'stickynotes',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openStickyNotesManager()),
      },
      {
        id: 'game-purble-place',
        label: 'Purble Place',
        icon: 'minesweeper',
        specificIcon: 'purbleplace',
        category: 'games',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-purble-place'),
      },
      {
        id: 'game-chess-titans',
        label: 'Chess Titans',
        icon: 'minesweeper',
        specificIcon: 'chesstitans',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openChessTitans()),
      },
      {
        id: 'game-mahjong-win7',
        label: 'Mahjong Titans',
        icon: 'minesweeper',
        specificIcon: 'mahjong',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openMahjongTitans()),
      },
      {
        id: 'game-spider-win7',
        label: 'Spider Solitaire',
        icon: 'minesweeper',
        specificIcon: 'spider',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openSpiderSolitaire()),
      },
      {
        id: 'game-freecell-win7',
        label: 'FreeCell',
        icon: 'minesweeper',
        specificIcon: 'freecell',
        category: 'games',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openFreeCell()),
      },
      {
        id: 'game-hearts-win7',
        label: 'Microsoft Hearts',
        icon: 'minesweeper',
        specificIcon: 'hearts',
        category: 'games',
        onLaunch: closeAnd(() => openHearts()),
      },
      {
        id: 'tool-mobility-win7',
        label: 'Mobility Center',
        icon: 'settings',
        specificIcon: 'mobilitycenter',
        category: 'system',
        onLaunch: closeAnd(() => openMobilityCenter()),
      },
      {
        id: 'media-center',
        label: 'Windows Media Center',
        icon: 'mediaplayer',
        specificIcon: 'mediacenter',
        category: 'main',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-media-center'),
      },
    );
  }

  entries.push(
    {
      id: 'util-dxdiag-global',
      label: 'DirectX Diagnostic',
      icon: 'system',
      specificIcon: 'dxdiag',
      category: 'system',
      onLaunch: closeAnd(() => openDxDiag()),
    },
    {
      id: 'util-msinfo-global',
      label: 'System Information',
      icon: 'system',
      specificIcon: 'msinfo32',
      category: 'system',
      onLaunch: closeAnd(() => openMsInfo32()),
    },
    {
      id: 'util-osk-global',
      label: 'On-Screen Keyboard',
      icon: 'system',
      specificIcon: 'osk',
      category: 'accessories',
      onLaunch: closeAnd(() => openOnScreenKeyboard()),
    },
    {
      id: 'util-magnifier-global',
      label: 'Magnifier',
      icon: 'settings',
      specificIcon: 'magnifier',
      category: 'accessories',
      onLaunch: closeAnd(() => openMagnifier()),
    },
  );

  if (era === '8') {
    entries.push(
      {
        id: 'util-snipping-tool',
        label: 'Snipping Tool',
        icon: 'paint',
        specificIcon: 'snippingtool',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-snipping-tool'),
      },
      {
        id: 'util-stickynotes',
        label: 'Sticky Notes',
        icon: 'notepad',
        specificIcon: 'stickynotes',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openStickyNotesManager()),
      },
      {
        id: 'game-chess-titans',
        label: 'Chess Titans',
        icon: 'minesweeper',
        specificIcon: 'chesstitans',
        category: 'games',
        onLaunch: closeAnd(() => openChessTitans()),
      },
      {
        id: 'sec-win-defender',
        label: 'Windows Security',
        icon: 'winver',
        category: 'system',
        eraTier: 'featured',
        onLaunch: closeAnd(() => wm.open('controlpanel', { initialSection: 'defender' }, { w: 860, h: 580 })),
      },
    );
  }

  if (era === '10' || era === '11') {
    entries.push(
      {
        id: 'util-snipping-tool',
        label: 'Snipping Tool',
        icon: 'paint',
        specificIcon: 'snippingtool',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: dispatchShellEvent('wes:open-snipping-tool'),
      },
      {
        id: 'util-stickynotes',
        label: 'Sticky Notes',
        icon: 'notepad',
        specificIcon: 'stickynotes',
        category: 'accessories',
        eraTier: 'featured',
        onLaunch: closeAnd(() => openStickyNotesManager()),
      },
      {
        id: 'game-chess-titans',
        label: 'Chess Titans',
        icon: 'minesweeper',
        specificIcon: 'chesstitans',
        category: 'games',
        onLaunch: closeAnd(() => openChessTitans()),
      },
      {
        id: 'sec-win-defender',
        label: 'Windows Security',
        icon: 'winver',
        category: 'system',
        eraTier: 'featured',
        onLaunch: closeAnd(() => wm.open('controlpanel', { initialSection: 'defender' }, { w: 860, h: 580 })),
      },
      {
        id: 'util-clipboard-history',
        label: 'Clipboard History',
        icon: 'notepad',
        specificIcon: 'clipboard',
        category: 'system',
        onLaunch: dispatchShellEvent('wes:toggle-clipboard-history'),
      },
    );
  }

  if (era === 'xp' || era === 'vista' || era === '7') {
    entries.push({
      id: 'social-messenger-2005',
      label: 'Classic Messenger 2005',
      icon: 'yahoo',
      specificIcon: 'messenger',
      category: 'main',
      eraTier: era === 'xp' ? 'featured' : undefined,
      onLaunch: closeAnd(() => openRetroMessenger()),
    });
  }

  const labelMap: Partial<Record<AppId, string>> = {
    explorer: era === 'xp' || era === 'vista' || era === '7' ? 'Windows Explorer' : 'File Explorer',
    notepad: 'Notepad',
    paint: 'Paint',
    calculator: 'Calculator',
    minesweeper: 'Minesweeper',
    regedit: 'Registry Editor',
    taskmgr: 'Task Manager',
    winver: 'About Windows',
    controlpanel: era === '8' ? 'PC Settings' : era === '10' || era === '11' ? 'Settings' : 'Control Panel',
    settings: era === '11' ? 'Personalize' : 'Personalization',
    defrag: era === '8' || era === '10' || era === '11' ? 'Optimize Drives' : 'Disk Defragmenter',
    winamp: 'Winamp 2.91',
    cdburner: 'CD Burning ROM',
  };

  const skipAppIds = new Set<AppId>(['yahoo', 'upgrade']);
  if (era === 'xp' || era === 'vista' || era === '7') {
    skipAppIds.add('run');
    skipAppIds.add('winver');
    skipAppIds.add('controlpanel');
  }
  if (era === '8' || era === '10' || era === '11') {
    skipAppIds.add('winamp');
    skipAppIds.add('cdburner');
  }

  for (const meta of Object.values(APP_META)) {
    if (INTERNAL_APPS.has(meta.id) || skipAppIds.has(meta.id)) continue;
    const category: LauncherEntry['category'] =
      meta.id === 'minesweeper'
        ? 'games'
        : meta.id === 'explorer' || meta.id === 'settings' || meta.id === 'terminal' || meta.id === 'winamp'
          ? 'main'
          : meta.id === 'winver' ||
              meta.id === 'run' ||
              meta.id === 'regedit' ||
              meta.id === 'taskmgr' ||
              meta.id === 'defrag' ||
              meta.id === 'cdburner'
            ? 'system'
            : 'accessories';

    const specificIcon: AppSpecificIconId | undefined =
      meta.id === 'minesweeper'
        ? 'minesweeper'
        : meta.id === 'defrag'
          ? 'defrag'
          : meta.id === 'winamp'
            ? 'winamp'
            : meta.id === 'settings'
              ? 'personalization'
              : undefined;

    entries.push({
      id: `app-${meta.id}`,
      appId: meta.id,
      label: labelMap[meta.id] ?? meta.title(era),
      icon: meta.icon,
      specificIcon,
      category,
      eraTier:
        (era === '11' || era === '10') &&
        (meta.id === 'browser' ||
          meta.id === 'explorer' ||
          meta.id === 'controlpanel' ||
          meta.id === 'terminal' ||
          meta.id === 'mediaplayer' ||
          meta.id === 'notepad' ||
          meta.id === 'paint' ||
          meta.id === 'calculator' ||
          meta.id === 'minesweeper')
          ? 'featured'
          : undefined,
      onLaunch: closeAnd(() => wm.open(meta.id)),
    });
  }

  entries.push(
    {
      id: 'util-soundrecorder',
      label: era === '10' || era === '11' ? 'Voice Recorder' : 'Sound Recorder',
      icon: 'mediaplayer',
      specificIcon: 'soundrecorder',
      category: 'accessories',
      onLaunch: closeAnd(() => openSoundRecorder()),
    },
    {
      id: 'util-wordpad',
      label: 'WordPad',
      icon: 'notepad',
      specificIcon: 'wordpad',
      category: 'accessories',
      onLaunch: closeAnd(() => openWordPad()),
    },
    {
      id: 'util-charmap',
      label: 'Character Map',
      icon: 'notepad',
      specificIcon: 'charmap',
      category: 'system',
      onLaunch: closeAnd(() => openCharMap()),
    },
    {
      id: 'game-solitaire',
      label: 'Solitaire',
      icon: 'minesweeper',
      specificIcon: 'solitaire',
      category: 'games',
      onLaunch: closeAnd(() => openSolitaire()),
    },
    {
      id: 'util-archive-studio',
      label: 'Archive Studio 3.30',
      icon: 'folder',
      specificIcon: 'archive',
      category: 'system',
      onLaunch: closeAnd(() => openArchiveStudio()),
    },
  );

  return entries;
}

export function getRecentVFSFiles(nodes: Record<string, VFSNode>, limit = 6): VFSNode[] {
  return Object.values(nodes)
    .filter(
      (n) =>
        n.kind === 'file' &&
        n.parentId !== VFS_IDS.recycle &&
        n.parentId !== VFS_IDS.system32 &&
        (n.fileType === 'text' || n.fileType === 'image'),
    )
    .sort((a, b) => b.modifiedAt - a.modifiedAt)
    .slice(0, limit);
}

export function openSystemFolder(folderId: string): void {
  useSystem.getState().setStartOpen(false);
  useWindowManager.getState().open('explorer', { folderId });
}

export function useClockDisplay(): { timeText: string; dateText: string; now: Date } {
  const [showSeconds] = useSimSetting<number>('ShowClockSeconds', 0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), showSeconds ? 1000 : 10000);
    return () => clearInterval(interval);
  }, [showSeconds]);

  const timeText = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
  });
  const dateText = now.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return { timeText, dateText, now };
}

export const VolumeSpeakerGlyph: React.FC<{ muted: boolean; volume: number; size?: number }> = ({
  muted,
  volume,
  size = 15,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 6 H5 L9 2.5 V13.5 L5 10 H2 Z" fill="currentColor" />
    {muted || volume === 0 ? (
      <>
        <line x1="11" y1="6" x2="14.5" y2="10" stroke="#EF4444" strokeWidth="1.6" />
        <line x1="14.5" y1="6" x2="11" y2="10" stroke="#EF4444" strokeWidth="1.6" />
      </>
    ) : (
      <>
        <path d="M11 5.5 Q13 8 11 10.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        {volume > 45 && (
          <path d="M12.6 3.8 Q15.5 8 12.6 12.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        )}
      </>
    )}
  </svg>
);

export const TrayVolumePopover: React.FC<{ onClose: () => void; bottomOffset?: number }> = ({
  onClose,
  bottomOffset = 34,
}) => <TaskbarVolumeFlyout onClose={onClose} bottomOffset={bottomOffset} />;

export function useSearchFilter(query: string) {
  const era = useSystem((s) => s.era);
  const nodes = useVFS((s) => s.nodes);
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return { apps: [], files: [] };

  const apps = getLauncherEntries(era).filter((a) =>
    a.label.toLowerCase().includes(trimmed),
  );
  const files = Object.values(nodes)
    .filter(
      (n) =>
        n.kind === 'file' &&
        n.parentId !== VFS_IDS.recycle &&
        n.name.toLowerCase().includes(trimmed),
    )
    .slice(0, 6);

  return { apps, files };
}
