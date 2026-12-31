/**
 * Phase 5F-2B-Final: Authentic Windows Vista Glass Sidebar vs Win 7 Free-Floating Desktop Gadgets
 * - Persisted in localStorage ('win_sim_gadgets_v2').
 * - Win Vista: Docked translucent dark smoky-glass Windows Sidebar on right edge (below ChronoDock).
 * - Win 7: Free-floating draggable Desktop Gadgets (NO dark sidebar!) + Gadget Gallery modal.
 * - 5 Real Interactive Gadgets:
 *   1. 8-Face Analog Clock (wrench picker + optional custom city/title label)
 *   2. CPU & RAM Dual Analog Meter (live window count + power plan)
 *   3. Weather (privacyLocation-aware, C/F toggle + 3-day mini forecast)
 *   4. Playable 4x4 Picture Puzzle (15-Tile, guaranteed-solvable shuffle, 4 SVG artworks, Hint/Shuffle/Solve)
 *   5. Live VFS Slide Show (real images from Shared VFS + 3 fallback museum slides, Prev/Play-Pause/Next)
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only!
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useVFS, VFS_IDS } from '../kernel/vfs';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { getPowerPerfFactor } from '../system/LiveOsEffectsLayer';
import { useSystemSettings } from '../system/systemSettingsStore';
import { isImageNode, openImageViewer } from '../system/vfsStore';

export const GADGET_GALLERY_OPEN_EVENT = 'wes:open-gadget-gallery';

export function openGadgetGallery(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(GADGET_GALLERY_OPEN_EVENT));
}

export type GadgetId = 'clock' | 'meter' | 'weather' | 'puzzle' | 'slideshow';

export type ClockFaceId =
  | 'obsidian'
  | 'roman'
  | 'glass'
  | 'flower'
  | 'emerald'
  | 'minimal'
  | 'crimson'
  | 'gold';

export type PuzzleArtId = 'bliss' | 'aurora' | 'harmony' | 'numeric';

interface StoredGadgetState {
  active: GadgetId[];
  clockFace: ClockFaceId;
  clockLabel: string;
  tempUnit: 'C' | 'F';
  puzzleArt: PuzzleArtId;
  positions: Partial<Record<GadgetId, { x: number; y: number }>>;
}

const STORAGE_KEY = 'win_sim_gadgets_v2';

const DEFAULT_STATE: StoredGadgetState = {
  active: ['clock', 'meter', 'weather'],
  clockFace: 'obsidian',
  clockLabel: '',
  tempUnit: 'C',
  puzzleArt: 'harmony',
  positions: {},
};

const CLOCK_FACES: Array<{
  id: ClockFaceId;
  name: string;
  bg: string;
  ring: string;
  tick: string;
  hr: string;
  min: string;
  sec: string;
  roman?: boolean;
  floral?: boolean;
}> = [
  { id: 'obsidian', name: 'Classic Obsidian', bg: '#0F172A', ring: '#94A3B8', tick: '#E2E8F0', hr: '#F8FAFC', min: '#BAE6FD', sec: '#EF4444' },
  { id: 'roman', name: 'Roman Ivory', bg: '#FEF9EC', ring: '#78350F', tick: '#292524', hr: '#1C1917', min: '#44403C', sec: '#B91C1C', roman: true },
  { id: 'glass', name: 'Modern Glass', bg: '#0C4A6E', ring: '#7DD3FC', tick: '#E0F2FE', hr: '#FFFFFF', min: '#7DD3FC', sec: '#FACC15' },
  { id: 'flower', name: 'Spring Flower', bg: '#FFF1F2', ring: '#F43F5E', tick: '#9F1239', hr: '#881337', min: '#E11D48', sec: '#16A34A', floral: true },
  { id: 'emerald', name: 'Emerald Glow', bg: '#052E2B', ring: '#2DD4BF', tick: '#99F6E4', hr: '#F0FDFA', min: '#5EEAD4', sec: '#F97316' },
  { id: 'minimal', name: 'Minimal White', bg: '#FFFFFF', ring: '#CBD5E1', tick: '#334155', hr: '#0F172A', min: '#0284C7', sec: '#EF4444' },
  { id: 'crimson', name: 'Chrono Red', bg: '#2A0A0D', ring: '#F87171', tick: '#FECACA', hr: '#FFFFFF', min: '#FCA5A5', sec: '#FDE047' },
  { id: 'gold', name: 'Midnight Gold', bg: '#111827', ring: '#FBBF24', tick: '#FDE68A', hr: '#FBBF24', min: '#FEF3C7', sec: '#38BDF8', roman: true },
];

const WEATHER_DATA = [
  {
    city: 'Redmond',
    cityFa: 'ردموند',
    tempC: 18,
    cond: 'Partly Cloudy',
    condFa: 'نیمه‌ابری',
    kind: 'partly' as const,
    days: [
      { day: 'Thu', dayFa: 'پنج', tempC: 19, kind: 'sun' as const },
      { day: 'Fri', dayFa: 'جمعه', tempC: 15, kind: 'rain' as const },
      { day: 'Sat', dayFa: 'شنبه', tempC: 21, kind: 'sun' as const },
    ],
  },
  {
    city: 'Tehran',
    cityFa: 'تهران',
    tempC: 24,
    cond: 'Clear Skies',
    condFa: 'صاف و آفتابی',
    kind: 'sun' as const,
    days: [
      { day: 'Thu', dayFa: 'پنج', tempC: 25, kind: 'sun' as const },
      { day: 'Fri', dayFa: 'جمعه', tempC: 22, kind: 'partly' as const },
      { day: 'Sat', dayFa: 'شنبه', tempC: 26, kind: 'sun' as const },
    ],
  },
];

const MUSEUM_FALLBACK_SLIDES = [
  { id: 'fb-bliss', title: 'Bliss Hills (XP 2001)', kind: 'bliss' as const },
  { id: 'fb-aurora', title: 'Vista Aurora (2007)', kind: 'aurora' as const },
  { id: 'fb-harmony', title: 'Win 7 Harmony (2009)', kind: 'harmony' as const },
];

const WrenchSvg: React.FC<{ size?: number }> = ({ size = 11 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10.4 2.2a3.5 3.5 0 0 0-3.7 4.8L2.4 11.3a1.5 1.5 0 1 0 2.1 2.1l4.3-4.3a3.5 3.5 0 0 0 4.8-3.7l-2 2-1.8-.4-.4-1.8Z" />
  </svg>
);

const PlusSvg: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3v10M3 8h10" />
  </svg>
);

const PlaySvg: React.FC<{ size?: number }> = ({ size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <polygon points="2.5,1.5 10.5,6 2.5,10.5" />
  </svg>
);

const PauseSvg: React.FC<{ size?: number }> = ({ size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <rect x="2.2" y="1.8" width="2.8" height="8.4" rx="0.5" />
    <rect x="7" y="1.8" width="2.8" height="8.4" rx="0.5" />
  </svg>
);

const ChevronSvg: React.FC<{ dir: 'left' | 'right'; size?: number }> = ({ dir, size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === 'left' ? 'M7.5 2L3.5 6l4 4' : 'M4.5 2l4 4-4 4'} />
  </svg>
);

const WeatherGlyphSvg: React.FC<{ kind: 'sun' | 'partly' | 'rain'; size?: number }> = ({ kind, size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
    {(kind === 'sun' || kind === 'partly') && (
      <g>
        <circle cx={kind === 'sun' ? 16 : 12} cy={kind === 'sun' ? 16 : 13} r="6.5" fill="#FACC15" stroke="#D97706" strokeWidth="1" />
        <path
          d={
            kind === 'sun'
              ? 'M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.2 2.2M22.3 22.3l2.2 2.2M24.5 7.5l-2.2 2.2M9.7 22.3l-2.2 2.2'
              : 'M12 3.5v2.4M3.5 13h2.4M6 7l1.8 1.8M18 7l-1.8 1.8'
          }
          stroke="#FDE047"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    )}
    {kind !== 'sun' && (
      <path
        d="M9 22h14a4.5 4.5 0 0 0 .5-8.95A6.2 6.2 0 0 0 11.7 12a4.3 4.3 0 0 0-2.7 10Z"
        fill="#E2E8F0"
        stroke="#64748B"
        strokeWidth="1.1"
      />
    )}
    {kind === 'rain' && (
      <g stroke="#38BDF8" strokeWidth="2" strokeLinecap="round">
        <line x1="12" y1="24" x2="10.5" y2="28" />
        <line x1="17" y1="24" x2="15.5" y2="28" />
        <line x1="22" y1="24" x2="20.5" y2="28" />
      </g>
    )}
  </svg>
);

const ArtSlideSvg: React.FC<{ kind: 'bliss' | 'aurora' | 'harmony'; className?: string }> = ({ kind, className = 'w-full h-full block' }) => {
  if (kind === 'bliss') {
    return (
      <svg viewBox="0 0 160 160" preserveAspectRatio="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="g-art-bliss-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="65%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
          <linearGradient id="g-art-bliss-hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#84CC16" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>
        <rect width="160" height="160" fill="url(#g-art-bliss-sky)" />
        <ellipse cx="42" cy="36" rx="26" ry="10" fill="#FFFFFF" opacity="0.82" />
        <ellipse cx="112" cy="48" rx="30" ry="11" fill="#FFFFFF" opacity="0.68" />
        <path d="M0 105 Q55 72 110 98 Q140 112 160 95 L160 160 L0 160 Z" fill="url(#g-art-bliss-hill)" />
        <path d="M0 128 Q45 102 105 128 Q138 142 160 120 L160 160 L0 160 Z" fill="#16A34A" opacity="0.82" />
      </svg>
    );
  }
  if (kind === 'aurora') {
    return (
      <svg viewBox="0 0 160 160" preserveAspectRatio="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="g-art-aur-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#041E22" />
            <stop offset="48%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#082F49" />
          </linearGradient>
        </defs>
        <rect width="160" height="160" fill="url(#g-art-aur-bg)" />
        <path d="M-10 120 Q45 25 170 60 L170 95 Q60 65 -10 145 Z" fill="#2DD4BF" opacity="0.38" />
        <path d="M-10 90 Q70 15 170 115 L170 135 Q65 45 -10 115 Z" fill="#A3E635" opacity="0.28" />
        <circle cx="118" cy="42" r="24" fill="#38BDF8" opacity="0.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 160" preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="g-art-h7-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0C4A6E" />
        </linearGradient>
      </defs>
      <rect width="160" height="160" fill="url(#g-art-h7-bg)" />
      <circle cx="80" cy="80" r="54" fill="#7DD3FC" opacity="0.22" />
      <path d="M0 125 Q50 55 115 95 T160 60 L160 160 L0 160 Z" fill="#38BDF8" opacity="0.35" />
      <path d="M40 52 Q68 38 78 58 L74 78 Q56 64 38 76 Z" fill="#EF4444" opacity="0.92" />
      <path d="M84 56 Q102 68 122 52 L118 74 Q100 88 82 76 Z" fill="#22C55E" opacity="0.92" />
      <path d="M36 84 Q56 72 74 84 L70 106 Q52 94 34 108 Z" fill="#3B82F6" opacity="0.95" />
      <path d="M80 84 Q100 96 118 82 L114 104 Q96 116 78 104 Z" fill="#FACC15" opacity="0.95" />
    </svg>
  );
};

let puzzleAudioCtx: AudioContext | null = null;
function playTileClick(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!puzzleAudioCtx) puzzleAudioCtx = new AudioCtor();
    const ctx = puzzleAudioCtx;
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    /* ignore */
  }
}

