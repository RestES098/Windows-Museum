/**
 * Phase 5D-2: Ground-Up 9-Era Klondike Solitaire (`sol.exe`)
 * - Full authentic Klondike rules: Draw 1 / Draw 3 (fanned waste), Standard / Vegas scoring,
 *   multi-step Undo (Ctrl+Z), Hint glow, Double-Click to Foundation, smart Auto-Complete,
 *   BOTH Drag-and-Drop (single card & sub-stack) AND Click-to-Select / Click-to-Place.
 * - 6 custom inline-SVG classic Card Backs: 1990 Castle, Beach Palm, Retro Robot,
 *   Classic Roses, Blue Shell, Win 11 Fluent Bloom.
 * - 3 era table felt skins (Classic #008000 -> Vista/7 emerald radial -> Win 10/11 Fluent).
 * - Legendary 60fps HTML5 Canvas Bouncing Victory Card Cascade with persistent trails
 *   (`Game -> Demo Victory Cascade` or automatic on win!). Clean RAF cancellation.
 * - Zero Unicode emojis — all card suits & backs are bespoke inline SVGs / Canvas paths.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppSpecificIcon } from '../../components/AppSpecificIcons';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import {
  playArcadeSfx,
  recordFreeCellWin,
  recordSolitaireWin,
  recordSpiderWin,
  useArcadeScores,
} from '../../system/arcadeScoresStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';

export type CardSuiteMode = 'klondike' | 'spider' | 'freecell';
export const SOLITAIRE_OPEN_EVENT = 'wes:open-solitaire';

export function openSolitaire(mode: CardSuiteMode = 'klondike'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<{ mode?: CardSuiteMode }>(SOLITAIRE_OPEN_EVENT, { detail: { mode } }));
}

export function openSpiderSolitaire(): void {
  openSolitaire('spider');
}

export function openFreeCell(): void {
  openSolitaire('freecell');
}

type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
type CardBackId = 'castle' | 'beach' | 'robot' | 'roses' | 'shell' | 'bloom';
type ScoringMode = 'standard' | 'vegas';

interface Card {
  id: string;
  suit: Suit;
  rank: number; // 1 (A) .. 13 (K)
  faceUp: boolean;
}

interface GameState {
  stock: Card[];
  waste: Card[];
  foundations: [Card[], Card[], Card[], Card[]];
  tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]];
  score: number;
  moves: number;
}

type Selection =
  | { source: 'waste' }
  | { source: 'foundation'; pileIdx: number }
  | { source: 'tableau'; colIdx: number; cardIdx: number };

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const isRed = (suit: Suit) => suit === 'hearts' || suit === 'diamonds';

const CARD_BACK_META: Array<{ id: CardBackId; labelEn: string; labelFa: string }> = [
  { id: 'castle', labelEn: '1990 Castle', labelFa: 'قلعه کلاسیک ۱۹۹۰' },
  { id: 'beach', labelEn: 'Beach Palm', labelFa: 'ساحل و نخل' },
  { id: 'robot', labelEn: 'Retro Robot', labelFa: 'ربات ۱۶بیتی' },
  { id: 'roses', labelEn: 'Classic Roses', labelFa: 'رزهای کلاسیک' },
  { id: 'shell', labelEn: 'Blue Shell', labelFa: 'صدف آبی' },
  { id: 'bloom', labelEn: 'Win 11 Bloom', labelFa: 'بلوم ویندوز ۱۱' },
];

function dealNewGame(scoring: ScoringMode): GameState {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank, faceUp: false });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]] = [
    [], [], [], [], [], [], [],
  ];
  let idx = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = { ...deck[idx++], faceUp: row === col };
      tableau[col].push(card);
    }
  }
  const stock = deck.slice(idx).map((c) => ({ ...c, faceUp: false }));
  return {
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    score: scoring === 'vegas' ? -52 : 0,
    moves: 0,
  };
}

function cloneState(s: GameState): GameState {
  return {
    stock: s.stock.map((c) => ({ ...c })),
    waste: s.waste.map((c) => ({ ...c })),
    foundations: s.foundations.map((p) => p.map((c) => ({ ...c }))) as GameState['foundations'],
    tableau: s.tableau.map((col) => col.map((c) => ({ ...c }))) as GameState['tableau'],
    score: s.score,
    moves: s.moves,
  };
}

function canPlaceOnFoundation(card: Card, pile: Card[]): boolean {
  if (pile.length === 0) return card.rank === 1;
  const top = pile[pile.length - 1];
  return top.suit === card.suit && card.rank === top.rank + 1;
}

function canPlaceOnTableau(card: Card, col: Card[]): boolean {
  if (col.length === 0) return card.rank === 13;
  const top = col[col.length - 1];
  return top.faceUp && isRed(top.suit) !== isRed(card.suit) && card.rank === top.rank - 1;
}

const SuitSvg: React.FC<{ suit: Suit; size?: number }> = ({ suit, size = 14 }) => {
  const fill = isRed(suit) ? '#DC2626' : '#111827';
  if (suit === 'hearts') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 17.2C8.6 15.8 2.8 11.4 2.8 6.9a3.9 3.9 0 0 1 7.2-2.1 3.9 3.9 0 0 1 7.2 2.1c0 4.5-5.8 8.9-7.2 10.3Z" fill={fill} />
      </svg>
    );
  }
  if (suit === 'diamonds') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
        <polygon points="10,2 17,10 10,18 3,10" fill={fill} />
      </svg>
    );
  }
  if (suit === 'clubs') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="6.2" r="3.4" fill={fill} />
        <circle cx="6.2" cy="10.8" r="3.2" fill={fill} />
        <circle cx="13.8" cy="10.8" r="3.2" fill={fill} />
        <path d="M8.6 12.2L7.4 17.4h5.2l-1.2-5.2Z" fill={fill} />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.4C8.4 4.2 3.1 8.3 3.1 11.9a3.6 3.6 0 0 0 5.7 2.9L7.6 17.8h4.8l-1.2-3a3.6 3.6 0 0 0 5.7-2.9c0-3.6-5.3-7.7-6.9-9.5Z" fill={fill} />
    </svg>
  );
};

// Illustrated Royal Court inline-SVG artwork for J, Q, K cards
const CourtCardArt: React.FC<{ suit: Suit; rank: 11 | 12 | 13 }> = ({ suit, rank }) => {
  const red = isRed(suit);
  const primary = red ? '#B91C1C' : '#1E3A8A';
  const secondary = red ? '#F59E0B' : '#0284C7';
  const accent = '#FACC15';
  const dark = '#0F172A';
  return (
    <svg viewBox="0 0 48 62" className="w-full h-full block" aria-hidden="true">
      <rect x="1" y="1" width="46" height="60" rx="2.5" fill="#FFFDF5" stroke={accent} strokeWidth="1.4" />
      <rect x="3" y="3" width="42" height="56" rx="1.5" fill="none" stroke={primary} strokeWidth="0.9" />
      {/* Symmetric divider band */}
      <line x1="3" y1="31" x2="45" y2="31" stroke={accent} strokeWidth="1" />
      {/* Top royal bust */}
      <g>
        <path d="M12 31V21c0-3 4-5 12-5s12 2 12 5v10Z" fill={primary} stroke={dark} strokeWidth="0.8" />
        <path d="M19 31l5-9 5 9Z" fill={secondary} />
        <circle cx="24" cy="14" r="5" fill="#FDE68A" stroke={dark} strokeWidth="0.8" />
        <circle cx="22.3" cy="13.5" r="0.7" fill={dark} />
        <circle cx="25.7" cy="13.5" r="0.7" fill={dark} />
        {rank === 13 && (
          <>
            <polygon points="18,10.5 19.5,5.5 22,8.5 24,4.5 26,8.5 28.5,5.5 30,10.5" fill={accent} stroke="#92400E" strokeWidth="0.7" />
            <line x1="10" y1="29" x2="10" y2="9" stroke={accent} strokeWidth="1.5" />
            <circle cx="10" cy="8" r="1.8" fill={secondary} />
          </>
        )}
        {rank === 12 && (
          <>
            <polygon points="19,10.5 21,6.5 24,9 27,6.5 29,10.5" fill={accent} stroke="#92400E" strokeWidth="0.7" />
            <circle cx="37" cy="18" r="3" fill={red ? '#F43F5E' : '#38BDF8'} stroke="#14532D" strokeWidth="0.8" />
            <line x1="37" y1="21" x2="37" y2="30" stroke="#15803D" strokeWidth="1.3" />
          </>
        )}
        {rank === 11 && (
          <>
            <path d="M17.5 11.5c1-4 12-4 13 0Z" fill={secondary} stroke={dark} strokeWidth="0.7" />
            <path d="M29 10c4-3 7-2 8 1" fill="none" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="11" y1="30" x2="11" y2="11" stroke="#475569" strokeWidth="1.3" />
            <polygon points="9,12 11,7 13,12" fill="#CBD5E1" stroke="#334155" strokeWidth="0.6" />
          </>
        )}
      </g>
      {/* Mirrored bottom royal bust */}
      <g transform="rotate(180 24 31)">
        <path d="M12 31V21c0-3 4-5 12-5s12 2 12 5v10Z" fill={primary} stroke={dark} strokeWidth="0.8" />
        <path d="M19 31l5-9 5 9Z" fill={secondary} />
        <circle cx="24" cy="14" r="5" fill="#FDE68A" stroke={dark} strokeWidth="0.8" />
        {rank === 13 && (
          <polygon points="18,10.5 19.5,5.5 22,8.5 24,4.5 26,8.5 28.5,5.5 30,10.5" fill={accent} stroke="#92400E" strokeWidth="0.7" />
        )}
        {rank === 12 && (
          <polygon points="19,10.5 21,6.5 24,9 27,6.5 29,10.5" fill={accent} stroke="#92400E" strokeWidth="0.7" />
        )}
        {rank === 11 && (
          <path d="M17.5 11.5c1-4 12-4 13 0Z" fill={secondary} stroke={dark} strokeWidth="0.7" />
        )}
      </g>
    </svg>
  );
};

