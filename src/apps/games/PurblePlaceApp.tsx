/**
 * Phase 5F-2C-Ultra: Storybook Illustrated AAA `Purble Place 3-in-1` (`PurblePlace.exe`)
 * - Animated Fairytale Town Hub: drifting clouds, rotating wooden windmill,
 *   puffing bakery chimney smoke, floating butterflies & 3 illustrated cottages.
 * - 1. `Comfy Cakes`: 100% visual mechanical conveyor factory (ZERO text-button forms!):
 *      CRT Customer Order TV Monitor with live green checkmarks, horizontal animated
 *      conveyor belt (`Left/Right` brass buttons & arrow keys) under 6 illustrated overhead
 *      stations (Pan Dropper, Liquid Batter Canisters w/ pouring stream, Glowing Brick & Brass
 *      Hearth Oven w/ steam & analog dial, Cream Filling Injector for 2-layer cakes, Glossy
 *      Icing Waterfall, Garnish Turret) + Ribbon Gift-Box shipping chute with confetti burst!
 * - 2. `Purble Pairs`: 3D embossed emerald-glass clover tiles with real `rotateY(180deg)` flip,
 *      12 multi-color bespoke storybook SVGs, and 3 REAL Special Bonus Tiles:
 *      `Sneak Peek` (3x3 reveal), `Bonus Time` (-2 moves / bonus banner), `Chef Wildcard`!
 * - 3. `Purble Shop`: Theatrical velvet boutique stage with parting curtains, blinking Purble
 *      character, 100% visual mini-SVG accessory shelves (ZERO `Style 1/2/3` text buttons),
 *      and Mastermind Guess Rack with emerald-star & golden-jewel pegs!
 * - ZERO Unicode emojis or UI dingbats — pure crisp inline SVGs & CSS animations only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppSpecificIcon } from '../../components/AppSpecificIcons';
import { useRealismStore } from '../../components/realismStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../../system/windowStackStore';
import {
  playArcadeSfx,
  recordPurbleBakery,
  recordPurblePairs,
  recordPurbleShopWin,
  useArcadeScores,
} from '../../system/arcadeScoresStore';

export const PURBLE_PLACE_OPEN_EVENT = 'wes:open-purble-place';

export function openPurblePlace(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PURBLE_PLACE_OPEN_EVENT));
}

const PURBLE_ANIM_CSS = `
@keyframes pp-cloud { 0%, 100% { transform: translateX(-24px); } 50% { transform: translateX(24px); } }
@keyframes pp-smoke { 0% { transform: translateY(0) scale(0.7); opacity: 0.72; } 100% { transform: translateY(-38px) scale(1.6); opacity: 0; } }
@keyframes pp-steam { 0% { transform: translateY(0); opacity: 0.78; } 100% { transform: translateY(-20px); opacity: 0; } }
@keyframes pp-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes pp-flutter { 0%, 100% { transform: translate(0, 0) scaleX(1); } 50% { transform: translate(12px, -9px) scaleX(0.6); } }
@keyframes pp-belt { from { background-position: 0 0; } to { background-position: 32px 0; } }
@keyframes pp-drop { 0% { transform: translateY(-28px) scale(0.86); opacity: 0.4; } 70% { transform: translateY(3px) scale(1.04); opacity: 1; } 100% { transform: translateY(0) scale(1); } }
@keyframes pp-confetti { 0% { transform: translateY(0) rotate(0deg); opacity: 1; } 100% { transform: translateY(65px) rotate(280deg); opacity: 0; } }
@keyframes pp-blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.12); } }
@media (prefers-reduced-motion: reduce) {
  .pp-cloud, .pp-smoke, .pp-steam, .pp-spin, .pp-flutter, .pp-belt, .pp-drop, .pp-confetti, .pp-blink { animation: none !important; }
}
`;

const CheckSvg: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8.5l3.3 3.3L13 4.8" />
  </svg>
);

const ArrowSvg: React.FC<{ dir: 'left' | 'right'; size?: number }> = ({ dir, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {dir === 'left' ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
  </svg>
);

// =========================================================================
// 1. COMFY CAKES — 100% VISUAL MECHANICAL BAKERY CONVEYOR
// =========================================================================

type CakeShape = 'circle' | 'square' | 'heart';
type CakeBatter = 'vanilla' | 'chocolate' | 'strawberry';
type CakeFilling = 'none' | 'cream' | 'berry' | 'ganache';
type CakeIcing = 'chocolate' | 'pink' | 'white' | 'mint';
type CakeTopping = 'sprinkles' | 'cherry' | 'star' | 'swirl';
type Difficulty = 'beginner' | 'intermediate' | 'advanced';

interface CakeSpec {
  shape: CakeShape;
  batter: CakeBatter;
  filling: CakeFilling;
  icing: CakeIcing;
  topping: CakeTopping;
  baked: boolean;
  layers: 1 | 2;
}

const SHAPES: CakeShape[] = ['circle', 'square', 'heart'];
const BATTERS: CakeBatter[] = ['vanilla', 'chocolate', 'strawberry'];
const FILLINGS: CakeFilling[] = ['cream', 'berry', 'ganache'];
const ICINGS: CakeIcing[] = ['chocolate', 'pink', 'white', 'mint'];
const TOPPINGS: CakeTopping[] = ['sprinkles', 'cherry', 'star', 'swirl'];

const BATTER_HEX: Record<CakeBatter, [string, string]> = {
  vanilla: ['#FEF3C7', '#D9A74A'],
  chocolate: ['#9A4F22', '#471F08'],
  strawberry: ['#FBCFE8', '#DB6A9E'],
};
const FILLING_HEX: Record<CakeFilling, string> = {
  none: 'transparent',
  cream: '#FFFBEB',
  berry: '#BE185D',
  ganache: '#451A03',
};
const ICING_HEX: Record<CakeIcing, [string, string]> = {
  chocolate: ['#78350F', '#3B1506'],
  pink: ['#F9A8D4', '#DB2777'],
  white: ['#FFFFFF', '#DBEAFE'],
  mint: ['#6EE7B7', '#059669'],
};

function randomPick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeOrder(diff: Difficulty): CakeSpec {
  const layers: 1 | 2 = diff === 'beginner' ? 1 : 2;
  return {
    shape: randomPick(diff === 'beginner' ? SHAPES.slice(0, 2) : SHAPES),
    batter: randomPick(BATTERS),
    filling: layers === 2 ? randomPick(FILLINGS) : 'none',
    icing: randomPick(ICINGS),
    topping: randomPick(TOPPINGS),
    baked: true,
    layers,
  };
}

const Cake3DSvg: React.FC<{ spec: Partial<CakeSpec>; size?: number; panOnly?: boolean }> = ({ spec, size = 82, panOnly = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const shape = spec.shape ?? 'circle';
  const [bTop, bBot] = spec.batter ? BATTER_HEX[spec.batter] : ['#E2E8F0', '#94A3B8'];
  const icingPair = spec.icing ? ICING_HEX[spec.icing] : null;
  const isTwo = (spec.layers ?? 1) === 2;
  const baseY = isTwo ? 66 : 62;
  const bodyH = isTwo ? 12 : 17;

  return (
    <svg width={size} height={size} viewBox="0 0 92 84" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${uid}-bat`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={bBot} />
          <stop offset="38%" stopColor={bTop} />
          <stop offset="100%" stopColor={bBot} />
        </linearGradient>
        {icingPair && (
          <linearGradient id={`${uid}-ice`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={icingPair[0]} />
            <stop offset="100%" stopColor={icingPair[1]} />
          </linearGradient>
        )}
      </defs>
      {/* Metallic Cake Pan */}
      <ellipse cx="46" cy="70" rx="34" ry="8.5" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
      <ellipse cx="46" cy="68" rx="30" ry="6.2" fill="#E2E8F0" />
      {panOnly && shape === 'heart' && (
        <path d="M46 69 C32 61 28 52 38 50 C43 49 46 53 46 53 C46 53 49 49 54 50 C64 52 60 61 46 69Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
      )}
      {panOnly && shape === 'square' && (
        <rect x="26" y="54" width="40" height="14" rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
      )}
      {!panOnly && spec.batter && (
        <g opacity={spec.baked ? 1 : 0.86}>
          {shape === 'square' ? (
            <>
              <rect x="22" y={baseY - bodyH} width="48" height={bodyH} rx="2.5" fill={`url(#${uid}-bat)`} stroke="#5C2D12" strokeWidth="1.2" />
              {isTwo && (
                <>
                  <rect x="22" y={baseY - bodyH - 5} width="48" height="5" fill={spec.filling && spec.filling !== 'none' ? FILLING_HEX[spec.filling] : '#E2E8F0'} />
                  <rect x="22" y={baseY - bodyH * 2 - 5} width="48" height={bodyH} rx="2.5" fill={`url(#${uid}-bat)`} stroke="#5C2D12" strokeWidth="1.2" />
                </>
              )}
              <polygon points={`22,${baseY - (isTwo ? bodyH * 2 + 5 : bodyH)} 70,${baseY - (isTwo ? bodyH * 2 + 5 : bodyH)} 64,${baseY - (isTwo ? bodyH * 2 + 17 : bodyH + 12)} 28,${baseY - (isTwo ? bodyH * 2 + 17 : bodyH + 12)}`} fill={icingPair ? `url(#${uid}-ice)` : bTop} stroke="#5C2D12" strokeWidth="1.1" />
            </>
          ) : shape === 'heart' ? (
            <>
              <path d={`M46 ${baseY + 4} C22 ${baseY - 4} 16 ${baseY - 22} 31 ${baseY - 26} C39 ${baseY - 28} 44 ${baseY - 22} 46 ${baseY - 19} C48 ${baseY - 22} 53 ${baseY - 28} 61 ${baseY - 26} C76 ${baseY - 22} 70 ${baseY - 4} 46 ${baseY + 4} Z`} fill={`url(#${uid}-bat)`} stroke="#5C2D12" strokeWidth="1.2" />
              {isTwo && spec.filling && spec.filling !== 'none' && (
                <path d={`M23 ${baseY - 10} Q46 ${baseY - 1} 69 ${baseY - 10}`} fill="none" stroke={FILLING_HEX[spec.filling]} strokeWidth="4" strokeLinecap="round" />
              )}
              {icingPair && (
                <path d={`M46 ${baseY - 10} C25 ${baseY - 16} 21 ${baseY - 30} 33 ${baseY - 33} C40 ${baseY - 35} 45 ${baseY - 29} 46 ${baseY - 27} C47 ${baseY - 29} 52 ${baseY - 35} 59 ${baseY - 33} C71 ${baseY - 30} 67 ${baseY - 16} 46 ${baseY - 10} Z`} fill={`url(#${uid}-ice)`} stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
              )}
            </>
          ) : (
            <>
              <path d={`M20 ${baseY - bodyH} L20 ${baseY} A26 8 0 0 0 72 ${baseY} L72 ${baseY - bodyH} Z`} fill={`url(#${uid}-bat)`} stroke="#5C2D12" strokeWidth="1.2" />
              {isTwo && (
                <>
                  <path d={`M20 ${baseY - bodyH - 4} A26 7 0 0 0 72 ${baseY - bodyH - 4} L72 ${baseY - bodyH} A26 7 0 0 1 20 ${baseY - bodyH} Z`} fill={spec.filling && spec.filling !== 'none' ? FILLING_HEX[spec.filling] : '#CBD5E1'} />
                  <path d={`M20 ${baseY - bodyH * 2 - 4} L20 ${baseY - bodyH - 4} A26 8 0 0 0 72 ${baseY - bodyH - 4} L72 ${baseY - bodyH * 2 - 4} Z`} fill={`url(#${uid}-bat)`} stroke="#5C2D12" strokeWidth="1.2" />
                </>
              )}
              <ellipse cx="46" cy={baseY - (isTwo ? bodyH * 2 + 4 : bodyH)} rx="26" ry="8.5" fill={icingPair ? `url(#${uid}-ice)` : bTop} stroke="#5C2D12" strokeWidth="1.1" />
              {icingPair && (
                <path d={`M20 ${baseY - (isTwo ? bodyH * 2 + 4 : bodyH)} Q26 ${baseY - (isTwo ? bodyH * 2 - 6 : bodyH - 10)} 33 ${baseY - (isTwo ? bodyH * 2 : bodyH - 4)} T46 ${baseY - (isTwo ? bodyH * 2 - 6 : bodyH - 10)} T59 ${baseY - (isTwo ? bodyH * 2 : bodyH - 4)} T72 ${baseY - (isTwo ? bodyH * 2 + 4 : bodyH)}`} fill={`url(#${uid}-ice)`} />
              )}
            </>
          )}
          {/* Toppings */}
          {spec.topping === 'sprinkles' && (
            <g transform={`translate(0, ${isTwo ? -10 : 0})`}>
              <rect x="33" y="39" width="6" height="2.4" rx="1" transform="rotate(-18 33 39)" fill="#F43F5E" />
              <rect x="44" y="36" width="6" height="2.4" rx="1" transform="rotate(24 44 36)" fill="#FACC15" />
              <rect x="54" y="40" width="6" height="2.4" rx="1" transform="rotate(-12 54 40)" fill="#38BDF8" />
              <rect x="40" y="44" width="6" height="2.4" rx="1" transform="rotate(14 40 44)" fill="#22C55E" />
              <rect x="50" y="45" width="5.5" height="2.4" rx="1" transform="rotate(-26 50 45)" fill="#A855F7" />
            </g>
          )}
          {spec.topping === 'cherry' && (
            <g transform={`translate(0, ${isTwo ? -11 : 0})`}>
              <path d="M46 37 Q50 24 57 22" stroke="#15803D" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <circle cx="46" cy="39" r="6.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
              <circle cx="44" cy="36.5" r="2" fill="#FCA5A5" opacity="0.85" />
            </g>
          )}
          {spec.topping === 'star' && (
            <polygon
              transform={`translate(46, ${isTwo ? 28 : 39})`}
              points="0,-9 2.6,-3 9,-3 3.9,1.2 5.8,8 0,3.8 -5.8,8 -3.9,1.2 -9,-3 -2.6,-3"
              fill="#FACC15"
              stroke="#B45309"
              strokeWidth="1.1"
            />
          )}
          {spec.topping === 'swirl' && (
            <path
              transform={`translate(0, ${isTwo ? -11 : 0})`}
              d="M36 42 Q46 34 56 42 Q46 30 38 36 Q46 24 50 32"
              fill="none"
              stroke="#FEF9C3"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}
        </g>
      )}
    </svg>
  );
};

