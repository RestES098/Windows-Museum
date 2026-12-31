/**
 * Phase 5F-2C-Ultra: Console-Grade 3D-Orbit `Chess Titans` (`Chess.exe`)
 * - True 3D perspective orbit/tilt camera (`project3D`) with smooth spring interpolation:
 *     - Camera Orbit `-35..+35 deg` + `180 deg` Flip Board (slider + right-drag)
 *     - Camera Tilt `22 deg` Top-Down <-> `48 deg` Classic 3D <-> `64 deg` Low Cinematic
 * - Exact convex-quad point-in-polygon hit-testing (accurate at ANY angle/orbit/flip)
 * - Thick beveled 3D tabletop slab with depth-sorted side faces + engraved A-H / 1-8 rim
 * - 3 authentic materials: `Aero Crystal Glass`, `Porcelain & Marble`, `Carved Oak Wood`
 *   with subtle inverted piece mirror reflections on Glass & Porcelain squares!
 * - Strict back-to-front Painter's Algorithm depth sorting with clean Rank 1/Rank 2 spacing
 * - Sculpted 3D volumetric Staunton pieces + 3D pick-up lift & parabolic arc glide
 * - `vs Computer` (Opening Book + 3-level Alpha-Beta AI) AND `2 Players (Pass & Play)`
 * - Zero Unicode emojis or UI dingbats — pure crisp inline SVGs & Canvas geometry.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppSpecificIcon } from '../../components/AppSpecificIcons';
import { useRealismStore } from '../../components/realismStore';
import { useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import { claimTopZIndex } from '../../system/windowStackStore';
import {
  playArcadeSfx,
  recordChessTitansResult,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

export const CHESS_TITANS_OPEN_EVENT = 'wes:open-chess-titans';

export function openChessTitans(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHESS_TITANS_OPEN_EVENT));
}

type Side = 'w' | 'b';
type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
type MaterialId = 'glass' | 'marble' | 'wood';
type Difficulty = 'novice' | 'club' | 'master';
type GameMode = 'ai' | 'pvp';

interface Piece {
  type: PieceType;
  side: Side;
}

interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

interface ChessMove {
  from: number;
  to: number;
  promo?: PieceType;
  capture?: boolean;
  enPassant?: boolean;
  castle?: 'K' | 'Q';
}

interface ChessState {
  board: Array<Piece | null>;
  turn: Side;
  castling: CastlingRights;
  enPassant: number | null;
  halfmove: number;
  fullmove: number;
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  lastMove: { from: number; to: number } | null;
  sanLog: string[];
}

interface AnimState {
  piece: Piece;
  from: number;
  to: number;
  startMs: number;
  durationMs: number;
}

interface Vec2 {
  x: number;
  y: number;
}

interface ProjectedPt {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

interface Camera3D {
  project: (wx: number, wy: number, wz: number) => ProjectedPt;
  yawRad: number;
  pitchRad: number;
}

const FILES = 'abcdefgh';
const PIECE_VAL: Record<PieceType, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const MAT_VAL: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

const PST_PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];
const PST_KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 12, 16, 16, 12, 0, -30,
  -30, 6, 16, 22, 22, 16, 6, -30,
  -30, 0, 16, 22, 22, 16, 0, -30,
  -30, 6, 12, 16, 16, 12, 6, -30,
  -40, -20, 0, 6, 6, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];
const PST_BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 8, 12, 12, 8, 0, -10,
  -10, 6, 8, 12, 12, 8, 6, -10,
  -10, 0, 12, 12, 12, 12, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];
const PST_ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0,
  6, 10, 10, 10, 10, 10, 10, 6,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 6, 6, 0, 0, 0,
];
const PST_QUEEN = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];
const PST_KING = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

function pstBonus(piece: Piece, idx: number): number {
  const mirror = piece.side === 'w' ? idx : (7 - (idx >> 3)) * 8 + (idx & 7);
  switch (piece.type) {
    case 'p': return PST_PAWN[mirror];
    case 'n': return PST_KNIGHT[mirror];
    case 'b': return PST_BISHOP[mirror];
    case 'r': return PST_ROOK[mirror];
    case 'q': return PST_QUEEN[mirror];
    case 'k': return PST_KING[mirror];
  }
}

function createInitialState(): ChessState {
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Array<Piece | null> = Array(64).fill(null);
  for (let c = 0; c < 8; c += 1) {
    board[c] = { type: back[c], side: 'b' };
    board[8 + c] = { type: 'p', side: 'b' };
    board[48 + c] = { type: 'p', side: 'w' };
    board[56 + c] = { type: back[c], side: 'w' };
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfmove: 0,
    fullmove: 1,
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    sanLog: [],
  };
}

function opposite(side: Side): Side {
  return side === 'w' ? 'b' : 'w';
}

function sqName(idx: number): string {
  return `${FILES[idx & 7]}${8 - (idx >> 3)}`;
}

function findKing(board: Array<Piece | null>, side: Side): number {
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (p && p.side === side && p.type === 'k') return i;
  }
  return -1;
}

function isSquareAttacked(board: Array<Piece | null>, sq: number, bySide: Side): boolean {
  const r = sq >> 3;
  const c = sq & 7;
  const pRow = bySide === 'w' ? r + 1 : r - 1;
  if (pRow >= 0 && pRow < 8) {
    if (c > 0) {
      const p = board[pRow * 8 + c - 1];
      if (p && p.side === bySide && p.type === 'p') return true;
    }
    if (c < 7) {
      const p = board[pRow * 8 + c + 1];
      if (p && p.side === bySide && p.type === 'p') return true;
    }
  }
  const kn = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of kn) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p && p.side === bySide && p.type === 'n') return true;
    }
  }
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p && p.side === bySide && p.type === 'k') return true;
      }
    }
  }
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.side === bySide && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.side === bySide && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return false;
}

function isKingInCheck(board: Array<Piece | null>, side: Side): boolean {
  const k = findKing(board, side);
  return k >= 0 ? isSquareAttacked(board, k, opposite(side)) : false;
}

function applyMoveRaw(state: ChessState, mv: ChessMove): { board: Array<Piece | null>; captured: PieceType | null } {
  const board = state.board.slice();
  const mover = board[mv.from];
  if (!mover) return { board, captured: null };
  let captured: PieceType | null = board[mv.to]?.type ?? null;
  if (mv.enPassant) {
    const capSq = mover.side === 'w' ? mv.to + 8 : mv.to - 8;
    captured = board[capSq]?.type ?? 'p';
    board[capSq] = null;
  }
  board[mv.from] = null;
  board[mv.to] = mv.promo ? { type: mv.promo, side: mover.side } : mover;
  if (mv.castle) {
    const row = mover.side === 'w' ? 7 : 0;
    if (mv.castle === 'K') {
      board[row * 8 + 5] = board[row * 8 + 7];
      board[row * 8 + 7] = null;
    } else {
      board[row * 8 + 3] = board[row * 8];
      board[row * 8] = null;
    }
  }
  return { board, captured };
}

function generateLegalMoves(state: ChessState): ChessMove[] {
  const side = state.turn;
  const enemy = opposite(side);
  const moves: ChessMove[] = [];
  const board = state.board;

  const pushIfSafe = (mv: ChessMove) => {
    const { board: nextBoard } = applyMoveRaw(state, mv);
    if (!isKingInCheck(nextBoard, side)) moves.push(mv);
  };

  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p || p.side !== side) continue;
    const r = i >> 3;
    const c = i & 7;
    if (p.type === 'p') {
      const dir = side === 'w' ? -1 : 1;
      const startRow = side === 'w' ? 6 : 1;
      const promoRow = side === 'w' ? 0 : 7;
      const nr = r + dir;
      if (nr >= 0 && nr < 8) {
        const fwd = nr * 8 + c;
        if (!board[fwd]) {
          if (nr === promoRow) {
            (['q', 'r', 'b', 'n'] as PieceType[]).forEach((pr) => pushIfSafe({ from: i, to: fwd, promo: pr }));
          } else {
            pushIfSafe({ from: i, to: fwd });
            if (r === startRow) {
              const fwd2 = (r + dir * 2) * 8 + c;
              if (!board[fwd2]) pushIfSafe({ from: i, to: fwd2 });
            }
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc < 0 || nc > 7) continue;
          const cap = nr * 8 + nc;
          if (board[cap] && board[cap]!.side === enemy) {
            if (nr === promoRow) {
              (['q', 'r', 'b', 'n'] as PieceType[]).forEach((pr) => pushIfSafe({ from: i, to: cap, promo: pr, capture: true }));
            } else {
              pushIfSafe({ from: i, to: cap, capture: true });
            }
          } else if (state.enPassant === cap) {
            pushIfSafe({ from: i, to: cap, capture: true, enPassant: true });
          }
        }
      }
    } else if (p.type === 'n') {
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const to = nr * 8 + nc;
        if (!board[to] || board[to]!.side === enemy) pushIfSafe({ from: i, to, capture: Boolean(board[to]) });
      }
    } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
      const dirs: number[][] = [];
      if (p.type === 'b' || p.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (p.type === 'r' || p.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          if (!board[to]) pushIfSafe({ from: i, to });
          else {
            if (board[to]!.side === enemy) pushIfSafe({ from: i, to, capture: true });
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (p.type === 'k') {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          const to = nr * 8 + nc;
          if (!board[to] || board[to]!.side === enemy) pushIfSafe({ from: i, to, capture: Boolean(board[to]) });
        }
      }
      const baseRow = side === 'w' ? 7 : 0;
      if (r === baseRow && c === 4 && !isSquareAttacked(board, i, enemy)) {
        const canK = side === 'w' ? state.castling.wK : state.castling.bK;
        const canQ = side === 'w' ? state.castling.wQ : state.castling.bQ;
        const f1 = baseRow * 8 + 5;
        const g1 = baseRow * 8 + 6;
        const h1 = baseRow * 8 + 7;
        if (canK && board[h1]?.type === 'r' && board[h1]?.side === side && !board[f1] && !board[g1] && !isSquareAttacked(board, f1, enemy) && !isSquareAttacked(board, g1, enemy)) {
          pushIfSafe({ from: i, to: g1, castle: 'K' });
        }
        const d1 = baseRow * 8 + 3;
        const c1 = baseRow * 8 + 2;
        const b1 = baseRow * 8 + 1;
        const a1 = baseRow * 8;
        if (canQ && board[a1]?.type === 'r' && board[a1]?.side === side && !board[d1] && !board[c1] && !board[b1] && !isSquareAttacked(board, d1, enemy) && !isSquareAttacked(board, c1, enemy)) {
          pushIfSafe({ from: i, to: c1, castle: 'Q' });
        }
      }
    }
  }
  return moves;
}

function addCheckSuffix(next: ChessState, base: string): string {
  if (!isKingInCheck(next.board, next.turn)) return base;
  return generateLegalMoves(next).length === 0 ? `${base}#` : `${base}+`;
}

function buildSan(prev: ChessState, mv: ChessMove, next: ChessState): string {
  const mover = prev.board[mv.from];
  if (!mover) return '';
  if (mv.castle === 'K') return addCheckSuffix(next, 'O-O');
  if (mv.castle === 'Q') return addCheckSuffix(next, 'O-O-O');
  const pLetter = mover.type === 'p' ? '' : mover.type.toUpperCase();
  const fromFile = mv.capture && mover.type === 'p' ? FILES[mv.from & 7] : '';
  const capMark = mv.capture ? 'x' : '';
  const promoMark = mv.promo ? `=${mv.promo.toUpperCase()}` : '';
  return addCheckSuffix(next, `${pLetter}${fromFile}${capMark}${sqName(mv.to)}${promoMark}`);
}

function applyMove(state: ChessState, mv: ChessMove): ChessState {
  const mover = state.board[mv.from]!;
  const { board, captured } = applyMoveRaw(state, mv);
  const castling: CastlingRights = { ...state.castling };
  if (mover.type === 'k') {
    if (mover.side === 'w') { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if (mv.from === 63 || mv.to === 63) castling.wK = false;
  if (mv.from === 56 || mv.to === 56) castling.wQ = false;
  if (mv.from === 7 || mv.to === 7) castling.bK = false;
  if (mv.from === 0 || mv.to === 0) castling.bQ = false;
  const enPassant = mover.type === 'p' && Math.abs((mv.to >> 3) - (mv.from >> 3)) === 2 ? (mv.from + mv.to) >> 1 : null;
  const next: ChessState = {
    board,
    turn: opposite(state.turn),
    castling,
    enPassant,
    halfmove: mover.type === 'p' || captured ? 0 : state.halfmove + 1,
    fullmove: state.turn === 'b' ? state.fullmove + 1 : state.fullmove,
    capturedByWhite: captured && mover.side === 'w' ? [...state.capturedByWhite, captured] : state.capturedByWhite,
    capturedByBlack: captured && mover.side === 'b' ? [...state.capturedByBlack, captured] : state.capturedByBlack,
    lastMove: { from: mv.from, to: mv.to },
    sanLog: state.sanLog,
  };
  next.sanLog = [...state.sanLog, buildSan(state, mv, next)];
  return next;
}

function isInsufficientMaterial(board: Array<Piece | null>): boolean {
  const minors: Piece[] = [];
  for (const p of board) {
    if (!p || p.type === 'k') continue;
    if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
    minors.push(p);
  }
  return minors.length <= 1;
}

function evaluateBoard(state: ChessState): number {
  let score = 0;
  for (let i = 0; i < 64; i += 1) {
    const p = state.board[i];
    if (!p) continue;
    const val = PIECE_VAL[p.type] + pstBonus(p, i);
    score += p.side === 'w' ? val : -val;
  }
  return score;
}

function scoreMoveOrder(state: ChessState, mv: ChessMove): number {
  let s = 0;
  if (mv.capture) {
    const victim = state.board[mv.to]?.type ?? 'p';
    const attacker = state.board[mv.from]?.type ?? 'p';
    s += 1000 + PIECE_VAL[victim] - PIECE_VAL[attacker] * 0.1;
  }
  if (mv.promo) s += 800;
  if (mv.castle) s += 60;
  return s;
}

function minimax(state: ChessState, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) {
    if (isKingInCheck(state.board, state.turn)) return maximizing ? -99999 - depth : 99999 + depth;
    return 0;
  }
  if (depth === 0) return evaluateBoard(state);
  moves.sort((a, b) => scoreMoveOrder(state, b) - scoreMoveOrder(state, a));
  if (maximizing) {
    let best = -Infinity;
    for (const mv of moves) {
      const val = minimax(applyMove(state, mv), depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const mv of moves) {
    const val = minimax(applyMove(state, mv), depth - 1, alpha, beta, true);
    if (val < best) best = val;
    if (val < beta) beta = val;
    if (beta <= alpha) break;
  }
  return best;
}

// Lightweight classical opening book for instant authentic replies
const OPENING_BOOK: Record<string, Array<[string, string]>> = {
  'e4': [['e7', 'e5'], ['c7', 'c5'], ['e7', 'e6']],
  'd4': [['d7', 'd5'], ['g8', 'f6']],
  'c4': [['e7', 'e5'], ['c7', 'c5']],
  'Nf3': [['d7', 'd5'], ['g8', 'f6']],
};

function parseSq(s: string): number {
  return (8 - Number(s[1])) * 8 + FILES.indexOf(s[0]);
}

function pickBestMove(state: ChessState, difficulty: Difficulty): ChessMove | null {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) return null;

  if (state.sanLog.length === 1 && OPENING_BOOK[state.sanLog[0]]) {
    const opts = OPENING_BOOK[state.sanLog[0]];
    const chosen = opts[Math.floor(Math.random() * opts.length)];
    const found = moves.find((m) => m.from === parseSq(chosen[0]) && m.to === parseSq(chosen[1]));
    if (found) return found;
  }

  const maximizing = state.turn === 'w';
  const depth = difficulty === 'novice' ? 1 : difficulty === 'club' ? 2 : 3;
  const noiseAmp = difficulty === 'novice' ? 90 : difficulty === 'club' ? 14 : 0;
  moves.sort((a, b) => scoreMoveOrder(state, b) - scoreMoveOrder(state, a));

  let bestMove = moves[0];
  let bestScore = maximizing ? -Infinity : Infinity;
  for (const mv of moves) {
    let score = minimax(applyMove(state, mv), depth - 1, -Infinity, Infinity, !maximizing);
    if (noiseAmp > 0) score += (Math.random() - 0.5) * noiseAmp;
    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = mv;
    }
  }
  return bestMove;
}

// =========================================================================
// True 3D-Orbit Perspective Camera & Exact Convex Quad Hit-Testing
// =========================================================================

function makeCamera(w: number, h: number, orbitDeg: number, tiltDeg: number): Camera3D {
  const yawRad = (orbitDeg * Math.PI) / 180;
  const pitchRad = (tiltDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const camDist = 14.2;
  const focal = Math.min(w * 1.12, h * 1.48);
  const cx = w * 0.5;
  const cy = h * 0.54;

  return {
    yawRad,
    pitchRad,
    project: (wx: number, wy: number, wz: number): ProjectedPt => {
      // Orbit around Y
      const rx = wx * cosY - wz * sinY;
      const rz = wx * sinY + wz * cosY;
      // Tilt around X (looking downward at origin)
      const ry = wy * cosP - rz * sinP;
      const depth = camDist - (wy * sinP + rz * cosP);
      const safeD = Math.max(2.5, depth);
      const scale = focal / safeD;
      return {
        x: cx + rx * scale,
        y: cy - ry * scale,
        depth: safeD,
        scale,
      };
    },
  };
}

function pointInConvexQuad(p: Vec2, a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const cross = (u: Vec2, v: Vec2, w: Vec2) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x);
  const c1 = cross(a, b, p);
  const c2 = cross(b, c, p);
  const c3 = cross(c, d, p);
  const c4 = cross(d, a, p);
  const allPos = c1 >= 0 && c2 >= 0 && c3 >= 0 && c4 >= 0;
  const allNeg = c1 <= 0 && c2 <= 0 && c3 <= 0 && c4 <= 0;
  return allPos || allNeg;
}

function worldCenterOfSq(idx: number): { wx: number; wz: number } {
  const r = idx >> 3;
  const c = idx & 7;
  return { wx: c - 3.5, wz: r - 3.5 };
}

interface MaterialTheme {
  bgTop: string;
  bgBot: string;
  slabSide: string;
  slabSideDark: string;
  slabRim: string;
  lightSq: string;
  darkSq: string;
  lightSq2: string;
  darkSq2: string;
  coordColor: string;
  whiteFillTop: string;
  whiteFillMid: string;
  whiteFillBot: string;
  whiteStroke: string;
  whiteSheen: string;
  blackFillTop: string;
  blackFillMid: string;
  blackFillBot: string;
  blackStroke: string;
  blackSheen: string;
  reflective: boolean;
}

const MATERIALS: Record<MaterialId, MaterialTheme> = {
  glass: {
    bgTop: '#041226',
    bgBot: '#0D355F',
    slabSide: '#0D2F59',
    slabSideDark: '#071B36',
    slabRim: 'rgba(186, 230, 253, 0.7)',
    lightSq: 'rgba(224, 244, 255, 0.8)',
    lightSq2: 'rgba(155, 214, 248, 0.72)',
    darkSq: 'rgba(18, 72, 128, 0.88)',
    darkSq2: 'rgba(9, 44, 86, 0.92)',
    coordColor: 'rgba(224, 242, 254, 0.86)',
    whiteFillTop: '#FFFFFF',
    whiteFillMid: '#D9F1FF',
    whiteFillBot: '#7CC4F5',
    whiteStroke: '#0C4A6E',
    whiteSheen: 'rgba(255,255,255,0.95)',
    blackFillTop: '#60A5FA',
    blackFillMid: '#1E3A8A',
    blackFillBot: '#0B162C',
    blackStroke: '#BAE6FD',
    blackSheen: 'rgba(186,230,253,0.82)',
    reflective: true,
  },
  marble: {
    bgTop: '#161B24',
    bgBot: '#2E3748',
    slabSide: '#334155',
    slabSideDark: '#1E293B',
    slabRim: 'rgba(248, 250, 252, 0.55)',
    lightSq: '#F5F2EB',
    lightSq2: '#E1DACD',
    darkSq: '#4F5E74',
    darkSq2: '#334155',
    coordColor: 'rgba(248, 250, 252, 0.85)',
    whiteFillTop: '#FFFFFF',
    whiteFillMid: '#E2E8F0',
    whiteFillBot: '#94A3B8',
    whiteStroke: '#1E293B',
    whiteSheen: 'rgba(255,255,255,0.92)',
    blackFillTop: '#64748B',
    blackFillMid: '#263242',
    blackFillBot: '#070A10',
    blackStroke: '#CBD5E1',
    blackSheen: 'rgba(226,232,240,0.6)',
    reflective: true,
  },
  wood: {
    bgTop: '#170D07',
    bgBot: '#382012',
    slabSide: '#5A361C',
    slabSideDark: '#2B1609',
    slabRim: 'rgba(251, 191, 36, 0.62)',
    lightSq: '#F2DCBA',
    lightSq2: '#DCBD8F',
    darkSq: '#8F5729',
    darkSq2: '#6A3B17',
    coordColor: 'rgba(254, 243, 199, 0.88)',
    whiteFillTop: '#FFF9E8',
    whiteFillMid: '#E6C690',
    whiteFillBot: '#A87842',
    whiteStroke: '#3E230B',
    whiteSheen: 'rgba(255,251,235,0.78)',
    blackFillTop: '#7D4E2D',
    blackFillMid: '#4A2811',
    blackFillBot: '#1A0D05',
    blackStroke: '#E2B478',
    blackSheen: 'rgba(254,215,170,0.52)',
    reflective: false,
  },
};

function drawMaterialTick(material: MaterialId, muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = material === 'glass' ? 'sine' : material === 'marble' ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(material === 'glass' ? 1280 : material === 'marble' ? 520 : 210, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(material === 'glass' ? 760 : material === 'marble' ? 240 : 95, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(material === 'wood' ? 0.03 : 0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    window.setTimeout(() => void ctx.close(), 120);
  } catch {
    /* audio optional */
  }
}

