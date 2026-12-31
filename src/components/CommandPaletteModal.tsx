/**
 * Phase 6A-1: Exhibition Global `Ctrl + K` Spotlight Command Palette
 * - Portaled to `document.body` at `zIndex: 14800` (above ChronoDock & Context Menus, below UAC).
 * - Era-adaptive visual material (sharp 0px Metro in Win 8/8.1, Aero Glass in Vista/7,
 *   Fluent 2 Mica in Win 11, crisp beveled retro in 1.0/3.1/95/98).
 * - Instant bilingual FA/EN fuzzy search across 84+ live items, 6 filter tabs,
 *   persisted Recent Commands (`localStorage`), full keyboard nav (`Up/Down/Tab/Enter/Esc`),
 *   and curated `Surprise Me!` teleport.
 * - Zero Unicode emojis, zero raw URLs.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  COMMAND_CATALOG,
  COMMAND_CATEGORIES,
  type CommandCategory,
  type CommandIconKey,
  type CommandItem,
  searchCommands,
} from '../data/commandCatalog';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { useSystemSettings } from '../system/systemSettingsStore';
import { toggleClipboardHistory } from '../system/clipboardStore';
import { requestUacElevation } from '../system/uacStore';
import { openArchiveStudio } from '../apps/ArchiveStudioApp';
import { openCalendar1985 } from '../apps/Calendar1985App';
import { openCardfile } from '../apps/CardfileApp';
import { openCharMap } from '../apps/CharMapApp';
import { openDialUpNetworking } from '../apps/DialUpNetworkingApp';
import { openDxDiag, openMsInfo32 } from '../apps/DxDiagAndSysInfoApp';
import { openEraGuidedTour } from '../apps/EraGuidedTourApp';
import { openEventViewer } from '../apps/EventViewerApp';
import { openFindFiles } from '../apps/FindFilesApp';
import { openGamesExplorer } from '../apps/GamesExplorerApp';
import { openMacroRecorder } from '../apps/MacroRecorderApp';
import { openMediaCenter } from '../apps/MediaCenterApp';
import { openMagnifier, openMobilityCenter } from '../apps/MobilityCenterApp';
import { openMovieMaker } from '../apps/MovieMakerApp';
import { openMsConfig } from '../apps/MsConfigApp';
import { openOnScreenKeyboard } from '../apps/OnScreenKeyboardApp';
import { openMailClient } from '../apps/OutlookExpressMailApp';
import { openPrintersFolder } from '../apps/PrintersFolderApp';
import { openQuestsPassport } from '../apps/QuestsPassportApp';
import { openRetroClock } from '../apps/RetroClockApp';
import { openRetroMessenger } from '../apps/RetroMessengerApp';
import { openScanDisk } from '../apps/ScanDiskApp';
import { openSnippingTool } from '../apps/SnippingToolApp';
import { openSoundRecorder } from '../apps/SoundRecorderApp';
import { openSpooler } from '../apps/SpoolerApp';
import { openSysEdit } from '../apps/SysEditApp';
import { openPhotoGallery } from '../apps/VistaPhotoGalleryApp';
import { openWordPad } from '../apps/WordPadApp';
import { openXpCascadeSandbox } from '../apps/XpCascadeSandboxApp';
import { openChessTitans } from '../apps/games/ChessTitansApp';
import { openHearts } from '../apps/games/HeartsApp';
import { openHoverGame } from '../apps/games/HoverGameApp';
import { openInkBall } from '../apps/games/InkBallApp';
import { openMahjongTitans } from '../apps/games/MahjongTitansApp';
import { openPurblePlace } from '../apps/games/PurblePlaceApp';
import { openReversi } from '../apps/games/ReversiApp';
import { openSkiFree } from '../apps/games/SkiFreeApp';
import { openFreeCell, openSolitaire, openSpiderSolitaire } from '../apps/games/SolitaireApp';
import { openSpacePinball } from '../apps/games/SpacePinballApp';
import { openTinker } from '../apps/games/TinkerApp';
import { openStickyNotesManager } from '../system/stickyNotesStore';
import { AppSpecificIcon } from './AppSpecificIcons';
import { getChronoDockTheme } from './chronoDockThemes';
import { EraWindowsLogo } from './EraWindowsLogos';
import { useRealismStore } from './realismStore';
import { openRetroEasterEgg } from './RetroEasterEggModal';
import { openSoundSchemeStudio } from './SoundSchemeStudioModal';
import { openDreamScenePicker } from './VistaDreamSceneLayer';
import { openWelcomeGuide } from './WelcomeOverlay';
import { openWin31ProgramManager } from './Win31ProgramManager';
import { toggleWin11Copilot } from './Win11CopilotPanel';
import { openWinXPowerMenu } from './WinXPowerMenu';

export const COMMAND_PALETTE_OPEN_EVENT = 'wes:toggle-command-palette';
const RECENT_KEY = 'win_sim_recent_cmds_v1';

export function openCommandPalette(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(COMMAND_PALETTE_OPEN_EVENT, { detail: { mode: 'toggle' } }));
}

export interface CommandPaletteModalProps {
  win9xEdition: '95' | '98';
  onChangeWin9xEdition: (ed: '95' | '98') => void;
  win8Edition: '8' | '8.1';
  onChangeWin8Edition: (ed: '8' | '8.1') => void;
  onLaunchWebSite: (url: string, targetEra: EraId) => void;
  onOpenCollectorStudio: (targetEra: EraId) => void;
  onOpenAbout: () => void;
}

function loadRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentIds(ids: string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, 5)));
  } catch {
    /* ignore */
  }
}