const SOLVED_BOARD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

function isSolvable15(tiles: number[]): boolean {
  let inversions = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === 0) continue;
    for (let j = i + 1; j < tiles.length; j++) {
      if (tiles[j] !== 0 && tiles[i] > tiles[j]) inversions++;
    }
  }
  const blankRowFromTop = Math.floor(tiles.indexOf(0) / 4);
  const blankRowFromBottom = 4 - blankRowFromTop;
  return (blankRowFromBottom % 2 === 1 && inversions % 2 === 0) || (blankRowFromBottom % 2 === 0 && inversions % 2 === 1);
}

function createSolvableBoard(): number[] {
  const arr = [...SOLVED_BOARD];
  do {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } while (!isSolvable15(arr) || arr.every((v, idx) => v === SOLVED_BOARD[idx]));
  return arr;
}

function isAdjacent(a: number, b: number): boolean {
  const ra = Math.floor(a / 4);
  const ca = a % 4;
  const rb = Math.floor(b / 4);
  const cb = b % 4;
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
}

function loadStored(): StoredGadgetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredGadgetState>;
    const validIds: GadgetId[] = ['clock', 'meter', 'weather', 'puzzle', 'slideshow'];
    const active = Array.isArray(parsed.active)
      ? parsed.active.filter((id): id is GadgetId => validIds.includes(id as GadgetId))
      : DEFAULT_STATE.active;
    return {
      active: active.length > 0 ? active : DEFAULT_STATE.active,
      clockFace: CLOCK_FACES.some((f) => f.id === parsed.clockFace) ? parsed.clockFace! : 'obsidian',
      clockLabel: typeof parsed.clockLabel === 'string' ? parsed.clockLabel.slice(0, 18) : '',
      tempUnit: parsed.tempUnit === 'F' ? 'F' : 'C',
      puzzleArt:
        parsed.puzzleArt === 'bliss' ||
        parsed.puzzleArt === 'aurora' ||
        parsed.puzzleArt === 'harmony' ||
        parsed.puzzleArt === 'numeric'
          ? parsed.puzzleArt
          : 'harmony',
      positions: parsed.positions && typeof parsed.positions === 'object' ? parsed.positions : {},
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveStored(next: StoredGadgetState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

function clampPos(x: number, y: number, w: number, h: number, minTop: number): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const maxX = Math.max(12, vw - w - 16);
  const topBound = Math.max(12, minTop);
  const maxY = Math.max(topBound, vh - 56 - h);
  return {
    x: Math.max(12, Math.min(maxX, Math.round(x))),
    y: Math.max(topBound, Math.min(maxY, Math.round(y))),
  };
}

function getDefaultPos(id: GadgetId, minTop: number): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const t = Math.max(18, minTop);
  switch (id) {
    case 'clock':
      return clampPos(vw - 170, t, 148, 148, t);
    case 'meter':
      return clampPos(vw - 174, t + 158, 156, 114, t);
    case 'weather':
      return clampPos(vw - 174, t + 282, 156, 120, t);
    case 'puzzle':
      return clampPos(vw - 344, t, 156, 198, t);
    case 'slideshow':
      return clampPos(vw - 344, t + 210, 156, 150, t);
  }
}

