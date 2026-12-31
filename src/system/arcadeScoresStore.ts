/**
 * Phase 5D-2: Shared Persistent Retro Arcade Hall of Fame Store & Mute-Safe SFX Engine
 * - Persists in localStorage (`win_sim_arcade_scores_v1`) with cached immutable snapshot
 *   for safe `useSyncExternalStore` usage (zero infinite re-render risk).
 * - Synthesizes retro Web Audio API effects wrapped in `try/catch`, strictly honoring
 *   `getLiveAudioMix()` and kernel `Muted` state.
 * - Zero Unicode emojis.
 */
import { useSyncExternalStore } from 'react';
import { SIM_REG_PATH, getValue as getKernelValue, useRegistry } from '../kernel/registry';
import { getLiveAudioMix } from './systemSettingsStore';
import { completeQuest } from './questsStore';

export type MinesweeperDifficulty = 'beginner' | 'intermediate' | 'expert';

export interface MinesweeperBestRecord {
  time: number;
  name: string;
}

export interface ArcadeScoresState {
  minesweeper: {
    beginner: MinesweeperBestRecord | null;
    intermediate: MinesweeperBestRecord | null;
    expert: MinesweeperBestRecord | null;
  };
  solitaire: {
    wins: number;
    bestScore: number;
    fastestSec: number | null;
  };
  skifree: {
    bestDistance: number;
    bestScore: number;
    yetiEscapes: number;
  };
  reversi: {
    wins: number;
    bestMargin: number;
  };
  pinball: {
    highScore: number;
    bestRank: string;
  };
  purblePlace: {
    cakesCompleted: number;
    bestBakeryScore: number;
    bestPairsMoves: number | null;
    shopWins: number;
  };
  chessTitans: {
    wins: number;
    gamesPlayed: number;
    bestWinMoves: number | null;
  };
  hover: {
    wins: number;
    bestScore: number;
    fastestSec: number | null;
  };
  inkball: {
    bestScore: number;
    bestLevel: number;
    gamesPlayed: number;
  };
  mahjong: {
    wins: number;
    fastestSec: number | null;
  };
  spider: {
    wins: number;
    bestScore: number;
  };
  freecell: {
    wins: number;
    bestMoves: number | null;
  };
  tinker: {
    levelsCleared: number;
    totalStars: number;
    bestLevel: number;
    levelStars: Record<number, number>;
  };
  hearts: {
    wins: number;
    gamesPlayed: number;
    moonsShot: number;
    lowestWinScore: number | null;
  };
}

export type ArcadeSfxKind =
  | 'click'
  | 'flag'
  | 'boom'
  | 'win'
  | 'card-flip'
  | 'card-bounce'
  | 'ski-jump'
  | 'ski-crash'
  | 'yeti'
  | 'reversi-flip'
  | 'pinball-bumper'
  | 'pinball-flipper'
  | 'pinball-launch'
  | 'pinball-tilt'
  | 'bakery-ding'
  | 'shutter'
  | 'mce-nav'
  | 'chess-move'
  | 'chess-capture'
  | 'chess-check'
  | 'hover-flag'
  | 'hover-bump'
  | 'ink-bounce'
  | 'ink-sink'
  | 'ink-fail'
  | 'mahjong-clack'
  | 'tinker-step'
  | 'tinker-cog'
  | 'tinker-switch'
  | 'tinker-laser'
  | 'tinker-teleport'
  | 'tinker-zap'
  | 'hearts-moon'
  | 'mail-chime';

export const ARCADE_SCORES_STORAGE_KEY = 'win_sim_arcade_scores_v1';

