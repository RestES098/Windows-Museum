/**
 * Phase 6A-1B: Exhibition `ChronoDock v4.5` — True 9-Era Sculpted Museum Hardware Console
 * - Row 1: Luminous 40-Year Conduit Rail (1985 -> 2026) with station tick marks, shimmer pulse,
 *   active node under-glow, dynamic 95/98 SE & 8.0/8.1 years, and 180ms debounced `Era Hover Peek`.
 * - Row 2: Clean 3-Zone Balanced Console with crisp 14px inline-SVG icons on EVERY button:
 *   * Zone 1 (Explore): Glowing `Search · Ctrl+K` capsule, `Auto Tour` (SVG ring + 8/12/20s), Gold `Quests` pill
 *   * Zone 2 (Era Signature): Era Badge (exact historical codename, zero "Midori") + Chime + era exclusives
 *   * Zone 3 (Control Room): `Display v` (3-diagram CRT), `Hub v` (Hero + 2x2 jewel grid), `FA | EN`, `^`, `...`
 * - Smart Collapsed `Time Pill` (`data-testid="dock-handle"`, live EQ, rim glow, exact 95/98 & 8.0/8.1 year)
 * - Keeps `data-testid="chrono-dock"` strictly on the expanded dock so `App.tsx`'s `win1DockClearance` drops to 0 when collapsed.
 * - Honors `sysSettings.reducedMotion` & `@media (prefers-reduced-motion: reduce)`.
 * - Zero Unicode emojis, zero dingbats, zero raw URLs, zero "Midori".
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ERA_MUSEUM_META } from '../data/featureRegistry';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { eraRegPath, getValue, useEraSetting, useRegistry, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER, type EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { buildEraShareUrl, copyTextSafely } from '../system/eraUrlSync';
import { useMediaSession } from '../system/mediaDspEngine';
import { QUEST_DEFINITIONS, useQuestsStore } from '../system/questsStore';
import { useSystemSettings } from '../system/systemSettingsStore';
import { toggleClipboardHistory } from '../system/clipboardStore';
import { requestUacElevation } from '../system/uacStore';
import { supportsAeroSnap } from '../system/windowSnapEngine';
import { openGamesExplorer } from '../apps/GamesExplorerApp';
import { openQuestsPassport } from '../apps/QuestsPassportApp';
import { openDxDiag } from '../apps/DxDiagAndSysInfoApp';
import { openEraGuidedTour } from '../apps/EraGuidedTourApp';
import { openOnScreenKeyboard } from '../apps/OnScreenKeyboardApp';
import { openSnippingTool } from '../apps/SnippingToolApp';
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
import { openRetroMessenger } from '../apps/RetroMessengerApp';
import { getChronoDockTheme } from './chronoDockThemes';
import { openCommandPalette } from './CommandPaletteModal';
import { DockCommandHub, type HubActionCard } from './dock/DockCommandHub';
import { type CrtTriState, DockDisplayPanel } from './dock/DockDisplayPanel';
import { DockEraPeekCard } from './dock/DockEraPeekCard';
import { EraWindowsLogo } from './EraWindowsLogos';
import { useRealismStore } from './realismStore';
import { openSoundSchemeStudio } from './SoundSchemeStudioModal';
import { openDreamScenePicker } from './VistaDreamSceneLayer';
import { openWelcomeGuide } from './WelcomeOverlay';
import { openWin31ProgramManager } from './Win31ProgramManager';
import { toggleWin11Copilot } from './Win11CopilotPanel';
import { openWinXPowerMenu } from './WinXPowerMenu';

export interface ChronoDockProps {
  win9xEdition?: '95' | '98';
  onChangeWin9xEdition?: (edition: '95' | '98') => void;
  win8Edition?: '8' | '8.1';
  onChangeWin8Edition?: (edition: '8' | '8.1') => void;
  onOpenAbout?: () => void;
  onOpenCollectorStudio?: (targetEra: EraId) => void;
  onResetDesktop?: () => void;
  onLaunchClassicSite?: (url: string, targetEra: EraId) => void;
  showMobileReturn?: boolean;
  onReturnToMobile?: () => void;
}

type PopoverKind = 'display' | 'hub' | 'more' | null;

interface EraDockSurface {
  background: string;
  overlayBg: string;
  borderColor: string;
  boxShadow: string;
  topAccentBg: string;
  topAccentHeight: number;
  revealColor: string;
}

function getEraDockSurface(
  era: EraId,
  win9xEdition: '95' | '98',
  xpVariant: string,
  darkMode: boolean,
): EraDockSurface {
  switch (era) {
    case '1.0':
      return {
        background: 'linear-gradient(180deg, #04151E 0%, #020A10 100%)',
        overlayBg:
          'repeating-linear-gradient(0deg, rgba(0,229,255,0.065) 0px, rgba(0,229,255,0.065) 1px, transparent 1px, transparent 3px)',
        borderColor: 'rgba(0, 229, 255, 0.56)',
        boxShadow:
          '0 18px 42px rgba(0,0,0,0.84), inset 0 0 22px rgba(0,229,255,0.12), inset 0 1px 0 rgba(165,243,252,0.35)',
        topAccentBg: 'linear-gradient(90deg, transparent, #00E5FF, rgba(255,255,255,0.75), #00E5FF, transparent)',
        topAccentHeight: 1.5,
        revealColor: 'rgba(0, 229, 255, 0.14)',
      };
    case '3.1':
      return {
        background: 'linear-gradient(135deg, #24303B 0%, #152028 52%, #0F171E 100%)',
        overlayBg:
          'repeating-linear-gradient(135deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 10px)',
        borderColor: '#64748B',
        boxShadow:
          '0 18px 40px rgba(0,0,0,0.78), inset 1px 1px 0 rgba(255,255,255,0.3), inset -1px -1px 0 rgba(0,0,0,0.72)',
        topAccentBg: 'linear-gradient(90deg, rgba(255,255,255,0.4), #2DD4BF, rgba(255,255,255,0.3))',
        topAccentHeight: 1.5,
        revealColor: 'rgba(45, 212, 191, 0.13)',
      };
    case '95': {
      const is95 = win9xEdition === '95';
      return {
        background: is95
          ? 'linear-gradient(135deg, #0D3A3E 0%, #15252C 48%, #0E191E 100%)'
          : 'linear-gradient(100deg, #071D52 0%, #0E2F6B 34%, #0B1936 72%, #081226 100%)',
        overlayBg: is95
          ? 'linear-gradient(180deg, rgba(94,234,212,0.09) 0%, transparent 48%)'
          : 'linear-gradient(90deg, rgba(56,189,248,0.16) 0%, rgba(16,132,208,0.1) 38%, transparent 72%)',
        borderColor: is95 ? 'rgba(94, 234, 212, 0.5)' : 'rgba(56, 189, 248, 0.58)',
        boxShadow:
          '0 18px 44px rgba(0,0,0,0.78), inset 1px 1px 0 rgba(255,255,255,0.28), inset -1px -1px 0 rgba(0,0,0,0.68)',
        topAccentBg: is95
          ? 'linear-gradient(90deg, #008080, #2DD4BF, #008080)'
          : 'linear-gradient(90deg, #003594, #38BDF8, #60A5FA, transparent)',
        topAccentHeight: 2,
        revealColor: is95 ? 'rgba(45, 212, 191, 0.14)' : 'rgba(56, 189, 248, 0.16)',
      };
    }
    case 'xp': {
      const isOlive = xpVariant === 'Olive Green';
      const isSilver = xpVariant === 'Silver';
      const isRoyale = xpVariant === 'Royale';
      const isClassic = xpVariant === 'Windows Classic';
      return {
        background: isOlive
          ? 'linear-gradient(180deg, #3A5421 0%, #243615 44%, #1A2810 49%, #233315 100%)'
          : isSilver
            ? 'linear-gradient(180deg, #475569 0%, #2B3342 44%, #1E2430 49%, #2A3240 100%)'
            : isClassic
              ? 'linear-gradient(180deg, #2C3A45 0%, #1C262E 100%)'
              : isRoyale
                ? 'linear-gradient(180deg, #1E448A 0%, #0E2656 44%, #08183A 49%, #123370 100%)'
                : 'linear-gradient(180deg, #1A47A6 0%, #10327A 44%, #0B2256 49%, #123886 100%)',
        overlayBg:
          'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 44%, transparent 48%)',
        borderColor: isOlive
          ? 'rgba(163,230,53,0.62)'
          : isSilver
            ? 'rgba(226,232,240,0.6)'
            : isClassic
              ? 'rgba(148,163,184,0.52)'
              : 'rgba(125,180,255,0.68)',
        boxShadow:
          '0 20px 48px rgba(0,0,0,0.74), inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1px 0 rgba(0,0,0,0.5)',
        topAccentBg: isOlive
          ? 'linear-gradient(90deg, transparent, #A3E635, rgba(255,255,255,0.75), #A3E635, transparent)'
          : isSilver
            ? 'linear-gradient(90deg, transparent, #E2E8F0, #FFFFFF, #CBD5E1, transparent)'
            : 'linear-gradient(90deg, transparent, #60A5FA, rgba(255,255,255,0.88), #3B82F6, transparent)',
        topAccentHeight: 1.5,
        revealColor: isOlive ? 'rgba(163, 230, 53, 0.14)' : 'rgba(96, 165, 250, 0.16)',
      };
    }
    case 'vista':
      return {
        background:
          'linear-gradient(125deg, rgba(4,16,24,0.92) 0%, rgba(7,38,44,0.88) 42%, rgba(5,18,32,0.92) 72%, rgba(6,44,40,0.88) 100%)',
        overlayBg:
          'linear-gradient(125deg, rgba(255,255,255,0.18) 0%, rgba(45,212,191,0.14) 30%, transparent 50%, rgba(52,211,153,0.12) 78%, transparent 100%)',
        borderColor: 'rgba(94, 234, 212, 0.56)',
        boxShadow:
          '0 22px 56px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.48), 0 0 28px rgba(20,184,166,0.22)',
        topAccentBg: 'linear-gradient(90deg, transparent, #2DD4BF, rgba(255,255,255,0.88), #34D399, transparent)',
        topAccentHeight: 1.5,
        revealColor: 'rgba(45, 212, 191, 0.18)',
      };
    case '7':
      return {
        background:
          'linear-gradient(180deg, rgba(16,44,86,0.84) 0%, rgba(9,26,56,0.88) 52%, rgba(12,38,76,0.86) 100%)',
        overlayBg:
          'linear-gradient(180deg, rgba(224,242,254,0.26) 0%, rgba(56,189,248,0.1) 46%, transparent 52%, rgba(125,211,252,0.08) 100%)',
        borderColor: 'rgba(186, 230, 253, 0.62)',
        boxShadow:
          '0 22px 58px rgba(0,0,0,0.74), inset 0 1px 0 rgba(255,255,255,0.65), inset 0 0 0 1px rgba(56,189,248,0.25), 0 0 32px rgba(56,189,248,0.26)',
        topAccentBg: 'linear-gradient(90deg, transparent, #7DD3FC, rgba(255,255,255,0.95), #38BDF8, transparent)',
        topAccentHeight: 1.5,
        revealColor: 'rgba(125, 211, 252, 0.18)',
      };
    case '8':
      return {
        background: '#0D121C',
        overlayBg: 'none',
        borderColor: 'rgba(0, 173, 239, 0.62)',
        boxShadow: '0 16px 40px rgba(0,0,0,0.8)',
        topAccentBg: '#00ADEF',
        topAccentHeight: 3,
        revealColor: 'rgba(0, 173, 239, 0.15)',
      };
    case '10':
      return {
        background: darkMode
          ? 'linear-gradient(180deg, rgba(16,22,34,0.92), rgba(10,15,24,0.92))'
          : 'linear-gradient(180deg, rgba(20,30,48,0.9), rgba(12,18,32,0.9))',
        overlayBg: 'radial-gradient(ellipse 65% 90% at 50% 0%, rgba(0,120,214,0.22), transparent 72%)',
        borderColor: 'rgba(255,255,255,0.24)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.74), inset 0 1px 0 rgba(255,255,255,0.22)',
        topAccentBg: 'linear-gradient(90deg, transparent, #0078D6, rgba(147,197,253,0.85), #0078D6, transparent)',
        topAccentHeight: 1.5,
        revealColor: 'rgba(56, 189, 248, 0.18)',
      };
    case '11':
    default:
      return {
        background: darkMode
          ? 'linear-gradient(135deg, rgba(14,19,36,0.9), rgba(10,20,38,0.92) 55%, rgba(12,28,48,0.9))'
          : 'linear-gradient(135deg, rgba(18,28,50,0.86), rgba(15,26,48,0.88) 55%, rgba(14,36,60,0.86))',
        overlayBg:
          'radial-gradient(ellipse 52% 95% at 22% 0%, rgba(96,205,255,0.18), transparent 70%), radial-gradient(ellipse 46% 90% at 78% 100%, rgba(99,102,241,0.18), transparent 70%)',
        borderColor: 'rgba(147, 215, 255, 0.36)',
        boxShadow:
          '0 24px 60px rgba(0,0,0,0.76), inset 0 1px 0 rgba(255,255,255,0.34), 0 0 32px rgba(96,205,255,0.14)',
        topAccentBg: 'linear-gradient(90deg, transparent 5%, #60CDFF 32%, rgba(255,255,255,0.9) 50%, #818CF8 68%, transparent 95%)',
        topAccentHeight: 1.5,
        revealColor: 'rgba(96, 205, 255, 0.18)',
      };
  }
}

const DOCK_FX_CSS = `
@keyframes cd4-eq-a { 0%, 100% { height: 3px; } 50% { height: 11px; } }
@keyframes cd4-eq-b { 0%, 100% { height: 10px; } 50% { height: 4px; } }
@keyframes cd4-eq-c { 0%, 100% { height: 5px; } 50% { height: 12px; } }
@keyframes cd4-rail-shimmer {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(260%); }
}
.cd4-eq-1 { animation: cd4-eq-a 0.42s ease-in-out infinite; }
.cd4-eq-2 { animation: cd4-eq-b 0.34s ease-in-out infinite; }
.cd4-eq-3 { animation: cd4-eq-c 0.48s ease-in-out infinite; }
.cd4-rail-shimmer { animation: cd4-rail-shimmer 3.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .cd4-eq-1, .cd4-eq-2, .cd4-eq-3, .cd4-rail-shimmer { animation: none !important; }
}
`;

const XP_SWATCHES: Array<{ name: string; labelEn: string; labelFa: string; bg: string }> = [
  { name: 'Luna Blue', labelEn: 'Luna Blue (2001)', labelFa: 'آبی Luna', bg: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 55%, #1E3A8A 100%)' },
  { name: 'Olive Green', labelEn: 'Olive Green', labelFa: 'زیتونی', bg: 'linear-gradient(135deg, #A3E635 0%, #65A30D 55%, #3F6212 100%)' },
  { name: 'Silver', labelEn: 'Metallic Silver', labelFa: 'نقره‌ای', bg: 'linear-gradient(135deg, #F1F5F9 0%, #94A3B8 55%, #475569 100%)' },
  { name: 'Royale', labelEn: 'Royale (Media Center Gloss)', labelFa: 'رویال براق (۲۰۰۵)', bg: 'linear-gradient(135deg, #60A5FA 0%, #1E3A8A 48%, #091534 52%, #2563EB 100%)' },
  { name: 'Windows Classic', labelEn: 'Windows Classic', labelFa: 'کلاسیک ۹x', bg: 'linear-gradient(135deg, #ECE9D8 0%, #B8B4A6 55%, #6B7280 100%)' },
];

type BtnIconName =
  | 'crt' | 'tile' | 'bios' | 'post' | 'progman' | 'tada' | 'hotdog' | 'setup'
  | 'floppy' | 'degauss' | 'hover' | 'rover' | 'pinball' | 'flip3d' | 'sidebar'
  | 'uac' | 'dreamscene' | 'aero' | 'games' | 'start' | 'charms' | 'winx'
  | 'action' | 'taskmgr' | 'snip' | 'quick' | 'copilot' | 'display' | 'hub'
  | 'quest' | 'welcome' | 'guide' | 'shortcuts' | 'fullscreen' | 'card' | 'about';

const BtnIcon: React.FC<{ name: BtnIconName; color?: string }> = ({ name, color = 'currentColor' }) => {
  const p = {
    width: 13.5,
    height: 13.5,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'shrink-0',
  };
  switch (name) {
    case 'crt':
    case 'display':
      return <svg {...p}><rect x="2" y="2.5" width="12" height="8.5" rx="1" /><path d="M5.5 13.5h5M8 11v2.5" /></svg>;
    case 'tile':
      return <svg {...p}><rect x="2" y="2" width="5.2" height="12" /><rect x="8.8" y="2" width="5.2" height="5.2" /><rect x="8.8" y="8.8" width="5.2" height="5.2" /></svg>;
    case 'bios':
      return <svg {...p}><rect x="4" y="4" width="8" height="8" rx="0.8" /><path d="M6.5 1.8V4M9.5 1.8V4M6.5 12v2.2M9.5 12v2.2M1.8 6.5H4M1.8 9.5H4M12 6.5h2.2M12 9.5h2.2" /></svg>;
    case 'post':
    case 'tada':
      return <svg {...p}><path d="M3 6h2.3L8.8 3v10l-3.5-3H3V6ZM11.5 5.2a3.6 3.6 0 0 1 0 5.6" /></svg>;
    case 'progman':
    case 'hub':
      return <svg {...p}><rect x="2" y="2" width="5" height="5" rx="0.8" /><rect x="9" y="2" width="5" height="5" rx="0.8" /><rect x="2" y="9" width="5" height="5" rx="0.8" /><rect x="9" y="9" width="5" height="5" rx="0.8" /></svg>;
    case 'hotdog':
      return <svg {...p}><path d="M3 10.5l7.5-7.5a2.2 2.2 0 0 1 3 3L6 13.5a2.2 2.2 0 0 1-3-3Z" /><path d="M5.5 10.5l5-5" /></svg>;
    case 'setup':
      return <svg {...p}><circle cx="8" cy="8" r="5.6" /><path d="M8 5v4.5M6 7.5l2 2 2-2M5.5 11.2h5" /></svg>;
    case 'floppy':
      return <svg {...p}><path d="M3 2.5h8.2L13.5 4.8V13.5H3V2.5Z" /><rect x="5.5" y="2.5" width="4.5" height="3.2" /><rect x="5" y="9" width="6" height="4.5" /></svg>;
    case 'degauss':
      return <svg {...p}><path d="M8.8 1.8L3.5 9h4l-.8 5.2 5.8-7.4h-4l.3-5Z" /></svg>;
    case 'hover':
      return <svg {...p}><path d="M2.5 11.5L8 3l5.5 8.5L8 9.2l-5.5 2.3Z" /></svg>;
    case 'rover':
      return <svg {...p}><circle cx="7" cy="7" r="4.2" /><path d="M10.2 10.2L13.8 13.8" /></svg>;
    case 'pinball':
      return <svg {...p}><circle cx="8" cy="8" r="5.6" /><circle cx="6.2" cy="6.2" r="1.3" fill={color} stroke="none" /><path d="M5 11.5l3-1.2 3 1.2" /></svg>;
    case 'flip3d':
      return <svg {...p}><path d="M2.5 4.5l6-1.8v10.6l-6-1.8V4.5Z" /><path d="M10.8 4.2l2.7-.8v9.2l-2.7-.8" /></svg>;
    case 'sidebar':
      return <svg {...p}><rect x="2" y="2.5" width="12" height="11" rx="1" /><path d="M10 2.5v11" /></svg>;
    case 'uac':
      return <svg {...p}><path d="M8 2l5 1.8v4c0 3.1-2 5.2-5 6.2-3-1-5-3.1-5-6.2v-4L8 2Z" /><path d="M8 2v12" /></svg>;
    case 'dreamscene':
      return <svg {...p}><path d="M2 10c2.2-3.5 4-3.5 6 0s3.8 3.5 6 0" /><path d="M2 6c2.2-2.5 4-2.5 6 0s3.8 2.5 6 0" /></svg>;
    case 'aero':
      return <svg {...p}><rect x="2.5" y="3" width="11" height="10" rx="2" /><path d="M2.5 7.5h11" /></svg>;
    case 'games':
      return <svg {...p}><rect x="1.8" y="4.5" width="12.4" height="7" rx="2.5" /><path d="M5 6.5v3M3.5 8h3M10.5 7.3h.01M12 8.7h.01" /></svg>;
    case 'start':
      return <svg {...p}><rect x="2.2" y="2.2" width="5" height="5" /><rect x="8.8" y="2.2" width="5" height="5" /><rect x="2.2" y="8.8" width="5" height="5" /><rect x="8.8" y="8.8" width="5" height="5" /></svg>;
    case 'charms':
      return <svg {...p}><path d="M12.5 2.5v11" /><circle cx="6.2" cy="5.2" r="1.5" /><circle cx="6.2" cy="10.8" r="1.5" /></svg>;
    case 'winx':
      return <svg {...p}><path d="M3 4l3.5 4L3 12M8.2 12h4.8" /></svg>;
    case 'action':
      return <svg {...p}><path d="M2.5 3.5h11v7.5H7.2L4 13.5V11H2.5V3.5Z" /></svg>;
    case 'taskmgr':
      return <svg {...p}><rect x="2" y="2.5" width="12" height="11" rx="1" /><path d="M3.8 9.8H5.8l1.4-4 1.8 6 1.4-2h1.8" /></svg>;
    case 'snip':
      return <svg {...p}><circle cx="4.5" cy="4.5" r="2" /><circle cx="4.5" cy="11.5" r="2" /><path d="M6.2 5.8L13 12M6.2 10.2L13 4" /></svg>;
    case 'quick':
      return <svg {...p}><path d="M2.5 5h11M2.5 11h11" /><circle cx="6" cy="5" r="1.6" fill={color} stroke="none" /><circle cx="10" cy="11" r="1.6" fill={color} stroke="none" /></svg>;
    case 'copilot':
      return <svg {...p}><path d="M8 2l1.6 3.9L13.5 7.5 9.6 9.1 8 13 6.4 9.1 2.5 7.5l3.9-1.6L8 2Z" /></svg>;
    case 'quest':
      return <svg {...p}><path d="M8 1.8l1.8 4 4.4.4-3.3 2.9 1 4.3L8 11.1l-3.9 2.3 1-4.3L1.8 6.2l4.4-.4L8 1.8Z" fill={color} fillOpacity="0.3" /></svg>;
    case 'welcome':
      return <svg {...p}><path d="M2.5 7.5L8 2.8l5.5 4.7V13.2H2.5V7.5Z" /></svg>;
    case 'guide':
      return <svg {...p}><circle cx="8" cy="8" r="5.6" /><path d="M6.5 6.2a1.7 1.7 0 0 1 3.2.7c0 1.2-1.7 1.5-1.7 2.8M8 11.8h.01" /></svg>;
    case 'shortcuts':
      return <svg {...p}><rect x="2" y="4" width="12" height="8" rx="1" /><path d="M4.5 6.8h1M7.5 6.8h1M10.5 6.8h1M5 9.8h6" /></svg>;
    case 'fullscreen':
      return <svg {...p}><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" /></svg>;
    case 'card':
      return <svg {...p}><rect x="2" y="3.5" width="12" height="9" rx="1.2" /><path d="M2 6.8h12M4.8 10h3.5" /></svg>;
    case 'about':
    default:
      return <svg {...p}><circle cx="8" cy="8" r="5.6" /><path d="M8 7.5v3.8M8 5h.01" /></svg>;
  }
};

export const ChronoDock: React.FC<ChronoDockProps> = ({
  win9xEdition = '98',
  onChangeWin9xEdition,
  win8Edition = '8.1',
  onChangeWin8Edition,
  onOpenAbout,
  onOpenCollectorStudio,
  onResetDesktop,
  onLaunchClassicSite,
}) => {
  const era = useSystem((s) => s.era);
  const switchEra = useSystem((s) => s.switchEra);
  const authenticBoot = useSystem((s) => s.authenticBoot);
  const setAuthenticBoot = useSystem((s) => s.setAuthenticBoot);
  const xray = useSystem((s) => s.xray);
  const setXray = useSystem((s) => s.setXray);
  const dockAutoHide = useSystem((s) => s.dockAutoHide);
  const setDockAutoHide = useSystem((s) => s.setDockAutoHide);
  const dockVisible = useSystem((s) => s.dockVisible);
  const setDockVisible = useSystem((s) => s.setDockVisible);
  const toggleFlip3D = useSystem((s) => s.toggleFlip3D);
  const toggleStart = useSystem((s) => s.toggleStart);
  const triggerDegauss = useSystem((s) => s.triggerDegauss);

  const [crtBezel, setCrtBezel] = useSimSetting<number>('CRTBezel', 0);
  const [, setCrtScanlines] = useSimSetting<number>('CRTScanlines', 1);
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);
  const [nightLight, setNightLight] = useSimSetting<number>('NightLight', 0);
  const [aeroGlass, setAeroGlass] = useSimSetting<number>('EnableAeroGlass', 1);
  const [fontSmoothing, setFontSmoothing] = useSimSetting<number>('FontSmoothing', 1);
  const [xpVariant, setXpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');

  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const bezelEnabled = useRealismStore((s) => s.bezelEnabled);
  const setBezelEnabled = useRealismStore((s) => s.setBezelEnabled);
  const hwAcousticsEnabled = useRealismStore((s) => s.hwAcousticsEnabled);
  const setHwAcousticsEnabled = useRealismStore((s) => s.setHwAcousticsEnabled);
  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const setGadgetsVisible = useRealismStore((s) => s.setGadgetsVisible);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const setAeroGlassTint = useRealismStore((s) => s.setAeroGlassTint);
  const setBiosOpen = useRealismStore((s) => s.setBiosOpen);
  const setSetupWizardTarget = useRealismStore((s) => s.setSetupWizardTarget);
  const setFloppyModalOpen = useRealismStore((s) => s.setFloppyModalOpen);
  const setTaskMgrOpen = useRealismStore((s) => s.setTaskMgrOpen);
  const setRunOpen = useRealismStore((s) => s.setRunOpen);
  const setShortcutsOpen = useRealismStore((s) => s.setShortcutsOpen);
  const setMousePropsOpen = useRealismStore((s) => s.setMousePropsOpen);
  const setProfileOpen = useRealismStore((s) => s.setProfileOpen);
  const setGuideOpen = useRealismStore((s) => s.setGuideOpen);
  const openScreensaver = useRealismStore((s) => s.openScreensaver);
  const pushNotification = useRealismStore((s) => s.pushNotification);
  const usbInserted = useRealismStore((s) => s.usbInserted);
  const setUsbInserted = useRealismStore((s) => s.setUsbInserted);

  const { settings: sysSettings, update: updateSysSettings } = useSystemSettings();
  const reducedMotion = sysSettings.reducedMotion;
  const quests = useQuestsStore();
  const media = useMediaSession();

  const isFa = lang === 'fa';
  const isSharpMetro = era === '8';
  const activeMeta = ERA_MUSEUM_META[era];
  const theme = getChronoDockTheme(era, {
    win9xEdition,
    xpVariant,
    darkMode: darkMode === 1,
  });
  const surface = getEraDockSurface(era, win9xEdition, xpVariant, darkMode === 1);

  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const [anchorRect, setAnchorRect] = useState<{ right: number; bottom: number }>({ right: 1200, bottom: 92 });
  const [hoveredEra, setHoveredEra] = useState<{ id: EraId; cx: number; bottom: number } | null>(null);
  const [hoveredReveal, setHoveredReveal] = useState(false);
  const [pointerActive, setPointerActive] = useState(false);
  const [chimePulse, setChimePulse] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourSpeedSec, setTourSpeedSec] = useState<8 | 12 | 20>(12);
  const [tourProgress, setTourProgress] = useState(0);

  const dockRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const peekTimerRef = useRef<number | null>(null);
  const chimeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const wheelLastRef = useRef(0);

  const isExpanded = dockVisible && (!dockAutoHide || hoveredReveal || openPopover !== null);

  const crtMode: CrtTriState = crtBezel === 1 ? (bezelEnabled ? 'bezel' : 'scanlines') : 'off';
  const applyCrtMode = (mode: CrtTriState) => {
    if (mode === 'off') {
      setCrtBezel(0);
      setBezelEnabled(false);
    } else if (mode === 'scanlines') {
      setCrtBezel(1);
      setCrtScanlines(1);
      setBezelEnabled(false);
    } else {
      setCrtBezel(1);
      setCrtScanlines(1);
      setBezelEnabled(true);
    }
  };

  useEffect(() => () => {
    if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
    if (chimeTimerRef.current) window.clearTimeout(chimeTimerRef.current);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
  }, []);

  useEffect(() => {
    if (!tourActive) {
      setTourProgress(0);
      return;
    }
    const tickMs = 200;
    const totalMs = tourSpeedSec * 1000;
    let elapsed = 0;
    const id = window.setInterval(() => {
      elapsed += tickMs;
      setTourProgress(Math.min(1, elapsed / totalMs));
      if (elapsed >= totalMs) {
        elapsed = 0;
        const cur = useSystem.getState().era;
        const idx = ERA_ORDER.indexOf(cur);
        const next = ERA_ORDER[(idx + 1) % ERA_ORDER.length];
        switchEra(next);
      }
    }, tickMs);
    return () => window.clearInterval(id);
  }, [tourActive, tourSpeedSec, switchEra]);

  useEffect(() => {
    if (!openPopover) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target;
      if (!(t instanceof Node)) return;
      if (popoverRef.current?.contains(t)) return;
      if (dockRef.current?.contains(t)) return;
      setOpenPopover(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPopover(null);
        setHoveredEra(null);
      }
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [openPopover]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      if (e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      const sysEra = useSystem.getState().era;
      const wmState = useWindowManager.getState();
      if (supportsAeroSnap(sysEra) && wmState.activeId && wmState.windows.some((w) => w.id === wmState.activeId && !w.minimized)) {
        return;
      }
      e.preventDefault();
      const idx = ERA_ORDER.indexOf(sysEra);
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + ERA_ORDER.length) % ERA_ORDER.length;
      switchEra(ERA_ORDER[nextIdx]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [switchEra]);

  const togglePopover = (kind: Exclude<PopoverKind, null>, btn: HTMLElement | null) => {
    if (openPopover === kind) {
      setOpenPopover(null);
      return;
    }
    if (btn) {
      const r = btn.getBoundingClientRect();
      setAnchorRect({ right: r.right, bottom: r.bottom });
    }
    setHoveredEra(null);
    setOpenPopover(kind);
  };

  const replayChime = () => {
    soundEngine.unlock();
    const soundId = era === '95' ? (win9xEdition === '95' ? '95' : '98') : era;
    soundEngine.playStartupChime(soundId, true);
    setChimePulse(true);
    if (chimeTimerRef.current) window.clearTimeout(chimeTimerRef.current);
    chimeTimerRef.current = window.setTimeout(() => setChimePulse(false), 1200);
  };

  const handleCopyShareLink = async () => {
    const url = buildEraShareUrl(era, win9xEdition, win8Edition, lang);
    const ok = await copyTextSafely(url);
    if (ok) {
      pushNotification(
        isFa ? 'لینک مستقیم کپی شد' : 'Era Link Copied',
        isFa ? 'این لینک مستقیماً همین نسل ویندوز را باز می‌کند.' : 'Share to launch straight into this exact Windows era.',
      );
    }
  };

  const handleRailWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(d) < 4) return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelLastRef.current < 160) return;
    wheelLastRef.current = now;
    const idx = ERA_ORDER.indexOf(era);
    const next = Math.max(0, Math.min(ERA_ORDER.length - 1, idx + (d > 0 ? 1 : -1)));
    if (next !== idx) {
      setTourActive(false);
      switchEra(ERA_ORDER[next]);
    }
  };

  const handleDockMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !dockRef.current) return;
    const r = dockRef.current.getBoundingClientRect();
    dockRef.current.style.setProperty('--cd-mx', `${Math.round(e.clientX - r.left)}px`);
    dockRef.current.style.setProperty('--cd-my', `${Math.round(e.clientY - r.top)}px`);
  };

  const rBtn = isSharpMetro ? 'rounded-none' : 'rounded-lg';
  const rPill = isSharpMetro ? 'rounded-none' : 'rounded-full';
  const rShell = isSharpMetro ? 'rounded-none' : theme.shellRadiusClass;

  const sigBtn = `px-2 py-1 text-[10.5px] font-medium border bg-white/[0.06] hover:bg-white/[0.15] border-white/15 text-slate-100 inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${rBtn}`;

  const activeEraIdx = ERA_ORDER.indexOf(era);
  const progressPct = ERA_ORDER.length > 1 ? (activeEraIdx / (ERA_ORDER.length - 1)) * 100 : 0;
  const completedQuests = Object.keys(quests.completed).length;
  const totalQuests = QUEST_DEFINITIONS.length;

  // Accurate historical labels & codenames
  const eraDisplayLabel =
    era === '95'
      ? win9xEdition === '95' ? 'Win 95' : 'Win 98 SE'
      : era === '8'
        ? win8Edition === '8' ? 'Win 8.0' : 'Win 8.1'
        : activeMeta.name;

  const eraDisplayCodename =
    era === '95'
      ? win9xEdition === '95' ? 'Chicago' : 'Memphis'
      : era === '8'
        ? win8Edition === '8' ? 'Windows 8' : 'Blue'
        : activeMeta.codename;

  const activeEraYear =
    era === '95'
      ? win9xEdition === '95' ? '1995' : '1998'
      : era === '8'
        ? win8Edition === '8' ? '2012' : '2013'
        : String(ERA_CONFIG[era].year);

  // Featured Era Hero Card + EXACTLY 4 balanced cards (2x2 grid — zero orphan rows!)
  const eraHero: HubActionCard = useMemo(
    () => ({
      id: 'hub-setup-f',
      titleEn: `Setup Wizard (F:\\setup.exe)`,
      titleFa: `ویزارد نصب (F:\\setup.exe)`,
      subEn: `Launch authentic ${eraDisplayLabel} · ${eraDisplayCodename} installer`,
      subFa: `اجرای مراحل نصب رسمی ${eraDisplayLabel} (${eraDisplayCodename})`,
      badge: 'F:\\',
      accent: theme.accentHex,
      glyph: 'setup',
      onRun: () => setSetupWizardTarget(era),
    }),
    [era, eraDisplayLabel, eraDisplayCodename, theme.accentHex, setSetupWizardTarget],
  );

  const eraActions: HubActionCard[] = useMemo(() => {
    const fourth: HubActionCard =
      era === '1.0'
        ? {
            id: 'hub-reversi',
            titleEn: 'Reversi 1985',
            titleFa: 'ریورسی ۱۹۸۵',
            subEn: 'Windows 1.0 launch game with AI',
            subFa: 'اولین بازی رسمی ویندوز ۱.۰',
            badge: '1985',
            accent: '#14B8A6',
            appIcon: 'reversi',
            onRun: () => openReversi(),
          }
        : era === '3.1'
          ? {
              id: 'hub-skifree',
              titleEn: 'SkiFree 1991',
              titleFa: 'اسکی‌فری ۱۹۹۱',
              subEn: 'Alpine ski run with Yeti chase',
              subFa: 'اسکی کلاسیک با تعقیب غول برفی',
              badge: '1991',
              accent: '#38BDF8',
              appIcon: 'skifree',
              onRun: () => openSkiFree(),
            }
          : era === '95'
            ? {
                id: 'hub-floppy',
                titleEn: 'Floppy Disk Drive (A:\\)',
                titleFa: 'درایو فلاپی ۱.۴۴ مگابایتی (A:\\)',
                subEn: 'Insert or eject vintage 3.5-inch floppy',
                subFa: 'قرار دادن یا خارج کردن دیسکت کلاسیک',
                badge: 'A:',
                accent: '#2DD4BF',
                glyph: 'floppy',
                onRun: () => setFloppyModalOpen(true),
              }
            : era === 'xp'
              ? {
                  id: 'hub-pinball',
                  titleEn: '3D Space Pinball',
                  titleFa: 'پین‌بال فضایی سه‌بعدی',
                  subEn: 'Classic 60fps Space Cadet table',
                  subFa: 'میز ۶۰ فریم Space Cadet ویندوز XP',
                  badge: 'XP',
                  accent: '#818CF8',
                  appIcon: 'pinball',
                  onRun: () => openSpacePinball(),
                }
              : era === 'vista' || era === '7'
                ? {
                    id: 'hub-games-exp',
                    titleEn: 'Games Explorer Box-Art Shelf',
                    titleFa: 'اکسپلورر بازی‌ها (Games Explorer)',
                    subEn: 'Aero cover-art gallery with WEI scores',
                    subFa: 'کاور بازی‌های کلاسیک با امتیاز WEI',
                    badge: 'Aero',
                    accent: '#14B8A6',
                    appIcon: 'gamesexplorer',
                    onRun: () => openGamesExplorer(),
                  }
                : era === '8'
                  ? {
                      id: 'hub-winx',
                      titleEn: 'Win+X Power User Menu',
                      titleFa: 'منوی حرفه‌ای Win+X',
                      subEn: 'Quick Metro system utility launcher',
                      subFa: 'دسترسی سریع به ابزارهای سیستمی ویندوز ۸',
                      badge: '8/8.1',
                      accent: '#00ADEF',
                      glyph: 'terminal',
                      onRun: () => openWinXPowerMenu({ toggle: false }),
                    }
                  : era === '10'
                    ? {
                        id: 'hub-clip-10',
                        titleEn: 'Clipboard History (Alt+V)',
                        titleFa: 'تاریخچه کلیپ‌بورد (Alt+V)',
                        subEn: 'Pin and reuse copied items live',
                        subFa: 'نگهداری و سنجاق کردن متن‌های کپی‌شده',
                        badge: 'ALT+V',
                        accent: '#38BDF8',
                        appIcon: 'clipboard',
                        onRun: () => toggleClipboardHistory(),
                      }
                    : {
                        id: 'hub-snip-11',
                        titleEn: 'Snipping Tool (Fluent 2)',
                        titleFa: 'ابزار اسکرین‌شات (Snipping Tool)',
                        subEn: 'Crosshair capture & annotate into VFS',
                        subFa: 'برش دقیق صفحه و ذخیره در VFS',
                        badge: 'PNG',
                        accent: '#EF4444',
                        appIcon: 'snippingtool',
                        onRun: () => openSnippingTool(),
                      };

    return [
      {
        id: 'hub-usb-g',
        titleEn: usbInserted ? 'Safely Eject USB Drive (G:)' : 'Insert USB Drive (G:)',
        titleFa: usbInserted ? 'جداسازی امن فلش (G:)' : 'اتصال فلش موزه (G:)',
        subEn: 'Toggle Museum USB partition on My Computer',
        subFa: 'مدیریت پارتیشن فلش G: در مای کامپیوتر',
        badge: 'G:',
        accent: usbInserted ? '#10B981' : '#38BDF8',
        glyph: 'usb',
        onRun: () => {
          setUsbInserted(!usbInserted);
          if (!usbInserted) soundEngine.playUsbInsert(era);
          else soundEngine.playUsbRemove(era);
        },
      },
      {
        id: 'hub-bios',
        titleEn: 'CMOS BIOS Setup (DEL)',
        titleFa: 'تنظیمات بایوس (DEL)',
        subEn: 'Classic blue keyboard BIOS hardware utility',
        subFa: 'تنظیمات سخت‌افزاری، سرعت بوت و کلاک CPU',
        badge: 'BIOS',
        accent: '#60A5FA',
        glyph: 'bios',
        onRun: () => setBiosOpen(true),
      },
      {
        id: 'hub-explorer',
        titleEn: 'Open My Computer / Explorer',
        titleFa: 'باز کردن My Computer',
        subEn: 'Browse C:, D:, E:, F: and G: with keyboard nav',
        subFa: 'کاوش تمام درایوها با کیبورد و راست‌کلیک',
        badge: 'VFS',
        accent: '#F59E0B',
        glyph: 'explorer',
        onRun: () => useWindowManager.getState().open('explorer'),
      },
      fourth,
    ];
  }, [era, usbInserted, setUsbInserted, setBiosOpen, setFloppyModalOpen]);

  const systemActions: HubActionCard[] = useMemo(
    () => [
      { id: 'sys-cp', titleEn: 'Control Panel / Settings', titleFa: 'کنترل پنل / تنظیمات', subEn: 'Era-authentic live OS settings', subFa: 'تنظیمات زنده سیستم متناسب با نسل', badge: 'CPL', accent: '#38BDF8', appIcon: 'personalization', onRun: () => useWindowManager.getState().open('controlpanel') },
      { id: 'sys-tm', titleEn: 'Task Manager', titleFa: 'Task Manager', subEn: '60fps CPU/RAM graphs & live apps', subFa: 'نمودار ۶۰ فریم و مدیریت برنامه‌ها', badge: 'ESC', accent: '#22D3EE', glyph: 'taskmgr', onRun: () => setTaskMgrOpen(true) },
      { id: 'sys-term', titleEn: 'Terminal (DOS / CMD / PS / WT)', titleFa: 'ترمینال خط فرمان', subEn: 'Real programmable VFS & .BAT shell', subFa: 'خط فرمان واقعی متصل به VFS', badge: 'CLI', accent: '#22C55E', glyph: 'terminal', onRun: () => useWindowManager.getState().open('terminal') },
      { id: 'sys-run', titleEn: 'Run Dialog (Alt+R)', titleFa: 'پنجره اجرا (Run)', subEn: 'Launch classic commands & tools', subFa: 'اجرای مستقیم ابزارها و دستورات', badge: 'RUN', accent: '#60A5FA', glyph: 'run', onRun: () => setRunOpen(true) },
      { id: 'sys-sfx', titleEn: 'Sound Scheme Studio', titleFa: 'استودیوی صدای ۹ نسل', subEn: 'Audition all eras + Vista Glass & Pearl', subFa: 'شنیدن صداهای تمام نسل‌ها + Glass و Pearl', badge: 'SFX', accent: '#2DD4BF', glyph: 'sound', onRun: () => openSoundSchemeStudio() },
      { id: 'sys-sec', titleEn: 'Windows Security / Defender', titleFa: 'امنیت ویندوز / دیفندر', subEn: 'Security Center, Firewall & scanner', subFa: 'اسکنر زنده، فایروال و سپر امنیتی', badge: 'SEC', accent: '#10B981', appIcon: 'winsecurity', onRun: () => useWindowManager.getState().open('controlpanel', { initialSection: 'defender' }) },
      { id: 'sys-dx', titleEn: 'DxDiag 3D DirectX Cube', titleFa: 'تست DirectX (DxDiag)', subEn: 'Spinning 60fps cube & stereo sound test', subFa: 'مکعب چرخان و تست صدای استریو', badge: '3D', accent: '#22D3EE', appIcon: 'dxdiag', onRun: () => openDxDiag() },
      { id: 'sys-scr', titleEn: 'Launch Screensaver', titleFa: 'اجرای محافظ صفحه', subEn: 'Bubbles, Ribbons, 3D Maze, volcano & more', subFa: 'حباب‌ها، روبان، هزارتو و راز volcano', badge: 'SCR', accent: '#A855F7', glyph: 'screensaver', onRun: () => openScreensaver() },
      { id: 'sys-snip', titleEn: 'Snipping Tool', titleFa: 'ابزار اسکرین‌شات', subEn: 'Capture & annotate into VFS', subFa: 'برش صفحه و ذخیره در VFS', badge: 'PNG', accent: '#EF4444', appIcon: 'snippingtool', onRun: () => openSnippingTool() },
      { id: 'sys-clip', titleEn: 'Clipboard History (Alt+V)', titleFa: 'تاریخچه کلیپ‌بورد', subEn: 'Pin and reuse copied items', subFa: 'مدیریت متن‌های کپی‌شده', badge: 'ALT+V', accent: '#38BDF8', appIcon: 'clipboard', onRun: () => toggleClipboardHistory() },
      { id: 'sys-osk', titleEn: 'On-Screen Keyboard (EN/FA)', titleFa: 'صفحه‌کلید مجازی (EN/FA)', subEn: 'Live bilingual virtual keyboard', subFa: 'کیبورد مجازی دوزبانه زنده', badge: 'OSK', accent: '#60A5FA', appIcon: 'osk', onRun: () => openOnScreenKeyboard() },
      { id: 'sys-sp', titleEn: 'Search Spotlight (Ctrl+K)', titleFa: 'جستجوی سراسری (Ctrl+K)', subEn: '84+ games, sites, tools & Easter eggs', subFa: 'دسترسی سریع به ۸۴+ قابلیت موزه', badge: 'CTRL+K', accent: '#F59E0B', glyph: 'spotlight', onRun: () => openCommandPalette() },
    ],
    [setTaskMgrOpen, setRunOpen, openScreensaver],
  );

  const gamesActions: HubActionCard[] = useMemo(
    () => [
      { id: 'gm-tinker', titleEn: 'Microsoft Tinker', titleFa: 'مایکروسافت تینکر', subEn: '2.5D isometric puzzle + Level Editor', subFa: 'معمای ایزومتریک ۲.۵ بعدی + ویرایشگر', badge: 'NEW', accent: '#F59E0B', appIcon: 'tinker', onRun: () => openTinker() },
      { id: 'gm-chess', titleEn: 'Chess Titans 3D', titleFa: 'شطرنج سه‌بعدی Chess Titans', subEn: 'Aero crystal glass board & AI', subFa: 'شطرنج شیشه‌ای Aero با هوش مصنوعی', badge: '3D', accent: '#38BDF8', appIcon: 'chesstitans', onRun: () => openChessTitans() },
      { id: 'gm-purble', titleEn: 'Purble Place (3-in-1)', titleFa: 'شهرک Purble Place', subEn: 'Comfy Cakes, Pairs & Purble Shop', subFa: 'قنادی، باغ حافظه و Purble Shop', badge: '3in1', accent: '#EC4899', appIcon: 'purbleplace', onRun: () => openPurblePlace() },
      { id: 'gm-ink', titleEn: 'InkBall Physics', titleFa: 'اینک‌بال (InkBall)', subEn: 'Draw ink walls to bounce balls', subFa: 'خطوط جوهری شکننده و فیزیک توپ', badge: 'PHY', accent: '#A855F7', appIcon: 'inkball', onRun: () => openInkBall() },
      { id: 'gm-mahjong', titleEn: 'Mahjong Titans', titleFa: 'ماهجونگ تایتانز', subEn: '3D-layered tiles & 4 layouts', subFa: 'کاشی‌های سه‌بعدی و ۴ چیدمان', badge: 'Aero', accent: '#10B981', appIcon: 'mahjong', onRun: () => openMahjongTitans() },
      { id: 'gm-hover', titleEn: 'Hover! 1995', titleFa: 'بازی Hover! 1995', subEn: 'Pseudo-3D capture-the-flag arena', subFa: 'آرنای سه‌بعدی کلاسیک ویندوز ۹۵', badge: '1995', accent: '#22D3EE', appIcon: 'hover', onRun: () => openHoverGame() },
      { id: 'gm-pinball', titleEn: '3D Space Pinball', titleFa: 'پین‌بال فضایی سه‌بعدی', subEn: 'Classic Space Cadet table', subFa: 'میز ۶۰ فریم Space Cadet', badge: 'XP', accent: '#818CF8', appIcon: 'pinball', onRun: () => openSpacePinball() },
      { id: 'gm-hearts', titleEn: 'Microsoft Hearts', titleFa: 'بازی ورق هارتز', subEn: 'Black Lady rules & Shoot the Moon', subFa: 'قوانین رسمی هارتز و شکار ماه', badge: 'NEW', accent: '#EF4444', appIcon: 'hearts', onRun: () => openHearts() },
      { id: 'gm-wmp', titleEn: 'Windows Media Player (7-Era)', titleFa: 'مدیا پلیر ۷ نسلی', subEn: 'Real MP3/MP4 + FFT visuals', subFa: 'پخش واقعی صوت/ویدیو با FFT', badge: 'MEDIA', accent: '#0EA5E9', appIcon: 'mediaplayer', onRun: () => useWindowManager.getState().open('mediaplayer') },
      { id: 'gm-amp', titleEn: 'Winamp (5-Era Adaptive)', titleFa: 'وین‌امپ ۵ نسلی', subEn: '2.91 to WACUP + 10-band EQ', subFa: 'اکولایزر ۱۰ باندی و ۶ پوسته', badge: 'EQ', accent: '#F59E0B', appIcon: 'winamp', onRun: () => useWindowManager.getState().open('winamp') },
      { id: 'gm-msg', titleEn: '5-Era Messenger', titleFa: 'پیام‌رسان ۵ نسلی', subEn: 'ICQ, Yahoo! Doodle, MSN, Skype & Teams', subFa: 'از ICQ تا Yahoo و Teams', badge: 'CHAT', accent: '#A855F7', appIcon: 'messenger', onRun: () => openRetroMessenger() },
      { id: 'gm-web', titleEn: 'Web Time Machine (14 Sites)', titleFa: 'ماشین زمان وب (۱۴ سایت)', subEn: '1985 BBS through 2026 AI Studio', subFa: 'از BBS ۱۹۸۵ تا استودیو ۲۰۲۶', badge: 'WEB', accent: '#38BDF8', glyph: 'web', onRun: () => (onLaunchClassicSite ? onLaunchClassicSite('http://www.yahoo.com', '95') : useWindowManager.getState().open('browser')) },
    ],
    [onLaunchClassicSite],
  );

  const museumActions: HubActionCard[] = useMemo(
    () => [
      { id: 'mu-quests', titleEn: 'Time-Traveler Quests', titleFa: 'ماموریت‌های سفر در زمان', subEn: `${completedQuests}/${totalQuests} completed · Unlock SVG wallpapers`, subFa: `${completedQuests}/${totalQuests} تکمیل شده`, badge: `${completedQuests}/${totalQuests}`, accent: '#F59E0B', appIcon: 'quests', onRun: () => openQuestsPassport() },
      { id: 'mu-card', titleEn: '3D Collector Card Studio', titleFa: 'استودیوی کارت کلکسیونی', subEn: 'Signed 1800x1125 PNG museum artifact', subFa: 'دانلود کارت کلکسیونی امضاشده', badge: 'PNG', accent: '#A855F7', appIcon: 'palette', onRun: () => onOpenCollectorStudio?.(era) },
      { id: 'mu-profile', titleEn: 'User Profile & Avatars', titleFa: 'پروفایل و آواتارها', subEn: 'Customize display name & era avatars', subFa: 'تغییر نام کاربری و آواتار هر نسل', badge: 'USER', accent: '#38BDF8', glyph: 'profile', onRun: () => setProfileOpen(true) },
      { id: 'mu-mouse', titleEn: 'Mouse Pointer Trails', titleFa: 'رد اشاره‌گر ماوس (main.cpl)', subEn: 'Vintage trails & Ctrl sonar ring', subFa: 'تنظیم دنباله ماوس و سونار Ctrl', badge: 'CPL', accent: '#14B8A6', glyph: 'mouse', onRun: () => setMousePropsOpen(true) },
      { id: 'mu-share', titleEn: 'Copy Direct Era Link', titleFa: 'کپی لینک مستقیم این نسل', subEn: 'Open straight into this exact OS era', subFa: 'لینک مستقیم برای اشتراک‌گذاری', badge: 'LINK', accent: '#60A5FA', glyph: 'link', onRun: () => void handleCopyShareLink() },
      { id: 'mu-tour', titleEn: 'Era Guided Tour', titleFa: 'تور راهنمای نسل فعال', subEn: 'Interactive Welcome Tour for this OS', subFa: 'معرفی تعاملی امکانات این نسل', badge: 'TOUR', accent: '#22C55E', glyph: 'tour', onRun: () => openEraGuidedTour() },
    ],
    [completedQuests, totalQuests, era, onOpenCollectorStudio, setProfileOpen, setMousePropsOpen],
  );

  // Curated Zone 2 Era-Signature Controls — every single button has a crisp 13.5px inline SVG icon!
  const renderEraSignatures = () => {
    switch (era) {
      case '1.0':
        return (
          <>
            <button type="button" onClick={() => applyCrtMode(crtMode === 'off' ? 'bezel' : 'off')} className={`${sigBtn} ${crtMode !== 'off' ? 'border-cyan-400/70 bg-cyan-500/20' : ''}`}>
              <BtnIcon name="crt" color="#00E5FF" /><span>CRT</span>
            </button>
            <button type="button" onClick={() => useWindowManager.getState().open('explorer')} className={sigBtn}>
              <BtnIcon name="tile" color="#22D3EE" /><span>{isFa ? 'کاشی‌بندی' : 'Tile'}</span>
            </button>
            <button type="button" onClick={() => setBiosOpen(true)} className={sigBtn}>
              <BtnIcon name="bios" color="#60A5FA" /><span>BIOS</span>
            </button>
            <button type="button" onClick={replayChime} className={sigBtn}>
              <BtnIcon name="post" color="#2DD4BF" /><span>POST</span>
            </button>
          </>
        );
      case '3.1':
        return (
          <>
            <button type="button" onClick={() => openWin31ProgramManager()} className={sigBtn}>
              <BtnIcon name="progman" color="#14B8A6" /><span>ProgMan</span>
            </button>
            <button type="button" onClick={replayChime} className={sigBtn}>
              <BtnIcon name="tada" color="#38BDF8" /><span>TADA!</span>
            </button>
            <button type="button" onClick={() => updateSysSettings({ win31ColorScheme: sysSettings.win31ColorScheme === 'hotdog' ? 'default' : 'hotdog' })} className={`${sigBtn} ${sysSettings.win31ColorScheme === 'hotdog' ? 'bg-amber-400 text-black font-bold border-white' : ''}`}>
              <BtnIcon name="hotdog" color={sysSettings.win31ColorScheme === 'hotdog' ? '#0B1220' : '#F59E0B'} /><span>Hot Dog</span>
            </button>
            <button type="button" onClick={() => setSetupWizardTarget('3.1')} className={sigBtn}>
              <BtnIcon name="setup" color="#94A3B8" /><span>{isFa ? 'نصب' : 'Setup'}</span>
            </button>
          </>
        );
      case '95':
        return (
          <>
            <div dir="ltr" data-testid="win9x-edition-toggle" className={`inline-flex items-center p-0.5 bg-black/40 border border-white/18 ${rBtn}`}>
              {(['95', '98'] as const).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => onChangeWin9xEdition?.(ed)}
                  className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${rBtn}`}
                  style={{
                    background: win9xEdition === ed ? theme.accentHex : 'transparent',
                    color: win9xEdition === ed ? '#04101C' : '#CBD5E1',
                  }}
                >
                  {ed === '95' ? '95' : '98 SE'}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setFloppyModalOpen(true)} className={sigBtn}>
              <BtnIcon name="floppy" color="#2DD4BF" /><span>{isFa ? 'فلاپی A:\\' : 'Floppy'}</span>
            </button>
            <button type="button" onClick={() => { setBezelEnabled(true); triggerDegauss(); }} className={sigBtn}>
              <BtnIcon name="degauss" color="#F59E0B" /><span>DEGAUSS</span>
            </button>
            <button type="button" onClick={() => openHoverGame()} className={sigBtn}>
              <BtnIcon name="hover" color="#38BDF8" /><span>Hover!</span>
            </button>
          </>
        );
      case 'xp':
        return (
          <>
            <div dir="ltr" className={`inline-flex items-center gap-1.5 px-2 py-1 bg-black/38 border border-white/18 ${rPill}`}>
              {XP_SWATCHES.map((sw) => {
                const selected = xpVariant === sw.name;
                return (
                  <button
                    key={sw.name}
                    type="button"
                    aria-label={sw.labelEn}
                    title={isFa ? sw.labelFa : sw.labelEn}
                    onClick={() => setXpVariant(sw.name)}
                    className={`w-3.5 h-3.5 rounded-full border cursor-pointer transition-transform ${
                      selected ? 'scale-115 border-white ring-2 ring-white/60' : 'border-white/45 opacity-85 hover:opacity-100'
                    }`}
                    style={{ background: sw.bg }}
                  />
                );
              })}
            </div>
            <button type="button" onClick={() => useWindowManager.getState().open('explorer')} className={sigBtn}>
              <BtnIcon name="rover" color="#F59E0B" /><span>Rover</span>
            </button>
            <button type="button" onClick={() => openSpacePinball()} className={sigBtn}>
              <BtnIcon name="pinball" color="#818CF8" /><span>Pinball</span>
            </button>
          </>
        );
      case 'vista':
        return (
          <>
            <button type="button" onClick={toggleFlip3D} className={sigBtn}>
              <BtnIcon name="flip3d" color="#2DD4BF" /><span>Flip 3D</span>
            </button>
            <button type="button" onClick={() => setGadgetsVisible(!gadgetsVisible)} className={`${sigBtn} ${gadgetsVisible ? 'border-teal-300/60 bg-teal-500/20' : ''}`}>
              <BtnIcon name="sidebar" color="#5EEAD4" /><span>Sidebar</span>
            </button>
            <button
              type="button"
              data-testid="dock-vista-uac-btn"
              onClick={() =>
                requestUacElevation({
                  appName: 'Windows Vista Administrative Console',
                  publisher: 'Microsoft Windows Museum',
                  verified: true,
                  commandLine: 'mmc.exe /vista',
                  forcePrompt: true,
                  onAllow: () => {},
                })
              }
              className={sigBtn}
            >
              <BtnIcon name="uac" color="#FACC15" /><span>UAC</span>
            </button>
            <button type="button" data-testid="dock-vista-dreamscene-btn" onClick={() => openDreamScenePicker()} className={sigBtn}>
              <BtnIcon name="dreamscene" color="#34D399" /><span>DreamScene</span>
            </button>
          </>
        );
      case '7':
        return (
          <>
            <button type="button" onClick={toggleFlip3D} className={sigBtn}>
              <BtnIcon name="flip3d" color="#7DD3FC" /><span>Flip 3D</span>
            </button>
            <button type="button" onClick={() => setGadgetsVisible(!gadgetsVisible)} className={`${sigBtn} ${gadgetsVisible ? 'border-sky-300/60 bg-sky-500/20' : ''}`}>
              <BtnIcon name="sidebar" color="#38BDF8" /><span>Gadgets</span>
            </button>
            <button type="button" onClick={() => setAeroGlass(aeroGlass === 1 ? 0 : 1)} className={`${sigBtn} ${aeroGlass === 1 ? 'border-sky-300/60 bg-sky-500/20' : ''}`}>
              <BtnIcon name="aero" color="#BAE6FD" /><span>Aero</span>
            </button>
            <button type="button" onClick={() => openGamesExplorer()} className={sigBtn}>
              <BtnIcon name="games" color="#2DD4BF" /><span>{isFa ? 'بازی‌ها' : 'Games'}</span>
            </button>
          </>
        );
      case '8':
        return (
          <>
            <div dir="ltr" data-testid="win8-edition-toggle" className="inline-flex items-center p-0.5 bg-black/45 border border-white/22 rounded-none">
              {(['8', '8.1'] as const).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => onChangeWin8Edition?.(ed)}
                  className="px-2 py-0.5 text-[10px] font-bold rounded-none cursor-pointer"
                  style={{
                    background: win8Edition === ed ? '#00ADEF' : 'transparent',
                    color: win8Edition === ed ? '#04101C' : '#E2E8F0',
                  }}
                >
                  {ed === '8' ? '8.0' : '8.1'}
                </button>
              ))}
            </div>
            <button type="button" onClick={toggleStart} className={sigBtn}>
              <BtnIcon name="start" color="#00ADEF" /><span>Start</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.querySelector<HTMLButtonElement>('[data-testid="win8-charms-btn"]');
                el?.click();
              }}
              className={sigBtn}
            >
              <BtnIcon name="charms" color="#22D3EE" /><span>Charms</span>
            </button>
            <button type="button" onClick={() => openWinXPowerMenu({ toggle: true })} className={sigBtn}>
              <BtnIcon name="winx" color="#93C5FD" /><span>Win+X</span>
            </button>
          </>
        );
      case '10':
        return (
          <>
            <button type="button" onClick={() => setDarkMode(darkMode === 1 ? 0 : 1)} className={sigBtn}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={darkMode === 1 ? '#93C5FD' : '#FDE047'} strokeWidth="2" aria-hidden="true">
                {darkMode === 1 ? (
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
                ) : (
                  <circle cx="12" cy="12" r="4.5" />
                )}
              </svg>
              <span>{darkMode === 1 ? (isFa ? 'تیره' : 'Dark') : isFa ? 'روشن' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.querySelector<HTMLButtonElement>('[data-testid="win10-action-center-btn"]');
                el?.click();
              }}
              className={sigBtn}
            >
              <BtnIcon name="action" color="#38BDF8" /><span>{isFa ? 'اعلان‌ها' : 'Action'}</span>
            </button>
            <button type="button" onClick={() => setTaskMgrOpen(true)} className={sigBtn}>
              <BtnIcon name="taskmgr" color="#22D3EE" /><span>TaskMgr</span>
            </button>
            <button type="button" onClick={() => openSnippingTool()} className={sigBtn}>
              <BtnIcon name="snip" color="#F87171" /><span>Snip</span>
            </button>
          </>
        );
      case '11':
      default:
        return (
          <>
            <button
              type="button"
              onClick={() => setDarkMode(darkMode === 1 ? 0 : 1)}
              className={sigBtn}
              title={isFa ? 'تغییر حالت روشن و تیره' : 'Toggle Light / Dark Theme'}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={darkMode === 1 ? '#93C5FD' : '#FDE047'} strokeWidth="2" aria-hidden="true">
                {darkMode === 1 ? (
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
                ) : (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                  </>
                )}
              </svg>
              <span>{darkMode === 1 ? (isFa ? 'تیره' : 'Dark') : isFa ? 'روشن' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => setNightLight(nightLight === 1 ? 0 : 1)}
              className={`${sigBtn} ${nightLight === 1 ? 'border-amber-400/70 bg-amber-500/20 text-amber-100' : ''}`}
              title={isFa ? 'فیلتر گرم نور شب' : 'Toggle Night Light Warm Filter'}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill={nightLight === 1 ? '#F59E0B' : 'none'} stroke="#F59E0B" strokeWidth="2" aria-hidden="true">
                <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
              </svg>
              <span>{isFa ? 'نور شب' : 'Night Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.querySelector<HTMLButtonElement>('[data-testid="win11-quick-settings-btn"]');
                el?.click();
              }}
              className={sigBtn}
            >
              <BtnIcon name="quick" color="#60CDFF" /><span>{isFa ? 'سریع' : 'Quick'}</span>
            </button>
            <button type="button" onClick={() => toggleWin11Copilot()} className={sigBtn}>
              <BtnIcon name="copilot" color="#818CF8" /><span>Copilot</span>
            </button>
          </>
        );
    }
  };

  const prevEra = () => {
    setTourActive(false);
    const idx = ERA_ORDER.indexOf(era);
    switchEra(ERA_ORDER[(idx - 1 + ERA_ORDER.length) % ERA_ORDER.length]);
  };
  const nextEra = () => {
    setTourActive(false);
    const idx = ERA_ORDER.indexOf(era);
    switchEra(ERA_ORDER[(idx + 1) % ERA_ORDER.length]);
  };

  const tourRingDash = 2 * Math.PI * 6.5;

  // Smart Collapsed "Time Pill" (drops `chrono-dock` from DOM so `win1DockClearance` becomes 0!)
  if (!isExpanded) {
    return (
      <>
        <style>{DOCK_FX_CSS}</style>
        <div
          data-testid="dock-handle"
          dir="ltr"
          onMouseEnter={() => {
            if (dockAutoHide) {
              if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
              setHoveredReveal(true);
            }
          }}
          style={{
            zIndex: Z_LAYERS.dock,
            background: surface.background,
            borderColor: surface.borderColor,
            boxShadow: `${surface.boxShadow}, 0 0 18px ${theme.accentHex}33`,
          }}
          className={`fixed top-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 border backdrop-blur-2xl text-slate-100 overflow-hidden transition-transform ${
            reducedMotion ? '' : 'hover:scale-[1.02]'
          } ${rPill}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0"
            style={{ height: surface.topAccentHeight, background: surface.topAccentBg }}
          />
          <button type="button" onClick={prevEra} aria-label="Previous Era" className={`w-6 h-6 flex items-center justify-center hover:bg-white/15 cursor-pointer ${rBtn}`}>
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M7.5 2.5L4 6l3.5 3.5" /></svg>
          </button>
          <button type="button" onClick={() => setDockVisible(true)} className="flex items-center gap-1.5 px-1.5 cursor-pointer">
            <EraWindowsLogo era={era} size={14} />
            <span className="text-[11px] font-bold">{eraDisplayLabel}</span>
            <span className="text-[10px] font-mono text-slate-300">{activeEraYear}</span>
          </button>
          {media.isPlaying && (
            <span className="inline-flex items-end gap-[2px] h-3 px-1" title={media.title || 'Media Playing'}>
              <span className="w-[2px] bg-emerald-400 cd4-eq-1" />
              <span className="w-[2px] bg-sky-400 cd4-eq-2" />
              <span className="w-[2px] bg-emerald-300 cd4-eq-3" />
            </span>
          )}
          <button type="button" onClick={nextEra} aria-label="Next Era" className={`w-6 h-6 flex items-center justify-center hover:bg-white/15 cursor-pointer ${rBtn}`}>
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>
          </button>
          <button type="button" onClick={() => openCommandPalette()} aria-label="Open Spotlight Ctrl+K" className={`w-6 h-6 flex items-center justify-center hover:bg-white/15 cursor-pointer text-sky-300 ${rBtn}`}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>
          </button>
          <button
            type="button"
            data-testid="dock-expand-btn"
            onClick={() => { setDockAutoHide(false); setDockVisible(true); }}
            aria-label="Expand ChronoDock"
            className={`w-6 h-6 flex items-center justify-center bg-white/12 hover:bg-white/25 cursor-pointer ${rBtn}`}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M2.5 4.5L6 8l3.5-3.5" /></svg>
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{DOCK_FX_CSS}</style>
      <div
        ref={dockRef}
        data-testid="chrono-dock"
        dir="ltr"
        onMouseEnter={() => setPointerActive(true)}
        onMouseMove={handleDockMouseMove}
        onMouseLeave={() => {
          setPointerActive(false);
          if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
          setHoveredEra(null);
          if (dockAutoHide && openPopover === null) {
            hideTimerRef.current = window.setTimeout(() => setHoveredReveal(false), 1200);
          }
        }}
        style={{
          zIndex: Z_LAYERS.dock,
          background: surface.background,
          borderColor: surface.borderColor,
          boxShadow: surface.boxShadow,
        }}
        className={`fixed top-1.5 left-1/2 -translate-x-1/2 w-[calc(100vw-20px)] max-w-[1260px] border backdrop-blur-2xl px-2 py-1 flex flex-col gap-1 text-slate-100 select-none overflow-hidden ${rShell}`}
      >
        {/* Sculpted Era Material Overlay Texture */}
        {surface.overlayBg !== 'none' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: surface.overlayBg }}
          />
        )}

        {/* Cursor-Tracking Fluent Reveal Lighting (disabled when reducedMotion is ON) */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: pointerActive ? 1 : 0,
              background: `radial-gradient(240px circle at var(--cd-mx, 50%) var(--cd-my, 50%), ${surface.revealColor}, transparent 72%)`,
            }}
          />
        )}

        {/* Specular Top Hairline (or 3px #00ADEF Metro Accent Bar in Win 8/8.1) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 z-20"
          style={{ height: surface.topAccentHeight, background: surface.topAccentBg }}
        />

        {/* Row 1: Origin Welcome Anchor + Luminous 40-Year Conduit Rail (1985 -> 2026) */}
        <div
          dir="ltr"
          className="relative z-10 flex items-center gap-1.5 px-0.5 py-0.5"
        >
          {/* Origin Anchor: Direct Welcome Atrium Portal */}
          <button
            type="button"
            data-testid="dock-welcome-btn"
            onClick={() => openWelcomeGuide()}
            title={isFa ? 'باز کردن تالار خوش‌آمدگویی موزه' : 'Open Welcome Atrium'}
            className={`shrink-0 px-2 py-1 border inline-flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer transition-all hover:brightness-115 whitespace-nowrap ${rBtn}`}
            style={{
              background: `linear-gradient(135deg, ${theme.accentHex}38, rgba(10,18,34,0.82))`,
              borderColor: `${theme.accentHex}B8`,
              color: '#FFFFFF',
              boxShadow: `0 0 14px ${theme.accentHex}30, inset 0 1px 0 rgba(255,255,255,0.34)`,
            }}
          >
            <svg width="13.5" height="13.5" viewBox="0 0 16 16" fill="none" stroke={theme.accentHex} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <path d="M2 7.2L8 2.4l6 4.8" />
              <path d="M3.5 6.8V13.5h9V6.8" />
              <rect x="6.5" y="9.5" width="3" height="4" />
            </svg>
            <span className="hidden sm:inline">{isFa ? 'خانه' : 'Welcome'}</span>
          </button>

          {/* Luminous Vertical Conduit Origin Divider */}
          <span
            aria-hidden="true"
            className="w-[1px] h-5 shrink-0 bg-gradient-to-b from-transparent via-white/30 to-transparent"
          />

          <div
            onWheel={handleRailWheel}
            className="relative flex-1 min-w-0 flex items-center justify-between gap-1"
          >
            {/* Base conduit track + station tick marks + glowing shimmer progress beam */}
            <div className="pointer-events-none absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[3px] bg-white/12 rounded-full overflow-hidden">
              <div
                className="relative h-full overflow-hidden transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, #00E5FF, #38BDF8, ${theme.accentHex})`,
                  boxShadow: `0 0 12px ${theme.accentHex}`,
                }}
              >
                {!reducedMotion && (
                  <span
                    className="cd4-rail-shimmer absolute inset-y-0 w-24"
                    style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), transparent)' }}
                  />
                )}
              </div>
            </div>

            {ERA_ORDER.map((id) => {
              const active = id === era;
              const cfg = ERA_CONFIG[id];
              const meta = ERA_MUSEUM_META[id];
              const label =
                id === '95'
                  ? win9xEdition === '95' ? '95' : '98 SE'
                  : id === '8'
                    ? win8Edition === '8' ? '8.0' : '8.1'
                    : meta.shortName;
              const yearLabel =
                id === '95'
                  ? win9xEdition === '95' ? '1995' : '1998'
                  : id === '8'
                    ? win8Edition === '8' ? '2012' : '2013'
                    : String(cfg.year);
              return (
                <div key={id} className="relative flex flex-col items-center">
                  {/* Tiny station tick notch on conduit axis */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -z-10 w-[1px] h-5 bg-white/16"
                  />
                  <button
                    type="button"
                    data-testid={`dock-era-${id}`}
                    onClick={() => {
                      setTourActive(false);
                      setHoveredEra(null);
                      switchEra(id);
                    }}
                    onMouseEnter={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
                      peekTimerRef.current = window.setTimeout(() => {
                        setHoveredEra({ id, cx: r.left + r.width / 2, bottom: r.bottom });
                      }, 180);
                    }}
                    onMouseLeave={() => {
                      if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
                      setHoveredEra(null);
                    }}
                    className={`relative z-10 flex items-center gap-1 px-1.5 xl:px-2 py-1 border cursor-pointer transition-all whitespace-nowrap ${rBtn}`}
                    style={{
                      background: active
                        ? theme.activePillGradient ?? theme.activePillBgColor
                        : theme.inactivePillBg,
                      borderColor: active ? '#FFFFFF' : theme.inactivePillBorder,
                      boxShadow: active
                        ? `0 0 16px ${theme.accentHex}70, inset 0 1px 0 rgba(255,255,255,0.45)`
                        : 'inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                  >
                    <EraWindowsLogo era={id} size={13} />
                    <span className="text-[10.5px] xl:text-[11px] font-bold leading-none">{label}</span>
                    <span className="hidden lg:inline text-[8.5px] xl:text-[9px] font-mono text-slate-300/85 leading-none">{yearLabel}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -bottom-[3px] left-1/2 -translate-x-1/2 h-[2px] ${
                          isSharpMetro ? 'w-full rounded-none' : 'w-4/5 rounded-full'
                        }`}
                        style={{
                          background: '#FFFFFF',
                          boxShadow: `0 0 10px ${theme.accentHex}, 0 0 18px ${theme.accentHex}`,
                        }}
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Row 2: Sleek Single-Row 3-Zone Balanced Console */}
        <div
          dir={isFa ? 'rtl' : 'ltr'}
          className="relative z-10 flex flex-wrap lg:flex-nowrap items-center justify-between gap-1 pt-1 border-t border-white/12"
        >
          {/* Zone 1: Explore & Command */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="dock-spotlight-btn"
              onClick={() => openCommandPalette()}
              className={`px-2 py-1 border inline-flex items-center gap-1.5 text-[10.5px] font-semibold cursor-pointer transition-all hover:brightness-110 whitespace-nowrap ${rPill}`}
              style={{
                background: `linear-gradient(135deg, ${theme.accentHex}30, rgba(255,255,255,0.07))`,
                borderColor: `${theme.accentHex}99`,
                color: '#F8FAFC',
                boxShadow: `0 0 12px ${theme.accentHex}24, inset 0 1px 0 rgba(255,255,255,0.2)`,
              }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke={theme.accentHex} strokeWidth="1.9" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <span>{isFa ? 'جستجو' : 'Search'}</span>
              <span className={`px-1 py-0.5 text-[9px] font-mono bg-black/45 border border-white/18 text-slate-200 ${rBtn}`}>
                Ctrl+K
              </span>
            </button>

            <div className={`inline-flex items-center border border-white/16 bg-white/[0.06] overflow-hidden ${rPill}`}>
              <button
                type="button"
                data-testid="dock-auto-tour-btn"
                onClick={() => setTourActive((v) => !v)}
                className="px-2 py-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium cursor-pointer hover:bg-white/12 whitespace-nowrap"
              >
                {tourActive ? (
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <circle cx="8" cy="8" r="6.5" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                    <circle
                      cx="8"
                      cy="8"
                      r="6.5"
                      fill="none"
                      stroke={theme.accentHex}
                      strokeWidth="2"
                      strokeDasharray={tourRingDash}
                      strokeDashoffset={tourRingDash * (1 - tourProgress)}
                      transform="rotate(-90 8 8)"
                    />
                  </svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                    <polygon points="3,2 10,6 3,10" />
                  </svg>
                )}
                <span>{tourActive ? (isFa ? 'توقف' : 'Stop') : isFa ? 'تور' : 'Auto Tour'}</span>
              </button>
              <select
                aria-label="Tour Speed"
                value={String(tourSpeedSec)}
                onChange={(e) => setTourSpeedSec(Number(e.target.value) as 8 | 12 | 20)}
                className="bg-black/40 text-[9.5px] font-mono px-1 py-1 text-slate-200 border-s border-white/12 outline-none cursor-pointer"
              >
                <option value="8">8s</option>
                <option value="12">12s</option>
                <option value="20">20s</option>
              </select>
            </div>

            <button
              type="button"
              data-testid="dock-quests-btn"
              onClick={() => openQuestsPassport()}
              className={`px-2 py-1 border border-amber-400/60 bg-amber-500/16 hover:bg-amber-500/28 inline-flex items-center gap-1.5 text-[10.5px] font-bold text-amber-200 cursor-pointer whitespace-nowrap ${rPill}`}
            >
              <BtnIcon name="quest" color="#FBBF24" />
              <span>{isFa ? 'ماموریت' : 'Quests'}</span>
              <span className="font-mono text-white">{completedQuests}/{totalQuests}</span>
              <span className={`hidden sm:inline-block w-7 h-1.5 bg-black/45 overflow-hidden ${rPill}`}>
                <span
                  className="block h-full bg-amber-400"
                  style={{ width: `${Math.round((completedQuests / Math.max(1, totalQuests)) * 100)}%` }}
                />
              </span>
            </button>
          </div>

          {/* Zone 2: Active Era Signature Showcase */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="dock-era-chime-btn"
              onClick={replayChime}
              title={isFa ? 'پخش مجدد صدای شروع این نسل' : 'Replay Era Startup Chime'}
              className={`px-2 py-1 border border-white/22 bg-white/[0.09] hover:bg-white/[0.18] inline-flex items-center gap-1.5 text-[10.5px] font-semibold cursor-pointer whitespace-nowrap ${rBtn}`}
            >
              <span style={{ color: '#FFFFFF' }}>{eraDisplayLabel}</span>
              <span className="hidden 2xl:inline text-[9px] font-mono text-sky-200/80">· {eraDisplayCodename}</span>
              {chimePulse ? (
                <span className="inline-flex items-end gap-[2px] h-3">
                  <span className="w-[2px] bg-sky-300 cd4-eq-1" />
                  <span className="w-[2px] bg-emerald-300 cd4-eq-2" />
                  <span className="w-[2px] bg-sky-200 cd4-eq-3" />
                </span>
              ) : (
                <BtnIcon name="post" color={theme.accentHex} />
              )}
            </button>
            {renderEraSignatures()}
          </div>

          {/* Zone 3: Unified Control Room */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="dock-display-btn"
              onClick={(e) => togglePopover('display', e.currentTarget)}
              className={`${sigBtn} ${openPopover === 'display' ? 'bg-white/20 border-white/55' : ''}`}
            >
              <BtnIcon name="display" color={theme.accentHex} />
              <span>{isFa ? 'نمایش' : 'Display'}</span>
              <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M2.5 4.5L6 8l3.5-3.5" /></svg>
            </button>

            <button
              type="button"
              data-testid="dock-hub-btn"
              onClick={(e) => togglePopover('hub', e.currentTarget)}
              className={`${sigBtn} ${openPopover === 'hub' ? 'bg-white/20 border-white/55' : ''}`}
            >
              <BtnIcon name="hub" color="#38BDF8" />
              <span>{isFa ? 'مرکز فرمان' : 'Hub'}</span>
              <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M2.5 4.5L6 8l3.5-3.5" /></svg>
            </button>

            <div dir="ltr" className={`inline-flex items-center p-0.5 bg-black/40 border border-white/16 ${rBtn}`}>
              {(['fa', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-1.5 py-0.5 text-[9.5px] font-bold uppercase cursor-pointer ${rBtn}`}
                  style={{
                    background: lang === code ? theme.accentHex : 'transparent',
                    color: lang === code ? '#04101C' : '#CBD5E1',
                  }}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="dock-hide-btn"
              onClick={() => {
                setOpenPopover(null);
                setDockVisible(false);
              }}
              aria-label={isFa ? 'جمع کردن داک' : 'Collapse Dock'}
              className={`w-6.5 h-6.5 flex items-center justify-center border border-white/16 bg-white/[0.06] hover:bg-white/[0.18] cursor-pointer ${rBtn}`}
              style={{ width: 26, height: 26 }}
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M2.5 7.5L6 4l3.5 3.5" /></svg>
            </button>

            <button
              type="button"
              data-testid="dock-more-btn"
              onClick={(e) => togglePopover('more', e.currentTarget)}
              aria-label={isFa ? 'گزینه‌های بیشتر' : 'More Options'}
              className={`flex items-center justify-center border border-white/16 bg-white/[0.06] hover:bg-white/[0.18] cursor-pointer ${rBtn}`}
              style={{ width: 26, height: 26 }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <circle cx="3.5" cy="8" r="1.4" />
                <circle cx="8" cy="8" r="1.4" />
                <circle cx="12.5" cy="8" r="1.4" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Floating Era Hover Peek Card */}
      {hoveredEra && openPopover === null && (
        <DockEraPeekCard
          eraId={hoveredEra.id}
          activeEra={era}
          win9xEdition={win9xEdition}
          win8Edition={win8Edition}
          anchorCenterX={hoveredEra.cx}
          anchorBottom={hoveredEra.bottom}
          isFa={isFa}
          theme={theme}
          onSelect={(id) => {
            setTourActive(false);
            setHoveredEra(null);
            switchEra(id);
          }}
        />
      )}

      {/* Unified Display & Hardware Panel */}
      {openPopover === 'display' && (
        <DockDisplayPanel
          panelRef={popoverRef}
          era={era}
          isFa={isFa}
          theme={theme}
          anchorRight={anchorRect.right}
          anchorBottom={anchorRect.bottom}
          crtMode={crtMode}
          onSetCrtMode={applyCrtMode}
          onDegauss={() => {
            applyCrtMode('bezel');
            triggerDegauss();
          }}
          authenticBoot={authenticBoot}
          onToggleAuthenticBoot={() => setAuthenticBoot(!authenticBoot)}
          hwAcoustics={hwAcousticsEnabled}
          onToggleHwAcoustics={() => setHwAcousticsEnabled(!hwAcousticsEnabled)}
          xray={xray}
          onToggleXray={() => setXray(!xray)}
          dockAutoHide={dockAutoHide}
          onToggleDockAutoHide={() => setDockAutoHide(!dockAutoHide)}
          aeroGlass={aeroGlass === 1}
          onToggleAeroGlass={() => setAeroGlass(aeroGlass === 1 ? 0 : 1)}
          aeroGlassTint={aeroGlassTint}
          onSetAeroGlassTint={setAeroGlassTint}
          fontSmoothing={fontSmoothing === 1}
          onToggleFontSmoothing={() => setFontSmoothing(fontSmoothing === 1 ? 0 : 1)}
          darkMode={darkMode === 1}
          onToggleDarkMode={() => setDarkMode(darkMode === 1 ? 0 : 1)}
          nightLight={nightLight === 1}
          onToggleNightLight={() => setNightLight(nightLight === 1 ? 0 : 1)}
          win31Scheme={sysSettings.win31ColorScheme}
          onSetWin31Scheme={(win31ColorScheme) => updateSysSettings({ win31ColorScheme })}
          reducedMotion={reducedMotion}
        />
      )}

      {/* 4-Tab Exhibition Command Hub */}
      {openPopover === 'hub' && (
        <DockCommandHub
          panelRef={popoverRef}
          era={era}
          eraLabel={`${eraDisplayLabel} · ${eraDisplayCodename}`}
          isFa={isFa}
          theme={theme}
          anchorRight={anchorRect.right}
          anchorBottom={anchorRect.bottom}
          eraHero={eraHero}
          eraActions={eraActions}
          systemActions={systemActions}
          gamesActions={gamesActions}
          museumActions={museumActions}
          reducedMotion={reducedMotion}
          onResetDesktop={onResetDesktop}
          onClose={() => setOpenPopover(null)}
        />
      )}

      {/* Compact Sculpted `...` More Menu */}
      {openPopover === 'more' && (
        <div
          ref={popoverRef}
          data-testid="dock-more-menu"
          dir={isFa ? 'rtl' : 'ltr'}
          className={`fixed w-60 border backdrop-blur-2xl text-slate-100 p-1.5 flex flex-col gap-0.5 text-xs overflow-hidden ${
            isSharpMetro ? 'rounded-none' : 'rounded-xl'
          }`}
          style={{
            left: Math.max(8, Math.min((typeof window !== 'undefined' ? window.innerWidth : 1280) - 248, anchorRect.right - 240)),
            top: Math.max(8, anchorRect.bottom + 8),
            zIndex: Z_LAYERS.dock + 24,
            background: surface.background,
            borderColor: surface.borderColor,
            boxShadow: `0 22px 58px rgba(0,0,0,0.82), inset 0 1px 0 rgba(255,255,255,0.22)`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0"
            style={{ height: surface.topAccentHeight, background: surface.topAccentBg }}
          />
          {([
            { icon: 'welcome' as BtnIconName, color: '#38BDF8', label: isFa ? 'صفحه خوش‌آمدگویی موزه' : 'Welcome Showcase', run: () => openWelcomeGuide() },
            { icon: 'guide' as BtnIconName, color: '#2DD4BF', label: isFa ? 'راهنمای تعاملی نسل' : 'Era Interactive Guide', run: () => setGuideOpen(true) },
            { icon: 'shortcuts' as BtnIconName, color: '#60A5FA', label: isFa ? 'میانبرهای کیبورد (F1)' : 'Keyboard Shortcuts (F1)', run: () => setShortcutsOpen(true) },
            {
              icon: 'fullscreen' as BtnIconName,
              color: '#F59E0B',
              label: isFa ? 'تمام‌صفحه (Fullscreen)' : 'Toggle Fullscreen',
              run: () => {
                if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
                else void document.exitFullscreen?.().catch(() => {});
              },
            },
            { icon: 'card' as BtnIconName, color: '#A855F7', label: isFa ? 'استودیوی کارت کلکسیونی' : 'Collector Card Studio', run: () => onOpenCollectorStudio?.(era) },
            { icon: 'about' as BtnIconName, color: '#38BDF8', label: isFa ? 'درباره موزه ویندوز · نسخه کلکسیونی' : "About Windows Museum · Collector's Edition", run: () => onOpenAbout?.() },
          ]).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setOpenPopover(null);
                item.run();
              }}
              className={`px-2.5 py-2 text-start hover:bg-white/12 cursor-pointer flex items-center gap-2 ${rBtn}`}
            >
              <BtnIcon name={item.icon} color={item.color} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
};

// Keep registry lookup referenced safely if needed elsewhere
export function getActiveWallpaperId(era: EraId): string {
  return String(getValue(useRegistry.getState().tree, eraRegPath(era), 'Wallpaper') ?? 'default');
}
