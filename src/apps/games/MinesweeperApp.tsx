/**
 * Phase 5D-2: Ground-Up 9-Era Minesweeper (`winmine.exe`)
 * - 3 historical visual themes:
 *   1. Classic (`1.0 / 3.1 / 95 / 98 SE / XP`): #C0C0C0 beveled chrome, Red 7-Segment LEDs, SVG Yellow Smiley
 *   2. Aero (`Vista / 7`): glossy blue crystal tiles & glass header bar
 *   3. Fluent (`8 / 10 / 11`): modern light/dark rounded tiles
 * - Guaranteed Safe First Click (excludes clicked cell + 8 neighbors when board allows)
 * - Stack-safe iterative BFS zero flood-fill
 * - Right-click flagging, optional `?` Question Marks, Chord Click on satisfied numbers
 * - Beginner (9x9/10), Intermediate (16x16/40), Expert (30x16/99) & Custom board modal
 * - Persistent Best Times Hall of Fame wired to `arcadeScoresStore.ts`
 * - Touch-friendly `Dig | Flag` toggle for mobile/compact screens
 * - Zero Unicode emojis — all glyphs rendered via crisp inline SVGs.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { loadUserProfile } from '../../data/eraAvatars';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import {
  type MinesweeperDifficulty,
  playArcadeSfx,
  recordMinesweeperWin,
  resetArcadeScores,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  question: boolean;
  adj: number;
  exploded?: boolean;
  wrongFlag?: boolean;
}

type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

const PRESETS: Record<MinesweeperDifficulty, { rows: number; cols: number; mines: number; labelEn: string; labelFa: string }> = {
  beginner: { rows: 9, cols: 9, mines: 10, labelEn: 'Beginner (9x9, 10)', labelFa: 'مبتدی (۹×۹)' },
  intermediate: { rows: 16, cols: 16, mines: 40, labelEn: 'Intermediate (16x16, 40)', labelFa: 'متوسط (۱۶×۱۶)' },
  expert: { rows: 16, cols: 30, mines: 99, labelEn: 'Expert (30x16, 99)', labelFa: 'حرفه‌ای (۳۰×۱۶)' },
};

const NUM_COLORS: Record<number, string> = {
  1: '#0000FF',
  2: '#008000',
  3: '#FF0000',
  4: '#000080',
  5: '#800000',
  6: '#008080',
  7: '#000000',
  8: '#808080',
};

const NUM_COLORS_DARK: Record<number, string> = {
  1: '#60A5FA',
  2: '#4ADE80',
  3: '#F87171',
  4: '#A78BFA',
  5: '#FB923C',
  6: '#2DD4BF',
  7: '#E2E8F0',
  8: '#94A3B8',
};

function makeEmptyBoard(rows: number, cols: number): Cell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      question: false,
      adj: 0,
    })),
  );
}

function populateMines(
  rows: number,
  cols: number,
  totalMines: number,
  safeR: number,
  safeC: number,
): Cell[][] {
  const board = makeEmptyBoard(rows, cols);
  const safeSet = new Set<number>();
  const canExcludeNeighbors = rows * cols - totalMines >= 9;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!canExcludeNeighbors && (dr !== 0 || dc !== 0)) continue;
      const nr = safeR + dr;
      const nc = safeC + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        safeSet.add(nr * cols + nc);
      }
    }
  }

  const candidates: number[] = [];
  for (let i = 0; i < rows * cols; i++) {
    if (!safeSet.has(i)) candidates.push(i);
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const actualMines = Math.min(totalMines, candidates.length);
  for (let i = 0; i < actualMines; i++) {
    const idx = candidates[i];
    board[Math.floor(idx / cols)][idx % cols].mine = true;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].mine) {
            count++;
          }
        }
      }
      board[r][c].adj = count;
    }
  }
  return board;
}

function revealIterative(src: Cell[][], startR: number, startC: number): { board: Cell[][]; hitMine: boolean } {
  const rows = src.length;
  const cols = src[0].length;
  const board = src.map((row) => row.map((cell) => ({ ...cell })));
  const start = board[startR][startC];
  if (start.revealed || start.flagged) return { board, hitMine: false };

  if (start.mine) {
    start.exploded = true;
    start.revealed = true;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = board[r][c];
        if (cell.mine && !cell.flagged) cell.revealed = true;
        if (!cell.mine && cell.flagged) cell.wrongFlag = true;
      }
    }
    return { board, hitMine: true };
  }

  const queue: Array<[number, number]> = [[startR, startC]];
  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head++];
    const cell = board[r][c];
    if (cell.revealed || cell.flagged || cell.mine) continue;
    cell.revealed = true;
    cell.question = false;
    if (cell.adj === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const nb = board[nr][nc];
            if (!nb.revealed && !nb.flagged && !nb.mine) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }
  }
  return { board, hitMine: false };
}

function checkWin(board: Cell[][]): boolean {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      const cell = board[r][c];
      if (!cell.mine && !cell.revealed) return false;
    }
  }
  return true;
}

const LedSegments: Record<string, string[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'e', 'd', 'c', 'g'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
  '-': ['g'],
};

const SevenSegCounter: React.FC<{ value: number }> = ({ value }) => {
  const clamped = Math.max(-99, Math.min(999, Math.floor(value)));
  const str =
    clamped < 0
      ? `-${String(Math.abs(clamped)).padStart(2, '0')}`
      : String(clamped).padStart(3, '0');

  return (
    <div
      className="bg-black px-1.5 py-0.5 flex items-center gap-1 border-t border-l border-[#808080] border-r border-b border-r-white border-b-white shrink-0"
      aria-label={`Counter ${clamped}`}
      dir="ltr"
    >
      {str.split('').map((ch, idx) => {
        const on = new Set(LedSegments[ch] ?? []);
        const col = (seg: string) => (on.has(seg) ? '#FF1E1E' : '#3A0000');
        return (
          <svg key={idx} width="12" height="22" viewBox="0 0 12 22" aria-hidden="true">
            <rect x="2" y="1" width="8" height="2" rx="1" fill={col('a')} />
            <rect x="9" y="3" width="2" height="7" rx="1" fill={col('b')} />
            <rect x="9" y="12" width="2" height="7" rx="1" fill={col('c')} />
            <rect x="2" y="19" width="8" height="2" rx="1" fill={col('d')} />
            <rect x="1" y="12" width="2" height="7" rx="1" fill={col('e')} />
            <rect x="1" y="3" width="2" height="7" rx="1" fill={col('f')} />
            <rect x="2" y="10" width="8" height="2" rx="1" fill={col('g')} />
          </svg>
        );
      })}
    </div>
  );
};

const SmileySvg: React.FC<{ mood: 'normal' | 'tense' | 'cool' | 'dead' }> = ({ mood }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#FFE135" stroke="#2B2100" strokeWidth="1.4" />
    {mood === 'cool' ? (
      <>
        <rect x="5.5" y="7.8" width="5.2" height="3.6" rx="1" fill="#111111" />
        <rect x="13.3" y="7.8" width="5.2" height="3.6" rx="1" fill="#111111" />
        <line x1="10.7" y1="9.2" x2="13.3" y2="9.2" stroke="#111111" strokeWidth="1.6" />
        <path d="M8 14.8c1.1 2.2 6.9 2.2 8 0" fill="none" stroke="#111111" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ) : mood === 'dead' ? (
      <>
        <path d="M7.5 8l2.5 2.5M10 8l-2.5 2.5M14 8l2.5 2.5M16.5 8l-2.5 2.5" stroke="#111111" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M8 16.5c1.3-2 6.7-2 8 0" fill="none" stroke="#111111" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ) : mood === 'tense' ? (
      <>
        <circle cx="8.8" cy="9.2" r="1.4" fill="#111111" />
        <circle cx="15.2" cy="9.2" r="1.4" fill="#111111" />
        <circle cx="12" cy="15.6" r="2.2" fill="none" stroke="#111111" strokeWidth="1.5" />
      </>
    ) : (
      <>
        <circle cx="8.8" cy="9.2" r="1.4" fill="#111111" />
        <circle cx="15.2" cy="9.2" r="1.4" fill="#111111" />
        <path d="M8 14.4c1.1 2.4 6.9 2.4 8 0" fill="none" stroke="#111111" strokeWidth="1.6" strokeLinecap="round" />
      </>
    )}
  </svg>
);

const MineSvg: React.FC<{ size?: number; aero3d?: boolean }> = ({ size = 14, aero3d = false }) =>
  aero3d ? (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
      <defs>
        <radialGradient id="ms-aero-mine" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="45%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
      </defs>
      <path d="M11 1.5v19M1.5 11h19M4.2 4.2l13.6 13.6M17.8 4.2L4.2 17.8" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="11" cy="11" r="6" fill="url(#ms-aero-mine)" stroke="#475569" strokeWidth="0.6" />
      <circle cx="8.8" cy="8.6" r="1.7" fill="#FFFFFF" opacity="0.9" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2v16M2 10h16M4.4 4.4l11.2 11.2M15.6 4.4L4.4 15.6" stroke="#111827" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="10" cy="10" r="5.2" fill="#111827" />
      <circle cx="8.2" cy="8.2" r="1.4" fill="#FFFFFF" />
    </svg>
  );

// Authentic Vista / Win 7 Flower theme SVG icon
const FlowerSvg: React.FC<{ size?: number; exploded?: boolean }> = ({ size = 14, exploded = false }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
    {[0, 60, 120, 180, 240, 300].map((deg) => (
      <ellipse
        key={deg}
        cx="11"
        cy="6"
        rx="2.8"
        ry="4.2"
        transform={`rotate(${deg} 11 11)`}
        fill={exploded ? '#EF4444' : '#EC4899'}
        stroke={exploded ? '#7F1D1D' : '#9D174D'}
        strokeWidth="0.7"
      />
    ))}
    <circle cx="11" cy="11" r="3.4" fill="#FACC15" stroke="#854D0E" strokeWidth="0.8" />
    <circle cx="10.2" cy="10.2" r="1" fill="#FEF9C3" />
  </svg>
);

const FlagSvg: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
    <line x1="10.5" y1="3" x2="10.5" y2="15" stroke="#111111" strokeWidth="1.8" />
    <polygon points="10.5,3 4,6.8 10.5,10.2" fill="#DC2626" />
    <rect x="6" y="14.2" width="9" height="2" fill="#111111" />
    <rect x="4.5" y="16" width="12" height="1.8" fill="#111111" />
  </svg>
);

export interface MinesweeperAppProps {
  compact?: boolean;
}

export const MinesweeperApp: React.FC<MinesweeperAppProps> = ({ compact = false }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const scores = useArcadeScores();
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [difficulty, setDifficulty] = useState<MinesweeperDifficulty | 'custom'>('beginner');
  const [dims, setDims] = useState<{ rows: number; cols: number; mines: number }>(PRESETS.beginner);
  const [board, setBoard] = useState<Cell[][]>(() => makeEmptyBoard(9, 9));
  const [status, setStatus] = useState<GameStatus>('ready');
  const [seconds, setSeconds] = useState(0);
  const [isPressing, setIsPressing] = useState(false);
  const [marksEnabled, setMarksEnabled] = useState(true);
  const [touchMode, setTouchMode] = useState<'dig' | 'flag'>('dig');
  const [aeroTheme, setAeroTheme] = useState<'mines' | 'flowers'>('mines');
  const [menuOpen, setMenuOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [scoresOpen, setScoresOpen] = useState(false);
  const [newBestMsg, setNewBestMsg] = useState<string | null>(null);
  const [customDraft, setCustomDraft] = useState({ rows: 12, cols: 14, mines: 28 });
  // Classic 1998/XP `xyzzy` + Shift 2x2 corner mine-peek easter egg
  const [xyzzyActive, setXyzzyActive] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<{ r: number; c: number } | null>(null);
  const xyzzyBufRef = useRef('');

  const timerRef = useRef<number | null>(null);

  const isEarlyClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXpLuna = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isClassic = isEarlyClassic || isXpLuna;
  const isFlowerMode = isAero && aeroTheme === 'flowers';
  const isFluentDark = !isClassic && !isAero && darkMode === 1;

  useEffect(() => {
    if (status === 'playing') {
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => (s < 999 ? s + 1 : 999));
      }, 1000);
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [status]);

  const startNewGame = (nextDims?: { rows: number; cols: number; mines: number }, nextDiff?: MinesweeperDifficulty | 'custom') => {
    const d = nextDims ?? dims;
    if (nextDiff) setDifficulty(nextDiff);
    if (nextDims) setDims(nextDims);
    setBoard(makeEmptyBoard(d.rows, d.cols));
    setStatus('ready');
    setSeconds(0);
    setIsPressing(false);
    setNewBestMsg(null);
    setMenuOpen(false);
  };

  const flagCount = useMemo(() => {
    let n = 0;
    for (const row of board) for (const c of row) if (c.flagged) n++;
    return n;
  }, [board]);

  const finishIfWon = (nextBoard: Cell[][]) => {
    if (!checkWin(nextBoard)) return false;
    const finalBoard = nextBoard.map((row) =>
      row.map((c) => (c.mine ? { ...c, flagged: true } : c)),
    );
    setBoard(finalBoard);
    setStatus('won');
    playArcadeSfx('win');
    unlockAchievement('minesweeper-winner');
    if (difficulty !== 'custom') {
      const playerName = loadUserProfile().displayName || 'Explorer';
      const isNew = recordMinesweeperWin(difficulty, Math.max(1, seconds), playerName);
      if (isNew) {
        setNewBestMsg(
          isFa ? `رکورد جدید ثبت شد: ${Math.max(1, seconds)} ثانیه!` : `New best time: ${Math.max(1, seconds)}s!`,
        );
      }
    }
    return true;
  };

  const handleDig = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;
    const cell = board[r][c];
    if (cell.flagged) return;

    // Chord Click when clicking an already revealed satisfied number
    if (cell.revealed && cell.adj > 0) {
      let adjFlags = 0;
      const targets: Array<[number, number]> = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= dims.rows || nc < 0 || nc >= dims.cols) continue;
          const nb = board[nr][nc];
          if (nb.flagged) adjFlags++;
          else if (!nb.revealed) targets.push([nr, nc]);
        }
      }
      if (adjFlags !== cell.adj || targets.length === 0) return;
      let cur = board;
      for (const [tr, tc] of targets) {
        const res = revealIterative(cur, tr, tc);
        cur = res.board;
        if (res.hitMine) {
          setBoard(cur);
          setStatus('lost');
          playArcadeSfx('boom');
          return;
        }
      }
      setBoard(cur);
      playArcadeSfx('click');
      finishIfWon(cur);
      return;
    }

    if (cell.revealed) return;
    let working = board;
    if (status === 'ready') {
      working = populateMines(dims.rows, dims.cols, dims.mines, r, c);
      setStatus('playing');
    }
    const res = revealIterative(working, r, c);
    if (res.hitMine) {
      setBoard(res.board);
      setStatus('lost');
      playArcadeSfx('boom');
      return;
    }
    setBoard(res.board);
    playArcadeSfx('click');
    finishIfWon(res.board);
  };

  const handleToggleFlag = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;
    const cell = board[r][c];
    if (cell.revealed) return;
    setBoard((prev) =>
      prev.map((row, ri) =>
        row.map((item, ci) => {
          if (ri !== r || ci !== c) return item;
          if (!item.flagged && !item.question) return { ...item, flagged: true, question: false };
          if (item.flagged) return { ...item, flagged: false, question: marksEnabled };
          return { ...item, flagged: false, question: false };
        }),
      ),
    );
    playArcadeSfx('flag');
  };

  const handleCellClick = (r: number, c: number) => {
    if (compact && touchMode === 'flag') {
      handleToggleFlag(r, c);
    } else if (!compact && touchMode === 'flag' && !board[r][c].revealed) {
      handleToggleFlag(r, c);
    } else {
      handleDig(r, c);
    }
  };

  const smileyMood: 'normal' | 'tense' | 'cool' | 'dead' =
    status === 'won' ? 'cool' : status === 'lost' ? 'dead' : isPressing ? 'tense' : 'normal';

  const cellPx = compact ? 30 : dims.cols >= 24 ? 22 : dims.cols >= 16 ? 24 : 28;

  const wrapperCls = isXpLuna
    ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-b-sm'
    : isEarlyClassic
      ? 'bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#808080] border-b-[#808080]'
      : isFlowerMode
        ? 'bg-gradient-to-b from-[#E5F7D3] via-[#C6EAAD] to-[#98D47C] text-emerald-950 border border-[#4E9640] rounded-lg'
        : isAero
          ? 'bg-gradient-to-b from-[#E1F0FF] via-[#C2DDF7] to-[#9BC1E8] text-slate-900 border border-[#4B7FB0] rounded-lg'
          : isFluentDark
            ? 'bg-[#1D222B] text-slate-100 border border-white/15 rounded-xl'
            : 'bg-[#F3F6FA] text-slate-900 border border-slate-300 rounded-xl';

  return (
    <div
      data-testid="minesweeper-app"
      tabIndex={0}
      className={`h-full flex flex-col select-none text-xs relative overflow-auto outline-none ${wrapperCls}`}
      onClick={() => menuOpen && setMenuOpen(false)}
      onPointerUp={() => setIsPressing(false)}
      onKeyDown={(e) => {
        if (e.key === 'Shift' && xyzzyBufRef.current === 'xyzzy') {
          setXyzzyActive((v) => !v);
          xyzzyBufRef.current = '';
          return;
        }
        if (e.key.length === 1) {
          xyzzyBufRef.current = (xyzzyBufRef.current + e.key.toLowerCase()).slice(-5);
        }
      }}
    >
      {/* Legendary `xyzzy` + Shift 2x2 pixel mine-peek indicator (white = safe, black = mine) */}
      {xyzzyActive && (
        <span
          data-testid="minesweeper-xyzzy-pixel"
          title="xyzzy active (click to toggle off)"
          onClick={() => setXyzzyActive(false)}
          className="fixed top-0 left-0 w-[3px] h-[3px] z-[12000] cursor-pointer"
          style={{
            background:
              hoveredCell && board[hoveredCell.r]?.[hoveredCell.c]?.mine ? '#000000' : '#FFFFFF',
          }}
        />
      )}
      <style>{`
        @keyframes ms-pop { 0% { transform: scale(0.86); opacity: 0.7; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes ms-boom { 0% { box-shadow: inset 0 0 0 0 rgba(254,240,138,0.9), 0 0 0 0 rgba(239,68,68,0.85); } 100% { box-shadow: inset 0 0 0 12px rgba(254,240,138,0), 0 0 0 18px rgba(239,68,68,0); } }
        .ms-reveal-pop { animation: ms-pop 120ms ease-out; }
        .ms-boom-ring { animation: ms-boom 520ms ease-out; }
      `}</style>
      {/* Classic Menu Bar (hidden in compact mobile view) */}
      {!compact && (
        <div
          className={`shrink-0 px-2 py-0.5 border-b flex items-center gap-2 relative ${
            isFluentDark ? 'border-white/12 bg-[#161B22]' : 'border-black/15 bg-black/5'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="px-2 py-0.5 hover:bg-[#0054E3] hover:text-white rounded-sm cursor-pointer font-medium"
            >
              {isFa ? 'بازی' : 'Game'}
            </button>
            {menuOpen && (
              <div
                className={`absolute left-0 top-full mt-0.5 w-52 shadow-xl border z-30 py-1 ${
                  isFluentDark ? 'bg-[#252A33] border-white/15 text-slate-100' : 'bg-white border-slate-300 text-black'
                }`}
              >
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer flex justify-between"
                >
                  <span>{isFa ? 'بازی جدید' : 'New Game'}</span>
                  <span className="opacity-60 text-[10px]">F2</span>
                </button>
                <div className="my-1 border-t border-current/15" />
                {(['beginner', 'intermediate', 'expert'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => startNewGame(PRESETS[d], d)}
                    className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer flex justify-between"
                  >
                    <span>{isFa ? PRESETS[d].labelFa : PRESETS[d].labelEn}</span>
                    {difficulty === d && <span>*</span>}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCustomDraft(dims);
                    setCustomOpen(true);
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer"
                >
                  {isFa ? 'دلخواه...' : 'Custom...'}
                </button>
                <div className="my-1 border-t border-current/15" />
                <button
                  type="button"
                  onClick={() => {
                    setMarksEnabled((m) => !m);
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer flex justify-between"
                >
                  <span>{isFa ? 'علامت سوال (?)' : 'Marks (?)'}</span>
                  <span>{marksEnabled ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScoresOpen(true);
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1 hover:bg-[#0054E3] hover:text-white cursor-pointer"
                >
                  {isFa ? 'بهترین زمان‌ها...' : 'Best Times...'}
                </button>
              </div>
            )}
          </div>
          <div className="ml-auto flex items-center gap-1">
            {isAero && (
              <button
                type="button"
                data-testid="minesweeper-flowers-toggle"
                onClick={() => setAeroTheme((t) => (t === 'mines' ? 'flowers' : 'mines'))}
                className={`px-2 py-0.5 text-[10.5px] rounded cursor-pointer border font-semibold ${
                  isFlowerMode
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-sky-100 text-sky-900 border-sky-400 hover:bg-white'
                }`}
              >
                {isFlowerMode
                  ? isFa ? 'حالت: گل‌ها' : 'View: Flowers'
                  : isFa ? 'حالت: مین‌ها' : 'View: Mines'}
              </button>
            )}
            {(['beginner', 'intermediate', 'expert'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => startNewGame(PRESETS[d], d)}
                className={`px-2 py-0.5 text-[10.5px] rounded cursor-pointer ${
                  difficulty === d
                    ? 'bg-[#0067C0] text-white font-semibold'
                    : isFluentDark
                      ? 'hover:bg-white/10'
                      : 'hover:bg-black/10'
                }`}
              >
                {d === 'beginner' ? '9x9' : d === 'intermediate' ? '16x16' : '30x16'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Board Area */}
      <div className="flex-1 flex flex-col items-center justify-start p-2.5 gap-2 overflow-auto">
        {/* Top HUD Strip: Mines Counter | Smiley | Timer */}
        <div
          className={`w-full max-w-fit flex items-center justify-between gap-4 px-2.5 py-1.5 ${
            isClassic
              ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-[#808080] border-r-2 border-b-2 border-r-white border-b-white'
              : isAero
                ? 'bg-white/55 border border-[#5B8AB6]/60 rounded-lg shadow-inner'
                : isFluentDark
                  ? 'bg-[#12161E] border border-white/12 rounded-xl'
                  : 'bg-white border border-slate-300 rounded-xl shadow-sm'
          }`}
        >
          <SevenSegCounter value={dims.mines - flagCount} />
          <button
            type="button"
            onClick={() => startNewGame()}
            title={isFa ? 'شروع مجدد' : 'New Game'}
            aria-label="Reset game"
            className={`w-8 h-8 flex items-center justify-center cursor-pointer active:scale-95 ${
              isClassic
                ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#808080] border-b-[#808080]'
                : isAero
                  ? 'bg-gradient-to-b from-white to-sky-100 border border-[#5B8AB6] rounded-md shadow'
                  : isFluentDark
                    ? 'bg-white/10 hover:bg-white/18 rounded-lg'
                    : 'bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-300'
            }`}
          >
            <SmileySvg mood={smileyMood} />
          </button>
          <SevenSegCounter value={seconds} />
        </div>

        {/* Touch-Friendly Dig | Flag Switcher */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTouchMode('dig')}
            className={`px-3 ${compact ? 'min-h-[42px] min-w-[96px]' : 'py-1'} rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
              touchMode === 'dig'
                ? 'bg-[#0067C0] text-white border-[#0054A3]'
                : isFluentDark
                  ? 'bg-white/8 text-slate-200 border-white/12'
                  : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            <MineSvg size={13} />
            <span>{isFa ? 'حفاری' : 'Dig'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTouchMode('flag')}
            className={`px-3 ${compact ? 'min-h-[42px] min-w-[96px]' : 'py-1'} rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
              touchMode === 'flag'
                ? 'bg-rose-600 text-white border-rose-700'
                : isFluentDark
                  ? 'bg-white/8 text-slate-200 border-white/12'
                  : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            <FlagSvg size={13} />
            <span>{isFa ? 'پرچم' : 'Flag'}</span>
          </button>
          {compact && (
            <button
              type="button"
              onClick={() => setScoresOpen(true)}
              className="min-h-[42px] px-3 rounded-lg bg-white/10 border border-white/15 text-[11px] font-semibold cursor-pointer"
            >
              {isFa ? 'رکوردها' : 'Best'}
            </button>
          )}
        </div>

        {newBestMsg && (
          <div className="px-3 py-1 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 font-bold text-[11px]">
            {newBestMsg}
          </div>
        )}

        {/* Minefield Grid */}
          <div
            className={`overflow-auto max-w-full ${
              isXpLuna
                ? 'p-1 bg-[#D6DFF7] border-2 border-[#7F9DB9] rounded-sm shadow-inner'
                : isEarlyClassic
                  ? 'border-t-2 border-l-2 border-[#808080] border-r-2 border-b-2 border-r-white border-b-white bg-[#BDBDBD]'
                  : isFlowerMode
                    ? 'p-1.5 rounded-lg bg-[#3F8034]/35 border border-[#4E9640] shadow-inner'
                    : isAero
                      ? 'p-1.5 rounded-lg bg-[#3A6D9C]/35 border border-[#4B7FB0]/80 shadow-inner'
                      : isFluentDark
                        ? 'p-1.5 rounded-xl bg-[#0F131A] border border-white/12'
                        : 'p-1.5 rounded-xl bg-slate-200 border border-slate-300 shadow-sm'
            }`}
          >
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${dims.cols}, ${cellPx}px)`,
              gap: isClassic ? (isXpLuna ? 1 : 0) : 2,
            }}
          >
            {board.map((row, r) =>
              row.map((cell, c) => {
                const unrevealedCls = isXpLuna
                  ? 'bg-gradient-to-b from-[#FFFFFF] via-[#ECE9D8] to-[#D4D0C8] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#7F9DB9] border-b-[#7F9DB9] hover:from-[#F0F7FF] hover:to-[#DCE8F8]'
                  : isEarlyClassic
                    ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#808080] border-b-[#808080] hover:bg-[#CACACA]'
                    : isFlowerMode
                      ? 'bg-gradient-to-b from-[#8CE06C] via-[#5FB744] to-[#3D8D29] border border-[#286819] rounded-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-110'
                      : isAero
                        ? 'bg-gradient-to-b from-[#8CC4F5] via-[#3F89CF] to-[#1D5B9E] border border-[#153D6E] rounded-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:brightness-115'
                        : isFluentDark
                          ? 'bg-[#2C3442] hover:bg-[#3A4558] rounded-[4px] border border-white/10 shadow-sm'
                          : 'bg-gradient-to-b from-[#FFFFFF] to-[#CBD5E1] hover:from-sky-100 hover:to-sky-200 rounded-[4px] border border-slate-400/70 shadow-sm';

                const revealedCls = cell.exploded
                  ? 'bg-[#EF4444] ms-boom-ring'
                  : isXpLuna
                    ? 'bg-[#F3F6FB] border border-[#C6D3F7] ms-reveal-pop'
                    : isEarlyClassic
                      ? 'bg-[#C0C0C0] border border-[#9E9E9E]'
                      : isFlowerMode
                        ? 'bg-[#F4FCEB] border border-[#BBD9A2] rounded-[3px] ms-reveal-pop'
                        : isAero
                          ? 'bg-gradient-to-b from-[#F4F9FF] to-[#DFECFA] border border-[#B4CCE4] rounded-[3px] ms-reveal-pop'
                          : isFluentDark
                            ? 'bg-[#171B22] border border-white/5 rounded-[4px] ms-reveal-pop'
                            : 'bg-white border border-slate-200 rounded-[4px] ms-reveal-pop';

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    data-testid={`mine-cell-${r}-${c}`}
                    onMouseEnter={() => setHoveredCell({ r, c })}
                    onMouseLeave={() => setHoveredCell((cur) => (cur && cur.r === r && cur.c === c ? null : cur))}
                    onPointerDown={(e) => {
                      if (e.button === 0 && !cell.revealed && !cell.flagged) setIsPressing(true);
                    }}
                    onClick={() => handleCellClick(r, c)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      handleToggleFlag(r, c);
                    }}
                    style={{
                      width: cellPx,
                      height: cellPx,
                      color: isFluentDark ? NUM_COLORS_DARK[cell.adj] : NUM_COLORS[cell.adj],
                    }}
                    className={`relative overflow-hidden flex items-center justify-center font-black text-[13px] leading-none cursor-pointer ${
                      cell.revealed ? revealedCls : unrevealedCls
                    }`}
                  >
                    {!cell.revealed && isAero && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[48%] pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 100%)',
                        }}
                      />
                    )}
                    {cell.revealed ? (
                      cell.mine ? (
                        isFlowerMode ? (
                          <FlowerSvg size={cellPx - 7} exploded={cell.exploded} />
                        ) : (
                          <MineSvg size={cellPx - 9} aero3d={isAero} />
                        )
                      ) : cell.adj > 0 ? (
                        cell.adj
                      ) : null
                    ) : cell.wrongFlag ? (
                      <span className="text-red-600 font-black text-xs relative z-10">X</span>
                    ) : cell.flagged ? (
                      <span className="relative z-10">
                        <FlagSvg size={cellPx - 10} />
                      </span>
                    ) : cell.question ? (
                      <span className={`relative z-10 font-bold ${isAero ? 'text-white drop-shadow' : ''}`}>?</span>
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      </div>

      {/* Custom Board Modal */}
      {customOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setCustomOpen(false)}
        >
          <div
            className="w-72 bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3.5 space-y-2.5 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold">{isFa ? 'ابعاد دلخواه زمین بازی' : 'Custom Field'}</div>
            <label className="flex items-center justify-between gap-2">
              <span>{isFa ? 'ارتفاع (۸ تا ۲۰):' : 'Height (8-20):'}</span>
              <input
                type="number"
                min={8}
                max={20}
                value={customDraft.rows}
                onChange={(e) => setCustomDraft({ ...customDraft, rows: Number(e.target.value) })}
                className="w-20 px-2 py-0.5 bg-white border border-slate-500"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>{isFa ? 'عرض (۸ تا ۳۰):' : 'Width (8-30):'}</span>
              <input
                type="number"
                min={8}
                max={30}
                value={customDraft.cols}
                onChange={(e) => setCustomDraft({ ...customDraft, cols: Number(e.target.value) })}
                className="w-20 px-2 py-0.5 bg-white border border-slate-500"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>{isFa ? 'تعداد مین:' : 'Mines:'}</span>
              <input
                type="number"
                min={5}
                max={200}
                value={customDraft.mines}
                onChange={(e) => setCustomDraft({ ...customDraft, mines: Number(e.target.value) })}
                className="w-20 px-2 py-0.5 bg-white border border-slate-500"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const rows = Math.max(8, Math.min(20, Math.floor(customDraft.rows) || 9));
                  const cols = Math.max(8, Math.min(30, Math.floor(customDraft.cols) || 9));
                  const maxMines = Math.max(5, rows * cols - 10);
                  const mines = Math.max(5, Math.min(maxMines, Math.floor(customDraft.mines) || 10));
                  startNewGame({ rows, cols, mines }, 'custom');
                  setCustomOpen(false);
                }}
                className="px-3 py-1 bg-[#0067C0] text-white font-semibold rounded-sm cursor-pointer"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="px-3 py-1 bg-slate-200 border border-slate-400 rounded-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Best Times Hall of Fame Modal */}
      {scoresOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-40"
          onPointerDown={() => setScoresOpen(false)}
        >
          <div
            className="w-80 bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl p-3.5 space-y-2.5 text-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="font-bold">{isFa ? 'بهترین زمان‌های مین‌روب' : 'Fastest Mine Sweepers'}</div>
            <div className="bg-white border border-slate-400 p-2.5 space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between">
                <span>Beginner:</span>
                <span>{scores.minesweeper.beginner ? `${scores.minesweeper.beginner.time}s (${scores.minesweeper.beginner.name})` : '---'}</span>
              </div>
              <div className="flex justify-between">
                <span>Intermediate:</span>
                <span>{scores.minesweeper.intermediate ? `${scores.minesweeper.intermediate.time}s (${scores.minesweeper.intermediate.name})` : '---'}</span>
              </div>
              <div className="flex justify-between">
                <span>Expert:</span>
                <span>{scores.minesweeper.expert ? `${scores.minesweeper.expert.time}s (${scores.minesweeper.expert.name})` : '---'}</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={resetArcadeScores}
                className="px-2.5 py-1 bg-rose-100 text-rose-700 border border-rose-300 rounded-sm cursor-pointer font-semibold"
              >
                {isFa ? 'پاک‌کردن رکوردها' : 'Reset Scores'}
              </button>
              <button
                type="button"
                onClick={() => setScoresOpen(false)}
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
