import React, { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { soundEngine } from './audio/soundEngine';
import { AboutModal } from './components/AboutModal';
import { AchievementsModal } from './components/AchievementsModal';
import { AltTabSwitcher } from './components/AltTabSwitcher';
import { ChronoDock } from './components/ChronoDock';
import { DesktopCanvas } from './components/DesktopCanvas';
import { DesktopSelectionBox } from './components/DesktopSelectionBox';
import { DesktopStickyNotesLayer } from './components/DesktopStickyNotesLayer';
import { WindowErrorBoundary } from './components/WindowErrorBoundary';
import { SoundRecorderApp, openSoundRecorder } from './apps/SoundRecorderApp';
import { WordPadApp, openWordPad } from './apps/WordPadApp';
import { CharMapApp, openCharMap } from './apps/CharMapApp';
import { SolitaireApp, openSolitaire } from './apps/games/SolitaireApp';
import { HoverGameApp } from './apps/games/HoverGameApp';
import { SkiFreeApp, openSkiFree } from './apps/games/SkiFreeApp';
import { ArchiveStudioApp, openArchiveStudio } from './apps/ArchiveStudioApp';
import { RetroMessengerApp, openRetroMessenger } from './apps/RetroMessengerApp';
import { QuestsPassportApp, openQuestsPassport } from './apps/QuestsPassportApp';
import { ReversiApp, openReversi } from './apps/games/ReversiApp';
import { CardfileApp, openCardfile } from './apps/CardfileApp';
import { Calendar1985App } from './apps/Calendar1985App';
import { ClipboardViewerApp } from './apps/ClipboardViewerApp';
import { SysEditApp } from './apps/SysEditApp';
import { SpoolerApp } from './apps/SpoolerApp';
import { MacroRecorderApp } from './apps/MacroRecorderApp';
import { RetroClockApp, openRetroClock } from './apps/RetroClockApp';
import { SpacePinballApp, openSpacePinball } from './apps/games/SpacePinballApp';
import { MovieMakerApp, openMovieMaker } from './apps/MovieMakerApp';
import { EraGuidedTourApp, openEraGuidedTour } from './apps/EraGuidedTourApp';
import { PurblePlaceApp, openPurblePlace } from './apps/games/PurblePlaceApp';
import { ChessTitansApp, openChessTitans } from './apps/games/ChessTitansApp';
import { InkBallApp } from './apps/games/InkBallApp';
import { MahjongTitansApp } from './apps/games/MahjongTitansApp';
import { TinkerApp } from './apps/games/TinkerApp';
import { HeartsApp } from './apps/games/HeartsApp';
import { OutlookExpressMailApp } from './apps/OutlookExpressMailApp';
import { VistaPhotoGalleryApp } from './apps/VistaPhotoGalleryApp';
import { MobilityCenterApp } from './apps/MobilityCenterApp';
import { CommandPaletteModal, openCommandPalette } from './components/CommandPaletteModal';
import { DxDiagAndSysInfoApp } from './apps/DxDiagAndSysInfoApp';
import { OnScreenKeyboardApp } from './apps/OnScreenKeyboardApp';
import { RetroEasterEggModal, openRetroEasterEgg } from './components/RetroEasterEggModal';
import { DialUpNetworkingApp, openDialUpNetworking } from './apps/DialUpNetworkingApp';
import { PrintersFolderApp, openPrintersFolder } from './apps/PrintersFolderApp';
import { FindFilesApp, openFindFiles } from './apps/FindFilesApp';
import { ScanDiskApp, openScanDisk } from './apps/ScanDiskApp';
import { GamesExplorerApp, openGamesExplorer } from './apps/GamesExplorerApp';
import { EraWelcomeHubApp } from './apps/EraWelcomeHubApp';
import { EventViewerApp } from './apps/EventViewerApp';
import { MsConfigApp } from './apps/MsConfigApp';
import { WeiBenchmarkModal } from './components/WeiBenchmarkModal';
import { XpCascadeSandboxApp } from './apps/XpCascadeSandboxApp';
import { UacSecureDesktopModal } from './components/UacSecureDesktopModal';
import { SoundSchemeStudioModal } from './components/SoundSchemeStudioModal';
import { clearUacRequest } from './system/uacStore';
import { XpAccountPictureModal } from './components/XpAccountPictureModal';
import { Win9xShutDownExperience } from './components/Win9xShutDownExperience';
import { Win98ChannelBar } from './components/Win98ChannelBar';
import { SnippingToolApp, openSnippingTool } from './apps/SnippingToolApp';
import { MediaCenterApp, openMediaCenter } from './apps/MediaCenterApp';
import {
  VistaDreamSceneLayer,
  VistaDreamScenePickerModal,
  openDreamScenePicker,
} from './components/VistaDreamSceneLayer';
import { ClipboardHistoryOverlay } from './components/ClipboardHistoryOverlay';
import { WinXPowerMenu, openWinXPowerMenu } from './components/WinXPowerMenu';
import { Win11CopilotPanel, toggleWin11Copilot } from './components/Win11CopilotPanel';
import { initClipboardCopyCapture, toggleClipboardHistory } from './system/clipboardStore';
import { Win31ProgramManagerModal, openWin31ProgramManager } from './components/Win31ProgramManager';
import { recordEraVisitForQuest, completeQuest } from './system/questsStore';
import { RegMergeConfirmModal } from './apps/regedit/RegEdit';
import { openStickyNotesManager } from './system/stickyNotesStore';
import { DesignXRayOverlay } from './components/DesignXRayOverlay';
import { EraBootScreen } from './components/EraBootScreen';
import { EraCompanions } from './components/EraCompanions';
import { EraInteractiveGuide } from './components/EraInteractiveGuide';
import { EraLockScreen } from './system/EraLockScreen';
import { NotificationCenterDrawer } from './system/NotificationCenterDrawer';
import { EraNotificationCenter } from './components/EraNotificationCenter';
import { EraPowerDialog } from './components/EraPowerDialog';
import { EraScreensaver } from './components/EraScreensaver';
import { EraSetupWizard } from './components/EraSetupWizard';
import { EraBiosUtility } from './components/EraBiosUtility';
import { EraSearchCompanion } from './components/EraSearchCompanion';
import { EraSystemPropertiesDialog } from './components/EraSystemPropertiesDialog';
import { EvolutionTimelapse } from './components/EvolutionTimelapse';
import { FreezeGlitchOverlay } from './components/FreezeGlitchOverlay';
import { FloppyDriveModal } from './components/FloppyDriveModal';
import { IntroCinematicOverlay } from './components/IntroCinematicOverlay';
import { MonitorBezelWrapper } from './components/MonitorBezelWrapper';
import { MobileMuseumCompanion } from './components/MobileMuseumCompanion';
import { SystemSettingsProvider, useSystemSettings } from './system/systemSettingsStore';
import { VfsProvider, redoVfs, undoVfs } from './system/vfsStore';
import { ViewportProvider, useViewport } from './system/viewportEngine';
import { VfsFileViewerModal } from './apps/explorer/VfsFileViewerModal';
import { FilePropertiesDialog } from './apps/explorer/FilePropertiesDialog';
import { ShellActionModals } from './apps/explorer/ShellActionModals';
import { LiveOsEffectsLayer } from './system/LiveOsEffectsLayer';
import { useDesktopStore } from './kernel/desktopStore';
import {
  parseInitialDeepLink,
  syncEraUrlAndChrome,
} from './system/eraUrlSync';
import { loadUserProfile } from './data/eraAvatars';
import { ACHIEVEMENT_DEFS, useRealismStore } from './components/realismStore';
import { downloadEraCollectorCard } from './system/CollectorCardExporter';
import { CollectorCardStudioModal } from './system/CollectorCardStudioModal';
import { downloadDesktopSnapshotPng, downloadWallpaperPng } from './system/nostalgiaExporter';
import { StickyKeysDialog } from './components/StickyKeysDialog';
import { RetroArchiveTrialDialog } from './components/RetroArchiveTrialDialog';
import { TaskbarContextMenu } from './components/TaskbarContextMenu';
import { UserProfileModal } from './system/UserProfileModal';
import { WelcomeOverlay } from './components/WelcomeOverlay';
import { WindowLayer } from './components/WindowLayer';
import { getEraCursorClass, injectEraCursorStyles } from './shell/eraCursors';
import { Flip3DOverlay } from './shell/Flip3DOverlay';
import { TaskSwitcherOverlay } from './system/TaskSwitcherOverlay';
import { KeyboardShortcutsOverlay } from './shell/KeyboardShortcutsOverlay';
import { useEraKeyboard } from './shell/useEraKeyboard';
import { Win8CharmsBar } from './shell/Win8CharmsBar';
import { WindowPhysicsOverlay } from './shell/WindowPhysics';
import { EraPersonalizeModal } from './shell/EraPersonalizeModal';
import { Win7DesktopGadgets } from './shell/Win7DesktopGadgets';
import { EraBSOD } from './system/EraBSOD';
import { EraFileCopyDialog } from './system/EraFileCopyDialog';
import { EraNotificationToast, emitOsNotification } from './system/EraNotificationToast';
import { EraRecycleBin } from './system/EraRecycleBin';
import { EraRunDialog } from './system/EraRunDialog';
import { EraSystemDialogs } from './system/EraSystemDialogs';
import { EraTaskManager } from './system/EraTaskManager';
import { MouseEffectsOverlay, MousePropertiesDialog } from './system/MousePropertiesDialog';
import { useVFS, VFS_IDS } from './kernel/vfs';
import './styles/eraCursors.css';
import type { CapabilityActionId, GuidedJourneyDef } from './data/featureRegistry';
import type { EraId } from './kernel/types';
import { ERA_THEME_VARIANTS, resolveEraTokens } from './eras';
import { EraShell } from './eras/EraShell';
import { EraWallpaperCanvas } from './eras/wallpapers';
import { BootMenu } from './hardware/BootMenu';
import { Clippy } from './hardware/Clippy';
import { CRTOverlay } from './hardware/CRTOverlay';
import { DialUpModal } from './hardware/DialUpModal';
import { FreezeTrailCanvas } from './hardware/FreezeTrailCanvas';
import { SafeModeOverlay } from './hardware/SafeMode';
import { Screensavers } from './hardware/Screensavers';
import { UACModal } from './hardware/UACModal';
import { useGlobalHotkeys } from './kernel/hotkeys';
import { eraRegPath, getValue, useEraSetting, useRegistry, useSimSetting } from './kernel/registry';
import { useSystem } from './kernel/system';
import { useWindowManager } from './kernel/windowManager';
import { Z_LAYERS } from './kernel/zLayers';

const AppInner: React.FC = () => {
  const era = useSystem((s) => s.era);
  const xray = useSystem((s) => s.xray);
  const safeMode = useSystem((s) => s.safeMode);
  const degaussing = useSystem((s) => s.degaussing);
  const bsodOpen = useSystem((s) => s.bsodOpen);
  const aeroPeek = useSystem((s) => s.aeroPeek);
  const activeWinId = useWindowManager((s) => s.activeId);
  const altTab = useGlobalHotkeys();
  useEraKeyboard();
  const [shutterFlash, setShutterFlash] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [collectorStudioOpen, setCollectorStudioOpen] = useState(false);
  const [collectorStudioEra, setCollectorStudioEra] = useState<EraId | undefined>(undefined);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [win1DockClearance, setWin1DockClearance] = useState(0);
  const [xpSafeMode, setXpSafeMode] = useState(false);
  const vp = useViewport();

  useEffect(() => {
    const onXpSafe = (ev: Event) => {
      const next = Boolean((ev as CustomEvent<boolean>).detail);
      setXpSafeMode(next);
    };
    window.addEventListener('wes:xp-safe-mode', onXpSafe);
    return () => {
      window.removeEventListener('wes:xp-safe-mode', onXpSafe);
    };
  }, []);

  useEffect(() => {
    if (era !== 'xp') {
      setXpSafeMode(false);
    }
  }, [era]);

  useEffect(() => {
    const measure = () => {
      const dock = document.querySelector<HTMLElement>('[data-testid="chrono-dock"]');
      if (!dock) {
        setWin1DockClearance(0);
        return;
      }
      const rect = dock.getBoundingClientRect();
      setWin1DockClearance(rect.height > 12 ? Math.round(rect.bottom + 4) : 0);
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    const dockEl = document.querySelector('[data-testid="chrono-dock"]');
    if (ro && dockEl) ro.observe(dockEl);
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(measure) : null;
    if (mo && document.body) mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [era]);
  const isCompactViewport = vp.isCompactViewport;
  const [forceDesktopOnMobile, setForceDesktopOnMobile] = useState<boolean>(false);
  const showMobileCompanion = isCompactViewport && !forceDesktopOnMobile;
  const lang = useRealismStore((s) => s.lang);
  const [discoveredFeatures, setDiscoveredFeatures] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('win_sim_discovered_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const openCollectorStudio = (targetEra?: EraId) => {
    setCollectorStudioEra(targetEra ?? useSystem.getState().era);
    setCollectorStudioOpen(true);
  };

  const handleLaunchClassicSite = (url: string, targetEra: EraId) => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
    } catch {
      /* ignore */
    }
    const sys = useSystem.getState();
    const prevEra = sys.era;
    if (targetEra !== prevEra) {
      sys.switchEra(targetEra);
    }
    const delayMs = targetEra !== prevEra && sys.authenticBoot ? 2450 : 120;
    window.setTimeout(() => {
      useWindowManager.getState().open('browser', { url });
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('wes:browser-navigate', { detail: { url } }));
      }, 60);
    }, delayMs);
  };

  const markFeatureDiscovered = (featureId: string) => {
    setDiscoveredFeatures((prev) => {
      if (prev.includes(featureId)) return prev;
      const next = [...prev, featureId];
      try {
        localStorage.setItem('win_sim_discovered_v1', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // Global Esc stack hygiene: close ONLY the single top-most modal overlay
  useEffect(() => {
    const onEscCapture = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (collectorStudioOpen) {
        e.preventDefault();
        e.stopPropagation();
        setCollectorStudioOpen(false);
        return;
      }
      if (resetConfirmOpen) {
        e.preventDefault();
        e.stopPropagation();
        setResetConfirmOpen(false);
        return;
      }
      if (aboutOpen) {
        e.preventDefault();
        e.stopPropagation();
        setAboutOpen(false);
        return;
      }
      if (useRealismStore.getState().profileOpen) {
        e.preventDefault();
        e.stopPropagation();
        useRealismStore.getState().setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onEscCapture, true);
    return () => window.removeEventListener('keydown', onEscCapture, true);
  }, [collectorStudioOpen, resetConfirmOpen, aboutOpen]);

  useEffect(() => {
    const onShutter = () => {
      setShutterFlash(true);
      window.setTimeout(() => setShutterFlash(false), 220);
    };
    window.addEventListener('winsim:shutter-flash', onShutter);
    return () => window.removeEventListener('winsim:shutter-flash', onShutter);
  }, []);

  // Phase 5A-R1: Unify Run commands -> ONE <ControlPanelApp /> (w >= 860x580)
  useEffect(() => {
    let prevHead = useRealismStore.getState().runHistory[0] ?? '';
    return useRealismStore.subscribe((state) => {
      const nextHead = state.runHistory[0] ?? '';
      if (nextHead === prevHead) return;
      prevHead = nextHead;
      const cmd = nextHead.trim().toLowerCase();
      const curEra = useSystem.getState().era;
      const isFa = state.lang === 'fa';
      if (cmd === 'control' || cmd === 'control.exe') {
        state.setRunOpen(false);
        state.setPersonalizeOpen(false);
        useWindowManager.getState().open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
      } else if (cmd === 'devmgmt.msc') {
        state.setRunOpen(false);
        useWindowManager.getState().open('controlpanel', { initialSection: 'device-manager' }, { w: 860, h: 580 });
      } else if (cmd === 'wscui.cpl') {
        state.setRunOpen(false);
        if (curEra === 'xp') {
          useWindowManager.getState().open('controlpanel', { initialSection: 'security-center' }, { w: 860, h: 580 });
        } else {
          emitOsNotification({
            title: isFa ? 'مرکز امنیت ویندوز (wscui.cpl)' : 'Windows Security Center (wscui.cpl)',
            body: isFa
              ? 'مرکز امنیت ویندوز نخستین‌بار در Windows XP SP2 (۲۰۰۴) معرفی شد!'
              : 'Windows Security Center debuted exclusively in Windows XP SP2 (2004).',
            appName: 'Control Panel',
            iconKind: 'system',
          });
        }
      } else if (cmd === 'windowsdefender:' || cmd === 'msascui') {
        state.setRunOpen(false);
        if (curEra === 'vista' || curEra === '7' || curEra === '8' || curEra === '10' || curEra === '11') {
          useWindowManager.getState().open('controlpanel', { initialSection: 'defender' }, { w: 860, h: 580 });
        } else if (curEra === 'xp') {
          useWindowManager.getState().open('controlpanel', { initialSection: 'security-center' }, { w: 860, h: 580 });
        } else {
          emitOsNotification({
            title: isFa ? 'ویندوز دیفندر (Windows Defender)' : 'Windows Defender',
            body: isFa
              ? 'ویندوز دیفندر از نسل Windows Vista (۲۰۰۷) به صورت پیش‌فرض در ویندوز عرضه شد!'
              : 'Built-in Windows Defender debuted in Windows Vista (2007).',
            appName: 'Windows Security',
            iconKind: 'system',
          });
        }
      } else if (cmd === 'ms-settings:') {
        state.setRunOpen(false);
        if (curEra === '8') {
          useWindowManager.getState().open('controlpanel', { initialSection: 'pc-settings' }, { w: 860, h: 580 });
        } else {
          useWindowManager.getState().open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
        }
      }
    });
  }, []);

  // Phase 5A-R1: Redirect legacy appId === 'settings' -> unified 'controlpanel' & enforce comfortable min bounds
  useEffect(() => {
    const redirectedIds = new Set<string>();
    const sizedIds = new Set<string>();
    return useWindowManager.subscribe((wm) => {
      for (const win of wm.windows) {
        if (win.appId === 'settings' && !redirectedIds.has(win.id)) {
          redirectedIds.add(win.id);
          window.setTimeout(() => {
            useWindowManager.getState().forceClose(win.id);
            useWindowManager.getState().open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
          }, 0);
        } else if (win.appId === 'controlpanel' && !sizedIds.has(win.id)) {
          sizedIds.add(win.id);
          const targetW = Math.min(Math.max(win.w, 860), Math.max(360, window.innerWidth - 24));
          const targetH = Math.min(Math.max(win.h, 580), Math.max(360, window.innerHeight - 64));
          if (targetW > win.w || targetH > win.h) {
            const x = Math.max(8, Math.min(win.x, window.innerWidth - targetW - 8));
            const y = Math.max(8, Math.min(win.y, window.innerHeight - targetH - 48));
            window.setTimeout(() => {
              useWindowManager.getState().setBounds(win.id, { x, y, w: targetW, h: targetH });
            }, 0);
          }
        }
      }
    });
  }, []);

  const hwAcousticsEnabled = useRealismStore((s) => s.hwAcousticsEnabled);
  const shellRestarting = useRealismStore((s) => s.shellRestarting);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const recordVisitedEra = useRealismStore((s) => s.recordVisitedEra);

  const defaultVariant = ERA_THEME_VARIANTS[era][0] ?? 'Default';
  const [themeVariant] = useEraSetting(era, 'ThemeVariant', defaultVariant);
  const [nightLight] = useSimSetting<number>('NightLight', 0);
  const [, setCrtBezel] = useSimSetting<number>('CRTBezel', 0);
  const [brightnessReg] = useSimSetting<number>('ScreenBrightness', 100);
  const [aeroGlass] = useSimSetting<number>('EnableAeroGlass', 1);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [soundVolume] = useSimSetting<number>('SoundVolume', 70);
  const [muted] = useSimSetting<number>('Muted', 0);

  const win95Scheme = useRealismStore((s) => s.win95Scheme);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const aeroGlassAlpha = useRealismStore((s) => s.aeroGlassAlpha);
  const accentColor = useRealismStore((s) => s.accentColor);

  // Phase 5A-R1: Live CSS custom property sync from authentic Control Panels
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--aero-glass-tint', aeroGlassTint);
    root.style.setProperty('--aero-transparency', String(aeroGlassAlpha));
    root.style.setProperty('--win8-accent', accentColor);
    root.style.setProperty('--win10-accent', accentColor);
    root.style.setProperty('--win11-accent', accentColor);
    try {
      const pat = localStorage.getItem('win_sim_win8_pattern');
      if (pat) root.style.setProperty('--win8-start-pattern', pat);
    } catch {
      /* ignore */
    }
  }, [aeroGlassTint, aeroGlassAlpha, accentColor]);

  const prevDarkModeRef = useRef<number>(darkMode);
  const [cursorBusy, setCursorBusy] = useState(false);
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
    try {
      if (localStorage.getItem('wes.defaultsMigratedV3') !== '1') {
        localStorage.setItem('wes.defaultsMigratedV3', '1');
        useSystem.getState().setAuthenticBoot(true);
        setCrtBezel(0);
        useRealismStore.getState().setBezelEnabled(false);
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase 5M: ViewportProvider automatically manages --wm-vh, --wm-kb-inset & isCompactViewport

  // Phase 4B-10: Hydrate initial deep-link (?era=...&lang=...) once on load
  const deepLinkAppliedRef = useRef(false);
  useEffect(() => {
    if (deepLinkAppliedRef.current) return;
    deepLinkAppliedRef.current = true;
    const parsed = parseInitialDeepLink();
    if (parsed.lang) {
      useRealismStore.getState().setLang(parsed.lang);
    }
    if (parsed.win9xEdition) {
      setWin9xEdition(parsed.win9xEdition);
    }
    if (parsed.win8Edition) {
      setWin8Edition(parsed.win8Edition);
    }
    if (parsed.hasExplicitEra && parsed.era) {
      useSystem.getState().switchEra(parsed.era);
      try {
        sessionStorage.setItem('wes.welcomeSeen', '1');
      } catch {
        /* ignore */
      }
    }
  }, []);

  // Phase 4B-10: Live URL, <title>, and <meta name="theme-color"> sync (desktop mode)
  useEffect(() => {
    if (showMobileCompanion) return;
    syncEraUrlAndChrome({
      era,
      win9xEdition,
      win8Edition,
      lang,
      updateUrl: true,
    });
  }, [era, win9xEdition, win8Edition, lang, showMobileCompanion]);

  const handlePerformResetDesktop = () => {
    useDesktopStore.getState().resetPositions();
    useDesktopStore.getState().clearSelection();
    useVFS.getState().emptyRecycleBin();
    useSystem.getState().setAuthenticBoot(true);
    setCrtBezel(0);
    useRealismStore.getState().setBezelEnabled(false);
    setResetConfirmOpen(false);
    window.dispatchEvent(new CustomEvent('winsim:desktop-refresh'));
    const isPersian = useRealismStore.getState().lang === 'fa';
    useRealismStore.getState().pushNotification(
      isPersian ? 'دسکتاپ بازنشانی شد' : 'Desktop Reset Complete',
      isPersian
        ? 'چیدمان آیکون‌ها، سطل زباله و تنظیمات نمایشگر به حالت پیش‌فرض بازگشت.'
        : 'Icon layout, Recycle Bin, and display defaults have been restored.',
    );
  };

  useEffect(() => {
    try {
      sessionStorage.setItem('wes.win9xEdition', win9xEdition);
      document.documentElement.dataset.win9xEdition = win9xEdition;
    } catch {
      /* ignore */
    }
  }, [win9xEdition]);

  useEffect(() => {
    try {
      sessionStorage.setItem('wes.win8Edition', win8Edition);
      document.documentElement.dataset.win8Edition = win8Edition;
    } catch {
      /* ignore */
    }
  }, [win8Edition]);

  const handleChangeWin8Edition = (next: '8' | '8.1') => {
    setWin8Edition(next);
    try {
      sessionStorage.setItem('wes.win8Edition', next);
      document.documentElement.dataset.win8Edition = next;
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent('wes:win8-edition', { detail: next }));
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime('8');
    } catch {
      /* audio unavailable */
    }
  };

  const handleChangeWin9xEdition = (next: '95' | '98') => {
    setWin9xEdition(next);
    try {
      sessionStorage.setItem('wes.win9xEdition', next);
      document.documentElement.dataset.win9xEdition = next;
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent('wes:win9x-edition', { detail: next }));
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime(next === '98' ? '98' : '95');
    } catch {
      /* audio unavailable */
    }
  };

  const handleAuditionEraSound = (targetEra: EraId) => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime(targetEra === '95' ? win9xEdition : targetEra);
    } catch {
      /* audio unavailable */
    }
  };

  const handleLaunchJourney = (journey: GuidedJourneyDef) => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
    } catch {
      /* ignore */
    }
    if (journey.win9xEdition) {
      setWin9xEdition(journey.win9xEdition);
      try {
        sessionStorage.setItem('wes.win9xEdition', journey.win9xEdition);
        document.documentElement.dataset.win9xEdition = journey.win9xEdition;
        window.dispatchEvent(new CustomEvent('wes:win9x-edition', { detail: journey.win9xEdition }));
      } catch {
        /* ignore */
      }
    }
    if (journey.win8Edition) {
      handleChangeWin8Edition(journey.win8Edition);
    }
    if (journey.xpTheme) {
      useRegistry
        .getState()
        .setRegValue(eraRegPath('xp'), 'ThemeVariant', { type: 'REG_SZ', data: journey.xpTheme });
    }
    if (journey.enableCrt) {
      setCrtBezel(1);
    }
    if (journey.enableGadgets) {
      useRealismStore.getState().setGadgetsVisible(true);
    }

    const sys = useSystem.getState();
    const prevEra = sys.era;
    sys.switchEra(journey.era);
    if (journey.era === prevEra && muted === 0) {
      try {
        soundEngine.playStartupChime(
          journey.era === '95' ? journey.win9xEdition ?? win9xEdition : journey.era,
        );
      } catch {
        /* ignore */
      }
    }

    const delayMs = sys.authenticBoot && journey.era !== prevEra ? 2450 : 180;
    window.setTimeout(() => {
      const wm = useWindowManager.getState();
      const real = useRealismStore.getState();
      for (const act of journey.launchActions) {
        if (act === 'floppy') real.setFloppyModalOpen(true);
        else if (act === 'explorer') wm.open('explorer');
        else if (act === 'yahoo') wm.open('yahoo');
        else if (act === 'notepad') wm.open('notepad');
        else if (act === 'browser') wm.open('browser');
        else if (act === 'minesweeper') wm.open('minesweeper');
        else if (act === 'defrag') wm.open('defrag');
        else if (act === 'winamp') wm.open('winamp');
        else if (act === 'bios') real.setBiosOpen(true);
        else if (act === 'setup') real.setSetupWizardTarget(journey.era);
        else if (act === 'degauss') {
          real.setBezelEnabled(true);
          useSystem.getState().triggerDegauss();
        } else if (act === 'personalize') real.setPersonalizeOpen(true);
        else if (act === 'collectorCard') {
          downloadEraCollectorCard({
            era: journey.era,
            win9xEdition: journey.win9xEdition ?? win9xEdition,
            win8Edition: journey.win8Edition ?? win8Edition,
            profile: loadUserProfile(),
            unlockedCount: real.unlockedAchievements.length,
            totalAchievements: ACHIEVEMENT_DEFS.length,
            lang: real.lang,
          });
        } else if (act === 'taskmgr') real.setTaskMgrOpen(true);
        else if (act === 'flip3d') useSystem.getState().toggleFlip3D();
      }
    }, delayMs);
  };

  const handleLaunchCapability = (actionId: CapabilityActionId, targetEra?: EraId) => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
    } catch {
      /* ignore */
    }
    const sys = useSystem.getState();
    const prevEra = sys.era;
    const effectiveEra = targetEra ?? prevEra;

    if (actionId === 'collectorStudio') {
      openCollectorStudio(effectiveEra);
      return;
    }
    if (actionId === 'about') {
      setAboutOpen(true);
      return;
    }
    if (actionId === 'audition') {
      handleAuditionEraSound(effectiveEra);
      return;
    }
    if (actionId === 'achievements') {
      useRealismStore.getState().setAchievementsOpen(true);
      return;
    }
    if (actionId === 'profile') {
      useRealismStore.getState().setProfileOpen(true);
      return;
    }

    if (targetEra && targetEra !== prevEra) {
      sys.switchEra(targetEra);
    }

    const isFullScreenVisual =
      actionId === 'degauss' || actionId === 'flip3d' || actionId === 'bsod' || actionId === 'shutdown';
    const delayMs =
      targetEra && targetEra !== prevEra && sys.authenticBoot && isFullScreenVisual ? 2450 : 120;

    window.setTimeout(() => {
      const wm = useWindowManager.getState();
      const real = useRealismStore.getState();
      const curSys = useSystem.getState();
      const curEra = curSys.era;

      switch (actionId) {
        case 'explorer':
          wm.open('explorer');
          break;
        case 'paint':
          wm.open('paint', undefined, { w: 860, h: 560 });
          break;
        case 'calculator':
          wm.open('calculator', undefined, { w: 340, h: 460 });
          break;
        case 'stickynotes':
          openStickyNotesManager();
          break;
        case 'mediaplayer':
          wm.open('mediaplayer', undefined, { w: 680, h: 480 });
          break;
        case 'soundrecorder':
          openSoundRecorder();
          break;
        case 'regedit':
          wm.open('regedit');
          break;
        case 'wordpad':
          completeQuest('q-wordpad-rtf');
          openWordPad();
          break;
        case 'charmap':
          openCharMap();
          break;
        case 'solitaire':
          openSolitaire();
          break;
        case 'skifree':
          openSkiFree();
          break;
        case 'archive':
          openArchiveStudio();
          break;
        case 'messenger':
          openRetroMessenger();
          break;
        case 'quests':
          openQuestsPassport();
          break;
        case 'reversi':
          openReversi();
          break;
        case 'cardfile':
          openCardfile();
          break;
        case 'clock':
          openRetroClock();
          break;
        case 'pinball':
          openSpacePinball();
          break;
        case 'moviemaker':
          openMovieMaker();
          break;
        case 'tour':
          openEraGuidedTour();
          break;
        case 'progman':
          openWin31ProgramManager();
          break;
        case 'purbleplace':
          openPurblePlace();
          break;
        case 'chesstitans':
          openChessTitans();
          break;
        case 'dialup':
          openDialUpNetworking();
          break;
        case 'printers':
          openPrintersFolder();
          break;
        case 'findfiles':
          openFindFiles();
          break;
        case 'scandisk':
          openScanDisk();
          break;
        case 'gamesexplorer':
          openGamesExplorer();
          break;
        case 'snippingtool':
          openSnippingTool();
          break;
        case 'mediacenter':
          openMediaCenter();
          break;
        case 'dreamscene':
          openDreamScenePicker();
          break;
        case 'clipboard':
          toggleClipboardHistory();
          break;
        case 'browser':
          completeQuest('q-web-traveler');
          wm.open('browser');
          break;
        case 'yahoo':
          wm.open('yahoo');
          break;
        case 'winamp':
          completeQuest('q-winamp-dj');
          wm.open('winamp');
          break;
        case 'cdburner':
          wm.open('cdburner');
          break;
        case 'minesweeper':
          wm.open('minesweeper');
          break;
        case 'defrag':
          completeQuest('q-defrag-run');
          wm.open('defrag');
          break;
        case 'floppy':
          real.setFloppyModalOpen(true);
          break;
        case 'bios':
          real.setBiosOpen(true);
          break;
        case 'setup':
          real.setSetupWizardTarget(curEra);
          break;
        case 'degauss':
          real.setBezelEnabled(true);
          curSys.triggerDegauss();
          break;
        case 'flip3d':
          curSys.toggleFlip3D();
          break;
        case 'taskmgr':
          real.setTaskMgrOpen(true);
          break;
        case 'run':
          real.setRunOpen(true);
          break;
        case 'winver':
          real.setWinverOpen(true);
          break;
        case 'bsod':
          curSys.triggerBSOD();
          break;
        case 'personalize':
          real.setPersonalizeOpen(true);
          break;
        case 'mouse':
          real.setMousePropsOpen(true);
          break;
        case 'shortcuts':
          real.setShortcutsOpen(true);
          break;
        case 'gadgets':
          real.setGadgetsVisible(true);
          break;
        case 'start':
          curSys.setStartOpen(true);
          break;
        case 'charms':
          if (curEra !== '8') curSys.switchEra('8');
          real.pushNotification(
            real.lang === 'fa' ? 'نوار Charms ویندوز ۸' : 'Windows 8 Charms Bar',
            real.lang === 'fa'
              ? 'نشانگر ماوس را به لبه سمت راست صفحه ببرید تا نوار Charms باز شود.'
              : 'Hover the right edge of the desktop to reveal the Windows 8 Charms Bar.',
          );
          break;
        case 'snip':
          downloadDesktopSnapshotPng({
            era: curEra,
            wallpaperId: String(
              getValue(useRegistry.getState().tree, eraRegPath(curEra), 'Wallpaper') ?? 'default',
            ),
            variant: String(
              getValue(useRegistry.getState().tree, eraRegPath(curEra), 'ThemeVariant') ?? 'Default',
            ),
            openWindows: wm.windows.map((w) => w.title),
            userName: loadUserProfile().displayName,
            lang: real.lang,
          });
          break;
        case 'wallpaper':
          downloadWallpaperPng(
            curEra,
            String(
              getValue(useRegistry.getState().tree, eraRegPath(curEra), 'Wallpaper') ?? 'default',
            ),
            String(
              getValue(useRegistry.getState().tree, eraRegPath(curEra), 'ThemeVariant') ?? 'Default',
            ),
          );
          break;
        case 'shutdown':
          curSys.setShutDownOpen(true);
          break;
        case 'filecopy':
          real.setFileCopyOpen(true);
          break;
        case 'controlpanel':
          wm.open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 });
          break;
        case 'devmgr':
          wm.open('controlpanel', { initialSection: 'device-manager' }, { w: 860, h: 580 });
          break;
        case 'wei':
          wm.open('controlpanel', { initialSection: 'wei' }, { w: 860, h: 580 });
          break;
        case 'security':
          wm.open(
            'controlpanel',
            { initialSection: curEra === 'xp' ? 'security-center' : 'defender' },
            { w: 860, h: 580 },
          );
          break;
        case 'switcher': {
          if (wm.windows.length === 0) {
            wm.open('explorer');
            wm.open('notepad');
          }
          const ordered = [...useWindowManager.getState().windows]
            .sort((a, b) => b.z - a.z)
            .map((w) => w.id);
          real.setSwitcher({ open: true, ids: ordered, index: 0 });
          break;
        }
        case 'snapdemo': {
          const id1 = wm.open('explorer');
          const id2 = wm.open('notepad');
          wm.snap(id1, 'left');
          wm.snap(id2, 'right');
          break;
        }
        default:
          break;
      }
    }, delayMs);
  };

  useEffect(() => {
    injectEraCursorStyles();
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem('wes.v2RecycleSeeded') !== '1') {
        localStorage.setItem('wes.v2RecycleSeeded', '1');
        const vfs = useVFS.getState();
        const f1 = vfs.createFile(
          VFS_IDS.desktop,
          'old_backup_final_v2.txt',
          'Archived 1998 backup notes.\nRestored from Recycle Bin!',
          'text',
        );
        const f2 = vfs.createFile(
          VFS_IDS.desktop,
          'temp_setup.log',
          'Setup initialized...\nTemporal Hypervisor driver verified OK.',
          'text',
        );
        vfs.recycle(f1.id);
        vfs.recycle(f2.id);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    let prevIds = new Set(useWindowManager.getState().windows.map((w) => w.id));
    let timerId: number | null = null;
    const unsub = useWindowManager.subscribe((state) => {
      const nextIds = new Set(state.windows.map((w) => w.id));
      let opened = false;
      for (const id of nextIds) {
        if (!prevIds.has(id)) {
          opened = true;
          break;
        }
      }
      prevIds = nextIds;
      if (opened) {
        setCursorBusy(true);
        if (timerId !== null) window.clearTimeout(timerId);
        timerId = window.setTimeout(() => {
          setCursorBusy(false);
          timerId = null;
        }, 350);
      }
    });
    return () => {
      unsub();
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    useRegistry.getState().syncEraMetadata(era);
    useWindowManager.getState().reclampAll();
    recordVisitedEra(era);
    recordEraVisitForQuest(era);
  }, [era, recordVisitedEra]);

  useEffect(() => {
    if (degaussing || bsodOpen) unlockAchievement('crt-purist');
  }, [degaussing, bsodOpen, unlockAchievement]);

  useEffect(() => {
    if (aeroPeek === 'desktop' && (era === 'vista' || era === '7')) {
      unlockAchievement('aero-acrobat');
    }
  }, [aeroPeek, era, unlockAchievement]);

  useEffect(() => {
    if (!hwAcousticsEnabled) {
      soundEngine.stopFanHum();
      return;
    }
    soundEngine.startFanHum();
    const onKey = () => {
      if (useSystem.getState().era === '95') {
        try {
          soundEngine.playKeyClick();
        } catch {
          /* audio unavailable */
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      soundEngine.stopFanHum();
      window.removeEventListener('keydown', onKey, true);
    };
  }, [hwAcousticsEnabled]);

  useEffect(() => {
    const onResize = () => {
      useWindowManager.getState().reclampAll();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Phase 5B-4: Alt+L Lock Screen, Phase 5E-2: Alt+V Clipboard History & Global VFS Ctrl+Z / Ctrl+Y
  useEffect(() => {
    const stopClip = initClipboardCopyCapture();
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
        if (useRealismStore.getState().lockOpen) return;
        if (document.querySelector('[data-testid="uac-secure-desktop"]')) return;
        e.preventDefault();
        openCommandPalette();
        return;
      }
      if (e.altKey && (e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        useRealismStore.getState().setLockOpen(true);
        return;
      }
      if (e.altKey && (e.key === 'v' || e.key === 'V') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleClipboardHistory();
        return;
      }
      if (e.altKey && (e.key === 'x' || e.key === 'X') && !e.ctrlKey && !e.metaKey) {
        const curEra = useSystem.getState().era;
        if (curEra === '8' || curEra === '10' || curEra === '11') {
          e.preventDefault();
          openWinXPowerMenu({ toggle: true });
          return;
        }
      }
      if (e.altKey && e.shiftKey && (e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey) {
        const curEra = useSystem.getState().era;
        if (curEra === '1.0') {
          e.preventDefault();
          openRetroEasterEgg('win1-egg');
          return;
        }
        if (curEra === '3.1') {
          e.preventDefault();
          openRetroEasterEgg('win31-egg');
          return;
        }
      }
      if (e.altKey && (e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) {
        if (useSystem.getState().era === '11') {
          e.preventDefault();
          toggleWin11Copilot();
          return;
        }
      }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const wm = useWindowManager.getState();
      const activeWin = wm.windows.find((w) => w.id === wm.activeId);
      if (activeWin && (activeWin.appId === 'notepad' || activeWin.appId === 'terminal')) {
        return;
      }
      const isFaNow = useRealismStore.getState().lang === 'fa';
      if (key === 'z' && !e.shiftKey) {
        if (undoVfs(isFaNow)) e.preventDefault();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        if (redoVfs(isFaNow)) e.preventDefault();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => {
      stopClip();
      window.removeEventListener('keydown', onGlobalKey);
    };
  }, []);

  useEffect(() => {
    soundEngine.syncVolume();
  }, [soundVolume, muted]);

  // Keep HKCU\Software\WindowsSim\DarkMode wired bidirectionally for Win 10 & 11
  useEffect(() => {
    if (prevDarkModeRef.current === darkMode) return;
    prevDarkModeRef.current = darkMode;
    const reg = useRegistry.getState();
    const targetVariant = darkMode === 1 ? 'Dark' : 'Light';
    reg.setRegValue(eraRegPath('10'), 'ThemeVariant', { type: 'REG_SZ', data: targetVariant });
    reg.setRegValue(eraRegPath('11'), 'ThemeVariant', { type: 'REG_SZ', data: targetVariant });
  }, [darkMode]);

  useEffect(() => {
    document.body.classList.toggle('xray', xray);
  }, [xray]);

  const baseTokens = resolveEraTokens(era, themeVariant);
  const glassActive = aeroGlass === 1 && !safeMode;

  const schemeOverrides: Record<string, string> = {};
  if (era === '95' && win95Scheme === 'standard') {
    schemeOverrides['--title-active-bg'] =
      win9xEdition === '95' ? '#000080' : 'linear-gradient(90deg, #000080, #1084D0)';
  } else if (era === '95' && win95Scheme !== 'standard') {
    if (win95Scheme === 'rainy') {
      schemeOverrides['--desktop-bg'] = '#334155';
      schemeOverrides['--title-active-bg'] = 'linear-gradient(90deg, #1E3A5F, #336699)';
      schemeOverrides['--frame-bg'] = '#CBD5E1';
      schemeOverrides['--taskbar-bg'] = '#CBD5E1';
    } else if (win95Scheme === 'high-contrast') {
      schemeOverrides['--desktop-bg'] = '#000000';
      schemeOverrides['--title-active-bg'] = '#800080';
      schemeOverrides['--frame-bg'] = '#1F2937';
      schemeOverrides['--frame-fg'] = '#F8FAFC';
      schemeOverrides['--taskbar-bg'] = '#111827';
      schemeOverrides['--taskbar-fg'] = '#FFFFFF';
    }
  } else if ((era === 'vista' || era === '7') && glassActive) {
    const r = parseInt(aeroGlassTint.slice(1, 3), 16) || 30;
    const g = parseInt(aeroGlassTint.slice(3, 5), 16) || 136;
    const b = parseInt(aeroGlassTint.slice(5, 7), 16) || 229;
    const a = Math.max(0.35, Math.min(0.92, aeroGlassAlpha));
    schemeOverrides['--title-active-bg'] = `rgba(${r}, ${g}, ${b}, ${a})`;
    schemeOverrides['--taskbar-bg'] = `rgba(${Math.round(r * 0.45)}, ${Math.round(g * 0.45)}, ${Math.round(b * 0.45)}, ${Math.min(0.92, a + 0.08)})`;
    schemeOverrides['--accent'] = aeroGlassTint;
  } else if (era === '8' || era === '10' || era === '11') {
    schemeOverrides['--accent'] = accentColor;
  }

  const tokens: React.CSSProperties = {
    ...(baseTokens as unknown as React.CSSProperties),
    ...(schemeOverrides as unknown as React.CSSProperties),
    ...(glassActive ? {} : { '--glass-blur': 'none' }),
    ...(safeMode
      ? {
          '--desktop-bg': '#000000',
          '--desktop-fg': '#FFFFFF',
          '--glass-blur': 'none',
        }
      : {}),
  };

  const { settings: sysSettings } = useSystemSettings();
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--win8-accent', sysSettings.win8Accent);
    root.setProperty('--win10-accent', sysSettings.win10Accent);
    root.setProperty('--win11-accent', sysSettings.win11Accent);
    if (era === '10') {
      useRealismStore.getState().setAccentColor(sysSettings.win10Accent);
    } else if (era === '11') {
      useRealismStore.getState().setAccentColor(sysSettings.win11Accent);
    }
  }, [era, sysSettings.win8Accent, sysSettings.win10Accent, sysSettings.win11Accent]);
  const effectiveBrightness = Math.max(
    40,
    Math.min(120, Math.min(sysSettings.brightness, brightnessReg) - (sysSettings.energySaver ? 12 : 0)),
  );
  const dimAlpha = Math.max(0, Math.min(0.68, (100 - Math.min(100, effectiveBrightness)) / 100));
  const nightLightActive = nightLight === 1 || sysSettings.nightLightEnabled;
  const nightWarmth = Math.max(0.08, Math.min(0.42, (sysSettings.nightLightStrength / 100) * 0.42));
  const cssFilterParts: string[] = [];
  if (effectiveBrightness > 100) cssFilterParts.push(`brightness(${effectiveBrightness / 100})`);
  if (sysSettings.colorFilter === 'grayscale') cssFilterParts.push('grayscale(1)');
  else if (sysSettings.colorFilter === 'inverted') cssFilterParts.push('invert(1) hue-rotate(180deg)');
  else if (sysSettings.colorFilter === 'sepia') cssFilterParts.push('sepia(0.65)');
  if (sysSettings.highContrast) cssFilterParts.push('contrast(1.32)');
  const shellFilter = cssFilterParts.length > 0 ? cssFilterParts.join(' ') : undefined;

  return (
    <SystemSettingsProvider>
    <VfsProvider>
    <div
      className={`sim-screen sim-screen-desktop-lock ${getEraCursorClass(era)} ${
        sysSettings.reducedMotion ? '[&_*]:!transition-none [&_*]:!animate-none' : ''
      } ${sysSettings.highContrast ? 'ring-2 ring-inset ring-yellow-400' : ''}`}
      data-era={era}
      data-win31-scheme={era === '3.1' ? sysSettings.win31ColorScheme : 'default'}
      data-theme-variant={themeVariant}
      data-safe-mode={safeMode ? 'true' : 'false'}
      data-degaussing={degaussing ? 'true' : 'false'}
      data-aero-glass={glassActive ? 'true' : 'false'}
      data-cursor-busy={cursorBusy ? 'true' : 'false'}
      data-cursor-style={sysSettings.cursorStyle}
      data-taskbar-align={sysSettings.taskbarAlignment}
      data-taskbar-autohide={sysSettings.taskbarAutoHide ? 'true' : 'false'}
      data-taskbar-small={sysSettings.taskbarSmallButtons ? 'true' : 'false'}
      data-desktop-icon-size={sysSettings.desktopIconSize}
      data-wallpaper-fit={sysSettings.wallpaperFit}
      data-cleartype={sysSettings.clearTypeLevel}
      style={{
        ...tokens,
        filter: shellFilter,
        WebkitFontSmoothing: sysSettings.clearTypeLevel >= 3 ? 'antialiased' : 'auto',
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Phase 5A-R3: Scoped Live OS Settings CSS (Taskbar Alignment, Auto-Hide, Small Buttons, Icon Visibility) */}
      <style>{`
        [data-era="11"][data-taskbar-align="left"] .taskbar-center-cluster { justify-content: flex-start !important; margin-inline-start: 10px !important; }
        [data-taskbar-autohide="true"] [data-testid="taskbar"], [data-taskbar-autohide="true"] .sim-taskbar { transform: translateY(calc(100% - 4px)); transition: transform 180ms ease; }
        [data-taskbar-autohide="true"] [data-testid="taskbar"]:hover, [data-taskbar-autohide="true"] .sim-taskbar:hover { transform: translateY(0); }
        [data-taskbar-small="true"] [data-testid="taskbar"], [data-taskbar-small="true"] .sim-taskbar { height: 32px !important; }
        [data-era="vista"] .wm-window::before { background: none !important; }
        [data-era="3.1"][data-win31-scheme="hotdog"] {
          --title-active-bg: #FF0000 !important;
          --title-active-fg: #FFFFFF !important;
          --title-inactive-bg: #000000 !important;
          --title-inactive-fg: #FFFF00 !important;
          --window-bg: #FFFF00 !important;
          --window-border: #000000 !important;
          --taskbar-bg: #FF0000 !important;
          --taskbar-fg: #FFFFFF !important;
          --accent: #FF0000 !important;
        }
        [data-era="3.1"][data-win31-scheme="hotdog"] .wm-window {
          border-color: #000000 !important;
          box-shadow: 3px 3px 0 #000000 !important;
        }
        [data-era="3.1"][data-win31-scheme="plasma"] {
          --title-active-bg: #FF00FF !important;
          --title-active-fg: #000000 !important;
          --title-inactive-bg: #4B0082 !important;
          --title-inactive-fg: #FFFFFF !important;
          --taskbar-bg: #4B0082 !important;
          --accent: #FF00FF !important;
        }
        [data-era="3.1"][data-win31-scheme="fluorescent"] {
          --title-active-bg: #000000 !important;
          --title-active-fg: #00FF00 !important;
          --title-inactive-bg: #FF00FF !important;
          --title-inactive-fg: #000000 !important;
          --taskbar-bg: #000000 !important;
          --taskbar-fg: #00FF00 !important;
          --accent: #00CC00 !important;
        }
        html[data-viewport-tier="phone-compact"] .wm-window,
        html[data-viewport-tier="phone"] .wm-window,
        html[data-viewport-tier="phablet-landscape"] .wm-window {
          left: 0 !important;
          top: 44px !important;
          width: 100vw !important;
          max-width: 100vw !important;
          height: calc(var(--wm-vh, 100dvh) - 44px - 44px - var(--wm-kb-inset, 0px)) !important;
          border-radius: 0 !important;
        }
        html[data-viewport-tier="phone-compact"] .wm-titlebar button,
        html[data-viewport-tier="phone"] .wm-titlebar button,
        html[data-viewport-tier="phablet-landscape"] .wm-titlebar button {
          min-width: 34px !important;
          min-height: 32px !important;
        }
        html[data-viewport-tier="phone-compact"] .wm-body,
        html[data-viewport-tier="phone"] .wm-body,
        html[data-viewport-tier="phablet-landscape"] .wm-body {
          touch-action: pan-y;
        }
      `}</style>
      <LiveOsEffectsLayer era={era} onLockScreen={() => useRealismStore.getState().setLockOpen(true)} />
      {!safeMode && <EraWallpaperCanvas />}
      {era === '3.1' && !safeMode && sysSettings.win31ColorScheme !== 'default' && (
        <div
          data-testid="win31-scheme-backdrop"
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 0,
            background:
              sysSettings.win31ColorScheme === 'hotdog'
                ? '#FFFF00'
                : sysSettings.win31ColorScheme === 'plasma'
                  ? '#800080'
                  : '#00FF00',
          }}
        />
      )}
      {!safeMode && <VistaDreamSceneLayer />}
      <FreezeTrailCanvas />
      <SafeModeOverlay />
      {!shellRestarting && <DesktopCanvas />}
      {!shellRestarting && !showMobileCompanion && <DesktopSelectionBox />}
      <WindowErrorBoundary appName="Sticky Notes" era={era} resetKey={`sticky-${era}`}>
        <DesktopStickyNotesLayer hidden={Boolean(shellRestarting || showMobileCompanion || safeMode || aeroPeek)} />
      </WindowErrorBoundary>
      {era === '1.0' && (
        <style>{`
          [data-win1-stage="true"] .wm-window,
          [data-win1-stage="true"] [data-testid="win1-tile-divider"] {
            pointer-events: auto;
          }
          [data-win1-stage="true"] .wm-window {
            max-height: 100% !important;
          }
        `}</style>
      )}
      <div
        data-win1-stage={era === '1.0' ? 'true' : undefined}
        style={
          era === '1.0'
            ? {
                position: 'fixed',
                top: win1DockClearance,
                left: 0,
                right: 0,
                bottom: 64,
                transform: 'translateZ(0)',
                overflow: 'hidden',
                pointerEvents: 'none',
                zIndex: Z_LAYERS.windowBase,
              }
            : undefined
        }
      >
        <WindowErrorBoundary appName="Window Layer" era={era} resetKey={`wl-${era}`}>
          <WindowLayer
            topClearance={era === '1.0' ? win1DockClearance : 0}
            maximizedTopClearance={
              era === '3.1' ||
              era === '95' ||
              era === 'xp' ||
              era === 'vista' ||
              era === '7' ||
              era === '8' ||
              era === '10' ||
              era === '11'
                ? win1DockClearance
                : 0
            }
          />
        </WindowErrorBoundary>
      </div>
      <WindowPhysicsOverlay />
      <Win8CharmsBar key={activeWinId ?? 'none'} />
      {!shellRestarting && <EraShell />}
      <Clippy />
      <Flip3DOverlay />
      <AltTabSwitcher state={altTab} />
      <TaskSwitcherOverlay />
      <EraPowerDialog />
      <EraRunDialog />
      <EraSystemDialogs win9xEdition={win9xEdition} win8Edition={win8Edition} />
      <MousePropertiesDialog />
      <MouseEffectsOverlay />
      <EraPersonalizeModal />
      <EraSystemPropertiesDialog />
      <EraTaskManager />
      <TaskbarContextMenu />
      <EraNotificationCenter />
      <EraNotificationToast />
      <NotificationCenterDrawer />
      <EraCompanions />
      <Win7DesktopGadgets dockClearance={era === 'vista' || era === '7' ? win1DockClearance : 0} />
      <EraRecycleBin />
      <FreezeGlitchOverlay />
      <EraFileCopyDialog />
      <StickyKeysDialog />
      <EraLockScreen />
      <EraSearchCompanion />
      <EraSetupWizard />
      <EraBiosUtility />
      <EvolutionTimelapse />
      <AchievementsModal />
      <DialUpModal />
      <DesignXRayOverlay />
      <ChronoDock
        win9xEdition={win9xEdition}
        onChangeWin9xEdition={handleChangeWin9xEdition}
        win8Edition={win8Edition}
        onChangeWin8Edition={handleChangeWin8Edition}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenCollectorStudio={openCollectorStudio}
        onResetDesktop={() => setResetConfirmOpen(true)}
        onLaunchClassicSite={handleLaunchClassicSite}
        showMobileReturn={isCompactViewport}
        onReturnToMobile={() => setForceDesktopOnMobile(false)}
      />
      <UACModal />
      <WindowErrorBoundary
        appName="User Account Control"
        era={era}
        resetKey={`uac-${era}`}
        onClose={() => clearUacRequest()}
      >
        <UacSecureDesktopModal />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Event Viewer" era={era} resetKey={`eventvwr-${era}`}>
        <EventViewerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="System Configuration" era={era} resetKey={`msconfig-${era}`}>
        <MsConfigApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="WEI 3D Benchmark" era={era} resetKey={`wei-${era}`}>
        <WeiBenchmarkModal />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="XP Cascade Sandbox" era={era} resetKey={`cascade-${era}`}>
        <XpCascadeSandboxApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Welcome Hub" era={era} resetKey={`whub-${era}`}>
        <EraWelcomeHubApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Sound Scheme Studio" era={era} resetKey={`sfxstudio-${era}`}>
        <SoundSchemeStudioModal />
      </WindowErrorBoundary>
      <Screensavers />
      <EraScreensaver />
      <EraInteractiveGuide />
      <FloppyDriveModal />
      <RetroArchiveTrialDialog />
      <UserProfileModal
        onDownloadCollectorCard={(targetEra) => {
          openCollectorStudio(targetEra ?? era);
        }}
      />
      <MonitorBezelWrapper />
      <EraBootScreen win9xEdition={win9xEdition} win8Edition={win8Edition} />
      <EraBSOD />
      <BootMenu />
      <CRTOverlay />

      {/* Night Light & Screen Brightness Hardware Filter Layer */}
      {(nightLightActive || dimAlpha > 0.01) && (
        <div
          data-testid="screen-filter-overlay"
          className="fixed inset-0 pointer-events-none transition-all duration-200"
          style={{
            zIndex: 10500,
            background: nightLightActive
              ? `rgba(255, 140, 20, ${nightWarmth})`
              : `rgba(0, 0, 0, ${dimAlpha})`,
            boxShadow:
              dimAlpha > 0.01 && nightLightActive
                ? `inset 0 0 0 9999px rgba(0,0,0,${dimAlpha})`
                : undefined,
          }}
        />
      )}

      <WelcomeOverlay
        win9xEdition={win9xEdition}
        onChangeWin9xEdition={handleChangeWin9xEdition}
        win8Edition={win8Edition}
        onChangeWin8Edition={handleChangeWin8Edition}
        onAuditionEraSound={handleAuditionEraSound}
        onLaunchJourney={handleLaunchJourney}
        onDownloadCollectorCard={(targetEra) => {
          const real = useRealismStore.getState();
          downloadEraCollectorCard({
            era: targetEra,
            win9xEdition,
            win8Edition,
            profile: loadUserProfile(),
            unlockedCount: real.unlockedAchievements.length,
            totalAchievements: ACHIEVEMENT_DEFS.length,
            lang: real.lang,
          });
        }}
        onOpenCollectorStudio={openCollectorStudio}
        onLaunchCapability={handleLaunchCapability}
        onLaunchClassicSite={handleLaunchClassicSite}
        onOpenCommandPalette={openCommandPalette}
        discoveredIds={discoveredFeatures}
        onMarkDiscovered={markFeatureDiscovered}
        onOpenAbout={() => setAboutOpen(true)}
        initialAutoOpen={!showMobileCompanion}
      />
      {showMobileCompanion && (
        <MobileMuseumCompanion
          win9xEdition={win9xEdition}
          onChangeWin9xEdition={handleChangeWin9xEdition}
          win8Edition={win8Edition}
          onChangeWin8Edition={handleChangeWin8Edition}
          onEnterFullDesktop={() => {
            try {
              sessionStorage.setItem('wes.welcomeSeen', '1');
            } catch {
              /* ignore */
            }
            setForceDesktopOnMobile(true);
          }}
          onOpenCollectorStudio={openCollectorStudio}
          onOpenAbout={() => setAboutOpen(true)}
        />
      )}

      {resetConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-std-cursor="true"
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12400] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#0B1222] border border-rose-400/45 shadow-2xl p-5 text-slate-100"
            style={{
              fontFamily:
                lang === 'fa'
                  ? 'Vazirmatn, Tahoma, Segoe UI, system-ui, sans-serif'
                  : 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
            }}
          >
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              <span>{lang === 'fa' ? 'بازنشانی دسکتاپ' : 'Reset Desktop'}</span>
            </h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              {lang === 'fa'
                ? 'چیدمان آیکون‌ها مرتب می‌شود، سطل زباله خالی می‌شود و تنظیمات نمایشگر (Boot واقعی روشن، CRT خاموش) به حالت پیش‌فرض برمی‌گردد. نام کاربر و نام رایانه شما حفظ می‌شود.'
                : 'This restores default icon layout, empties Recycle Bin, and resets display defaults (Authentic Boot ON, CRT OFF). Your Display Name and PC Name remain untouched.'}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                {lang === 'fa' ? 'انصراف' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handlePerformResetDesktop}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white cursor-pointer"
              >
                {lang === 'fa' ? 'تأیید و بازنشانی' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <WindowErrorBoundary appName="Sound Recorder" era={era} resetKey={`sndrec-${era}`}>
        <SoundRecorderApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="WordPad" era={era} resetKey={`wordpad-${era}`}>
        <WordPadApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Character Map" era={era} resetKey={`charmap-${era}`}>
        <CharMapApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Registry Merge" era={era} resetKey={`regmerge-${era}`}>
        <RegMergeConfirmModal />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Solitaire" era={era} resetKey={`solitaire-${era}`}>
        <SolitaireApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="SkiFree" era={era} resetKey={`skifree-${era}`}>
        <SkiFreeApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Archive Studio" era={era} resetKey={`archive-${era}`}>
        <ArchiveStudioApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Classic Messenger" era={era} resetKey={`messenger-${era}`}>
        <RetroMessengerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Quests Passport" era={era} resetKey={`quests-${era}`}>
        <QuestsPassportApp onJumpAction={(key) => handleLaunchCapability(key as CapabilityActionId)} />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Reversi 1985" era={era} resetKey={`reversi-${era}`}>
        <ReversiApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Cardfile" era={era} resetKey={`cardfile-${era}`}>
        <CardfileApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Clock" era={era} resetKey={`clock-${era}`}>
        <RetroClockApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="3D Space Pinball" era={era} resetKey={`pinball-${era}`}>
        <SpacePinballApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Movie Maker 2.1" era={era} resetKey={`moviemk-${era}`}>
        <MovieMakerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Era Guided Tour" era={era} resetKey={`tour-${era}`}>
        <EraGuidedTourApp
          win9xEdition={win9xEdition}
          onLaunchAction={(key) => handleLaunchCapability(key as CapabilityActionId)}
        />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Program Manager" era={era} resetKey={`progman-${era}`}>
        <Win31ProgramManagerModal />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Calendar" era={era} resetKey={`cal1985-${era}`}>
        <Calendar1985App />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Clipboard Viewer" era={era} resetKey={`clipbrd-${era}`}>
        <ClipboardViewerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="SysEdit" era={era} resetKey={`sysedit-${era}`}>
        <SysEditApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Print Spooler" era={era} resetKey={`spooler-${era}`}>
        <SpoolerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Macro Recorder" era={era} resetKey={`recorder-${era}`}>
        <MacroRecorderApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Hover! 1995" era={era} resetKey={`hover-${era}`}>
        <HoverGameApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Purble Place" era={era} resetKey={`purble-${era}`}>
        <PurblePlaceApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Chess Titans" era={era} resetKey={`chess-${era}`}>
        <ChessTitansApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="InkBall" era={era} resetKey={`inkball-${era}`}>
        <InkBallApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Mahjong Titans" era={era} resetKey={`mahjong-${era}`}>
        <MahjongTitansApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Microsoft Tinker" era={era} resetKey={`tinker-${era}`}>
        <TinkerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Microsoft Hearts" era={era} resetKey={`hearts-${era}`}>
        <HeartsApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Mail Client" era={era} resetKey={`mail-${era}`}>
        <OutlookExpressMailApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Windows Photo Gallery" era={era} resetKey={`photogallery-${era}`}>
        <VistaPhotoGalleryApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Mobility Center / Magnifier" era={era} resetKey={`mblctr-${era}`}>
        <MobilityCenterApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Command Palette" era={era} resetKey={`cmdpal-${era}`}>
        <CommandPaletteModal
          win9xEdition={win9xEdition}
          onChangeWin9xEdition={handleChangeWin9xEdition}
          win8Edition={win8Edition}
          onChangeWin8Edition={handleChangeWin8Edition}
          onLaunchWebSite={handleLaunchClassicSite}
          onOpenCollectorStudio={openCollectorStudio}
          onOpenAbout={() => setAboutOpen(true)}
        />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="DxDiag / MSInfo32" era={era} resetKey={`dxdiag-${era}`}>
        <DxDiagAndSysInfoApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="On-Screen Keyboard" era={era} resetKey={`osk-${era}`}>
        <OnScreenKeyboardApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Retro Easter Egg" era={era} resetKey={`egg-${era}`}>
        <RetroEasterEggModal />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Dial-Up Networking" era={era} resetKey={`dialup-${era}`}>
        <DialUpNetworkingApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Printers Folder" era={era} resetKey={`printers-${era}`}>
        <PrintersFolderApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Find Files" era={era} resetKey={`findfiles-${era}`}>
        <FindFilesApp win9xEdition={win9xEdition} />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="ScanDisk" era={era} resetKey={`scandisk-${era}`}>
        <ScanDiskApp win9xEdition={win9xEdition} />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Games Explorer" era={era} resetKey={`gamesexp-${era}`}>
        <GamesExplorerApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="XP Account Picture" era={era} resetKey={`xpavatar-${era}`}>
        <XpAccountPictureModal />
      </WindowErrorBoundary>
      {era === 'xp' && xpSafeMode && (
        <div
          data-testid="xp-safe-mode-overlay"
          className="fixed inset-0 pointer-events-none select-none font-mono text-white text-xs font-bold"
          style={{ zIndex: Z_LAYERS.desktop + 20 }}
        >
          <span className="fixed top-2 left-3 drop-shadow-[0_1px_2px_#000]">Safe Mode</span>
          <span className="fixed top-2 right-3 drop-shadow-[0_1px_2px_#000]">Safe Mode</span>
          <span className="fixed bottom-10 left-3 drop-shadow-[0_1px_2px_#000]">Safe Mode</span>
          <span className="fixed bottom-10 right-3 drop-shadow-[0_1px_2px_#000]">Safe Mode</span>
          <div className="fixed top-12 left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/85 border border-white/40 shadow-xl text-[11px] font-sans">
            <span>Windows XP Safe Mode</span>
            <button
              type="button"
              data-testid="xp-exit-safe-mode-btn"
              onClick={() => setXpSafeMode(false)}
              className="px-2.5 py-0.5 rounded bg-[#ECE9D8] hover:bg-white text-black font-semibold cursor-pointer"
            >
              Exit Safe Mode
            </button>
          </div>
        </div>
      )}
      <WindowErrorBoundary appName="Win 9x Shut Down" era={era} resetKey={`w9xsd-${era}`}>
        <Win9xShutDownExperience win9xEdition={win9xEdition} />
      </WindowErrorBoundary>
      <Win98ChannelBar win9xEdition={win9xEdition} dockClearance={win1DockClearance} />
      <WindowErrorBoundary appName="Snipping Tool" era={era} resetKey={`snip-${era}`}>
        <SnippingToolApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Windows Media Center" era={era} resetKey={`mce-${era}`}>
        <MediaCenterApp />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="DreamScene Picker" era={era} resetKey={`ds-${era}`}>
        <VistaDreamScenePickerModal />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Clipboard History" era={era} resetKey={`clip-${era}`}>
        <ClipboardHistoryOverlay />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Power User Menu" era={era} resetKey={`winx-${era}`}>
        <WinXPowerMenu />
      </WindowErrorBoundary>
      <WindowErrorBoundary appName="Museum Copilot" era={era} resetKey={`copilot-${era}`}>
        <Win11CopilotPanel dockClearance={win1DockClearance} />
      </WindowErrorBoundary>
      <VfsFileViewerModal />
      <FilePropertiesDialog />
      <ShellActionModals />
      <CollectorCardStudioModal
        open={collectorStudioOpen}
        initialEra={collectorStudioEra}
        win9xEdition={win9xEdition}
        onChangeWin9xEdition={handleChangeWin9xEdition}
        win8Edition={win8Edition}
        onChangeWin8Edition={handleChangeWin8Edition}
        onClose={() => setCollectorStudioOpen(false)}
      />
      <KeyboardShortcutsOverlay />
      {!showMobileCompanion && <IntroCinematicOverlay />}
      {isCompactViewport && forceDesktopOnMobile && (
        <div
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
          className="fixed top-1.5 start-1.5 z-[11950] flex items-center gap-1.5"
        >
          <button
            type="button"
            data-testid="mobile-return-hub-pill"
            onClick={() => setForceDesktopOnMobile(false)}
            className="min-h-[34px] px-2.5 rounded-full bg-slate-950/90 text-white border border-sky-400/50 shadow-xl backdrop-blur-md text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2.2" aria-hidden="true">
              <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
              <circle cx="12" cy="18" r="0.8" fill="#38BDF8" />
            </svg>
            <span>{lang === 'fa' ? 'موبایل' : 'Mobile Hub'}</span>
          </button>
          <button
            type="button"
            aria-label={lang === 'fa' ? 'سوئیچ پنجره‌ها' : 'Window Switcher'}
            onClick={() => {
              const ordered = useWindowManager.getState().windows.map((w) => w.id);
              if (ordered.length > 0) {
                useRealismStore.getState().setSwitcher({ open: true, ids: ordered, index: 0 });
              }
            }}
            className="min-h-[34px] px-2 rounded-full bg-slate-950/90 text-white border border-white/25 shadow-xl backdrop-blur-md text-[11px] font-bold flex items-center justify-center cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="1.8" y="3" width="8.4" height="6.8" rx="1" />
              <rect x="5.8" y="6.2" width="8.4" height="6.8" rx="1" />
            </svg>
          </button>
        </div>
      )}
      {shutterFlash && (
        <div
          className="fixed inset-0 bg-white/85 pointer-events-none transition-opacity duration-200"
          style={{ zIndex: 11900 }}
        />
      )}
    </div>
    </VfsProvider>
    </SystemSettingsProvider>
  );
};

export const App: React.FC = () => (
  <ViewportProvider>
    <AppInner />
    <Analytics />
  </ViewportProvider>
);

export default App;