export const ComfyCakesSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const scores = useArcadeScores();

  const [diff, setDiff] = useState<Difficulty>('intermediate');
  const [order, setOrder] = useState<CakeSpec>(() => makeOrder('intermediate'));
  const [station, setStation] = useState(0); // 0..6
  const [cake, setCake] = useState<Partial<CakeSpec>>({ shape: 'circle', layers: 2, baked: false });
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pourColor, setPourColor] = useState<string | null>(null);
  const [baking, setBaking] = useState(false);
  const [bakePct, setBakePct] = useState(0);
  const [timerSec, setTimerSec] = useState(45);
  const [shippingAnim, setShippingAnim] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>(isFa ? 'کیک را از چپ به راست زیر دستگاه‌ها حرکت دهید!' : 'Slide the pan under each bakery station!');

  const bakeRef = useRef<number | null>(null);

  useEffect(() => () => { if (bakeRef.current) window.clearInterval(bakeRef.current); }, []);

  useEffect(() => {
    if (diff !== 'advanced') return;
    const t = window.setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setOrder(makeOrder('advanced'));
          setCake({ shape: 'circle', layers: 2, baked: false });
          setStation(0);
          setStatusMsg(isFa ? 'زمان تمام شد! سفارش جدید.' : 'Time up! New customer order.');
          return 45;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [diff, isFa]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setStation((s) => Math.max(0, s - 1));
      if (e.key === 'ArrowRight') setStation((s) => Math.min(6, s + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flashPour = (hex: string) => {
    setPourColor(hex);
    window.setTimeout(() => setPourColor(null), 380);
  };

  const resetCake = (nextDiff = diff) => {
    if (bakeRef.current) { window.clearInterval(bakeRef.current); bakeRef.current = null; }
    setBaking(false);
    setBakePct(0);
    setStation(0);
    setCake({ shape: 'circle', layers: nextDiff === 'beginner' ? 1 : 2, baked: false });
  };

  const triggerBake = () => {
    if (baking || !cake.batter) {
      if (!cake.batter) setStatusMsg(isFa ? 'ابتدا خمیر بریزید!' : 'Pour batter first!');
      return;
    }
    setBaking(true);
    setBakePct(10);
    playArcadeSfx('bakery-ding');
    let p = 10;
    bakeRef.current = window.setInterval(() => {
      p += 18;
      if (p >= 100) {
        if (bakeRef.current) { window.clearInterval(bakeRef.current); bakeRef.current = null; }
        setBakePct(100);
        setBaking(false);
        setCake((prev) => ({ ...prev, baked: true }));
        playArcadeSfx('bakery-ding');
        setStatusMsg(isFa ? 'پخته شد! به ایستگاه بعدی بروید.' : 'Freshly baked! Move right.');
      } else {
        setBakePct(p);
      }
    }, 180);
  };

  const shipOrder = () => {
    if (shippingAnim) return;
    setShippingAnim(true);
    const checks = [
      cake.shape === order.shape,
      cake.batter === order.batter,
      Boolean(cake.baked),
      order.layers === 1 ? true : cake.filling === order.filling,
      cake.icing === order.icing,
      cake.topping === order.topping,
    ];
    const matched = checks.filter(Boolean).length;
    if (matched === 6) {
      const bonus = 100 + streak * 25;
      const nextScore = score + bonus;
      setScore(nextScore);
      setStreak((s) => s + 1);
      setConfetti(true);
      recordPurbleBakery(nextScore, 1);
      playArcadeSfx('win');
      setStatusMsg(isFa ? `بی‌نقص! ۶/۶ (+${bonus})` : `Perfect Gift Box! 6/6 (+${bonus})`);
    } else if (matched >= 4) {
      const bonus = matched * 15;
      const nextScore = score + bonus;
      setScore(nextScore);
      setStreak(0);
      recordPurbleBakery(nextScore, 1);
      setStatusMsg(isFa ? `خوب بود (${matched}/۶)` : `Good Order (${matched}/6)`);
    } else {
      setStreak(0);
      setStatusMsg(isFa ? `تطابق ناکافی (${matched}/۶)` : `Try again! (${matched}/6 matched)`);
    }
    window.setTimeout(() => {
      setShippingAnim(false);
      setConfetti(false);
      setOrder(makeOrder(diff));
      resetCake(diff);
      setTimerSec(45);
    }, 1100);
  };

  const STATIONS = [
    { id: 0, label: isFa ? 'قالب' : 'Pan' },
    { id: 1, label: isFa ? 'خمیر' : 'Batter' },
    { id: 2, label: isFa ? 'فر' : 'Oven' },
    { id: 3, label: isFa ? 'فیلینگ' : 'Fill' },
    { id: 4, label: isFa ? 'روکش' : 'Icing' },
    { id: 5, label: isFa ? 'تزئین' : 'Top' },
    { id: 6, label: isFa ? 'بسته' : 'Ship' },
  ];

  const checkMarks = [
    { k: isFa ? 'قالب' : 'Shape', ok: cake.shape === order.shape },
    { k: isFa ? 'خمیر' : 'Batter', ok: cake.batter === order.batter },
    { k: isFa ? 'پخت' : 'Baked', ok: Boolean(cake.baked) },
    ...(order.layers === 2 ? [{ k: isFa ? 'کرم' : 'Fill', ok: cake.filling === order.filling }] : []),
    { k: isFa ? 'روکش' : 'Icing', ok: cake.icing === order.icing },
    { k: isFa ? 'تزئین' : 'Top', ok: cake.topping === order.topping },
  ];

  return (
    <div
      data-testid="purble-cakes-surface"
      className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden select-none text-slate-900"
      style={{
        background: 'repeating-linear-gradient(90deg, #FFF7ED 0px, #FFF7ED 36px, #FFEDD5 36px, #FFEDD5 72px)',
      }}
    >
      {/* Top Row: CRT Order TV Monitor + Difficulty & Score */}
      <div className="shrink-0 p-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#78350F]/12 border-b-2 border-[#B45309]/30">
        {/* 3D CRT Customer Order TV */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-gradient-to-b from-[#334155] to-[#0F172A] border-[3px] border-[#94A3B8] shadow-xl text-white">
          <div className="rounded-xl bg-[#0C4A6E] p-1 border border-cyan-300/40 shadow-inner">
            <Cake3DSvg spec={order} size={compact ? 56 : 70} />
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              {isFa ? 'سفارش مشتری' : 'Order Monitor'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-0.5 text-[9.5px]">
              {checkMarks.map((c) => (
                <span key={c.k} className={`inline-flex items-center gap-0.5 ${c.ok ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}>
                  {c.ok ? <CheckSvg size={10} /> : <span className="w-2.5 h-2.5 rounded-full border border-slate-500 inline-block" />}
                  {c.k}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5 text-[10.5px]">
          <div className="flex items-center gap-1">
            {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDiff(d);
                  setOrder(makeOrder(d));
                  resetCake(d);
                  setTimerSec(45);
                }}
                className={`px-2 py-0.5 rounded-full border font-bold cursor-pointer ${
                  diff === d ? 'bg-[#9D174D] text-white border-[#FCE7F3]' : 'bg-white/80 text-slate-800 border-amber-700/30'
                }`}
              >
                {d === 'beginner' ? (isFa ? '۱ طبقه' : '1-Layer') : d === 'intermediate' ? (isFa ? '۲ طبقه' : '2-Layer') : isFa ? 'زمان‌دار' : 'Timed'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 font-bold text-[#7C2D12]">
            <span>{isFa ? `امتیاز: ${score}` : `Score: ${score}`}</span>
            <span>{isFa ? `کیک: ${scores.purblePlace.cakesCompleted}` : `Shipped: ${scores.purblePlace.cakesCompleted}`}</span>
            {diff === 'advanced' && <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono">{timerSec}s</span>}
          </div>
        </div>
      </div>

      {/* Center Mechanical Bakery Stage — Overhead Dispenser + Conveyor Belt */}
      <div className="flex-1 min-h-0 flex flex-col justify-between p-2 sm:p-3 gap-2 relative overflow-hidden">
        {/* Status Ribbon */}
        <div className="text-center text-[11px] font-bold text-[#7C2D12] bg-white/80 rounded-full px-3 py-0.5 self-center border border-amber-500/35 shadow-sm">
          {statusMsg}
        </div>

        {/* 6 Overhead Illustrated Mechanical Station Controls */}
        <div className="grid grid-cols-7 gap-1 items-end">
          {STATIONS.map((st) => {
            const active = station === st.id;
            return (
              <div
                key={st.id}
                onClick={() => setStation(st.id)}
                className={`flex flex-col items-center gap-1 p-1 rounded-t-xl border-2 cursor-pointer transition-all ${
                  active ? 'bg-amber-100/95 border-[#B45309] shadow-lg -translate-y-0.5' : 'bg-white/60 border-amber-900/20 opacity-85 hover:opacity-100'
                }`}
              >
                <span className="text-[9.5px] font-black text-[#78350F]">{st.label}</span>
                {/* Visual Station Nozzle Buttons (ZERO text forms!) */}
                {st.id === 0 && (
                  <div className="flex flex-col gap-1">
                    {SHAPES.map((sh) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setStation(0); setCake((p) => ({ ...p, shape: sh })); playArcadeSfx('click'); }}
                        title={sh}
                        className={`w-7 h-5 rounded border flex items-center justify-center cursor-pointer ${cake.shape === sh ? 'bg-sky-200 border-sky-700' : 'bg-white border-slate-300'}`}
                      >
                        <svg width="16" height="12" viewBox="0 0 24 16">
                          {sh === 'circle' && <ellipse cx="12" cy="8" rx="9" ry="5.5" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />}
                          {sh === 'square' && <rect x="4" y="3" width="16" height="10" rx="1.5" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />}
                          {sh === 'heart' && <path d="M12 14 C5 10 4 4 8.5 3.5 C10.5 3.2 12 5 12 5 C12 5 13.5 3.2 15.5 3.5 C20 4 19 10 12 14Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.4" />}
                        </svg>
                      </button>
                    ))}
                  </div>
                )}
                {st.id === 1 && (
                  <div className="flex flex-col gap-1">
                    {BATTERS.map((bt) => (
                      <button
                        key={bt}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setStation(1); setCake((p) => ({ ...p, batter: bt, baked: false })); flashPour(BATTER_HEX[bt][0]); playArcadeSfx('click'); }}
                        title={bt}
                        className={`w-7 h-5 rounded-b-lg border-2 cursor-pointer ${cake.batter === bt ? 'border-amber-900 scale-105' : 'border-white'}`}
                        style={{ background: `linear-gradient(180deg, ${BATTER_HEX[bt][0]}, ${BATTER_HEX[bt][1]})` }}
                      />
                    ))}
                  </div>
                )}
                {st.id === 2 && (
                  <button
                    type="button"
                    data-testid="purble-oven-btn"
                    onClick={(e) => { e.stopPropagation(); setStation(2); triggerBake(); }}
                    className={`w-full h-16 rounded-lg border-2 border-[#7C2D12] relative overflow-hidden flex flex-col items-center justify-center cursor-pointer ${
                      baking ? 'bg-gradient-to-b from-orange-500 to-red-700' : cake.baked ? 'bg-gradient-to-b from-amber-500 to-orange-700' : 'bg-gradient-to-b from-[#451A03] to-[#1C1917]'
                    }`}
                  >
                    {baking && (
                      <>
                        <div className="pp-steam absolute top-1 left-2 w-2 h-2 rounded-full bg-white/70" />
                        <div className="pp-steam absolute top-1 right-2 w-2 h-2 rounded-full bg-white/70" style={{ animationDelay: '0.25s' }} />
                      </>
                    )}
                    <svg width="24" height="24" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="9" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
                      <line x1="12" y1="12" x2={12 + Math.cos(((baking ? bakePct : cake.baked ? 100 : 10) / 100) * Math.PI - Math.PI) * 6} y2={12 + Math.sin(((baking ? bakePct : cake.baked ? 100 : 10) / 100) * Math.PI - Math.PI) * 6} stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <span className="text-[8.5px] font-black text-amber-100 mt-0.5">{baking ? `${bakePct}%` : cake.baked ? 'OK' : 'BAKE'}</span>
                  </button>
                )}
                {st.id === 3 && (
                  <div className="flex flex-col gap-1">
                    {FILLINGS.map((fl) => (
                      <button
                        key={fl}
                        type="button"
                        disabled={order.layers === 1}
                        onClick={(e) => { e.stopPropagation(); setStation(3); setCake((p) => ({ ...p, filling: fl, layers: 2 })); flashPour(FILLING_HEX[fl]); playArcadeSfx('click'); }}
                        title={fl}
                        className={`w-7 h-5 rounded-full border-2 cursor-pointer disabled:opacity-30 ${cake.filling === fl ? 'border-black scale-105' : 'border-slate-300'}`}
                        style={{ background: FILLING_HEX[fl] }}
                      />
                    ))}
                  </div>
                )}
                {st.id === 4 && (
                  <div className="grid grid-cols-2 gap-0.5">
                    {ICINGS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setStation(4); setCake((p) => ({ ...p, icing: ic })); flashPour(ICING_HEX[ic][0]); playArcadeSfx('click'); }}
                        title={ic}
                        className={`w-5 h-7 rounded-b-full border-2 cursor-pointer ${cake.icing === ic ? 'border-black scale-105' : 'border-white'}`}
                        style={{ background: `linear-gradient(180deg, ${ICING_HEX[ic][0]}, ${ICING_HEX[ic][1]})` }}
                      />
                    ))}
                  </div>
                )}
                {st.id === 5 && (
                  <div className="grid grid-cols-2 gap-0.5">
                    {TOPPINGS.map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setStation(5); setCake((p) => ({ ...p, topping: tp })); playArcadeSfx('click'); }}
                        title={tp}
                        className={`w-6 h-6 rounded-full border flex items-center justify-center bg-white cursor-pointer ${cake.topping === tp ? 'border-amber-700 ring-2 ring-amber-400' : 'border-slate-300'}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 16 16">
                          {tp === 'cherry' && <circle cx="8" cy="9" r="4.5" fill="#DC2626" />}
                          {tp === 'star' && <polygon points="8,1 10,6 15,6 11,9 12.5,14 8,11 3.5,14 5,9 1,6 6,6" fill="#FACC15" />}
                          {tp === 'sprinkles' && <><rect x="2" y="5" width="5" height="2" fill="#EC4899" /><rect x="9" y="4" width="5" height="2" fill="#38BDF8" /><rect x="5" y="10" width="6" height="2" fill="#22C55E" /></>}
                          {tp === 'swirl' && <circle cx="8" cy="8" r="4" fill="none" stroke="#B45309" strokeWidth="2" />}
                        </svg>
                      </button>
                    ))}
                  </div>
                )}
                {st.id === 6 && (
                  <button
                    type="button"
                    data-testid="purble-ship-btn"
                    onClick={(e) => { e.stopPropagation(); setStation(6); shipOrder(); }}
                    className="w-full h-16 rounded-lg bg-gradient-to-b from-[#EC4899] to-[#BE185D] border-2 border-[#FCE7F3] shadow flex flex-col items-center justify-center cursor-pointer hover:brightness-110"
                  >
                    <svg width="26" height="26" viewBox="0 0 28 28">
                      <rect x="4" y="10" width="20" height="14" rx="2" fill="#FCE7F3" stroke="#831843" strokeWidth="1.6" />
                      <rect x="12" y="10" width="4" height="14" fill="#FACC15" />
                      <path d="M14 10 C8 4 6 8 14 10 C22 8 20 4 14 10 Z" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
                    </svg>
                    <span className="text-[8.5px] font-black text-white">SHIP</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Moving Horizontal Conveyor Track + Live Cake Pan + Pour Stream */}
        <div className="relative h-28 flex items-end pb-4">
          {/* Confetti Burst */}
          {confetti && (
            <div className="absolute inset-x-0 top-0 pointer-events-none flex justify-around z-20">
              {['#F43F5E', '#FACC15', '#38BDF8', '#22C55E', '#A855F7', '#FB923C'].map((c, i) => (
                <div key={i} className="pp-confetti w-2.5 h-2.5 rounded-sm" style={{ background: c, animationDuration: '0.85s', animationDelay: `${i * 0.05}s` }} />
              ))}
            </div>
          )}

          {/* Sliding Cake Car */}
          <div
            className="absolute bottom-6 z-10 flex flex-col items-center transition-all duration-300 ease-out"
            style={{
              left: `${(station / 7) * 100}%`,
              width: `${100 / 7}%`,
            }}
          >
            {pourColor && (
              <div className="w-3 h-12 -mb-2 rounded-full opacity-90 shadow" style={{ background: pourColor }} />
            )}
            <div className={shippingAnim ? 'scale-75 opacity-60 transition-all' : 'pp-drop'}>
              {shippingAnim ? (
                <svg width="70" height="68" viewBox="0 0 64 64">
                  <rect x="8" y="18" width="48" height="38" rx="4" fill="#FBCFE8" stroke="#9D174D" strokeWidth="2.5" />
                  <rect x="27" y="18" width="10" height="38" fill="#FACC15" />
                  <rect x="8" y="32" width="48" height="8" fill="#FACC15" />
                  <path d="M32 18 C16 4 12 14 32 18 C52 14 48 4 32 18Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
                </svg>
              ) : (
                <Cake3DSvg spec={cake} size={compact ? 64 : 78} panOnly={!cake.batter} />
              )}
            </div>
          </div>

          {/* Animated Metallic Conveyor Belt */}
          <div
            className="pp-belt w-full h-6 rounded-full border-2 border-[#334155] shadow-inner flex items-center justify-between px-3"
            style={{
              backgroundImage: 'repeating-linear-gradient(90deg, #475569 0px, #475569 16px, #64748B 16px, #64748B 32px)',
              animation: 'pp-belt 1.2s linear infinite',
            }}
          >
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className="w-3 h-3 rounded-full bg-slate-200 border border-slate-700" />
            ))}
          </div>
        </div>

        {/* Big Illustrated Brass Conveyor Pushbuttons */}
        <div className="shrink-0 flex items-center justify-between gap-2 pb-1">
          <button
            type="button"
            disabled={station === 0}
            onClick={() => setStation((s) => Math.max(0, s - 1))}
            className="px-4 py-1.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-600 border-2 border-[#78350F] text-[#451A03] font-black shadow flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <ArrowSvg dir="left" size={16} />
            <span>{isFa ? 'قبلی' : 'Left'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetCake(diff)}
            className="px-3 py-1 rounded-full bg-white/85 border border-amber-800/35 text-[10.5px] font-bold text-slate-800 hover:bg-white cursor-pointer"
          >
            {isFa ? 'شروع کیک جدید' : 'Clear Pan'}
          </button>
          <button
            type="button"
            disabled={station === 6}
            onClick={() => setStation((s) => Math.min(6, s + 1))}
            className="px-4 py-1.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-600 border-2 border-[#78350F] text-[#451A03] font-black shadow flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <span>{isFa ? 'بعدی' : 'Right'}</span>
            <ArrowSvg dir="right" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 2. PURBLE PAIRS — ILLUSTRATED CLOVER GARDEN (12 SVGs + 3 Bonus Tiles!)
// =========================================================================

type TileKind = 'pair' | 'peek' | 'bonus' | 'wild';

interface PairCard {
  uid: number;
  sym: number;
  kind: TileKind;
  flipped: boolean;
  matched: boolean;
}

const StorybookArtSvg: React.FC<{ sym: number; kind?: TileKind }> = ({ sym, kind = 'pair' }) => {
  if (kind === 'peek') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8">
        <circle cx="20" cy="20" r="16" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
        <path d="M8 20 Q20 9 32 20 Q20 31 8 20 Z" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="1.8" />
        <circle cx="20" cy="20" r="4.5" fill="#2563EB" />
      </svg>
    );
  }
  if (kind === 'bonus') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8">
        <circle cx="20" cy="20" r="16" fill="#FEF9C3" stroke="#B45309" strokeWidth="2" />
        <path d="M20 9v11l7 4" fill="none" stroke="#B45309" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'wild') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8">
        <polygon points="20,3 24,14 36,14 26,21 30,33 20,25 10,33 14,21 4,14 16,14" fill="#A855F7" stroke="#581C87" strokeWidth="1.8" />
        <circle cx="20" cy="19" r="3.5" fill="#FDE047" />
      </svg>
    );
  }

  switch (sym % 12) {
    case 0: return <svg viewBox="0 0 40 40" className="w-8 h-8"><path d="M6 28L9 11l7 8 4-11 4 11 7-8 3 17Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" /><circle cx="20" cy="23" r="2.2" fill="#EF4444" /></svg>;
    case 1: return <svg viewBox="0 0 40 40" className="w-8 h-8"><path d="M20 34C10 29 9 14 20 14C31 14 30 29 20 34Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.6" /><path d="M13 13l7 3 7-3-7-5Z" fill="#22C55E" /><circle cx="17" cy="22" r="1.2" fill="#FEF08A" /><circle cx="23" cy="23" r="1.2" fill="#FEF08A" /></svg>;
    case 2: return <svg viewBox="0 0 40 40" className="w-8 h-8"><circle cx="20" cy="20" r="8.5" fill="#FACC15" stroke="#EA580C" strokeWidth="2" /><g stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round"><path d="M20 4v4M20 32v4M4 20h4M32 20h4M9 9l3 3M28 28l3 3M31 9l-3 3M12 28l-3 3" /></g></svg>;
    case 3: return <svg viewBox="0 0 40 40" className="w-8 h-8"><path d="M6 27h28l-4 7H10Z" fill="#92400E" /><path d="M20 6v21H9Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" /><path d="M22 10v17h10Z" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" /></svg>;
    case 4: return <svg viewBox="0 0 40 40" className="w-8 h-8">{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="20" cy="11" rx="4.5" ry="7" fill="#EC4899" transform={`rotate(${a} 20 20)`} />)}<circle cx="20" cy="20" r="5" fill="#FACC15" /></svg>;
    case 5: return <svg viewBox="0 0 40 40" className="w-8 h-8"><circle cx="13" cy="12" r="4.5" fill="#A16207" /><circle cx="27" cy="12" r="4.5" fill="#A16207" /><circle cx="20" cy="22" r="10" fill="#CA8A04" stroke="#713F12" strokeWidth="1.6" /><ellipse cx="20" cy="25" rx="4.5" ry="3" fill="#FEF3C7" /><circle cx="16.5" cy="19.5" r="1.4" fill="#1C1917" /><circle cx="23.5" cy="19.5" r="1.4" fill="#1C1917" /></svg>;
    case 6: return <svg viewBox="0 0 40 40" className="w-8 h-8"><path d="M6 20A14 14 0 0 1 34 20Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.8" /><path d="M20 20v11a3 3 0 0 1-6 0" fill="none" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" /></svg>;
    case 7: return <svg viewBox="0 0 40 40" className="w-8 h-8"><ellipse cx="13" cy="17" rx="7" ry="8" fill="#A855F7" /><ellipse cx="27" cy="17" rx="7" ry="8" fill="#EC4899" /><rect x="18" y="10" width="4" height="20" rx="2" fill="#451A03" /></svg>;
    case 8: return <svg viewBox="0 0 40 40" className="w-8 h-8"><path d="M12 22h16l-2.5 11h-11Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" /><path d="M10 22c0-7 20-7 20 0Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" /><circle cx="20" cy="13" r="3" fill="#EF4444" /></svg>;
    case 9: return <svg viewBox="0 0 40 40" className="w-8 h-8"><ellipse cx="20" cy="22" rx="9" ry="11" fill="#DC2626" stroke="#18181B" strokeWidth="1.8" /><line x1="20" y1="11" x2="20" y2="33" stroke="#18181B" strokeWidth="2" /><circle cx="15" cy="20" r="1.8" fill="#18181B" /><circle cx="25" cy="24" r="1.8" fill="#18181B" /><circle cx="20" cy="11" r="4" fill="#18181B" /></svg>;
    case 10: return <svg viewBox="0 0 40 40" className="w-8 h-8"><circle cx="15" cy="15" r="6" fill="#22C55E" /><circle cx="25" cy="15" r="6" fill="#16A34A" /><circle cx="15" cy="24" r="6" fill="#16A34A" /><circle cx="25" cy="24" r="6" fill="#22C55E" /><circle cx="20" cy="19.5" r="2.8" fill="#FACC15" /></svg>;
    default: return <svg viewBox="0 0 40 40" className="w-8 h-8"><ellipse cx="20" cy="16" rx="9" ry="11" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="1.6" /><path d="M20 27q-2 4 0 8" fill="none" stroke="#475569" strokeWidth="1.6" /></svg>;
  }
};