// Ornate centerpiece Ace of Spades
const AceOfSpadesArt: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="17" fill="none" stroke="#B45309" strokeWidth="1" strokeDasharray="2.5 2" opacity="0.65" />
    <path d="M20 4.5C16.2 9.5 7 16.5 7 23.2a6.4 6.4 0 0 0 10.6 4.8L15.4 34h9.2l-2.2-6a6.4 6.4 0 0 0 10.6-4.8C33 16.5 23.8 9.5 20 4.5Z" fill="#0F172A" stroke="#F59E0B" strokeWidth="1" />
    <path d="M20 11c-2.5 3.6-5.2 6.8-5.2 9.6a2.8 2.8 0 0 0 4.8 2" fill="none" stroke="#FDE68A" strokeWidth="0.9" opacity="0.75" />
  </svg>
);

// Authentic geometric pip positions for ranks 2..10
const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  2: [[50, 22], [50, 78]],
  3: [[50, 18], [50, 50], [50, 82]],
  4: [[28, 22], [72, 22], [28, 78], [72, 78]],
  5: [[28, 22], [72, 22], [50, 50], [28, 78], [72, 78]],
  6: [[28, 18], [72, 18], [28, 50], [72, 50], [28, 82], [72, 82]],
  7: [[28, 18], [72, 18], [50, 34], [28, 52], [72, 52], [28, 82], [72, 82]],
  8: [[28, 16], [72, 16], [50, 32], [28, 50], [72, 50], [50, 68], [28, 84], [72, 84]],
  9: [[26, 15], [74, 15], [26, 38], [74, 38], [50, 50], [26, 62], [74, 62], [26, 85], [74, 85]],
  10: [[26, 14], [74, 14], [50, 27], [26, 38], [74, 38], [26, 62], [74, 62], [50, 73], [26, 86], [74, 86]],
};

export const CardBackArt: React.FC<{ backId: CardBackId }> = ({ backId }) => {
  if (backId === 'castle') {
    return (
      <svg viewBox="0 0 60 84" className="w-full h-full rounded-[4px]" aria-hidden="true">
        <rect width="60" height="84" fill="#172554" />
        <rect x="3" y="3" width="54" height="78" fill="#1E1B4B" stroke="#E2E8F0" strokeWidth="1.2" />
        <circle cx="44" cy="18" r="8" fill="#FEF08A" />
        <path d="M14 78V42h6v-8h5v8h5v-14h6v14h5v-8h5v44Z" fill="#0F172A" stroke="#64748B" strokeWidth="0.9" />
        <rect x="28" y="42" width="4" height="6" fill="#FDE047" />
        <rect x="22" y="54" width="4" height="6" fill="#FDE047" />
        <rect x="34" y="54" width="4" height="6" fill="#FDE047" />
      </svg>
    );
  }
  if (backId === 'beach') {
    return (
      <svg viewBox="0 0 60 84" className="w-full h-full rounded-[4px]" aria-hidden="true">
        <rect width="60" height="84" fill="#0EA5E9" />
        <rect x="3" y="3" width="54" height="78" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.2" />
        <circle cx="42" cy="20" r="10" fill="#FACC15" />
        <path d="M3 58h54v23H3Z" fill="#0284C7" />
        <path d="M3 66q20-8 54 4v11H3Z" fill="#FDE68A" />
        <path d="M22 68q4-22 10-34" stroke="#78350F" strokeWidth="3" fill="none" />
        <path d="M32 34c-8-4-14 0-16 6m16-6c6-8 14-6 18-1m-18 1c-2-10 4-15 10-16m-10 16c-10-1-16 5-17 11" stroke="#15803D" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (backId === 'robot') {
    return (
      <svg viewBox="0 0 60 84" className="w-full h-full rounded-[4px]" aria-hidden="true">
        <rect width="60" height="84" fill="#334155" />
        <rect x="3" y="3" width="54" height="78" fill="#475569" stroke="#CBD5E1" strokeWidth="1.2" />
        <line x1="30" y1="13" x2="30" y2="23" stroke="#38BDF8" strokeWidth="2.5" />
        <circle cx="30" cy="12" r="3.5" fill="#EF4444" />
        <rect x="16" y="23" width="28" height="20" rx="3" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="24" cy="32" r="3.5" fill="#FACC15" />
        <circle cx="36" cy="32" r="3.5" fill="#FACC15" />
        <rect x="22" y="38" width="16" height="2.5" fill="#0F172A" />
        <rect x="14" y="46" width="32" height="26" rx="2" fill="#64748B" stroke="#0F172A" strokeWidth="1.5" />
        <rect x="20" y="52" width="20" height="10" fill="#0EA5E9" />
      </svg>
    );
  }
  if (backId === 'roses') {
    return (
      <svg viewBox="0 0 60 84" className="w-full h-full rounded-[4px]" aria-hidden="true">
        <rect width="60" height="84" fill="#7F1D1D" />
        <rect x="3" y="3" width="54" height="78" fill="#991B1B" stroke="#FECACA" strokeWidth="1.2" />
        {[20, 40].map((x) =>
          [22, 42, 62].map((y) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="7" fill="#14532D" />
              <circle cx={x} cy={y} r="4.5" fill="#F43F5E" />
              <circle cx={x} cy={y} r="2" fill="#FFE4E6" />
            </g>
          )),
        )}
      </svg>
    );
  }
  if (backId === 'bloom') {
    return (
      <svg viewBox="0 0 60 84" className="w-full h-full rounded-[4px]" aria-hidden="true">
        <rect width="60" height="84" fill="#0F172A" />
        <rect x="3" y="3" width="54" height="78" fill="#1E3A8A" stroke="#93C5FD" strokeWidth="1.2" />
        <circle cx="30" cy="42" r="20" fill="#2563EB" opacity="0.65" />
        <path d="M12 48c8-18 28-20 36-4-6 18-26 20-36 4Z" fill="#38BDF8" opacity="0.85" />
        <path d="M18 32c8-10 22-8 24 8-8 10-20 8-24-8Z" fill="#93C5FD" opacity="0.75" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 60 84" className="w-full h-full rounded-[4px]" aria-hidden="true">
      <rect width="60" height="84" fill="#1E40AF" />
      <rect x="3" y="3" width="54" height="78" fill="#1D4ED8" stroke="#DBEAFE" strokeWidth="1.2" />
      <path d="M30 14c12 10 18 28 0 56-18-28-12-46 0-56Z" fill="none" stroke="#93C5FD" strokeWidth="2" />
      <circle cx="30" cy="42" r="8" fill="#BFDBFE" opacity="0.65" />
    </svg>
  );
};

interface FlyingCard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  suit: Suit;
  rank: number;
}

const VictoryCascadeOverlay: React.FC<{
  onDismiss: () => void;
  isFa: boolean;
}> = ({ onDismiss, isFa }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      canvas.width = parent ? Math.max(320, parent.clientWidth) : 680;
      canvas.height = parent ? Math.max(280, parent.clientHeight) : 440;
    };
    resize();

    const deck: Array<{ suit: Suit; rank: number; col: number }> = [];
    for (let rank = 13; rank >= 1; rank--) {
      for (let s = 0; s < 4; s++) {
        deck.push({ suit: SUITS[s], rank, col: s });
      }
    }
    let nextLaunch = 0;
    let launchCooldown = 0;
    const active: FlyingCard[] = [];
    let rafId = 0;

    const drawCardStamp = (c: FlyingCard) => {
      const w = 62;
      const h = 88;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.2;
      ctx.fillRect(c.x, c.y, w, h);
      ctx.strokeRect(c.x, c.y, w, h);
      const col = isRed(c.suit) ? '#DC2626' : '#111827';
      ctx.fillStyle = col;
      ctx.font = 'bold 14px Tahoma, sans-serif';
      const label = RANK_LABELS[c.rank];
      ctx.fillText(label, c.x + 6, c.y + 17);
      // Small suit emblem
      ctx.beginPath();
      const sx = c.x + w - 12;
      const sy = c.y + 12;
      if (c.suit === 'diamonds') {
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(sx + 5, sy);
        ctx.lineTo(sx, sy + 6);
        ctx.lineTo(sx - 5, sy);
        ctx.closePath();
      } else if (c.suit === 'hearts') {
        ctx.arc(sx - 2.5, sy - 1.5, 3, Math.PI, 0);
        ctx.arc(sx + 2.5, sy - 1.5, 3, Math.PI, 0);
        ctx.lineTo(sx, sy + 6);
        ctx.closePath();
      } else if (c.suit === 'clubs') {
        ctx.arc(sx, sy - 3, 2.8, 0, Math.PI * 2);
        ctx.arc(sx - 3, sy + 1, 2.8, 0, Math.PI * 2);
        ctx.arc(sx + 3, sy + 1, 2.8, 0, Math.PI * 2);
      } else {
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(sx + 5, sy + 2);
        ctx.lineTo(sx - 5, sy + 2);
        ctx.closePath();
      }
      ctx.fill();
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, c.x + w / 2, c.y + 56);
      ctx.textAlign = 'left';
    };

    const tick = () => {
      if (nextLaunch < deck.length) {
        if (launchCooldown <= 0) {
          const item = deck[nextLaunch++];
          const startX = Math.max(20, canvas.width - 310 + item.col * 72);
          active.push({
            x: startX,
            y: 22,
            vx: (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 3.0),
            vy: -3.2 + Math.random() * 2.2,
            suit: item.suit,
            rank: item.rank,
          });
          launchCooldown = 14;
        } else {
          launchCooldown--;
        }
      }

      for (let i = active.length - 1; i >= 0; i--) {
        const c = active[i];
        c.vy += 0.52;
        c.x += c.vx;
        c.y += c.vy;
        if (c.y + 88 >= canvas.height) {
          c.y = canvas.height - 88;
          c.vy = -Math.abs(c.vy) * 0.82;
          playArcadeSfx('card-bounce');
        }
        drawCardStamp(c);
        if (c.x < -80 || c.x > canvas.width + 80) {
          active.splice(i, 1);
        }
      }

      if (nextLaunch < deck.length || active.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDismiss]);

  return (
    <div
      data-testid="solitaire-cascade-overlay"
      onClick={onDismiss}
      className="absolute inset-0 z-30 cursor-pointer"
      title={isFa ? 'برای توقف و بازی جدید کلیک کنید' : 'Click to dismiss and start a new deal'}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/75 text-white text-[11px] font-semibold shadow-lg pointer-events-none">
        {isFa ? 'پیروزی! برای بستن آبشار کلیک کنید' : 'Victory Cascade! Click or press Esc to continue'}
      </div>
    </div>
  );
};