const GADGET_CATALOG: Array<{ id: GadgetId; titleEn: string; titleFa: string; descEn: string; descFa: string }> = [
  { id: 'clock', titleEn: 'Clock (8 Faces)', titleFa: 'ساعت آنالوگ (۸ طرح)', descEn: 'Analog clock with 8 faces & custom title.', descFa: 'ساعت عقربه‌ای با ۸ صفحه و برچسب دلخواه.' },
  { id: 'meter', titleEn: 'CPU & RAM Meter', titleFa: 'سنجشگر CPU و RAM', descEn: 'Live dual analog dials tracking open apps.', descFa: 'نمایشگر زنده بار پردازنده و حافظه.' },
  { id: 'weather', titleEn: 'Weather', titleFa: 'آب‌وهوا', descEn: 'Privacy-aware forecast with C/F toggle.', descFa: 'پیش‌بینی سه‌روزه متصل به تنظیم حریم خصوصی.' },
  { id: 'puzzle', titleEn: 'Picture Puzzle (15)', titleFa: 'پازل تصویری ۴×۴', descEn: 'Playable 4x4 sliding tile puzzle with Hint.', descFa: 'بازی پازل ۱۵ قطعه‌ای با راهنما و ۴ تصویر.' },
  { id: 'slideshow', titleEn: 'VFS Slide Show', titleFa: 'اسلایدشو تصاویر VFS', descEn: 'Cycles real C:\\Pictures images & museum art.', descFa: 'پخش تصاویر واقعی پوشه Pictures با کنترل کامل.' },
];

