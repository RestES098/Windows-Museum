/**
 * Phase 5E-1: Authentic `Reversi 1985` (`reversi.exe`) — Windows 1.0's First Game
 * - Classic 1985/1992 8x8 board with crisp inline SVG black/white discs
 * - Real Minimax + Alpha-Beta Pruning AI (Beginner depth 1, Intermediate depth 3, Master depth 4)
 *   with classic corner/edge positional weighting matrix
 * - Legal-move dots, automatic Pass detection, Undo, Hint, persistent wins in `arcadeScoresStore`
 * - Zero Unicode emojis.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSystem } from '../../kernel/system';
import { Z_LAYERS } from '../../kernel/zLayers';
import {
  playArcadeSfx,
  recordReversiWin,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

export const REVERSI_OPEN_EVENT = 'wes:open-reversi';

export function openReversi(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(REVERSI_OPEN_EVENT));
}

type CellVal = 0 | 1 | 2; // 0=empty, 1=player(black/blue), 2=ai(white/red)
type AiLevel = 'beginner' | 'intermediate' | 'master';

const DIRS: Array<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

const WEIGHTS = [
  [120, -20, 20,  5,  5, 20, -20, 120],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [ 20,  -5, 15,  3,  3, 15,  -5,  20],
  [  5,  -5,  3,  3,  3,  3,  -5,   5],
  [  5,  -5,  3,  3,  3,  3,  -5,   5],
  [ 20,  -5, 15,  3,  3, 15,  -5,  20],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [120, -20, 20,  5,  5, 20, -20, 120],
];

function createInitialBoard(): CellVal[][] {
  const b: CellVal[][] = Array.from({ length: 8 }, () => Array<CellVal>(8).fill(0));
  b[3][3] = 2;
  b[3][4] = 1;
  b[4][3] = 1;
  b[4][4] = 2;
  return b;
}

function cloneBoard(b: CellVal[][]): CellVal[][] {
  return b.map((row) => [...row]);
}

function getFlips(board: CellVal[][], r: number, c: number, player: 1 | 2): Array<[number, number]> {
  if (board[r][c] !== 0) return [];
  const opp: CellVal = player === 1 ? 2 : 1;
  const flips: Array<[number, number]> = [];
  for (const [dr, dc] of DIRS) {
    const line: Array<[number, number]> = [];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === opp) {
      line.push([nr, nc]);
      nr += dr;
      nc += dc;
    }
    if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === player) {
      flips.push(...line);
    }
  }
  return flips;
}

function getValidMoves(board: CellVal[][], player: 1 | 2): Array<{ r: number; c: number; flips: Array<[number, number]> }> {
  const moves: Array<{ r: number; c: number; flips: Array<[number, number]> }> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const flips = getFlips(board, r, c, player);
      if (flips.length > 0) moves.push({ r, c, flips });
    }
  }
  return moves;
}

function applyMove(board: CellVal[][], r: number, c: number, player: 1 | 2, flips: Array<[number, number]>): CellVal[][] {
  const next = cloneBoard(board);
  next[r][c] = player;
  for (const [fr, fc] of flips) next[fr][fc] = player;
  return next;
}

function countDiscs(board: CellVal[][]): { p1: number; p2: number } {
  let p1 = 0;
  let p2 = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === 1) p1++;
      else if (board[r][c] === 2) p2++;
    }
  }
  return { p1, p2 };
}

function evaluateBoard(board: CellVal[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === 2) score += WEIGHTS[r][c];
      else if (board[r][c] === 1) score -= WEIGHTS[r][c];
    }
  }
  return score;
}

function minimax(
  board: CellVal[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  const player: 1 | 2 = maximizing ? 2 : 1;
  const moves = getValidMoves(board, player);
  if (depth === 0 || moves.length === 0) {
    const oppMoves = getValidMoves(board, maximizing ? 1 : 2);
    if (moves.length === 0 && oppMoves.length === 0) {
      const { p1, p2 } = countDiscs(board);
      return (p2 - p1) * 1000;
    }
    if (depth === 0) return evaluateBoard(board);
    return minimax(board, depth - 1, alpha, beta, !maximizing);
  }
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const val = minimax(applyMove(board, m.r, m.c, 2, m.flips), depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const val = minimax(applyMove(board, m.r, m.c, 1, m.flips), depth - 1, alpha, beta, true);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

function chooseAiMove(board: CellVal[][], level: AiLevel): { r: number; c: number; flips: Array<[number, number]> } | null {
  const moves = getValidMoves(board, 2);
  if (moves.length === 0) return null;
  if (level === 'beginner') {
    const sorted = [...moves].sort((a, b) => b.flips.length - a.flips.length);
    return Math.random() < 0.45 ? moves[Math.floor(Math.random() * moves.length)] : sorted[0];
  }
  const depth = level === 'intermediate' ? 2 : 3;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const score = minimax(applyMove(board, m.r, m.c, 2, m.flips), depth, -Infinity, Infinity, false);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export const ReversiGameSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [board, setBoard] = useState<CellVal[][]>(createInitialBoard);
  const [history, setHistory] = useState<CellVal[][][]>([]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [level, setLevel] = useState<AiLevel>('intermediate');
  const [showHints, setShowHints] = useState(true);
  const [hintCell, setHintCell] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [gameOver, setGameOver] = useState(false);

  const aiTimerRef = useRef<number | null>(null);

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAiTimer, [clearAiTimer]);

  const counts = useMemo(() => countDiscs(board), [board]);
  const playerMoves = useMemo(() => getValidMoves(board, 1), [board]);
  const playerMoveMap = useMemo(
    () => new Map(playerMoves.map((m) => [`${m.r}-${m.c}`, m])),
    [playerMoves],
  );

  const finishGame = useCallback(
    (finalBoard: CellVal[][]) => {
      const c = countDiscs(finalBoard);
      setGameOver(true);
      if (c.p1 > c.p2) {
        recordReversiWin(c.p1 - c.p2);
        playArcadeSfx('win');
        setStatusMsg(isFa ? `شما بردید! (${c.p1} در برابر ${c.p2})` : `You win! ${c.p1} to ${c.p2}`);
      } else if (c.p2 > c.p1) {
        setStatusMsg(isFa ? `هوش مصنوعی برد (${c.p2} در برابر ${c.p1})` : `Windows AI wins ${c.p2} to ${c.p1}`);
      } else {
        setStatusMsg(isFa ? `مساوی شد! (${c.p1} - ${c.p2})` : `Draw! ${c.p1} - ${c.p2}`);
      }
    },
    [isFa],
  );

  // Trigger AI turn cleanly
  useEffect(() => {
    if (gameOver || turn !== 2) return;
    clearAiTimer();
    aiTimerRef.current = window.setTimeout(() => {
      const move = chooseAiMove(board, level);
      if (!move) {
        if (getValidMoves(board, 1).length === 0) {
          finishGame(board);
        } else {
          setStatusMsg(isFa ? 'نوبت AI رد شد (Pass).' : 'Windows AI has no moves — Pass.');
          setTurn(1);
        }
        return;
      }
      const next = applyMove(board, move.r, move.c, 2, move.flips);
      playArcadeSfx('reversi-flip');
      setBoard(next);
      const nextP1 = getValidMoves(next, 1);
      const nextP2 = getValidMoves(next, 2);
      if (nextP1.length === 0 && nextP2.length === 0) {
        finishGame(next);
      } else if (nextP1.length === 0) {
        setStatusMsg(isFa ? 'حرکتی ندارید — نوبت دوباره AI.' : 'No legal moves — Pass to AI.');
        setTurn(2);
      } else {
        setStatusMsg('');
        setTurn(1);
      }
    }, 360);
    return clearAiTimer;
  }, [board, clearAiTimer, finishGame, gameOver, isFa, level, turn]);

  const handlePlayerMove = (r: number, c: number) => {
    if (gameOver || turn !== 1) return;
    const move = playerMoveMap.get(`${r}-${c}`);
    if (!move) return;
    setHistory((h) => [...h.slice(-24), cloneBoard(board)]);
    const next = applyMove(board, r, c, 1, move.flips);
    playArcadeSfx('reversi-flip');
    setBoard(next);
    setHintCell(null);
    const nextP2 = getValidMoves(next, 2);
    const nextP1 = getValidMoves(next, 1);
    if (nextP2.length === 0 && nextP1.length === 0) {
      finishGame(next);
    } else if (nextP2.length === 0) {
      setStatusMsg(isFa ? 'AI حرکتی ندارد — نوبت شما.' : 'AI passes — your turn!');
      setTurn(1);
    } else {
      setStatusMsg(isFa ? 'در حال فکر کردن AI...' : 'Windows AI thinking...');
      setTurn(2);
    }
  };

  const resetGame = () => {
    clearAiTimer();
    setBoard(createInitialBoard());
    setHistory([]);
    setTurn(1);
    setHintCell(null);
    setGameOver(false);
    setStatusMsg('');
  };

  const handleUndo = () => {
    if (history.length === 0 || turn !== 1) return;
    clearAiTimer();
    const last = history[history.length - 1];
    setBoard(last);
    setHistory((h) => h.slice(0, -1));
    setGameOver(false);
    setHintCell(null);
    setStatusMsg('');
  };

  const handleHint = () => {
    if (turn !== 1 || playerMoves.length === 0) return;
    const best = [...playerMoves].sort(
      (a, b) => WEIGHTS[b.r][b.c] + b.flips.length * 4 - (WEIGHTS[a.r][a.c] + a.flips.length * 4),
    )[0];
    setHintCell(`${best.r}-${best.c}`);
  };

  const cellPx = compact ? 38 : 48;

  return (
    <div data-testid="reversi-surface" className="flex-1 min-h-0 flex flex-col bg-[#E5E7EB] text-black text-xs select-none overflow-auto">
      <div className="shrink-0 px-2.5 py-1.5 bg-[#C0C0C0] border-b border-[#808080] flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={resetGame} className={`px-2.5 py-1 bg-[#DFDFDF] border border-black font-semibold cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'جدید' : 'New'}
        </button>
        <button type="button" onClick={handleUndo} disabled={history.length === 0 || turn !== 1} className={`px-2.5 py-1 bg-[#DFDFDF] border border-black cursor-pointer disabled:opacity-45 ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'برگشت' : 'Undo'}
        </button>
        <button type="button" onClick={handleHint} className={`px-2.5 py-1 bg-[#DFDFDF] border border-black cursor-pointer ${compact ? 'min-h-[38px]' : ''}`}>
          {isFa ? 'راهنما' : 'Hint'}
        </button>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value as AiLevel)}
          className={`px-1.5 py-1 bg-white border border-black text-[11px] ${compact ? 'min-h-[38px]' : ''}`}
        >
          <option value="beginner">{isFa ? 'مبتدی' : 'Beginner'}</option>
          <option value="intermediate">{isFa ? 'متوسط' : 'Intermediate'}</option>
          <option value="master">{isFa ? 'استاد' : 'Master'}</option>
        </select>
        {!compact && (
          <label className="ml-auto inline-flex items-center gap-1 text-[11px] cursor-pointer">
            <input type="checkbox" checked={showHints} onChange={(e) => setShowHints(e.target.checked)} />
            <span>{isFa ? 'نقطه مجاز' : 'Show Legal'}</span>
          </label>
        )}
      </div>

      {/* Scoreboard */}
      <div className="shrink-0 px-3 py-1.5 bg-white border-b border-black flex items-center justify-between font-mono text-[11.5px]">
        <span className="font-bold">{isFa ? `شما (سیاه): ${counts.p1}` : `You (Black): ${counts.p1}`}</span>
        <span className="text-[10.5px] opacity-75">
          {isFa ? `بردها: ${scores.reversi.wins}` : `Wins: ${scores.reversi.wins}`}
        </span>
        <span className="font-bold text-rose-700">{isFa ? `ویندوز: ${counts.p2}` : `AI (White): ${counts.p2}`}</span>
      </div>

      {statusMsg && (
        <div className="shrink-0 px-3 py-1 bg-[#FEF08A] text-black border-b border-black text-center font-bold text-[11px]">
          {statusMsg}
        </div>
      )}

      {/* 8x8 Classic Green Board */}
      <div className="flex-1 flex items-center justify-center p-2.5 overflow-auto">
        <div
          className="grid bg-black gap-[1px] p-[2px] border-2 border-black shadow-lg"
          style={{ gridTemplateColumns: `repeat(8, ${cellPx}px)` }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r}-${c}`;
              const isLegal = turn === 1 && playerMoveMap.has(key);
              const isHint = hintCell === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePlayerMove(r, c)}
                  style={{ width: cellPx, height: cellPx }}
                  className={`flex items-center justify-center cursor-pointer transition-colors ${
                    isHint ? 'bg-[#FDE047]' : 'bg-[#008000] hover:bg-[#009900]'
                  }`}
                >
                  {cell === 1 && (
                    <svg width={cellPx - 10} height={cellPx - 10} viewBox="0 0 32 32" aria-hidden="true">
                      <circle cx="16" cy="16" r="13" fill="#111827" stroke="#000000" strokeWidth="1.5" />
                      <circle cx="12" cy="12" r="3" fill="#475569" opacity="0.6" />
                    </svg>
                  )}
                  {cell === 2 && (
                    <svg width={cellPx - 10} height={cellPx - 10} viewBox="0 0 32 32" aria-hidden="true">
                      <circle cx="16" cy="16" r="13" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
                      <circle cx="12" cy="12" r="3" fill="#FFFFFF" />
                    </svg>
                  )}
                  {cell === 0 && isLegal && showHints && (
                    <span className="w-2.5 h-2.5 rounded-full bg-black/45" />
                  )}
                </button>
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
};

export const ReversiApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(REVERSI_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(REVERSI_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const isWin1 = era === '1.0';

  return (
    <div
      data-testid="reversi-app"
      className="fixed inset-0 flex items-center justify-center p-2 sm:p-4 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 32 }}
    >
      <div className="pointer-events-auto flex flex-col w-[450px] max-w-[96vw] max-h-[88dvh] overflow-hidden border-2 border-black bg-[#C0C0C0] shadow-[5px_5px_0_rgba(0,0,0,0.45)]">
        <div
          className="px-3 py-1.5 flex items-center justify-between text-xs font-bold text-white select-none"
          style={{ background: isWin1 ? '#008080' : '#000080' }}
        >
          <span>{isFa ? 'رورسی ۱۹۸۵ (Reversi)' : 'Reversi (1985)'}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-1.5 bg-white text-black font-bold cursor-pointer"
          >
            x
          </button>
        </div>
        <ReversiGameSurface />
      </div>
    </div>
  );
};
