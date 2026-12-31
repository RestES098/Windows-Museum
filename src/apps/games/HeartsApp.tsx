/**
 * Phase 5H-Final: Authentic Microsoft Hearts (`MSHEARTS.EXE`)
 * - Era-adaptive table: Classic green baize `"The Microsoft Hearts Network"` (`3.1 / 95 / xp`)
 *   morphing into glossy Vista / Win 7 Aero obsidian-emerald glass felt.
 * - Complete Official Black Lady rules:
 *   * 3 smart AI opponents (Pauline / Ben / Michele) with danger-avoidance & void-dumping strategy
 *   * 4-round passing cycle (Pass 3 Left -> Right -> Across -> Hold)
 *   * Mandatory `2 of Clubs` leads Trick 1; zero points allowed on Trick 1
 *   * Strict follow-suit enforcement & `Hearts Broken` tracking
 *   * `Queen of Spades` = 13 pts, each Heart = 1 pt, authentic `Shoot the Moon!` (0 / +26x3)
 *   * First player >= 100 ends the match (lowest score wins), recorded in `arcadeScoresStore.ts`
 * - Zero Unicode emojis or raw dingbats; pure inline SVG suits & cards; unified z-stack.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { useSystem } from '../../kernel/system';
import {
  playArcadeSfx,
  recordHeartsResult,
  useArcadeScores,
} from '../../system/arcadeScoresStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';

export const HEARTS_OPEN_EVENT = 'wes:open-hearts';

export function openHearts(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(HEARTS_OPEN_EVENT));
}

type Suit = 'clubs' | 'diamonds' | 'spades' | 'hearts';
type Seat = 0 | 1 | 2 | 3; // 0=You(South), 1=West(Ben), 2=North(Pauline), 3=East(Michele)
type PassDir = 'left' | 'right' | 'across' | 'hold';

interface Card {
  id: string;
  suit: Suit;
  rank: number; // 2..14 (14 = Ace)
}

interface TrickPlay {
  seat: Seat;
  card: Card;
}

const SEAT_NAMES: Record<Seat, string> = {
  0: 'You',
  1: 'Ben',
  2: 'Pauline',
  3: 'Michele',
};

const SUIT_ORDER: Record<Suit, number> = { clubs: 0, diamonds: 1, spades: 2, hearts: 3 };
const RANK_TEXT: Record<number, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

const isRedSuit = (s: Suit) => s === 'hearts' || s === 'diamonds';
const isQueenOfSpades = (c: Card) => c.suit === 'spades' && c.rank === 12;
const cardPoints = (c: Card) => (isQueenOfSpades(c) ? 13 : c.suit === 'hearts' ? 1 : 0);

const SuitSvg: React.FC<{ suit: Suit; size?: number }> = ({ suit, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill={isRedSuit(suit) ? '#DC2626' : '#0F172A'} aria-hidden="true">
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

function sortHand(hand: Card[]): Card[] {
  return [...hand].sort((a, b) => SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || a.rank - b.rank);
}

function dealDeck(): Card[][] {
  const deck: Card[] = [];
  (['clubs', 'diamonds', 'spades', 'hearts'] as Suit[]).forEach((suit) => {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return [
    sortHand(deck.slice(0, 13)),
    sortHand(deck.slice(13, 26)),
    sortHand(deck.slice(26, 39)),
    sortHand(deck.slice(39, 52)),
  ];
}

function getPassDir(roundIdx: number): PassDir {
  const m = roundIdx % 4;
  return m === 0 ? 'left' : m === 1 ? 'right' : m === 2 ? 'across' : 'hold';
}

function getPassTarget(seat: Seat, dir: PassDir): Seat {
  if (dir === 'left') return ((seat + 1) % 4) as Seat;
  if (dir === 'right') return ((seat + 3) % 4) as Seat;
  if (dir === 'across') return ((seat + 2) % 4) as Seat;
  return seat;
}

function getLegalCards(hand: Card[], trick: TrickPlay[], trickNum: number, heartsBroken: boolean): Card[] {
  if (trickNum === 0 && trick.length === 0) {
    const twoClub = hand.find((c) => c.suit === 'clubs' && c.rank === 2);
    if (twoClub) return [twoClub];
  }
  if (trick.length === 0) {
    if (heartsBroken) return hand;
    const nonHearts = hand.filter((c) => c.suit !== 'hearts');
    return nonHearts.length > 0 ? nonHearts : hand;
  }
  const leadSuit = trick[0].card.suit;
  const matching = hand.filter((c) => c.suit === leadSuit);
  if (matching.length > 0) return matching;
  if (trickNum === 0) {
    const safe = hand.filter((c) => cardPoints(c) === 0);
    return safe.length > 0 ? safe : hand;
  }
  return hand;
}

function pickAiPass(hand: Card[]): Card[] {
  return [...hand]
    .sort((a, b) => {
      const score = (c: Card) => (isQueenOfSpades(c) ? 100 : c.suit === 'spades' && c.rank > 12 ? 75 + c.rank : c.suit === 'hearts' ? 40 + c.rank : c.rank);
      return score(b) - score(a);
    })
    .slice(0, 3);
}

function pickAiCard(hand: Card[], trick: TrickPlay[], trickNum: number, heartsBroken: boolean): Card {
  const legal = getLegalCards(hand, trick, trickNum, heartsBroken);
  if (legal.length === 1) return legal[0];

  if (trick.length === 0) {
    // Lead lowest safe card, avoid high spades/hearts
    return [...legal].sort((a, b) => (a.suit === 'hearts' ? 20 : 0) + a.rank - ((b.suit === 'hearts' ? 20 : 0) + b.rank))[0];
  }

  const leadSuit = trick[0].card.suit;
  const hasLead = legal[0].suit === leadSuit;
  if (hasLead) {
    const maxSoFar = Math.max(...trick.filter((t) => t.card.suit === leadSuit).map((t) => t.card.rank));
    const safeUnder = legal.filter((c) => c.rank < maxSoFar);
    if (safeUnder.length > 0) {
      return safeUnder[safeUnder.length - 1];
    }
    // Last to play on trick with no points? take high safely
    const trickHasPts = trick.some((t) => cardPoints(t.card) > 0);
    if (trick.length === 3 && !trickHasPts) {
      return legal[legal.length - 1];
    }
    // Avoid dumping Q of spades if possible
    const nonQs = legal.filter((c) => !isQueenOfSpades(c));
    return nonQs.length > 0 ? nonQs[0] : legal[0];
  }

  // Void in lead suit: dump Queen of Spades, then high hearts, then high cards
  const qs = legal.find(isQueenOfSpades);
  if (qs) return qs;
  const hearts = legal.filter((c) => c.suit === 'hearts');
  if (hearts.length > 0) return hearts[hearts.length - 1];
  return [...legal].sort((a, b) => b.rank - a.rank)[0];
}

function findTrickWinner(trick: TrickPlay[]): Seat {
  const leadSuit = trick[0].card.suit;
  let win = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (trick[i].card.suit === leadSuit && trick[i].card.rank > win.card.rank) {
      win = trick[i];
    }
  }
  return win.seat;
}

export const HeartsApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [open, setOpen] = useState(false);
  const [roundIdx, setRoundIdx] = useState(0);
  const [hands, setHands] = useState<Card[][]>(() => dealDeck());
  const [totalScores, setTotalScores] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [roundPts, setRoundPts] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [phase, setPhase] = useState<'pass' | 'play' | 'resolving' | 'roundEnd' | 'gameOver'>('pass');
  const [selectedPass, setSelectedPass] = useState<string[]>([]);
  const [turn, setTurn] = useState<Seat>(0);
  const [trick, setTrick] = useState<TrickPlay[]>([]);
  const [trickNum, setTrickNum] = useState(0);
  const [heartsBroken, setHeartsBroken] = useState(false);
  const [hintCardId, setHintCardId] = useState<string | null>(null);
  const [banner, setBanner] = useState('');
  const [shotMoonThisGame, setShotMoonThisGame] = useState(false);

  const timerRef = useRef<number | null>(null);

  const win = useWindowDragResize({
    open,
    defaultWidth: 820,
    defaultHeight: 610,
    minWidth: 480,
    minHeight: 440,
  });

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(HEARTS_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(HEARTS_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  const startPlayPhase = useCallback((dealt: Card[][]) => {
    let starter: Seat = 0;
    for (let s = 0; s < 4; s++) {
      if (dealt[s].some((c) => c.suit === 'clubs' && c.rank === 2)) {
        starter = s as Seat;
        break;
      }
    }
    setHands(dealt);
    setRoundPts([0, 0, 0, 0]);
    setTrick([]);
    setTrickNum(0);
    setHeartsBroken(false);
    setTurn(starter);
    setHintCardId(null);
    setSelectedPass([]);
    setPhase('play');
    setBanner('');
  }, []);

  const startRound = useCallback(
    (nextRoundIdx: number, resetMatch = false) => {
      clearTimer();
      const dealt = dealDeck();
      setRoundIdx(nextRoundIdx);
      if (resetMatch) {
        setTotalScores([0, 0, 0, 0]);
        setShotMoonThisGame(false);
      }
      const pDir = getPassDir(nextRoundIdx);
      if (pDir === 'hold') {
        startPlayPhase(dealt);
      } else {
        setHands(dealt);
        setRoundPts([0, 0, 0, 0]);
        setTrick([]);
        setTrickNum(0);
        setHeartsBroken(false);
        setSelectedPass([]);
        setHintCardId(null);
        setPhase('pass');
        setBanner('');
      }
    },
    [startPlayPhase],
  );

  const confirmPass = () => {
    if (phase !== 'pass' || selectedPass.length !== 3) return;
    const pDir = getPassDir(roundIdx);
    const outgoing: Card[][] = hands.map((hand, s) => {
      if (s === 0) return hand.filter((c) => selectedPass.includes(c.id));
      return pickAiPass(hand);
    });
    const nextHands: Card[][] = hands.map((hand, s) => {
      const ids = new Set(outgoing[s].map((c) => c.id));
      return hand.filter((c) => !ids.has(c.id));
    });
    for (let s = 0; s < 4; s++) {
      const dst = getPassTarget(s as Seat, pDir);
      nextHands[dst] = sortHand([...nextHands[dst], ...outgoing[s]]);
    }
    playArcadeSfx('card-flip');
    startPlayPhase(nextHands);
  };

  const commitCardPlay = useCallback(
    (seat: Seat, card: Card) => {
      const nextHands = hands.map((h, i) => (i === seat ? h.filter((c) => c.id !== card.id) : h));
      const nextTrick: TrickPlay[] = [...trick, { seat, card }];
      const brokeNow = heartsBroken || card.suit === 'hearts' || isQueenOfSpades(card);
      setHands(nextHands);
      setTrick(nextTrick);
      setHeartsBroken(brokeNow);
      setHintCardId(null);
      playArcadeSfx('card-flip');

      if (nextTrick.length < 4) {
        setTurn(((seat + 1) % 4) as Seat);
        return;
      }

      // Resolve completed trick after short glide pause
      setPhase('resolving');
      const winner = findTrickWinner(nextTrick);
      const pts = nextTrick.reduce((sum, tp) => sum + cardPoints(tp.card), 0);
      timerRef.current = window.setTimeout(() => {
        const nextRoundPts: [number, number, number, number] = [...roundPts] as [number, number, number, number];
        nextRoundPts[winner] += pts;
        setRoundPts(nextRoundPts);
        setTrick([]);

        if (trickNum + 1 >= 13) {
          // Score round & check Shoot the Moon!
          const moonSeat = nextRoundPts.findIndex((p) => p === 26);
          const applied: [number, number, number, number] = [...nextRoundPts] as [number, number, number, number];
          let playerShotMoon = false;
          if (moonSeat >= 0) {
            for (let i = 0; i < 4; i++) applied[i] = i === moonSeat ? 0 : 26;
            if (moonSeat === 0) {
              playerShotMoon = true;
              setShotMoonThisGame(true);
            }
            playArcadeSfx('hearts-moon');
            setBanner(
              isFa
                ? `${SEAT_NAMES[moonSeat as Seat]} ماه را شکار کرد (Shoot the Moon)! +26 به بقیه!`
                : `${SEAT_NAMES[moonSeat as Seat]} Shot the Moon! +26 to everyone else!`,
            );
          } else {
            setBanner(isFa ? 'پایان دست!' : 'Hand Complete!');
          }

          const nextTotal: [number, number, number, number] = [
            totalScores[0] + applied[0],
            totalScores[1] + applied[1],
            totalScores[2] + applied[2],
            totalScores[3] + applied[3],
          ];
          setTotalScores(nextTotal);
          if (nextTotal.some((sc) => sc >= 100)) {
            const minScore = Math.min(...nextTotal);
            const won = nextTotal[0] === minScore;
            recordHeartsResult(won, nextTotal[0], shotMoonThisGame || playerShotMoon);
            playArcadeSfx(won ? 'win' : 'boom');
            setPhase('gameOver');
            setBanner(
              won
                ? isFa
                  ? `شما برنده شدید با ${nextTotal[0]} امتیاز!`
                  : `You Won! Lowest score: ${nextTotal[0]}`
                : isFa
                  ? `پایان بازی! امتیاز شما: ${nextTotal[0]}`
                  : `Game Over! Your score: ${nextTotal[0]}`,
            );
          } else {
            setPhase('roundEnd');
          }
        } else {
          setTrickNum((n) => n + 1);
          setTurn(winner);
          setPhase('play');
        }
      }, 720);
    },
    [hands, trick, heartsBroken, roundPts, trickNum, totalScores, isFa, shotMoonThisGame],
  );

  // Drive AI turns cleanly
  useEffect(() => {
    if (!open || phase !== 'play' || turn === 0) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      const card = pickAiCard(hands[turn], trick, trickNum, heartsBroken);
      if (card) commitCardPlay(turn, card);
    }, 460);
    return clearTimer;
  }, [open, phase, turn, hands, trick, trickNum, heartsBroken, commitCardPlay]);

  if (!open) return null;

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isAero = era === 'vista' || era === '7';
  const legalPlayerIds =
    phase === 'play' && turn === 0
      ? new Set(getLegalCards(hands[0], trick, trickNum, heartsBroken).map((c) => c.id))
      : new Set<string>();
  const pDir = getPassDir(roundIdx);

  const renderCard = (card: Card, active: boolean, selected: boolean, hinted: boolean, onClick?: () => void) => (
    <button
      key={card.id}
      type="button"
      onClick={onClick}
      disabled={!active && !selected}
      className={`w-12 h-[70px] sm:w-[54px] sm:h-[76px] rounded-[5px] bg-white border flex flex-col justify-between p-1 shadow transition-transform shrink-0 ${
        selected
          ? '-translate-y-3 border-amber-400 ring-2 ring-amber-400 cursor-pointer'
          : hinted
            ? '-translate-y-2 border-sky-400 ring-2 ring-sky-400 cursor-pointer'
            : active
              ? 'border-slate-400 hover:-translate-y-2 cursor-pointer'
              : 'border-slate-400/70 opacity-65 cursor-not-allowed'
      }`}
    >
      <div className={`text-[11px] font-bold leading-none flex items-center gap-0.5 ${isRedSuit(card.suit) ? 'text-red-600' : 'text-slate-900'}`}>
        <span>{RANK_TEXT[card.rank]}</span>
        <SuitSvg suit={card.suit} size={9} />
      </div>
      <div className="self-center">
        <SuitSvg suit={card.suit} size={18} />
      </div>
      <div className={`self-end text-[10px] font-bold leading-none ${isRedSuit(card.suit) ? 'text-red-600' : 'text-slate-900'}`}>
        {RANK_TEXT[card.rank]}
      </div>
    </button>
  );

  return (
    <div
      data-testid="hearts-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      dir={isFa ? 'rtl' : 'ltr'}
      className={`flex flex-col overflow-hidden shadow-2xl border select-none text-xs ${
        isClassic
          ? 'bg-[#C0C0C0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
          : isAero
            ? 'bg-[#092C23]/95 border-emerald-300/45 rounded-lg backdrop-blur-md text-white'
            : 'bg-[#ECE9D8] border-2 border-[#0054E3] rounded-t-md'
      }`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 cursor-move font-semibold text-white"
        style={{
          background: isClassic
            ? '#000080'
            : isAero
              ? 'linear-gradient(180deg, #0D5C46 0%, #052920 100%)'
              : 'linear-gradient(180deg, #0058EE 0%, #0054E3 100%)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <SuitSvg suit="hearts" size={14} />
          <span className="truncate">
            {isClassic ? 'The Microsoft Hearts Network' : isFa ? 'بازی ورق هارتز (Microsoft Hearts)' : 'Microsoft Hearts'}
          </span>
        </div>
        <div className="flex items-center gap-1.5" data-no-drag="true">
          <button
            type="button"
            onClick={() => startRound(0, true)}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] cursor-pointer"
          >
            {isFa ? 'بازی جدید' : 'New Game'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (phase === 'play' && turn === 0) {
                setHintCardId(pickAiCard(hands[0], trick, trickNum, heartsBroken).id);
              }
            }}
            className="px-2 py-0.5 rounded bg-sky-600/80 hover:bg-sky-500 text-[11px] cursor-pointer"
          >
            {isFa ? 'راهنما' : 'Hint'}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Microsoft Hearts"
            className="ms-1 w-6 h-5 flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      </div>

      {/* Felt Table */}
      <div
        className="flex-1 min-h-0 flex flex-col justify-between p-3 relative overflow-hidden"
        style={{
          background: isAero
            ? 'radial-gradient(circle at 50% 42%, #0F766E 0%, #064E3B 58%, #022C22 100%)'
            : '#006B3C',
        }}
      >
        {/* Top Seat (Pauline) */}
        <div className="flex items-start justify-between gap-2 text-white">
          <div className="text-[10.5px] bg-black/40 border border-white/15 rounded px-2 py-1 font-mono">
            <div>{isFa ? 'بردها:' : 'Wins:'} {scores.hearts.wins} | {isFa ? 'ماه:' : 'Moons:'} {scores.hearts.moonsShot}</div>
            <div>{heartsBroken ? (isFa ? 'دل شکسته شد' : 'Hearts Broken') : isFa ? 'دل قفل است' : 'Hearts Intact'}</div>
          </div>

          <div className={`px-3 py-1 rounded-full text-xs font-semibold border ${turn === 2 && phase === 'play' ? 'bg-amber-400 text-black border-white' : 'bg-black/40 border-white/20'}`}>
            Pauline ({hands[2].length}) · {totalScores[2]} {roundPts[2] > 0 ? `(+${roundPts[2]})` : ''}
          </div>

          <div className="text-[10.5px] bg-black/40 border border-white/15 rounded px-2 py-1 font-mono">
            {isFa ? `دست ${roundIdx + 1}` : `Hand ${roundIdx + 1}`} · {pDir.toUpperCase()}
          </div>
        </div>

        {/* Middle Arena: West | Trick Pile | East */}
        <div className="flex items-center justify-between gap-2 my-auto py-3">
          <div className={`px-2.5 py-2 rounded-lg border text-white text-center min-w-[92px] ${turn === 1 && phase === 'play' ? 'bg-amber-400 text-black border-white font-bold' : 'bg-black/40 border-white/20'}`}>
            <div className="text-xs font-semibold">Ben</div>
            <div className="text-[10px] font-mono">{hands[1].length} cards</div>
            <div className="text-[10.5px] font-mono">{totalScores[1]} {roundPts[1] > 0 ? `(+${roundPts[1]})` : ''}</div>
          </div>

          {/* Center Trick Pile */}
          <div className="relative w-56 h-44 flex items-center justify-center rounded-2xl border border-white/15 bg-black/20">
            {trick.map((tp) => {
              const posClass =
                tp.seat === 0
                  ? 'translate-y-8'
                  : tp.seat === 2
                    ? '-translate-y-8'
                    : tp.seat === 1
                      ? '-translate-x-12'
                      : 'translate-x-12';
              return (
                <div key={tp.card.id} className={`absolute transition-all ${posClass}`}>
                  {renderCard(tp.card, false, false, false)}
                </div>
              );
            })}

            {phase === 'pass' && (
              <div className="z-10 px-3 py-2.5 rounded-xl bg-black/80 border border-amber-300/60 text-white text-center space-y-2">
                <div className="font-bold text-amber-300">
                  {isFa ? `۳ کارت انتخاب کنید (${pDir})` : `Select 3 cards to pass ${pDir}`}
                </div>
                <div className="font-mono text-[11px]">{selectedPass.length}/3</div>
                <button
                  type="button"
                  disabled={selectedPass.length !== 3}
                  onClick={confirmPass}
                  className="px-3 py-1 rounded bg-amber-400 text-black font-bold disabled:opacity-40 cursor-pointer"
                >
                  {isFa ? 'انتقال کارت‌ها' : 'Pass Cards'}
                </button>
              </div>
            )}

            {(phase === 'roundEnd' || phase === 'gameOver') && (
              <div className="z-10 px-4 py-3 rounded-xl bg-black/85 border border-amber-300 text-white text-center space-y-2 max-w-[230px]">
                <div className="font-bold text-amber-300 text-sm">{banner}</div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10.5px] font-mono">
                  <span>You: {totalScores[0]}</span>
                  <span>Ben: {totalScores[1]}</span>
                  <span>Pauline: {totalScores[2]}</span>
                  <span>Michele: {totalScores[3]}</span>
                </div>
                <button
                  type="button"
                  onClick={() => (phase === 'gameOver' ? startRound(0, true) : startRound(roundIdx + 1, false))}
                  className="px-3 py-1 rounded bg-amber-400 text-black font-bold cursor-pointer"
                >
                  {phase === 'gameOver' ? (isFa ? 'شروع مجدد' : 'Play Again') : isFa ? 'دست بعدی' : 'Next Hand'}
                </button>
              </div>
            )}
          </div>

          <div className={`px-2.5 py-2 rounded-lg border text-white text-center min-w-[92px] ${turn === 3 && phase === 'play' ? 'bg-amber-400 text-black border-white font-bold' : 'bg-black/40 border-white/20'}`}>
            <div className="text-xs font-semibold">Michele</div>
            <div className="text-[10px] font-mono">{hands[3].length} cards</div>
            <div className="text-[10.5px] font-mono">{totalScores[3]} {roundPts[3] > 0 ? `(+${roundPts[3]})` : ''}</div>
          </div>
        </div>

        {/* Player Hand */}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 text-white">
            <span className={`px-3 py-0.5 rounded-full text-xs font-semibold border ${turn === 0 && phase === 'play' ? 'bg-amber-400 text-black border-white' : 'bg-black/40 border-white/20'}`}>
              {isFa ? 'شما' : 'You'}: {totalScores[0]} {roundPts[0] > 0 ? `(+${roundPts[0]})` : ''}
            </span>
            {phase === 'play' && turn === 0 && (
              <span className="text-[11px] text-amber-200 font-semibold">
                {trickNum === 0 && trick.length === 0
                  ? isFa
                    ? 'بازی را با ۲ گشنیز شروع کنید'
                    : 'Lead the 2 of Clubs'
                  : isFa
                    ? 'نوبت شماست'
                    : 'Your turn'}
              </span>
            )}
          </div>

          <div className="flex items-end justify-center gap-1 overflow-x-auto pt-3 pb-1 px-2" dir="ltr">
            {hands[0].map((card) => {
              if (phase === 'pass') {
                const isSel = selectedPass.includes(card.id);
                return renderCard(card, selectedPass.length < 3 || isSel, isSel, false, () => {
                  setSelectedPass((prev) =>
                    prev.includes(card.id)
                      ? prev.filter((id) => id !== card.id)
                      : prev.length < 3
                        ? [...prev, card.id]
                        : prev,
                  );
                });
              }
              const legal = legalPlayerIds.has(card.id);
              return renderCard(card, legal, false, hintCardId === card.id, () => {
                if (legal) commitCardPlay(0, card);
              });
            })}
          </div>
        </div>
      </div>

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light={isAero} />}
    </div>
  );
};