export const Win7DesktopGadgets: React.FC<{ dockClearance?: number }> = ({ dockClearance = 0 }) => {
  const era = useSystem((s) => s.era);
  const safeMode = useSystem((s) => s.safeMode);
  const gadgetsVisible = useRealismStore((s) => s.gadgetsVisible);
  const setGadgetsVisible = useRealismStore((s) => s.setGadgetsVisible);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [muted] = useSimSetting<number>('Muted', 0);
  const [, setShowGadgetsReg] = useSimSetting<number>('ShowGadgets', 1);

  const winCount = useWindowManager((s) => s.windows.length);
  const nodes = useVFS((s) => s.nodes);
  const nodeCount = Object.keys(nodes).length;
  const { settings } = useSystemSettings();
  const perfFactor = getPowerPerfFactor(settings.powerPlan, settings.energySaver, settings.gameMode);

  const [state, setState] = useState<StoredGadgetState>(() => loadStored());
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [clockConfigOpen, setClockConfigOpen] = useState(false);
  const [weatherExpanded, setWeatherExpanded] = useState(false);
  const [weatherCityIdx, setWeatherCityIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [cpuJitter, setCpuJitter] = useState(11);

  // Puzzle state
  const [board, setBoard] = useState<number[]>(() => createSolvableBoard());
  const [moves, setMoves] = useState(0);
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const solved = board.every((v, i) => v === SOLVED_BOARD[i]);

  // Slide Show state
  const [slideIdx, setSlideIdx] = useState(0);
  const [slidePlaying, setSlidePlaying] = useState(true);

  const dragStateRef = useRef<{ id: GadgetId; sx: number; sy: number; ox: number; oy: number; w: number; h: number } | null>(null);

  const vfsSlides = useMemo(() => {
    const imgs = Object.values(nodes)
      .filter((n) => n.kind === 'file' && n.parentId !== VFS_IDS.recycle && isImageNode(n) && typeof n.content === 'string' && n.content.startsWith('data:image/'))
      .slice(0, 12);
    if (imgs.length > 0) {
      return imgs.map((n) => ({
        id: n.id,
        title: n.name,
        dataUrl: n.content as string,
        fallbackKind: undefined as undefined,
      }));
    }
    return MUSEUM_FALLBACK_SLIDES.map((f) => ({
      id: f.id,
      title: f.title,
      dataUrl: undefined as undefined,
      fallbackKind: f.kind,
    }));
  }, [nodes]);

  const persist = (updater: (prev: StoredGadgetState) => StoredGadgetState) => {
    setState((prev) => {
      const next = updater(prev);
      saveStored(next);
      return next;
    });
  };

  useEffect(() => {
    const onOpenGallery = () => {
      setGadgetsVisible(true);
      setShowGadgetsReg(1);
      setGalleryOpen(true);
    };
    window.addEventListener(GADGET_GALLERY_OPEN_EVENT, onOpenGallery);
    return () => window.removeEventListener(GADGET_GALLERY_OPEN_EVENT, onOpenGallery);
  }, [setGadgetsVisible, setShowGadgetsReg]);

  useEffect(() => {
    if ((era !== 'vista' && era !== '7') || !gadgetsVisible || safeMode) return;
    const t = window.setInterval(() => {
      setNow(new Date());
      setCpuJitter(5 + Math.round(Math.random() * 14));
    }, 1000);
    return () => window.clearInterval(t);
  }, [era, gadgetsVisible, safeMode]);

  useEffect(() => {
    if (!slidePlaying || (era !== 'vista' && era !== '7') || !gadgetsVisible || safeMode) return;
    if (!state.active.includes('slideshow') || vfsSlides.length <= 1) return;
    const t = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % vfsSlides.length);
    }, 4500);
    return () => window.clearInterval(t);
  }, [slidePlaying, era, gadgetsVisible, safeMode, state.active, vfsSlides.length]);

  useEffect(() => {
    if (!galleryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGalleryOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [galleryOpen]);

  if ((era !== 'vista' && era !== '7') || safeMode) return null;
  if (!gadgetsVisible && !galleryOpen) return null;

  const isVista = era === 'vista';
  const safeTop = Math.max(12, dockClearance);

  const toggleGadget = (id: GadgetId) => {
    persist((prev) => {
      const exists = prev.active.includes(id);
      const nextActive = exists ? prev.active.filter((x) => x !== id) : [...prev.active, id];
      if (nextActive.length === 0) {
        setGadgetsVisible(false);
        setShowGadgetsReg(0);
      } else {
        setGadgetsVisible(true);
        setShowGadgetsReg(1);
      }
      return { ...prev, active: nextActive };
    });
  };

  const resetDefaults = () => {
    saveStored(DEFAULT_STATE);
    setState(DEFAULT_STATE);
    setGadgetsVisible(true);
    setShowGadgetsReg(1);
  };

  const startDrag = (id: GadgetId, w: number, h: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (isVista) return;
    if ((e.target as HTMLElement).closest('button,input,select')) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const cur = state.positions[id] ?? getDefaultPos(id, safeTop);
    dragStateRef.current = { id, sx: e.clientX, sy: e.clientY, ox: cur.x, oy: cur.y, w, h };

    const onMove = (ev: PointerEvent) => {
      if (!dragStateRef.current) return;
      const d = dragStateRef.current;
      const clamped = clampPos(d.ox + (ev.clientX - d.sx), d.oy + (ev.clientY - d.sy), d.w, d.h, safeTop);
      setState((prev) => ({
        ...prev,
        positions: { ...prev.positions, [d.id]: clamped },
      }));
    };
    const onUp = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      try {
        el.releasePointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
      if (dragStateRef.current) {
        const d = dragStateRef.current;
        const clamped = clampPos(d.ox + (ev.clientX - d.sx), d.oy + (ev.clientY - d.sy), d.w, d.h, safeTop);
        persist((prev) => ({ ...prev, positions: { ...prev.positions, [d.id]: clamped } }));
      }
      dragStateRef.current = null;
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
  };

  const face = CLOCK_FACES.find((f) => f.id === state.clockFace) ?? CLOCK_FACES[0];
  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const cpuPct = Math.min(97, Math.max(4, Math.round((8 + winCount * 13 + cpuJitter) * (settings.energySaver ? 0.72 : perfFactor > 1.1 ? 0.92 : 1))));
  const ramPct = Math.min(94, 22 + winCount * 9 + Math.round(nodeCount * 0.5));
  const cpuAngle = -125 + (cpuPct / 100) * 250;
  const ramAngle = -125 + (ramPct / 100) * 250;

  const weather = WEATHER_DATA[weatherCityIdx];
  const fmtTemp = (c: number) => (state.tempUnit === 'F' ? `${Math.round((c * 9) / 5 + 32)}°F` : `${c}°C`);

  const handleTileClick = (idx: number) => {
    const emptyIdx = board.indexOf(0);
    if (!isAdjacent(idx, emptyIdx)) return;
    const next = [...board];
    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
    setBoard(next);
    setMoves((m) => m + 1);
    setHintIdx(null);
    playTileClick(muted === 1);
  };

  const handleHint = () => {
    const emptyIdx = board.indexOf(0);
    const movable = board
      .map((val, idx) => ({ val, idx }))
      .filter((x) => x.val !== 0 && isAdjacent(x.idx, emptyIdx));
    const best = movable.find((x) => x.val - 1 === emptyIdx) ?? movable[0];
    setHintIdx(best ? best.idx : null);
  };

  const activeSlide = vfsSlides[slideIdx % Math.max(1, vfsSlides.length)];

  const renderGadgetBody = (id: GadgetId) => {
    if (id === 'clock') {
      const romanMarks = ['XII', 'III', 'VI', 'IX'];
      return (
        <div className="relative flex flex-col items-center">
          <svg width="132" height="132" viewBox="0 0 136 136" aria-label="Analog Clock Gadget">
            <circle cx="68" cy="68" r="61" fill={face.bg} stroke={face.ring} strokeWidth="3.5" />
            <circle cx="68" cy="68" r="56" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            {face.floral &&
              [0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="68" cy="40" rx="8" ry="15" fill="#FDA4AF" opacity="0.45" transform={`rotate(${deg} 68 68)`} />
              ))}
            {Array.from({ length: 12 }, (_, i) => {
              const ang = (i * 30 * Math.PI) / 180;
              if (face.roman && i % 3 === 0) {
                return (
                  <text
                    key={i}
                    x={68 + Math.sin(ang) * 44}
                    y={68 - Math.cos(ang) * 44 + 4}
                    textAnchor="middle"
                    fill={face.tick}
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="Georgia, serif"
                  >
                    {romanMarks[i / 3]}
                  </text>
                );
              }
              return (
                <line
                  key={i}
                  x1={68 + Math.sin(ang) * 46}
                  y1={68 - Math.cos(ang) * 46}
                  x2={68 + Math.sin(ang) * 53}
                  y2={68 - Math.cos(ang) * 53}
                  stroke={face.tick}
                  strokeWidth={i % 3 === 0 ? 2.4 : 1.2}
                />
              );
            })}
            {state.clockLabel && (
              <text x="68" y="92" textAnchor="middle" fill={face.tick} opacity="0.78" fontSize="8.5" fontWeight="600">
                {state.clockLabel}
              </text>
            )}
            <line x1="68" y1="68" x2="68" y2="38" stroke={face.hr} strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${hr * 30} 68 68)`} />
            <line x1="68" y1="68" x2="68" y2="25" stroke={face.min} strokeWidth="2.3" strokeLinecap="round" transform={`rotate(${min * 6} 68 68)`} />
            <line x1="68" y1="77" x2="68" y2="19" stroke={face.sec} strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${sec * 6} 68 68)`} />
            <circle cx="68" cy="68" r="3.6" fill={face.sec} />
          </svg>
          {clockConfigOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-1.5 w-[156px] p-2 rounded-lg bg-slate-950/92 text-white border border-white/35 shadow-xl space-y-1.5 text-[10px]"
            >
              <div className="flex items-center justify-between font-bold text-sky-300">
                <span>{isFa ? '۸ طرح ساعت' : 'Clock Face (8)'}</span>
                <button type="button" onClick={() => setClockConfigOpen(false)} className="cursor-pointer">×</button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {CLOCK_FACES.map((cf) => (
                  <button
                    key={cf.id}
                    type="button"
                    title={cf.name}
                    onClick={() => persist((p) => ({ ...p, clockFace: cf.id }))}
                    className={`h-6 rounded border cursor-pointer ${state.clockFace === cf.id ? 'border-sky-300 ring-1 ring-sky-300' : 'border-white/25'}`}
                    style={{ background: cf.bg }}
                  >
                    <span className="sr-only">{cf.name}</span>
                    <span className="block w-2 h-2 rounded-full mx-auto" style={{ background: cf.ring }} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={state.clockLabel}
                onChange={(e) => persist((p) => ({ ...p, clockLabel: e.target.value.slice(0, 18) }))}
                placeholder={isFa ? 'برچسب دلخواه...' : 'Custom label...'}
                className="w-full px-1.5 py-0.5 rounded bg-slate-900 border border-white/25 text-white outline-none select-text"
              />
            </div>
          )}
        </div>
      );
    }

    if (id === 'meter') {
      return (
        <div className="p-2 rounded-xl bg-slate-950/78 text-white border border-white/35 backdrop-blur-md">
          <div className="flex items-center justify-around gap-1">
            {[
              { label: 'CPU', pct: cpuPct, ang: cpuAngle, color: '#F97316' },
              { label: 'RAM', pct: ramPct, ang: ramAngle, color: '#10B981' },
            ].map((dial) => (
              <div key={dial.label} className="flex flex-col items-center">
                <svg width="64" height="64" viewBox="0 0 74 74" aria-hidden="true">
                  <circle cx="37" cy="37" r="32" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
                  <path d="M14 54 A28 28 0 1 1 60 54" fill="none" stroke={dial.color} strokeWidth="3" opacity="0.6" />
                  <line x1="37" y1="37" x2="37" y2="13" stroke={dial.color} strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${dial.ang} 37 37)`} />
                  <circle cx="37" cy="37" r="3.4" fill="#F8FAFC" />
                  <text x="37" y="58" textAnchor="middle" fill="#E2E8F0" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                    {dial.pct}%
                  </text>
                </svg>
                <span className="text-[9.5px] font-bold tracking-wider opacity-80">{dial.label}</span>
              </div>
            ))}
          </div>
          <div className="text-[9px] text-center text-sky-200/85 mt-0.5 truncate">
            {settings.powerPlan.toUpperCase()} · {winCount} open app(s)
          </div>
        </div>
      );
    }

    if (id === 'weather') {
      if (!settings.privacyLocation) {
        return (
          <div className="p-2.5 rounded-xl bg-slate-950/78 text-white border border-white/35 text-[10px] space-y-1.5 backdrop-blur-md">
            <div className="font-bold text-amber-300">
              {isFa ? 'دسترسی موقعیت خاموش است' : 'Location Access Paused'}
            </div>
            <div className="text-slate-300 leading-snug">
              {isFa ? 'در کنترل پنل / تنظیمات حریم خصوصی موقعیت را فعال کنید.' : 'Enable Location in Privacy settings for live weather.'}
            </div>
          </div>
        );
      }
      return (
        <div className="p-2.5 rounded-xl bg-gradient-to-b from-sky-900/82 to-slate-950/82 text-white border border-white/35 backdrop-blur-md text-[10.5px]">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <WeatherGlyphSvg kind={weather.kind} size={26} />
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => setWeatherCityIdx((i) => (i + 1) % WEATHER_DATA.length)}
                  className="font-bold truncate block hover:underline cursor-pointer"
                >
                  {isFa ? weather.cityFa : weather.city}
                </button>
                <div className="text-[9.5px] text-sky-200 truncate">{isFa ? weather.condFa : weather.cond}</div>
              </div>
            </div>
            <button
              type="button"
              data-testid="gadget-weather-unit-btn"
              onClick={() => persist((p) => ({ ...p, tempUnit: p.tempUnit === 'C' ? 'F' : 'C' }))}
              className="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer shrink-0"
              title="Toggle C / F"
            >
              {fmtTemp(weather.tempC)}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setWeatherExpanded((v) => !v)}
            className="mt-1.5 w-full text-[9.5px] text-sky-200 hover:text-white border-t border-white/15 pt-1 cursor-pointer"
          >
            {weatherExpanded ? (isFa ? 'بستن پیش‌بینی ۳ روزه' : 'Hide 3-day forecast') : isFa ? 'پیش‌بینی ۳ روزه' : '3-day forecast'}
          </button>
          {weatherExpanded && (
            <div className="mt-1 grid grid-cols-3 gap-1 pt-1 border-t border-white/10">
              {weather.days.map((d) => (
                <div key={d.day} className="flex flex-col items-center bg-white/10 rounded py-1 text-[9px]">
                  <span className="opacity-80">{isFa ? d.dayFa : d.day}</span>
                  <WeatherGlyphSvg kind={d.kind} size={16} />
                  <span className="font-semibold">{fmtTemp(d.tempC)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (id === 'puzzle') {
      const artBg =
        state.puzzleArt === 'bliss'
          ? 'linear-gradient(135deg, #2563EB 0%, #60A5FA 48%, #22C55E 52%, #15803D 100%)'
          : state.puzzleArt === 'aurora'
            ? 'linear-gradient(135deg, #042F2E 0%, #0F766E 45%, #2DD4BF 75%, #0C4A6E 100%)'
            : state.puzzleArt === 'harmony'
              ? 'linear-gradient(135deg, #0284C7 0%, #38BDF8 45%, #1E40AF 100%)'
              : 'linear-gradient(135deg, #334155 0%, #0F172A 100%)';

      return (
        <div
          data-testid="win7-puzzle-gadget"
          className={`p-2 rounded-xl bg-slate-950/82 text-white border backdrop-blur-md text-[10px] space-y-1.5 ${
            solved ? 'border-emerald-300 shadow-[0_0_18px_rgba(52,211,153,0.55)]' : 'border-white/35'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-sky-200">{solved ? 'Solved!' : `Moves: ${moves}`}</span>
            <select
              value={state.puzzleArt}
              onChange={(e) => persist((p) => ({ ...p, puzzleArt: e.target.value as PuzzleArtId }))}
              className="px-1 py-0.5 rounded bg-slate-900 border border-white/25 text-[9px] outline-none"
            >
              <option value="harmony">Harmony</option>
              <option value="aurora">Aurora</option>
              <option value="bliss">Bliss</option>
              <option value="numeric">Numeric</option>
            </select>
          </div>
          <div className="grid grid-cols-4 gap-0.5 p-0.5 rounded bg-black/50 w-[132px] h-[132px] mx-auto">
            {board.map((val, idx) => {
              if (val === 0) return <div key={`empty-${idx}`} className="rounded-[2px] bg-black/35" />;
              const targetRow = Math.floor((val - 1) / 4);
              const targetCol = (val - 1) % 4;
              const isHint = hintIdx === idx;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleTileClick(idx)}
                  className={`rounded-[3px] relative overflow-hidden flex items-center justify-center font-bold text-[10px] cursor-pointer border transition-transform active:scale-95 ${
                    isHint ? 'border-amber-300 ring-1 ring-amber-300' : 'border-white/40'
                  }`}
                  style={{
                    backgroundImage: artBg,
                    backgroundSize: '400% 400%',
                    backgroundPosition: `${(targetCol * 100) / 3}% ${(targetRow * 100) / 3}%`,
                  }}
                >
                  <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">{val}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-1 text-[9px]">
            <button type="button" onClick={handleHint} className="flex-1 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer">
              Hint
            </button>
            <button
              type="button"
              onClick={() => {
                setBoard(createSolvableBoard());
                setMoves(0);
                setHintIdx(null);
              }}
              className="flex-1 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              Shuffle
            </button>
            <button
              type="button"
              onClick={() => {
                setBoard([...SOLVED_BOARD]);
                setHintIdx(null);
              }}
              className="flex-1 py-0.5 rounded bg-emerald-600/75 hover:bg-emerald-500 cursor-pointer"
            >
              Solve
            </button>
          </div>
        </div>
      );
    }

    // 5. Live VFS Slide Show
    return (
      <div
        data-testid="win7-slideshow-gadget"
        className="p-1.5 rounded-xl bg-gradient-to-b from-slate-700/85 to-slate-950/90 text-white border border-white/45 backdrop-blur-md space-y-1"
      >
        <button
          type="button"
          onClick={() => {
            if (activeSlide && activeSlide.dataUrl) {
              openImageViewer(activeSlide.id);
            }
          }}
          className="w-full h-24 rounded-md overflow-hidden border border-white/30 bg-black block cursor-pointer"
          title={activeSlide?.title}
        >
          {activeSlide?.dataUrl ? (
            <img src={activeSlide.dataUrl} alt={activeSlide.title} className="w-full h-full object-cover" />
          ) : (
            <ArtSlideSvg kind={activeSlide?.fallbackKind ?? 'harmony'} />
          )}
        </button>
        <div className="flex items-center justify-between gap-1 text-[9px] px-0.5">
          <span className="truncate flex-1 text-slate-200">{activeSlide?.title}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setSlideIdx((i) => (i - 1 + vfsSlides.length) % vfsSlides.length)}
              className="w-4 h-4 rounded bg-white/15 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            >
              <ChevronSvg dir="left" size={9} />
            </button>
            <button
              type="button"
              aria-label={slidePlaying ? 'Pause slideshow' : 'Play slideshow'}
              onClick={() => setSlidePlaying((p) => !p)}
              className="w-4 h-4 rounded bg-white/15 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            >
              {slidePlaying ? <PauseSvg size={8} /> : <PlaySvg size={8} />}
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setSlideIdx((i) => (i + 1) % vfsSlides.length)}
              className="w-4 h-4 rounded bg-white/15 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            >
              <ChevronSvg dir="right" size={9} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {gadgetsVisible && isVista && (
        <aside
          data-testid="vista-sidebar"
          className="fixed right-0 w-[172px] flex flex-col gap-2 px-2 py-2 border-l border-white/25 overflow-y-auto overflow-x-hidden select-none"
          style={{
            top: Math.max(8, dockClearance),
            bottom: ERA_CONFIG.vista.taskbar.height + 2,
            zIndex: Z_LAYERS.gadgets,
            background: 'linear-gradient(180deg, rgba(12, 22, 28, 0.72) 0%, rgba(4, 10, 14, 0.80) 100%)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <div className="flex items-center justify-between px-1 pb-1 border-b border-white/20 shrink-0">
            <button
              type="button"
              data-testid="vista-add-gadgets-btn"
              onClick={() => setGalleryOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white text-[10px] font-semibold cursor-pointer border border-white/30"
            >
              <PlusSvg size={10} />
              <span>{isFa ? 'افزودن گجت' : 'Add Gadgets'}</span>
            </button>
            <button
              type="button"
              title={isFa ? 'مخفی کردن نوار' : 'Hide Sidebar'}
              onClick={() => {
                setGadgetsVisible(false);
                setShowGadgetsReg(0);
              }}
              className="w-4 h-4 rounded text-white/80 hover:text-white hover:bg-white/15 text-xs flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
          </div>
          {state.active.map((id) => (
            <div key={id} className="relative group shrink-0">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1 right-0 flex items-center gap-1 z-10">
                {id === 'clock' && (
                  <button
                    type="button"
                    aria-label="Clock options"
                    onClick={() => setClockConfigOpen((v) => !v)}
                    className="w-5 h-5 rounded-full bg-slate-900/90 text-sky-300 border border-white/45 flex items-center justify-center cursor-pointer"
                  >
                    <WrenchSvg size={10} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Remove gadget"
                  onClick={() => toggleGadget(id)}
                  className="w-5 h-5 rounded-full bg-slate-900/90 text-white text-xs border border-white/45 flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              </div>
              {renderGadgetBody(id)}
            </div>
          ))}
        </aside>
      )}

      {gadgetsVisible && !isVista && (
        <div data-testid="era-desktop-gadgets">
          {state.active.map((id) => {
            const w = 156;
            const h = id === 'puzzle' ? 198 : id === 'slideshow' ? 150 : 148;
            const pos = clampPos(
              (state.positions[id] ?? getDefaultPos(id, safeTop)).x,
              (state.positions[id] ?? getDefaultPos(id, safeTop)).y,
              w,
              h,
              safeTop,
            );
            return (
              <div
                key={id}
                data-testid={id === 'clock' ? 'win7-clock-gadget' : id === 'meter' ? 'win7-cpu-gadget' : `win7-gadget-${id}`}
                onPointerDown={startDrag(id, w, h)}
                className="fixed cursor-grab active:cursor-grabbing group select-none"
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: w,
                  zIndex: Z_LAYERS.gadgets,
                  filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.42))',
                }}
              >
                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 right-0 flex items-center gap-1 z-10">
                  {id === 'clock' && (
                    <button
                      type="button"
                      data-testid="clock-wrench-btn"
                      aria-label="Clock options"
                      onClick={() => setClockConfigOpen((v) => !v)}
                      className="w-5 h-5 rounded-full bg-slate-900/90 text-sky-300 border border-white/45 flex items-center justify-center cursor-pointer"
                    >
                      <WrenchSvg size={10} />
                    </button>
                  )}
                  <button
                    type="button"
                    title={isFa ? 'گالری گجت‌ها' : 'Add Gadgets'}
                    onClick={() => setGalleryOpen(true)}
                    className="w-5 h-5 rounded-full bg-slate-900/90 text-emerald-300 border border-white/45 flex items-center justify-center cursor-pointer"
                  >
                    <PlusSvg size={9} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove gadget"
                    onClick={() => toggleGadget(id)}
                    className="w-5 h-5 rounded-full bg-slate-900/90 text-white text-xs border border-white/45 flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
                {renderGadgetBody(id)}
              </div>
            );
          })}
        </div>
      )}

      {/* Translucent Aero Glass Gadget Gallery Modal */}
      {galleryOpen && (
        <div
          data-testid="gadget-gallery-modal"
          className="fixed inset-0 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4 select-none"
          style={{ zIndex: Z_LAYERS.dock + 55 }}
          onPointerDown={() => setGalleryOpen(false)}
        >
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-[540px] max-w-[95vw] rounded-xl overflow-hidden border border-white/65 shadow-2xl text-xs"
            style={{
              background: isVista
                ? 'linear-gradient(180deg, rgba(16, 36, 44, 0.94) 0%, rgba(8, 18, 24, 0.96) 100%)'
                : 'linear-gradient(180deg, rgba(224, 242, 254, 0.94) 0%, rgba(186, 230, 253, 0.92) 100%)',
              color: isVista ? '#F8FAFC' : '#0F172A',
              backdropFilter: 'blur(16px)',
            }}
          >
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/25 font-bold text-sm">
              <span>{isFa ? 'گالری گجت‌های دسکتاپ' : isVista ? 'Windows Sidebar — Gadget Gallery' : 'Desktop Gadget Gallery'}</span>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setGalleryOpen(false)}
                className="w-6 h-5 rounded bg-rose-600/85 hover:bg-rose-500 text-white text-xs cursor-pointer flex items-center justify-center"
              >
                ×
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[68vh] overflow-y-auto">
              {GADGET_CATALOG.map((item) => {
                const active = state.active.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                      isVista ? 'bg-white/10 border-white/20' : 'bg-white/80 border-sky-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-[12.5px]">{isFa ? item.titleFa : item.titleEn}</div>
                      <div className={`text-[10.5px] mt-0.5 leading-snug ${isVista ? 'text-slate-300' : 'text-slate-600'}`}>
                        {isFa ? item.descFa : item.descEn}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`gallery-toggle-${item.id}`}
                      onClick={() => toggleGadget(item.id)}
                      className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                        active
                          ? 'bg-rose-600/85 hover:bg-rose-500 text-white'
                          : isVista
                            ? 'bg-teal-600 hover:bg-teal-500 text-white'
                            : 'bg-sky-600 hover:bg-sky-500 text-white'
                      }`}
                    >
                      {active
                        ? isFa ? 'حذف' : 'Remove'
                        : isFa ? (isVista ? 'افزودن به Sidebar' : 'افزودن به دسکتاپ') : isVista ? 'Add to Sidebar' : 'Add to Desktop'}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-2.5 border-t border-white/25 flex items-center justify-between">
              <button
                type="button"
                onClick={resetDefaults}
                className={`px-3 py-1 rounded border cursor-pointer ${
                  isVista ? 'border-white/30 bg-white/10 hover:bg-white/20' : 'border-sky-400 bg-white hover:bg-sky-50'
                }`}
              >
                {isFa ? 'بازنشانی چیدمان پیش‌فرض' : 'Reset Default Layout'}
              </button>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="px-4 py-1 rounded bg-sky-600 text-white font-semibold cursor-pointer hover:bg-sky-500"
              >
                {isFa ? 'بستن' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