export const SolitaireGameSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const scores = useArcadeScores();

  const [drawCount, setDrawCount] = useState<1 | 3>(1);
  const [scoringMode, setScoringMode] = useState<ScoringMode>('standard');
  const [cardBack, setCardBack] = useState<CardBackId>('castle');
  const [game, setGame] = useState<GameState>(() => dealNewGame('standard'));
  const [undoStack, setUndoStack] = useState<GameState[]>([]);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [hintPair, setHintPair] = useState<{ from: string; to: string } | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [cascadeOpen, setCascadeOpen] = useState(false);
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const wonRecordedRef = useRef(false);

  const isClassic = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isModernDark = !isClassic && !isAero && darkMode === 1;

  const isWon = useMemo(
    () => game.foundations.reduce((sum, p) => sum + p.length, 0) === 52,
    [game.foundations],
  );

  const canAutoComplete = useMemo(() => {
    if (isWon || game.stock.length > 0 || game.waste.length > 0) return false;
    return game.tableau.every((col) => col.every((c) => c.faceUp));
  }, [game.stock.length, game.tableau, game.waste.length, isWon]);

  useEffect(() => {
    if (isWon) {
      setAutoRunning(false);
      if (!wonRecordedRef.current) {
        wonRecordedRef.current = true;
        playArcadeSfx('win');
        recordSolitaireWin(Math.max(0, game.score), Math.max(1, seconds));
        setCascadeOpen(true);
      }
      return;
    }
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isWon, game.score, seconds]);

  const startNewDeal = useCallback(
    (nextScoring?: ScoringMode) => {
      const mode = nextScoring ?? scoringMode;
      setScoringMode(mode);
      setGame(dealNewGame(mode));
      setUndoStack([]);
      setSelected(null);
      setHintPair(null);
      setSeconds(0);
      setCascadeOpen(false);
      setAutoRunning(false);
      wonRecordedRef.current = false;
      setMenuOpen(false);
    },
    [scoringMode],
  );

  const pushUndoAndCommit = useCallback((updater: (prev: GameState) => GameState | null) => {
    setGame((prev) => {
      const snapshot = cloneState(prev);
      const next = updater(cloneState(prev));
      if (!next) return prev;
      setUndoStack((st) => [...st.slice(-40), snapshot]);
      return next;
    });
    setHintPair(null);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((st) => {
      if (st.length === 0) return st;
      const last = st[st.length - 1];
      setGame(last);
      setSelected(null);
      setHintPair(null);
      return st.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo]);

  const handleDrawStock = () => {
    setSelected(null);
    pushUndoAndCommit((next) => {
      if (next.stock.length === 0) {
        if (next.waste.length === 0) return null;
        next.stock = next.waste.reverse().map((c) => ({ ...c, faceUp: false }));
        next.waste = [];
        if (scoringMode === 'standard') {
          next.score = Math.max(0, next.score - (drawCount === 1 ? 100 : 20));
        }
        next.moves++;
        playArcadeSfx('card-flip');
        return next;
      }
      const n = Math.min(drawCount, next.stock.length);
      for (let i = 0; i < n; i++) {
        const card = next.stock.pop();
        if (card) {
          card.faceUp = true;
          next.waste.push(card);
        }
      }
      next.moves++;
      playArcadeSfx('card-flip');
      return next;
    });
  };

  const tryMoveSelectionToFoundation = useCallback(
    (sel: Selection, targetPileIdx?: number): boolean => {
      let moved = false;
      pushUndoAndCommit((next) => {
        let card: Card | undefined;
        if (sel.source === 'waste') card = next.waste[next.waste.length - 1];
        else if (sel.source === 'tableau') {
          const col = next.tableau[sel.colIdx];
          if (sel.cardIdx !== col.length - 1) return null;
          card = col[col.length - 1];
        } else return null;
        if (!card) return null;

        const pileIndices = targetPileIdx !== undefined ? [targetPileIdx] : [0, 1, 2, 3];
        const dest = pileIndices.find((pi) => canPlaceOnFoundation(card!, next.foundations[pi]));
        if (dest === undefined) return null;

        if (sel.source === 'waste') next.waste.pop();
        else {
          const col = next.tableau[sel.colIdx];
          col.pop();
          const newTop = col[col.length - 1];
          if (newTop && !newTop.faceUp) {
            newTop.faceUp = true;
            if (scoringMode === 'standard') next.score += 5;
          }
        }
        next.foundations[dest].push(card);
        next.score += scoringMode === 'vegas' ? 5 : 10;
        next.moves++;
        moved = true;
        playArcadeSfx('card-flip');
        return next;
      });
      if (moved) setSelected(null);
      return moved;
    },
    [pushUndoAndCommit, scoringMode],
  );

  const tryMoveSelectionToTableau = useCallback(
    (sel: Selection, destColIdx: number): boolean => {
      let moved = false;
      pushUndoAndCommit((next) => {
        const destCol = next.tableau[destColIdx];
        let moving: Card[] = [];
        if (sel.source === 'waste') {
          const top = next.waste[next.waste.length - 1];
          if (!top) return null;
          moving = [top];
        } else if (sel.source === 'foundation') {
          const pile = next.foundations[sel.pileIdx];
          const top = pile[pile.length - 1];
          if (!top) return null;
          moving = [top];
        } else if (sel.source === 'tableau') {
          if (sel.colIdx === destColIdx) return null;
          const srcCol = next.tableau[sel.colIdx];
          const slice = srcCol.slice(sel.cardIdx);
          if (slice.length === 0 || !slice[0].faceUp) return null;
          moving = slice;
        }
        if (!canPlaceOnTableau(moving[0], destCol)) return null;

        if (sel.source === 'waste') {
          next.waste.pop();
          if (scoringMode === 'standard') next.score += 5;
        } else if (sel.source === 'foundation') {
          next.foundations[sel.pileIdx].pop();
          next.score += scoringMode === 'vegas' ? -5 : -15;
        } else {
          const srcCol = next.tableau[sel.colIdx];
          srcCol.splice(sel.cardIdx);
          const newTop = srcCol[srcCol.length - 1];
          if (newTop && !newTop.faceUp) {
            newTop.faceUp = true;
            if (scoringMode === 'standard') next.score += 5;
          }
        }
        destCol.push(...moving);
        next.moves++;
        moved = true;
        playArcadeSfx('card-flip');
        return next;
      });
      if (moved) setSelected(null);
      return moved;
    },
    [pushUndoAndCommit, scoringMode],
  );

  // Auto-Complete step loop
  useEffect(() => {
    if (!autoRunning) return;
    const id = window.setInterval(() => {
      let movedOne = false;
      setGame((prev) => {
        const next = cloneState(prev);
        for (let ci = 0; ci < 7; ci++) {
          const col = next.tableau[ci];
          const top = col[col.length - 1];
          if (!top) continue;
          const fi = next.foundations.findIndex((p) => canPlaceOnFoundation(top, p));
          if (fi >= 0) {
            col.pop();
            next.foundations[fi].push(top);
            next.score += scoringMode === 'vegas' ? 5 : 10;
            next.moves++;
            movedOne = true;
            playArcadeSfx('card-flip');
            return next;
          }
        }
        return prev;
      });
      if (!movedOne) setAutoRunning(false);
    }, 95);
    return () => window.clearInterval(id);
  }, [autoRunning, scoringMode]);

  const computeHint = () => {
    // 1. Waste -> Foundation
    const wTop = game.waste[game.waste.length - 1];
    if (wTop && game.foundations.some((p) => canPlaceOnFoundation(wTop, p))) {
      setHintPair({ from: wTop.id, to: 'foundation' });
      return;
    }
    // 2. Tableau top -> Foundation
    for (let ci = 0; ci < 7; ci++) {
      const col = game.tableau[ci];
      const top = col[col.length - 1];
      if (top && game.foundations.some((p) => canPlaceOnFoundation(top, p))) {
        setHintPair({ from: top.id, to: 'foundation' });
        return;
      }
    }
    // 3. Tableau stack -> Tableau
    for (let ci = 0; ci < 7; ci++) {
      const col = game.tableau[ci];
      const firstFaceIdx = col.findIndex((c) => c.faceUp);
      if (firstFaceIdx === -1) continue;
      const card = col[firstFaceIdx];
      for (let di = 0; di < 7; di++) {
        if (di === ci) continue;
        if (card.rank === 13 && firstFaceIdx === 0 && game.tableau[di].length === 0) continue;
        if (canPlaceOnTableau(card, game.tableau[di])) {
          const destTop = game.tableau[di][game.tableau[di].length - 1];
          setHintPair({ from: card.id, to: destTop ? destTop.id : `empty-${di}` });
          return;
        }
      }
    }
    // 4. Waste -> Tableau
    if (wTop) {
      for (let di = 0; di < 7; di++) {
        if (canPlaceOnTableau(wTop, game.tableau[di])) {
          const destTop = game.tableau[di][game.tableau[di].length - 1];
          setHintPair({ from: wTop.id, to: destTop ? destTop.id : `empty-${di}` });
          return;
        }
      }
    }
    setHintPair({ from: 'stock', to: 'stock' });
  };

  const handleCardDragStart = (e: React.DragEvent, sel: Selection) => {
    try {
      e.dataTransfer.setData('application/json', JSON.stringify(sel));
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      /* ignore */
    }
    setSelected(sel);
  };

  const parseDragSelection = (e: React.DragEvent): Selection | null => {
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (raw) return JSON.parse(raw) as Selection;
    } catch {
      /* ignore */
    }
    return selected;
  };

  const cardW = compact ? 44 : 68;
  const cardH = compact ? 62 : 96;

  const feltBg = isClassic
    ? 'radial-gradient(circle at 50% 35%, #009B00 0%, #007700 65%, #005200 100%)'
    : isAero
      ? 'radial-gradient(circle at 50% 20%, #1E9E52 0%, #0B6B44 65%, #053E29 100%)'
      : isModernDark
        ? 'radial-gradient(circle at 50% 20%, #14532D 0%, #052E16 100%)'
        : 'radial-gradient(circle at 50% 20%, #1CA350 0%, #0F7638 75%, #0B5828 100%)';

  const renderFaceCard = (card: Card, isSelected: boolean, isHinted: boolean) => {
    const isCourt = card.rank >= 11;
    const pips = PIP_LAYOUTS[card.rank];
    return (
      <div
        className={`rounded-[6px] relative flex flex-col justify-between p-1 select-none transition-transform duration-150 hover:-translate-y-0.5 overflow-hidden ${
          isSelected
            ? 'border-2 border-[#F59E0B] ring-2 ring-[#FACC15] shadow-[0_6px_14px_rgba(0,0,0,0.45)]'
            : isHinted
              ? 'border-2 border-[#38BDF8] ring-2 ring-[#FDE047] shadow-[0_6px_14px_rgba(0,0,0,0.4)]'
              : 'border border-slate-700/80 shadow-[0_3px_7px_rgba(0,0,0,0.38)]'
        }`}
        style={{
          width: cardW,
          height: cardH,
          background: 'linear-gradient(160deg, #FFFFFF 0%, #FBFBFD 72%, #EEF2F7 100%)',
        }}
      >
        <div
          className="flex items-center justify-between leading-none font-bold z-10 shrink-0"
          style={{ color: isRed(card.suit) ? '#DC2626' : '#111827', fontSize: compact ? 9.5 : 11.5 }}
        >
          <span>{RANK_LABELS[card.rank]}</span>
          <SuitSvg suit={card.suit} size={compact ? 9 : 11} />
        </div>

        <div className="flex-1 min-h-0 relative flex items-center justify-center my-0.5">
          {isCourt ? (
            <CourtCardArt suit={card.suit} rank={card.rank as 11 | 12 | 13} />
          ) : card.rank === 1 && card.suit === 'spades' ? (
            <AceOfSpadesArt size={compact ? 26 : 42} />
          ) : card.rank === 1 ? (
            <SuitSvg suit={card.suit} size={compact ? 22 : 34} />
          ) : pips ? (
            <div className="relative w-full h-full">
              {pips.map(([px, py], i) => (
                <span
                  key={i}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${px}%`, top: `${py}%` }}
                >
                  <SuitSvg suit={card.suit} size={compact ? 7 : card.rank >= 9 ? 9.5 : 11} />
                </span>
              ))}
            </div>
          ) : (
            <SuitSvg suit={card.suit} size={compact ? 18 : 26} />
          )}
        </div>

        {/* Glossy Aero top sheen in Vista / Win 7 */}
        {isAero && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[42%] pointer-events-none"
            style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 100%)' }}
          />
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="solitaire-surface"
      className="flex-1 min-h-0 flex flex-col select-none text-xs relative overflow-hidden"
      onClick={() => menuOpen && setMenuOpen(false)}
    >
      {/* Menu / Controls Bar */}
      <div
        className={`shrink-0 px-2 py-1 flex flex-wrap items-center gap-1.5 border-b ${
          isModernDark
            ? 'bg-[#181C23] text-slate-100 border-white/12'
            : isClassic
              ? 'bg-[#C0C0C0] text-black border-[#808080]'
              : 'bg-slate-100 text-slate-900 border-slate-300'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`px-2 py-1 rounded-sm cursor-pointer font-semibold ${compact ? 'min-h-[38px]' : ''}`}
          >
            {isFa ? 'بازی' : 'Game'}
          </button>
          {menuOpen && (
            <div className="absolute left-0 top-full mt-0.5 w-52 bg-white text-black border border-slate-400 shadow-xl z-40 py-1 text-[11px]">
              <button type="button" onClick={() => startNewDeal()} className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer">
                {isFa ? 'دور جدید (Deal)' : 'Deal New Game'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeckModalOpen(true);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer"
              >
                {isFa ? 'طرح پشت کارت...' : 'Deck (6 Card Backs)...'}
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  setDrawCount((d) => (d === 1 ? 3 : 1));
                  startNewDeal();
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer flex justify-between"
              >
                <span>{isFa ? 'کشیدن کارت:' : 'Draw Mode:'}</span>
                <span>{drawCount === 1 ? 'Draw 1' : 'Draw 3'}</span>
              </button>
              <button
                type="button"
                onClick={() => startNewDeal(scoringMode === 'standard' ? 'vegas' : 'standard')}
                className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer flex justify-between"
              >
                <span>{isFa ? 'امتیازدهی:' : 'Scoring:'}</span>
                <span>{scoringMode === 'standard' ? 'Standard' : 'Vegas'}</span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                data-testid="solitaire-demo-cascade-btn"
                onClick={() => {
                  setCascadeOpen(true);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer font-semibold text-emerald-700"
              >
                {isFa ? 'نمایش آبشار پیروزی' : 'Demo Victory Cascade'}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleUndo}
          disabled={undoStack.length === 0}
          className={`px-2 py-1 rounded border border-current/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${compact ? 'min-h-[38px]' : ''}`}
        >
          {isFa ? 'برگشت' : 'Undo'}
        </button>
        <button type="button" onClick={computeHint} className={`px-2 py-1 rounded border border-current/20 cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'راهنما' : 'Hint'}
        </button>
        <button type="button" onClick={() => setDeckModalOpen(true)} className={`px-2 py-1 rounded border border-current/20 cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'پشت کارت' : 'Deck'}
        </button>
        {canAutoComplete && (
          <button
            type="button"
            onClick={() => setAutoRunning(true)}
            className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-bold cursor-pointer"
          >
            {isFa ? 'تکمیل خودکار' : 'Auto-Complete'}
          </button>
        )}
        {compact && (
          <button
            type="button"
            onClick={() => setCascadeOpen(true)}
            className="min-h-[38px] px-2.5 rounded bg-emerald-500 text-white font-bold cursor-pointer"
          >
            {isFa ? 'آبشار کارت' : 'Cascade'}
          </button>
        )}

        <div className="ml-auto flex items-center gap-2 font-mono text-[11px]">
          <span>S: {game.score}</span>
          <span>T: {seconds}s</span>
          {!compact && <span>W: {scores.solitaire.wins}</span>}
        </div>
      </div>

      {/* Green Felt Table */}
      <div
        className="flex-1 min-h-0 overflow-auto p-2 sm:p-4 relative"
        style={{ background: feltBg }}
      >
        <div className="mx-auto space-y-3" style={{ maxWidth: compact ? 360 : 620 }}>
          {/* Top Row: Stock + Waste | 4 Foundations */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              {/* Stock */}
              <button
                type="button"
                onClick={handleDrawStock}
                style={{ width: cardW, height: cardH }}
                className={`rounded-[5px] cursor-pointer relative shrink-0 ${
                  hintPair?.from === 'stock' ? 'ring-2 ring-yellow-300' : ''
                }`}
                aria-label="Draw from stock"
              >
                {game.stock.length > 0 ? (
                  <CardBackArt backId={cardBack} />
                ) : (
                  <div className="w-full h-full rounded-[5px] border-2 border-white/55 flex items-center justify-center text-white font-bold text-lg">
                    O
                  </div>
                )}
              </button>

              {/* Waste (Draw 3 fans up to 3 visible cards) */}
              <div
                className="relative shrink-0"
                style={{ width: cardW + (drawCount === 3 ? 28 : 0), height: cardH }}
              >
                {game.waste.slice(drawCount === 3 ? -3 : -1).map((card, i, arr) => {
                  const isTop = i === arr.length - 1;
                  const isSel = isTop && selected?.source === 'waste';
                  const isHint = hintPair?.from === card.id;
                  return (
                    <div
                      key={card.id}
                      draggable={isTop}
                      onDragStart={(e) => isTop && handleCardDragStart(e, { source: 'waste' })}
                      onClick={() => isTop && setSelected(isSel ? null : { source: 'waste' })}
                      onDoubleClick={() => isTop && tryMoveSelectionToFoundation({ source: 'waste' })}
                      className={`absolute top-0 ${isTop ? 'cursor-pointer' : ''}`}
                      style={{ left: drawCount === 3 ? i * 14 : 0 }}
                    >
                      {renderFaceCard(card, isSel, isHint)}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4 Foundations */}
            <div className="flex items-start gap-1.5 sm:gap-2">
              {game.foundations.map((pile, pi) => {
                const top = pile[pile.length - 1];
                const isSel = selected?.source === 'foundation' && selected.pileIdx === pi;
                return (
                  <div
                    key={pi}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sel = parseDragSelection(e);
                      if (sel) tryMoveSelectionToFoundation(sel, pi);
                    }}
                    onClick={() => {
                      if (selected) {
                        if (!tryMoveSelectionToFoundation(selected, pi) && top) {
                          setSelected({ source: 'foundation', pileIdx: pi });
                        }
                      } else if (top) {
                        setSelected({ source: 'foundation', pileIdx: pi });
                      }
                    }}
                    style={{ width: cardW, height: cardH }}
                    className={`rounded-[5px] border-2 border-white/45 flex items-center justify-center cursor-pointer relative ${
                      hintPair?.to === 'foundation' && !isSel ? 'ring-2 ring-yellow-300' : ''
                    }`}
                  >
                    {top ? (
                      renderFaceCard(top, isSel, false)
                    ) : (
                      <span className="text-white/55 font-bold text-xs">A</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7 Tableau Columns */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 min-h-[240px]">
            {game.tableau.map((col, ci) => (
              <div
                key={ci}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const sel = parseDragSelection(e);
                  if (sel) tryMoveSelectionToTableau(sel, ci);
                }}
                onClick={() => {
                  if (col.length === 0 && selected) tryMoveSelectionToTableau(selected, ci);
                }}
                className={`relative rounded-[5px] ${
                  col.length === 0 ? 'border border-dashed border-white/35' : ''
                } ${hintPair?.to === `empty-${ci}` ? 'ring-2 ring-yellow-300' : ''}`}
                style={{ minHeight: cardH + 200 }}
              >
                {col.map((card, ri) => {
                  const topOffset = col
                    .slice(0, ri)
                    .reduce((acc, prev) => acc + (prev.faceUp ? (compact ? 17 : 22) : (compact ? 7 : 10)), 0);
                  const isSel =
                    selected?.source === 'tableau' &&
                    selected.colIdx === ci &&
                    ri >= selected.cardIdx;
                  const isHint = hintPair?.from === card.id || hintPair?.to === card.id;
                  return (
                    <div
                      key={card.id}
                      draggable={card.faceUp}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        if (card.faceUp) {
                          handleCardDragStart(e, { source: 'tableau', colIdx: ci, cardIdx: ri });
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!card.faceUp) return;
                        if (selected) {
                          if (selected.source === 'tableau' && selected.colIdx === ci && selected.cardIdx === ri) {
                            setSelected(null);
                            return;
                          }
                          if (!tryMoveSelectionToTableau(selected, ci)) {
                            setSelected({ source: 'tableau', colIdx: ci, cardIdx: ri });
                          }
                        } else {
                          setSelected({ source: 'tableau', colIdx: ci, cardIdx: ri });
                        }
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (card.faceUp && ri === col.length - 1) {
                          tryMoveSelectionToFoundation({ source: 'tableau', colIdx: ci, cardIdx: ri });
                        }
                      }}
                      className={`absolute left-0 ${card.faceUp ? 'cursor-pointer' : ''}`}
                      style={{ top: topOffset, width: cardW, height: cardH }}
                    >
                      {card.faceUp ? (
                        renderFaceCard(card, isSel, isHint)
                      ) : (
                        <div className="rounded-[5px] border border-slate-900 overflow-hidden shadow-sm" style={{ width: cardW, height: cardH }}>
                          <CardBackArt backId={cardBack} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* 60fps Bouncing Victory Card Cascade */}
        {cascadeOpen && (
          <VictoryCascadeOverlay
            isFa={isFa}
            onDismiss={() => {
              setCascadeOpen(false);
              if (isWon) startNewDeal();
            }}
          />
        )}
      </div>

      {/* 6 Classic Card Backs Modal */}
      {deckModalOpen && (
        <div
          className="absolute inset-0 bg-black/50 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setDeckModalOpen(false)}
        >
          <div
            className="w-[380px] max-w-full bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3.5 space-y-3 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold">
              {isFa ? 'انتخاب طرح پشت کارت (۶ طرح کلاسیک)' : 'Select Card Back'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CARD_BACK_META.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setCardBack(b.id);
                    setDeckModalOpen(false);
                  }}
                  className={`p-1.5 rounded border cursor-pointer flex flex-col items-center gap-1 ${
                    cardBack === b.id ? 'border-[#0054E3] bg-sky-100 ring-2 ring-sky-400' : 'border-slate-400 bg-white'
                  }`}
                >
                  <div className="w-12 h-[68px]">
                    <CardBackArt backId={b.id} />
                  </div>
                  <span className="text-[10px] font-semibold text-center leading-tight">
                    {isFa ? b.labelFa : b.labelEn}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDeckModalOpen(false)}
                className="px-4 py-1 bg-[#0067C0] text-white font-semibold rounded-sm cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =========================================================================
// Phase 5G-2D: Spider Solitaire (1 / 2 / 4 Suits) & FreeCell (Deal #1..32000)
// =========================================================================

const SuitMiniGlyph: React.FC<{ suit: Suit; size?: number }> = ({ suit, size = 11 }) => {
  const red = isRed(suit);
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill={red ? '#DC2626' : '#111827'} aria-hidden="true">
      {suit === 'spades' && <path d="M8 1C5 5 2 7 2 9.5A3 3 0 0 0 7 11.7L6 15h4l-1-3.3A3 3 0 0 0 14 9.5C14 7 11 5 8 1Z" />}
      {suit === 'hearts' && <path d="M8 14S2 10 2 5.8A3.2 3.2 0 0 1 8 4.4a3.2 3.2 0 0 1 6 1.4C14 10 8 14 8 14Z" />}
      {suit === 'diamonds' && <polygon points="8,1 14,8 8,15 2,8" />}
      {suit === 'clubs' && (
        <>
          <circle cx="8" cy="4.8" r="2.8" />
          <circle cx="5" cy="9" r="2.8" />
          <circle cx="11" cy="9" r="2.8" />
          <path d="M6.8 11L6 15h4l-.8-4Z" />
        </>
      )}
    </svg>
  );
};

interface SpiderState {
  cols: Card[][];
  stock: Card[];
  completed: number;
  score: number;
  moves: number;
}

function dealSpider(suitCount: 1 | 2 | 4): SpiderState {
  const suitPool: Suit[] =
    suitCount === 1
      ? ['spades', 'spades', 'spades', 'spades', 'spades', 'spades', 'spades', 'spades']
      : suitCount === 2
        ? ['spades', 'spades', 'spades', 'spades', 'hearts', 'hearts', 'hearts', 'hearts']
        : ['spades', 'hearts', 'diamonds', 'clubs', 'spades', 'hearts', 'diamonds', 'clubs'];
  const deck: Card[] = [];
  suitPool.forEach((suit, deckIdx) => {
    for (let r = 1; r <= 13; r++) {
      deck.push({ id: `sp-${deckIdx}-${suit}-${r}`, suit, rank: r, faceUp: false });
    }
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const cols: Card[][] = Array.from({ length: 10 }, () => []);
  let idx = 0;
  for (let c = 0; c < 10; c++) {
    const count = c < 4 ? 6 : 5;
    for (let r = 0; r < count; r++) {
      cols[c].push({ ...deck[idx++], faceUp: r === count - 1 });
    }
  }
  return { cols, stock: deck.slice(idx), completed: 0, score: 500, moves: 0 };
}

function isSameSuitDescRun(col: Card[], startIdx: number): boolean {
  for (let i = startIdx; i < col.length - 1; i++) {
    if (!col[i].faceUp || !col[i + 1].faceUp) return false;
    if (col[i].suit !== col[i + 1].suit || col[i].rank !== col[i + 1].rank + 1) return false;
  }
  return true;
}

const SpiderSolitaireSurface: React.FC = () => {
  const [suitMode, setSuitMode] = useState<1 | 2 | 4>(1);
  const [st, setSt] = useState<SpiderState>(() => dealSpider(1));
  const [hist, setHist] = useState<SpiderState[]>([]);
  const [sel, setSel] = useState<{ col: number; idx: number } | null>(null);
  const [hintCol, setHintCol] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState('');

  const restart = (n: 1 | 2 | 4) => {
    setSuitMode(n);
    setSt(dealSpider(n));
    setHist([]);
    setSel(null);
    setHintCol(null);
    setMsg('');
  };

  const collapseCompleted = (cols: Card[][], curComp: number, curScore: number) => {
    let completed = curComp;
    let score = curScore;
    const nextCols = cols.map((col) => [...col]);
    for (let c = 0; c < nextCols.length; c++) {
      const col = nextCols[c];
      if (col.length >= 13) {
        const start = col.length - 13;
        if (col[start].rank === 13 && col[col.length - 1].rank === 1 && isSameSuitDescRun(col, start)) {
          col.splice(start, 13);
          if (col.length > 0) col[col.length - 1] = { ...col[col.length - 1], faceUp: true };
          completed += 1;
          score += 100;
          playArcadeSfx('win');
        }
      }
    }
    return { nextCols, completed, score };
  };

  const moveRun = (fromCol: number, startIdx: number, toCol: number) => {
    if (fromCol === toCol) {
      setSel(null);
      return;
    }
    const src = st.cols[fromCol];
    const dst = st.cols[toCol];
    if (!src[startIdx] || !isSameSuitDescRun(src, startIdx)) return;
    if (dst.length > 0 && dst[dst.length - 1].rank !== src[startIdx].rank + 1) return;

    setHist((h) => [...h.slice(-24), st]);
    const nextCols = st.cols.map((c) => [...c]);
    const moving = nextCols[fromCol].splice(startIdx);
    if (nextCols[fromCol].length > 0) {
      nextCols[fromCol][nextCols[fromCol].length - 1] = {
        ...nextCols[fromCol][nextCols[fromCol].length - 1],
        faceUp: true,
      };
    }
    nextCols[toCol].push(...moving);
    const colRes = collapseCompleted(nextCols, st.completed, Math.max(0, st.score - 1));
    const won = colRes.completed >= 8;
    setSt({
      cols: colRes.nextCols,
      stock: st.stock,
      completed: colRes.completed,
      score: colRes.score,
      moves: st.moves + 1,
    });
    setSel(null);
    setHintCol(null);
    playArcadeSfx('card-flip');
    if (won) {
      recordSpiderWin(colRes.score);
      setMsg('Victory! All 8 sequences completed!');
    }
  };

  const dealRow = () => {
    if (st.stock.length < 10) return;
    setHist((h) => [...h.slice(-24), st]);
    const nextCols = st.cols.map((c, idx) => [...c, { ...st.stock[idx], faceUp: true }]);
    const colRes = collapseCompleted(nextCols, st.completed, st.score);
    setSt({
      cols: colRes.nextCols,
      stock: st.stock.slice(10),
      completed: colRes.completed,
      score: colRes.score,
      moves: st.moves + 1,
    });
    setSel(null);
    playArcadeSfx('card-flip');
  };

  const hint = () => {
    for (let fc = 0; fc < 10; fc++) {
      const col = st.cols[fc];
      if (col.length === 0) continue;
      let start = col.length - 1;
      while (start > 0 && isSameSuitDescRun(col, start - 1)) start--;
      for (let tc = 0; tc < 10; tc++) {
        if (fc === tc) continue;
        const dst = st.cols[tc];
        if (dst.length > 0 && dst[dst.length - 1].rank === col[start].rank + 1) {
          setHintCol([fc, tc]);
          playArcadeSfx('flag');
          return;
        }
      }
    }
    setMsg('No obvious moves — try dealing a row!');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#065F46] text-white text-xs select-none overflow-hidden">
      <div className="px-2.5 py-1.5 bg-[#022C22]/85 border-b border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1">
          {([1, 2, 4] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => restart(n)}
              className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                suitMode === n ? 'bg-amber-400 text-black' : 'bg-white/15'
              }`}
            >
              {n} Suit{n > 1 ? 's' : ''}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 font-mono">
          <span>RUNS: {st.completed}/8</span>
          <span>SCORE: {st.score}</span>
          <span>STOCK: {Math.floor(st.stock.length / 10)}</span>
          <button type="button" onClick={hint} className="px-2 py-0.5 rounded bg-cyan-600 cursor-pointer">Hint</button>
          <button
            type="button"
            onClick={() => {
              if (hist.length === 0) return;
              setSt(hist[hist.length - 1]);
              setHist((h) => h.slice(0, -1));
              setSel(null);
            }}
            className="px-2 py-0.5 rounded bg-white/15 cursor-pointer"
          >
            Undo
          </button>
          <button type="button" onClick={dealRow} disabled={st.stock.length < 10} className="px-2 py-0.5 rounded bg-emerald-500 disabled:opacity-40 font-bold cursor-pointer">
            Deal 10
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-2 flex flex-col gap-2">
        {msg && <div className="px-2.5 py-1 rounded bg-amber-400 text-black font-bold text-center">{msg}</div>}
        <div className="grid grid-cols-10 gap-1 min-w-[600px]">
          {st.cols.map((col, cIdx) => {
            const isHint = hintCol?.[0] === cIdx || hintCol?.[1] === cIdx;
            return (
              <div
                key={cIdx}
                onClick={() => {
                  if (sel && col.length === 0) moveRun(sel.col, sel.idx, cIdx);
                }}
                className={`min-h-[300px] rounded border p-0.5 flex flex-col gap-0.5 ${
                  isHint ? 'border-cyan-300 bg-cyan-400/15' : 'border-white/20 bg-black/15'
                }`}
              >
                {col.map((card, rIdx) => {
                  const isSel = sel?.col === cIdx && rIdx >= sel.idx;
                  const movable = card.faceUp && isSameSuitDescRun(col, rIdx);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!card.faceUp) return;
                        if (sel) {
                          if (sel.col === cIdx && sel.idx === rIdx) setSel(null);
                          else moveRun(sel.col, sel.idx, cIdx);
                        } else if (movable) {
                          setSel({ col: cIdx, idx: rIdx });
                        }
                      }}
                      className={`w-full rounded px-1 py-0.5 flex items-center justify-between text-[10px] font-bold border ${
                        !card.faceUp
                          ? 'bg-[#1E3A8A] border-white/30 text-transparent h-3.5'
                          : isSel
                            ? 'bg-amber-200 border-amber-500 text-black'
                            : 'bg-white border-slate-300 text-slate-900 hover:bg-sky-50'
                      } ${isRed(card.suit) && card.faceUp ? 'text-red-600' : ''}`}
                    >
                      <span>{card.faceUp ? RANK_LABELS[card.rank] : '-'}</span>
                      {card.faceUp && <SuitMiniGlyph suit={card.suit} size={10} />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Authentic Microsoft FreeCell LCG deterministic deck shuffler (#1..32000, incl. #11982!)
function dealFreeCell(seedNum: number): { cascades: Card[][]; freeCells: Array<Card | null>; foundations: Card[][] } {
  let state = Math.max(1, Math.min(32000, Math.floor(seedNum)));
  const rand = () => {
    state = (state * 214013 + 2531011) & 0x7fffffff;
    return (state >> 16) & 0x7fff;
  };
  // Standard MS deck order: clubs, diamonds, hearts, spades interleaved by rank
  const suitsOrder: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades'];
  const deck: Card[] = [];
  for (let r = 1; r <= 13; r++) {
    for (const s of suitsOrder) {
      deck.push({ id: `fc-${s}-${r}`, suit: s, rank: r, faceUp: true });
    }
  }
  const cascades: Card[][] = Array.from({ length: 8 }, () => []);
  let col = 0;
  for (let i = 51; i >= 0; i--) {
    const j = rand() % (i + 1);
    const chosen = deck[j];
    deck[j] = deck[i];
    cascades[col % 8].push(chosen);
    col++;
  }
  return { cascades, freeCells: [null, null, null, null], foundations: [[], [], [], []] };
}

const FreeCellSurface: React.FC = () => {
  const [dealNum, setDealNum] = useState(1);
  const [dealDraft, setDealDraft] = useState('1');
  const [st, setSt] = useState(() => dealFreeCell(1));
  const [moves, setMoves] = useState(0);
  const [hist, setHist] = useState<Array<{ st: typeof st; moves: number }>>([]);
  const [sel, setSel] = useState<{ kind: 'free'; idx: number } | { kind: 'cas'; col: number } | null>(null);
  const [msg, setMsg] = useState('');
  const [eggOpen, setEggOpen] = useState(false);
  const [instantWinArmed, setInstantWinArmed] = useState(false);

  // Classic FreeCell Ctrl+Shift+F10 ("User-Friendly User Interface") Easter Egg
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'F10') {
        e.preventDefault();
        setEggOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const triggerInstantWin = () => {
    const suitsOrder: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades'];
    setSt({
      cascades: Array.from({ length: 8 }, () => []),
      freeCells: [null, null, null, null],
      foundations: suitsOrder.map((suit) =>
        Array.from({ length: 13 }, (_, i) => ({ id: `fc-win-${suit}-${i + 1}`, suit, rank: i + 1, faceUp: true })),
      ),
    });
    setInstantWinArmed(false);
    setSel(null);
    recordFreeCellWin(moves + 1);
    playArcadeSfx('win');
    setMsg(`Instant Victory! Deal #${dealNum} conquered via Ctrl+Shift+F10!`);
  };

  const loadDeal = (num: number) => {
    const clamped = Math.max(1, Math.min(32000, Math.floor(num) || 1));
    setDealNum(clamped);
    setDealDraft(String(clamped));
    setSt(dealFreeCell(clamped));
    setMoves(0);
    setHist([]);
    setSel(null);
    setMsg(clamped === 11982 ? 'Deal #11982 — The legendary unsolvable Microsoft FreeCell deal!' : '');
  };

  const getSelectedCard = (): Card | null => {
    if (!sel) return null;
    if (sel.kind === 'free') return st.freeCells[sel.idx];
    const col = st.cascades[sel.col];
    return col.length > 0 ? col[col.length - 1] : null;
  };

  const pushHistory = () => setHist((h) => [...h.slice(-30), { st, moves }]);

  const removeSelectedFrom = (draft: typeof st): Card | null => {
    if (!sel) return null;
    if (sel.kind === 'free') {
      const card = draft.freeCells[sel.idx];
      draft.freeCells[sel.idx] = null;
      return card;
    }
    return draft.cascades[sel.col].pop() ?? null;
  };

  const tryMoveToFoundation = (card: Card, srcSel: NonNullable<typeof sel>) => {
    const fIdx = SUITS.indexOf(card.suit);
    const f = st.foundations[fIdx];
    const topRank = f.length === 0 ? 0 : f[f.length - 1].rank;
    if (card.rank !== topRank + 1) return false;
    pushHistory();
    const next = {
      freeCells: [...st.freeCells],
      foundations: st.foundations.map((p) => [...p]),
      cascades: st.cascades.map((c) => [...c]),
    };
    if (srcSel.kind === 'free') next.freeCells[srcSel.idx] = null;
    else next.cascades[srcSel.col].pop();
    next.foundations[fIdx].push(card);
    setSt(next);
    setMoves((m) => m + 1);
    setSel(null);
    playArcadeSfx('card-flip');
    if (next.foundations.every((p) => p.length === 13)) {
      recordFreeCellWin(moves + 1);
      playArcadeSfx('win');
      setMsg(`Victory! Solved Deal #${dealNum} in ${moves + 1} moves!`);
    }
    return true;
  };

  const placeOnFreeCell = (idx: number) => {
    if (instantWinArmed && st.freeCells[idx]) {
      triggerInstantWin();
      return;
    }
    if (st.freeCells[idx]) {
      setSel({ kind: 'free', idx });
      return;
    }
    if (!sel) return;
    pushHistory();
    const next = {
      freeCells: [...st.freeCells],
      foundations: st.foundations.map((p) => [...p]),
      cascades: st.cascades.map((c) => [...c]),
    };
    const card = removeSelectedFrom(next);
    if (card) {
      next.freeCells[idx] = card;
      setSt(next);
      setMoves((m) => m + 1);
      playArcadeSfx('card-flip');
    }
    setSel(null);
  };

  const placeOnCascade = (colIdx: number) => {
    const dst = st.cascades[colIdx];
    if (!sel) {
      if (dst.length > 0) setSel({ kind: 'cas', col: colIdx });
      return;
    }
    const card = getSelectedCard();
    if (!card) return;
    if (sel.kind === 'cas' && sel.col === colIdx) {
      setSel(null);
      return;
    }
    const top = dst.length > 0 ? dst[dst.length - 1] : null;
    if (top && (isRed(top.suit) === isRed(card.suit) || top.rank !== card.rank + 1)) {
      setSel({ kind: 'cas', col: colIdx });
      return;
    }
    pushHistory();
    const next = {
      freeCells: [...st.freeCells],
      foundations: st.foundations.map((p) => [...p]),
      cascades: st.cascades.map((c) => [...c]),
    };
    const removed = removeSelectedFrom(next);
    if (removed) {
      next.cascades[colIdx].push(removed);
      setSt(next);
      setMoves((m) => m + 1);
      playArcadeSfx('card-flip');
    }
    setSel(null);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#065F46] text-white text-xs select-none overflow-hidden">
      <div className="px-2.5 py-1.5 bg-[#022C22]/85 border-b border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="font-mono">Deal #</span>
          <input
            type="number"
            min={1}
            max={32000}
            value={dealDraft}
            onChange={(e) => setDealDraft(e.target.value)}
            className="w-16 px-1.5 py-0.5 rounded bg-white text-black font-mono"
          />
          <button type="button" onClick={() => loadDeal(Number(dealDraft))} className="px-2 py-0.5 rounded bg-sky-600 cursor-pointer">Go</button>
          <button type="button" onClick={() => loadDeal(11982)} className="px-2 py-0.5 rounded bg-amber-500 text-black font-bold cursor-pointer">#11982</button>
        </div>
        <div className="flex items-center gap-2 font-mono">
          <span>MOVES: {moves}</span>
          <button
            type="button"
            onClick={() => {
              if (hist.length === 0) return;
              const prev = hist[hist.length - 1];
              setSt(prev.st);
              setMoves(prev.moves);
              setHist((h) => h.slice(0, -1));
              setSel(null);
            }}
            className="px-2 py-0.5 rounded bg-white/15 cursor-pointer"
          >
            Undo
          </button>
          <button type="button" onClick={() => loadDeal(dealNum)} className="px-2 py-0.5 rounded bg-emerald-600 cursor-pointer">Reset</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-2.5 space-y-2.5">
        {msg && <div className="px-2.5 py-1 rounded bg-amber-400 text-black font-bold text-center">{msg}</div>}
        <div className="grid grid-cols-8 gap-1.5 min-w-[560px]">
          {st.freeCells.map((card, i) => (
            <button
              key={`fc-${i}`}
              type="button"
              onClick={() => placeOnFreeCell(i)}
              onDoubleClick={() => card && tryMoveToFoundation(card, { kind: 'free', idx: i })}
              className={`h-11 rounded border-2 flex items-center justify-center gap-1 font-bold ${
                sel?.kind === 'free' && sel.idx === i
                  ? 'border-amber-400 bg-amber-100 text-black'
                  : card
                    ? 'border-slate-300 bg-white text-slate-900'
                    : 'border-white/30 bg-black/20 text-white/40 text-[10px]'
              } ${card && isRed(card.suit) ? 'text-red-600' : ''}`}
            >
              {card ? (
                <>
                  <span>{RANK_LABELS[card.rank]}</span>
                  <SuitMiniGlyph suit={card.suit} size={11} />
                </>
              ) : (
                'FREE'
              )}
            </button>
          ))}
          {st.foundations.map((pile, i) => {
            const top = pile[pile.length - 1];
            return (
              <button
                key={`fd-${i}`}
                type="button"
                onClick={() => {
                  const c = getSelectedCard();
                  if (c && sel) tryMoveToFoundation(c, sel);
                }}
                className="h-11 rounded border-2 border-emerald-300/60 bg-black/25 flex items-center justify-center gap-1 font-bold cursor-pointer"
              >
                {top ? (
                  <span className={`px-1.5 py-0.5 rounded bg-white flex items-center gap-0.5 ${isRed(top.suit) ? 'text-red-600' : 'text-black'}`}>
                    {RANK_LABELS[top.rank]}
                    <SuitMiniGlyph suit={top.suit} size={11} />
                  </span>
                ) : (
                  <SuitMiniGlyph suit={SUITS[i]} size={16} />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-8 gap-1.5 min-w-[560px]">
          {st.cascades.map((col, cIdx) => (
            <div
              key={cIdx}
              onClick={() => placeOnCascade(cIdx)}
              className="min-h-[240px] rounded border border-white/15 bg-black/15 p-1 flex flex-col gap-0.5 cursor-pointer"
            >
              {col.map((card, rIdx) => {
                const isTop = rIdx === col.length - 1;
                const isSel = isTop && sel?.kind === 'cas' && sel.col === cIdx;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (instantWinArmed) {
                        triggerInstantWin();
                        return;
                      }
                      if (isTop) placeOnCascade(cIdx);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (isTop) tryMoveToFoundation(card, { kind: 'cas', col: cIdx });
                    }}
                    className={`w-full rounded px-1.5 py-0.5 flex items-center justify-between text-[10.5px] font-bold border ${
                      isSel
                        ? 'bg-amber-200 border-amber-500 text-black'
                        : 'bg-white border-slate-300 text-slate-900'
                    } ${isRed(card.suit) ? 'text-red-600' : ''}`}
                  >
                    <span>{RANK_LABELS[card.rank]}</span>
                    <SuitMiniGlyph suit={card.suit} size={10} />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {eggOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-[9900]">
            <div className="w-[340px] max-w-full bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-2xl text-xs">
              <div className="px-2.5 py-1 bg-[#000080] text-white font-bold flex items-center justify-between">
                <span>User-Friendly User Interface</span>
                <button type="button" onClick={() => setEggOpen(false)} className="cursor-pointer">x</button>
              </div>
              <div className="p-4 space-y-3">
                <p className="leading-relaxed">
                  You pressed <b>Ctrl+Shift+F10</b>! Click <b>Abort</b>, then click any card to win FreeCell immediately!
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInstantWinArmed(true);
                      setEggOpen(false);
                      setMsg('Abort armed — click any card to win instantly!');
                    }}
                    className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold cursor-pointer"
                  >
                    Abort
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEggOpen(false);
                      loadDeal(dealNum);
                      setMsg('Retrying deal...');
                    }}
                    className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => setEggOpen(false)}
                    className="px-3 py-1 bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] cursor-pointer"
                  >
                    Ignore
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const SolitaireApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [open, setOpen] = useState(false);
  const [suiteMode, setSuiteMode] = useState<CardSuiteMode>('klondike');

  const win = useWindowDragResize({
    open,
    defaultWidth: 780,
    defaultHeight: 620,
    minWidth: 420,
    minHeight: 380,
  });

  useEffect(() => {
    const onOpen = (e: Event) => {
      const m = (e as CustomEvent<{ mode?: CardSuiteMode }>).detail?.mode ?? 'klondike';
      setSuiteMode(m);
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(SOLITAIRE_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(SOLITAIRE_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXp = era === 'xp';
  const isDark = (era === '10' || era === '11') && darkMode === 1;
  const isWin11 = era === '11';

  return (
    <div
      data-testid="solitaire-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className={`flex flex-col overflow-hidden shadow-2xl border ${
        isClassic
          ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
          : isXp
            ? 'bg-[#ECE9D8] border-2 border-[#0054E3] rounded-t-md'
            : isDark
              ? `bg-[#1F242D] border-white/15 ${isWin11 ? 'rounded-xl' : ''}`
              : `bg-white border-slate-300 ${isWin11 ? 'rounded-xl' : ''}`
      }`}
    >
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 select-none text-xs font-semibold cursor-move"
        style={{
          background: isClassic
            ? '#000080'
            : isXp
              ? 'linear-gradient(180deg, #0058EE 0%, #3593FF 12%, #0054E3 90%)'
              : isDark
                ? '#181C23'
                : '#E8EEF5',
          color: isClassic || isXp || isDark ? '#FFFFFF' : '#0F172A',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <AppSpecificIcon id="solitaire" size={16} era={era} />
          <span className="truncate">
            {suiteMode === 'spider'
              ? 'Spider Solitaire'
              : suiteMode === 'freecell'
                ? 'FreeCell'
                : isFa
                  ? 'بازی ورق سولیتر (Solitaire)'
                  : 'Solitaire'}
          </span>
        </div>

        <div className="flex items-center gap-1" data-no-drag="true">
          {([
            ['klondike', 'Klondike'],
            ['spider', 'Spider'],
            ['freecell', 'FreeCell'],
          ] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setSuiteMode(m)}
              className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                suiteMode === m ? 'bg-amber-400 text-black' : 'bg-black/20 hover:bg-black/35'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Solitaire"
            className="ms-1 w-6 h-5 flex items-center justify-center hover:bg-red-600 hover:text-white rounded cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      {suiteMode === 'spider' ? (
        <SpiderSolitaireSurface />
      ) : suiteMode === 'freecell' ? (
        <FreeCellSurface />
      ) : (
        <SolitaireGameSurface />
      )}
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isDark} />}
    </div>
  );
};
