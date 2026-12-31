import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from '../audio/soundEngine';
import { ShellContextMenu } from '../components/ShellContextMenu';
import { useRealismStore } from '../components/realismStore';
import { EraAvatarSvg, useUserProfile } from '../data/eraAvatars';
import { EraIcon, type EraIconKind } from '../eras/icons';
import { AppSpecificIcon } from '../components/AppSpecificIcons';
import { openFindFiles } from '../apps/FindFilesApp';
import { openGamesExplorer } from '../apps/GamesExplorerApp';
import { openVistaWelcomeCenter, openWin7GettingStarted } from '../apps/EraWelcomeHubApp';
import { openXpAccountPictureModal } from '../components/XpAccountPictureModal';
import { openXpLogOffDialog } from '../components/EraPowerDialog';
import {
  getLauncherEntries,
  getRecentVFSFiles,
  openSystemFolder,
  type LauncherEntry,
  type ProgramsSubGroup,
  useSearchFilter,
} from '../eras/shellActions';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { openNode } from '../kernel/commands';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import type { AppId, EraId } from '../kernel/types';
import { VFS_IDS, useVFS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import {
  openFilePropertiesDialog,
  type ShellVerb,
  togglePinStart,
  togglePinTaskbar,
  useShellPins,
} from '../system/shellVerbRegistry';
import { VFS_WINDOWS_ID } from '../system/vfsStore';
import { EraFileIcon } from '../components/EraFileIcons';
import { useSystemSettings } from '../system/systemSettingsStore';
import { Win31ProgramManager } from '../components/Win31ProgramManager';
import { useViewport } from '../system/viewportEngine';

const WEATHER_SLIDES = [
  { city: 'Redmond, WA', cityFa: 'ردموند، آمریکا', temp: '20°C', cond: 'Partly Sunny', condFa: 'نیمه‌ابری', hiLo: '22° / 11°' },
  { city: 'Tehran, IR', cityFa: 'تهران، ایران', temp: '25°C', cond: 'Clear Skies', condFa: 'آفتابی و صاف', hiLo: '27° / 13°' },
  { city: 'Tokyo, JP', cityFa: 'توکیو، ژاپن', temp: '23°C', cond: 'Crisp Breeze', condFa: 'نسیم مطبوع', hiLo: '25° / 16°' },
];

const NOSTALGIA_FACTS = [
  {
    en: 'Win 95 shipped on 13 floppy disks (DMF) or 1 CD-ROM with Weezer’s Buddy Holly video!',
    fa: 'ویندوز ۹۵ روی ۱۳ فلاپی‌دیسک یا یک سی‌دی (به همراه موزیک‌ویدیو) عرضه شد!',
  },
  {
    en: 'Brian Eno composed the Windows 95 startup chime — famously on a Mac!',
    fa: 'برایان اینو آهنگ شروع ویندوز ۹۵ را در ۳.۲۵ ثانیه جادویی ساخت!',
  },
  {
    en: 'Windows XP Bliss is one of the most-viewed photographs in human history.',
    fa: 'تصویر تپه سبز XP (Bliss) یکی از دیده‌شده‌ترین عکس‌های تاریخ بشر است.',
  },
  {
    en: 'Windows 7 Aero Peek lets you glance straight through open windows to the desktop.',
    fa: 'قابلیت Aero Peek در ویندوز ۷ پنجره‌ها را مثل شیشه شفاف می‌کند تا دسکتاپ دیده شود!',
  },
];

const METRO_TILE_COLORS = ['#2D89EF', '#00ABA9', '#DA532C', '#00A300', '#603CBA', '#B91D47', '#008299', '#D24726'];

const CheckSvg: React.FC = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    <path d="M2 6.5l2.8 2.8L10 3" />
  </svg>
);

const KeyGlyphSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <circle cx="5.5" cy="8" r="2.8" />
    <path d="M8.3 8H14M12 8v2.2M14 8v1.8" />
  </svg>
);

const PowerGlyphSvg: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <path d="M8 2.2v5.5" />
    <path d="M4.5 4.8a5 5 0 1 0 7 0" />
  </svg>
);

const SunGlyphSvg: React.FC = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="opacity-90">
    <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.25" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6" />
  </svg>
);

type FolderTreeKey = 'accessories' | 'games' | 'entertainment' | 'system';

const FOLDER_TREE_META: Array<{ key: FolderTreeKey; labelEn: string; labelFa: string }> = [
  { key: 'accessories', labelEn: 'Accessories', labelFa: 'لوازم جانبی' },
  { key: 'games', labelEn: 'Games', labelFa: 'بازی‌ها' },
  { key: 'entertainment', labelEn: 'Entertainment', labelFa: 'سرگرمی و چندرسانه‌ای' },
  { key: 'system', labelEn: 'System Tools', labelFa: 'ابزارهای سیستم' },
];

function classifyStartEntry(entry: LauncherEntry): FolderTreeKey | 'top' {
  const low = entry.label.toLowerCase();
  const id = entry.id.toLowerCase();
  if (
    entry.category === 'games' ||
    id.includes('pinball') ||
    id.includes('solitaire') ||
    id.includes('minesweeper') ||
    id.includes('chess') ||
    id.includes('purble')
  ) {
    return 'games';
  }
  if (
    id.includes('winamp') ||
    id.includes('moviemaker') ||
    id.includes('mediaplayer') ||
    id.includes('mediacenter') ||
    id.includes('soundrecorder') ||
    low.includes('media player') ||
    low.includes('movie maker')
  ) {
    return 'entertainment';
  }
  if (
    entry.category === 'system' ||
    id.includes('defrag') ||
    id.includes('regedit') ||
    id.includes('taskmgr') ||
    id.includes('charmap') ||
    id.includes('cdburner') ||
    id.includes('archive')
  ) {
    return 'system';
  }
  if (
    entry.category === 'accessories' ||
    id.includes('notepad') ||
    id.includes('paint') ||
    id.includes('calculator') ||
    id.includes('wordpad') ||
    id.includes('snipping') ||
    id.includes('stickynotes') ||
    id.includes('terminal')
  ) {
    return 'accessories';
  }
  return 'top';
}

interface EraStartMenuProps {
  era: EraId;
  onOpenCharmsSearch?: () => void;
}