const DEFAULT_SCORES: ArcadeScoresState = {
  minesweeper: {
    beginner: null,
    intermediate: null,
    expert: null,
  },
  solitaire: {
    wins: 0,
    bestScore: 0,
    fastestSec: null,
  },
  skifree: {
    bestDistance: 0,
    bestScore: 0,
    yetiEscapes: 0,
  },
  reversi: {
    wins: 0,
    bestMargin: 0,
  },
  pinball: {
    highScore: 0,
    bestRank: 'Cadet',
  },
  purblePlace: {
    cakesCompleted: 0,
    bestBakeryScore: 0,
    bestPairsMoves: null,
    shopWins: 0,
  },
  chessTitans: {
    wins: 0,
    gamesPlayed: 0,
    bestWinMoves: null,
  },
  hover: {
    wins: 0,
    bestScore: 0,
    fastestSec: null,
  },
  inkball: {
    bestScore: 0,
    bestLevel: 1,
    gamesPlayed: 0,
  },
  mahjong: {
    wins: 0,
    fastestSec: null,
  },
  spider: {
    wins: 0,
    bestScore: 0,
  },
  freecell: {
    wins: 0,
    bestMoves: null,
  },
  tinker: {
    levelsCleared: 0,
    totalStars: 0,
    bestLevel: 1,
    levelStars: {},
  },
  hearts: {
    wins: 0,
    gamesPlayed: 0,
    moonsShot: 0,
    lowestWinScore: null,
  },
};

function sanitizeRecord(raw: unknown): MinesweeperBestRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<MinesweeperBestRecord>;
  if (typeof r.time !== 'number' || !Number.isFinite(r.time) || r.time < 0) return null;
  return {
    time: Math.floor(r.time),
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 24) : 'Explorer',
  };
}

let cachedScores: ArcadeScoresState | null = null;
const listeners = new Set<() => void>();