const CategoryIcon: React.FC<{ iconKey: CommandIconKey }> = ({ iconKey }) => {
  const base = {
    width: 15,
    height: 15,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'shrink-0',
  };
  switch (iconKey) {
    case 'era':
      return (
        <svg {...base}>
          <rect x="2" y="2.5" width="5" height="5" />
          <rect x="9" y="2.5" width="5" height="5" />
          <rect x="2" y="9.5" width="5" height="5" />
          <rect x="9" y="9.5" width="5" height="5" />
        </svg>
      );
    case 'game':
      return (
        <svg {...base}>
          <rect x="2" y="4.5" width="12" height="7" rx="2.5" />
          <path d="M5.5 6.5v3M4 8h3M10.5 7.5h.01M12 8.5h.01" />
        </svg>
      );
    case 'web':
      return (
        <svg {...base}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M2.5 8h11M8 2.5a7.5 7.5 0 0 1 0 11M8 2.5a7.5 7.5 0 0 0 0 11" />
        </svg>
      );
    case 'media':
      return (
        <svg {...base}>
          <polygon points="5,3.5 13,8 5,12.5" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...base}>
          <path d="M3 4.5L6.5 8 3 11.5M8 11.5h5" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...base}>
          <rect x="2" y="3.5" width="12" height="9" rx="1" />
          <path d="M2.5 4.5L8 8.8l5.5-4.3" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...base}>
          <path d="M8 2l5 2v4c0 3.2-2.2 5.4-5 6.2C5.2 13.4 3 11.2 3 8V4l5-2Z" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...base}>
          <path d="M3 6h2.5L9 3v10L5.5 10H3V6ZM11.5 5.5a3.5 3.5 0 0 1 0 5" />
        </svg>
      );
    case 'photo':
      return (
        <svg {...base}>
          <rect x="2" y="3" width="12" height="10" rx="1.2" />
          <circle cx="5.5" cy="6.2" r="1.1" />
          <path d="M3 11l3-3 2.5 2.5L10.5 8 13 11" />
        </svg>
      );
    case 'egg':
    case 'spark':
      return (
        <svg {...base}>
          <path d="M8 2l1.6 3.9L13.5 7.5 9.6 9.1 8 13 6.4 9.1 2.5 7.5l3.9-1.6L8 2Z" />
        </svg>
      );
    default:
      return (
        <svg {...base}>
          <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
          <path d="M5.5 6.5h5M5.5 9.5h3.5" />
        </svg>
      );
  }
};

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  win9xEdition,
  onChangeWin9xEdition,
  win8Edition,
  onChangeWin8Edition,
  onLaunchWebSite,
  onOpenCollectorStudio,
  onOpenAbout,
}) => {
  void win8Edition;
  const era = useSystem((s) => s.era);
  const switchEra = useSystem((s) => s.switchEra);
  const triggerBSOD = useSystem((s) => s.triggerBSOD);
  const triggerDegauss = useSystem((s) => s.triggerDegauss);
  const toggleFlip3D = useSystem((s) => s.toggleFlip3D);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [xpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const { settings: sysSettings, update: updateSysSettings } = useSystemSettings();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | CommandCategory>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentIds());

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const actionTimerRef = useRef<number | null>(null);

  const theme = getChronoDockTheme(era, {
    win9xEdition,
    xpVariant,
    darkMode: darkMode === 1,
  });
  const isSharpMetro = era === '8';

  const results = useMemo(() => searchCommands(query, category), [query, category]);
  const recentItems = useMemo(
    () =>
      recentIds
        .map((id) => COMMAND_CATALOG.find((c) => c.id === id))
        .filter((c): c is CommandItem => Boolean(c)),
    [recentIds],
  );

  useEffect(() => () => {
    if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
  }, []);

  useEffect(() => {
    const onToggle = (e: Event) => {
      const mode = (e as CustomEvent<{ mode?: 'open' | 'close' | 'toggle' }>).detail?.mode ?? 'toggle';
      setOpen((prev) => {
        const next = mode === 'open' ? true : mode === 'close' ? false : !prev;
        if (next) {
          setQuery('');
          setCategory('all');
          setActiveIdx(0);
        }
        return next;
      });
    };
    window.addEventListener(COMMAND_PALETTE_OPEN_EVENT, onToggle);
    return () => window.removeEventListener(COMMAND_PALETTE_OPEN_EVENT, onToggle);
  }, []);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, category]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-cmd-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  const executeItem = useCallback(
    (item: CommandItem) => {
      const nextRecent = [item.id, ...recentIds.filter((x) => x !== item.id)].slice(0, 5);
      setRecentIds(nextRecent);
      saveRecentIds(nextRecent);
      setOpen(false);

      const act = item.action;
      if (act.kind === 'switch-era') {
        if (act.edition9x) onChangeWin9xEdition(act.edition9x);
        if (act.edition8) onChangeWin8Edition(act.edition8);
        switchEra(act.era);
        return;
      }

      if (act.kind === 'web-site') {
        onLaunchWebSite(act.url, act.era);
        return;
      }

      const runInner = () => {
        if (act.kind === 'wm-app') {
          useWindowManager.getState().open(act.appId, act.payload);
          return;
        }
        if (act.kind === 'realism') {
          const r = useRealismStore.getState();
          switch (act.target) {
            case 'bios': r.setBiosOpen(true); break;
            case 'setup': r.setSetupWizardTarget(useSystem.getState().era); break;
            case 'run': r.setRunOpen(true); break;
            case 'taskmgr': r.setTaskMgrOpen(true); break;
            case 'winver': r.setWinverOpen(true); break;
            case 'shortcuts': r.setShortcutsOpen(true); break;
            case 'mouse': r.setMousePropsOpen(true); break;
            case 'profile': r.setProfileOpen(true); break;
            case 'floppy': r.setFloppyModalOpen(true); break;
            case 'lock': r.setLockOpen(true); break;
            case 'screensaver': r.openScreensaver(); break;
            case 'personalize': r.setPersonalizeOpen(true); break;
            case 'achievements': r.setAchievementsOpen(true); break;
          }
          return;
        }
        if (act.kind === 'system') {
          switch (act.target) {
            case 'bsod': triggerBSOD(); break;
            case 'flip3d': toggleFlip3D(); break;
            case 'degauss':
              useRealismStore.getState().setBezelEnabled(true);
              triggerDegauss();
              break;
            case 'shutdown': setShutDownOpen(true); break;
          }
          return;
        }
        if (act.kind === 'helper') {
          switch (act.key) {
            case 'tinker': openTinker(); break;
            case 'hearts': openHearts(); break;
            case 'chesstitans': openChessTitans(); break;
            case 'purbleplace': openPurblePlace(); break;
            case 'inkball': openInkBall(); break;
            case 'mahjong': openMahjongTitans(); break;
            case 'hover': openHoverGame(); break;
            case 'pinball': openSpacePinball(); break;
            case 'solitaire': openSolitaire(); break;
            case 'spider': openSpiderSolitaire(); break;
            case 'freecell': openFreeCell(); break;
            case 'reversi': openReversi(); break;
            case 'skifree': openSkiFree(); break;
            case 'gamesexplorer': openGamesExplorer(); break;
            case 'mail-oe': openMailClient('oe'); break;
            case 'mail-winmail': openMailClient('winmail'); break;
            case 'photogallery': openPhotoGallery(); break;
            case 'mobility': openMobilityCenter(); break;
            case 'magnifier': openMagnifier(); break;
            case 'moviemaker': openMovieMaker(); break;
            case 'soundrecorder': openSoundRecorder(); break;
            case 'soundstudio': openSoundSchemeStudio(); break;
            case 'mediacenter': openMediaCenter(); break;
            case 'dreamscene': openDreamScenePicker(); break;
            case 'wordpad': openWordPad(); break;
            case 'charmap': openCharMap(); break;
            case 'archive': openArchiveStudio(); break;
            case 'messenger-icq': openRetroMessenger('icq'); break;
            case 'messenger-yahoo': openRetroMessenger('yahoo'); break;
            case 'messenger-msn': openRetroMessenger('msn'); break;
            case 'messenger-skype': openRetroMessenger('skype'); break;
            case 'messenger-teams': openRetroMessenger('teams'); break;
            case 'dxdiag': openDxDiag(); break;
            case 'msinfo32': openMsInfo32(); break;
            case 'msconfig': openMsConfig(); break;
            case 'eventvwr': openEventViewer(); break;
            case 'snippingtool': openSnippingTool(); break;
            case 'clipboard': toggleClipboardHistory(); break;
            case 'osk': openOnScreenKeyboard(); break;
            case 'calendar': openCalendar1985(); break;
            case 'cardfile': openCardfile(); break;
            case 'sysedit': openSysEdit(); break;
            case 'spooler': openSpooler('spooler'); break;
            case 'recorder': openMacroRecorder(); break;
            case 'clock': openRetroClock(); break;
            case 'progman': openWin31ProgramManager(); break;
            case 'dialup': openDialUpNetworking(); break;
            case 'printers': openPrintersFolder(); break;
            case 'findfiles': openFindFiles(); break;
            case 'scandisk': openScanDisk(); break;
            case 'winx': openWinXPowerMenu({ toggle: false }); break;
            case 'copilot': toggleWin11Copilot(); break;
            case 'stickynotes': openStickyNotesManager(); break;
            case 'quests': openQuestsPassport(); break;
            case 'collector': onOpenCollectorStudio(useSystem.getState().era); break;
            case 'about': onOpenAbout(); break;
            case 'welcome': openWelcomeGuide(); break;
            case 'guide': useRealismStore.getState().setGuideOpen(true); break;
            case 'tour': openEraGuidedTour(); break;
            case 'cascade': openXpCascadeSandbox(); break;
            case 'uac':
              requestUacElevation({
                appName: 'Windows Museum Administrative Console',
                publisher: 'Microsoft Windows Museum',
                verified: true,
                commandLine: 'mmc.exe /museum',
                forcePrompt: true,
                onAllow: () => {},
              });
              break;
            case 'egg-win1': openRetroEasterEgg('win1-egg'); break;
            case 'egg-win31': openRetroEasterEgg('win31-egg'); break;
            case 'egg-credits95': openRetroEasterEgg('credits95'); break;
            case 'egg-bear': openRetroEasterEgg('bear'); break;
            case 'scr-bubbles':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'bubbles' } }));
              break;
            case 'scr-maze3d':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'maze3d' } }));
              break;
            case 'scr-text3d':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'text3d' } }));
              break;
            case 'scr-ribbons':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'ribbons' } }));
              break;
            case 'scr-flowerbox':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'flowerbox' } }));
              break;
            case 'scr-pipes':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'pipes' } }));
              break;
            case 'scr-starfield':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'starfield' } }));
              break;
            case 'scr-mystify':
              window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'mystify' } }));
              break;
            case 'hotdog':
              switchEra('3.1');
              updateSysSettings({ win31ColorScheme: 'hotdog' });
              break;
          }
        }
      };

      if (item.targetEra && item.targetEra !== era) {
        switchEra(item.targetEra);
        actionTimerRef.current = window.setTimeout(runInner, 90);
      } else {
        runInner();
      }
    },
    [
      era,
      recentIds,
      onChangeWin9xEdition,
      onChangeWin8Edition,
      onLaunchWebSite,
      onOpenCollectorStudio,
      onOpenAbout,
      switchEra,
      triggerBSOD,
      triggerDegauss,
      toggleFlip3D,
      setShutDownOpen,
      updateSysSettings,
    ],
  );

  const handleSurprise = () => {
    const pool = COMMAND_CATALOG.filter((c) => c.surprise);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? COMMAND_CATALOG[0];
    if (pick) executeItem(pick);
  };

  if (!open) return null;

  const modalRadius = isSharpMetro ? 'rounded-none' : theme.shellRadiusClass;
  const chipRadius = isSharpMetro ? 'rounded-none' : 'rounded-lg';
  const activeItem = results[activeIdx] ?? null;

  const renderMedallion = (item: CommandItem, size: 'md' | 'sm' = 'md', isActive = false) => {
    const accent = item.accentHex ?? theme.accentHex;
    const dim = size === 'md' ? 30 : 26;
    const iconPx = size === 'md' ? 18 : 15;
    return (
      <span
        className={`flex items-center justify-center border shrink-0 transition-all ${chipRadius}`}
        style={{
          width: dim,
          height: dim,
          background: isActive
            ? `linear-gradient(145deg, ${accent}52, rgba(8, 15, 28, 0.85))`
            : `linear-gradient(145deg, ${accent}2B, rgba(8, 15, 28, 0.72))`,
          borderColor: isActive ? `${accent}CC` : `${accent}52`,
          boxShadow: isActive
            ? `inset 0 1px 0 rgba(255,255,255,0.34), 0 0 12px ${accent}55`
            : 'inset 0 1px 0 rgba(255,255,255,0.16)',
          color: isActive ? '#FFFFFF' : accent,
        }}
      >
        {item.action.kind === 'switch-era' ? (
          <EraWindowsLogo era={item.action.era} size={iconPx} />
        ) : item.appIcon ? (
          <AppSpecificIcon id={item.appIcon} size={iconPx + 1} era={era} />
        ) : (
          <CategoryIcon iconKey={item.iconKey} />
        )}
      </span>
    );
  };

  const categoryLabel = (cat: CommandCategory) => {
    const found = COMMAND_CATEGORIES.find((c) => c.id === cat);
    return found ? (isFa ? found.labelFa : found.labelEn) : cat;
  };

  const content = (
    <div
      data-testid="command-palette-backdrop"
      className="fixed inset-0 flex items-start justify-center pt-[9vh] px-3 bg-black/60 backdrop-blur-xs"
      style={{ zIndex: 14800 }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIdx((i) => Math.min(Math.max(0, results.length - 1), i + 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIdx((i) => Math.max(0, i - 1));
        } else if (e.key === 'Tab') {
          e.preventDefault();
          const curIdx = COMMAND_CATEGORIES.findIndex((c) => c.id === category);
          const next = COMMAND_CATEGORIES[(curIdx + 1) % COMMAND_CATEGORIES.length];
          setCategory(next.id);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = results[activeIdx];
          if (chosen) executeItem(chosen);
        }
      }}
    >
      <div
        data-testid="command-palette-modal"
        dir={isFa ? 'rtl' : 'ltr'}
        className={`relative w-[700px] max-w-[96vw] max-h-[80dvh] flex flex-col overflow-hidden text-slate-100 border backdrop-blur-2xl ${modalRadius}`}
        style={{
          background: `${theme.topSheenCss !== 'none' ? `${theme.topSheenCss}, ` : ''}linear-gradient(180deg, rgba(12,20,36,0.96), rgba(6,10,20,0.96))`,
          borderColor: theme.shellBorder,
          boxShadow: `0 30px 90px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.06), 0 0 42px ${theme.accentHex}22`,
        }}
      >
        {/* 2px Era-Colored Top Specular Accent Beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] z-20"
          style={{
            background: isSharpMetro
              ? '#00ADEF'
              : `linear-gradient(90deg, transparent 4%, ${theme.accentHex} 28%, rgba(255,255,255,0.92) 50%, ${theme.accentHex} 72%, transparent 96%)`,
            boxShadow: `0 0 14px ${theme.accentHex}`,
          }}
        />

        {/* Search Input Header */}
        <div className="px-4 py-3 border-b border-white/12 flex items-center gap-3 bg-white/[0.02]">
          <span
            className={`w-8 h-8 flex items-center justify-center border shrink-0 ${chipRadius}`}
            style={{
              background: `linear-gradient(145deg, ${theme.accentHex}2E, rgba(0,0,0,0.35))`,
              borderColor: `${theme.accentHex}66`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 12px ${theme.accentHex}28`,
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke={theme.accentHex}
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </span>
          <input
            ref={inputRef}
            data-testid="command-palette-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isFa
                ? 'جستجو در ۹ نسل ویندوز، ۱۶ بازی، ۱۴ وب‌سایت، ابزارها و رازها... (مثلاً tinker، شطرنج، volcano)'
                : 'Search 9 eras, 16 games, 14 sites, tools & Easter eggs... (e.g. tinker, volcano, youtube)'
            }
            className="flex-1 min-w-0 bg-transparent outline-none text-sm text-white placeholder:text-slate-400"
          />
          <span
            className={`px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${chipRadius}`}
            style={{
              color: theme.accentHex,
              borderColor: `${theme.accentHex}55`,
              background: `${theme.accentHex}18`,
            }}
          >
            {results.length}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`px-2 py-1 text-[10.5px] font-mono bg-white/10 hover:bg-white/20 border border-white/18 cursor-pointer shrink-0 ${chipRadius}`}
          >
            ESC
          </button>
        </div>

        {/* 6+1 Category Filter Pills */}
        <div className="px-3 py-2 border-b border-white/10 flex flex-wrap items-center gap-1.5 bg-black/25">
          {COMMAND_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`cmd-cat-${cat.id}`}
                onClick={() => setCategory(cat.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold border cursor-pointer transition-all ${chipRadius}`}
                style={{
                  background: active
                    ? `linear-gradient(135deg, ${theme.accentHex}, ${theme.accentHex}CC)`
                    : 'rgba(255,255,255,0.05)',
                  color: active ? '#04101C' : '#E2E8F0',
                  borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.12)',
                  boxShadow: active ? `0 0 12px ${theme.accentHex}44, inset 0 1px 0 rgba(255,255,255,0.5)` : undefined,
                }}
              >
                {isFa ? cat.labelFa : cat.labelEn}
              </button>
            );
          })}
        </div>

        {/* Recent Commands Row (shown when search empty) */}
        {!query.trim() && recentItems.length > 0 && category === 'all' && (
          <div className="px-3 py-2 border-b border-white/10 flex flex-wrap items-center gap-1.5 bg-white/[0.025]">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold me-1">
              {isFa ? 'اخیر:' : 'Recent:'}
            </span>
            {recentItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => executeItem(it)}
                className={`px-2 py-0.5 text-[10.5px] bg-white/[0.07] hover:bg-white/[0.16] border border-white/14 cursor-pointer flex items-center gap-1.5 transition-colors ${chipRadius}`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: it.accentHex ?? theme.accentHex }}
                />
                <span>{isFa ? it.titleFa : it.titleEn}</span>
              </button>
            ))}
          </div>
        )}

        {/* Scrollable Results List */}
        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              {isFa ? 'موردی یافت نشد. عبارت دیگری جستجو کنید.' : 'No museum items matched your query.'}
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === activeIdx;
              const accent = item.accentHex ?? theme.accentHex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-cmd-idx={idx}
                  data-testid={`cmd-item-${item.id}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => executeItem(item)}
                  className={`w-full px-3 py-2 flex items-center justify-between gap-3 text-start border cursor-pointer transition-all ${
                    sysSettings.reducedMotion ? '' : 'duration-150'
                  } ${chipRadius}`}
                  style={{
                    background: active
                      ? `linear-gradient(${isFa ? '270deg' : '90deg'}, ${accent}24, rgba(255,255,255,0.08) 55%, rgba(255,255,255,0.04))`
                      : 'transparent',
                    borderColor: active ? `${accent}AA` : 'transparent',
                    boxShadow: active ? `inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 16px rgba(0,0,0,0.32)` : undefined,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {renderMedallion(item, 'md', active)}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white leading-snug">
                        {isFa ? item.titleFa : item.titleEn}
                      </div>
                      <div className="text-[11px] text-slate-300/80 leading-snug">
                        {isFa ? item.subtitleFa : item.subtitleEn}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-1.5 py-0.5 text-[9.5px] font-mono font-semibold border ${chipRadius}`}
                      style={{
                        color: active ? '#FFFFFF' : accent,
                        borderColor: active ? `${accent}AA` : `${accent}44`,
                        background: `${accent}18`,
                      }}
                    >
                      {item.eraTag}
                    </span>
                    {active && (
                      <kbd className={`px-1.5 py-0.5 text-[9.5px] font-mono border border-sky-300/40 bg-sky-500/20 text-sky-200 ${chipRadius}`}>
                        Enter
                      </kbd>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active-Item Preview Strip */}
        {activeItem && (
          <div className="px-3.5 py-2 border-t border-white/10 bg-white/[0.03] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {renderMedallion(activeItem, 'sm', true)}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-white truncate">
                    {isFa ? activeItem.titleFa : activeItem.titleEn}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 text-[9px] font-mono font-semibold border ${chipRadius}`}
                    style={{
                      color: activeItem.accentHex ?? theme.accentHex,
                      borderColor: `${activeItem.accentHex ?? theme.accentHex}55`,
                      background: `${activeItem.accentHex ?? theme.accentHex}16`,
                    }}
                  >
                    {categoryLabel(activeItem.category)}
                  </span>
                </div>
                <div className="text-[10px] text-slate-300/80 truncate">
                  {isFa ? activeItem.subtitleFa : activeItem.subtitleEn}
                </div>
              </div>
            </div>
            <span className={`px-2 py-0.5 text-[9.5px] font-mono text-slate-200 border border-white/15 bg-black/35 shrink-0 ${chipRadius}`}>
              {isFa ? 'اجرا با Enter' : 'Press Enter'}
            </span>
          </div>
        )}

        {/* Footer with Crisp Keycap Legend & Surprise Me! */}
        <div className="px-3.5 py-2 border-t border-white/12 bg-black/35 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 font-mono text-[9.5px] bg-white/10 border border-white/20 text-slate-100 ${chipRadius}`}>↑↓</kbd>
              <span>{isFa ? 'انتخاب' : 'Navigate'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 font-mono text-[9.5px] bg-white/10 border border-white/20 text-slate-100 ${chipRadius}`}>Tab</kbd>
              <span>{isFa ? 'دسته' : 'Category'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 font-mono text-[9.5px] bg-white/10 border border-white/20 text-slate-100 ${chipRadius}`}>Enter</kbd>
              <span>{isFa ? 'اجرا' : 'Launch'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 font-mono text-[9.5px] bg-white/10 border border-white/20 text-slate-100 ${chipRadius}`}>Esc</kbd>
              <span>{isFa ? 'بستن' : 'Close'}</span>
            </span>
          </div>
          <button
            type="button"
            data-testid="command-palette-surprise-btn"
            onClick={handleSurprise}
            className={`px-3 py-1 font-bold border cursor-pointer transition-transform ${
              sysSettings.reducedMotion ? '' : 'hover:scale-[1.03]'
            } flex items-center gap-1.5 ${chipRadius}`}
            style={{
              background: 'linear-gradient(135deg, #FBBF24, #D97706)',
              color: '#0B1220',
              borderColor: '#FEF08A',
              boxShadow: '0 0 16px rgba(245,158,11,0.35), inset 0 1px 0 rgba(255,255,255,0.6)',
            }}
          >
            <CategoryIcon iconKey="spark" />
            <span>{isFa ? 'غافلگیرم کن!' : 'Surprise Me!'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
