/**
 * Phase 6A-2: `WelcomeOverlay v4 — The Grand Temporal Atrium`
 * - Living 9-era ambient atmosphere with 2px top era-colored specular light beam
 *   (strict 0px sharp Metro corners & 3px `#00ADEF` top bar when previewing `Win 8 / 8.1`).
 * - Compact 3-row header (zero duplicate title, zero obsolete Phase 5A banner,
 *   zero overlapping watermark) freeing vertical space so CPU / RAM / DISPLAY / BUILD
 *   cards sit 100% unclipped above the footer on standard laptop screens.
 * - Interactive `<EraDioramaMonitor />` with real `DEGAUSS`, 5 live XP themes, `95 | 98 SE`,
 *   `8.0 | 8.1`, `Light | Dark`, `Default | Hot Dog`, and live 14-bar startup waveform.
 * - Jewel-box `<AppSpecificIcon />` Must-Try cards, 40-Year Curated Expeditions on
 *   `Guided Journeys`, single-row `Live Capabilities` filter bar with live Discovery Progress,
 *   and clean safe footer (NO `Reset OS` button!).
 * - Fully responsive across Desktop (`1280px`–`1920px+`) & Mobile (`360x740`, `390x844`).
 * - Zero Unicode emojis, zero dingbats, zero raw social URLs.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CREATOR_META } from '../config/creatorMeta';
import {
  ERA_GUIDED_JOURNEYS,
  ERA_MUSEUM_META,
  FEATURE_CATEGORIES,
  GUIDED_JOURNEYS,
  LIVE_FEATURES,
  type CapabilityActionId,
  type FeatureCategoryId,
  type GuidedJourneyDef,
  type LiveFeatureEntry,
} from '../data/featureRegistry';
import { EraAvatarSvg, useUserProfile } from '../data/eraAvatars';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER, type EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { downloadEraCollectorCard, getCollectorCardLabel } from '../system/CollectorCardExporter';
import { QUEST_DEFINITIONS, useQuestsStore } from '../system/questsStore';
import { useSystemSettings } from '../system/systemSettingsStore';
import { openCalendar1985 } from '../apps/Calendar1985App';
import { openDxDiag } from '../apps/DxDiagAndSysInfoApp';
import { openMediaCenter } from '../apps/MediaCenterApp';
import { openMovieMaker } from '../apps/MovieMakerApp';
import { openMailClient } from '../apps/OutlookExpressMailApp';
import { openQuestsPassport } from '../apps/QuestsPassportApp';
import { openRetroMessenger } from '../apps/RetroMessengerApp';
import { openPhotoGallery } from '../apps/VistaPhotoGalleryApp';
import { openChessTitans } from '../apps/games/ChessTitansApp';
import { openHearts } from '../apps/games/HeartsApp';
import { openHoverGame } from '../apps/games/HoverGameApp';
import { openInkBall } from '../apps/games/InkBallApp';
import { openMahjongTitans } from '../apps/games/MahjongTitansApp';
import { openPurblePlace } from '../apps/games/PurblePlaceApp';
import { openReversi } from '../apps/games/ReversiApp';
import { openSkiFree } from '../apps/games/SkiFreeApp';
import { openSpacePinball } from '../apps/games/SpacePinballApp';
import { openTinker } from '../apps/games/TinkerApp';
import { AppSpecificIcon } from './AppSpecificIcons';
import { openCommandPalette } from './CommandPaletteModal';
import { MicrosoftCopyrightBadge } from './BrandEmblems';
import { EraWindowsLogo } from './EraWindowsLogos';
import { ACHIEVEMENT_DEFS, useRealismStore } from './realismStore';
import { openRetroEasterEgg } from './RetroEasterEggModal';
import { openSoundSchemeStudio } from './SoundSchemeStudioModal';
import { openDreamScenePicker } from './VistaDreamSceneLayer';
import { toggleWin11Copilot } from './Win11CopilotPanel';
import { openWinXPowerMenu } from './WinXPowerMenu';
import { EraDioramaMonitor } from './welcome/EraDioramaMonitor';
import {
  CAPABILITY_GROUPS,
  CURATED_EXPEDITIONS,
  WELCOME_ERA_MUST_TRIES,
  getAccurateEraCodename,
  getAccurateEraTagline,
  getAccurateEraTitle,
  getAccurateEraYear,
  getCuratorRank,
  getEraDesignDna,
  type CapabilityGroupDef,
  type ShowcaseLaunchSpec,
} from './welcome/welcomeShowcaseData';

export const WELCOME_OPEN_EVENT = 'wes:open-welcome';

export const openWelcomeGuide = (): void => {
  window.dispatchEvent(new CustomEvent(WELCOME_OPEN_EVENT));
};

const SESSION_KEY = 'wes.welcomeSeen';
const DISCOVERY_KEY = 'win_sim_discovered_v1';
const OVERLAY_Z = 12000;

type OverlayTab = 'explore' | 'journeys' | 'capabilities';
type CapScope = 'native' | 'all' | 'v3';

export interface WelcomeOverlayProps {
  win9xEdition?: '95' | '98';
  onChangeWin9xEdition?: (edition: '95' | '98') => void;
  win8Edition?: '8' | '8.1';
  onChangeWin8Edition?: (edition: '8' | '8.1') => void;
  onAuditionEraSound?: (targetEra: EraId) => void;
  onLaunchJourney?: (journey: GuidedJourneyDef) => void;
  onDownloadCollectorCard?: (targetEra: EraId) => void;
  onOpenCollectorStudio?: (targetEra: EraId) => void;
  onLaunchCapability?: (actionId: CapabilityActionId, targetEra?: EraId) => void;
  onLaunchClassicSite?: (url: string, targetEra: EraId) => void;
  onOpenCommandPalette?: () => void;
  discoveredIds?: string[];
  onMarkDiscovered?: (featureId: string) => void;
  onOpenAbout?: () => void;
  initialAutoOpen?: boolean;
}

const WELCOME_ATRIUM_CSS = `
@keyframes wo4-enter {
  0% { opacity: 0; transform: scale(0.975) translateY(8px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes wo4-fade {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes wo4-year-in {
  0% { opacity: 0; transform: translateY(6px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes wo4-rail-pulse {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(260%); }
}
@keyframes wo4-stage-fade {
  0% { opacity: 0.42; }
  100% { opacity: 1; }
}
@keyframes wo4-cta-sweep {
  0% { transform: translateX(-140%) skewX(-18deg); }
  100% { transform: translateX(340%) skewX(-18deg); }
}
@keyframes wo4-ambient-drift {
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-22px) scale(1.06); }
}
@keyframes wo4-odo-in {
  0% { opacity: 0; transform: translateY(62%); }
  100% { opacity: 1; transform: translateY(0); }
}
.wo4-backdrop-in { animation: wo4-fade 200ms ease-out both; }
.wo4-modal-in { animation: wo4-enter 260ms cubic-bezier(0.22, 1, 0.36, 1) both; }
.wo4-year-in { animation: wo4-year-in 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }
.wo4-rail-pulse { animation: wo4-rail-pulse 3.6s ease-in-out infinite; }
.wo4-stage-fade { animation: wo4-stage-fade 200ms ease-out both; }
.wo4-ambient-orb { animation: wo4-ambient-drift 18s ease-in-out infinite; }
.wo4-ambient-orb-slow { animation: wo4-ambient-drift 24s ease-in-out -6s infinite; }
.wo4-odo-digit { animation: wo4-odo-in 280ms cubic-bezier(0.22, 1, 0.36, 1) both; }
.wo4-cta-shimmer { transform: translateX(-140%) skewX(-18deg); }
.group:hover .wo4-cta-shimmer { animation: wo4-cta-sweep 880ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
@media (prefers-reduced-motion: reduce) {
  .wo4-backdrop-in, .wo4-modal-in, .wo4-year-in, .wo4-rail-pulse, .wo4-stage-fade, .wo4-ambient-orb, .wo4-ambient-orb-slow, .wo4-odo-digit { animation: none !important; }
  .group:hover .wo4-cta-shimmer { animation: none !important; }
}
`;

const FallbackGlyph: React.FC<{
  kind: 'web' | 'terminal' | 'spark' | 'desktop' | 'audio' | 'menu' | 'egg' | 'arcade';
  size?: number;
}> = ({ kind, size = 18 }) => {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 18 18',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (kind) {
    case 'web':
      return (
        <svg {...base}>
          <circle cx="9" cy="9" r="6.2" />
          <path d="M2.8 9h12.4M9 2.8a8.5 8.5 0 0 1 0 12.4M9 2.8a8.5 8.5 0 0 0 0 12.4" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...base}>
          <rect x="2" y="3" width="14" height="12" rx="1.2" />
          <path d="M5 7l2.6 2L5 11M9.2 11h3.4" />
        </svg>
      );
    case 'audio':
      return (
        <svg {...base}>
          <path d="M3 7h2.8L10 3.5v11L5.8 11H3V7Z" />
          <path d="M12.6 6.2a4 4 0 0 1 0 5.6M14.5 4.2a6.6 6.6 0 0 1 0 9.6" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...base}>
          <rect x="2.5" y="3" width="13" height="12" rx="1.2" />
          <path d="M11 3v12M5.5 6.8h3M5.5 10.2h3" />
        </svg>
      );
    case 'egg':
    case 'spark':
      return (
        <svg {...base}>
          <path d="M9 2l1.8 4.2L15 8l-4.2 1.8L9 14l-1.8-4.2L3 8l4.2-1.8L9 2Z" />
        </svg>
      );
    case 'arcade':
      return (
        <svg {...base}>
          <rect x="2" y="5" width="14" height="8" rx="3" />
          <path d="M5.5 7.5v3M4 9h3M11.5 8.2h.01M13 9.8h.01" />
        </svg>
      );
    default:
      return (
        <svg {...base}>
          <rect x="2" y="3" width="14" height="10" rx="1.4" />
          <path d="M6.2 15.2h5.6M9 13v2.2" />
        </svg>
      );
  }
};

const CategorySvgIcon: React.FC<{ id: FeatureCategoryId }> = ({ id }) => {
  const props = {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (id) {
    case 'classic_web':
    case 'modern_web':
    case 'web-apps':
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M2.5 8h11M8 2.5a8 8 0 0 1 0 11M8 2.5a8 8 0 0 0 0 11" />
        </svg>
      );
    case 'shell':
      return (
        <svg {...props}>
          <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
          <path d="M2 5.5h12M6 5.5v8" />
        </svg>
      );
    case 'audio-hw':
      return (
        <svg {...props}>
          <path d="M3 6.5H5.5L9 3.5v9L5.5 9.5H3V6.5Z" />
          <path d="M11.5 5.2a3.8 3.8 0 0 1 0 5.6M13.2 3.5a6.2 6.2 0 0 1 0 9" />
        </svg>
      );
    case 'system':
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="2.5" />
          <path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1" />
        </svg>
      );
    case 'keyboard-files':
      return (
        <svg {...props}>
          <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
          <path d="M4.5 6.5h1M7.5 6.5h1M10.5 6.5h1M5 9.5h6" />
        </svg>
      );
    case 'downloads':
      return (
        <svg {...props}>
          <path d="M8 2.5v7.5M5 7.5l3 3 3-3M3 13h10" />
        </svg>
      );
  }
};

const SpecIcon: React.FC<{ id: 'cpu' | 'ram' | 'display' | 'build' }> = ({ id }) => {
  const p = {
    width: 11,
    height: 11,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'shrink-0',
  };
  switch (id) {
    case 'cpu':
      return <svg {...p}><rect x="4" y="4" width="8" height="8" rx="1" /><path d="M6.5 1.8V4M9.5 1.8V4M6.5 12v2.2M9.5 12v2.2M1.8 6.5H4M1.8 9.5H4M12 6.5h2.2M12 9.5h2.2" /></svg>;
    case 'ram':
      return <svg {...p}><rect x="2" y="4.5" width="12" height="6.5" rx="1" /><path d="M4.5 11v2.2M8 11v2.2M11.5 11v2.2M5 7.7h1.2M8.8 7.7h1.2" /></svg>;
    case 'display':
      return <svg {...p}><rect x="2" y="2.5" width="12" height="8.5" rx="1" /><path d="M5.5 13.5h5M8 11v2.5" /></svg>;
    case 'build':
      return <svg {...p}><path d="M4 2.5h8l1.8 3.2L8 13.8 2.2 5.7 4 2.5Z" /></svg>;
  }
};

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  win9xEdition = '98',
  onChangeWin9xEdition,
  win8Edition = '8.1',
  onChangeWin8Edition,
  onAuditionEraSound,
  onLaunchJourney,
  onDownloadCollectorCard,
  onOpenCollectorStudio,
  onLaunchCapability,
  onLaunchClassicSite,
  onOpenCommandPalette,
  discoveredIds,
  onMarkDiscovered,
  onOpenAbout,
  initialAutoOpen = true,
}) => {
  const era = useSystem((s) => s.era);
  const authenticBoot = useSystem((s) => s.authenticBoot);
  const switchEra = useSystem((s) => s.switchEra);
  const setAuthenticBoot = useSystem((s) => s.setAuthenticBoot);
  const [muted, setMuted] = useSimSetting<number>('Muted', 0);
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);
  const [xpVariant, setXpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');

  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const replayIntro = useRealismStore((s) => s.replayIntro);
  const introOpen = useRealismStore((s) => s.introOpen);
  const unlockedCount = useRealismStore((s) => s.unlockedAchievements.length);
  const setTimelapseActive = useRealismStore((s) => s.setTimelapseActive);
  const setGuideOpen = useRealismStore((s) => s.setGuideOpen);
  const setProfileOpen = useRealismStore((s) => s.setProfileOpen);
  const profile = useUserProfile();
  const quests = useQuestsStore();
  const { settings: sysSettings, update: updateSysSettings } = useSystemSettings();
  const reducedMotion = sysSettings.reducedMotion;

  const [isOpen, setIsOpen] = useState<boolean>(() => {
    if (!initialAutoOpen) return false;
    try {
      return !sessionStorage.getItem(SESSION_KEY);
    } catch {
      return true;
    }
  });
  const [tab, setTab] = useState<OverlayTab>('explore');
  const [selectedEra, setSelectedEra] = useState<EraId>(() => era || 'xp');
  const [selectedGroup, setSelectedGroup] = useState<CapabilityGroupDef['id']>('all');
  const [journeysScope, setJourneysScope] = useState<'era' | 'all'>('era');
  const [capScope, setCapScope] = useState<CapScope>('all');
  const [capSearch, setCapSearch] = useState('');
  const [localDiscovered, setLocalDiscovered] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(DISCOVERY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [auditioning, setAuditioning] = useState(false);

  const auditionTimerRef = useRef<number | null>(null);
  const delayedActionTimerRef = useRef<number | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const eraRailRef = useRef<HTMLDivElement | null>(null);

  const isFa = lang === 'fa';
  const audioEnabled = muted === 0;
  const isSharpMetro = selectedEra === '8';
  const meta = ERA_MUSEUM_META[selectedEra] ?? ERA_MUSEUM_META.xp;
  const activeIdx = Math.max(0, ERA_ORDER.indexOf(selectedEra));
  const progressPct = (activeIdx / Math.max(1, ERA_ORDER.length - 1)) * 100;
  const completedQuests = Object.keys(quests.completed).length;
  const totalQuests = QUEST_DEFINITIONS.length;

  useEffect(() => {
    return () => {
      if (auditionTimerRef.current !== null) window.clearTimeout(auditionTimerRef.current);
      if (delayedActionTimerRef.current !== null) window.clearTimeout(delayedActionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (backdropRef.current && backdropRef.current.scrollLeft !== 0) {
      backdropRef.current.scrollLeft = 0;
    }
    const rail = eraRailRef.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth + 4) return;
    const el = rail.querySelector<HTMLElement>(`[data-wo-pill="${selectedEra}"]`);
    if (!el) return;
    const railRect = rail.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const targetLeft = Math.max(
      0,
      Math.min(
        rail.scrollWidth - rail.clientWidth,
        rail.scrollLeft + (elRect.left - railRect.left) - (rail.clientWidth - elRect.width) / 2,
      ),
    );
    rail.scrollTo({ left: targetLeft, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [selectedEra, isOpen, reducedMotion]);

  const closeOverlay = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* storage unavailable */
    }
    setIsOpen(false);
  }, []);

  const triggerHighlightAction = useCallback((targetEra: EraId, actionKey: string) => {
    const wm = useWindowManager.getState();
    const real = useRealismStore.getState();
    const sys = useSystem.getState();

    switch (actionKey) {
      case 'explorer': wm.open('explorer'); break;
      case 'browser': wm.open('browser'); break;
      case 'minesweeper': wm.open('minesweeper'); break;
      case 'yahoo': wm.open('yahoo'); break;
      case 'defrag': wm.open('defrag'); break;
      case 'winamp': wm.open('winamp'); break;
      case 'cdburner': wm.open('cdburner'); break;
      case 'bios': real.setBiosOpen(true); break;
      case 'setup': real.setSetupWizardTarget(targetEra); break;
      case 'degauss':
        real.setBezelEnabled(true);
        sys.triggerDegauss();
        break;
      case 'flip3d': sys.toggleFlip3D(); break;
      case 'personalize': real.setPersonalizeOpen(true); break;
      case 'lock': real.setLockOpen(true); break;
      case 'gadgets': real.setGadgetsVisible(true); break;
      case 'screensaver': real.openScreensaver(); break;
      case 'start': sys.setStartOpen(true); break;
      case 'taskmgr': real.setTaskMgrOpen(true); break;
      case 'mouse': real.setMousePropsOpen(true); break;
      case 'controlpanel': wm.open('controlpanel', { initialTab: 'home' }, { w: 860, h: 580 }); break;
      case 'devmgr': wm.open('controlpanel', { initialSection: 'device-manager' }, { w: 860, h: 580 }); break;
      case 'wei': wm.open('controlpanel', { initialSection: 'wei' }, { w: 860, h: 580 }); break;
      case 'security':
        wm.open('controlpanel', { initialSection: targetEra === 'xp' ? 'security-center' : 'defender' }, { w: 860, h: 580 });
        break;
      case 'switcher': {
        const ordered = [...wm.windows].sort((a, b) => b.z - a.z).map((w) => w.id);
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
      default: real.setGuideOpen(true); break;
    }
  }, []);

  const launchEra = useCallback(
    (target: EraId, withGuide: boolean, actionKey?: string) => {
      try {
        soundEngine.unlock();
      } catch {
        /* ignore */
      }
      const prevEra = useSystem.getState().era;
      const bootEnabled = useSystem.getState().authenticBoot;
      closeOverlay();
      setGuideOpen(withGuide);

      if (target !== prevEra) {
        switchEra(target);
      } else if (audioEnabled) {
        try {
          soundEngine.playStartupChime(target === '95' ? win9xEdition : target);
        } catch {
          /* ignore */
        }
      }

      if (actionKey) {
        const isVisualEffect =
          actionKey === 'lock' || actionKey === 'degauss' || actionKey === 'screensaver' || actionKey === 'flip3d';
        const delayMs = target !== prevEra && bootEnabled && isVisualEffect ? 2450 : 120;
        if (delayedActionTimerRef.current !== null) window.clearTimeout(delayedActionTimerRef.current);
        delayedActionTimerRef.current = window.setTimeout(() => {
          triggerHighlightAction(target, actionKey);
        }, delayMs);
      }
    },
    [audioEnabled, closeOverlay, setGuideOpen, switchEra, triggerHighlightAction, win9xEdition],
  );

  const executeShowcaseLaunch = useCallback(
    (targetEra: EraId, spec: ShowcaseLaunchSpec) => {
      try {
        soundEngine.unlock();
      } catch {
        /* ignore */
      }
      if (spec.kind === 'web-site') {
        closeOverlay();
        if (onLaunchClassicSite) {
          onLaunchClassicSite(spec.url, spec.targetEra);
        } else {
          switchEra(spec.targetEra);
          useWindowManager.getState().open('browser');
        }
        return;
      }

      if (spec.kind === 'helper' && spec.key === 'spotlight') {
        closeOverlay();
        if (onOpenCommandPalette) onOpenCommandPalette();
        else openCommandPalette();
        return;
      }

      const prevEra = useSystem.getState().era;
      closeOverlay();
      if (targetEra !== prevEra) {
        switchEra(targetEra);
      }

      const run = () => {
        if (spec.kind === 'wm-app') {
          useWindowManager.getState().open(spec.appId, spec.payload);
          return;
        }
        switch (spec.key) {
          case 'tinker': openTinker(); break;
          case 'hearts': openHearts(); break;
          case 'chesstitans': openChessTitans(); break;
          case 'purbleplace': openPurblePlace(); break;
          case 'inkball': openInkBall(); break;
          case 'mahjong': openMahjongTitans(); break;
          case 'hover': openHoverGame(); break;
          case 'pinball': openSpacePinball(); break;
          case 'reversi': openReversi(); break;
          case 'skifree': openSkiFree(); break;
          case 'mail-oe': openMailClient('oe'); break;
          case 'mail-winmail': openMailClient('winmail'); break;
          case 'photogallery': openPhotoGallery(); break;
          case 'moviemaker': openMovieMaker(); break;
          case 'soundstudio': openSoundSchemeStudio(); break;
          case 'mediacenter': openMediaCenter(); break;
          case 'dreamscene': openDreamScenePicker(); break;
          case 'messenger-icq': openRetroMessenger('icq'); break;
          case 'messenger-yahoo': openRetroMessenger('yahoo'); break;
          case 'messenger-msn': openRetroMessenger('msn'); break;
          case 'messenger-skype': openRetroMessenger('skype'); break;
          case 'messenger-teams': openRetroMessenger('teams'); break;
          case 'dxdiag': openDxDiag(); break;
          case 'calendar': openCalendar1985(); break;
          case 'winx': openWinXPowerMenu({ toggle: false }); break;
          case 'copilot': toggleWin11Copilot(); break;
          case 'quests': openQuestsPassport(); break;
          case 'egg-win1': openRetroEasterEgg('win1-egg'); break;
          case 'egg-win31': openRetroEasterEgg('win31-egg'); break;
          case 'egg-credits95': openRetroEasterEgg('credits95'); break;
          case 'scr-maze3d':
            window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'maze3d' } }));
            break;
          case 'scr-bubbles':
            window.dispatchEvent(new CustomEvent('wes:launch-screensaver', { detail: { mode: 'bubbles' } }));
            break;
          case 'hotdog':
            switchEra('3.1');
            updateSysSettings({ win31ColorScheme: 'hotdog' });
            break;
          case 'flip3d':
            useSystem.getState().toggleFlip3D();
            break;
          case 'charms':
            document.querySelector<HTMLButtonElement>('[data-testid="win8-charms-btn"]')?.click();
            break;
          case 'actioncenter':
            document.querySelector<HTMLButtonElement>('[data-testid="win10-action-center-btn"]')?.click();
            break;
          case 'quicksettings':
            document.querySelector<HTMLButtonElement>('[data-testid="win11-quick-settings-btn"]')?.click();
            break;
        }
      };

      if (delayedActionTimerRef.current !== null) window.clearTimeout(delayedActionTimerRef.current);
      delayedActionTimerRef.current = window.setTimeout(run, targetEra !== prevEra ? 140 : 40);
    },
    [closeOverlay, onLaunchClassicSite, onOpenCommandPalette, switchEra, updateSysSettings],
  );

  const handleAudition = () => {
    if (onAuditionEraSound) {
      onAuditionEraSound(selectedEra);
    } else {
      try {
        soundEngine.unlock();
        soundEngine.syncVolume();
        soundEngine.playStartupChime(selectedEra === '95' ? win9xEdition : selectedEra);
      } catch {
        /* audio unavailable */
      }
    }
    setAuditioning(true);
    if (auditionTimerRef.current !== null) window.clearTimeout(auditionTimerRef.current);
    auditionTimerRef.current = window.setTimeout(() => setAuditioning(false), 2100);
  };

  const handleWin9xSwitch = (edition: '95' | '98') => {
    if (onChangeWin9xEdition) {
      onChangeWin9xEdition(edition);
      return;
    }
    try {
      sessionStorage.setItem('wes.win9xEdition', edition);
      document.documentElement.dataset.win9xEdition = edition;
      window.dispatchEvent(new CustomEvent('wes:win9x-edition', { detail: edition }));
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime(edition);
    } catch {
      /* ignore */
    }
  };

  const handleWin8Switch = (edition: '8' | '8.1') => {
    if (onChangeWin8Edition) {
      onChangeWin8Edition(edition);
      return;
    }
    try {
      sessionStorage.setItem('wes.win8Edition', edition);
      document.documentElement.dataset.win8Edition = edition;
      window.dispatchEvent(new CustomEvent('wes:win8-edition', { detail: edition }));
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime('8');
    } catch {
      /* ignore */
    }
  };

  const handleCardRevealMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--wo-mx', `${Math.round(e.clientX - r.left)}px`);
    e.currentTarget.style.setProperty('--wo-my', `${Math.round(e.clientY - r.top)}px`);
  };

  const discoveredSet = useMemo(() => {
    const merged = new Set<string>(localDiscovered);
    if (discoveredIds) {
      for (const id of discoveredIds) merged.add(id);
    }
    return merged;
  }, [discoveredIds, localDiscovered]);

  const markDiscovered = useCallback(
    (featureId: string) => {
      if (onMarkDiscovered) onMarkDiscovered(featureId);
      setLocalDiscovered((prev) => {
        if (prev.includes(featureId)) return prev;
        const next = [...prev, featureId];
        try {
          localStorage.setItem(DISCOVERY_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },
    [onMarkDiscovered],
  );

  const handleCollectorExport = () => {
    if (onOpenCollectorStudio) {
      onOpenCollectorStudio(selectedEra);
      return;
    }
    if (onDownloadCollectorCard) {
      onDownloadCollectorCard(selectedEra);
      return;
    }
    downloadEraCollectorCard({
      era: selectedEra,
      win9xEdition,
      win8Edition,
      profile,
      unlockedCount,
      totalAchievements: ACHIEVEMENT_DEFS.length,
      lang,
    });
  };

  const handleTryFeature = (feat: LiveFeatureEntry) => {
    markDiscovered(feat.id);
    if (feat.launchUrl && onLaunchClassicSite) {
      closeOverlay();
      onLaunchClassicSite(feat.launchUrl, feat.targetEra ?? selectedEra);
      return;
    }
    const action = feat.launchAction;
    if (!action) {
      launchEra(feat.targetEra ?? selectedEra, false);
      return;
    }
    if (action === 'collectorStudio' && onOpenCollectorStudio) {
      onOpenCollectorStudio(feat.targetEra ?? selectedEra);
      return;
    }
    if (action === 'about' && onOpenAbout) {
      onOpenAbout();
      return;
    }
    if (action === 'audition') {
      handleAudition();
      return;
    }
    closeOverlay();
    if (onLaunchCapability) {
      onLaunchCapability(action, feat.targetEra ?? selectedEra);
      return;
    }
    launchEra(feat.targetEra ?? selectedEra, false, action);
  };

  const handleJourneyClick = (journey: GuidedJourneyDef) => {
    closeOverlay();
    if (onLaunchJourney) {
      onLaunchJourney(journey);
      return;
    }
    if (journey.win9xEdition) handleWin9xSwitch(journey.win9xEdition);
    if (journey.win8Edition) handleWin8Switch(journey.win8Edition);
    switchEra(journey.era);
  };

  useEffect(() => {
    const onOpenGuide = () => {
      setTab('explore');
      setSelectedEra(useSystem.getState().era);
      setIsOpen(true);
    };
    window.addEventListener(WELCOME_OPEN_EVENT, onOpenGuide);
    return () => window.removeEventListener(WELCOME_OPEN_EVENT, onOpenGuide);
  }, []);

  useEffect(() => {
    if (!isOpen || introOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeOverlay();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedEra((cur) => {
          const idx = ERA_ORDER.indexOf(cur);
          return ERA_ORDER[(idx - 1 + ERA_ORDER.length) % ERA_ORDER.length];
        });
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedEra((cur) => {
          const idx = ERA_ORDER.indexOf(cur);
          return ERA_ORDER[(idx + 1) % ERA_ORDER.length];
        });
        return;
      }
      if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag && ['button', 'input', 'select', 'textarea', 'a'].includes(tag)) return;
        e.preventDefault();
        launchEra(selectedEra, false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, introOpen, selectedEra, closeOverlay, launchEra]);

  const scopeAndSearchFeatures = useMemo(() => {
    const q = capSearch.trim().toLowerCase();
    return LIVE_FEATURES.filter((f) => {
      if (capScope === 'native') {
        const matchesEra = f.eraScope === 'all' || !f.eraScope || f.eraScope.includes(selectedEra);
        if (!matchesEra) return false;
      } else if (capScope === 'v3') {
        if (!f.isNewInV3 && !f.isNew) return false;
      }
      if (q) {
        const hay = `${f.titleFa} ${f.titleEn} ${f.descFa} ${f.descEn} ${f.shortcut ?? ''} ${f.phaseTag ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [capScope, capSearch, selectedEra]);

  const filteredFeatures = useMemo(() => {
    if (selectedGroup === 'all') return scopeAndSearchFeatures;
    const grp = CAPABILITY_GROUPS.find((g) => g.id === selectedGroup);
    if (!grp) return scopeAndSearchFeatures;
    return scopeAndSearchFeatures.filter((f) => grp.categories.includes(f.category));
  }, [scopeAndSearchFeatures, selectedGroup]);

  const v3FeatureCount = useMemo(
    () => LIVE_FEATURES.filter((f) => f.isNewInV3 || f.isNew).length,
    [],
  );

  const discoveredCount = useMemo(
    () => LIVE_FEATURES.filter((f) => discoveredSet.has(f.id)).length,
    [discoveredSet],
  );

  if (!isOpen) return null;

  const displayName = getAccurateEraTitle(selectedEra, win9xEdition, win8Edition, isFa);
  const displayYear = getAccurateEraYear(selectedEra, win9xEdition, win8Edition, isFa);
  const displayCodename = getAccurateEraCodename(selectedEra, win9xEdition, win8Edition);
  const displayBuild =
    selectedEra === '95' && win9xEdition === '95'
      ? '4.00.950'
      : selectedEra === '8'
        ? win8Edition === '8' ? '6.2.9200' : '6.3.9600'
        : meta.buildNumber;

  const rOuter = isSharpMetro ? 'rounded-none' : 'sm:rounded-2xl rounded-none';
  const rCard = isSharpMetro ? 'rounded-none' : 'rounded-xl';
  const rBtn = isSharpMetro ? 'rounded-none' : 'rounded-lg';
  const rPill = isSharpMetro ? 'rounded-none' : 'rounded-full';
  const mustTries = WELCOME_ERA_MUST_TRIES[selectedEra] ?? WELCOME_ERA_MUST_TRIES.xp;
  const designDna = getEraDesignDna(selectedEra, win9xEdition, win8Edition, isFa);
  const curatorRank = getCuratorRank(completedQuests);
  const accurateTagline = getAccurateEraTagline(selectedEra, win9xEdition, win8Edition, isFa);

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label="Windows Museum Grand Temporal Atrium"
      data-testid="welcome-overlay"
      data-std-cursor="true"
      dir={isFa ? 'rtl' : 'ltr'}
      className="wo4-backdrop-in fixed inset-0 overflow-x-hidden overflow-y-auto flex items-center justify-center p-0 sm:p-4 bg-black/82 backdrop-blur-lg"
      style={{
        zIndex: OVERLAY_Z,
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, system-ui, sans-serif'
          : 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
      }}
      onClick={closeOverlay}
    >
      <style>{WELCOME_ATRIUM_CSS}</style>

      {/* Subtle Living Atrium Ambient Light-Field Layer */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {(selectedEra === '1.0' || selectedEra === '3.1' || selectedEra === '95') && (
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 1px, transparent 1px, transparent 4px)',
            }}
          />
        )}
        <div
          className={`absolute -top-24 start-[12%] w-[420px] h-[420px] rounded-full blur-[110px] opacity-[0.22] transition-colors duration-700 ${
            reducedMotion || introOpen ? '' : 'wo4-ambient-orb'
          }`}
          style={{ background: meta.accentHex }}
        />
        <div
          className={`absolute -bottom-28 end-[10%] w-[460px] h-[460px] rounded-full blur-[120px] opacity-[0.18] transition-colors duration-700 ${
            reducedMotion || introOpen ? '' : 'wo4-ambient-orb-slow'
          }`}
          style={{
            background:
              selectedEra === 'vista' || selectedEra === '7'
                ? '#2DD4BF'
                : selectedEra === '11'
                  ? '#818CF8'
                  : selectedEra === '8'
                    ? '#00ADEF'
                    : meta.accentHex,
          }}
        />
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className={`wo4-modal-in relative z-10 mx-auto w-full sm:max-w-[min(1160px,calc(100vw-24px))] min-w-0 h-[100dvh] sm:h-auto sm:max-h-[94dvh] flex flex-col overflow-hidden bg-[#060B16]/95 text-slate-100 border-0 sm:border transition-colors duration-300 ${rOuter}`}
        style={{
          borderColor: `${meta.accentHex}66`,
          boxShadow: `0 30px 110px rgba(0,0,0,0.92), 0 0 60px ${meta.accentHex}26`,
        }}
      >
        {/* Subtle Architectural Grid & Ambient Era Blooms */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.25) 1px, transparent 1px)',
            backgroundSize: '34px 34px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -start-24 w-80 h-80 rounded-full blur-3xl opacity-28 transition-colors duration-500"
          style={{ background: meta.accentHex }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -end-24 w-80 h-80 rounded-full blur-3xl opacity-20 transition-colors duration-500"
          style={{ background: meta.accentHex }}
        />

        {/* Top 2px Specular Era Light Beam (3px #00ADEF bar in Win 8/8.1) */}
        <div
          aria-hidden="true"
          className="relative z-20 w-full shrink-0"
          style={{
            height: isSharpMetro ? 3 : 2,
            background: isSharpMetro
              ? '#00ADEF'
              : `linear-gradient(90deg, transparent 3%, ${meta.accentHex} 28%, rgba(255,255,255,0.92) 50%, ${meta.accentHex} 72%, transparent 97%)`,
            boxShadow: `0 0 14px ${meta.accentHex}`,
          }}
        />

        {/* ROW 1: Compact, Zero-Duplication Brand & Control Bar */}
        <header
          className="relative z-10 px-3 sm:px-5 py-2 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0"
          style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0px))' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-1.5 bg-white/[0.07] border shrink-0 transition-colors duration-300 ${rBtn}`}
              style={{ borderColor: `${meta.accentHex}66`, boxShadow: `0 0 14px ${meta.accentHex}24` }}
            >
              <EraWindowsLogo era={selectedEra} size={22} active />
            </div>
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap">
                {isFa ? 'موزه ویندوز' : 'Windows Museum'}
              </h1>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold border whitespace-nowrap ${rPill}`}
                style={{
                  background: `${meta.accentHex}26`,
                  borderColor: `${meta.accentHex}70`,
                  color: '#FFFFFF',
                }}
              >
                {isFa ? 'نسخه کلکسیونی' : "Collector's Edition"}
              </span>
              <button
                type="button"
                data-testid="welcome-quests-badge"
                onClick={() => {
                  closeOverlay();
                  openQuestsPassport();
                }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-bold cursor-pointer transition-colors whitespace-nowrap ${rPill}`}
              >
                <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M8 1.5l1.9 4.1 4.4.5-3.3 3 .9 4.4L8 11.2l-3.9 2.3.9-4.4-3.3-3 4.4-.5L8 1.5Z" />
                </svg>
                <span className="tabular-nums">{isFa ? `ماموریت ${completedQuests}/${totalQuests}` : `Quests ${completedQuests}/${totalQuests}`}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
            <div className={`inline-flex bg-white/10 border border-white/15 p-0.5 text-[10px] ${rPill}`}>
              <button
                type="button"
                onClick={() => setLang('fa')}
                className={`px-2 py-0.5 cursor-pointer transition-colors ${rPill} ${
                  isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                FA
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 cursor-pointer transition-colors ${rPill} ${
                  !isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              data-testid="welcome-spotlight-btn"
              onClick={() => {
                closeOverlay();
                if (onOpenCommandPalette) onOpenCommandPalette();
                else openCommandPalette();
              }}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/[0.08] hover:bg-white/[0.16] border border-white/16 text-[10.5px] font-semibold text-white cursor-pointer transition-colors ${rPill}`}
            >
              <svg width="11.5" height="11.5" viewBox="0 0 16 16" fill="none" stroke={meta.accentHex} strokeWidth="2" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <span className="font-mono text-[10px]">Ctrl+K</span>
            </button>

            <button
              type="button"
              onClick={() => {
                closeOverlay();
                setTimelapseActive(true);
              }}
              className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[10.5px] font-semibold text-sky-100 cursor-pointer transition-colors ${rPill}`}
            >
              <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <polygon points="3,2 10,6 3,10" />
              </svg>
              <span>{isFa ? 'تور خودکار' : 'Auto Tour'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                closeOverlay();
                replayIntro();
              }}
              className={`hidden lg:inline-flex items-center gap-1 px-2.5 py-1 bg-white/[0.07] hover:bg-white/[0.16] border border-white/15 text-[10.5px] font-semibold text-slate-100 cursor-pointer transition-colors ${rPill}`}
            >
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 8a5.5 5.5 0 1 1 1.6 3.9M2.5 13.5V9.5h4" />
              </svg>
              <span>{isFa ? 'اینترو' : 'Intro'}</span>
            </button>

            {onOpenAbout && (
              <button
                type="button"
                onClick={onOpenAbout}
                className={`inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/45 text-[10.5px] font-semibold text-indigo-100 cursor-pointer transition-colors ${rPill}`}
              >
                <svg width="11.5" height="11.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="8" cy="8" r="5.6" />
                  <path d="M8 7.5v3.6M8 5h.01" strokeLinecap="round" />
                </svg>
                <span className="hidden sm:inline">{isFa ? 'درباره' : 'About'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="welcome-close-btn"
              onClick={closeOverlay}
              aria-label="Close"
              className={`w-7 h-7 bg-white/10 hover:bg-rose-500/40 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer transition-colors ${rPill}`}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
          </div>
        </header>

        {/* ROW 2: Luminous 40-Year Interactive Conduit Rail */}
        <section className="relative z-10 px-3 sm:px-5 py-2 border-b border-white/10 bg-[#090F1D]/95 shrink-0">
          <div ref={eraRailRef} className="w-full overflow-x-auto scrollbar-none" dir="ltr">
            <div className="relative flex w-full min-w-[660px] items-center justify-between gap-1">
              {/* Continuous luminous track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[2.5px] bg-white/14 rounded-full overflow-hidden z-0"
              >
                <div
                  className="relative h-full overflow-hidden transition-all duration-300"
                  style={{
                    width: `${progressPct}%`,
                    background: `linear-gradient(90deg, #00E5FF, #38BDF8, ${meta.accentHex})`,
                    boxShadow: `0 0 12px ${meta.accentHex}`,
                  }}
                >
                  {!reducedMotion && !introOpen && (
                    <span
                      className="wo4-rail-pulse absolute inset-y-0 w-24"
                      style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.78), transparent)' }}
                    />
                  )}
                </div>
              </div>

              {ERA_ORDER.map((id) => {
                const item = ERA_MUSEUM_META[id];
                const active = selectedEra === id;
                const nodeLabel =
                  id === '95'
                    ? win9xEdition === '95' ? '95' : '98 SE'
                    : id === '8'
                      ? win8Edition === '8' ? '8.0' : '8.1'
                      : item.shortName;
                const nodeYear =
                  id === '95'
                    ? win9xEdition === '95' ? '1995' : '1998'
                    : id === '8'
                      ? win8Edition === '8' ? '2012' : '2013'
                      : item.year;
                return (
                  <button
                    key={id}
                    type="button"
                    data-wo-pill={id}
                    data-testid={`welcome-era-${id}`}
                    onClick={() => setSelectedEra(id)}
                    className={`relative z-10 flex items-center gap-1.5 px-2 py-1 border cursor-pointer transition-all shrink-0 whitespace-nowrap ${
                      isSharpMetro ? 'rounded-none' : 'rounded-lg'
                    } ${active ? 'text-white' : 'text-slate-300 hover:text-white'}`}
                    style={
                      active
                        ? {
                            background: `linear-gradient(145deg, ${item.accentHex}40, #0D182F)`,
                            borderColor: '#FFFFFF',
                            boxShadow: `0 0 16px ${item.accentHex}55, inset 0 1px 0 rgba(255,255,255,0.4)`,
                          }
                        : {
                            background: '#0B1324',
                            borderColor: 'rgba(255,255,255,0.12)',
                          }
                    }
                  >
                    <EraWindowsLogo era={id} size={16} active={active} />
                    <span className="flex flex-col items-start leading-tight">
                      <span className="text-[10px] font-bold">{nodeLabel}</span>
                      <span className="text-[8.5px] font-mono opacity-70">{nodeYear}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ROW 3: Clean 3-Tab Bar + Compact v3.0 Highlight Pill */}
        <div className="relative z-10 px-3 sm:px-5 py-1.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 shrink-0 bg-white/[0.015]">
          <div className={`inline-flex p-0.5 bg-white/[0.06] border border-white/12 gap-0.5 ${rBtn}`}>
            {(
              [
                {
                  id: 'explore' as OverlayTab,
                  fa: 'نمای زنده نسل',
                  en: 'Explore Era',
                  icon: (
                    <svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="2" y="2.5" width="12" height="8.5" rx="1.2" />
                      <path d="M5.5 13.5h5M8 11v2.5" />
                    </svg>
                  ),
                },
                {
                  id: 'journeys' as OverlayTab,
                  fa: 'مسیرهای سفر',
                  en: 'Guided Journeys',
                  icon: (
                    <svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <circle cx="8" cy="8" r="5.5" />
                      <polygon points="10.2,5.8 8.8,8.8 5.8,10.2 7.2,7.2" />
                    </svg>
                  ),
                },
                {
                  id: 'capabilities' as OverlayTab,
                  fa: `امکانات زنده (${LIVE_FEATURES.length}+)`,
                  en: `Live Capabilities (${LIVE_FEATURES.length}+)`,
                  icon: (
                    <svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="2" y="2.5" width="5" height="5" rx="0.8" />
                      <rect x="9" y="2.5" width="5" height="5" rx="0.8" />
                      <rect x="2" y="9.5" width="5" height="5" rx="0.8" />
                      <rect x="9" y="9.5" width="5" height="5" rx="0.8" />
                    </svg>
                  ),
                },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`welcome-tab-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-all whitespace-nowrap ${rBtn} ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                  style={
                    active
                      ? {
                          background: `${meta.accentHex}34`,
                          border: `1px solid ${meta.accentHex}85`,
                          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22)`,
                        }
                      : { border: '1px solid transparent' }
                  }
                >
                  {t.icon}
                  <span>{isFa ? t.fa : t.en}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2 text-[10px]">
            <span
              className={`px-2 py-0.5 font-mono font-semibold border whitespace-nowrap ${rPill}`}
              style={{
                background: 'rgba(255,255,255,0.05)',
                borderColor: 'rgba(255,255,255,0.14)',
                color: '#CBD5E1',
              }}
            >
              {isFa
                ? '۹ نسل · ۱۶+ بازی · مدیاپلیر ۷نسلی · چت ۵نسلی · ۱۴ سایت'
                : '9 OS · 16+ Games · 7-Gen WMP · 5-Gen Messenger · 14 Sites'}
            </span>
            <span className="font-mono text-slate-400">
              {isFa ? '←/→ · Enter' : '←/→ · Enter'}
            </span>
          </div>
        </div>

        {/* Scrollable 3-Tab Exhibition Stage */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 sm:px-5 py-3">
          {tab === 'explore' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
              {/* Left Column: Sculpted Diorama Monitor + ALL 4 Unclipped Specs + Profile Card */}
              <div className="md:col-span-5 flex flex-col gap-2 min-w-0">
                <EraDioramaMonitor
                  era={selectedEra}
                  win9xEdition={win9xEdition}
                  onChangeWin9xEdition={handleWin9xSwitch}
                  win8Edition={win8Edition}
                  onChangeWin8Edition={handleWin8Switch}
                  xpVariant={xpVariant}
                  onChangeXpVariant={setXpVariant}
                  darkMode={darkMode === 1}
                  onChangeDarkMode={(d) => setDarkMode(d ? 1 : 0)}
                  win31Scheme={sysSettings.win31ColorScheme}
                  onChangeWin31Scheme={(win31ColorScheme) => updateSysSettings({ win31ColorScheme })}
                  auditioning={auditioning}
                  onAudition={handleAudition}
                  isFa={isFa}
                  accentHex={meta.accentHex}
                  muted={!audioEnabled}
                  reducedMotion={reducedMotion}
                  isActive={isOpen && !introOpen && tab === 'explore'}
                  onDoubleClickEnter={() => launchEra(selectedEra, false)}
                />

                {/* All 4 Historical Hardware Spec Cards (100% Unclipped!) */}
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  {[
                    { id: 'cpu' as const, k: 'CPU', v: meta.historicalSpecs.cpu, c: '#38BDF8' },
                    { id: 'ram' as const, k: 'RAM', v: meta.historicalSpecs.ram, c: '#34D399' },
                    { id: 'display' as const, k: isFa ? 'نمایشگر' : 'DISPLAY', v: meta.historicalSpecs.display, c: '#A78BFA' },
                    { id: 'build' as const, k: isFa ? 'ساخت' : 'BUILD', v: `${displayBuild} · ${displayCodename}`, c: '#F59E0B' },
                  ].map((spec) => (
                    <div
                      key={spec.id}
                      data-testid={`welcome-spec-${spec.id}`}
                      className={`px-2.5 py-1.5 bg-white/[0.045] border border-white/12 min-w-0 ${rCard}`}
                    >
                      <div className="flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-wider" style={{ color: spec.c }}>
                        <SpecIcon id={spec.id} />
                        <span>{spec.k}</span>
                      </div>
                      <div className="font-semibold text-white text-[10.5px] leading-snug mt-0.5 break-words">
                        {spec.v}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Metallic Collector Pass with Live Curator Rank Badge */}
                <div
                  data-testid="welcome-collector-pass"
                  className={`relative overflow-hidden flex items-center justify-between gap-2 px-2.5 py-1.5 border ${rCard}`}
                  style={{
                    background: `linear-gradient(135deg, rgba(30,41,59,0.76) 0%, rgba(15,23,42,0.88) 52%, ${curatorRank.accentHex}22 100%)`,
                    borderColor: `${curatorRank.accentHex}55`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 6px 18px rgba(0,0,0,0.36)`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-white/[0.08] to-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      switchEra(selectedEra);
                      closeOverlay();
                      setProfileOpen(true);
                    }}
                    className="relative z-10 flex items-center gap-2 text-start cursor-pointer hover:opacity-90 transition-opacity min-w-0"
                  >
                    <EraAvatarSvg
                      era={selectedEra}
                      avatarId={profile.eraAvatars[selectedEra]}
                      displayName={profile.displayName}
                      size={28}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[11px] font-bold text-white truncate">{profile.displayName}</span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[8px] font-bold border shrink-0 whitespace-nowrap ${rPill}`}
                          style={{
                            color: curatorRank.accentHex,
                            borderColor: `${curatorRank.accentHex}66`,
                            background: `${curatorRank.accentHex}1A`,
                          }}
                        >
                          <svg width="8" height="8" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                            <path d="M8 1.4l1.9 4.2 4.5.4-3.4 3 1 4.4L8 11.1l-4 2.3 1-4.4-3.4-3 4.5-.4L8 1.4Z" />
                          </svg>
                          <span>{isFa ? curatorRank.titleFa : curatorRank.titleEn}</span>
                        </span>
                      </div>
                      <div className="text-[9px] font-mono text-slate-400 truncate">{profile.computerName}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={handleCollectorExport}
                    title={getCollectorCardLabel(selectedEra, lang, win9xEdition, win8Edition)}
                    className={`relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-100 text-[10px] font-semibold cursor-pointer transition-colors shrink-0 ${rBtn}`}
                  >
                    <svg width="11.5" height="11.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="2" y="3.5" width="12" height="9" rx="1.4" />
                      <path d="M5 7h3M5 9.5h6" />
                    </svg>
                    <span>{isFa ? 'کارت ۳بعدی' : '3D Card'}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Era Hero Narrative + 4 Jewel-Box Must-Try Cards + Design DNA Strip */}
              <div
                key={selectedEra}
                className={`md:col-span-7 flex flex-col justify-between gap-3 p-3.5 sm:p-4 bg-white/[0.03] border border-white/12 min-w-0 ${
                  reducedMotion ? '' : 'wo4-stage-fade'
                } ${rCard}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
                        {displayName}
                      </h2>
                      <span
                        dir="ltr"
                        data-testid="welcome-year-odometer"
                        className="inline-flex items-baseline overflow-hidden h-[1.35em] leading-[1.35em] font-mono text-base sm:text-lg font-black tabular-nums shrink-0"
                        style={{ color: meta.accentHex }}
                      >
                        {displayYear.split('').map((ch, idx) => (
                          <span
                            key={`${selectedEra}-${displayYear}-${idx}`}
                            className={reducedMotion ? 'inline-block' : 'wo4-odo-digit inline-block'}
                            style={reducedMotion ? undefined : { animationDelay: `${idx * 28}ms` }}
                          >
                            {ch}
                          </span>
                        ))}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${rPill}`}
                      style={{
                        background: `${meta.accentHex}22`,
                        borderColor: `${meta.accentHex}66`,
                        color: meta.accentHex,
                      }}
                    >
                      {displayCodename}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-[12.5px] text-slate-300 leading-relaxed">
                    {accurateTagline}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-200 mb-2 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.accentHex, boxShadow: `0 0 8px ${meta.accentHex}` }} />
                    <span>
                      {isFa
                        ? 'پیشنهادهای شاخص این نسل (اجرای مستقیم با یک کلیک):'
                        : 'Must-Try in This Era (1-Click Direct Launch):'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {mustTries.map((hl) => (
                      <button
                        key={hl.id}
                        type="button"
                        data-testid={`welcome-musttry-${hl.id}`}
                        onMouseMove={handleCardRevealMove}
                        onClick={() => executeShowcaseLaunch(selectedEra, hl.launch)}
                        className={`group relative flex items-center justify-between gap-2.5 p-2.5 bg-white/[0.05] hover:bg-white/[0.11] border border-white/12 hover:border-white/35 text-start cursor-pointer transition-all overflow-hidden ${
                          reducedMotion ? '' : 'hover:-translate-y-[1px]'
                        } ${rCard}`}
                      >
                        {!reducedMotion && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            style={{
                              background: `radial-gradient(140px circle at var(--wo-mx, 50%) var(--wo-my, 50%), ${hl.accentHex}28, transparent 72%)`,
                            }}
                          />
                        )}
                        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-9 h-9 flex items-center justify-center border shrink-0 ${rBtn}`}
                            style={{
                              color: hl.accentHex,
                              borderColor: `${hl.accentHex}6B`,
                              background: `linear-gradient(145deg, ${hl.accentHex}30, rgba(6,12,24,0.82))`,
                              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.26), 0 4px 12px rgba(0,0,0,0.4)`,
                            }}
                          >
                            {hl.appIcon ? (
                              <AppSpecificIcon id={hl.appIcon} size={22} era={selectedEra} />
                            ) : (
                              <FallbackGlyph kind={hl.fallbackGlyph} size={18} />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11.5px] font-bold text-white leading-snug break-words">
                              {isFa ? hl.titleFa : hl.titleEn}
                            </div>
                            <div className="text-[10px] text-slate-300/85 leading-snug mt-0.5 break-words">
                              {isFa ? hl.descFa : hl.descEn}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`relative z-10 w-6 h-6 flex items-center justify-center shrink-0 transition-transform ${
                            reducedMotion ? '' : 'group-hover:scale-110'
                          } ${rBtn}`}
                          style={{ background: `${hl.accentHex}28`, color: hl.accentHex }}
                        >
                          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d={isFa ? 'M7.5 2.5L4 6l3.5 3.5' : 'M4.5 2.5L8 6l-3.5 3.5'} strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Signature 3-Pill Design DNA Strip */}
                <div
                  data-testid="welcome-design-dna"
                  className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center gap-1.5"
                >
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 me-1 shrink-0">
                    {isFa ? 'هویت طراحی:' : 'Design DNA:'}
                  </span>
                  {designDna.map((trait) => (
                    <span
                      key={trait}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-semibold border whitespace-nowrap ${rPill}`}
                      style={{
                        background: `${meta.accentHex}18`,
                        borderColor: `${meta.accentHex}48`,
                        color: '#E2E8F0',
                        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14)`,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: meta.accentHex, boxShadow: `0 0 6px ${meta.accentHex}` }}
                      />
                      <span>{trait}</span>
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => launchEra(selectedEra, true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/45 text-amber-200 text-[11px] font-semibold cursor-pointer transition-colors ${rBtn}`}
                  >
                    <svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M2.5 3.5h4.2c.7 0 1.3.5 1.3 1.2v8.8c0-.6-.6-1-1.3-1H2.5V3.5Zm11 0H9.3c-.7 0-1.3.5-1.3 1.2v8.8c0-.6.6-1 1.3-1h4.2V3.5Z" />
                    </svg>
                    <span>
                      {isFa ? `شروع با راهنمای ${displayName}` : `Launch with ${displayName} Guide`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('journeys')}
                    className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    {isFa ? 'مشاهده سفرهای ۴۰ ساله' : 'Browse 40-Year Expeditions'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'journeys' && (
            <div className="space-y-4">
              {/* Top: Era / All-Era Missions */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      {journeysScope === 'era'
                        ? isFa ? `ماموریت‌های ویژه ${displayName}` : `Missions for ${displayName}`
                        : isFa ? 'سفرهای برگزیده در تمام ۹ نسل' : 'Signature Missions Across All 9 Eras'}
                    </div>
                    <p className="text-[10.5px] text-slate-300 mt-0.5">
                      {isFa
                        ? 'با یک کلیک وارد نسل شوید؛ تم، سخت‌افزار و برنامه‌ها خودکار آماده می‌شوند.'
                        : 'One-click launch with era themes, presets, and curated apps opened automatically.'}
                    </p>
                  </div>
                  <div dir="ltr" className={`inline-flex bg-white/[0.06] border border-white/15 p-0.5 text-[10px] ${rPill}`}>
                    <button
                      type="button"
                      onClick={() => setJourneysScope('era')}
                      className={`px-2.5 py-0.5 cursor-pointer ${rPill} ${
                        journeysScope === 'era' ? 'bg-sky-500 text-white font-semibold' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {isFa ? 'این نسل' : 'This Era'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setJourneysScope('all')}
                      className={`px-2.5 py-0.5 cursor-pointer ${rPill} ${
                        journeysScope === 'all' ? 'bg-sky-500 text-white font-semibold' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {isFa ? 'همه ۹ نسل' : 'All 9 Eras'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {(journeysScope === 'era' ? ERA_GUIDED_JOURNEYS[selectedEra] ?? GUIDED_JOURNEYS : GUIDED_JOURNEYS).map((j) => {
                    const tags = isFa ? j.presetTagsFa : j.presetTagsEn;
                    return (
                      <div
                        key={j.id}
                        onMouseMove={handleCardRevealMove}
                        className={`group relative p-3 bg-white/[0.045] hover:bg-white/[0.08] border flex flex-col justify-between gap-2.5 overflow-hidden transition-colors ${rCard}`}
                        style={{
                          borderColor: `${j.accentHex}55`,
                          boxShadow: `inset 0 0 24px ${j.accentHex}10`,
                        }}
                      >
                        {!reducedMotion && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            style={{
                              background: `radial-gradient(180px circle at var(--wo-mx, 50%) var(--wo-my, 50%), ${j.accentHex}20, transparent 72%)`,
                            }}
                          />
                        )}
                        <div className="relative z-10 flex items-start gap-2.5">
                          <div
                            className={`p-2 bg-black/45 border shrink-0 ${rBtn}`}
                            style={{ borderColor: `${j.accentHex}66` }}
                          >
                            <EraWindowsLogo era={j.era} size={26} active />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
                              {isFa ? j.titleFa : j.titleEn}
                            </h3>
                            <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                              {isFa ? j.descFa : j.descEn}
                            </p>
                          </div>
                        </div>
                        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex flex-wrap gap-1">
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className={`px-2 py-0.5 text-[9.5px] font-semibold border border-white/15 bg-white/[0.06] text-slate-200 ${rPill}`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleJourneyClick(j)}
                            className={`px-3 py-1 text-[11px] font-bold text-white cursor-pointer hover:brightness-110 shrink-0 ${rBtn}`}
                            style={{
                              background: `linear-gradient(135deg, ${j.accentHex}, #1E3A8A)`,
                              boxShadow: `0 4px 14px ${j.accentHex}44`,
                            }}
                          >
                            {isFa ? 'شروع مسیر' : 'Start Journey'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom: 4-Card 40-Year Curated Expeditions (Eliminates Empty Void!) */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_#F59E0B]" />
                    <span>{isFa ? 'اکسپدیشن‌های ۴۰ ساله موزه' : '40-Year Curated Expeditions'}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">1985 – 2026</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CURATED_EXPEDITIONS.map((exp) => (
                    <button
                      key={exp.id}
                      type="button"
                      data-testid={`welcome-expedition-${exp.id}`}
                      onMouseMove={handleCardRevealMove}
                      onClick={() => executeShowcaseLaunch(exp.era, exp.launch)}
                      className={`group relative p-3 bg-white/[0.045] hover:bg-white/[0.1] border text-start flex flex-col justify-between gap-2.5 overflow-hidden cursor-pointer transition-all ${
                        reducedMotion ? '' : 'hover:-translate-y-[1px]'
                      } ${rCard}`}
                      style={{ borderColor: `${exp.accentHex}55` }}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`w-9 h-9 flex items-center justify-center border shrink-0 ${rBtn}`}
                          style={{
                            color: exp.accentHex,
                            borderColor: `${exp.accentHex}70`,
                            background: `linear-gradient(145deg, ${exp.accentHex}30, rgba(6,12,24,0.82))`,
                          }}
                        >
                          {exp.appIcon ? (
                            <AppSpecificIcon id={exp.appIcon} size={22} era={exp.era} />
                          ) : (
                            <FallbackGlyph kind={exp.fallbackGlyph} size={18} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white leading-snug">
                              {isFa ? exp.titleFa : exp.titleEn}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[9px] font-mono font-bold border shrink-0 ${rPill}`}
                              style={{ color: exp.accentHex, borderColor: `${exp.accentHex}66`, background: `${exp.accentHex}18` }}
                            >
                              {isFa ? exp.durationFa : exp.durationEn}
                            </span>
                          </div>
                          <p className="mt-1 text-[10.5px] text-slate-300 leading-snug">
                            {isFa ? exp.descFa : exp.descEn}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-white/[0.08]">
                        {(isFa ? exp.stopsFa : exp.stopsEn).map((stop) => (
                          <span key={stop} className={`px-1.5 py-0.5 text-[9px] font-mono bg-black/35 border border-white/12 text-slate-200 ${rBtn}`}>
                            {stop}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'capabilities' && (
            <div className="space-y-2.5">
              {/* Single Compact Control Row: Search + Scope + Discovery Progress */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
                <div className="lg:col-span-5 relative flex items-center">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                    className="pointer-events-none absolute start-2.5 text-slate-400"
                  >
                    <circle cx="7.2" cy="7.2" r="4.6" />
                    <path d="M10.7 10.7 13.8 13.8" />
                  </svg>
                  <input
                    type="text"
                    value={capSearch}
                    onChange={(e) => setCapSearch(e.target.value)}
                    placeholder={isFa ? 'جستجو در امکانات و میانبرها...' : 'Search capabilities, shortcuts...'}
                    className={`w-full h-8 ps-8 pe-7 bg-black/45 border border-white/15 focus:border-sky-400/70 focus:outline-none text-xs text-white placeholder:text-slate-400 ${rBtn}`}
                  />
                  {capSearch && (
                    <button
                      type="button"
                      onClick={() => setCapSearch('')}
                      aria-label="Clear search"
                      className="absolute end-2 w-4 h-4 rounded-full bg-white/15 text-slate-200 text-[10px] flex items-center justify-center cursor-pointer"
                    >
                      x
                    </button>
                  )}
                </div>

                <div className={`lg:col-span-4 inline-flex items-center p-0.5 bg-black/45 border border-white/15 gap-0.5 ${rBtn}`}>
                  {(
                    [
                      { id: 'native' as CapScope, label: isFa ? `اختصاصی ${meta.shortName}` : `Native ${meta.shortName}` },
                      { id: 'all' as CapScope, label: isFa ? 'همه' : 'All Eras' },
                      { id: 'v3' as CapScope, label: isFa ? `ویژه‌های کلکسیونی (${v3FeatureCount})` : `Collector Highlights (${v3FeatureCount})` },
                    ] as const
                  ).map((sc) => {
                    const active = capScope === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setCapScope(sc.id)}
                        className={`flex-1 px-2 py-1 text-[10px] font-semibold cursor-pointer whitespace-nowrap ${rBtn} ${
                          active ? 'text-white' : 'text-slate-300 hover:text-white'
                        }`}
                        style={
                          active
                            ? { background: `${meta.accentHex}34`, border: `1px solid ${meta.accentHex}75` }
                            : { border: '1px solid transparent' }
                        }
                      >
                        {sc.label}
                      </button>
                    );
                  })}
                </div>

                <div className={`lg:col-span-3 px-2.5 py-1 bg-white/[0.04] border border-white/10 ${rBtn}`}>
                  <div className="flex items-center justify-between text-[10px] mb-0.5">
                    <span className="font-semibold text-slate-200">{isFa ? 'پیشرفت کشف' : 'Discovery'}</span>
                    <span className="font-bold tabular-nums" style={{ color: meta.accentHex }}>
                      {discoveredCount}/{LIVE_FEATURES.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round((discoveredCount / Math.max(1, LIVE_FEATURES.length)) * 100)}%`,
                        background: `linear-gradient(90deg, ${meta.accentHex}, #34D399)`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Single-Row Horizontally Scrollable Filter Groups */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                {CAPABILITY_GROUPS.map((grp) => {
                  const active = selectedGroup === grp.id;
                  const count =
                    grp.id === 'all'
                      ? scopeAndSearchFeatures.length
                      : scopeAndSearchFeatures.filter((f) => grp.categories.includes(f.category)).length;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => setSelectedGroup(grp.id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-[10.5px] font-semibold border cursor-pointer transition-colors whitespace-nowrap ${rPill} ${
                        active ? 'text-white' : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/12 text-slate-300'
                      }`}
                      style={
                        active
                          ? { background: `${grp.accentHex}2E`, borderColor: `${grp.accentHex}88` }
                          : undefined
                      }
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: grp.accentHex }} />
                      <span>{isFa ? grp.titleFa : grp.titleEn}</span>
                      <span className="opacity-65 text-[9.5px] tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Capabilities Grid (Nearly 2x Visible Card Area!) */}
              {filteredFeatures.length === 0 ? (
                <div className={`py-8 text-center bg-white/[0.03] border border-dashed border-white/15 ${rCard}`}>
                  <div className="text-sm font-bold text-slate-200">
                    {isFa ? 'موردی با این فیلتر پیدا نشد' : 'No matching capabilities found'}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCapSearch('');
                      setCapScope('all');
                      setSelectedGroup('all');
                    }}
                    className={`mt-2.5 px-3 py-1 bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-xs font-semibold text-sky-100 cursor-pointer ${rBtn}`}
                  >
                    {isFa ? 'بازنشانی فیلترها' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredFeatures.map((feat) => {
                    const catMeta = FEATURE_CATEGORIES.find((c) => c.id === feat.category);
                    const catColor = catMeta?.accentHex ?? meta.accentHex;
                    const isAllEras = !feat.eraScope || feat.eraScope === 'all';
                    const isNative = Array.isArray(feat.eraScope) && feat.eraScope.includes(selectedEra);
                    const isDiscovered = discoveredSet.has(feat.id);
                    const eraPillLabel = isAllEras
                      ? isFa ? 'هر ۹ نسل' : 'All 9'
                      : Array.isArray(feat.eraScope)
                        ? feat.eraScope
                            .slice(0, 3)
                            .map((id) => (id === '95' ? '95/98' : id === '8' ? '8/8.1' : ERA_MUSEUM_META[id].shortName))
                            .join(' · ') + (feat.eraScope.length > 3 ? ` +${feat.eraScope.length - 3}` : '')
                        : '';
                    return (
                      <div
                        key={feat.id}
                        onMouseMove={handleCardRevealMove}
                        className={`group relative p-2.5 bg-white/[0.045] hover:bg-white/[0.08] border border-white/10 hover:border-white/28 flex flex-col justify-between gap-2 overflow-hidden transition-all ${rCard}`}
                        style={isDiscovered ? { borderColor: 'rgba(52,211,153,0.4)' } : undefined}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-8 h-8 flex items-center justify-center shrink-0 border ${rBtn}`}
                            style={{
                              color: catColor,
                              borderColor: `${catColor}55`,
                              background: `linear-gradient(145deg, ${catColor}28, rgba(6,12,24,0.8))`,
                            }}
                          >
                            <CategorySvgIcon id={feat.category} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11.5px] font-bold text-white leading-snug">
                                {isFa ? feat.titleFa : feat.titleEn}
                              </span>
                              {(feat.isNewInV3 || feat.isNew) && (
                                <span className={`px-1.5 py-0.2 bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-[8.5px] font-bold ${rPill}`}>
                                  {isFa ? 'کلکسیونی' : "Collector's"}
                                </span>
                              )}
                              {isDiscovered && (
                                <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 bg-teal-500/20 border border-teal-400/50 text-teal-200 text-[8.5px] font-bold ${rPill}`}>
                                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                    <path d="M2.2 6.2L4.8 8.8 9.8 3.2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  <span>{isFa ? 'کشف‌شده' : 'Explored'}</span>
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-slate-300 leading-snug">
                              {isFa ? feat.descFa : feat.descEn}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.08] flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-1.5 py-0.5 text-[9px] font-semibold border ${rBtn}`}
                              style={
                                isNative
                                  ? { background: `${meta.accentHex}24`, borderColor: `${meta.accentHex}60`, color: meta.accentHex }
                                  : { background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.12)', color: 'rgba(226,232,240,0.85)' }
                              }
                            >
                              {eraPillLabel}
                            </span>
                            {feat.shortcut && (
                              <span dir="ltr" className={`px-1.5 py-0.5 bg-black/40 border border-white/10 text-sky-200 font-mono text-[9px] ${rBtn}`}>
                                {feat.shortcut}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleTryFeature(feat)}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold text-white cursor-pointer hover:brightness-115 shrink-0 ${rBtn}`}
                            style={{ background: `${catColor}2C`, border: `1px solid ${catColor}70` }}
                          >
                            <span>{isFa ? 'امتحان کن' : 'Try Now'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean, Safe, Cinematic Footer (ZERO `Reset OS` button!) */}
        <footer
          className="relative z-10 px-3 sm:px-5 py-2.5 border-t border-white/12 bg-black/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0"
          style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] text-slate-300">
            <button
              type="button"
              role="switch"
              aria-checked={authenticBoot}
              onClick={() => setAuthenticBoot(!authenticBoot)}
              className="inline-flex items-center gap-2 cursor-pointer"
            >
              <span
                dir="ltr"
                className={`relative inline-flex items-center w-8 h-4 border border-white/20 transition-colors ${rPill}`}
                style={{ background: authenticBoot ? meta.accentHex : 'rgba(255,255,255,0.16)' }}
              >
                <span
                  className={`w-3 h-3 bg-white shadow ${reducedMotion ? '' : 'transition-transform duration-150'} ${rPill}`}
                  style={{ transform: authenticBoot ? 'translateX(17px)' : 'translateX(2px)' }}
                />
              </span>
              <span className="font-semibold text-slate-100">
                {authenticBoot
                  ? isFa ? 'بوت واقعی و صدا' : 'Authentic Boot & Sound'
                  : isFa ? 'ورود سریع به دسکتاپ' : 'Instant Desktop'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMuted(audioEnabled ? 1 : 0)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[10px] font-semibold cursor-pointer transition-colors ${rBtn} ${
                audioEnabled
                  ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-400'
              }`}
            >
              <svg width="11.5" height="11.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 6.5h2.2l3-2.5v8l-3-2.5H3V6.5Z" />
                {audioEnabled ? <path d="M11 5.3a3.6 3.6 0 0 1 0 5.4" /> : <path d="M11 6l3 4M14 6l-3 4" />}
              </svg>
              <span>{audioEnabled ? (isFa ? 'صدا روشن' : 'Audio ON') : isFa ? 'بی‌صدا' : 'Muted'}</span>
            </button>

            <span className="hidden lg:inline-flex items-center gap-1.5">
              <a
                href={CREATOR_META.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={`${CREATOR_META.creatorNameEn} on LinkedIn`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 bg-[#0A66C2]/25 hover:bg-[#0A66C2]/55 border border-[#0A66C2]/60 text-sky-100 text-[9.5px] font-semibold transition-colors ${rPill}`}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                </svg>
                <span>{CREATOR_META.creatorNameEn}</span>
              </a>
              <a
                href={CREATOR_META.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={`${CREATOR_META.githubHandle} on GitHub`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 bg-white/10 hover:bg-white/25 border border-white/20 text-slate-100 text-[9.5px] font-semibold transition-colors ${rPill}`}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
                </svg>
                <span>{CREATOR_META.githubHandle}</span>
              </a>
              <MicrosoftCopyrightBadge isFa={isFa} compact sharp={isSharpMetro} onClick={onOpenAbout} />
            </span>
          </div>

          <button
            type="button"
            data-testid="welcome-enter-btn"
            onClick={() => launchEra(selectedEra, false)}
            className={`group relative overflow-hidden inline-flex items-center justify-center gap-2 px-5 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer transition-all hover:brightness-110 shrink-0 ${
              reducedMotion ? '' : 'hover:-translate-y-[1px]'
            } ${rCard}`}
            style={{
              background: meta.gradientCss,
              boxShadow: `0 6px 26px ${meta.accentHex}60, inset 0 1px 0 rgba(255,255,255,0.48)`,
              border: `1px solid ${meta.accentHex}`,
            }}
          >
            {/* Top Glass Specular Edge */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-white/24 to-transparent"
            />
            {/* Hover Light-Sweep Shimmer (disabled when reducedMotion is ON) */}
            {!reducedMotion && (
              <span
                aria-hidden="true"
                className="wo4-cta-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/38 to-transparent"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              <EraWindowsLogo era={selectedEra} size={18} active />
              <span>{isFa ? `ورود به ${displayName}` : `Enter ${displayName}`}</span>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d={isFa ? 'M10 3.5L5.5 8 10 12.5' : 'M6 3.5L10.5 8 6 12.5'} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};