function drawStauntonPiece(
  ctx: CanvasRenderingContext2D,
  piece: Piece,
  x: number,
  y: number,
  unit: number,
  theme: MaterialTheme,
  isGlass: boolean,
  isReflection = false,
  liftPx = 0,
): void {
  const s = unit;
  const isW = piece.side === 'w';
  ctx.save();
  ctx.translate(x, y);

  if (isReflection) {
    ctx.scale(1, -0.58);
    ctx.globalAlpha = isGlass ? 0.24 : 0.14;
  } else {
    // Ground ambient occlusion contact shadow
    const shadowAlpha = Math.max(0.14, 0.36 - liftPx * 0.006);
    const shadowScale = 1 + liftPx * 0.008;
    ctx.fillStyle = `rgba(0,0,0,${shadowAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(s * 0.08, s * 0.08 + liftPx, s * 0.36 * shadowScale, s * 0.13 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isGlass) ctx.globalAlpha = 0.94;
  }

  const grad = ctx.createLinearGradient(-s * 0.32, -s * 1.15, s * 0.34, s * 0.06);
  grad.addColorStop(0, isW ? theme.whiteFillTop : theme.blackFillTop);
  grad.addColorStop(0.5, isW ? theme.whiteFillMid : theme.blackFillMid);
  grad.addColorStop(1, isW ? theme.whiteFillBot : theme.blackFillBot);

  ctx.fillStyle = grad;
  ctx.strokeStyle = isW ? theme.whiteStroke : theme.blackStroke;
  ctx.lineWidth = Math.max(1.0, s * 0.032);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawPedestal = (hw: number) => {
    ctx.beginPath();
    ctx.ellipse(0, s * 0.03, hw, s * 0.115, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.04, hw * 0.87, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  switch (piece.type) {
    case 'p':
      drawPedestal(s * 0.27);
      ctx.beginPath();
      ctx.moveTo(-s * 0.18, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.14, -s * 0.36, -s * 0.085, -s * 0.45);
      ctx.lineTo(s * 0.085, -s * 0.45);
      ctx.quadraticCurveTo(s * 0.14, -s * 0.36, s * 0.18, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.45, s * 0.14, s * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.62, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isW ? theme.whiteSheen : theme.blackSheen;
      ctx.beginPath();
      ctx.ellipse(-s * 0.055, -s * 0.67, s * 0.052, s * 0.034, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'r':
      drawPedestal(s * 0.31);
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, -s * 0.05);
      ctx.lineTo(-s * 0.165, -s * 0.62);
      ctx.lineTo(-s * 0.23, -s * 0.7);
      ctx.lineTo(-s * 0.23, -s * 0.87);
      ctx.lineTo(-s * 0.115, -s * 0.87);
      ctx.lineTo(-s * 0.115, -s * 0.78);
      ctx.lineTo(-s * 0.045, -s * 0.78);
      ctx.lineTo(-s * 0.045, -s * 0.87);
      ctx.lineTo(s * 0.045, -s * 0.87);
      ctx.lineTo(s * 0.045, -s * 0.78);
      ctx.lineTo(s * 0.115, -s * 0.78);
      ctx.lineTo(s * 0.115, -s * 0.87);
      ctx.lineTo(s * 0.23, -s * 0.87);
      ctx.lineTo(s * 0.23, -s * 0.7);
      ctx.lineTo(s * 0.165, -s * 0.62);
      ctx.lineTo(s * 0.22, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isW ? theme.whiteSheen : theme.blackSheen;
      ctx.fillRect(-s * 0.11, -s * 0.56, s * 0.05, s * 0.42);
      break;
    case 'n':
      drawPedestal(s * 0.3);
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.24, -s * 0.42, -s * 0.12, -s * 0.72);
      ctx.lineTo(-s * 0.15, -s * 0.9);
      ctx.lineTo(-s * 0.02, -s * 0.81);
      ctx.lineTo(s * 0.08, -s * 0.91);
      ctx.lineTo(s * 0.13, -s * 0.74);
      ctx.quadraticCurveTo(s * 0.28, -s * 0.62, s * 0.27, -s * 0.52);
      ctx.quadraticCurveTo(s * 0.16, -s * 0.48, s * 0.07, -s * 0.52);
      ctx.quadraticCurveTo(s * 0.19, -s * 0.31, s * 0.2, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isW ? theme.whiteStroke : theme.blackSheen;
      ctx.beginPath();
      ctx.arc(s * 0.08, -s * 0.68, s * 0.028, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isW ? theme.whiteSheen : theme.blackSheen;
      ctx.lineWidth = Math.max(1, s * 0.026);
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.68);
      ctx.quadraticCurveTo(-s * 0.17, -s * 0.42, -s * 0.13, -s * 0.15);
      ctx.stroke();
      break;
    case 'b':
      drawPedestal(s * 0.295);
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.11, -s * 0.4, -s * 0.095, -s * 0.56);
      ctx.quadraticCurveTo(-s * 0.21, -s * 0.77, 0, -s * 0.95);
      ctx.quadraticCurveTo(s * 0.21, -s * 0.77, s * 0.095, -s * 0.56);
      ctx.quadraticCurveTo(s * 0.11, -s * 0.4, s * 0.2, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 1.0, s * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.56, s * 0.16, s * 0.048, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.01, -s * 0.85);
      ctx.lineTo(s * 0.085, -s * 0.71);
      ctx.stroke();
      ctx.fillStyle = isW ? theme.whiteSheen : theme.blackSheen;
      ctx.beginPath();
      ctx.ellipse(-s * 0.055, -s * 0.78, s * 0.038, s * 0.085, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'q':
      drawPedestal(s * 0.325);
      ctx.beginPath();
      ctx.moveTo(-s * 0.23, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.14, -s * 0.44, -s * 0.14, -s * 0.67);
      ctx.lineTo(-s * 0.26, -s * 0.96);
      ctx.lineTo(-s * 0.1, -s * 0.8);
      ctx.lineTo(-s * 0.08, -s * 1.04);
      ctx.lineTo(0, -s * 0.83);
      ctx.lineTo(s * 0.08, -s * 1.04);
      ctx.lineTo(s * 0.1, -s * 0.8);
      ctx.lineTo(s * 0.26, -s * 0.96);
      ctx.lineTo(s * 0.14, -s * 0.67);
      ctx.quadraticCurveTo(s * 0.14, -s * 0.44, s * 0.23, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (const [bx, by] of [[-0.26, -0.98], [-0.08, -1.06], [0.08, -1.06], [0.26, -0.98]]) {
        ctx.beginPath();
        ctx.arc(s * bx, s * by, s * 0.038, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.67, s * 0.175, s * 0.052, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isW ? theme.whiteSheen : theme.blackSheen;
      ctx.fillRect(-s * 0.09, -s * 0.6, s * 0.045, s * 0.4);
      break;
    case 'k':
      drawPedestal(s * 0.335);
      ctx.beginPath();
      ctx.moveTo(-s * 0.24, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.15, -s * 0.46, -s * 0.15, -s * 0.7);
      ctx.quadraticCurveTo(-s * 0.25, -s * 0.86, -s * 0.11, -s * 0.95);
      ctx.lineTo(0, -s * 0.87);
      ctx.lineTo(s * 0.11, -s * 0.95);
      ctx.quadraticCurveTo(s * 0.25, -s * 0.86, s * 0.15, -s * 0.7);
      ctx.quadraticCurveTo(s * 0.15, -s * 0.46, s * 0.24, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.7, s * 0.185, s * 0.052, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(-s * 0.042, -s * 1.2, s * 0.084, s * 0.31);
      ctx.rect(-s * 0.13, -s * 1.11, s * 0.26, s * 0.082);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isW ? theme.whiteSheen : theme.blackSheen;
      ctx.fillRect(-s * 0.1, -s * 0.64, s * 0.048, s * 0.42);
      break;
  }

  ctx.restore();
}

const MiniPieceSvg: React.FC<{ type: PieceType; side: Side; size?: number }> = ({ type, side, size = 18 }) => {
  const fill = side === 'w' ? '#F8FAFC' : '#1E293B';
  const stroke = side === 'w' ? '#0F172A' : '#94A3B8';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      {type === 'p' && <path d="M12 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-3 7h6l1.5 7.5H7.5L9 11.5ZM6 20h12v1.8H6Z" fill={fill} stroke={stroke} strokeWidth="1.2" />}
      {type === 'r' && <path d="M6 4h3v2.5h1.5V4h3v2.5H15V4h3v4.5l-1.5 1.5V19H7.5v-9L6 8.5ZM5.5 20h13v1.8h-13Z" fill={fill} stroke={stroke} strokeWidth="1.2" />}
      {type === 'n' && <path d="M8 19c0-5 2-9 2-12l2 2 2-3c1.5 2 3.5 3.2 4 6-2 .5-3.5-.2-4-1 1 3 2 5 2 8ZM6 20h12v1.8H6Z" fill={fill} stroke={stroke} strokeWidth="1.2" />}
      {type === 'b' && <path d="M12 3a1.3 1.3 0 1 1 0 2.6c2.8 1.5 4 4.2 2 7.4L16 19H8l2-6c-2-3.2-.8-5.9 2-7.4A1.3 1.3 0 0 1 12 3ZM6 20h12v1.8H6Z" fill={fill} stroke={stroke} strokeWidth="1.2" />}
      {type === 'q' && <path d="M4.5 7.5 8 13l1.5-6.5L12 12l2.5-5.5L16 13l3.5-5.5L17 19H7ZM6 20h12v1.8H6Z" fill={fill} stroke={stroke} strokeWidth="1.2" />}
      {type === 'k' && <path d="M11 2h2v2h2v2h-2v2.5c2-.5 4.5.8 4.5 3 0 1.8-1 2.8-1.5 3.5L17 19H7l1-4c-.5-.7-1.5-1.7-1.5-3.5 0-2.2 2.5-3.5 4.5-3V6H9V4h2ZM6 20h12v1.8H6Z" fill={fill} stroke={stroke} strokeWidth="1.2" />}
    </svg>
  );
};

// =========================================================================
// Reusable 3D-Orbit Chess Titans Surface (Desktop Window + Mobile Studio)
// =========================================================================

export const ChessTitansSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [mutedReg] = useSimSetting<number>('Muted', 0);
  const isMuted = mutedReg === 1;
  const scores = useArcadeScores();

  const [game, setGame] = useState<ChessState>(() => createInitialState());
  const [history, setHistory] = useState<ChessState[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [hoveredSq, setHoveredSq] = useState<number | null>(null);
  const [hintMove, setHintMove] = useState<ChessMove | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: number; to: number; capture?: boolean } | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('club');
  const [material, setMaterial] = useState<MaterialId>('glass');
  const [orbitDeg, setOrbitDeg] = useState(0);
  const [tiltDeg, setTiltDeg] = useState(46);
  const [flipped, setFlipped] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [recordedOutcome, setRecordedOutcome] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<AnimState | null>(null);
  const rafRef = useRef<number | null>(null);
  const camRafRef = useRef<number | null>(null);
  const aiTimerRef = useRef<number | null>(null);
  const camCurRef = useRef({ orbit: 0, tilt: 46 });
  const orbitDragRef = useRef<{ sx: number; sy: number; so: number; st: number } | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const [canvasSize, setCanvasSize] = useState({ w: 540, h: 420 });

  const targetOrbit = (flipped ? 180 : 0) + orbitDeg;
  const legalMoves = useMemo(() => generateLegalMoves(game), [game]);
  const inCheck = useMemo(() => isKingInCheck(game.board, game.turn), [game]);
  const selectedMoves = useMemo(() => (selected === null ? [] : legalMoves.filter((m) => m.from === selected)), [legalMoves, selected]);

  const outcome = useMemo<'playing' | 'white-wins' | 'black-wins' | 'stalemate' | 'draw'>(() => {
    if (legalMoves.length === 0) return inCheck ? (game.turn === 'w' ? 'black-wins' : 'white-wins') : 'stalemate';
    if (isInsufficientMaterial(game.board)) return 'draw';
    return 'playing';
  }, [legalMoves, inCheck, game]);

  const materialDiff = useMemo(() => {
    const wSum = game.capturedByWhite.reduce((a, t) => a + MAT_VAL[t], 0);
    const bSum = game.capturedByBlack.reduce((a, t) => a + MAT_VAL[t], 0);
    return wSum - bSum;
  }, [game]);

  const clearTimers = () => {
    if (aiTimerRef.current !== null) { window.clearTimeout(aiTimerRef.current); aiTimerRef.current = null; }
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    if (camRafRef.current !== null) { cancelAnimationFrame(camRafRef.current); camRafRef.current = null; }
  };

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (outcome !== 'playing' && !recordedOutcome) {
      setRecordedOutcome(true);
      if (outcome === 'white-wins') {
        playArcadeSfx('win');
        if (gameMode === 'ai') recordChessTitansResult(true, game.fullmove);
      } else if (gameMode === 'ai') {
        recordChessTitansResult(false, game.fullmove);
      }
    }
  }, [outcome, recordedOutcome, game.fullmove, gameMode]);

  const startSlideAnim = useCallback((piece: Piece, from: number, to: number) => {
    animRef.current = { piece, from, to, startMs: performance.now(), durationMs: 260 };
    const tick = () => {
      drawRef.current();
      if (animRef.current && performance.now() - animRef.current.startMs < animRef.current.durationMs) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        animRef.current = null;
        rafRef.current = null;
        drawRef.current();
      }
    };
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const commitMove = useCallback(
    (prev: ChessState, mv: ChessMove, saveUndo: boolean) => {
      const mover = prev.board[mv.from];
      const next = applyMove(prev, mv);
      if (saveUndo) setHistory((h) => [...h, prev]);
      setGame(next);
      setSelected(null);
      setHintMove(null);
      if (mover) startSlideAnim(mover, mv.from, mv.to);
      if (isKingInCheck(next.board, next.turn)) playArcadeSfx('chess-check');
      else if (mv.capture) playArcadeSfx('chess-capture');
      else playArcadeSfx('chess-move');
      drawMaterialTick(material, isMuted);
    },
    [startSlideAnim, material, isMuted],
  );

  // AI plays Black ONLY in 'ai' mode
  useEffect(() => {
    if (gameMode !== 'ai' || outcome !== 'playing' || game.turn !== 'b') {
      setAiThinking(false);
      return;
    }
    setAiThinking(true);
    const snapshot = game;
    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null;
      const aiMv = pickBestMove(snapshot, difficulty);
      setAiThinking(false);
      if (aiMv) commitMove(snapshot, aiMv, false);
    }, 200);
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [game, difficulty, outcome, commitMove, gameMode]);

  const handleNewGame = () => {
    clearTimers();
    animRef.current = null;
    setGame(createInitialState());
    setHistory([]);
    setSelected(null);
    setHintMove(null);
    setPendingPromo(null);
    setAiThinking(false);
    setRecordedOutcome(false);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    clearTimers();
    animRef.current = null;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGame(prev);
    setSelected(null);
    setHintMove(null);
    setPendingPromo(null);
    setAiThinking(false);
    setRecordedOutcome(false);
  };

  const handleHint = () => {
    if (outcome !== 'playing' || aiThinking || (gameMode === 'ai' && game.turn !== 'w')) return;
    const best = pickBestMove(game, 'club');
    if (best) setHintMove(best);
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) setCanvasSize({ w: Math.round(r.width), h: Math.round(r.height) });
    };
    sync();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    window.addEventListener('resize', sync);
    return () => { ro?.disconnect(); window.removeEventListener('resize', sync); };
  }, []);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = canvasSize;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const theme = MATERIALS[material];
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.34, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, theme.bgBot);
    bgGrad.addColorStop(1, theme.bgTop);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle tabletop studio horizon glow
    const halo = ctx.createRadialGradient(w * 0.5, h * 0.58, 20, w * 0.5, h * 0.58, w * 0.45);
    halo.addColorStop(0, material === 'glass' ? 'rgba(56,189,248,0.16)' : material === 'wood' ? 'rgba(251,191,36,0.12)' : 'rgba(226,232,240,0.1)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    const cam = makeCamera(w, h, camCurRef.current.orbit, camCurRef.current.tilt);
    const rim = 4.42;
    const slabH = -0.58;

    // Extruded beveled 3D tabletop slab with depth-sorted side faces
    const tNW = cam.project(-rim, 0, -rim);
    const tNE = cam.project(rim, 0, -rim);
    const tSE = cam.project(rim, 0, rim);
    const tSW = cam.project(-rim, 0, rim);
    const bNW = cam.project(-rim, slabH, -rim);
    const bNE = cam.project(rim, slabH, -rim);
    const bSE = cam.project(rim, slabH, rim);
    const bSW = cam.project(-rim, slabH, rim);

    // Table drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.moveTo(bNW.x - 10, bNW.y + 16);
    ctx.lineTo(bNE.x + 10, bNE.y + 16);
    ctx.lineTo(bSE.x + 14, bSE.y + 20);
    ctx.lineTo(bSW.x - 14, bSW.y + 20);
    ctx.closePath();
    ctx.fill();

    const sides = [
      { pts: [tNW, tNE, bNE, bNW], depth: (tNW.depth + tNE.depth) * 0.5, fill: theme.slabSideDark },
      { pts: [tNE, tSE, bSE, bNE], depth: (tNE.depth + tSE.depth) * 0.5, fill: theme.slabSideDark },
      { pts: [tSE, tSW, bSW, bSE], depth: (tSE.depth + tSW.depth) * 0.5, fill: theme.slabSide },
      { pts: [tSW, tNW, bNW, bSW], depth: (tSW.depth + tNW.depth) * 0.5, fill: theme.slabSide },
    ].sort((a, b) => b.depth - a.depth);
    for (const s of sides) {
      ctx.fillStyle = s.fill;
      ctx.beginPath();
      ctx.moveTo(s.pts[0].x, s.pts[0].y);
      ctx.lineTo(s.pts[1].x, s.pts[1].y);
      ctx.lineTo(s.pts[2].x, s.pts[2].y);
      ctx.lineTo(s.pts[3].x, s.pts[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = theme.slabRim;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Top outer border frame
    ctx.fillStyle = theme.slabSide;
    ctx.beginPath();
    ctx.moveTo(tNW.x, tNW.y);
    ctx.lineTo(tNE.x, tNE.y);
    ctx.lineTo(tSE.x, tSE.y);
    ctx.lineTo(tSW.x, tSW.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.slabRim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const checkedKingSq = inCheck ? findKing(game.board, game.turn) : -1;
    const legalTargetSet = new Set(selectedMoves.map((m) => m.to));
    const captureTargetSet = new Set(selectedMoves.filter((m) => m.capture).map((m) => m.to));

    // Depth-sorted 64 squares
    const squares: Array<{ idx: number; depth: number; r: number; c: number; pts: ProjectedPt[] }> = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const x0 = c - 4;
        const z0 = r - 4;
        const p0 = cam.project(x0, 0, z0);
        const p1 = cam.project(x0 + 1, 0, z0);
        const p2 = cam.project(x0 + 1, 0, z0 + 1);
        const p3 = cam.project(x0, 0, z0 + 1);
        squares.push({ idx: r * 8 + c, r, c, depth: (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25, pts: [p0, p1, p2, p3] });
      }
    }
    squares.sort((a, b) => b.depth - a.depth);

    for (const sq of squares) {
      const isLight = (sq.r + sq.c) % 2 === 0;
      const [p0, p1, p2, p3] = sq.pts;
      const g = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
      g.addColorStop(0, isLight ? theme.lightSq : theme.darkSq);
      g.addColorStop(1, isLight ? theme.lightSq2 : theme.darkSq2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();

      if (material === 'glass') {
        ctx.strokeStyle = 'rgba(224,242,254,0.22)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
      if (game.lastMove && (game.lastMove.from === sq.idx || game.lastMove.to === sq.idx)) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
        ctx.fill();
      }
      if (hoveredSq === sq.idx && selected !== sq.idx) {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.2)';
        ctx.fill();
      }
      if (selected === sq.idx) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.44)';
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      const mid = cam.project(sq.c - 3.5, 0.01, sq.r - 3.5);
      if (checkedKingSq === sq.idx) {
        const rad = Math.max(14, mid.scale * 0.62);
        const cg = ctx.createRadialGradient(mid.x, mid.y, 2, mid.x, mid.y, rad);
        cg.addColorStop(0, 'rgba(239, 68, 68, 0.92)');
        cg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = cg;
        ctx.fill();
      }
      if (legalTargetSet.has(sq.idx)) {
        const rx = mid.scale * (captureTargetSet.has(sq.idx) ? 0.36 : 0.14);
        const ry = rx * Math.max(0.35, Math.sin(cam.pitchRad));
        ctx.beginPath();
        ctx.ellipse(mid.x, mid.y, rx, ry, 0, 0, Math.PI * 2);
        if (captureTargetSet.has(sq.idx)) {
          ctx.strokeStyle = '#FB7185';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.88)';
          ctx.fill();
        }
      }
    }

    // Engraved rim coordinates
    ctx.fillStyle = theme.coordColor;
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < 8; c += 1) {
      const pFront = cam.project(c - 3.5, 0.02, 4.21);
      ctx.fillText(FILES[c], pFront.x, pFront.y);
    }
    for (let r = 0; r < 8; r += 1) {
      const pLeft = cam.project(-4.21, 0.02, r - 3.5);
      ctx.fillText(String(8 - r), pLeft.x, pLeft.y);
    }

    // Subtle mirror reflections on Glass & Porcelain boards
    const anim = animRef.current;
    const renderPieces: Array<{ piece: Piece; wx: number; wz: number; wy: number; depth: number; liftPx: number }> = [];
    for (let i = 0; i < 64; i += 1) {
      const piece = game.board[i];
      if (!piece) continue;
      if (anim && i === anim.to) continue;
      const { wx, wz } = worldCenterOfSq(i);
      const pr = cam.project(wx, 0, wz);
      renderPieces.push({ piece, wx, wz, wy: 0, depth: pr.depth, liftPx: 0 });
    }
    renderPieces.sort((a, b) => b.depth - a.depth);

    if (theme.reflective) {
      for (const item of renderPieces) {
        const pr = cam.project(item.wx, 0, item.wz);
        drawStauntonPiece(ctx, item.piece, pr.x, pr.y + pr.scale * 0.04, pr.scale * 0.9, theme, material === 'glass', true, 0);
      }
    }

    // Strict back-to-front solid volumetric pieces
    for (const item of renderPieces) {
      const pr = cam.project(item.wx, item.wy, item.wz);
      drawStauntonPiece(ctx, item.piece, pr.x, pr.y, pr.scale * 0.94, theme, material === 'glass', false, item.liftPx);
    }

    // Hint 3D glowing emerald arc
    if (hintMove) {
      const f = worldCenterOfSq(hintMove.from);
      const t = worldCenterOfSq(hintMove.to);
      const fp = cam.project(f.wx, 0.25, f.wz);
      const mp = cam.project((f.wx + t.wx) * 0.5, 0.9, (f.wz + t.wz) * 0.5);
      const tp = cam.project(t.wx, 0.25, t.wz);
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.95)';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.95)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fp.x, fp.y);
      ctx.quadraticCurveTo(mp.x, mp.y, tp.x, tp.y);
      ctx.stroke();
      const ang = Math.atan2(tp.y - mp.y, tp.x - mp.x);
      ctx.beginPath();
      ctx.moveTo(tp.x, tp.y);
      ctx.lineTo(tp.x - Math.cos(ang - 0.5) * 14, tp.y - Math.sin(ang - 0.5) * 14);
      ctx.lineTo(tp.x - Math.cos(ang + 0.5) * 14, tp.y - Math.sin(ang + 0.5) * 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Animated 3D pick-up lift & parabolic arc glide
    if (anim) {
      const rawT = Math.min(1, (performance.now() - anim.startMs) / anim.durationMs);
      const ease = 1 - Math.pow(1 - rawT, 3);
      const f = worldCenterOfSq(anim.from);
      const t = worldCenterOfSq(anim.to);
      const wx = f.wx + (t.wx - f.wx) * ease;
      const wz = f.wz + (t.wz - f.wz) * ease;
      const liftWorld = Math.sin(rawT * Math.PI) * 1.5;
      const pr = cam.project(wx, liftWorld, wz);
      const ground = cam.project(wx, 0, wz);
      drawStauntonPiece(ctx, anim.piece, pr.x, pr.y, pr.scale * 0.98, theme, material === 'glass', false, Math.max(0, ground.y - pr.y));
    }
  }, [canvasSize, material, game, inCheck, selected, hoveredSq, selectedMoves, hintMove]);

  useEffect(() => {
    drawRef.current = drawScene;
    drawScene();
  }, [drawScene]);

  // Smooth spring interpolation for camera orbit / tilt / 180 flip
  useEffect(() => {
    const animateCam = () => {
      const cur = camCurRef.current;
      const dO = targetOrbit - cur.orbit;
      const dT = tiltDeg - cur.tilt;
      if (Math.abs(dO) > 0.12 || Math.abs(dT) > 0.12) {
        cur.orbit += dO * 0.18;
        cur.tilt += dT * 0.18;
        drawRef.current();
        camRafRef.current = requestAnimationFrame(animateCam);
      } else {
        cur.orbit = targetOrbit;
        cur.tilt = tiltDeg;
        drawRef.current();
        camRafRef.current = null;
      }
    };
    if (camRafRef.current !== null) cancelAnimationFrame(camRafRef.current);
    camRafRef.current = requestAnimationFrame(animateCam);
  }, [targetOrbit, tiltDeg]);

  const pickSquareAt = (px: number, py: number): number | null => {
    const cam = makeCamera(canvasSize.w, canvasSize.h, camCurRef.current.orbit, camCurRef.current.tilt);
    const hits: Array<{ idx: number; depth: number }> = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const x0 = c - 4;
        const z0 = r - 4;
        const p0 = cam.project(x0, 0, z0);
        const p1 = cam.project(x0 + 1, 0, z0);
        const p2 = cam.project(x0 + 1, 0, z0 + 1);
        const p3 = cam.project(x0, 0, z0 + 1);
        if (pointInConvexQuad({ x: px, y: py }, p0, p1, p2, p3)) {
          hits.push({ idx: r * 8 + c, depth: (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25 });
        }
      }
    }
    if (hits.length === 0) return null;
    hits.sort((a, b) => a.depth - b.depth);
    return hits[0].idx;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2 || e.shiftKey) {
      orbitDragRef.current = { sx: e.clientX, sy: e.clientY, so: orbitDeg, st: tiltDeg };
      return;
    }
    if (outcome !== 'playing' || aiThinking || pendingPromo) return;
    if (gameMode === 'ai' && game.turn !== 'w') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const idx = pickSquareAt(e.clientX - rect.left, e.clientY - rect.top);
    if (idx === null) { setSelected(null); return; }

    if (selected !== null) {
      const matching = legalMoves.filter((m) => m.from === selected && m.to === idx);
      if (matching.length > 0) {
        if (matching.some((m) => m.promo)) {
          setPendingPromo({ from: selected, to: idx, capture: matching[0].capture });
        } else {
          commitMove(game, matching[0], true);
        }
        return;
      }
    }

    const clicked = game.board[idx];
    if (clicked && clicked.side === game.turn) setSelected(idx);
    else setSelected(null);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (orbitDragRef.current) {
      const dx = e.clientX - orbitDragRef.current.sx;
      const dy = e.clientY - orbitDragRef.current.sy;
      setOrbitDeg(Math.max(-35, Math.min(35, Math.round(orbitDragRef.current.so + dx * 0.28))));
      setTiltDeg(Math.max(22, Math.min(64, Math.round(orbitDragRef.current.st + dy * 0.22))));
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setHoveredSq(pickSquareAt(e.clientX - rect.left, e.clientY - rect.top));
  };

  const handleCanvasPointerUp = () => { orbitDragRef.current = null; };

  const statusText = useMemo(() => {
    if (outcome === 'white-wins') return isFa ? 'کیش و مات! سفید برد' : 'Checkmate! White Wins';
    if (outcome === 'black-wins') return isFa ? 'کیش و مات! سیاه برد' : 'Checkmate! Black Wins';
    if (outcome === 'stalemate') return isFa ? 'پات (مساوی)' : 'Stalemate (Draw)';
    if (outcome === 'draw') return isFa ? 'تساوی (مهره ناکافی)' : 'Draw (Insufficient Material)';
    if (aiThinking) return isFa ? 'در حال فکر کردن...' : 'AI thinking...';
    if (inCheck) return isFa ? 'کیش!' : game.turn === 'w' ? 'Check! White to move' : 'Check! Black to move';
    return game.turn === 'w'
      ? isFa ? 'نوبت سفید' : 'White to move'
      : isFa ? (gameMode === 'pvp' ? 'نوبت سیاه (نفر دوم)' : 'نوبت سیاه') : gameMode === 'pvp' ? 'Black to move (P2)' : 'Black to move';
  }, [outcome, isFa, aiThinking, inCheck, game.turn, gameMode]);

  return (
    <div
      data-testid="chess-titans-surface"
      dir={isFa ? 'rtl' : 'ltr'}
      className={`flex ${compact ? 'flex-col' : 'flex-col md:flex-row'} h-full min-h-0 bg-[#051223] text-white select-none`}
    >
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        {/* Glossy Aero Controls Toolbar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 bg-gradient-to-b from-[#0E2B4D] to-[#061326] border-b border-sky-300/25 text-[10.5px]">
          <div className="flex items-center gap-1 flex-wrap">
            {(['glass', 'marble', 'wood'] as MaterialId[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMaterial(m)}
                className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                  material === m ? 'bg-sky-400 text-slate-950 border-white' : 'bg-white/10 text-sky-100 border-white/15 hover:bg-white/20'
                }`}
              >
                {m === 'glass' ? (isFa ? 'شیشه Aero' : 'Glass') : m === 'marble' ? (isFa ? 'مرمر' : 'Marble') : isFa ? 'چوب' : 'Oak'}
              </button>
            ))}
            <button
              type="button"
              data-testid="chess-mode-toggle"
              onClick={() => { setGameMode((m) => (m === 'ai' ? 'pvp' : 'ai')); }}
              className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                gameMode === 'pvp' ? 'bg-amber-400 text-slate-950 border-white' : 'bg-white/10 text-sky-100 border-white/15 hover:bg-white/20'
              }`}
            >
              {gameMode === 'ai' ? (isFa ? 'مقابل هوش مصنوعی' : 'vs AI') : isFa ? '۲ نفره' : '2 Players'}
            </button>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {gameMode === 'ai' && (
              <select
                aria-label="Difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="px-1.5 py-0.5 rounded bg-[#0B2344] text-sky-100 border border-sky-300/30 outline-none cursor-pointer"
              >
                <option value="novice">{isFa ? 'مبتدی' : 'Novice'}</option>
                <option value="club">{isFa ? 'متوسط' : 'Club'}</option>
                <option value="master">{isFa ? 'استاد' : 'Master'}</option>
              </select>
            )}
            <button type="button" onClick={() => setFlipped((f) => !f)} className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer">{isFa ? 'چرخش' : 'Flip'}</button>
            <button type="button" onClick={handleHint} disabled={outcome !== 'playing' || aiThinking} className="px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold disabled:opacity-40 cursor-pointer">{isFa ? 'راهنما' : 'Hint'}</button>
            <button type="button" onClick={handleUndo} disabled={history.length === 0} className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/15 disabled:opacity-40 cursor-pointer">{isFa ? 'بازگشت' : 'Undo'}</button>
            <button type="button" onClick={handleNewGame} className="px-2 py-0.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer">{isFa ? 'جدید' : 'New'}</button>
          </div>
        </div>

        {/* Camera Orbit & Tilt Control Strip */}
        <div className="shrink-0 flex flex-wrap items-center gap-3 px-3 py-1 bg-[#051020] border-b border-sky-300/15 text-[10px] text-sky-200">
          <label className="flex items-center gap-1.5">
            <span>{isFa ? 'چرخش:' : 'Orbit:'}</span>
            <input type="range" min={-35} max={35} value={orbitDeg} onChange={(e) => setOrbitDeg(Number(e.target.value))} className="w-20 h-1 accent-sky-400 cursor-pointer" />
            <span className="font-mono w-7">{orbitDeg}d</span>
          </label>
          <label className="flex items-center gap-1.5">
            <span>{isFa ? 'زاویه:' : 'Tilt:'}</span>
            <input type="range" min={22} max={64} value={tiltDeg} onChange={(e) => setTiltDeg(Number(e.target.value))} className="w-20 h-1 accent-sky-400 cursor-pointer" />
            <span className="font-mono w-7">{tiltDeg}d</span>
          </label>
          <div className="flex items-center gap-1 ms-auto">
            <button type="button" onClick={() => { setOrbitDeg(0); setTiltDeg(22); }} className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">Top</button>
            <button type="button" onClick={() => { setOrbitDeg(0); setTiltDeg(46); }} className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">3D</button>
            <button type="button" onClick={() => { setOrbitDeg(16); setTiltDeg(60); }} className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">Hero</button>
          </div>
        </div>

        {/* High-DPI 3D-Orbit Canvas */}
        <div ref={wrapRef} className="relative flex-1 min-h-[260px] w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={handleCanvasPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full h-full block cursor-pointer touch-none"
          />
          <div className={`absolute top-2.5 start-3 px-3 py-1 rounded-full text-[11px] font-bold border shadow-lg backdrop-blur-md ${outcome === 'white-wins' ? 'bg-emerald-500/90 text-slate-950 border-white' : inCheck || outcome === 'black-wins' ? 'bg-rose-600/90 text-white border-rose-200' : 'bg-slate-950/70 text-sky-100 border-sky-300/35'}`}>
            {statusText}
          </div>

          {pendingPromo && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="rounded-xl bg-[#0B2344]/95 border border-sky-300/50 p-4 shadow-2xl space-y-3 text-center">
                <div className="font-bold text-xs text-sky-100">{isFa ? 'ارتقای سرباز' : 'Promote Pawn'}</div>
                <div className="flex items-center gap-2">
                  {(['q', 'r', 'b', 'n'] as PieceType[]).map((pr) => (
                    <button
                      key={pr}
                      type="button"
                      onClick={() => {
                        const chosen: ChessMove = { from: pendingPromo.from, to: pendingPromo.to, promo: pr, capture: pendingPromo.capture };
                        setPendingPromo(null);
                        commitMove(game, chosen, true);
                      }}
                      className="w-12 h-12 rounded-lg bg-white/10 hover:bg-sky-400/35 border border-sky-200/40 flex items-center justify-center cursor-pointer"
                    >
                      <MiniPieceSvg type={pr} side={game.turn} size={28} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Side Telemetry Panel */}
      <div className={`shrink-0 ${compact ? 'max-h-[145px] border-t' : 'w-full md:w-[210px] border-t md:border-t-0 md:border-s'} border-sky-300/20 bg-[#061326] p-2.5 flex flex-col gap-2 text-[11px] overflow-hidden`}>
        <div className="flex items-center justify-between text-[10.5px] font-bold text-sky-300">
          <span>{isFa ? 'آمار' : 'Stats'}</span>
          <span className="tabular-nums text-white">{scores.chessTitans.wins} W / {scores.chessTitans.gamesPlayed} G</span>
        </div>

        <div className="space-y-1 bg-white/5 rounded-lg p-1.5 border border-white/10">
          <div className="flex items-center justify-between text-[10px] text-sky-200">
            <span>{isFa ? 'گرفته‌شده (سفید)' : 'White captured'}</span>
            {materialDiff > 0 && <span className="text-emerald-300 font-bold">+{materialDiff}</span>}
          </div>
          <div className="flex flex-wrap gap-0.5 min-h-[18px]">
            {game.capturedByWhite.map((t, i) => <MiniPieceSvg key={i} type={t} side="b" size={16} />)}
          </div>
          <div className="flex items-center justify-between text-[10px] text-sky-200 pt-0.5">
            <span>{isFa ? 'گرفته‌شده (سیاه)' : 'Black captured'}</span>
            {materialDiff < 0 && <span className="text-rose-300 font-bold">+{Math.abs(materialDiff)}</span>}
          </div>
          <div className="flex flex-wrap gap-0.5 min-h-[18px]">
            {game.capturedByBlack.map((t, i) => <MiniPieceSvg key={i} type={t} side="w" size={16} />)}
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <div className="text-[10px] font-bold text-sky-300 mb-1">{isFa ? 'گزارش حرکات' : 'Move History'}</div>
          <div className="flex-1 min-h-0 overflow-y-auto bg-black/30 rounded-lg border border-white/10 p-1.5 space-y-0.5 font-mono text-[10.5px]">
            {game.sanLog.length === 0 ? (
              <div className="text-slate-400 text-[10px]">{isFa ? 'با راست‌کلیک یا اسلایدر دوربین را بچرخانید' : 'Right-drag or use sliders to orbit 3D'}</div>
            ) : (
              Array.from({ length: Math.ceil(game.sanLog.length / 2) }, (_, i) => (
                <div key={i} className="grid grid-cols-[24px_1fr_1fr] gap-1 text-slate-100">
                  <span className="text-slate-400">{i + 1}.</span>
                  <span>{game.sanLog[i * 2] ?? ''}</span>
                  <span className="text-sky-200">{game.sanLog[i * 2 + 1] ?? ''}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// Floating Glossy Aero Glass Window Host
// =========================================================================

export const ChessTitansApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const [open, setOpen] = useState(false);
  const [zIndex, setZIndex] = useState<number>(() => claimTopZIndex());
  const [pos, setPos] = useState({ x: 96, y: 84 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const onOpen = () => {
      setZIndex(claimTopZIndex());
      setOpen(true);
    };
    window.addEventListener(CHESS_TITANS_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CHESS_TITANS_OPEN_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const isAero = era === 'vista' || era === '7';
  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    setZIndex(claimTopZIndex());
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 260, dragRef.current.ox + (ev.clientX - dragRef.current.sx))),
        y: Math.max(56, Math.min(window.innerHeight - 120, dragRef.current.oy + (ev.clientY - dragRef.current.sy))),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      data-testid="chess-titans-window"
      onPointerDown={() => setZIndex(claimTopZIndex())}
      className={`fixed flex flex-col overflow-hidden shadow-2xl border ${
        isAero ? 'rounded-xl border-sky-200/80 bg-[#0A2540]/90 backdrop-blur-xl ring-1 ring-white/30' : 'rounded-lg border-sky-300/35 bg-[#07182E]'
      }`}
      style={{
        left: typeof window !== 'undefined' ? Math.max(8, Math.min(pos.x, window.innerWidth - 360)) : pos.x,
        top: typeof window !== 'undefined' ? Math.max(56, Math.min(pos.y, window.innerHeight - 280)) : pos.y,
        width: 'min(860px, calc(100vw - 24px))',
        height: 'min(610px, calc(100dvh - 108px))',
        zIndex,
      }}
    >
      <div
        onPointerDown={startDrag}
        className="shrink-0 h-9 px-3 flex items-center justify-between gap-2 text-white cursor-grab active:cursor-grabbing border-b border-white/25"
        style={{ background: 'linear-gradient(180deg, rgba(125,211,252,0.55) 0%, rgba(29,78,216,0.55) 52%, rgba(15,23,42,0.88) 100%)' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold drop-shadow-sm">
          <AppSpecificIcon id="chesstitans" era={era} size={18} />
          <span>{isFa ? 'شطرنج سه‌بعدی (Chess Titans)' : 'Chess Titans'}</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="w-8 h-5 rounded bg-gradient-to-b from-rose-400 to-rose-700 hover:from-rose-300 hover:to-rose-600 border border-white/40 flex items-center justify-center cursor-pointer"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" stroke="#FFFFFF" strokeWidth="1.9" aria-hidden="true">
            <path d="M2 2l8 8M10 2L2 10" />
          </svg>
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <ChessTitansSurface />
      </div>
    </div>
  );
};