export function getArcadeScores(): ArcadeScoresState {
  if (cachedScores) return cachedScores;
  try {
    const raw = localStorage.getItem(ARCADE_SCORES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ArcadeScoresState>;
      cachedScores = {
        minesweeper: {
          beginner: sanitizeRecord(parsed.minesweeper?.beginner),
          intermediate: sanitizeRecord(parsed.minesweeper?.intermediate),
          expert: sanitizeRecord(parsed.minesweeper?.expert),
        },
        solitaire: {
          wins: Math.max(0, Math.floor(Number(parsed.solitaire?.wins ?? 0))),
          bestScore: Math.max(0, Math.floor(Number(parsed.solitaire?.bestScore ?? 0))),
          fastestSec:
            typeof parsed.solitaire?.fastestSec === 'number' &&
            Number.isFinite(parsed.solitaire.fastestSec) &&
            parsed.solitaire.fastestSec >= 0
              ? Math.floor(parsed.solitaire.fastestSec)
              : null,
        },
        skifree: {
          bestDistance: Math.max(0, Math.floor(Number(parsed.skifree?.bestDistance ?? 0))),
          bestScore: Math.max(0, Math.floor(Number(parsed.skifree?.bestScore ?? 0))),
          yetiEscapes: Math.max(0, Math.floor(Number(parsed.skifree?.yetiEscapes ?? 0))),
        },
        reversi: {
          wins: Math.max(0, Math.floor(Number(parsed.reversi?.wins ?? 0))),
          bestMargin: Math.max(0, Math.floor(Number(parsed.reversi?.bestMargin ?? 0))),
        },
        pinball: {
          highScore: Math.max(0, Math.floor(Number(parsed.pinball?.highScore ?? 0))),
          bestRank:
            typeof parsed.pinball?.bestRank === 'string' && parsed.pinball.bestRank
              ? parsed.pinball.bestRank
              : 'Cadet',
        },
        purblePlace: {
          cakesCompleted: Math.max(0, Math.floor(Number(parsed.purblePlace?.cakesCompleted ?? 0))),
          bestBakeryScore: Math.max(0, Math.floor(Number(parsed.purblePlace?.bestBakeryScore ?? 0))),
          bestPairsMoves:
            typeof parsed.purblePlace?.bestPairsMoves === 'number' &&
            Number.isFinite(parsed.purblePlace.bestPairsMoves) &&
            parsed.purblePlace.bestPairsMoves > 0
              ? Math.floor(parsed.purblePlace.bestPairsMoves)
              : null,
          shopWins: Math.max(0, Math.floor(Number(parsed.purblePlace?.shopWins ?? 0))),
        },
        chessTitans: {
          wins: Math.max(0, Math.floor(Number(parsed.chessTitans?.wins ?? 0))),
          gamesPlayed: Math.max(0, Math.floor(Number(parsed.chessTitans?.gamesPlayed ?? 0))),
          bestWinMoves:
            typeof parsed.chessTitans?.bestWinMoves === 'number' &&
            Number.isFinite(parsed.chessTitans.bestWinMoves) &&
            parsed.chessTitans.bestWinMoves > 0
              ? Math.floor(parsed.chessTitans.bestWinMoves)
              : null,
        },
        hover: {
          wins: Math.max(0, Math.floor(Number(parsed.hover?.wins ?? 0))),
          bestScore: Math.max(0, Math.floor(Number(parsed.hover?.bestScore ?? 0))),
          fastestSec:
            typeof parsed.hover?.fastestSec === 'number' &&
            Number.isFinite(parsed.hover.fastestSec) &&
            parsed.hover.fastestSec >= 0
              ? Math.floor(parsed.hover.fastestSec)
              : null,
        },
        inkball: {
          bestScore: Math.max(0, Math.floor(Number(parsed.inkball?.bestScore ?? 0))),
          bestLevel: Math.max(1, Math.floor(Number(parsed.inkball?.bestLevel ?? 1))),
          gamesPlayed: Math.max(0, Math.floor(Number(parsed.inkball?.gamesPlayed ?? 0))),
        },
        mahjong: {
          wins: Math.max(0, Math.floor(Number(parsed.mahjong?.wins ?? 0))),
          fastestSec:
            typeof parsed.mahjong?.fastestSec === 'number' &&
            Number.isFinite(parsed.mahjong.fastestSec) &&
            parsed.mahjong.fastestSec >= 0
              ? Math.floor(parsed.mahjong.fastestSec)
              : null,
        },
        spider: {
          wins: Math.max(0, Math.floor(Number(parsed.spider?.wins ?? 0))),
          bestScore: Math.max(0, Math.floor(Number(parsed.spider?.bestScore ?? 0))),
        },
        freecell: {
          wins: Math.max(0, Math.floor(Number(parsed.freecell?.wins ?? 0))),
          bestMoves:
            typeof parsed.freecell?.bestMoves === 'number' &&
            Number.isFinite(parsed.freecell.bestMoves) &&
            parsed.freecell.bestMoves > 0
              ? Math.floor(parsed.freecell.bestMoves)
              : null,
        },
        tinker: (() => {
          const starsMap: Record<number, number> = {};
          const rawMap = parsed.tinker?.levelStars;
          if (rawMap && typeof rawMap === 'object') {
            for (const [k, v] of Object.entries(rawMap)) {
              const idx = Number(k);
              const s = Math.max(0, Math.min(3, Math.floor(Number(v))));
              if (Number.isInteger(idx) && idx >= 0 && idx < 50 && s > 0) {
                starsMap[idx] = s;
              }
            }
          }
          const cleared = Object.keys(starsMap).length;
          const totalStars = Object.values(starsMap).reduce((a, b) => a + b, 0);
          return {
            levelsCleared: cleared,
            totalStars,
            bestLevel: Math.max(1, Math.floor(Number(parsed.tinker?.bestLevel ?? 1))),
            levelStars: starsMap,
          };
        })(),
        hearts: {
          wins: Math.max(0, Math.floor(Number(parsed.hearts?.wins ?? 0))),
          gamesPlayed: Math.max(0, Math.floor(Number(parsed.hearts?.gamesPlayed ?? 0))),
          moonsShot: Math.max(0, Math.floor(Number(parsed.hearts?.moonsShot ?? 0))),
          lowestWinScore:
            typeof parsed.hearts?.lowestWinScore === 'number' &&
            Number.isFinite(parsed.hearts.lowestWinScore) &&
            parsed.hearts.lowestWinScore >= 0
              ? Math.floor(parsed.hearts.lowestWinScore)
              : null,
        },
      };
      return cachedScores;
    }
  } catch {
    /* ignore storage errors */
  }
  cachedScores = {
    minesweeper: { ...DEFAULT_SCORES.minesweeper },
    solitaire: { ...DEFAULT_SCORES.solitaire },
    skifree: { ...DEFAULT_SCORES.skifree },
    reversi: { ...DEFAULT_SCORES.reversi },
    pinball: { ...DEFAULT_SCORES.pinball },
    purblePlace: { ...DEFAULT_SCORES.purblePlace },
    chessTitans: { ...DEFAULT_SCORES.chessTitans },
    hover: { ...DEFAULT_SCORES.hover },
    inkball: { ...DEFAULT_SCORES.inkball },
    mahjong: { ...DEFAULT_SCORES.mahjong },
    spider: { ...DEFAULT_SCORES.spider },
    freecell: { ...DEFAULT_SCORES.freecell },
    tinker: { ...DEFAULT_SCORES.tinker, levelStars: {} },
    hearts: { ...DEFAULT_SCORES.hearts },
  };
  return cachedScores;
}

