import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { VfsFileDialog } from '../apps/explorer/VfsFileDialog';
import { useRealismStore } from '../components/realismStore';
import { openSoundRecorder } from '../apps/SoundRecorderApp';
import { openSoundSchemeStudio } from '../components/SoundSchemeStudioModal';
import { openWordPad } from '../apps/WordPadApp';
import { openCharMap } from '../apps/CharMapApp';
import { openSolitaire } from '../apps/games/SolitaireApp';
import { openHoverGame } from '../apps/games/HoverGameApp';
import { openSkiFree } from '../apps/games/SkiFreeApp';
import { openArchiveStudio } from '../apps/ArchiveStudioApp';
import { openRetroMessenger } from '../apps/RetroMessengerApp';
import { openQuestsPassport } from '../apps/QuestsPassportApp';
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
import { openPurblePlace } from '../apps/games/PurblePlaceApp';
import { openChessTitans } from '../apps/games/ChessTitansApp';
import { openInkBall } from '../apps/games/InkBallApp';
import { openMahjongTitans } from '../apps/games/MahjongTitansApp';
import { openFreeCell, openSpiderSolitaire } from '../apps/games/SolitaireApp';
import { openTinker } from '../apps/games/TinkerApp';
import { openHearts } from '../apps/games/HeartsApp';
import { openMailClient } from '../apps/OutlookExpressMailApp';
import { openPhotoGallery } from '../apps/VistaPhotoGalleryApp';
import { openMagnifier, openMobilityCenter } from '../apps/MobilityCenterApp';
import { openDxDiag, openMsInfo32 } from '../apps/DxDiagAndSysInfoApp';
import { openOnScreenKeyboard } from '../apps/OnScreenKeyboardApp';
import { openRetroEasterEgg } from '../components/RetroEasterEggModal';
import { openDialUpNetworking } from '../apps/DialUpNetworkingApp';
import { openPrintersFolder } from '../apps/PrintersFolderApp';
import { openFindFiles } from '../apps/FindFilesApp';
import { openScanDisk } from '../apps/ScanDiskApp';
import { openGamesExplorer } from '../apps/GamesExplorerApp';
import { openVistaWelcomeCenter, openWin7GettingStarted } from '../apps/EraWelcomeHubApp';
import { openGadgetGallery } from '../shell/Win7DesktopGadgets';
import { openEventViewer } from '../apps/EventViewerApp';
import { openMsConfig } from '../apps/MsConfigApp';
import { openXpCascadeSandbox } from '../apps/XpCascadeSandboxApp';
import { openWeiBenchmark } from '../components/WeiBenchmarkModal';
import { openWinXPowerMenu } from '../components/WinXPowerMenu';
import { toggleWin11Copilot } from '../components/Win11CopilotPanel';
import { requestUacElevation } from './uacStore';
import { emitOsNotification } from './EraNotificationToast';
import { getSystemSettings, updateSystemSettings } from './systemSettingsStore';
import { openSnippingTool } from '../apps/SnippingToolApp';
import { openMediaCenter } from '../apps/MediaCenterApp';
import { openDreamScenePicker } from '../components/VistaDreamSceneLayer';
import { openClipboardHistory } from './clipboardStore';
import { openWin31ProgramManager } from '../components/Win31ProgramManager';
import { completeQuest } from './questsStore';
import { openStickyNotesManager } from './stickyNotesStore';
import { useSystem } from '../kernel/system';
import { VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { getNode, getVfsPath, isImageNode, openImageViewer } from './vfsStore';

const RUN_MRU_KEY = 'win_sim_run_mru_v1';
const SEED_MRU = ['cmd', 'notepad', 'control', 'taskmgr', 'mmsys.cpl', 'winver', 'dxdiag', 'powershell', 'wt'];

function loadRunMru(): string[] {
  try {
    const raw = localStorage.getItem(RUN_MRU_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return Array.from(new Set([...parsed.filter((x): x is string => typeof x === 'string'), ...SEED_MRU])).slice(0, 14);
      }
    }
  } catch {
    /* ignore */
  }
  return [...SEED_MRU];
}