export const EraStartMenu: React.FC<EraStartMenuProps> = ({ era, onOpenCharmsSearch }) => {
  const { isCompactViewport } = useViewport();
  const { settings: sysSettings } = useSystemSettings();
  const startOpen = useSystem((s) => s.startOpen);
  const dockVisible = useSystem((s) => s.dockVisible);
  const setStartOpen = useSystem((s) => s.setStartOpen);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const toggleFlip3D = useSystem((s) => s.toggleFlip3D);
  const authenticBoot = useSystem((s) => s.authenticBoot);

  const open = useWindowManager((s) => s.open);
  const minimizeAll = useWindowManager((s) => s.minimizeAll);
  const nodes = useVFS((s) => s.nodes);

  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const userProfile = useUserProfile();
  const userName = userProfile.displayName;
  const userAvatarId = userProfile.eraAvatars[era];
  const accentColor = useRealismStore((s) => s.accentColor);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const setGadgetsVisible = useRealismStore((s) => s.setGadgetsVisible);
  const setProfileOpen = useRealismStore((s) => s.setProfileOpen);
  const setPersonalizeOpen = useRealismStore((s) => s.setPersonalizeOpen);
  const setLockOpen = useRealismStore((s) => s.setLockOpen);
  const setSearchCompanionOpen = useRealismStore((s) => s.setSearchCompanionOpen);

  const [xpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const [win10Variant] = useEraSetting('10', 'ThemeVariant', 'Dark');
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');
  const [showSeconds, setShowSeconds] = useSimSetting<number>('ShowClockSeconds', 0);
  const [, setShowGadgetsReg] = useSimSetting<number>('ShowGadgets', 1);

  const [flyout, setFlyout] = useState<'programs' | 'documents' | 'settings' | 'find' | null>(null);
  const [programsSubmenu, setProgramsSubmenu] = useState<ProgramsSubGroup | null>(null);
  const [allProgsOpen, setAllProgsOpen] = useState(false);
  const [xpProgFolder, setXpProgFolder] = useState<FolderTreeKey | null>(null);
  const [expandedAeroFolders, setExpandedAeroFolders] = useState<Partial<Record<FolderTreeKey, boolean>>>({});
  const [search, setSearch] = useState('');
  const [aeroHoverIcon, setAeroHoverIcon] = useState<EraIconKind | 'avatar'>('avatar');
  const [aeroPowerMenu, setAeroPowerMenu] = useState(false);
  const [win11AllApps, setWin11AllApps] = useState(false);
  const [win11PowerMenu, setWin11PowerMenu] = useState(false);
  const [win10PowerMenu, setWin10PowerMenu] = useState(false);
  const [win10RailExpanded, setWin10RailExpanded] = useState(false);
  const [win8AllApps, setWin8AllApps] = useState(false);
  const [win8Pattern, setWin8Pattern] = useState<string>(() => {
    try {
      return localStorage.getItem('win_sim_win8_pattern') || 'ribs';
    } catch {
      return 'ribs';
    }
  });
  const [win8Wallpaper] = useEraSetting('8', 'ActiveWallpaper', 'default');
  const [customWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const [startCtxMenu, setStartCtxMenu] = useState<{
    x: number;
    y: number;
    appId?: AppId;
    label: string;
    fileId?: string;
    parentId?: string;
    onLaunch: () => void;
  } | null>(null);
  const [weatherIdx, setWeatherIdx] = useState(0);
  const [factIdx, setFactIdx] = useState(0);
  const [progGroup, setProgGroup] = useState<'all' | 'main' | 'accessories' | 'games'>('all');
  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });

  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const onEditionChange = (ev: Event) => {
      const next = (ev as CustomEvent<'95' | '98'>).detail;
      if (next === '95' || next === '98') setWin9xEdition(next);
    };
    const onWin8Change = (ev: Event) => {
      const next = (ev as CustomEvent<'8' | '8.1'>).detail;
      if (next === '8' || next === '8.1') setWin8Edition(next);
    };
    window.addEventListener('wes:win9x-edition', onEditionChange);
    window.addEventListener('wes:win8-edition', onWin8Change);
    return () => {
      window.removeEventListener('wes:win9x-edition', onEditionChange);
      window.removeEventListener('wes:win8-edition', onWin8Change);
    };
  }, []);

  const [liveTick, setLiveTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setLiveTick((t) => t + 1), 4200);
    return () => window.clearInterval(id);
  }, []);

  const formatWin11Label = (label: string) => {
    const lower = label.toLowerCase();
    if (lower.includes('microsoft edge') || lower.includes('edge')) return 'Edge';
    if (lower.includes('windows terminal') || lower.includes('terminal')) return 'Terminal';
    if (lower.includes('media player')) return 'Media Player';
    if (lower.includes('registry')) return 'Registry';
    if (lower.includes('task manager')) return 'Task Manager';
    if (lower.includes('file explorer')) return 'Explorer';
    if (lower.includes('personaliz')) return 'Personalize';
    if (lower.includes('settings & control panel') || lower.includes('control panel') || lower === 'pc settings') return 'Settings';
    if (lower.includes('windows security')) return 'Security';
    if (lower.includes('snipping tool')) return 'Snipping';
    return label;
  };

  const { pinnedStartApps, pinnedTaskbarApps } = useShellPins();
  const rawEntries = getLauncherEntries(era, win9xEdition);
  const entries = useMemo(() => {
    const rank = (e: (typeof rawEntries)[number]) => {
      if (e.eraTier === 'featured') return -10;
      if (!e.appId) return e.eraTier === 'museum' ? 999 : 600;
      const idx = pinnedStartApps.indexOf(e.appId as never);
      return idx === -1 ? 500 : idx;
    };
    return [...rawEntries].sort((a, b) => rank(a) - rank(b));
  }, [rawEntries, pinnedStartApps]);
  const recentDocs = getRecentVFSFiles(nodes, 7);
  const filtered = useSearchFilter(search);

  useEffect(() => {
    setAllProgsOpen(false);
    setXpProgFolder(null);
    setExpandedAeroFolders({});
  }, [era, startOpen]);

  useEffect(() => {
    if (!startOpen) {
      setFlyout(null);
      setProgramsSubmenu(null);
      setAllProgsOpen(false);
      setXpProgFolder(null);
      setExpandedAeroFolders({});
      setAeroPowerMenu(false);
      setWin11PowerMenu(false);
      setWin10PowerMenu(false);
      setWin10RailExpanded(false);
      setWin8AllApps(false);
      setStartCtxMenu(null);
      setSearch('');
      setAeroHoverIcon('avatar');
    } else if (era === '8') {
      try {
        const cssPat = document.documentElement.style.getPropertyValue('--win8-start-pattern').trim();
        const storedPat = localStorage.getItem('win_sim_win8_pattern') || '';
        setWin8Pattern(cssPat || storedPat || 'ribs');
      } catch {
        setWin8Pattern('ribs');
      }
    }
  }, [startOpen, era]);

  useEffect(() => {
    if (era !== '8') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'win_sim_win8_pattern' && e.newValue) {
        setWin8Pattern(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [era]);

  useEffect(() => {
    if (!startOpen || era !== '8') return;
    const t = window.setInterval(() => {
      setWeatherIdx((i) => (i + 1) % WEATHER_SLIDES.length);
      setFactIdx((i) => (i + 1) % NOSTALGIA_FACTS.length);
    }, 3400);
    return () => window.clearInterval(t);
  }, [startOpen, era]);

  const alphaGroups = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.label.localeCompare(b.label));
    const map = new Map<string, typeof entries>();
    for (const item of sorted) {
      const letter = item.label.charAt(0).toUpperCase();
      const list = map.get(letter) ?? [];
      list.push(item);
      map.set(letter, list);
    }
    return Array.from(map.entries());
  }, [entries]);

  if (!startOpen) return null;

  const closeMenu = () => setStartOpen(false);

  const renderEntryIcon = (entry: LauncherEntry, size: number) => {
    const idLow = entry.id.toLowerCase();
    const labelLow = entry.label.toLowerCase();
    if (
      (era === '8' || era === '10' || era === '11') &&
      (idLow.includes('security') || idLow.includes('defender') || labelLow.includes('windows security'))
    ) {
      return <AppSpecificIcon id="winsecurity" era={era} size={size} className="shrink-0" />;
    }
    return entry.specificIcon ? (
      <AppSpecificIcon id={entry.specificIcon} era={era} size={size} className="shrink-0" />
    ) : (
      <EraIcon kind={entry.icon} size={size} className="shrink-0" />
    );
  };

  const launchApp = (appId: Parameters<typeof open>[0], props?: Record<string, unknown>) => {
    closeMenu();
    open(appId, props);
  };

  const handleLogOff = () => {
    closeMenu();
    try {
      soundEngine.unlock();
      soundEngine.playShutdownChime(era === '95' ? win9xEdition : era);
    } catch {
      /* ignore */
    }
    setLockOpen(true);
  };

  const handleRestartDirect = () => {
    closeMenu();
    try {
      soundEngine.unlock();
      soundEngine.playShutdownChime(era === '95' ? win9xEdition : era);
    } catch {
      /* ignore */
    }
    window.setTimeout(() => {
      if (authenticBoot) {
        useSystem.setState({ booting: era });
      } else {
        useWindowManager.setState({ windows: [], activeId: null });
        try {
          soundEngine.playStartupChime(era);
        } catch {
          /* ignore */
        }
      }
    }, 900);
  };

  const openStartItemMenu = (
    e: React.MouseEvent,
    info: { appId?: AppId; label: string; fileId?: string; parentId?: string; onLaunch: () => void },
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setStartCtxMenu({ x: e.clientX, y: e.clientY, ...info });
  };

  const triggerSleep = () => {
    closeMenu();
    window.dispatchEvent(new CustomEvent('wes:open-lock-screen', { detail: { mode: 'sleep' } }));
  };

  const startCtxVerbs = (): ShellVerb[] => {
    if (!startCtxMenu) return [];
    const isVistaPlus = era === 'vista' || era === '7' || era === '8' || era === '10' || era === '11';
    const appId = startCtxMenu.appId;
    const isPinStart = appId ? pinnedStartApps.includes(appId) : false;
    const isPinTask = appId ? pinnedTaskbarApps.includes(appId) : false;
    const verbs: ShellVerb[] = [
      { id: 'open', labelEn: 'Open', labelFa: 'باز کردن', bold: true, iconKind: 'open' },
    ];
    if (isVistaPlus && appId) {
      verbs.push({
        id: 'run-admin',
        labelEn: 'Run as administrator',
        labelFa: 'اجرا با دسترسی مدیر (Admin)',
        uacShield: true,
        iconKind: 'shield',
      });
    }
    if (appId) {
      verbs.push(
        {
          id: 'pin-start',
          labelEn: isPinStart ? 'Unpin from Start' : 'Pin to Start',
          labelFa: isPinStart ? 'برداشتن از Start' : 'سنجاق به منوی Start',
          separatorBefore: true,
          iconKind: 'pin',
        },
        {
          id: 'pin-taskbar',
          labelEn: isPinTask ? 'Unpin from taskbar' : 'Pin to taskbar',
          labelFa: isPinTask ? 'برداشتن از نوار وظیفه' : 'سنجاق به نوار وظیفه',
          iconKind: 'pin',
        },
      );
    }
    verbs.push(
      {
        id: 'open-location',
        labelEn: 'Open file location',
        labelFa: 'باز کردن مسیر فایل',
        separatorBefore: true,
        iconKind: 'open',
      },
      { id: 'properties', labelEn: 'Properties', labelFa: 'مشخصات', separatorBefore: true, iconKind: 'props' },
    );
    return verbs;
  };

  const handleStartCtxAction = (verbId: string) => {
    if (!startCtxMenu) return;
    const item = startCtxMenu;
    setStartCtxMenu(null);
    if (verbId === 'open') {
      item.onLaunch();
      closeMenu();
    } else if (verbId === 'run-admin' && item.appId) {
      closeMenu();
      useSystem.getState().setUACRequest({ appId: item.appId, props: { uacApproved: true } });
    } else if (verbId === 'pin-start' && item.appId) {
      togglePinStart(item.appId);
    } else if (verbId === 'pin-taskbar' && item.appId) {
      togglePinTaskbar(item.appId);
    } else if (verbId === 'open-location') {
      closeMenu();
      open('explorer', { folderId: item.parentId || VFS_WINDOWS_ID });
    } else if (verbId === 'properties') {
      closeMenu();
      if (item.fileId) {
        openFilePropertiesDialog(item.fileId, 'general');
      } else {
        const exeNode = Object.values(nodes).find(
          (n) => item.appId && n.props?.appId === item.appId,
        );
        if (exeNode) openFilePropertiesDialog(exeNode.id, 'general');
        else open('properties', { title: item.label });
      }
    }
  };

  const startCtxPortal =
    startCtxMenu && typeof document !== 'undefined'
      ? createPortal(
          <ShellContextMenu
            x={startCtxMenu.x}
            y={startCtxMenu.y}
            era={era}
            isFa={isFa}
            darkMode={era === '10' ? win10Variant !== 'Light' : era === '11' ? win11Variant === 'Dark' : false}
            verbs={startCtxVerbs()}
            onAction={handleStartCtxAction}
            onClose={() => setStartCtxMenu(null)}
          />,
          document.body,
        )
      : null;

  // Backdrop click closes menu
  const backdrop = (
    <>
      <div
        className="fixed inset-0"
        style={{ zIndex: Z_LAYERS.startMenu - 1 }}
        onPointerDown={() => {
          setStartCtxMenu(null);
          closeMenu();
        }}
      />
      {startCtxPortal}
    </>
  );

  // 1. Windows 1.0 & 3.1: Real MDI Program Manager (3.1) / MS-DOS Executive Launcher (1.0)
  if (era === '3.1') {
    return (
      <>
        {backdrop}
        <div
          data-testid="win31-start-menu"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed left-2 max-w-[96vw]"
          style={{
            bottom: ERA_CONFIG['3.1'].taskbar.height + 6,
            zIndex: Z_LAYERS.startMenu,
          }}
        >
          <Win31ProgramManager onClose={closeMenu} />
        </div>
      </>
    );
  }

  if (era === '1.0') {
    const groupEntries =
      progGroup === 'all'
        ? entries
        : entries.filter((e) =>
            progGroup === 'main'
              ? e.category === 'main' || e.category === 'system'
              : e.category === progGroup,
          );
    const maxWin1Height = dockVisible ? 'calc(100dvh - 156px)' : 'calc(100dvh - 72px)';
    return (
      <>
        {backdrop}
        <div
          data-testid="win1-start-menu"
          onPointerDown={(e) => e.stopPropagation()}
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed left-2 w-[364px] max-w-[94vw] flex flex-col select-none text-xs bg-white text-black border-2 border-black shadow-[4px_4px_0_#000000] overflow-hidden"
          style={{
            bottom: ERA_CONFIG['1.0'].taskbar.height + 4,
            maxHeight: maxWin1Height,
            zIndex: Z_LAYERS.startMenu,
          }}
        >
          <div className="px-2.5 py-1.5 bg-[#0000AA] text-white font-bold flex items-center justify-between shrink-0">
            <span>{isFa ? 'راه‌انداز برنامه‌های ویندوز ۱.۰' : 'MS-DOS Executive — Programs'}</span>
            <button type="button" onClick={closeMenu} className="px-1.5 bg-white text-black font-bold cursor-pointer">
              x
            </button>
          </div>
          <div className="flex border-b border-black bg-[#E5E7EB] shrink-0">
            {(
              [
                ['all', isFa ? 'همه' : 'All'],
                ['main', isFa ? 'اصلی' : 'Main'],
                ['accessories', isFa ? 'ابزارها' : 'Accessories'],
                ['games', isFa ? 'بازی' : 'Games'],
              ] as const
            ).map(([gid, label]) => (
              <button
                key={gid}
                type="button"
                onClick={() => setProgGroup(gid)}
                className={`flex-1 py-1 font-semibold border-r last:border-r-0 border-black cursor-pointer ${
                  progGroup === gid ? 'bg-white text-[#000080]' : 'bg-[#D4D0C8] text-black hover:bg-white/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="p-2.5 grid grid-cols-3 gap-1.5 flex-1 min-h-0 overflow-y-auto bg-white">
            {groupEntries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={entry.onLaunch}
                onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                className="flex flex-col items-center gap-1 p-2 border border-transparent hover:border-black hover:bg-[#000080] hover:text-white cursor-pointer text-center"
              >
                {renderEntryIcon(entry, 24)}
                <span className="text-[11px] leading-tight line-clamp-2">{entry.label}</span>
              </button>
            ))}
          </div>
          <div className="px-2.5 py-1.5 border-t border-black flex items-center justify-between bg-[#E5E7EB] shrink-0">
            <button
              type="button"
              onClick={() => launchApp('run')}
              className="px-2.5 py-0.5 bg-[#C0C0C0] border border-black cursor-pointer hover:bg-white"
            >
              {isFa ? 'اجرا (Run)...' : 'Run...'}
            </button>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                setShutDownOpen(true);
              }}
              className="px-2.5 py-0.5 bg-[#C0C0C0] border border-black cursor-pointer hover:bg-red-700 hover:text-white"
            >
              {isFa ? 'خروج از ویندوز...' : 'Exit Windows...'}
            </button>
          </div>
        </div>
      </>
    );
  }

  // 2. Windows 95 / 98: Vertical Banner + Hover-Cascading Submenus
  if (era === '95') {
    const bevelRaised: React.CSSProperties = {
      borderTop: '1px solid #FFFFFF',
      borderLeft: '1px solid #FFFFFF',
      borderRight: '1px solid #404040',
      borderBottom: '1px solid #404040',
      boxShadow: 'inset -1px -1px 0 #808080, inset 1px 1px 0 #DFDFDF',
    };
    return (
      <>
        {backdrop}
        <div
          data-testid="win95-start-menu"
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed left-0.5 flex select-none text-xs ${
            isCompactViewport ? 'max-w-[96vw] max-h-[74dvh] overflow-y-auto' : ''
          }`}
          style={{
            bottom: ERA_CONFIG['95'].taskbar.height,
            zIndex: Z_LAYERS.startMenu,
            background: 'var(--menu-bg)',
            color: 'var(--menu-fg)',
            ...bevelRaised,
          }}
        >
          {/* Vertical Windows 95 Matte Gray / Windows 98 Navy-to-Blue Sidebar */}
          <div
            className="w-7 flex items-end justify-center pb-2 text-white shrink-0"
            style={{
              background:
                win9xEdition === '95'
                  ? '#808080'
                  : 'linear-gradient(180deg, #000080 0%, #000080 65%, #1084D0 100%)',
            }}
          >
            <span
              className="font-bold tracking-wider text-sm whitespace-nowrap"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              Windows <span className="font-normal">{win9xEdition}</span>
            </span>
          </div>

          <div className="w-54 py-1 flex flex-col relative" dir={isFa ? 'rtl' : 'ltr'}>
            <div
              onMouseEnter={() => setFlyout('programs')}
              className="win-menu-item flex items-center justify-between px-3 py-1.5 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <EraIcon kind="folder" size={20} />
                <span>{isFa ? 'برنامه‌ها (Programs)' : 'Programs'}</span>
              </span>
              <span>▸</span>
            </div>

            <div
              onMouseEnter={() => setFlyout('documents')}
              className="win-menu-item flex items-center justify-between px-3 py-1.5 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <EraIcon kind="documents" size={20} />
                <span>{isFa ? 'اسناد (Documents)' : 'Documents'}</span>
              </span>
              <span>▸</span>
            </div>

            <div
              onMouseEnter={() => setFlyout('settings')}
              className="win-menu-item flex items-center justify-between px-3 py-1.5 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <EraIcon kind="settings" size={20} />
                <span>{isFa ? 'تنظیمات (Settings)' : 'Settings'}</span>
              </span>
              <span>▸</span>
            </div>

            <div
              data-testid="win9x-start-find"
              onMouseEnter={() => setFlyout('find')}
              onClick={() => setFlyout((f) => (f === 'find' ? null : 'find'))}
              className="win-menu-item flex items-center justify-between px-3 py-1.5 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <AppSpecificIcon id="findfiles" era="95" size={20} />
                <span>{isFa ? 'جستجو (Find)' : 'Find'}</span>
              </span>
              <span>▸</span>
            </div>

            <button
              type="button"
              onMouseEnter={() => setFlyout(null)}
              onClick={() => openSystemFolder(VFS_IDS.rootC)}
              className="win-menu-item flex items-center gap-2.5 px-3 py-1.5 text-start cursor-pointer"
            >
              <EraIcon kind="computer" size={20} />
              <span>{isFa ? 'مرور درایو C:\\' : 'Explore C:\\'}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setFlyout(null)}
              onClick={() => launchApp('winver')}
              className="win-menu-item flex items-center gap-2.5 px-3 py-1.5 text-start cursor-pointer"
            >
              <EraIcon kind="winver" size={20} />
              <span>{isFa ? 'درباره ویندوز' : 'About Windows'}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setFlyout(null)}
              onClick={() => launchApp('run')}
              className="win-menu-item flex items-center gap-2.5 px-3 py-1.5 text-start cursor-pointer"
            >
              <EraIcon kind="run" size={20} />
              <span>{isFa ? 'اجرای دستور (Run)...' : 'Run...'}</span>
            </button>

            <div className="my-1 border-t border-[#808080] border-b border-white" />

            <button
              type="button"
              onMouseEnter={() => setFlyout(null)}
              onClick={() => {
                closeMenu();
                setShutDownOpen(true);
              }}
              className="win-menu-item flex items-center gap-2.5 px-3 py-1.5 text-start cursor-pointer"
            >
              <EraIcon kind="msg-warning" size={20} />
              <span>{isFa ? 'خاموش کردن (Shut Down)...' : 'Shut Down...'}</span>
            </button>

            {flyout === 'programs' && (() => {
              const subFolders: Array<{ id: ProgramsSubGroup; labelEn: string; labelFa: string }> = [
                { id: 'accessories', labelEn: 'Accessories', labelFa: 'لوازم جانبی' },
                { id: 'games', labelEn: 'Games', labelFa: 'بازی‌ها' },
                { id: 'system-tools', labelEn: 'System Tools', labelFa: 'ابزارهای سیستم' },
                ...(win9xEdition === '98'
                  ? [{ id: 'multimedia90s' as ProgramsSubGroup, labelEn: 'Multimedia & 90s Classics', labelFa: 'چندرسانه‌ای و کلاسیک ۹۰' }]
                  : []),
              ];
              const topItems = entries.filter((e) => e.topLevel9x);
              return (
                <div
                  data-testid="win9x-programs-menu"
                  onMouseLeave={() => setProgramsSubmenu(null)}
                  className="w-56 py-1 overflow-visible"
                  style={{
                    position: 'absolute',
                    left: '100%',
                    top: 0,
                    background: 'var(--menu-bg)',
                    ...bevelRaised,
                  }}
                >
                  {subFolders.map((folder) => {
                    const children = entries.filter((e) => e.subGroup === folder.id);
                    if (children.length === 0) return null;
                    const active = programsSubmenu === folder.id;
                    return (
                      <div key={folder.id} className="relative">
                        <button
                          type="button"
                          data-testid={`win9x-folder-${folder.id}`}
                          onMouseEnter={() => setProgramsSubmenu(folder.id)}
                          onClick={() => setProgramsSubmenu((cur) => (cur === folder.id ? null : folder.id))}
                          className={`win-menu-item w-full flex items-center justify-between gap-2 px-3 py-1.5 text-start cursor-pointer ${
                            active ? 'bg-[#000080] text-white' : ''
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <EraIcon kind="folder" size={16} />
                            <span className="truncate">{isFa ? folder.labelFa : folder.labelEn}</span>
                          </span>
                          <span>▸</span>
                        </button>
                        {active && (
                          <div
                            data-testid={`win9x-submenu-${folder.id}`}
                            className={
                              isCompactViewport
                                ? 'ms-4 border-l-2 border-[#808080] py-0.5'
                                : 'w-52 py-1'
                            }
                            style={
                              isCompactViewport
                                ? { background: 'var(--menu-bg)' }
                                : {
                                    position: 'absolute',
                                    left: '100%',
                                    top: 0,
                                    background: 'var(--menu-bg)',
                                    zIndex: 40,
                                    ...bevelRaised,
                                  }
                            }
                          >
                            {children.map((entry) => (
                              <button
                                key={entry.id}
                                type="button"
                                onClick={entry.onLaunch}
                                onContextMenu={(e) =>
                                  openStartItemMenu(e, {
                                    appId: entry.appId,
                                    label: entry.label,
                                    onLaunch: entry.onLaunch,
                                  })
                                }
                                className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start cursor-pointer"
                              >
                                {renderEntryIcon(entry, 16)}
                                <span className="truncate">{entry.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="my-1 border-t border-[#808080] border-b border-white" />
                  {topItems.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onMouseEnter={() => setProgramsSubmenu(null)}
                      onClick={entry.onLaunch}
                      onContextMenu={(e) =>
                        openStartItemMenu(e, {
                          appId: entry.appId,
                          label: entry.label,
                          onLaunch: entry.onLaunch,
                        })
                      }
                      className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start cursor-pointer"
                    >
                      {renderEntryIcon(entry, 16)}
                      <span className="truncate">{entry.label}</span>
                    </button>
                  ))}
                </div>
              );
            })()}

            {flyout === 'documents' && (
              <div
                className="w-56 py-1"
                style={{
                  position: 'absolute',
                  left: '100%',
                  top: 28,
                  background: 'var(--menu-bg)',
                  ...bevelRaised,
                }}
              >
                <button
                  type="button"
                  onClick={() => openSystemFolder(VFS_IDS.documents)}
                  className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start font-bold cursor-pointer"
                >
                  <EraIcon kind="documents" size={16} />
                  <span>{isFa ? 'اسناد من (My Documents)' : 'My Documents'}</span>
                </button>
                <div className="my-1 border-t border-[#808080] border-b border-white" />
                {recentDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      closeMenu();
                      openNode(doc);
                    }}
                    className="win-menu-item w-full flex items-center gap-2 px-3 py-1 text-start cursor-pointer"
                  >
                    <EraIcon kind={doc.fileType === 'image' ? 'image' : 'text'} size={15} />
                    <span className="truncate">{doc.name}</span>
                  </button>
                ))}
              </div>
            )}

            {flyout === 'find' && (
              <div
                data-testid="win9x-find-menu"
                className="w-56 py-1"
                style={{
                  position: 'absolute',
                  left: '100%',
                  top: 84,
                  background: 'var(--menu-bg)',
                  ...bevelRaised,
                }}
              >
                <button
                  type="button"
                  data-testid="win9x-start-find-files"
                  onClick={() => {
                    closeMenu();
                    openFindFiles();
                  }}
                  className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start cursor-pointer"
                >
                  <AppSpecificIcon id="findfiles" era="95" size={18} />
                  <span>{isFa ? 'فایل‌ها یا پوشه‌ها...' : 'Files or Folders...'}</span>
                </button>
              </div>
            )}

            {flyout === 'settings' && (
              <div
                className="w-56 py-1"
                style={{
                  position: 'absolute',
                  left: '100%',
                  top: 56,
                  background: 'var(--menu-bg)',
                  ...bevelRaised,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    setPersonalizeOpen(true);
                  }}
                  className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start cursor-pointer"
                >
                  <EraIcon kind="settings" size={16} />
                  <span>{isFa ? 'تنظیمات نمایش و تم' : 'Display Properties'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
                  }}
                  className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start cursor-pointer"
                >
                  <EraIcon kind="settings" size={16} />
                  <span>{isFa ? 'کنترل پنل' : 'Control Panel'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSeconds(showSeconds ? 0 : 1);
                    closeMenu();
                  }}
                  className="win-menu-item w-full flex items-center gap-2 px-3 py-1.5 text-start cursor-pointer"
                >
                  <span className="w-4 flex items-center justify-center">
                    {showSeconds ? <CheckSvg /> : null}
                  </span>
                  <span>{isFa ? 'نمایش ثانیه ساعت' : 'Show Clock Seconds'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // 3. Windows XP: 2-Column Luna / Royale / Classic Start Menu
  if (era === 'xp') {
    const isOlive = xpVariant === 'Olive Green';
    const isSilver = xpVariant === 'Silver';
    const isRoyale = xpVariant === 'Royale';
    const isClassic = xpVariant === 'Windows Classic';
    const headerBg = isClassic
      ? '#D4D0C8'
      : isRoyale
        ? 'linear-gradient(180deg, #4C82D8 0%, #1C54B8 100%)'
        : isOlive
          ? 'linear-gradient(180deg, #98AE72 0%, #768D52 100%)'
          : isSilver
            ? 'linear-gradient(180deg, #D5D6E0 0%, #9E9FA9 100%)'
            : 'linear-gradient(180deg, #1E6BE6 0%, #1553C4 100%)';

    return (
      <>
        {backdrop}
        <div
          data-testid="winxp-start-menu"
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed left-0 w-[420px] max-w-[96vw] ${isClassic ? 'rounded-none' : 'rounded-t-lg'} shadow-2xl select-none text-xs border-2 ${
            isCompactViewport ? 'max-h-[75dvh] overflow-y-auto' : 'overflow-visible'
          }`}
          style={{
            bottom: ERA_CONFIG.xp.taskbar.height,
            zIndex: Z_LAYERS.startMenu,
            borderColor: isClassic ? '#808080' : isRoyale ? '#1749A6' : isOlive ? '#5E743C' : isSilver ? '#7C7D8C' : '#0046C7',
          }}
        >
          {/* User Header with Selected XP Avatar (opens 8-Avatar XP Account Picture Gallery) */}
          <div
            className={`flex items-center gap-3 px-3 py-2.5 ${isClassic ? 'border-b border-[#808080]' : 'rounded-t-md'}`}
            style={{ background: headerBg, color: isSilver || isClassic ? '#111827' : '#FFFFFF' }}
          >
            <button
              type="button"
              data-testid="xp-start-avatar-btn"
              onClick={() => {
                closeMenu();
                openXpAccountPictureModal();
              }}
              title={isFa ? 'گالری ۸ آواتار ویندوز XP' : 'Pick XP Account Picture'}
              className="w-11 h-11 rounded-md border-2 border-white shadow overflow-hidden shrink-0 cursor-pointer hover:brightness-110"
            >
              <EraAvatarSvg era={era} avatarId={userAvatarId} displayName={userName} size={40} />
            </button>
            <span className="text-sm font-bold drop-shadow-sm truncate">{userName}</span>
          </div>

          <div className="h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

          <div className="grid grid-cols-[1.22fr_1fr] min-h-[296px]" dir={isFa ? 'rtl' : 'ltr'}>
            <div className="bg-white text-black p-2 flex flex-col justify-between">
              <div className="space-y-0.5">
                {entries.slice(0, 7).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={entry.onLaunch}
                    onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                    className="w-full flex items-center gap-2 px-1.5 py-1.5 rounded-sm hover:bg-[#316AC5] hover:text-white text-start cursor-pointer"
                  >
                    {renderEntryIcon(entry, 21)}
                    <span className="text-[11.5px] font-medium leading-tight">{entry.label}</span>
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  data-testid="winxp-all-programs-btn"
                  onMouseEnter={() => setAllProgsOpen(true)}
                  onClick={() => setAllProgsOpen((v) => !v)}
                  className="w-full flex items-center justify-center gap-2 py-1.5 rounded-sm hover:bg-[#316AC5] hover:text-white font-bold cursor-pointer"
                >
                  <span>{isFa ? 'همه برنامه‌ها' : 'All Programs'}</span>
                  <span className="text-emerald-600">▸</span>
                </button>
              </div>
            </div>

            <div
              className="p-2 flex flex-col justify-between border-l"
              style={{
                background: isOlive ? '#EEF3E2' : isSilver ? '#EAEBF2' : '#D3E5FA',
                borderColor: isOlive ? '#C2D0A4' : isSilver ? '#C6C7D4' : '#95BDEE',
                color: '#1E395B',
              }}
            >
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => openSystemFolder(VFS_IDS.documents)}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white font-bold text-start cursor-pointer"
                >
                  <EraIcon kind="documents" size={20} />
                  <span>{isFa ? 'اسناد من' : 'My Documents'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openSystemFolder(VFS_IDS.pictures)}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white font-bold text-start cursor-pointer"
                >
                  <EraIcon kind="pictures" size={20} />
                  <span>{isFa ? 'تصاویر من' : 'My Pictures'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openSystemFolder(VFS_IDS.computer)}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white font-bold text-start cursor-pointer"
                >
                  <EraIcon kind="computer" size={20} />
                  <span>My Computer</span>
                </button>

                <div className="my-1.5 border-t border-black/10" />

                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white text-start cursor-pointer"
                >
                  <EraIcon kind="settings" size={18} />
                  <span>{isFa ? 'کنترل پنل و تم لونا' : 'Control Panel'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    open('explorer', { folderId: VFS_IDS.computer, searchFocus: true });
                    setSearchCompanionOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white text-start cursor-pointer font-semibold text-[#003399]"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="shrink-0" aria-hidden="true">
                    <circle cx="7" cy="7" r="4.2" />
                    <path d="M10.2 10.2 13.5 13.5" />
                  </svg>
                  <span>{isFa ? 'جستجو با سگ رووِر' : 'Search (with Rover!)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => launchApp('winver')}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white text-start cursor-pointer"
                >
                  <EraIcon kind="winver" size={18} />
                  <span>{isFa ? 'درباره ویندوز XP' : 'About Windows XP'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => launchApp('run')}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-sm hover:bg-[#316AC5] hover:text-white text-start cursor-pointer"
                >
                  <EraIcon kind="run" size={18} />
                  <span>{isFa ? 'اجرای دستور (Run)...' : 'Run...'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* All Programs cascading menu anchored flush to OUTER RIGHT EDGE of Start Menu */}
          {allProgsOpen && (() => {
            const grouped: Record<FolderTreeKey | 'top', LauncherEntry[]> = {
              accessories: [],
              games: [],
              entertainment: [],
              system: [],
              top: [],
            };
            for (const item of entries) grouped[classifyStartEntry(item)].push(item);
            return (
              <div
                data-testid="winxp-all-programs-menu"
                onMouseLeave={() => {
                  setAllProgsOpen(false);
                  setXpProgFolder(null);
                }}
                className="w-56 bg-white text-black border border-[#0054E3] shadow-2xl py-1 overflow-visible text-[11.5px]"
                style={{ position: 'absolute', left: '100%', bottom: 38, zIndex: 35 }}
              >
                {FOLDER_TREE_META.map((folder) => {
                  const list = grouped[folder.key];
                  if (list.length === 0) return null;
                  const active = xpProgFolder === folder.key;
                  return (
                    <div key={folder.key} className="relative">
                      <button
                        type="button"
                        data-testid={`winxp-folder-${folder.key}`}
                        onMouseEnter={() => setXpProgFolder(folder.key)}
                        onClick={() => setXpProgFolder((cur) => (cur === folder.key ? null : folder.key))}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-start cursor-pointer ${
                          active ? 'bg-[#316AC5] text-white' : 'hover:bg-[#316AC5] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <EraIcon kind="folder" size={16} />
                          <span className="truncate">{isFa ? folder.labelFa : folder.labelEn}</span>
                        </span>
                        <span>▸</span>
                      </button>
                      {active && (
                        <div
                          data-testid={`winxp-submenu-${folder.key}`}
                          className="w-56 bg-white text-black border border-[#0054E3] shadow-2xl py-1"
                          style={{ position: 'absolute', left: '100%', top: 0, zIndex: 40 }}
                        >
                          {list.map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={entry.onLaunch}
                              onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[#316AC5] hover:text-white text-start cursor-pointer"
                            >
                              {renderEntryIcon(entry, 16)}
                              <span className="truncate">{entry.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {grouped.top.length > 0 && (
                  <>
                    <div className="my-1 border-t border-neutral-200" />
                    {grouped.top.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onMouseEnter={() => setXpProgFolder(null)}
                        onClick={entry.onLaunch}
                        onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                        className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[#316AC5] hover:text-white text-start cursor-pointer"
                      >
                        {renderEntryIcon(entry, 16)}
                        <span className="truncate">{entry.label}</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            );
          })()}

          <div
            className={`flex items-center justify-end gap-3 px-3 py-2 ${isClassic ? 'border-t border-[#808080]' : ''}`}
            style={{ background: headerBg, color: isSilver || isClassic ? '#111827' : '#FFFFFF' }}
          >
            <button
              type="button"
              data-testid="winxp-logoff-btn"
              onClick={() => {
                closeMenu();
                openXpLogOffDialog();
              }}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-white/20 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-sm bg-amber-500 text-white inline-flex items-center justify-center border border-white/80">
                <KeyGlyphSvg />
              </span>
              <span>{isFa ? 'خروج کاربر' : 'Log Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                setShutDownOpen(true);
              }}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-white/20 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-sm bg-[#E0432B] text-white inline-flex items-center justify-center border border-white/80">
                <PowerGlyphSvg />
              </span>
              <span>{isFa ? 'خاموش کردن کامپیوتر' : 'Turn Off Computer'}</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  // 4. Windows Vista & 7: Frosted Aero Glass + Dynamic Top-Right Floating Icon + Live Search + Split Shut Down
  if (era === 'vista' || era === '7') {
    const isVista = era === 'vista';
    const r = parseInt(aeroGlassTint.slice(1, 3), 16) || 30;
    const g = parseInt(aeroGlassTint.slice(3, 5), 16) || 136;
    const b = parseInt(aeroGlassTint.slice(5, 7), 16) || 229;

    const glassBg = isVista
      ? 'linear-gradient(180deg, rgba(22, 36, 52, 0.90) 0%, rgba(7, 11, 18, 0.95) 100%)'
      : `linear-gradient(135deg, rgba(${Math.min(255, r + 95)}, ${Math.min(255, g + 80)}, ${Math.min(255, b + 55)}, 0.78) 0%, rgba(${Math.round(r * 0.35)}, ${Math.round(g * 0.4)}, ${Math.round(b * 0.55)}, 0.90) 100%)`;

    const settingActions = [
      { id: 'personalize', label: isFa ? 'شخصی‌سازی و رنگ Aero' : 'Personalize & Aero Color', run: () => { closeMenu(); setPersonalizeOpen(true); } },
      { id: 'gadgets', label: isFa ? 'گجت‌های دسکتاپ' : 'Desktop Gadgets', run: () => { const next = !gadgetsVisible; setGadgetsVisible(next); setShowGadgetsReg(next ? 1 : 0); closeMenu(); } },
      { id: 'taskmgr', label: isFa ? 'مدیریت وظایف (Task Manager)' : 'Task Manager', run: () => launchApp('taskmgr') },
      { id: 'defrag', label: isFa ? 'یکپارچه‌سازی درایو' : 'Disk Defragmenter', run: () => launchApp('defrag') },
    ].filter((s) => !search.trim() || s.label.toLowerCase().includes(search.trim().toLowerCase()));

    const launchFirstSearchResult = () => {
      if (filtered.apps[0]) {
        filtered.apps[0].onLaunch();
      } else if (filtered.files[0]) {
        closeMenu();
        openNode(filtered.files[0]);
      } else if (settingActions[0]) {
        settingActions[0].run();
      }
    };

    return (
      <>
        {backdrop}
        <div
          data-testid={isVista ? 'vista-start-menu' : 'win7-start-menu'}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed left-1 w-[418px] max-w-[96vw] rounded-lg p-2 pt-3 shadow-2xl select-none text-xs border border-white/60 ${
            isCompactViewport ? 'max-h-[75dvh] overflow-y-auto' : 'overflow-visible'
          }`}
          style={{
            bottom: ERA_CONFIG[era].taskbar.height + 2,
            zIndex: Z_LAYERS.startMenu,
            background: glassBg,
            backdropFilter: 'blur(18px) saturate(160%)',
            boxShadow: '0 14px 38px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.75)',
          }}
        >
          {/* Floating Dynamic Framed Icon / Avatar overlapping Top-Right */}
          <button
            type="button"
            onClick={() => {
              closeMenu();
              setProfileOpen(true);
            }}
            title={userName}
            className="absolute -top-6 right-5 w-14 h-14 rounded-lg p-1 bg-white/75 border border-white shadow-[0_6px_16px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
          >
            {aeroHoverIcon === 'avatar' ? (
              <EraAvatarSvg era={era} avatarId={userAvatarId} displayName={userName} size={46} />
            ) : (
              <EraIcon kind={aeroHoverIcon} size={40} />
            )}
          </button>

          <div className="grid grid-cols-[1.35fr_1fr] gap-2 min-h-[322px]" dir={isFa ? 'rtl' : 'ltr'}>
            {/* Left White Programs & Live Search */}
            <div className="bg-white text-slate-900 rounded flex flex-col justify-between p-2 border border-black/15">
              <div className="space-y-0.5 overflow-auto max-h-[252px]">
                {search.trim() ? (
                  <>
                    <div className="px-2 py-0.5 text-[10px] font-bold text-slate-500 uppercase">
                      {isFa ? `برنامه‌ها (${filtered.apps.length})` : `Programs (${filtered.apps.length})`}
                    </div>
                    {filtered.apps.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={entry.onLaunch}
                        onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-sky-100 text-start cursor-pointer"
                      >
                        {renderEntryIcon(entry, 18)}
                        <span className="truncate">{entry.label}</span>
                      </button>
                    ))}
                    {settingActions.length > 0 && (
                      <>
                        <div className="px-2 pt-1 text-[10px] font-bold text-slate-500 uppercase">
                          {isFa ? 'تنظیمات و کنترل پنل' : 'Control Panel'}
                        </div>
                        {settingActions.map((sa) => (
                          <button
                            key={sa.id}
                            type="button"
                            onClick={sa.run}
                            className="w-full flex items-center gap-2 px-2 py-1 rounded hover:bg-sky-100 text-start cursor-pointer"
                          >
                            <EraIcon kind="settings" size={16} />
                            <span className="truncate">{sa.label}</span>
                          </button>
                        ))}
                      </>
                    )}
                    <div className="px-2 pt-1 text-[10px] font-bold text-slate-500 uppercase">
                      {isFa ? `فایل‌ها (${filtered.files.length})` : `Files (${filtered.files.length})`}
                    </div>
                    {filtered.files.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          closeMenu();
                          openNode(f);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1 rounded hover:bg-sky-100 text-start cursor-pointer"
                      >
                        <EraIcon kind="text" size={16} />
                        <span className="truncate">{f.name}</span>
                      </button>
                    ))}
                    {filtered.apps.length === 0 && filtered.files.length === 0 && settingActions.length === 0 && (
                      <div className="p-2 text-slate-400 italic">
                        {isFa ? 'موردی یافت نشد.' : 'No items match your search.'}
                      </div>
                    )}
                  </>
                ) : allProgsOpen ? (
                  (() => {
                    const grouped: Record<FolderTreeKey | 'top', LauncherEntry[]> = {
                      accessories: [],
                      games: [],
                      entertainment: [],
                      system: [],
                      top: [],
                    };
                    for (const item of entries) grouped[classifyStartEntry(item)].push(item);
                    return (
                      <div data-testid={isVista ? 'vista-all-programs-tree' : 'win7-all-programs-tree'} className="space-y-0.5">
                        {grouped.top.map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={entry.onLaunch}
                            onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                            className="w-full flex items-center gap-2 px-2 py-1 rounded hover:bg-sky-100 text-start cursor-pointer"
                          >
                            {renderEntryIcon(entry, 17)}
                            <span className="truncate">{entry.label}</span>
                          </button>
                        ))}
                        {FOLDER_TREE_META.map((folder) => {
                          const list = grouped[folder.key];
                          if (list.length === 0) return null;
                          const expanded = Boolean(expandedAeroFolders[folder.key]);
                          return (
                            <div key={folder.key}>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedAeroFolders((prev) => ({ ...prev, [folder.key]: !prev[folder.key] }))
                                }
                                className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded hover:bg-sky-100 font-semibold text-slate-800 text-start cursor-pointer"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <EraIcon kind="folder" size={16} />
                                  <span className="truncate">{isFa ? folder.labelFa : folder.labelEn}</span>
                                </span>
                                <span className="text-[10px] text-sky-700">{expanded ? '▾' : '▸'}</span>
                              </button>
                              {expanded && (
                                <div className="ms-4 ps-1.5 border-s border-slate-200 space-y-0.5 py-0.5">
                                  {list.map((entry) => (
                                    <button
                                      key={entry.id}
                                      type="button"
                                      onClick={entry.onLaunch}
                                      onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                                      className="w-full flex items-center gap-2 px-2 py-1 rounded hover:bg-sky-100 text-start cursor-pointer"
                                    >
                                      {renderEntryIcon(entry, 16)}
                                      <span className="truncate">{entry.label}</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()
                ) : (
                  entries.slice(0, 8).map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={entry.onLaunch}
                      onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-gradient-to-b hover:from-sky-100 hover:to-sky-200/80 border border-transparent hover:border-sky-300 text-start cursor-pointer"
                    >
                      {renderEntryIcon(entry, 21)}
                      <span className="font-medium truncate">{entry.label}</span>
                    </button>
                  ))
                )}
              </div>

              <div className="pt-1.5 border-t border-slate-200 space-y-1.5">
                {!search.trim() && (
                  <button
                    type="button"
                    data-testid={isVista ? 'vista-all-programs-btn' : 'win7-all-programs-btn'}
                    onClick={() => setAllProgsOpen((v) => !v)}
                    className="w-full flex items-center justify-between px-2 py-1 rounded hover:bg-sky-100 font-semibold text-slate-800 cursor-pointer"
                  >
                    <span>
                      {allProgsOpen
                        ? isFa ? 'بازگشت' : 'Back'
                        : isFa ? 'همه برنامه‌ها' : 'All Programs'}
                    </span>
                    <span className="text-sky-700 font-bold">{allProgsOpen ? '‹' : '▸'}</span>
                  </button>
                )}
                <input
                  type="text"
                  data-testid={isVista ? 'vista-start-search' : 'win7-start-search'}
                  placeholder={
                    isVista
                      ? isFa ? 'جستجو در منوی Start...' : 'Start Search'
                      : isFa ? 'جستجوی برنامه‌ها و فایل‌ها' : 'Search programs and files'
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && search.trim()) {
                      e.preventDefault();
                      launchFirstSearchResult();
                    }
                  }}
                  className="w-full px-2.5 py-1 rounded border border-slate-400 bg-white text-slate-900 italic focus:not-italic outline-none focus:border-sky-500 select-text"
                />
              </div>
            </div>

            {/* Right Aero Column */}
            <div className="text-white drop-shadow-sm flex flex-col justify-between pt-6 pb-1 px-1 relative">
              <div className="space-y-0.5">
                <div className="px-2 pb-1.5 mb-1 border-b border-white/25 font-semibold truncate text-sky-100">
                  {userName}
                </div>

                {[
                  { label: isFa ? 'اسناد (Documents)' : 'Documents', icon: 'documents' as EraIconKind, onClick: () => openSystemFolder(VFS_IDS.documents) },
                  { label: isFa ? 'تصاویر (Pictures)' : 'Pictures', icon: 'pictures' as EraIconKind, onClick: () => openSystemFolder(VFS_IDS.pictures) },
                  { label: isVista ? 'Computer' : isFa ? 'رایانه (Computer)' : 'Computer', icon: 'computer' as EraIconKind, bold: true, onClick: () => openSystemFolder(VFS_IDS.computer) },
                  { label: isFa ? 'بازی‌ها (Games)' : 'Games', icon: 'minesweeper' as EraIconKind, onClick: () => { closeMenu(); openGamesExplorer(); } },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onMouseEnter={() => setAeroHoverIcon(item.icon)}
                    onMouseLeave={() => setAeroHoverIcon('avatar')}
                    onClick={item.onClick}
                    className={`w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 border border-transparent hover:border-white/35 cursor-pointer ${
                      item.bold ? 'font-semibold' : ''
                    }`}
                  >
                    {item.label}
                  </button>
                ))}

                <div className="my-1 border-t border-white/20" />

                <button
                  type="button"
                  onMouseEnter={() => setAeroHoverIcon('settings')}
                  onMouseLeave={() => setAeroHoverIcon('avatar')}
                  onClick={() => {
                    closeMenu();
                    open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
                  }}
                  className="w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 cursor-pointer"
                >
                  {isFa ? 'کنترل پنل (Control Panel)' : 'Control Panel'}
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setAeroHoverIcon('settings')}
                  onMouseLeave={() => setAeroHoverIcon('avatar')}
                  onClick={() => {
                    const next = !gadgetsVisible;
                    setGadgetsVisible(next);
                    setShowGadgetsReg(next ? 1 : 0);
                    closeMenu();
                  }}
                  className="w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 cursor-pointer flex items-center gap-1.5"
                >
                  {gadgetsVisible ? <CheckSvg /> : null}
                  <span>{isFa ? 'گجت‌های دسکتاپ' : 'Desktop Gadgets'}</span>
                </button>
                {isVista ? (
                  <button
                    type="button"
                    data-testid="vista-start-welcome-center"
                    onClick={() => {
                      closeMenu();
                      openVistaWelcomeCenter();
                    }}
                    className="w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 text-emerald-200 cursor-pointer flex items-center gap-1.5"
                  >
                    <AppSpecificIcon id="welcomecenter" era="vista" size={14} />
                    <span>{isFa ? 'مرکز خوش‌آمدگویی' : 'Welcome Center'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="win7-start-getting-started"
                    onClick={() => {
                      closeMenu();
                      openWin7GettingStarted();
                    }}
                    className="w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 text-sky-100 cursor-pointer flex items-center gap-1.5"
                  >
                    <AppSpecificIcon id="gettingstarted" era="7" size={14} />
                    <span>{isFa ? 'شروع کار (Getting Started)' : 'Getting Started'}</span>
                  </button>
                )}
                {isVista && (
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      toggleFlip3D();
                    }}
                    className="w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 text-teal-200 cursor-pointer"
                  >
                    Windows Flip 3D
                  </button>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setAeroHoverIcon('run')}
                  onMouseLeave={() => setAeroHoverIcon('avatar')}
                  onClick={() => launchApp('run')}
                  className="w-full text-start px-2.5 py-1.5 rounded hover:bg-white/20 cursor-pointer"
                >
                  {isFa ? 'اجرا (Run)...' : 'Run...'}
                </button>
              </div>

              {/* Authentic Windows Vista Amber-Gold Power + Lock + Arrow Controls */}
              <div className="pt-2 border-t border-white/25 flex justify-end items-center gap-1 relative">
                {isVista && (
                  <button
                    type="button"
                    title={isFa ? 'قفل صفحه' : 'Lock'}
                    onClick={() => {
                      closeMenu();
                      setLockOpen(true);
                    }}
                    className="w-7 h-7 rounded bg-white/15 hover:bg-white/25 border border-white/45 flex items-center justify-center cursor-pointer shadow"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FDE68A" strokeWidth="2.2" aria-hidden="true">
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  </button>
                )}
                <div className="inline-flex rounded overflow-hidden border border-white/55 shadow">
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      setShutDownOpen(true);
                    }}
                    className={`px-3 py-1 text-white font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      isVista
                        ? 'hover:brightness-110'
                        : 'bg-white/20 hover:bg-white/30'
                    }`}
                    style={
                      isVista
                        ? {
                            background:
                              'linear-gradient(180deg, #FCD34D 0%, #D97706 48%, #92400E 100%)',
                          }
                        : undefined
                    }
                  >
                    {isVista && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <path d="M12 2v10M18.4 6.6a9 9 0 1 1-12.8 0" strokeLinecap="round" />
                      </svg>
                    )}
                    <span>{isFa ? 'خاموش کردن' : 'Shut down'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Power options"
                    onClick={() => setAeroPowerMenu((v) => !v)}
                    className={`px-2 py-1 border-l border-white/40 cursor-pointer ${
                      isVista ? 'hover:brightness-110' : 'bg-white/15 hover:bg-white/30'
                    }`}
                    style={
                      isVista
                        ? {
                            background:
                              'linear-gradient(180deg, #F59E0B 0%, #B45309 55%, #78350F 100%)',
                          }
                        : undefined
                    }
                  >
                    ▸
                  </button>
                </div>

                {aeroPowerMenu && (
                  <div
                    className="w-40 rounded bg-[#F0F4FA] text-slate-900 border border-slate-400 shadow-2xl py-1 text-xs"
                    style={{ position: 'absolute', bottom: '100%', right: 0, marginBottom: 4, zIndex: 30 }}
                  >
                    {[
                      { label: isFa ? 'تغییر کاربر' : 'Switch user', action: () => { closeMenu(); setProfileOpen(true); } },
                      { label: isFa ? 'خروج کاربر' : 'Log off', action: handleLogOff },
                      { label: isFa ? 'قفل صفحه' : 'Lock', action: () => { closeMenu(); setLockOpen(true); } },
                      { label: isFa ? 'راه‌اندازی مجدد' : 'Restart', action: handleRestartDirect },
                      { label: isFa ? 'خواب (Sleep)' : 'Sleep', action: triggerSleep },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={opt.action}
                        className="w-full text-start px-3 py-1.5 hover:bg-sky-100 cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // 5. Windows 8 / 8.1: Fullscreen Animated Metro Start Screen with Live Pattern, Accent, Wallpaper Tile & A-Z All Apps
  if (era === '8') {
    const weather = WEATHER_SLIDES[weatherIdx];
    const fact = NOSTALGIA_FACTS[factIdx];
    const liveWin8Accent =
      accentColor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(accentColor) && accentColor.toLowerCase() !== '#0067c0'
        ? accentColor
        : sysSettings.win8Accent || '#180052';
    const hasCustomWp = Boolean(customWallpaper && customWallpaper.startsWith('data:image/'));

    const renderWin8PatternBg = () => {
      switch (win8Pattern) {
        case 'waves':
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25" preserveAspectRatio="none" viewBox="0 0 800 500" aria-hidden="true">
              <path d="M0 110 Q150 40 300 110 T600 110 T900 110" fill="none" stroke="#FFFFFF" strokeWidth="18" strokeOpacity="0.45" />
              <path d="M0 240 Q180 150 360 240 T720 240 T1080 240" fill="none" stroke="#FFFFFF" strokeWidth="26" strokeOpacity="0.3" />
              <path d="M0 370 Q160 300 320 370 T640 370 T960 370" fill="none" stroke="#FFFFFF" strokeWidth="20" strokeOpacity="0.35" />
            </svg>
          );
        case 'grid':
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <pattern id="w8-start-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                  <path d="M16 0L0 0 0 16" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="120" height="120" fill="url(#w8-start-grid)" />
            </svg>
          );
        case 'rays':
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25" preserveAspectRatio="none" viewBox="0 0 800 500" aria-hidden="true">
              <path d="M420 500 L-40 40 M420 500 L140 0 M420 500 L340 0 M420 500 L540 0 M420 500 L760 0 M420 500 L900 180" stroke="#FFFFFF" strokeWidth="28" strokeOpacity="0.35" />
            </svg>
          );
        case 'blocks':
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" preserveAspectRatio="none" viewBox="0 0 800 500" aria-hidden="true">
              <rect x="40" y="30" width="180" height="130" fill="#FFFFFF" fillOpacity="0.32" />
              <rect x="260" y="90" width="220" height="170" fill="#FFFFFF" fillOpacity="0.2" />
              <rect x="520" y="210" width="210" height="190" fill="#FFFFFF" fillOpacity="0.28" />
              <rect x="110" y="310" width="170" height="140" fill="#FFFFFF" fillOpacity="0.22" />
            </svg>
          );
        case 'dots':
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <pattern id="w8-start-dots" width="14" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="7" cy="7" r="2.2" fill="#FFFFFF" fillOpacity="0.5" />
                </pattern>
              </defs>
              <rect width="160" height="100" fill="url(#w8-start-dots)" />
            </svg>
          );
        case 'ribs':
        default:
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25" preserveAspectRatio="none" viewBox="0 0 800 500" aria-hidden="true">
              <path d="M-80 500 L180 0 M40 500 L300 0 M160 500 L420 0 M280 500 L540 0 M400 500 L660 0 M520 500 L780 0 M640 500 L900 0" stroke="#FFFFFF" strokeWidth="36" strokeOpacity="0.32" />
            </svg>
          );
      }
    };

    const wpMiniGradient =
      win8Wallpaper === 'aurora' || win8Wallpaper === 'landscape'
        ? 'linear-gradient(135deg, #0C4A6E 0%, #0F766E 55%, #1E1B4B 100%)'
        : win8Wallpaper === 'flowers' || win8Wallpaper === 'nature'
          ? 'linear-gradient(135deg, #0284C7 0%, #38BDF8 50%, #FACC15 100%)'
          : 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 48%, #1E3A8A 100%)';

    return (
      <div
        data-testid="win8-start-screen"
        data-win8-pattern={win8Pattern}
        dir={isFa ? 'rtl' : 'ltr'}
        className={`fixed inset-0 h-full text-white flex flex-col justify-start gap-3 ${
          isCompactViewport ? 'px-4 pb-5' : 'px-8 sm:px-10 pb-6'
        } ${
          dockVisible ? 'pt-20' : 'pt-8'
        } select-none overflow-hidden transition-colors`}
        style={{
          zIndex: Z_LAYERS.metroScreen,
          backgroundColor: liveWin8Accent,
          backgroundImage: `linear-gradient(160deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.48) 100%)`,
          fontFamily: '"Segoe UI Light", "Segoe UI", sans-serif',
        }}
      >
        {renderWin8PatternBg()}

        <div className="relative z-10 flex items-center justify-between shrink-0">
          <h1 className="text-3xl sm:text-5xl font-light tracking-tight">
            {win8AllApps ? (isFa ? 'همه برنامه‌ها' : 'Apps') : isFa ? 'شروع' : 'Start'}
          </h1>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                closeMenu();
                setProfileOpen(true);
              }}
              className="flex items-center gap-2.5 hover:bg-white/15 px-2 py-1 cursor-pointer"
            >
              <span className="text-base font-light">{userName}</span>
              <EraAvatarSvg era={era} avatarId={userAvatarId} displayName={userName} size={34} />
            </button>
            {win8Edition === '8.1' && (
              <button
                type="button"
                data-testid="win81-start-power-btn"
                title={isFa ? 'گزینه‌های انرژی' : 'Power'}
                onClick={() => {
                  closeMenu();
                  setShutDownOpen(true);
                }}
                className="w-9 h-9 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <PowerGlyphSvg />
              </button>
            )}
            {win8Edition === '8.1' && onOpenCharmsSearch && (
              <button
                type="button"
                data-testid="win81-start-search-btn"
                title={isFa ? 'جستجو' : 'Search'}
                onClick={onOpenCharmsSearch}
                className="w-9 h-9 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 flex-1 min-h-0 flex items-start overflow-x-auto overflow-y-auto pt-1 pb-16">
          {win8AllApps ? (
            <div data-testid="win8-all-apps-view" className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-6 gap-y-5 pb-10">
              {alphaGroups.map(([letter, list]) => (
                <div key={letter} className="space-y-2">
                  <div className="text-xl font-light border-b border-white/25 pb-1">{letter}</div>
                  <div className="space-y-1.5">
                    {list.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={entry.onLaunch}
                        onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                        className="w-full flex items-center gap-2.5 p-1.5 hover:bg-white/18 text-start cursor-pointer"
                      >
                        {renderEntryIcon(entry, 24)}
                        <span className="text-xs font-normal truncate">{entry.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={isCompactViewport ? 'flex flex-col gap-4 w-full pb-12' : 'flex gap-7 pr-8 pb-12'}>
              <div className={isCompactViewport ? 'grid grid-cols-2 gap-2.5 w-full shrink-0' : 'grid grid-cols-2 gap-2.5 w-[448px] max-w-[85vw] shrink-0'}>
                <button
                  type="button"
                  data-testid="win8-desktop-tile"
                  onClick={closeMenu}
                  className="col-span-2 h-24 sm:h-[104px] relative overflow-hidden p-3.5 flex flex-col justify-end text-start cursor-pointer hover:outline hover:outline-2 hover:outline-white/85"
                  style={{ background: wpMiniGradient }}
                >
                  {hasCustomWp ? (
                    <img
                      src={customWallpaper}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover opacity-90 pointer-events-none"
                    />
                  ) : (
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 400 100" aria-hidden="true">
                      <defs>
                        <linearGradient id="w8-dt-hill" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.1" />
                        </linearGradient>
                      </defs>
                      <path d="M0 72 Q120 40 240 68 T400 58 L400 100 L0 100 Z" fill="url(#w8-dt-hill)" />
                      <circle cx="315" cy="34" r="18" fill="#FFFFFF" fillOpacity="0.22" />
                      <circle cx="315" cy="34" r="7" fill="#FDE047" fillOpacity="0.85" />
                      <rect x="0" y="90" width="400" height="10" fill="rgba(15,23,42,0.55)" />
                      <rect x="12" y="12" width="12" height="10" fill="#FFFFFF" fillOpacity="0.7" />
                      <rect x="12" y="28" width="12" height="10" fill="#FFFFFF" fillOpacity="0.7" />
                    </svg>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none" />
                  <div className="relative z-10 text-[11px] opacity-90">{isFa ? 'بازگشت به میز کار کلاسیک' : 'Return to Classic Workspace'}</div>
                  <div className="relative z-10 text-xl font-normal leading-tight">{isFa ? 'دسکتاپ (Desktop)' : 'Desktop'}</div>
                </button>

                <button
                  type="button"
                  data-testid="win8-weather-tile"
                  onClick={() => {
                    if (!sysSettings.privacyLocation) {
                      closeMenu();
                      open('controlpanel', { initialSection: 'pc-settings' }, { w: 860, h: 580 });
                    } else {
                      setWeatherIdx((i) => (i + 1) % WEATHER_SLIDES.length);
                    }
                  }}
                  className="col-span-2 h-24 sm:h-[104px] bg-[#2D89EF] p-3.5 flex items-center justify-between text-start cursor-pointer hover:outline hover:outline-2 hover:outline-white/80 transition-all"
                >
                  {sysSettings.privacyLocation ? (
                    <>
                      <div>
                        <div className="text-3xl sm:text-4xl font-light leading-none">{weather.temp}</div>
                        <div className="text-sm mt-1">{isFa ? weather.cityFa : weather.city}</div>
                        <div className="text-xs opacity-85">
                          {isFa ? weather.condFa : weather.cond} · {weather.hiLo}
                        </div>
                      </div>
                      <SunGlyphSvg />
                    </>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-sm font-semibold">
                        {isFa ? 'موقعیت مکانی خاموش است' : 'Location off'}
                      </div>
                      <div className="text-xs opacity-85">
                        {isFa ? 'در PC Settings فعال کنید' : 'Location off · Enable in PC Settings'}
                      </div>
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setFactIdx((i) => (i + 1) % NOSTALGIA_FACTS.length)}
                  className="col-span-2 h-[88px] bg-[#008299] p-3 flex flex-col justify-between text-start cursor-pointer hover:outline hover:outline-2 hover:outline-white/80 transition-all"
                >
                  <div className="text-[10.5px] uppercase tracking-wider opacity-85 font-semibold">
                    {isFa ? 'فکت زنده تاریخ ویندوز' : 'Windows History Live Tile'}
                  </div>
                  <div className="text-xs leading-snug line-clamp-2">{isFa ? fact.fa : fact.en}</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    open('controlpanel', { initialSection: 'pc-settings' }, { w: 860, h: 580 });
                  }}
                  className="h-24 bg-[#603CBA] p-3 flex flex-col justify-between text-start cursor-pointer hover:outline hover:outline-2 hover:outline-white/80"
                >
                  <EraIcon kind="settings" size={26} />
                  <span className="text-xs font-medium">{isFa ? 'تنظیمات سیستم' : 'PC Settings'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openSystemFolder(VFS_IDS.pictures)}
                  className="h-24 bg-[#00A300] p-3 flex flex-col justify-between text-start cursor-pointer hover:outline hover:outline-2 hover:outline-white/80"
                >
                  <EraIcon kind="pictures" size={26} />
                  <span className="text-xs font-medium">{isFa ? 'تصاویر' : 'Photos'}</span>
                </button>
              </div>

              <div className={isCompactViewport ? 'grid grid-cols-2 gap-2.5 content-start w-full shrink-0' : 'grid grid-cols-3 gap-2.5 content-start w-[390px] shrink-0'}>
                {entries.map((entry, idx) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={entry.onLaunch}
                    onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                    className="h-24 p-2.5 flex flex-col justify-between text-start cursor-pointer hover:outline hover:outline-2 hover:outline-white/80"
                    style={{ background: METRO_TILE_COLORS[idx % METRO_TILE_COLORS.length] }}
                  >
                    {renderEntryIcon(entry, 28)}
                    <span className="text-[11.5px] font-normal leading-tight line-clamp-2">{entry.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative z-10 shrink-0 pt-2 border-t border-white/15 flex items-center justify-between text-xs opacity-90">
          <button
            type="button"
            data-testid="win8-all-apps-btn"
            onClick={() => setWin8AllApps((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/12 hover:bg-white/22 cursor-pointer font-medium"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" strokeOpacity="0.65" />
              <path d={win8AllApps ? 'M5 9.5L8 6.5l3 3' : 'M5 6.5L8 9.5l3-3'} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>
              {win8AllApps
                ? isFa ? 'بازگشت به Start' : 'Back to Start'
                : isFa ? 'همه برنامه‌ها' : 'All Apps'}
            </span>
          </button>
          <span className="text-[11px] opacity-80">{isFa ? 'برای منوی Charms موس را به گوشه راست ببرید' : 'Hover right corner for Charms Bar'}</span>
        </div>
        {startCtxPortal}
      </div>
    );
  }

  // 6. Windows 10: Sharp Acrylic Start Menu (Left Rail + A-Z List + Live Tiles)
  if (era === '10') {
    const isLight = win10Variant === 'Light';
    return (
      <>
        {backdrop}
        <div
          data-testid="win10-start-menu"
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed left-0 bottom-[40px] w-[560px] max-w-[96vw] flex shadow-2xl border select-none text-xs ${
            isCompactViewport ? 'max-h-[74dvh] overflow-y-auto overflow-x-auto' : 'h-[430px]'
          }`}
          style={{
            zIndex: Z_LAYERS.startMenu,
            background: isLight ? 'rgba(242, 242, 242, 0.96)' : 'rgba(28, 28, 28, 0.95)',
            color: isLight ? '#111827' : '#FFFFFF',
            borderColor: isLight ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.14)',
            backdropFilter: 'blur(18px)',
          }}
        >
          {/* Left Expandable Hamburger Rail */}
          <div
            className={`${win10RailExpanded ? 'w-44' : 'w-12'} flex flex-col justify-between py-2 border-e border-white/10 shrink-0 relative transition-[width] duration-200 overflow-visible`}
          >
            <div className="flex flex-col w-full">
              <button
                type="button"
                data-testid="win10-start-hamburger"
                title={isFa ? 'باز / بسته کردن نوار شروع' : 'Expand navigation rail'}
                onClick={() => setWin10RailExpanded((v) => !v)}
                className="w-full h-10 px-3.5 flex items-center gap-3 hover:bg-white/15 cursor-pointer overflow-hidden"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0" aria-hidden="true">
                  <path d="M2 4h12M2 8h12M2 12h12" />
                </svg>
                {win10RailExpanded && (
                  <span className="text-[11px] font-bold tracking-wider uppercase truncate">
                    {isFa ? 'شروع' : 'START'}
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-col gap-0.5 w-full">
              <button
                type="button"
                title={userName}
                onClick={() => {
                  closeMenu();
                  setProfileOpen(true);
                }}
                className="w-full h-10 px-2.5 flex items-center gap-2.5 hover:bg-white/15 cursor-pointer overflow-hidden"
              >
                <span className="w-7 h-7 rounded-full overflow-hidden border border-white/40 shrink-0">
                  <EraAvatarSvg era={era} avatarId={userAvatarId} displayName={userName} size={28} />
                </span>
                {win10RailExpanded && <span className="truncate text-[11px] font-medium">{userName}</span>}
              </button>
              <button
                type="button"
                title={isFa ? 'اسناد' : 'Documents'}
                onClick={() => openSystemFolder(VFS_IDS.documents)}
                className="w-full h-9 px-3.5 flex items-center gap-3 hover:bg-white/15 cursor-pointer overflow-hidden"
              >
                <EraIcon kind="documents" size={18} className="shrink-0" />
                {win10RailExpanded && <span className="truncate text-[11px]">{isFa ? 'اسناد' : 'Documents'}</span>}
              </button>
              <button
                type="button"
                title={isFa ? 'تصاویر' : 'Pictures'}
                onClick={() => openSystemFolder(VFS_IDS.pictures)}
                className="w-full h-9 px-3.5 flex items-center gap-3 hover:bg-white/15 cursor-pointer overflow-hidden"
              >
                <EraIcon kind="pictures" size={18} className="shrink-0" />
                {win10RailExpanded && <span className="truncate text-[11px]">{isFa ? 'تصاویر' : 'Pictures'}</span>}
              </button>
              <button
                type="button"
                title={isFa ? 'تنظیمات' : 'Settings'}
                onClick={() => {
                  closeMenu();
                  open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
                }}
                className="w-full h-9 px-3.5 flex items-center gap-3 hover:bg-white/15 cursor-pointer overflow-hidden"
              >
                <EraIcon kind="settings" size={18} className="shrink-0" />
                {win10RailExpanded && <span className="truncate text-[11px]">{isFa ? 'تنظیمات' : 'Settings'}</span>}
              </button>
              <button
                type="button"
                data-testid="win10-start-power-btn"
                title={isFa ? 'قدرت و خروج' : 'Power'}
                onClick={() => setWin10PowerMenu((v) => !v)}
                className="w-full h-9 px-3.5 flex items-center gap-3 hover:bg-red-600 hover:text-white cursor-pointer overflow-hidden"
              >
                <span className="shrink-0 flex items-center justify-center"><PowerGlyphSvg /></span>
                {win10RailExpanded && <span className="truncate text-[11px]">{isFa ? 'خاموش کردن' : 'Power'}</span>}
              </button>
            </div>

            {win10PowerMenu && (
              <div
                className="w-40 py-1 border shadow-2xl text-xs"
                style={{
                  position: 'absolute',
                  bottom: 8,
                  left: isFa ? 'auto' : '100%',
                  right: isFa ? '100%' : 'auto',
                  background: isLight ? '#FFFFFF' : '#252525',
                  borderColor: accentColor,
                  zIndex: 25,
                }}
              >
                {[
                  { label: isFa ? 'خواب (Sleep)' : 'Sleep', action: triggerSleep },
                  { label: isFa ? 'قفل صفحه' : 'Lock', action: () => { closeMenu(); setLockOpen(true); } },
                  { label: isFa ? 'خاموش کردن' : 'Shut down', action: () => { closeMenu(); setShutDownOpen(true); } },
                  { label: isFa ? 'راه‌اندازی مجدد' : 'Restart', action: handleRestartDirect },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={opt.action}
                    className="w-full text-start px-3 py-1.5 hover:bg-white/15 cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Middle Alphabetical App List */}
          <div className="w-52 overflow-y-auto pt-3 pb-4 px-2 border-e border-white/10">
            {alphaGroups.map(([letter, list]) => (
              <div key={letter} className="mb-2">
                <div className="px-2 py-0.5 text-[11px] font-bold opacity-70">{letter}</div>
                {list.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={entry.onLaunch}
                    onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                    className="w-full flex items-center gap-2.5 px-2 py-1.5 hover:text-white text-start cursor-pointer"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = accentColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    {renderEntryIcon(entry, 18)}
                    <span className="truncate">{entry.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>

          {/* Right Live Tiles Grid (Authentic Fluent Blue #0078D7 + Animated Flip Tiles) */}
          <div className="flex-1 p-3 overflow-y-auto">
            <div className="text-[11px] font-semibold opacity-75 mb-2">
              {isFa ? 'کاشی‌های زنده و بهره‌وری' : 'Productivity & Live Tiles'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {entries.slice(0, 6).map((entry, idx) => {
                const tileBlue = accentColor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(accentColor) && accentColor.toLowerCase() !== '#ea580c' && accentColor.toLowerCase() !== '#f97316' ? accentColor : '#0078D7';
                const isWeatherTile = idx === 1;
                const flipOn = liveTick % 2 === 1;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      if (isWeatherTile && flipOn && !sysSettings.privacyLocation) {
                        closeMenu();
                        open('controlpanel', { initialSection: 'privacy' }, { w: 860, h: 580 });
                      } else {
                        entry.onLaunch();
                      }
                    }}
                    onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                    className="h-20 hover:brightness-110 text-white p-2.5 flex flex-col justify-between text-start cursor-pointer transition-all duration-500 overflow-hidden"
                    style={{ background: tileBlue }}
                  >
                    {isWeatherTile && flipOn ? (
                      sysSettings.privacyLocation ? (
                        <>
                          <div className="text-[10px] opacity-85 uppercase tracking-wide">
                            {isFa ? 'تهران • زنده' : 'Tehran · Live'}
                          </div>
                          <div className="flex items-baseline justify-between w-full">
                            <span className="text-xl font-light leading-none">22°C</span>
                            <span className="text-[10px] opacity-90">{isFa ? 'آفتابی' : 'Sunny'}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[10px] opacity-90 font-semibold">
                            {isFa ? 'موقعیت مکانی خاموش' : 'Location off'}
                          </div>
                          <div className="text-[9.5px] opacity-80 leading-tight">
                            {isFa ? 'فعال‌سازی در تنظیمات' : 'Enable in Settings'}
                          </div>
                        </>
                      )
                    ) : (
                      <>
                        {renderEntryIcon(entry, 24)}
                        <span className="text-[11px] truncate">{entry.label}</span>
                      </>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  setPersonalizeOpen(true);
                }}
                className="col-span-2 h-20 bg-[#0063B1] hover:brightness-110 text-white p-2.5 flex flex-col justify-between text-start cursor-pointer transition-all duration-500"
              >
                <div className="text-[10.5px] opacity-85">
                  {liveTick % 2 === 0
                    ? isFa ? 'موزه ویندوز · نسخه کلکسیونی' : 'Windows Museum · Live Tile'
                    : isFa ? 'شخصی‌سازی ویندوز ۱۰' : 'Personalization Studio'}
                </div>
                <div className="text-sm font-semibold">
                  {liveTick % 2 === 0
                    ? isFa ? '۹ نسل زنده • ۱۴ وب‌سایت تاریخی' : '9 Living Eras · 14 Historical Websites'
                    : isFa ? 'رنگ تاکیدی، حالت روشن/تیره و والپیپر' : 'Accent Color, Dark/Light & Wallpapers'}
                </div>
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // 7. Windows 11: Centered Floating Fluent 2 Mica Start Menu
  const isDark11 = win11Variant === 'Dark';
  return (
    <>
      {backdrop}
      <div
        data-testid="win11-start-menu"
        dir={isFa ? 'rtl' : 'ltr'}
        onPointerDown={(e) => e.stopPropagation()}
        className={`fixed left-1/2 -translate-x-1/2 bottom-[58px] w-[540px] max-w-[95vw] rounded-2xl shadow-2xl border select-none text-xs flex flex-col gap-4 ${
          isCompactViewport ? 'p-3.5 max-h-[75dvh] overflow-y-auto' : 'p-5'
        }`}
        style={{
          zIndex: Z_LAYERS.startMenu,
          background: 'var(--menu-bg)',
          color: 'var(--menu-fg)',
          borderColor: isDark11 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
          backdropFilter: 'blur(28px)',
        }}
      >
        <input
          type="text"
          data-testid="win11-start-search"
          placeholder={isFa ? 'جستجوی برنامه‌ها، تنظیمات و فایل‌ها...' : 'Search for apps, settings, and documents'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && search.trim()) {
              e.preventDefault();
              if (filtered.apps[0]) filtered.apps[0].onLaunch();
              else if (filtered.files[0]) {
                closeMenu();
                openNode(filtered.files[0]);
              }
            }
          }}
          className="w-full px-4 py-2 rounded-full border outline-none text-xs select-text"
          style={{
            background: isDark11 ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
            borderColor: isDark11 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.15)',
            color: 'inherit',
          }}
        />

        {search.trim() ? (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            <div className="font-semibold opacity-70 px-2">{isFa ? 'نتایج جستجو' : 'Results'}</div>
            {filtered.apps.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={entry.onLaunch}
                onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sky-500/15 text-start cursor-pointer"
              >
                {renderEntryIcon(entry, 22)}
                <span className="font-medium">{entry.label}</span>
              </button>
            ))}
            {filtered.files.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  closeMenu();
                  openNode(f);
                }}
                className="w-full flex items-center gap-3 px-3 py-1.5 rounded-lg hover:bg-sky-500/15 text-start cursor-pointer"
              >
                <EraIcon kind="text" size={20} />
                <span>{f.name}</span>
              </button>
            ))}
          </div>
        ) : win11AllApps ? (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="font-semibold">{isFa ? 'همه برنامه‌ها' : 'All apps'}</span>
              <button
                type="button"
                onClick={() => setWin11AllApps(false)}
                className="px-2 py-0.5 rounded bg-black/10 hover:bg-black/20 cursor-pointer"
              >
                {isFa ? '‹ بازگشت' : '‹ Back'}
              </button>
            </div>
            {entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={entry.onLaunch}
                onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                className="w-full flex items-center gap-3 px-3 py-1.5 rounded-lg hover:bg-sky-500/15 text-start cursor-pointer"
              >
                {renderEntryIcon(entry, 20)}
                <span>{entry.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between px-2 mb-2">
                <span className="font-semibold">{isFa ? 'برنامه‌های سنجاق‌شده' : 'Pinned'}</span>
                <button
                  type="button"
                  onClick={() => setWin11AllApps(true)}
                  className="text-[11px] px-2 py-0.5 rounded bg-black/5 hover:bg-black/15 cursor-pointer"
                >
                  {isFa ? 'همه برنامه‌ها ›' : 'All apps ›'}
                </button>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                {entries.slice(0, 12).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={entry.onLaunch}
                    onContextMenu={(e) => openStartItemMenu(e, { appId: entry.appId, label: entry.label, onLaunch: entry.onLaunch })}
                    className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-sky-500/15 cursor-pointer transition-transform active:scale-95"
                  >
                    {renderEntryIcon(entry, 26)}
                    <span className="text-[10px] text-center leading-tight whitespace-nowrap truncate w-full">
                      {formatWin11Label(entry.label)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="px-2 mb-2 font-semibold">{isFa ? 'فایل‌های اخیر و پیشنهادی' : 'Recommended'}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {recentDocs.slice(0, 4).map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => {
                      closeMenu();
                      openNode(file);
                    }}
                    onContextMenu={(e) =>
                      openStartItemMenu(e, {
                        label: file.name,
                        fileId: file.id,
                        parentId: file.parentId ?? undefined,
                        onLaunch: () => openNode(file),
                      })
                    }
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-sky-500/15 text-start cursor-pointer"
                  >
                    <EraFileIcon era="11" node={file} size={22} />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{file.name}</div>
                      <div className="text-[10px] opacity-60">
                        {isFa ? 'فایل مشترک در زمان (VFS)' : 'Recently modified in VFS'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="flex items-center justify-between pt-3 px-2 border-t border-black/10 relative">
          <button
            type="button"
            onClick={() => {
              closeMenu();
              setProfileOpen(true);
            }}
            className="flex items-center gap-2.5 px-2 py-1 rounded-lg hover:bg-sky-500/15 cursor-pointer"
          >
            <EraAvatarSvg era={era} avatarId={userAvatarId} displayName={userName} size={28} />
            <span className="font-medium">{userName}</span>
          </button>

          <button
            type="button"
            title={isFa ? 'گزینه‌های خاموش کردن' : 'Power'}
            onClick={() => setWin11PowerMenu((v) => !v)}
            className="w-8 h-8 rounded-lg hover:bg-red-500/20 flex items-center justify-center text-sm cursor-pointer"
          >
            <PowerGlyphSvg />
          </button>

          {win11PowerMenu && (
            <div
              className="w-44 rounded-xl p-1.5 border shadow-2xl text-xs"
              style={{
                position: 'absolute',
                bottom: '100%',
                right: isFa ? 'auto' : 8,
                left: isFa ? 8 : 'auto',
                marginBottom: 8,
                background: 'var(--menu-bg)',
                borderColor: isDark11 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)',
                backdropFilter: 'blur(24px)',
                zIndex: 25,
              }}
            >
              {[
                { label: isFa ? 'خواب (Sleep)' : 'Sleep', action: () => { closeMenu(); minimizeAll(); } },
                { label: isFa ? 'قفل صفحه (Hello)' : 'Lock', action: () => { closeMenu(); setLockOpen(true); } },
                { label: isFa ? 'خاموش کردن' : 'Shut down', action: () => { closeMenu(); setShutDownOpen(true); } },
                { label: isFa ? 'راه‌اندازی مجدد' : 'Restart', action: handleRestartDirect },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={opt.action}
                  className="w-full text-start px-3 py-1.5 rounded-lg hover:bg-sky-500/15 cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