function saveAndEmit(next: ArcadeScoresState): void {
  cachedScores = next;
  try {
    localStorage.setItem(ARCADE_SCORES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota errors */
  }
  listeners.forEach((cb) => cb());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useArcadeScores(): ArcadeScoresState {
  return useSyncExternalStore(subscribe, getArcadeScores, getArcadeScores);
}

export function recordMinesweeperWin(
  difficulty: MinesweeperDifficulty,
  timeSec: number,
  playerName: string,
): boolean {
  completeQuest('q-minesweeper-play');
  const cur = getArcadeScores();
  const safeTime = Math.max(1, Math.min(999, Math.floor(timeSec)));
  const prev = cur.minesweeper[difficulty];
  if (prev && prev.time <= safeTime) return false;
  const cleanName = playerName.trim().slice(0, 24) || 'Explorer';
  saveAndEmit({
    ...cur,
    minesweeper: {
      ...cur.minesweeper,
      [difficulty]: { time: safeTime, name: cleanName },
    },
  });
  return true;
}

export function recordSolitaireWin(score: number, timeSec: number): void {
  completeQuest('q-solitaire-cascade');
  const cur = getArcadeScores();
  const safeScore = Math.max(0, Math.floor(score));
  const safeTime = Math.max(1, Math.floor(timeSec));
  saveAndEmit({
    ...cur,
    solitaire: {
      wins: cur.solitaire.wins + 1,
      bestScore: Math.max(cur.solitaire.bestScore, safeScore),
      fastestSec:
        cur.solitaire.fastestSec === null
          ? safeTime
          : Math.min(cur.solitaire.fastestSec, safeTime),
    },
  });
}

export function recordSkiFreeRun(
  distanceM: number,
  score: number,
  escapedYeti: boolean,
): void {
  completeQuest('q-skifree-run');
  const cur = getArcadeScores();
  const safeDist = Math.max(0, Math.floor(distanceM));
  const safeScore = Math.max(0, Math.floor(score));
  saveAndEmit({
    ...cur,
    skifree: {
      bestDistance: Math.max(cur.skifree.bestDistance, safeDist),
      bestScore: Math.max(cur.skifree.bestScore, safeScore),
      yetiEscapes: cur.skifree.yetiEscapes + (escapedYeti ? 1 : 0),
    },
  });
}

export function recordReversiWin(margin: number): void {
  const cur = getArcadeScores();
  saveAndEmit({
    ...cur,
    reversi: {
      wins: cur.reversi.wins + 1,
      bestMargin: Math.max(cur.reversi.bestMargin, Math.floor(Math.max(0, margin))),
    },
  });
}

export function recordPinballScore(score: number, rank: string): void {
  const cur = getArcadeScores();
  const safeScore = Math.max(0, Math.floor(score));
  const isHigher = safeScore >= cur.pinball.highScore;
  saveAndEmit({
    ...cur,
    pinball: {
      highScore: Math.max(cur.pinball.highScore, safeScore),
      bestRank: isHigher ? rank : cur.pinball.bestRank,
    },
  });
}

export function recordPurbleBakery(score: number, cakesDelta = 1): void {
  const cur = getArcadeScores();
  const safeScore = Math.max(0, Math.floor(score));
  saveAndEmit({
    ...cur,
    purblePlace: {
      ...cur.purblePlace,
      cakesCompleted: cur.purblePlace.cakesCompleted + Math.max(0, Math.floor(cakesDelta)),
      bestBakeryScore: Math.max(cur.purblePlace.bestBakeryScore, safeScore),
    },
  });
}

export function recordPurblePairs(moves: number): void {
  const cur = getArcadeScores();
  const safeMoves = Math.max(1, Math.floor(moves));
  saveAndEmit({
    ...cur,
    purblePlace: {
      ...cur.purblePlace,
      bestPairsMoves:
        cur.purblePlace.bestPairsMoves === null
          ? safeMoves
          : Math.min(cur.purblePlace.bestPairsMoves, safeMoves),
    },
  });
}

export function recordPurbleShopWin(): void {
  const cur = getArcadeScores();
  saveAndEmit({
    ...cur,
    purblePlace: {
      ...cur.purblePlace,
      shopWins: cur.purblePlace.shopWins + 1,
    },
  });
}

export function recordHoverWin(score: number, elapsedSec: number): void {
  const cur = getArcadeScores();
  const safeScore = Math.max(0, Math.floor(score));
  const safeSec = Math.max(1, Math.floor(elapsedSec));
  saveAndEmit({
    ...cur,
    hover: {
      wins: cur.hover.wins + 1,
      bestScore: Math.max(cur.hover.bestScore, safeScore),
      fastestSec: cur.hover.fastestSec === null ? safeSec : Math.min(cur.hover.fastestSec, safeSec),
    },
  });
}

export function recordChessTitansResult(won: boolean, moves: number): void {
  const cur = getArcadeScores();
  const safeMoves = Math.max(1, Math.floor(moves));
  saveAndEmit({
    ...cur,
    chessTitans: {
      wins: cur.chessTitans.wins + (won ? 1 : 0),
      gamesPlayed: cur.chessTitans.gamesPlayed + 1,
      bestWinMoves: won
        ? cur.chessTitans.bestWinMoves === null
          ? safeMoves
          : Math.min(cur.chessTitans.bestWinMoves, safeMoves)
        : cur.chessTitans.bestWinMoves,
    },
  });
}

export function recordInkBallResult(score: number, level: number): void {
  const cur = getArcadeScores();
  const safeScore = Math.max(0, Math.floor(score));
  const safeLevel = Math.max(1, Math.floor(level));
  saveAndEmit({
    ...cur,
    inkball: {
      bestScore: Math.max(cur.inkball.bestScore, safeScore),
      bestLevel: Math.max(cur.inkball.bestLevel, safeLevel),
      gamesPlayed: cur.inkball.gamesPlayed + 1,
    },
  });
}

export function recordMahjongWin(timeSec: number): void {
  const cur = getArcadeScores();
  const safeSec = Math.max(1, Math.floor(timeSec));
  saveAndEmit({
    ...cur,
    mahjong: {
      wins: cur.mahjong.wins + 1,
      fastestSec: cur.mahjong.fastestSec === null ? safeSec : Math.min(cur.mahjong.fastestSec, safeSec),
    },
  });
}

export function recordSpiderWin(score: number): void {
  const cur = getArcadeScores();
  saveAndEmit({
    ...cur,
    spider: {
      wins: cur.spider.wins + 1,
      bestScore: Math.max(cur.spider.bestScore, Math.floor(Math.max(0, score))),
    },
  });
}

export function recordFreeCellWin(moves: number): void {
  const cur = getArcadeScores();
  const safe = Math.max(1, Math.floor(moves));
  saveAndEmit({
    ...cur,
    freecell: {
      wins: cur.freecell.wins + 1,
      bestMoves: cur.freecell.bestMoves === null ? safe : Math.min(cur.freecell.bestMoves, safe),
    },
  });
}

export function recordTinkerLevelClear(levelIndex: number, stars: number): void {
  const cur = getArcadeScores();
  const idx = Math.max(0, Math.floor(levelIndex));
  const safeStars = Math.max(1, Math.min(3, Math.floor(stars)));
  const prevStars = cur.tinker.levelStars[idx] ?? 0;
  const nextMap = { ...cur.tinker.levelStars, [idx]: Math.max(prevStars, safeStars) };
  const levelsCleared = Object.keys(nextMap).length;
  const totalStars = Object.values(nextMap).reduce((a, b) => a + b, 0);
  saveAndEmit({
    ...cur,
    tinker: {
      levelsCleared,
      totalStars,
      bestLevel: Math.max(cur.tinker.bestLevel, idx + 1),
      levelStars: nextMap,
    },
  });
}

export function recordHeartsResult(won: boolean, playerScore: number, shotMoon: boolean): void {
  const cur = getArcadeScores();
  const safeScore = Math.max(0, Math.floor(playerScore));
  saveAndEmit({
    ...cur,
    hearts: {
      wins: cur.hearts.wins + (won ? 1 : 0),
      gamesPlayed: cur.hearts.gamesPlayed + 1,
      moonsShot: cur.hearts.moonsShot + (shotMoon ? 1 : 0),
      lowestWinScore: won
        ? cur.hearts.lowestWinScore === null
          ? safeScore
          : Math.min(cur.hearts.lowestWinScore, safeScore)
        : cur.hearts.lowestWinScore,
    },
  });
}

export function resetArcadeScores(): void {
  saveAndEmit({
    minesweeper: { beginner: null, intermediate: null, expert: null },
    solitaire: { wins: 0, bestScore: 0, fastestSec: null },
    skifree: { bestDistance: 0, bestScore: 0, yetiEscapes: 0 },
    reversi: { wins: 0, bestMargin: 0 },
    pinball: { highScore: 0, bestRank: 'Cadet' },
    purblePlace: { cakesCompleted: 0, bestBakeryScore: 0, bestPairsMoves: null, shopWins: 0 },
    chessTitans: { wins: 0, gamesPlayed: 0, bestWinMoves: null },
    hover: { wins: 0, bestScore: 0, fastestSec: null },
    inkball: { bestScore: 0, bestLevel: 1, gamesPlayed: 0 },
    mahjong: { wins: 0, fastestSec: null },
    spider: { wins: 0, bestScore: 0 },
    freecell: { wins: 0, bestMoves: null },
    tinker: { levelsCleared: 0, totalStars: 0, bestLevel: 1, levelStars: {} },
    hearts: { wins: 0, gamesPlayed: 0, moonsShot: 0, lowestWinScore: null },
  });
}

// =========================================================================
// Lazy Mute-Safe Retro Web Audio Synthesizer
// =========================================================================

let sharedCtx: AudioContext | null = null;
let lastBounceTs = 0;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {
        /* ignore autoplay block */
      });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getEffectiveGain(): number {
  try {
    const mutedVal = getKernelValue(useRegistry.getState().tree, SIM_REG_PATH, 'Muted')?.data;
    if (Number(mutedVal) === 1) return 0;
    const mix = getLiveAudioMix();
    if (!mix.systemSoundsEnabled) return 0;
    return Math.max(0, Math.min(1, mix.master * mix.system));
  } catch {
    return 0.4;
  }
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  offsetSec = 0,
): void {
  const now = ctx.currentTime + offsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0005, gainPeak), now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playArcadeSfx(kind: ArcadeSfxKind): void {
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    switch (kind) {
      case 'click':
        playTone(ctx, 520, 320, 0.035, 'square', 0.04 * vol);
        break;
      case 'flag':
        playTone(ctx, 440, 680, 0.06, 'triangle', 0.07 * vol);
        break;
      case 'boom':
        playTone(ctx, 180, 38, 0.36, 'sawtooth', 0.16 * vol);
        playTone(ctx, 95, 28, 0.44, 'square', 0.1 * vol, 0.03);
        break;
      case 'win':
        playTone(ctx, 523.25, 523.25, 0.11, 'triangle', 0.09 * vol, 0);
        playTone(ctx, 659.25, 659.25, 0.11, 'triangle', 0.09 * vol, 0.09);
        playTone(ctx, 783.99, 783.99, 0.11, 'triangle', 0.09 * vol, 0.18);
        playTone(ctx, 1046.5, 1046.5, 0.28, 'triangle', 0.1 * vol, 0.27);
        break;
      case 'card-flip':
        playTone(ctx, 680, 920, 0.04, 'sine', 0.045 * vol);
        break;
      case 'card-bounce': {
        const now = performance.now();
        if (now - lastBounceTs < 55) return;
        lastBounceTs = now;
        playTone(ctx, 290 + Math.random() * 110, 140, 0.04, 'triangle', 0.032 * vol);
        break;
      }
      case 'ski-jump':
        playTone(ctx, 280, 760, 0.18, 'triangle', 0.08 * vol);
        break;
      case 'ski-crash':
        playTone(ctx, 150, 52, 0.18, 'sawtooth', 0.11 * vol);
        break;
      case 'reversi-flip':
        playTone(ctx, 360, 520, 0.045, 'sine', 0.05 * vol);
        break;
      case 'pinball-bumper':
        playTone(ctx, 640, 260, 0.08, 'triangle', 0.095 * vol);
        break;
      case 'pinball-flipper':
        playTone(ctx, 210, 420, 0.04, 'square', 0.04 * vol);
        break;
      case 'pinball-launch':
        playTone(ctx, 180, 880, 0.22, 'sawtooth', 0.08 * vol);
        break;
      case 'pinball-tilt':
        playTone(ctx, 120, 60, 0.32, 'sawtooth', 0.14 * vol);
        break;
      case 'yeti':
        playTone(ctx, 140, 62, 0.28, 'sawtooth', 0.14 * vol, 0);
        playTone(ctx, 220, 88, 0.25, 'square', 0.09 * vol, 0.12);
        break;
      case 'bakery-ding':
        playTone(ctx, 880, 1320, 0.14, 'sine', 0.08 * vol, 0);
        playTone(ctx, 1760, 1760, 0.22, 'triangle', 0.055 * vol, 0.06);
        break;
      case 'shutter':
        playTone(ctx, 920, 210, 0.045, 'square', 0.07 * vol, 0);
        playTone(ctx, 320, 110, 0.06, 'triangle', 0.05 * vol, 0.03);
        break;
      case 'mce-nav':
        playTone(ctx, 520, 660, 0.055, 'sine', 0.045 * vol, 0);
        break;
      case 'chess-move':
        playTone(ctx, 420, 210, 0.045, 'triangle', 0.075 * vol, 0);
        playTone(ctx, 980, 740, 0.025, 'sine', 0.03 * vol, 0.005);
        break;
      case 'chess-capture':
        playTone(ctx, 320, 110, 0.09, 'sawtooth', 0.075 * vol, 0);
        playTone(ctx, 1180, 560, 0.07, 'triangle', 0.065 * vol, 0.01);
        break;
      case 'chess-check':
        playTone(ctx, 740, 740, 0.09, 'triangle', 0.09 * vol, 0);
        playTone(ctx, 1108, 1108, 0.14, 'sine', 0.07 * vol, 0.07);
        break;
      case 'hover-flag':
        playTone(ctx, 523.25, 659.25, 0.09, 'triangle', 0.1 * vol, 0);
        playTone(ctx, 783.99, 1046.5, 0.16, 'sine', 0.09 * vol, 0.06);
        break;
      case 'hover-bump':
        playTone(ctx, 190, 95, 0.08, 'sawtooth', 0.08 * vol, 0);
        break;
      case 'ink-bounce': {
        const now = performance.now();
        if (now - lastBounceTs < 45) return;
        lastBounceTs = now;
        playTone(ctx, 420 + Math.random() * 140, 220, 0.055, 'triangle', 0.07 * vol, 0);
        break;
      }
      case 'ink-sink':
        playTone(ctx, 523.25, 783.99, 0.14, 'sine', 0.095 * vol, 0);
        playTone(ctx, 1046.5, 1318.5, 0.18, 'triangle', 0.08 * vol, 0.08);
        break;
      case 'ink-fail':
        playTone(ctx, 210, 110, 0.24, 'sawtooth', 0.11 * vol, 0);
        playTone(ctx, 160, 82, 0.26, 'square', 0.07 * vol, 0.08);
        break;
      case 'mahjong-clack':
        playTone(ctx, 760, 290, 0.04, 'triangle', 0.09 * vol, 0);
        playTone(ctx, 1180, 620, 0.025, 'sine', 0.045 * vol, 0.01);
        break;
      case 'tinker-step':
        playTone(ctx, 320, 210, 0.045, 'triangle', 0.055 * vol, 0);
        playTone(ctx, 640, 480, 0.02, 'sine', 0.025 * vol, 0.01);
        break;
      case 'tinker-cog':
        playTone(ctx, 987.77, 1318.51, 0.1, 'sine', 0.08 * vol, 0);
        playTone(ctx, 1567.98, 1975.53, 0.16, 'triangle', 0.06 * vol, 0.06);
        break;
      case 'tinker-switch':
        playTone(ctx, 420, 660, 0.05, 'square', 0.05 * vol, 0);
        playTone(ctx, 660, 880, 0.06, 'triangle', 0.055 * vol, 0.04);
        break;
      case 'tinker-laser':
        playTone(ctx, 1360, 380, 0.13, 'sawtooth', 0.06 * vol, 0);
        break;
      case 'tinker-teleport':
        playTone(ctx, 280, 1280, 0.14, 'sine', 0.075 * vol, 0);
        playTone(ctx, 1280, 520, 0.14, 'triangle', 0.06 * vol, 0.11);
        break;
      case 'tinker-zap':
        playTone(ctx, 220, 58, 0.28, 'sawtooth', 0.11 * vol, 0);
        playTone(ctx, 880, 120, 0.18, 'square', 0.07 * vol, 0.02);
        break;
      case 'hearts-moon':
        playTone(ctx, 523.25, 523.25, 0.12, 'triangle', 0.085 * vol, 0);
        playTone(ctx, 659.25, 659.25, 0.12, 'triangle', 0.09 * vol, 0.09);
        playTone(ctx, 783.99, 783.99, 0.12, 'triangle', 0.09 * vol, 0.18);
        playTone(ctx, 1046.5, 1046.5, 0.16, 'sine', 0.095 * vol, 0.27);
        playTone(ctx, 1318.51, 1318.51, 0.36, 'sine', 0.1 * vol, 0.36);
        break;
      case 'mail-chime':
        playTone(ctx, 659.25, 659.25, 0.14, 'sine', 0.08 * vol, 0);
        playTone(ctx, 987.77, 987.77, 0.24, 'sine', 0.085 * vol, 0.09);
        playTone(ctx, 1318.51, 1318.51, 0.32, 'triangle', 0.05 * vol, 0.18);
        break;
    }
  } catch {
    /* Web Audio unavailable or blocked */
  }
}

const DTMF_MAP: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
};

/** Real dual-tone multi-frequency (DTMF) phone dialer synthesizer for Cardfile F5 Autodial. */
export function playDtmfDigit(digit: string, durationSec = 0.12): void {
  const pair = DTMF_MAP[digit];
  if (!pair) return;
  const vol = getEffectiveGain();
  if (vol <= 0.01) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    playTone(ctx, pair[0], pair[0], durationSec, 'sine', 0.075 * vol);
    playTone(ctx, pair[1], pair[1], durationSec, 'sine', 0.075 * vol);
  } catch {
    /* ignore Web Audio error */
  }
}