function makePairsDeck(grid: '4x4' | '6x4' | '6x6'): PairCard[] {
  const total = grid === '4x4' ? 16 : grid === '6x4' ? 24 : 36;
  const pairCount = Math.floor((total - (total >= 24 ? 2 : 0)) / 2);
  const deck: PairCard[] = [];
  let uid = 1;
  for (let s = 0; s < pairCount; s += 1) {
    deck.push({ uid: uid++, sym: s % 12, kind: 'pair', flipped: false, matched: false });
    deck.push({ uid: uid++, sym: s % 12, kind: 'pair', flipped: false, matched: false });
  }
  if (total >= 24) {
    deck.push({ uid: uid++, sym: 90, kind: 'peek', flipped: false, matched: false });
    deck.push({ uid: uid++, sym: 91, kind: 'bonus', flipped: false, matched: false });
  }
  while (deck.length < total) {
    deck.push({ uid: uid++, sym: 92, kind: 'wild', flipped: false, matched: false });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

const PurblePairsSurface: React.FC = () => {
  const isFa = useRealismStore((s) => s.lang) === 'fa';
  const [grid, setGrid] = useState<'4x4' | '6x4' | '6x6'>('4x4');
  const [cards, setCards] = useState<PairCard[]>(() => makePairsDeck('4x4'));
  const [openIdx, setOpenIdx] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [wildArmed, setWildArmed] = useState(false);
  const [notice, setNotice] = useState<string>('');

  const cols = grid === '4x4' ? 4 : 6;
  const remainingPairs = cards.filter((c) => c.kind === 'pair' && !c.matched).length;
  const won = remainingPairs === 0;

  useEffect(() => {
    if (won && moves > 0) {
      playArcadeSfx('win');
      recordPurblePairs(Math.max(1, moves));
    }
  }, [won, moves]);

  const restart = (g = grid) => {
    setGrid(g);
    setCards(makePairsDeck(g));
    setOpenIdx([]);
    setMoves(0);
    setLocked(false);
    setWildArmed(false);
    setNotice('');
  };

  const flipCard = (idx: number) => {
    if (locked || cards[idx].flipped || cards[idx].matched) return;
    const card = cards[idx];
    playArcadeSfx('click');

    if (card.kind === 'peek') {
      const r0 = Math.floor(idx / cols);
      const c0 = idx % cols;
      setNotice(isFa ? 'نگاه مخفیانه ۳×۳!' : 'Sneak Peek! 3x3 reveal');
      setLocked(true);
      setCards((prev) =>
        prev.map((cd, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          if (i === idx) return { ...cd, flipped: true, matched: true };
          if (Math.abs(r - r0) <= 1 && Math.abs(c - c0) <= 1 && !cd.matched) return { ...cd, flipped: true };
          return cd;
        }),
      );
      window.setTimeout(() => {
        setCards((prev) => prev.map((cd) => (cd.matched ? cd : { ...cd, flipped: false })));
        setLocked(false);
        setNotice('');
      }, 1700);
      return;
    }

    if (card.kind === 'bonus') {
      setCards((prev) => prev.map((cd, i) => (i === idx ? { ...cd, flipped: true, matched: true } : cd)));
      setMoves((m) => Math.max(0, m - 2));
      setNotice(isFa ? 'پاداش زمان! (-۲ حرکت)' : 'Bonus Tile! (-2 moves)');
      return;
    }

    if (card.kind === 'wild') {
      setCards((prev) => prev.map((cd, i) => (i === idx ? { ...cd, flipped: true, matched: true } : cd)));
      setWildArmed(true);
      setNotice(isFa ? 'کارت طلایی فعال شد!' : 'Chef Wildcard armed! Flip any tile!');
      return;
    }

    if (wildArmed) {
      setWildArmed(false);
      setNotice(isFa ? 'جفت طلایی پیدا شد!' : 'Wildcard instant match!');
      setCards((prev) =>
        prev.map((cd) => (cd.kind === 'pair' && cd.sym === card.sym ? { ...cd, flipped: true, matched: true } : cd)),
      );
      return;
    }

    const nextOpen = [...openIdx, idx];
    setCards((prev) => prev.map((cd, i) => (i === idx ? { ...cd, flipped: true } : cd)));
    setOpenIdx(nextOpen);

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextOpen;
      if (cards[a].sym === cards[b].sym) {
        playArcadeSfx('win');
        setCards((prev) => prev.map((cd, i) => (i === a || i === b ? { ...cd, matched: true } : cd)));
        setOpenIdx([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setCards((prev) => prev.map((cd, i) => (i === a || i === b ? { ...cd, flipped: false } : cd)));
          setOpenIdx([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  return (
    <div
      data-testid="purble-pairs-surface"
      className="flex-1 min-h-0 flex flex-col p-3 gap-2.5 select-none overflow-hidden"
      style={{ background: 'radial-gradient(circle at 50% 25%, #4ADE80 0%, #15803D 65%, #14532D 100%)' }}
    >
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white font-bold">
        <div className="flex items-center gap-1">
          {(['4x4', '6x4', '6x6'] as const).map((g) => (
            <button key={g} type="button" onClick={() => restart(g)} className={`px-2.5 py-0.5 rounded-full border cursor-pointer ${grid === g ? 'bg-amber-300 text-slate-950 border-white' : 'bg-white/15 border-white/30'}`}>
              {g}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {notice && <span className="px-2 py-0.5 rounded-full bg-purple-700 text-amber-200">{notice}</span>}
          <span>{isFa ? `حرکت: ${moves}` : `Moves: ${moves}`}</span>
          <button type="button" onClick={() => restart(grid)} className="px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 cursor-pointer">
            {isFa ? 'جدید' : 'Reset'}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto">
        <div className="grid gap-1.5 sm:gap-2 p-2.5 rounded-2xl bg-[#052E16]/55 border-2 border-[#86EFAC]/45 shadow-2xl" style={{ gridTemplateColumns: `repeat(${cols}, minmax(44px, 68px))` }}>
          {cards.map((card, idx) => {
            const faceUp = card.flipped || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => flipCard(idx)}
                className="relative aspect-square cursor-pointer"
                style={{ perspective: '700px' }}
              >
                <div
                  className="w-full h-full transition-transform duration-300 relative"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: faceUp ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {/* Back: 3D Embossed Emerald Glass Clover */}
                  <div
                    className="absolute inset-0 rounded-xl border-2 border-[#BBF7D0] flex items-center justify-center shadow-md"
                    style={{
                      backfaceVisibility: 'hidden',
                      background: 'linear-gradient(145deg, #22C55E 0%, #15803D 55%, #064E3B 100%)',
                    }}
                  >
                    <svg viewBox="0 0 28 28" className="w-6 h-6">
                      <circle cx="10.5" cy="10.5" r="4.5" fill="#86EFAC" />
                      <circle cx="17.5" cy="10.5" r="4.5" fill="#4ADE80" />
                      <circle cx="10.5" cy="17.5" r="4.5" fill="#4ADE80" />
                      <circle cx="17.5" cy="17.5" r="4.5" fill="#86EFAC" />
                      <circle cx="14" cy="14" r="2.2" fill="#FACC15" />
                    </svg>
                  </div>
                  {/* Front: Ivory Cream Face with Storybook SVG */}
                  <div
                    className={`absolute inset-0 rounded-xl border-2 flex items-center justify-center shadow ${
                      card.matched ? 'bg-[#FEF9C3] border-[#FACC15]' : 'bg-[#FFFBEB] border-[#D6D3D1]'
                    }`}
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <StorybookArtSvg sym={card.sym} kind={card.kind} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {won && (
        <div className="shrink-0 text-center font-black text-amber-200 text-sm drop-shadow">
          {isFa ? `آفرین! باغ شبدر در ${moves} حرکت پاکسازی شد!` : `Garden Cleared in ${moves} moves!`}
        </div>
      )}
    </div>
  );
};

// =========================================================================
// 3. PURBLE SHOP — VELVET BOUTIQUE WITH VISUAL MINI-SVG ACCESSORY SHELVES
// =========================================================================

type ShopSlot = 'eyes' | 'nose' | 'mouth' | 'hat' | 'clothes';
const ALL_SLOTS: ShopSlot[] = ['eyes', 'nose', 'mouth', 'hat', 'clothes'];
type PurbleLook = Record<ShopSlot, number>;

const EYE_COLORS = ['#0EA5E9', '#22C55E', '#A855F7', '#F59E0B'];
const NOSE_COLORS = ['#F43F5E', '#FB923C', '#2DD4BF', '#A78BFA'];
const HAT_COLORS = ['#EF4444', '#2563EB', '#FACC15', '#10B981'];
const SHIRT_COLORS = ['#EC4899', '#0EA5E9', '#F59E0B', '#8B5CF6'];

const SLOT_LABELS: Record<ShopSlot, { en: string; fa: string }> = {
  eyes: { en: 'Eyes', fa: 'چشم' },
  nose: { en: 'Nose', fa: 'بینی' },
  mouth: { en: 'Mouth', fa: 'دهان' },
  hat: { en: 'Hat', fa: 'کلاه' },
  clothes: { en: 'Outfit', fa: 'لباس' },
};

const PurbleCharacterSvg: React.FC<{ look: PurbleLook; size?: number; activeCount: number }> = ({
  look,
  size = 112,
  activeCount,
}) => {
  const showHat = activeCount >= 4;
  const showOutfit = activeCount >= 5;
  return (
    <svg width={size} height={size} viewBox="0 0 110 110" aria-hidden="true" className="shrink-0">
      {/* Body */}
      <ellipse cx="55" cy="64" rx="34" ry="30" fill="#7C3AED" stroke="#4C1D95" strokeWidth="3" />
      <ellipse cx="44" cy="48" rx="12" ry="7" fill="#A78BFA" opacity="0.45" />
      {/* Outfit */}
      {showOutfit && (
        <path d="M24 72 Q55 96 86 72 L82 96 Q55 104 28 96 Z" fill={SHIRT_COLORS[look.clothes]} stroke="#1E1B4B" strokeWidth="2" />
      )}
      {/* Eyes with subtle blink */}
      <g className="pp-blink" style={{ transformOrigin: '55px 52px', animation: 'pp-blink 4.5s infinite' }}>
        <ellipse cx="42" cy="52" rx="9" ry="10" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="1.5" />
        <ellipse cx="68" cy="52" rx="9" ry="10" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="1.5" />
        <circle cx="42" cy="52" r="4.8" fill={EYE_COLORS[look.eyes]} />
        <circle cx="68" cy="52" r="4.8" fill={EYE_COLORS[look.eyes]} />
        <circle cx="40.5" cy="50" r="1.8" fill="#FFFFFF" />
        <circle cx="66.5" cy="50" r="1.8" fill="#FFFFFF" />
      </g>
      {/* Nose */}
      <ellipse cx="55" cy="65" rx={look.nose % 2 === 0 ? 7 : 5} ry={look.nose >= 2 ? 7 : 4.5} fill={NOSE_COLORS[look.nose]} stroke="#1E1B4B" strokeWidth="1.4" />
      {/* Mouth */}
      {look.mouth === 0 && <path d="M40 76 Q55 88 70 76" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />}
      {look.mouth === 1 && <path d="M42 78 Q55 74 68 78" fill="none" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />}
      {look.mouth === 2 && <ellipse cx="55" cy="79" rx="9" ry="5" fill="#F43F5E" stroke="#881337" strokeWidth="1.5" />}
      {look.mouth === 3 && <path d="M41 79 L48 75 L55 80 L62 75 L69 79" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />}
      {/* Hat */}
      {showHat && (
        <g>
          <rect x="26" y="30" width="58" height="8" rx="4" fill={HAT_COLORS[look.hat]} stroke="#1E1B4B" strokeWidth="2" />
          <path d="M36 30 L42 12 L68 12 L74 30 Z" fill={HAT_COLORS[look.hat]} stroke="#1E1B4B" strokeWidth="2" />
          <circle cx="55" cy="11" r="4.5" fill="#FEF08A" />
        </g>
      )}
    </svg>
  );
};

const MiniAccessorySvg: React.FC<{ slot: ShopSlot; idx: number }> = ({ slot, idx }) => (
  <svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
    {slot === 'eyes' && (
      <>
        <circle cx="14" cy="14" r="10" fill="#FFFFFF" stroke="#1E1B4B" strokeWidth="1.6" />
        <circle cx="14" cy="14" r="5.5" fill={EYE_COLORS[idx]} />
        <circle cx="12" cy="12" r="2" fill="#FFFFFF" />
      </>
    )}
    {slot === 'nose' && <ellipse cx="14" cy="14" rx={idx % 2 === 0 ? 8 : 5.5} ry={idx >= 2 ? 8 : 5} fill={NOSE_COLORS[idx]} stroke="#1E1B4B" strokeWidth="1.6" />}
    {slot === 'mouth' && (
      <>
        <rect x="3" y="5" width="22" height="18" rx="6" fill="#5B21B6" />
        {idx === 0 && <path d="M7 15 Q14 21 21 15" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />}
        {idx === 1 && <path d="M8 15 Q14 12 20 15" fill="none" stroke="#FDE047" strokeWidth="2.6" strokeLinecap="round" />}
        {idx === 2 && <ellipse cx="14" cy="15" rx="6" ry="3.5" fill="#F43F5E" />}
        {idx === 3 && <path d="M7 16 L11 12 L14 16 L17 12 L21 16" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />}
      </>
    )}
    {slot === 'hat' && (
      <>
        <rect x="3" y="17" width="22" height="5" rx="2.5" fill={HAT_COLORS[idx]} stroke="#1E1B4B" strokeWidth="1.4" />
        <path d="M7 17 L10 6 L18 6 L21 17 Z" fill={HAT_COLORS[idx]} stroke="#1E1B4B" strokeWidth="1.4" />
      </>
    )}
    {slot === 'clothes' && (
      <path d="M5 11 L10 7 L14 10 L18 7 L23 11 L21 23 L7 23 Z" fill={SHIRT_COLORS[idx]} stroke="#1E1B4B" strokeWidth="1.5" strokeLinejoin="round" />
    )}
  </svg>
);

function randomLook(): PurbleLook {
  return {
    eyes: Math.floor(Math.random() * 4),
    nose: Math.floor(Math.random() * 4),
    mouth: Math.floor(Math.random() * 4),
    hat: Math.floor(Math.random() * 4),
    clothes: Math.floor(Math.random() * 4),
  };
}

export const PurbleShopSurface: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const isFa = useRealismStore((s) => s.lang) === 'fa';
  const scores = useArcadeScores();
  const [diff, setDiff] = useState<Difficulty>('intermediate');
  const activeCount = diff === 'beginner' ? 3 : diff === 'intermediate' ? 4 : 5;
  const slots = ALL_SLOTS.slice(0, activeCount);

  const [secret, setSecret] = useState<PurbleLook>(() => randomLook());
  const [guess, setGuess] = useState<PurbleLook>({ eyes: 0, nose: 0, mouth: 0, hat: 0, clothes: 0 });
  const [history, setHistory] = useState<Array<{ look: PurbleLook; exact: number; partial: number }>>([]);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const maxTries = 8;
  const remaining = maxTries - history.length;

  const newRound = (nextDiff = diff) => {
    setDiff(nextDiff);
    setSecret(randomLook());
    setGuess({ eyes: 0, nose: 0, mouth: 0, hat: 0, clothes: 0 });
    setHistory([]);
    setStatus('playing');
  };

  const checkGuess = () => {
    if (status !== 'playing') return;
    let exact = 0;
    const remSecret: number[] = [];
    const remGuess: number[] = [];
    for (const sl of slots) {
      if (guess[sl] === secret[sl]) exact += 1;
      else {
        remSecret.push(secret[sl]);
        remGuess.push(guess[sl]);
      }
    }
    let partial = 0;
    for (const g of remGuess) {
      const p = remSecret.indexOf(g);
      if (p >= 0) {
        partial += 1;
        remSecret.splice(p, 1);
      }
    }
    const nextHist = [{ look: { ...guess }, exact, partial }, ...history];
    setHistory(nextHist);
    playArcadeSfx('click');
    if (exact === activeCount) {
      setStatus('won');
      playArcadeSfx('win');
      recordPurbleShopWin();
    } else if (nextHist.length >= maxTries) {
      setStatus('lost');
    }
  };

  const curtainsOpen = status !== 'playing';

  return (
    <div
      data-testid="purble-shop-surface"
      className="flex-1 min-h-0 flex flex-col p-2.5 gap-2 select-none text-white overflow-hidden"
      style={{ background: 'radial-gradient(circle at 30% 20%, #6D28D9 0%, #3B0764 55%, #1E1B4B 100%)' }}
    >
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <div className="flex items-center gap-1">
          {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((d) => (
            <button key={d} type="button" onClick={() => newRound(d)} className={`px-2 py-0.5 rounded-full border font-bold cursor-pointer ${diff === d ? 'bg-amber-300 text-slate-950 border-white' : 'bg-white/15 border-white/25'}`}>
              {d === 'beginner' ? '3' : d === 'intermediate' ? '4' : '5'} {isFa ? 'ویژگی' : 'Slots'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 font-bold">
          <span>{isFa ? `باقی: ${remaining}` : `Left: ${remaining}`}</span>
          <span className="text-amber-300">{isFa ? `برد: ${scores.purblePlace.shopWins}` : `Wins: ${scores.purblePlace.shopWins}`}</span>
        </div>
      </div>

      <div className={`flex-1 min-h-0 grid ${compact ? 'grid-cols-1 overflow-y-auto' : 'grid-cols-1 md:grid-cols-[200px_1fr_185px]'} gap-2.5 overflow-hidden`}>
        {/* Left: Velvet Curtain Secret Stage */}
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-black/35 border-2 border-amber-400/50 p-2 relative overflow-hidden">
          <div className="relative w-28 h-28 rounded-xl bg-gradient-to-b from-amber-100/20 to-purple-950 flex items-center justify-center overflow-hidden border border-amber-300/40">
            <PurbleCharacterSvg look={secret} size={96} activeCount={activeCount} />
            {/* Animated Parting Velvet Curtains */}
            <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#991B1B] transition-transform duration-700" style={{ transform: curtainsOpen ? 'translateX(-100%)' : 'translateX(0)' }} />
            <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#7F1D1D] via-[#B91C1C] to-[#991B1B] transition-transform duration-700" style={{ transform: curtainsOpen ? 'translateX(100%)' : 'translateX(0)' }} />
            {!curtainsOpen && <div className="absolute text-[10px] font-black tracking-wider text-amber-200 bg-black/50 px-2 py-0.5 rounded-full">{isFa ? 'مدل پنهان' : 'SECRET'}</div>}
          </div>
          <div className="text-[11px] font-bold text-amber-200">
            {status === 'won' ? (isFa ? 'تطابق کامل!' : 'Perfect Match!') : status === 'lost' ? (isFa ? 'فرصت تمام شد' : 'Out of Tries') : isFa ? 'ظاهر پنهان را کشف کنید' : 'Guess the Secret Look'}
          </div>
          <PurbleCharacterSvg look={guess} size={compact ? 84 : 104} activeCount={activeCount} />
        </div>

        {/* Center: Visual Mini-SVG Accessory Shelves */}
        <div className="flex flex-col justify-between gap-2 overflow-y-auto p-1">
          <div className="space-y-1.5">
            {slots.map((sl) => (
              <div key={sl} className="flex items-center gap-2 p-1.5 rounded-xl bg-white/10 border border-white/15">
                <div className="w-12 text-[10.5px] font-bold text-amber-200 shrink-0">{isFa ? SLOT_LABELS[sl].fa : SLOT_LABELS[sl].en}</div>
                <div className="flex items-center gap-1.5 flex-1 justify-around">
                  {[0, 1, 2, 3].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => { setGuess((p) => ({ ...p, [sl]: idx })); playArcadeSfx('click'); }}
                      className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-transform ${
                        guess[sl] === idx ? 'bg-amber-300/35 border-amber-300 scale-105 shadow' : 'bg-white/15 border-white/20 hover:bg-white/25'
                      }`}
                    >
                      <MiniAccessorySvg slot={sl} idx={idx} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setGuess(randomLook())} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 font-bold text-[11px] cursor-pointer">
              {isFa ? 'تصادفی' : 'Random'}
            </button>
            {status === 'playing' ? (
              <button type="button" onClick={checkGuess} className="flex-1 py-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-black text-xs cursor-pointer shadow">
                {isFa ? 'ثبت حدس' : 'Check Design'}
              </button>
            ) : (
              <button type="button" onClick={() => newRound(diff)} className="flex-1 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shadow">
                {isFa ? 'بازی جدید' : 'Play Again'}
              </button>
            )}
          </div>
        </div>

        {/* Right: Mastermind Jewel Clue Rack */}
        <div className="flex flex-col rounded-2xl bg-black/35 border border-white/15 p-2 min-h-0 overflow-hidden">
          <div className="text-[10.5px] font-bold text-amber-200 mb-1.5">{isFa ? 'راهنمای حدس‌ها' : 'Guess Rack'}</div>
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5">
            {history.length === 0 ? (
              <div className="text-[10px] text-purple-200/75 text-center py-4">{isFa ? 'هنوز حدسی ثبت نشده' : 'No guesses yet'}</div>
            ) : (
              history.map((h, i) => (
                <div key={i} className="p-1.5 rounded-lg bg-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {slots.map((sl) => (
                      <div key={sl} className="scale-75 -mx-1"><MiniAccessorySvg slot={sl} idx={h.look[sl]} /></div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 justify-end">
                    {Array.from({ length: h.exact }, (_, k) => (
                      <span key={`e-${k}`} className="w-3 h-3 rounded-full bg-emerald-400 border border-emerald-900 shadow" title="Exact match" />
                    ))}
                    {Array.from({ length: h.partial }, (_, k) => (
                      <span key={`p-${k}`} className="w-3 h-3 rounded-full bg-amber-300 border border-amber-900 shadow" title="Right style, wrong slot" />
                    ))}
                  </div>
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
// MAIN PURBLE PLACE TOWN HUB & WINDOW HOST
// =========================================================================

export const PurblePlaceApp: React.FC = () => {
  const isFa = useRealismStore((s) => s.lang) === 'fa';
  const scores = useArcadeScores();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'hub' | 'cakes' | 'pairs' | 'shop'>('hub');
  const win = useWindowDragResize({
    open,
    defaultWidth: 820,
    defaultHeight: 590,
    minWidth: 380,
    minHeight: 340,
  });

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setView('hub');
      win.bringToFront();
    };
    window.addEventListener(PURBLE_PLACE_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(PURBLE_PLACE_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  if (!open) return null;

  const title =
    view === 'cakes' ? 'Comfy Cakes' : view === 'pairs' ? 'Purble Pairs' : view === 'shop' ? 'Purble Shop' : 'Purble Place';

  return (
    <div
      data-testid="purble-place-window"
      dir={isFa ? 'rtl' : 'ltr'}
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      className="flex flex-col rounded-2xl overflow-hidden border-2 border-[#A855F7] shadow-2xl bg-[#2E1065] text-white"
    >
      <style>{PURBLE_ANIM_CSS}</style>
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3.5 py-2 flex items-center justify-between text-xs font-bold shrink-0 cursor-move select-none"
        style={{ background: 'linear-gradient(180deg, #A855F7 0%, #6D28D9 100%)' }}
      >
          <div className="flex items-center gap-2">
            <AppSpecificIcon id="purbleplace" size={18} era="vista" />
            <span>{title}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {view !== 'hub' && (
              <button type="button" onClick={() => setView('hub')} className="px-2.5 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer">
                {isFa ? 'شهرک' : 'Town'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="w-7 h-6 rounded hover:bg-red-600 flex items-center justify-center cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M2 2l8 8M10 2L2 10" />
              </svg>
            </button>
          </div>
        </div>

        {view === 'hub' && (
          <div className="flex-1 min-h-0 relative overflow-y-auto flex flex-col items-center justify-center p-5 gap-5 bg-gradient-to-b from-[#0EA5E9] via-[#7DD3FC] to-[#15803D]">
            {/* Sky, Clouds, Rotating Windmill & Butterflies */}
            <svg viewBox="0 0 820 260" className="absolute top-0 inset-x-0 w-full h-56 pointer-events-none" aria-hidden="true">
              <circle cx="700" cy="52" r="36" fill="#FEF08A" />
              <circle cx="700" cy="52" r="60" fill="#FEF08A" opacity="0.26" />
              <g className="pp-cloud"><ellipse cx="140" cy="58" rx="48" ry="19" fill="#FFFFFF" opacity="0.9" /><ellipse cx="176" cy="46" rx="32" ry="16" fill="#FFFFFF" /></g>
              <g className="pp-cloud" style={{ animationDelay: '-4s' }}><ellipse cx="450" cy="44" rx="52" ry="17" fill="#FFFFFF" opacity="0.85" /></g>
              {/* Rotating Wooden Windmill */}
              <g transform="translate(620, 148)">
                <polygon points="-14,60 -8,0 8,0 14,60" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
                <g className="pp-spin" style={{ transformOrigin: '0px 4px', animation: 'pp-spin 12s linear infinite' }}>
                  <rect x="-3" y="-36" width="6" height="76" fill="#92400E" />
                  <rect x="-38" y="1" width="76" height="6" fill="#92400E" />
                  <rect x="2" y="-34" width="9" height="24" fill="#FDE68A" opacity="0.9" />
                  <rect x="-11" y="12" width="9" height="24" fill="#FDE68A" opacity="0.9" />
                  <rect x="12" y="6" width="22" height="9" fill="#FDE68A" opacity="0.9" />
                  <rect x="-34" y="-9" width="22" height="9" fill="#FDE68A" opacity="0.9" />
                </g>
              </g>
              {/* Floating Butterfly */}
              <g className="pp-flutter" style={{ transformOrigin: '260px 120px', animation: 'pp-flutter 3.4s ease-in-out infinite' }}>
                <circle cx="255" cy="118" r="5" fill="#EC4899" />
                <circle cx="265" cy="118" r="5" fill="#FACC15" />
              </g>
              <circle className="pp-smoke" cx="150" cy="210" r="8" fill="#FFFFFF" />
              <circle className="pp-smoke" style={{ animationDelay: '0.8s' }} cx="154" cy="202" r="7" fill="#FFFFFF" />
            </svg>

            <svg viewBox="0 0 820 220" preserveAspectRatio="none" className="absolute bottom-0 inset-x-0 w-full h-48 pointer-events-none" aria-hidden="true">
              <path d="M0 95 C190 20, 480 155, 820 75 L820 220 L0 220 Z" fill="#4ADE80" />
              <path d="M0 135 C230 75, 530 190, 820 115 L820 220 L0 220 Z" fill="#16A34A" />
              <path d="M360 220 Q410 155 460 220 Z" fill="#E7E5E4" opacity="0.7" />
            </svg>

            <div className="relative z-10 text-center space-y-1.5">
              <h2 className="text-3xl font-black text-[#4C1D95] drop-shadow-sm">Purble Place</h2>
              <div className="text-[11px] font-bold text-emerald-950 bg-white/85 px-3.5 py-1 rounded-full inline-flex flex-wrap gap-3 shadow">
                <span>{isFa ? `کیک: ${scores.purblePlace.cakesCompleted}` : `Cakes: ${scores.purblePlace.cakesCompleted}`}</span>
                <span>{isFa ? `جفت‌ها: ${scores.purblePlace.bestPairsMoves ?? '--'}` : `Best Pairs: ${scores.purblePlace.bestPairsMoves ?? '--'}`}</span>
                <span>{isFa ? `فروشگاه: ${scores.purblePlace.shopWins}` : `Shop Wins: ${scores.purblePlace.shopWins}`}</span>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full max-w-[720px]">
              <button type="button" data-testid="purble-launch-cakes" onClick={() => setView('cakes')} className="p-3.5 rounded-2xl bg-gradient-to-b from-[#FCE7F3] to-[#FBCFE8] border-4 border-[#9D174D] text-slate-900 shadow-xl hover:scale-[1.03] transition-transform flex flex-col items-center gap-2 cursor-pointer">
                <AppSpecificIcon id="purbleplace" size={50} era="vista" />
                <div className="text-base font-black text-[#831843]">Comfy Cakes</div>
                <div className="text-[10.5px] font-semibold text-center text-slate-700">{isFa ? 'نانوایی نوار نقاله و فر حرارتی' : 'Mechanical conveyor bakery & oven'}</div>
              </button>
              <button type="button" data-testid="purble-launch-pairs" onClick={() => setView('pairs')} className="p-3.5 rounded-2xl bg-gradient-to-b from-[#DCFCE7] to-[#86EFAC] border-4 border-[#15803D] text-slate-900 shadow-xl hover:scale-[1.03] transition-transform flex flex-col items-center gap-2 cursor-pointer">
                <svg width="50" height="50" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="9" cy="9" r="4" fill="#22C55E" stroke="#14532D" strokeWidth="0.9" />
                  <circle cx="15" cy="9" r="4" fill="#16A34A" stroke="#14532D" strokeWidth="0.9" />
                  <circle cx="9" cy="15" r="4" fill="#16A34A" stroke="#14532D" strokeWidth="0.9" />
                  <circle cx="15" cy="15" r="4" fill="#22C55E" stroke="#14532D" strokeWidth="0.9" />
                  <circle cx="12" cy="12" r="2.2" fill="#FACC15" />
                </svg>
                <div className="text-base font-black text-[#14532D]">Purble Pairs</div>
                <div className="text-[10.5px] font-semibold text-center text-slate-700">{isFa ? 'باغ شبدر سه‌بعدی با کاشی‌های جایزه' : '3D clover garden & bonus tiles'}</div>
              </button>
              <button type="button" data-testid="purble-launch-shop" onClick={() => setView('shop')} className="p-3.5 rounded-2xl bg-gradient-to-b from-[#EDE9FE] to-[#DDD6FE] border-4 border-[#6D28D9] text-slate-900 shadow-xl hover:scale-[1.03] transition-transform flex flex-col items-center gap-2 cursor-pointer">
                <PurbleCharacterSvg look={{ eyes: 1, nose: 0, mouth: 0, hat: 0, clothes: 0 }} size={50} activeCount={5} />
                <div className="text-base font-black text-[#4C1D95]">Purble Shop</div>
                <div className="text-[10.5px] font-semibold text-center text-slate-700">{isFa ? 'بوتیک مخملی و معمای ظاهر پنهان' : 'Velvet boutique & curtain reveal'}</div>
              </button>
            </div>
          </div>
        )}

        {view === 'cakes' && <ComfyCakesSurface />}
        {view === 'pairs' && <PurblePairsSurface />}
        {view === 'shop' && <PurbleShopSurface />}
      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} light />}
    </div>
  );
};
