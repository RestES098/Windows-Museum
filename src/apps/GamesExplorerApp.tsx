/**
 * Phase 5F-2B: Authentic Windows Vista & Windows 7 "Games Explorer"
 * - Glossy Aero Explorer window adapting seamlessly to Vista (obsidian-teal glass)
 *   and Win 7 (crystal sky-blue glass).
 * - Bespoke illustrated inline-SVG box-art cover cards for Chess Titans,
 *   Purble Place, Minesweeper, and Solitaire ("Games for Windows" top banner).
 * - Live high-score & play stats wired directly to `useArcadeScores()`.
 * - Authentic WEI Graphics Rating (5.9 in Vista / 7.9 in Win 7) & inline-SVG ESRB badge.
 * - Zero Unicode emojis or dingbats — pure inline SVGs only.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';
import { useArcadeScores, type ArcadeScoresState } from '../system/arcadeScoresStore';
import { openChessTitans } from './games/ChessTitansApp';
import { openInkBall } from './games/InkBallApp';
import { openMahjongTitans } from './games/MahjongTitansApp';
import { openTinker } from './games/TinkerApp';
import { openHearts } from './games/HeartsApp';
import { openFreeCell, openSolitaire, openSpiderSolitaire } from './games/SolitaireApp';

export const GAMES_EXPLORER_OPEN_EVENT = 'wes:open-games-explorer';

export function openGamesExplorer(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(GAMES_EXPLORER_OPEN_EVENT));
}

interface GameDef {
  id: 'tinker' | 'hearts' | 'chess' | 'purble' | 'inkball' | 'mahjong' | 'spider' | 'freecell' | 'minesweeper' | 'solitaire';
  title: string;
  titleFa: string;
  genre: string;
  publisher: string;
  weiRecommended: string;
  descEn: string;
  descFa: string;
  onPlay: () => void;
  getStatLines: (s: ArcadeScoresState) => Array<{ label: string; value: string }>;
  coverArt: React.ReactNode;
}

const ChessCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="ge-chess-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0C4A6E" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#082F49" />
      </linearGradient>
      <linearGradient id="ge-chess-piece" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="45%" stopColor="#BAE6FD" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
    </defs>
    <rect width="180" height="185" fill="url(#ge-chess-bg)" />
    {/* Perspective glowing Aero board */}
    <polygon points="10,130 90,104 170,130 90,174" fill="#0F172A" fillOpacity="0.65" stroke="#BAE6FD" strokeWidth="1.2" />
    <polygon points="36,130 90,112 144,130 90,156" fill="#38BDF8" fillOpacity="0.35" />
    <polygon points="62,130 90,120 118,130 90,144" fill="#E0F2FE" fillOpacity="0.4" />
    {/* Dark glass Queen behind */}
    <path d="M108 124 l6-44 -7-10 8-7 7 9 6-14 6 14 7-9 8 7 -7 10 6 44Z" fill="#0F172A" fillOpacity="0.88" stroke="#7DD3FC" strokeWidth="1.1" />
    {/* Crystal glass King foreground */}
    <path d="M46 132 c2-14 8-22 8-38 0-10-5-16-5-24 h38 c0 8-5 14-5 24 0 16 6 24 8 38Z" fill="url(#ge-chess-piece)" stroke="#FFFFFF" strokeWidth="1.1" />
    <rect x="64" y="34" width="8" height="36" rx="2" fill="url(#ge-chess-piece)" stroke="#FFFFFF" strokeWidth="1" />
    <rect x="52" y="44" width="32" height="8" rx="2" fill="url(#ge-chess-piece)" stroke="#FFFFFF" strokeWidth="1" />
    <ellipse cx="68" cy="133" rx="22" ry="6" fill="#E0F2FE" fillOpacity="0.72" />
    <circle cx="136" cy="40" r="28" fill="#38BDF8" fillOpacity="0.22" />
  </svg>
);

const PurbleCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="ge-purble-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#9333EA" />
        <stop offset="50%" stopColor="#EC4899" />
        <stop offset="100%" stopColor="#FDE68A" />
      </linearGradient>
    </defs>
    <rect width="180" height="185" fill="url(#ge-purble-bg)" />
    {/* Soft sky hills */}
    <path d="M0 135 Q48 112 95 130 Q142 146 180 124 L180 185 L0 185 Z" fill="#22C55E" opacity="0.88" />
    {/* Comfy Cakes 2-tier frosted cake */}
    <ellipse cx="90" cy="144" rx="52" ry="12" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
    <rect x="48" y="102" width="84" height="40" rx="10" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
    <path d="M48 108 Q64 124 80 108 Q96 124 112 108 Q126 120 132 108 V102 H48Z" fill="#FDF2F8" />
    <rect x="64" y="72" width="52" height="32" rx="8" fill="#F472B6" stroke="#BE185D" strokeWidth="1.4" />
    <path d="M64 78 Q77 92 90 78 Q103 92 116 78 V72 H64Z" fill="#FFFFFF" />
    {/* Cherry & sparkle */}
    <circle cx="90" cy="60" r="10" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.4" />
    <circle cx="87" cy="56" r="2.6" fill="#FFFFFF" opacity="0.85" />
    <path d="M90 50 Q98 38 108 38" stroke="#15803D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    {/* Floating clover card accent */}
    <g transform="translate(22 36) rotate(-14)">
      <rect width="34" height="44" rx="4" fill="#FFFFFF" stroke="#7E22CE" strokeWidth="1.6" />
      <circle cx="17" cy="16" r="5" fill="#16A34A" />
      <circle cx="11.5" cy="23" r="5" fill="#16A34A" />
      <circle cx="22.5" cy="23" r="5" fill="#16A34A" />
      <rect x="15.5" y="25" width="3" height="9" fill="#15803D" />
    </g>
  </svg>
);

const MinesweeperCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="ge-mine-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0E7490" />
        <stop offset="55%" stopColor="#14B8A6" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
    </defs>
    <rect width="180" height="185" fill="url(#ge-mine-bg)" />
    {/* Aero glass minefield tiles */}
    {Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 4 }, (_, c) => (
        <rect
          key={`${r}-${c}`}
          x={26 + c * 33}
          y={28 + r * 33}
          width="29"
          height="29"
          rx="4"
          fill={(r + c) % 2 === 0 ? '#E0F2FE' : '#BAE6FD'}
          fillOpacity={r === 1 && c === 1 ? '0.95' : '0.45'}
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="1"
        />
      )),
    )}
    {/* Glossy mine */}
    <g transform="translate(106 94)">
      <path d="M0 -34 v68 M-34 0 h68 M-24 -24 l48 48 M24 -24 l-48 48" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
      <circle cx="0" cy="0" r="22" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
      <circle cx="-7" cy="-8" r="6" fill="#FFFFFF" opacity="0.88" />
    </g>
    {/* Crisp red flag */}
    <g transform="translate(52 60)">
      <line x1="0" y1="-16" x2="0" y2="18" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
      <polygon points="0,-16 26,-6 0,4" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1" />
      <rect x="-8" y="16" width="16" height="4" rx="1" fill="#0F172A" />
    </g>
  </svg>
);

const SolitaireCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="ge-sol-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#065F46" />
        <stop offset="55%" stopColor="#047857" />
        <stop offset="100%" stopColor="#022C22" />
      </linearGradient>
    </defs>
    <rect width="180" height="185" fill="url(#ge-sol-bg)" />
    <circle cx="90" cy="96" r="68" fill="#34D399" fillOpacity="0.16" />
    {/* Rear red Queen card */}
    <g transform="translate(76 42) rotate(14)">
      <rect width="68" height="96" rx="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
      <text x="10" y="22" fill="#DC2626" fontSize="18" fontWeight="bold" fontFamily="Georgia, serif">Q</text>
      <path d="M34 40 C26 28 14 38 22 50 L34 64 L46 50 C54 38 42 28 34 40Z" fill="#DC2626" />
    </g>
    {/* Front Ace of Spades card */}
    <g transform="translate(36 48) rotate(-10)">
      <rect width="72" height="102" rx="6" fill="#FFFFFF" stroke="#334155" strokeWidth="1.6" />
      <text x="10" y="23" fill="#0F172A" fontSize="19" fontWeight="bold" fontFamily="Georgia, serif">A</text>
      <path d="M36 36 C36 36 16 56 16 66 C16 74 26 76 32 70 L28 84 H44 L40 70 C46 76 56 74 56 66 C56 56 36 36 36 36Z" fill="#0F172A" />
    </g>
  </svg>
);

const InkBallCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="ge-ink-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#082F49" />
        <stop offset="55%" stopColor="#0369A1" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <rect width="180" height="185" fill="url(#ge-ink-bg)" />
    <rect x="20" y="34" width="140" height="118" rx="8" fill="#E2E8F0" stroke="#7DD3FC" strokeWidth="2.5" />
    <circle cx="52" cy="126" r="14" fill="#1E3A8A" stroke="#93C5FD" strokeWidth="2" />
    <circle cx="128" cy="126" r="14" fill="#78350F" stroke="#FDE68A" strokeWidth="2" />
    <circle cx="64" cy="70" r="13" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
    <circle cx="116" cy="84" r="13" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
    <path d="M36 96 Q90 132 146 68" fill="none" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
    <text x="90" y="170" textAnchor="middle" fill="#E0F2FE" fontSize="14" fontWeight="bold" fontFamily="Segoe UI, sans-serif">
      InkBall
    </text>
  </svg>
);

const MahjongCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <rect width="180" height="185" fill="#064E3B" />
    <rect x="40" y="34" width="44" height="58" rx="6" fill="#FFFDF7" stroke="#047857" strokeWidth="2.5" />
    <rect x="96" y="34" width="44" height="58" rx="6" fill="#FEF3C7" stroke="#92400E" strokeWidth="2.5" />
    <rect x="68" y="64" width="44" height="58" rx="6" fill="#ECFDF5" stroke="#047857" strokeWidth="2.5" />
    <rect x="82" y="78" width="6" height="30" rx="2" fill="#15803D" />
    <rect x="92" y="78" width="6" height="30" rx="2" fill="#DC2626" />
    <text x="90" y="168" textAnchor="middle" fill="#A7F3D0" fontSize="13" fontWeight="bold" fontFamily="Segoe UI, sans-serif">
      Mahjong Titans
    </text>
  </svg>
);

const SpiderCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <rect width="180" height="185" fill="#0C4A6E" />
    <rect x="34" y="34" width="60" height="84" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
    <rect x="84" y="44" width="60" height="84" rx="6" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
    <path d="M114 66C106 78 98 85 98 93a9 9 0 0 0 14 7.5L110 112h8l-2-11.5a9 9 0 0 0 14-7.5c0-8-8-15-16-27Z" fill="#111827" />
    <text x="90" y="168" textAnchor="middle" fill="#BAE6FD" fontSize="13" fontWeight="bold" fontFamily="Segoe UI, sans-serif">
      Spider Solitaire
    </text>
  </svg>
);

const FreeCellCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <rect width="180" height="185" fill="#14532D" />
    <rect x="30" y="38" width="56" height="80" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
    <polygon points="58,60 72,78 58,96 44,78" fill="#DC2626" />
    <rect x="94" y="46" width="56" height="80" rx="6" fill="#FFFBEB" stroke="#78350F" strokeWidth="2" />
    <text x="122" y="92" textAnchor="middle" fill="#78350F" fontSize="15" fontWeight="bold" fontFamily="serif">11982</text>
    <text x="90" y="168" textAnchor="middle" fill="#BBF7D0" fontSize="13" fontWeight="bold" fontFamily="Segoe UI, sans-serif">
      FreeCell
    </text>
  </svg>
);

const TinkerCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <defs>
      <linearGradient id="ge-tinker-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#134E4A" />
        <stop offset="60%" stopColor="#0F766E" />
        <stop offset="100%" stopColor="#042F2E" />
      </linearGradient>
    </defs>
    <rect width="180" height="185" fill="url(#ge-tinker-bg)" />
    <polygon points="90,82 146,110 90,138 34,110" fill="#E7CFA0" stroke="#FFFFFF" strokeWidth="1.2" />
    <polygon points="34,110 90,138 90,152 34,124" fill="#9A7847" />
    <polygon points="146,110 90,138 90,152 146,124" fill="#755831" />
    <rect x="74" y="56" width="32" height="32" rx="4" fill="#94A3B8" stroke="#FFFFFF" strokeWidth="1.5" />
    <circle cx="90" cy="48" r="16" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1.8" />
    <circle cx="84" cy="47" r="3" fill="#FEF08A" />
    <circle cx="96" cy="47" r="3" fill="#FEF08A" />
    <circle cx="132" cy="54" r="14" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
    <circle cx="132" cy="54" r="5" fill="#134E4A" />
    <text x="90" y="172" textAnchor="middle" fill="#99F6E4" fontSize="13" fontWeight="bold" fontFamily="Segoe UI, sans-serif">
      Microsoft Tinker
    </text>
  </svg>
);

const HeartsCoverArt: React.FC = () => (
  <svg viewBox="0 0 180 185" className="w-full h-full block" aria-hidden="true">
    <rect width="180" height="185" fill="#065F46" />
    <g transform="translate(36 32) rotate(-10)">
      <rect width="66" height="94" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <text x="10" y="22" fill="#0F172A" fontSize="18" fontWeight="bold" fontFamily="Georgia, serif">Q</text>
      <path d="M33 38 C33 38 17 55 17 64 C17 70 25 72 30 67 L26 80 H40 L36 67 C41 72 49 70 49 64 C49 55 33 38 33 38Z" fill="#0F172A" />
    </g>
    <g transform="translate(76 46) rotate(12)">
      <rect width="66" height="94" rx="6" fill="#FFFFFF" stroke="#991B1B" strokeWidth="1.6" />
      <text x="10" y="22" fill="#DC2626" fontSize="18" fontWeight="bold" fontFamily="Georgia, serif">A</text>
      <path d="M33 70 S15 56 15 44 A9 9 0 0 1 33 41 A9 9 0 0 1 51 44 C51 56 33 70 33 70Z" fill="#DC2626" />
    </g>
    <text x="90" y="172" textAnchor="middle" fill="#A7F3D0" fontSize="13" fontWeight="bold" fontFamily="Segoe UI, sans-serif">
      Microsoft Hearts
    </text>
  </svg>
);

const EsrbEveryoneBadge: React.FC = () => (
  <svg width="36" height="48" viewBox="0 0 36 48" aria-hidden="true" className="shrink-0">
    <rect x="0.5" y="0.5" width="35" height="47" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
    <rect x="2" y="2" width="32" height="10" fill="#000000" />
    <text x="18" y="9.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="bold" fontFamily="Arial, sans-serif">
      EVERYONE
    </text>
    <text
      x="18"
      y="35"
      textAnchor="middle"
      fill="#000000"
      fontSize="26"
      fontWeight="900"
      fontFamily="Arial, sans-serif"
      transform="rotate(-12 18 28)"
    >
      E
    </text>
    <rect x="2" y="39" width="32" height="7" fill="#000000" />
    <text x="18" y="44.5" textAnchor="middle" fill="#FFFFFF" fontSize="5" fontWeight="bold" fontFamily="Arial, sans-serif">
      ESRB
    </text>
  </svg>
);