function saveRunMru(list: string[]): void {
  try {
    localStorage.setItem(RUN_MRU_KEY, JSON.stringify(list.slice(0, 14)));
  } catch {
    /* ignore */
  }
}

const QUICK_COMMANDS = [
  'winver',
  'dxdiag',
  'taskmgr',
  'bsod',
  'notepad',
  'calc',
  'explorer',
  'cmd',
  'minesweeper',
  'winamp',
  'defrag',
  'control',
  'main.cpl',
  'screensaver',
  'illegal',
];

export const EraRunDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const triggerBSOD = useSystem((s) => s.triggerBSOD);
  const openApp = useWindowManager((s) => s.open);

  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const open = useRealismStore((s) => s.runOpen);
  const setOpen = useRealismStore((s) => s.setRunOpen);
  const runHistory = useRealismStore((s) => s.runHistory);
  const addRunHistory = useRealismStore((s) => s.addRunHistory);
  const setWinverOpen = useRealismStore((s) => s.setWinverOpen);
  const setTaskMgrOpen = useRealismStore((s) => s.setTaskMgrOpen);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const setMousePropsOpen = useRealismStore((s) => s.setMousePropsOpen);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const setIllegalOpOpen = useRealismStore((s) => s.setIllegalOpOpen);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [value, setValue] = useState('winver');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mru, setMru] = useState<string[]>(() => loadRunMru());
  const [mruOpen, setMruOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isWin11 = era === '11';

  const execute = (raw: string) => {
    const clean = raw.trim();
    const cmd = clean.toLowerCase();
    if (!cmd) return;
    addRunHistory(clean);
    const nextMru = [clean, ...mru.filter((x) => x.toLowerCase() !== cmd)].slice(0, 14);
    setMru(nextMru);
    saveRunMru(nextMru);
    setMruOpen(false);
    setErrorMsg(null);

    if (selectedNodeId) {
      const node = getNode(selectedNodeId);
      setSelectedNodeId(null);
      if (node) {
        setOpen(false);
        const low = node.name.toLowerCase();
        if (low.endsWith('.bat') || low.endsWith('.cmd')) {
          openApp('terminal', { initialScriptPath: getVfsPath(node.id, era) });
        } else if (isImageNode(node)) {
          openImageViewer(node.id);
        } else if (node.props?.appId) {
          openApp(node.props.appId as never);
        } else {
          openApp('notepad', { fileId: node.id });
        }
        return;
      }
    }

    if (cmd === 'mmsys.cpl' || cmd === 'sounds' || cmd === 'soundstudio') {
      setOpen(false);
      openSoundSchemeStudio();
      return;
    }
    if (cmd === 'winver') {
      setOpen(false);
      setWinverOpen(true);
      unlockAchievement('file-historian');
      return;
    }
    if (cmd === 'dxdiag' || cmd === 'dxdiag.exe') {
      setOpen(false);
      openDxDiag();
      return;
    }
    if (cmd === 'msinfo32' || cmd === 'msinfo32.exe' || cmd === 'winmsd') {
      setOpen(false);
      openMsInfo32();
      return;
    }
    if (cmd === 'mahjong' || cmd === 'mahjong.exe') {
      setOpen(false);
      openMahjongTitans();
      return;
    }
    if (cmd === 'spider' || cmd === 'spider.exe') {
      setOpen(false);
      openSpiderSolitaire();
      return;
    }
    if (cmd === 'freecell' || cmd === 'freecell.exe') {
      setOpen(false);
      openFreeCell();
      return;
    }
    if (cmd === 'osk' || cmd === 'osk.exe') {
      setOpen(false);
      openOnScreenKeyboard();
      return;
    }
    if (cmd === 'tinker' || cmd === 'tinker.exe') {
      setOpen(false);
      openTinker();
      return;
    }
    if (cmd === 'hearts' || cmd === 'mshearts' || cmd === 'mshearts.exe') {
      setOpen(false);
      openHearts();
      return;
    }
    if (cmd === 'msimn' || cmd === 'msimn.exe' || cmd === 'outlookexpress') {
      setOpen(false);
      openMailClient('oe');
      return;
    }
    if (cmd === 'winmail' || cmd === 'winmail.exe' || cmd === 'mail') {
      setOpen(false);
      openMailClient(era === 'vista' || era === '7' ? 'winmail' : 'oe');
      return;
    }
    if (cmd === 'photogallery' || cmd === 'windowsphotogallery') {
      setOpen(false);
      openPhotoGallery();
      return;
    }
    if (cmd === 'mblctr' || cmd === 'mblctr.exe' || cmd === 'mobility') {
      setOpen(false);
      openMobilityCenter();
      return;
    }
    if (cmd === 'magnify' || cmd === 'magnify.exe' || cmd === 'magnifier') {
      setOpen(false);
      openMagnifier();
      return;
    }
    if (cmd === 'bubbles' || cmd === 'bubbles.scr') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'bubbles' } }));
      return;
    }
    if (cmd === 'ribbons' || cmd === 'ribbons.scr') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'ribbons' } }));
      return;
    }
    if (cmd === '3dtext' || cmd === 'text3d' || cmd === '3d_text.scr') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'text3d' } }));
      return;
    }
    if (cmd === 'flowerbox' || cmd === '3dflowerbox' || cmd === '3d_flowerbox.scr') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'flowerbox' } }));
      return;
    }
    if (cmd === 'win1egg') {
      setOpen(false);
      openRetroEasterEgg('win1-egg');
      return;
    }
    if (cmd === 'win31egg') {
      setOpen(false);
      openRetroEasterEgg('win31-egg');
      return;
    }
    if (cmd === 'icq') {
      setOpen(false);
      openRetroMessenger('icq');
      return;
    }
    if (cmd === 'msn' || cmd === 'wlm') {
      setOpen(false);
      openRetroMessenger('msn');
      return;
    }
    if (cmd === 'skype') {
      setOpen(false);
      openRetroMessenger('skype');
      return;
    }
    if (cmd === 'teams') {
      setOpen(false);
      openRetroMessenger('teams');
      return;
    }
    if (cmd === 'taskmgr') {
      setOpen(false);
      setTaskMgrOpen(true);
      return;
    }
    if (cmd === 'bsod') {
      setOpen(false);
      triggerBSOD();
      return;
    }
    if (cmd === 'illegal') {
      setOpen(false);
      setIllegalOpOpen(true);
      return;
    }
    if (cmd === 'control') {
      setOpen(false);
      setPersonalizeOpen(true);
      return;
    }
    if (cmd === 'main.cpl' || cmd === 'mouse') {
      setOpen(false);
      setMousePropsOpen(true);
      return;
    }
    if (cmd === 'screensaver') {
      setOpen(false);
      openScreensaver();
      return;
    }
    if (cmd === 'notepad') {
      setOpen(false);
      openApp('notepad');
      return;
    }
    if (cmd === 'calc' || cmd === 'calculator') {
      setOpen(false);
      openApp('calculator');
      return;
    }
    if (cmd === 'mspaint' || cmd === 'paint' || cmd === 'pbrush') {
      setOpen(false);
      openApp('paint', undefined, { w: 860, h: 560 });
      return;
    }
    if (cmd === 'stikynot' || cmd === 'stickynotes' || cmd === 'sticky') {
      setOpen(false);
      openStickyNotesManager();
      return;
    }
    if (cmd === 'powershell' || cmd === 'pwsh') {
      setOpen(false);
      openApp('terminal', { initialProfile: 'powershell' });
      return;
    }
    if (cmd === 'dos' || cmd === 'command' || cmd === 'command.com') {
      setOpen(false);
      openApp('terminal', { initialProfile: 'dos' });
      return;
    }
    if (cmd === 'cmd' || cmd === 'terminal' || cmd === 'wt') {
      setOpen(false);
      openApp('terminal', { initialProfile: era === '11' ? 'powershell' : 'cmd' });
      return;
    }
    if (cmd === 'explorer') {
      setOpen(false);
      openApp('explorer', { folderId: VFS_IDS.computer });
      return;
    }
    if (cmd === 'regedit' || cmd === 'regedt32') {
      setOpen(false);
      openApp('regedit');
      return;
    }
    if (cmd === 'wordpad' || cmd === 'write') {
      completeQuest('q-wordpad-rtf');
      setOpen(false);
      openWordPad();
      return;
    }
    if (cmd === 'charmap') {
      setOpen(false);
      openCharMap();
      return;
    }
    if (cmd === 'sol' || cmd === 'solitaire') {
      setOpen(false);
      openSolitaire();
      return;
    }
    if (cmd === 'skifree' || cmd === 'ski32') {
      setOpen(false);
      openSkiFree();
      return;
    }
    if (cmd === 'winrar' || cmd === 'zip' || cmd === 'archive') {
      setOpen(false);
      openArchiveStudio();
      return;
    }
    if (cmd === 'messenger' || cmd === 'ym') {
      setOpen(false);
      openRetroMessenger();
      return;
    }
    if (cmd === 'quests' || cmd === 'passport') {
      setOpen(false);
      openQuestsPassport();
      return;
    }
    if (cmd === 'reversi') {
      setOpen(false);
      openReversi();
      return;
    }
    if (cmd === 'cardfile') {
      setOpen(false);
      openCardfile();
      return;
    }
    if (cmd === 'calendar' || cmd === 'calendar.exe') {
      setOpen(false);
      openCalendar1985();
      return;
    }
    if (cmd === 'clipbrd' || cmd === 'clipbrd.exe' || cmd === 'clipboardviewer') {
      setOpen(false);
      openClipboardViewer();
      return;
    }
    if (cmd === 'sysedit' || cmd === 'sysedit.exe') {
      setOpen(false);
      openSysEdit();
      return;
    }
    if (cmd === 'spooler' || cmd === 'spooler.exe' || cmd === 'printman' || cmd === 'printman.exe') {
      setOpen(false);
      openSpooler('spooler');
      return;
    }
    if (cmd === 'pifedit' || cmd === 'pifedit.exe') {
      setOpen(false);
      openSpooler('pif');
      return;
    }
    if (cmd === 'recorder' || cmd === 'recorder.exe') {
      setOpen(false);
      openMacroRecorder();
      return;
    }
    if (cmd === 'dosamp' || cmd === 'winamp' || cmd === 'winamp.exe') {
      setOpen(false);
      openApp('winamp');
      return;
    }
    if (cmd === 'hover' || cmd === 'hover.exe') {
      setOpen(false);
      openHoverGame();
      return;
    }
    if (cmd === 'mplayer' || cmd === 'wmplayer' || cmd === 'wmplayer.exe' || cmd === 'wmp' || cmd === 'groove') {
      setOpen(false);
      openApp('mediaplayer');
      return;
    }
    if (cmd === 'clock') {
      setOpen(false);
      openRetroClock();
      return;
    }
    if (cmd === 'pinball') {
      setOpen(false);
      openSpacePinball();
      return;
    }
    if (cmd === 'moviemk' || cmd === 'moviemaker') {
      setOpen(false);
      openMovieMaker();
      return;
    }
    if (cmd === 'welcome' || cmd === 'tourstart') {
      setOpen(false);
      openEraGuidedTour();
      return;
    }
    if (cmd === 'scandskw' || cmd === 'scandskw.exe' || cmd === 'scandisk' || cmd === 'scandisk.exe') {
      setOpen(false);
      openScanDisk();
      return;
    }
    if (cmd === 'find' || cmd === 'findfiles') {
      setOpen(false);
      openFindFiles();
      return;
    }
    if (cmd === 'games' || cmd === 'gamesexplorer' || cmd === 'gameux') {
      setOpen(false);
      openGamesExplorer();
      return;
    }
    if (cmd === 'welcomecenter' || cmd === 'oobefldr' || cmd === 'oobefldr.exe') {
      setOpen(false);
      openVistaWelcomeCenter();
      return;
    }
    if (cmd === 'gettingstarted' || cmd === 'gettingstarted.exe') {
      setOpen(false);
      openWin7GettingStarted();
      return;
    }
    if (cmd === 'gadgets' || cmd === 'sidebar' || cmd === 'sidebar.exe') {
      setOpen(false);
      openGadgetGallery();
      return;
    }
    if (cmd === 'flip3d') {
      setOpen(false);
      useSystem.getState().toggleFlip3D();
      return;
    }
    if (cmd === 'uac') {
      setOpen(false);
      requestUacElevation({
        appName: 'Registry Editor',
        appNameFa: 'ویرایشگر رجیستری (RegEdit)',
        appId: 'regedit',
        publisher: 'Microsoft Windows',
        verified: true,
        commandLine: 'C:\\Windows\\System32\\regedit.exe',
        forcePrompt: true,
        onAllow: () => openApp('regedit', { uacApproved: true }),
      });
      return;
    }
    if (cmd === 'msconfig' || cmd === 'msconfig.exe') {
      setOpen(false);
      if (era === 'vista' || era === '7') {
        requestUacElevation({
          appName: 'System Configuration',
          appNameFa: 'پیکربندی سیستم (msconfig.exe)',
          publisher: 'Microsoft Windows',
          verified: true,
          commandLine: 'C:\\Windows\\System32\\msconfig.exe',
          onAllow: () => openMsConfig(),
        });
      } else {
        openMsConfig();
      }
      return;
    }
    if (cmd === 'eventvwr' || cmd === 'eventvwr.msc') {
      setOpen(false);
      openEventViewer();
      return;
    }
    if (cmd === 'drwatson' || cmd === 'drwtsn32' || cmd === 'cascade') {
      setOpen(false);
      openXpCascadeSandbox();
      return;
    }
    if (cmd === 'wei' || cmd === 'winsat') {
      setOpen(false);
      openWeiBenchmark();
      return;
    }
    if (cmd === 'winx') {
      setOpen(false);
      openWinXPowerMenu({ toggle: false });
      return;
    }
    if (cmd === 'copilot') {
      setOpen(false);
      if (era !== '11') useSystem.getState().switchEra('11');
      window.setTimeout(() => toggleWin11Copilot(true), era === '11' ? 0 : 120);
      return;
    }
    if (cmd === 'quicksettings') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:open-quick-settings'));
      return;
    }
    if (cmd === 'winre') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:open-winre'));
      return;
    }
    if (cmd === 'channelbar' || cmd === 'channels') {
      setOpen(false);
      const next = !getSystemSettings().win98ChannelBar;
      updateSystemSettings({ win98ChannelBar: next });
      emitOsNotification({
        title: isFa ? 'نوار کانال دسکتاپ فعال' : 'Active Desktop Channel Bar',
        body: next
          ? isFa ? 'نوار کانال‌های ویندوز ۹۸ SE نمایش داده شد.' : 'Windows 98 SE Channel Bar enabled.'
          : isFa ? 'نوار کانال پنهان شد.' : 'Channel Bar hidden.',
        appName: 'Windows 98 SE',
        iconKind: 'system',
      });
      return;
    }
    if (cmd === 'progman') {
      setOpen(false);
      openWin31ProgramManager();
      return;
    }
    if (cmd === 'snippingtool' || cmd === 'snip') {
      setOpen(false);
      openSnippingTool();
      return;
    }
    if (cmd === 'purbleplace' || cmd === 'purbleplace.exe') {
      setOpen(false);
      openPurblePlace();
      return;
    }
    if (cmd === 'chesstitans' || cmd === 'chesstitans.exe' || cmd === 'chess' || cmd === 'chess.exe') {
      setOpen(false);
      openChessTitans();
      return;
    }
    if (cmd === 'inkball' || cmd === 'inkball.exe') {
      setOpen(false);
      openInkBall();
      return;
    }
    if (cmd === 'maze3d' || cmd === '3dmaze') {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'maze3d' } }));
      return;
    }
    if (cmd === 'bear' || cmd === 'jdbgmgr' || cmd === 'jdbgmgr.exe') {
      setOpen(false);
      openRetroEasterEgg('bear');
      return;
    }
    if (cmd === 'credits95') {
      setOpen(false);
      openRetroEasterEgg('credits95');
      return;
    }
    if (cmd === 'dialup' || cmd === 'dun' || cmd === 'rnaapp') {
      setOpen(false);
      openDialUpNetworking();
      return;
    }
    if (cmd === 'printers' || cmd === 'control printers') {
      setOpen(false);
      openPrintersFolder();
      return;
    }
    if (cmd === 'cdburner' || cmd === 'nero') {
      setOpen(false);
      openApp('cdburner');
      return;
    }
    if (cmd === 'ehshell' || cmd === 'mediacenter') {
      setOpen(false);
      openMediaCenter();
      return;
    }
    if (cmd === 'dreamscene') {
      setOpen(false);
      openDreamScenePicker();
      return;
    }
    if (cmd === 'clipboard') {
      setOpen(false);
      openClipboardHistory();
      return;
    }
    if (cmd === 'iexplore' || cmd === 'edge') {
      completeQuest('q-web-traveler');
      setOpen(false);
      openApp('browser');
      return;
    }
    if (cmd === 'minesweeper' || cmd === 'winmine') {
      setOpen(false);
      openApp('minesweeper');
      return;
    }
    if (cmd === 'winamp') {
      completeQuest('q-winamp-dj');
      setOpen(false);
      openApp('winamp', undefined, { w: 460, h: 540 });
      return;
    }
    if (cmd === 'wmplayer' || cmd === 'mplayer2' || cmd === 'wmp') {
      setOpen(false);
      openApp('mediaplayer', undefined, { w: 680, h: 480 });
      return;
    }
    if (cmd === 'sndrec32' || cmd === 'soundrecorder' || cmd === 'recorder') {
      setOpen(false);
      openSoundRecorder();
      return;
    }
    if (cmd === 'defrag' || cmd === 'dfrgui') {
      completeQuest('q-defrag-run');
      setOpen(false);
      openApp('defrag');
      return;
    }
    if (cmd === 'yahoo') {
      setOpen(false);
      openApp('yahoo');
      return;
    }

    try {
      soundEngine.playErrorStop(era);
    } catch {
      /* ignore */
    }
    setErrorMsg(
      isFa
        ? `ویندوز نتوانست «${raw.trim()}» را پیدا کند. نام دستور را بررسی کرده و دوباره تلاش کنید.`
        : `Windows cannot find '${raw.trim()}'. Make sure you typed the name correctly, and then try again.`,
    );
  };

  const containerClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-slate-900/86 text-white border border-white/60 rounded-xl shadow-2xl backdrop-blur-xl'
        : isWin11
          ? 'bg-slate-900/94 text-slate-100 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-2xl'
          : 'bg-neutral-900/95 text-white border border-white/20 shadow-2xl';

  const suggestions = Array.from(new Set([...mru, ...runHistory, ...QUICK_COMMANDS]));

  return (
    <div
      data-testid="era-run-dialog"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/30 flex items-end sm:items-center justify-start sm:justify-center p-4"
      style={{ zIndex: Z_LAYERS.flyout + 15 }}
      onPointerDown={() => setOpen(false)}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[420px] max-w-[95vw] max-h-[85dvh] overflow-y-auto text-xs select-none ${containerClass}`}
      >
        <div
          className="flex items-center justify-between px-3 py-1.5 font-semibold text-white"
          style={{
            background: isClassic
              ? '#000080'
              : isXP
                ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
                : isAero
                  ? 'linear-gradient(90deg, rgba(30,136,229,0.8), rgba(14,116,144,0.85))'
                  : 'rgba(255,255,255,0.06)',
          }}
        >
          <span>{isFa ? 'اجرای دستور (Run)' : 'Run'}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-5 h-5 flex items-center justify-center bg-red-600/85 hover:bg-red-600 text-white cursor-pointer rounded-xs"
          >
            ×
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            execute(value);
          }}
          className="p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            {/* Classic Run Window-Motion Icon SVG */}
            <svg width="34" height="34" viewBox="0 0 36 36" className="shrink-0" aria-hidden="true">
              <rect x="7" y="7" width="24" height="19" rx="2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.5" />
              <rect x="7" y="7" width="24" height="5" fill="#0284C7" />
              <line x1="1" y1="14" x2="5" y2="14" stroke="#38BDF8" strokeWidth="2" />
              <line x1="2" y1="19" x2="5" y2="19" stroke="#38BDF8" strokeWidth="2" />
              <line x1="1" y1="24" x2="5" y2="24" stroke="#38BDF8" strokeWidth="2" />
            </svg>
            <p className="leading-snug opacity-90">
              {isFa
                ? 'نام یک برنامه، پوشه یا دستور سیستمی (مانند winver، dxdiag، taskmgr، bsod) را وارد کنید:'
                : 'Type the name of a program, folder, or command (winver, dxdiag, taskmgr, bsod) and Windows will open it.'}
            </p>
          </div>

          <div className="flex items-center gap-2 relative">
            <label htmlFor="era-run-input" className="font-semibold shrink-0">
              {isFa ? 'اجرا:' : 'Open:'}
            </label>
            <div className="flex-1 flex items-center relative">
              <input
                id="era-run-input"
                list="era-run-suggestions"
                autoFocus
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setSelectedNodeId(null);
                }}
                dir="ltr"
                className={`flex-1 px-2.5 py-1.5 rounded-s border outline-none select-text ${
                  isClassic || isXP
                    ? 'bg-white text-black border-neutral-500'
                    : 'bg-white/10 text-white border-white/25 focus:border-sky-400'
                }`}
              />
              <button
                type="button"
                data-testid="run-mru-dropdown-btn"
                title={isFa ? 'تاریخچه دستورات (MRU)' : 'Command history (MRU)'}
                onClick={() => setMruOpen((v) => !v)}
                className={`px-2 py-1.5 rounded-e border border-s-0 cursor-pointer ${
                  isClassic || isXP
                    ? 'bg-[#E1E1E1] text-black border-neutral-500 hover:bg-neutral-200'
                    : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                }`}
              >
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M2.5 4.2L6 7.8l3.5-3.6" />
                </svg>
              </button>
              {mruOpen && (
                <div
                  data-testid="run-mru-list"
                  dir="ltr"
                  className={`absolute top-full left-0 right-0 mt-1 max-h-40 overflow-y-auto border shadow-xl z-20 ${
                    isClassic || isXP ? 'bg-white text-black border-neutral-500' : 'bg-[#1F242D] text-white border-white/20 rounded-md'
                  }`}
                >
                  {suggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setValue(item);
                        setSelectedNodeId(null);
                        setMruOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1 text-[11px] font-mono hover:bg-sky-600 hover:text-white cursor-pointer"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <datalist id="era-run-suggestions">
              {suggestions.map((cmd) => (
                <option key={cmd} value={cmd} />
              ))}
            </datalist>
          </div>

          {/* Quick clickable command pills */}
          <div className="flex flex-wrap gap-1" dir="ltr">
            {['winver', 'dxdiag', 'taskmgr', 'bsod', 'defrag', 'winamp'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  setValue(cmd);
                  execute(cmd);
                }}
                className="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/35 text-[10px] font-mono cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded bg-red-600/15 border border-red-500/50 text-red-600 dark:text-red-300 flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0 mt-0.5" aria-hidden="true">
                <circle cx="8" cy="8" r="6.5" />
                <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="submit"
              className="min-w-[74px] px-3.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
            >
              {isFa ? 'تأیید (OK)' : 'OK'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-w-[74px] px-3 py-1 rounded bg-black/15 hover:bg-black/25 cursor-pointer"
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
            <button
              type="button"
              data-testid="run-browse-btn"
              onClick={() => setBrowseOpen(true)}
              className="min-w-[74px] px-3 py-1 rounded bg-black/15 hover:bg-black/25 border border-current/15 cursor-pointer"
            >
              {isFa ? 'مرور...' : 'Browse...'}
            </button>
          </div>
        </form>
      </div>
      <VfsFileDialog
        open={browseOpen}
        mode="open"
        era={era}
        isFa={isFa}
        filter="all"
        onCancel={() => setBrowseOpen(false)}
        onConfirm={({ nodeId, fileName }) => {
          setBrowseOpen(false);
          if (nodeId) {
            setSelectedNodeId(nodeId);
            setValue(getVfsPath(nodeId, era));
          } else {
            setValue(fileName);
          }
        }}
      />
    </div>
  );
};