export const GamesExplorerApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<GameDef['id']>('chess');
  const win = useWindowDragResize({
    open,
    defaultWidth: 860,
    defaultHeight: 590,
    minWidth: 420,
    minHeight: 340,
  });

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(GAMES_EXPLORER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(GAMES_EXPLORER_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  const isVista = era === 'vista';
  const weiScore = isVista ? '5.9' : '7.9';

  const games: GameDef[] = useMemo(
    () => [
      {
        id: 'tinker',
        title: 'Microsoft Tinker',
        titleFa: 'مایکروسافت تینکر',
        genre: 'Clockwork Puzzle',
        publisher: 'Microsoft / Fuel Industries',
        weiRecommended: '3.0 (Aero)',
        descEn: '2.5D isometric robot puzzle with 12 levels, lasers, mirrors, teleporters & Level Editor.',
        descFa: 'معمای ایزومتریک ۲.۵ بعدی ویستا آلتیمیت با ۱۲ مرحله، لیزر، آینه، تلپورت و ویرایشگر مرحله.',
        onPlay: () => openTinker(),
        getStatLines: (s) => [
          { label: 'Levels Cleared', value: `${s.tinker.levelsCleared}/12` },
          { label: 'Total Stars', value: `${s.tinker.totalStars}/36` },
        ],
        coverArt: <TinkerCoverArt />,
      },
      {
        id: 'hearts',
        title: 'Microsoft Hearts',
        titleFa: 'بازی ورق هارتز',
        genre: 'Card Game',
        publisher: 'Microsoft Games',
        weiRecommended: '1.0',
        descEn: 'Classic Black Lady Hearts with passing cycle, smart AI & Shoot the Moon rules.',
        descFa: 'بازی رسمی هارتز مایکروسافت با دور انتقال کارت، هوش مصنوعی و شکار ماه.',
        onPlay: () => openHearts(),
        getStatLines: (s) => [
          { label: 'Wins', value: String(s.hearts.wins) },
          { label: 'Moons Shot', value: String(s.hearts.moonsShot) },
        ],
        coverArt: <HeartsCoverArt />,
      },
      {
        id: 'chess',
        title: 'Chess Titans',
        titleFa: 'شطرنج سه‌بعدی (Chess Titans)',
        genre: 'Board & Strategy',
        publisher: 'Microsoft Games / Oberon',
        weiRecommended: isVista ? '3.0 (Aero)' : '3.5 (Aero)',
        descEn: '3D perspective Aero crystal glass chessboard with Alpha-Beta AI.',
        descFa: 'صفحه شطرنج شیشه‌ای سه‌بعدی Aero با هوش مصنوعی Alpha-Beta و ۳ متریال.',
        onPlay: () => openChessTitans(),
        getStatLines: (s) => [
          { label: 'Wins', value: String(s.chessTitans.wins) },
          { label: 'Games Played', value: String(s.chessTitans.gamesPlayed) },
          { label: 'Best Win (Moves)', value: s.chessTitans.bestWinMoves !== null ? String(s.chessTitans.bestWinMoves) : '—' },
        ],
        coverArt: <ChessCoverArt />,
      },
      {
        id: 'purble',
        title: 'Purble Place',
        titleFa: 'شهرک سه‌گانه Purble Place',
        genre: 'Family & Puzzle',
        publisher: 'Microsoft Games / Oberon',
        weiRecommended: '2.0',
        descEn: 'Complete 3-in-1 collection: Comfy Cakes, Purble Pairs & Purble Shop.',
        descFa: 'مجموعه کامل سه‌گانه شامل قنادی، باغ حافظه و معمای Purble Shop.',
        onPlay: () => {
          window.dispatchEvent(new CustomEvent('wes:open-purble-place'));
        },
        getStatLines: (s) => [
          { label: 'Cakes Baked', value: String(s.purblePlace.cakesCompleted) },
          { label: 'Best Bakery Score', value: String(s.purblePlace.bestBakeryScore) },
          { label: 'Shop Wins', value: String(s.purblePlace.shopWins) },
        ],
        coverArt: <PurbleCoverArt />,
      },
      {
        id: 'inkball',
        title: 'InkBall',
        titleFa: 'اینک‌بال (InkBall)',
        genre: 'Arcade & Physics',
        publisher: 'Microsoft Games',
        weiRecommended: '2.0 (Aero)',
        descEn: 'Draw breaking dark ink bounce walls to guide colored balls into matching holes.',
        descFa: 'کشیدن خطوط جوهری شکننده برای هدایت توپ‌های رنگی به حفره‌های هم‌رنگ.',
        onPlay: () => openInkBall(),
        getStatLines: (s) => [
          { label: 'Best Score', value: String(s.inkball.bestScore) },
          { label: 'Best Level', value: `${s.inkball.bestLevel}/5` },
          { label: 'Games Played', value: String(s.inkball.gamesPlayed) },
        ],
        coverArt: <InkBallCoverArt />,
      },
      {
        id: 'mahjong',
        title: 'Mahjong Titans',
        titleFa: 'ماهجونگ تایتانز',
        genre: 'Board & Puzzle',
        publisher: 'Microsoft Games / Oberon',
        weiRecommended: '2.0 (Aero)',
        descEn: '3D-layered Mahjong Solitaire with 4 layouts, 3 tile themes, Hint, Undo & Auto-Finish.',
        descFa: 'ماهجونگ سه‌بعدی با ۴ چیدمان کلاسیک، ۳ تم کاشی و راهنمای هوشمند.',
        onPlay: () => openMahjongTitans(),
        getStatLines: (s) => [
          { label: 'Wins', value: String(s.mahjong.wins) },
          { label: 'Fastest Clear', value: s.mahjong.fastestSec !== null ? `${s.mahjong.fastestSec}s` : '-' },
        ],
        coverArt: <MahjongCoverArt />,
      },
      {
        id: 'spider',
        title: 'Spider Solitaire',
        titleFa: 'عنکبوتی (Spider Solitaire)',
        genre: 'Card Game',
        publisher: 'Microsoft Games',
        weiRecommended: '1.0',
        descEn: 'Classic 1, 2, or 4-suit Spider Solitaire with automatic K-to-A sequence collapse.',
        descFa: 'سولیتیر عنکبوتی در سه سطح ۱، ۲ و ۴ خال با جمع‌شدن خودکار سری شاه تا آس.',
        onPlay: () => openSpiderSolitaire(),
        getStatLines: (s) => [
          { label: 'Wins', value: String(s.spider.wins) },
          { label: 'Best Score', value: String(s.spider.bestScore) },
        ],
        coverArt: <SpiderCoverArt />,
      },
      {
        id: 'freecell',
        title: 'FreeCell',
        titleFa: 'فری‌سل (FreeCell)',
        genre: 'Card Game',
        publisher: 'Microsoft Games',
        weiRecommended: '1.0',
        descEn: 'Deterministic Microsoft FreeCell deals #1..32000 including legendary #11982.',
        descFa: 'فری‌سل کلاسیک با شماره‌چین‌های استاندارد مایکروسافت از ۱ تا ۳۲۰۰۰ شامل #11982.',
        onPlay: () => openFreeCell(),
        getStatLines: (s) => [
          { label: 'Wins', value: String(s.freecell.wins) },
          { label: 'Best Moves', value: s.freecell.bestMoves !== null ? String(s.freecell.bestMoves) : '-' },
        ],
        coverArt: <FreeCellCoverArt />,
      },
      {
        id: 'minesweeper',
        title: 'Minesweeper',
        titleFa: 'مین‌روب (Minesweeper)',
        genre: 'Puzzle',
        publisher: 'Microsoft Games',
        weiRecommended: '1.0',
        descEn: 'Classic logical minefield clearing with guaranteed safe first click.',
        descFa: 'بازی کلاسیک مین‌روب با تضمین اولین کلیک امن و رکوردهای ذخیره‌شده.',
        onPlay: () => useWindowManager.getState().open('minesweeper'),
        getStatLines: (s) => [
          { label: 'Beginner Best', value: s.minesweeper.beginner ? `${s.minesweeper.beginner.time}s` : '—' },
          { label: 'Intermediate Best', value: s.minesweeper.intermediate ? `${s.minesweeper.intermediate.time}s` : '—' },
          { label: 'Expert Best', value: s.minesweeper.expert ? `${s.minesweeper.expert.time}s` : '—' },
        ],
        coverArt: <MinesweeperCoverArt />,
      },
      {
        id: 'solitaire',
        title: 'Solitaire',
        titleFa: 'سولیتیر (Solitaire)',
        genre: 'Card Game',
        publisher: 'Microsoft Games',
        weiRecommended: '1.0',
        descEn: 'Klondike solitaire with 6 vintage SVG card backs and bouncing victory cascade.',
        descFa: 'سولیتیر کلاسیک با ۶ طرح پشت کارت نوستالژیک و آبشار پیروزی ۶۰ فریم.',
        onPlay: () => openSolitaire(),
        getStatLines: (s) => [
          { label: 'Wins', value: String(s.solitaire.wins) },
          { label: 'Best Score', value: String(s.solitaire.bestScore) },
          { label: 'Fastest Time', value: s.solitaire.fastestSec !== null ? `${s.solitaire.fastestSec}s` : '—' },
        ],
        coverArt: <SolitaireCoverArt />,
      },
    ],
    [isVista],
  );

  const visibleGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return games;
    return games.filter((g) => `${g.title} ${g.titleFa} ${g.genre}`.toLowerCase().includes(q));
  }, [games, search]);

  const activeGame = games.find((g) => g.id === selectedId) ?? visibleGames[0] ?? games[0];

  if (!open) return null;

  return (
    <div
      data-testid="games-explorer-app"
      dir={isFa ? 'rtl' : 'ltr'}
      onPointerDown={win.bringToFront}
      className="rounded-lg p-[5px] flex flex-col shadow-[0_24px_60px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.75)] border border-white/75 backdrop-blur-xl select-none"
      style={{
        ...win.windowStyle,
        background: isVista
          ? 'linear-gradient(180deg, rgba(16,42,50,0.84) 0%, rgba(8,22,28,0.92) 100%)'
          : 'linear-gradient(180deg, rgba(145,198,245,0.82) 0%, rgba(78,145,212,0.85) 100%)',
        fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif',
      }}
    >
      {/* Window Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-2.5 pb-1.5 flex items-center justify-between text-xs font-medium shrink-0 cursor-move"
      >
          <div className={`flex items-center gap-2 ${isVista ? 'text-white' : 'text-slate-900'}`}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="12" height="12" rx="2.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="6" cy="8" r="1.4" fill="#FFFFFF" />
              <circle cx="10.2" cy="6.6" r="1" fill="#FDE047" />
              <circle cx="10.2" cy="9.4" r="1" fill="#4ADE80" />
            </svg>
            <span className="font-semibold">
              {isFa ? 'مرورگر بازی‌ها (Games Explorer)' : `Games Explorer — ${isVista ? 'Windows Vista' : 'Windows 7'}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Games Explorer"
            className="w-7 h-5 rounded-sm bg-gradient-to-b from-[#E57373] to-[#C62828] hover:brightness-110 text-white border border-white/50 flex items-center justify-center text-xs cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Inner White Explorer Body */}
        <div className="flex-1 min-h-0 flex flex-col bg-white text-slate-900 rounded-[4px] border border-black/35 overflow-hidden">
          {/* Aero Command Bar */}
          <div
            className="h-9 px-3 flex items-center justify-between gap-3 text-[11px] shrink-0"
            style={{
              background: isVista
                ? 'linear-gradient(180deg, #256468 0%, #0F4043 49%, #0A3134 50%, #1F5E62 100%)'
                : 'linear-gradient(180deg, #F5F9FD 0%, #E3EEF9 49%, #D3E4F5 50%, #E1EEFA 100%)',
              color: isVista ? '#FFFFFF' : '#1E395B',
            }}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="games-explorer-play-btn"
                onClick={() => activeGame.onPlay()}
                className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                  isVista
                    ? 'bg-emerald-500/35 hover:bg-emerald-500/55 border border-emerald-200/50 text-white'
                    : 'bg-gradient-to-b from-[#FFFFFF] to-[#D7E9FA] hover:brightness-95 border border-[#7DA2CE] text-[#0F3560]'
                }`}
              >
                {isFa ? `اجرای ${activeGame.title}` : `Play ${activeGame.title}`}
              </button>
              <span className="hidden sm:inline opacity-80">
                {visibleGames.length} {isFa ? 'بازی کلاسیک' : 'Games Installed'}
              </span>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFa ? 'جستجوی بازی...' : 'Search Games'}
              className="w-40 sm:w-48 px-2.5 py-0.5 rounded bg-white text-slate-900 border border-slate-400/70 outline-none text-[11px] select-text"
            />
          </div>

          {/* Box Art Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 bg-gradient-to-b from-[#FFFFFF] to-[#F1F5FB]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              {visibleGames.map((g) => {
                const selected = g.id === activeGame.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    data-testid={`games-box-${g.id}`}
                    onClick={() => setSelectedId(g.id)}
                    onDoubleClick={() => g.onPlay()}
                    className={`group flex flex-col items-center p-2.5 rounded-lg border transition-all text-center cursor-pointer ${
                      selected
                        ? 'bg-sky-500/15 border-sky-500 shadow-[0_6px_18px_rgba(14,165,233,0.25)]'
                        : 'border-transparent hover:bg-sky-500/8 hover:border-sky-300'
                    }`}
                  >
                    {/* Glossy "Games for Windows" DVD Box */}
                    <div className="w-full max-w-[148px] aspect-[3/4] rounded-[5px] overflow-hidden border border-black/35 shadow-[0_8px_20px_rgba(0,0,0,0.28)] flex flex-col bg-slate-900 relative group-hover:-translate-y-0.5 transition-transform">
                      <div className="h-5 bg-gradient-to-b from-[#1E293B] to-[#020617] text-white text-[7.5px] font-bold tracking-[0.14em] uppercase flex items-center justify-center border-b border-white/25 shrink-0">
                        Games for Windows
                      </div>
                      <div className="flex-1 min-h-0 relative">
                        {g.coverArt}
                        {/* Plastic cover gloss sheen */}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/28 via-transparent to-black/15" />
                      </div>
                    </div>
                    <span className="mt-2.5 text-xs font-semibold text-slate-900 leading-tight">
                      {isFa ? g.titleFa : g.title}
                    </span>
                    <span className="text-[10px] text-slate-500">{g.genre}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Authentic Bottom Aero Metadata & Rating Details Pane */}
          <div
            className="shrink-0 px-4 py-3 border-t border-[#99C3D0] flex flex-wrap sm:flex-nowrap items-center gap-4 text-[11px]"
            style={{
              background: isVista
                ? 'linear-gradient(180deg, #DDF0F5 0%, #B7DCE8 100%)'
                : 'linear-gradient(180deg, #F1F5FB 0%, #DCE7F5 100%)',
            }}
          >
            <EsrbEveryoneBadge />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">
                  {isFa ? activeGame.titleFa : activeGame.title}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-sky-700 text-white text-[9.5px] font-bold">
                  WEI {weiScore}
                </span>
                <span className="text-[10px] text-slate-600">
                  {activeGame.publisher}
                </span>
              </div>
              <div className="text-slate-700 truncate">
                {isFa ? activeGame.descFa : activeGame.descEn}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-0.5 pt-0.5 font-mono text-[10.5px] text-slate-800">
                {activeGame.getStatLines(scores).map((st) => (
                  <span key={st.label}>
                    <span className="opacity-70">{st.label}:</span>{' '}
                    <span className="font-bold">{st.value}</span>
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => activeGame.onPlay()}
              className="px-5 py-2 rounded-md bg-gradient-to-b from-[#38BDF8] to-[#0284C7] hover:brightness-105 text-white font-bold text-xs border border-white/60 shadow cursor-pointer shrink-0"
            >
              {isFa ? 'شروع بازی' : 'Play'}
            </button>
          </div>
        </div>
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isVista} />}
    </div>
  );
};
