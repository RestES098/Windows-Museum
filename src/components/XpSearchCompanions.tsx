import React, { useEffect, useId, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from './realismStore';

export type CompanionState =
  | 'idle'
  | 'talking'
  | 'search'
  | 'scratch'
  | 'trick'
  | 'found'
  | 'sleep';

export type RoverPose = CompanionState | 'digging' | 'nap';
export type CompanionCharacter = 'rover' | 'merlin';
export type RoverTrickKind = 'hop' | 'spin' | 'wave';

const COMPANION_ANIM_CSS = `
@keyframes xp-tail-wag {
  0%, 100% { transform: rotate(-16deg); }
  50% { transform: rotate(20deg); }
}
@keyframes xp-tail-wag-fast {
  0%, 100% { transform: rotate(-28deg); }
  50% { transform: rotate(28deg); }
}
@keyframes xp-breathe {
  0%, 100% { transform: translateY(0px) scaleY(1); }
  50% { transform: translateY(-1px) scaleY(1.03); }
}
@keyframes xp-ear-twitch {
  0%, 72%, 100% { transform: rotate(0deg); }
  78% { transform: rotate(10deg); }
  84% { transform: rotate(-6deg); }
  90% { transform: rotate(8deg); }
}
@keyframes xp-eye-blink {
  0%, 92%, 100% { transform: scaleY(1); }
  96% { transform: scaleY(0.1); }
}
@keyframes xp-tongue-pant {
  0%, 100% { transform: translateY(0px) scaleY(1); }
  50% { transform: translateY(1.5px) scaleY(1.16); }
}
@keyframes xp-dig-paw-l {
  0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
  50% { transform: translate(-5px, -6px) rotate(-18deg); }
}
@keyframes xp-dig-paw-r {
  0%, 100% { transform: translate(-4px, -5px) rotate(-14deg); }
  50% { transform: translate(2px, 1px) rotate(8deg); }
}
@keyframes xp-dirt-fly-1 {
  0% { transform: translate(0px, 0px) scale(0.7); opacity: 0.95; }
  100% { transform: translate(-18px, -22px) scale(1.2); opacity: 0; }
}
@keyframes xp-dirt-fly-2 {
  0% { transform: translate(0px, 0px) scale(0.8); opacity: 0.95; }
  100% { transform: translate(-11px, -28px) scale(1.1); opacity: 0; }
}
@keyframes xp-scratch-leg {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-22deg) translateY(-3px); }
}
@keyframes xp-trick-hop {
  0%, 100% { transform: translateY(0px) scale(1); }
  35% { transform: translateY(-14px) scale(1.04); }
  65% { transform: translateY(-5px) scale(1.02); }
}
@keyframes xp-trick-spin {
  0% { transform: rotate(0deg) scale(1); }
  50% { transform: rotate(180deg) scale(1.06); }
  100% { transform: rotate(360deg) scale(1); }
}
@keyframes xp-wave-paw {
  0%, 100% { transform: translate(0px, -10px) rotate(-20deg); }
  50% { transform: translate(-4px, -16px) rotate(-42deg); }
}
@keyframes xp-zzz-float {
  0% { transform: translate(0px, 4px) scale(0.85); opacity: 0; }
  25% { opacity: 0.95; }
  100% { transform: translate(8px, -16px) scale(1.15); opacity: 0; }
}
@keyframes xp-merlin-float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-4px); }
}
@keyframes xp-merlin-wand {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-16deg) translateY(-2px); }
}
@keyframes xp-rune-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@keyframes xp-sparkle-pop {
  0%, 100% { transform: scale(0.7); opacity: 0.45; }
  50% { transform: scale(1.25); opacity: 1; }
}
.xp-tail { animation: xp-tail-wag 0.72s ease-in-out infinite; }
.xp-tail-fast { animation: xp-tail-wag-fast 0.24s ease-in-out infinite; }
.xp-tail-sleep { animation: xp-tail-wag 2.4s ease-in-out infinite; }
.xp-breathe { animation: xp-breathe 2.6s ease-in-out infinite; }
.xp-ear { animation: xp-ear-twitch 3.6s ease-in-out infinite; }
.xp-ear-alert { animation: xp-ear-twitch 1.4s ease-in-out infinite; }
.xp-blink { animation: xp-eye-blink 3.2s ease-in-out infinite; }
.xp-pant { animation: xp-tongue-pant 0.42s ease-in-out infinite; }
.xp-dig-l { animation: xp-dig-paw-l 0.28s ease-in-out infinite; }
.xp-dig-r { animation: xp-dig-paw-r 0.28s ease-in-out infinite; }
.xp-dirt-1 { animation: xp-dirt-fly-1 0.52s ease-out infinite; }
.xp-dirt-2 { animation: xp-dirt-fly-2 0.62s 0.16s ease-out infinite; }
.xp-scratch { animation: xp-scratch-leg 0.22s ease-in-out infinite; }
.xp-hop { animation: xp-trick-hop 0.65s ease-in-out infinite; }
.xp-spin { animation: xp-trick-spin 0.85s ease-in-out 1; }
.xp-wave { animation: xp-wave-paw 0.45s ease-in-out infinite; }
.xp-zzz { animation: xp-zzz-float 2.2s ease-out infinite; }
.xp-merlin-float { animation: xp-merlin-float 2.6s ease-in-out infinite; }
.xp-merlin-wand { animation: xp-merlin-wand 0.65s ease-in-out infinite; }
.xp-rune-spin { animation: xp-rune-spin 3.2s linear infinite; }
.xp-sparkle { animation: xp-sparkle-pop 0.85s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .xp-tail, .xp-tail-fast, .xp-tail-sleep, .xp-breathe, .xp-ear, .xp-ear-alert,
  .xp-blink, .xp-pant, .xp-dig-l, .xp-dig-r, .xp-dirt-1, .xp-dirt-2,
  .xp-scratch, .xp-hop, .xp-spin, .xp-wave, .xp-zzz,
  .xp-merlin-float, .xp-merlin-wand, .xp-rune-spin, .xp-sparkle {
    animation: none !important;
  }
}
`;

function normalizeState(pose: RoverPose): CompanionState {
  if (pose === 'digging') return 'search';
  if (pose === 'nap') return 'sleep';
  return pose;
}

interface XpRoverArtProps {
  pose?: RoverPose;
  character?: CompanionCharacter;
  size?: number;
  className?: string;
  hovered?: boolean;
  trickKind?: RoverTrickKind;
}

export const XpRoverArt: React.FC<XpRoverArtProps> = ({
  pose = 'idle',
  character = 'rover',
  size = 104,
  className = '',
  hovered = false,
  trickKind = 'hop',
}) => {
  const uid = useId().replace(/:/g, '');
  const state = normalizeState(pose);
  const isSearch = state === 'search';
  const isScratch = state === 'scratch';
  const isTrick = state === 'trick';
  const isFound = state === 'found';
  const isSleep = state === 'sleep';
  const isTalking = state === 'talking';
  const fastTail = isSearch || isTrick || isFound || isTalking || hovered;

  const coatId = `roverCoat-${uid}`;
  const earId = `roverEar-${uid}`;
  const bellyId = `roverBelly-${uid}`;
  const hatId = `merlinHat-${uid}`;
  const robeId = `merlinRobe-${uid}`;
  const orbId = `merlinOrb-${uid}`;

  if (character === 'merlin') {
    const sparkling = isSearch || isTrick || isFound || isTalking;
    const isFloating = isTrick || isFound || isSearch;

    return (
      <svg
        width={size}
        height={Math.round((size * 110) / 120)}
        viewBox="0 0 120 110"
        className={`drop-shadow-md overflow-visible ${className}`}
        aria-hidden="true"
      >
        <style>{COMPANION_ANIM_CSS}</style>
        <defs>
          <linearGradient id={hatId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="55%" stopColor="#312E81" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id={robeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4338CA" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <radialGradient id={orbId} cx="35%" cy="35%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="55%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
        </defs>

        {/* Ground Shadow */}
        <ellipse cx="58" cy="100" rx="30" ry="6" fill="rgba(0,0,0,0.22)" />

        {/* Found Golden Halo */}
        {isFound && (
          <ellipse
            cx="58"
            cy="12"
            rx="14"
            ry="4"
            fill="none"
            stroke="#FACC15"
            strokeWidth="2.5"
            className="xp-sparkle"
          />
        )}

        {/* Animated Body Group */}
        <g className={isFloating ? 'xp-merlin-float' : 'xp-breathe'} style={{ transformOrigin: '58px 80px' }}>
          {/* Star-spangled Robe */}
          <path
            d="M35 96 L43 58 L73 58 L81 96 Q58 101 35 96 Z"
            fill={`url(#${robeId})`}
            stroke="#0F172A"
            strokeWidth="1.6"
          />
          {/* Gold Robe Trim & Stars */}
          <path d="M58 60 L58 97" stroke="#FACC15" strokeWidth="1.5" strokeDasharray="3 2" opacity="0.85" />
          <circle cx="47" cy="79" r="1.6" fill="#FDE047" opacity="0.85" />
          <circle cx="69" cy="85" r="1.8" fill="#FDE047" opacity="0.85" />
          <circle cx="44" cy="90" r="1.3" fill="#FDE047" opacity="0.7" />

          {/* Flowing White Beard & Mustache */}
          <path
            d="M44 52 Q58 84 72 52 Q66 57 58 55 Q50 57 44 52 Z"
            fill="#F8FAFC"
            stroke="#94A3B8"
            strokeWidth="1.2"
          />

          {/* Face */}
          <circle cx="58" cy="48" r="11.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.3" />
          {/* Bushy Eyebrows */}
          <path d="M49 43 Q53 40 56 43" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M60 43 Q63 40 67 43" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />

          {/* Blinking Eyes or Sleeping Arcs */}
          {isSleep ? (
            <>
              <path d="M50 47 Q53 50 56 47" fill="none" stroke="#1E293B" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M60 47 Q63 50 66 47" fill="none" stroke="#1E293B" strokeWidth="1.7" strokeLinecap="round" />
            </>
          ) : (
            <g className="xp-blink" style={{ transformOrigin: '58px 47px' }}>
              <circle cx="53" cy="47" r="1.8" fill="#0F172A" />
              <circle cx="52.4" cy="46.3" r="0.6" fill="#FFFFFF" />
              <circle cx="63" cy="47" r="1.8" fill="#0F172A" />
              <circle cx="62.4" cy="46.3" r="0.6" fill="#FFFFFF" />
            </g>
          )}

          {/* Pointed Wizard Hat (tilted if sleeping) */}
          <g transform={isSleep ? 'rotate(12 58 38)' : hovered ? 'translate(0, -2)' : undefined}>
            <path d="M58 6 Q46 22 33 39 L83 39 Q70 22 58 6 Z" fill={`url(#${hatId})`} stroke="#0F172A" strokeWidth="1.6" />
            <ellipse cx="58" cy="39" rx="28" ry="6" fill="#3730A3" stroke="#0F172A" strokeWidth="1.4" />
            {/* Crescent & Stars on Hat */}
            <path d="M54 21 A4 4 0 1 0 59 27 A3 3 0 1 1 54 21 Z" fill="#FACC15" />
            <circle cx="63" cy="31" r="1.6" fill="#FDE047" />
            <circle cx="48" cy="32" r="1.4" fill="#FDE047" />
          </g>

          {/* Animated Right Arm + Wooden Wand */}
          <g
            className={sparkling ? 'xp-merlin-wand' : undefined}
            style={{ transformOrigin: '73px 72px' }}
          >
            <path d="M71 67 L84 62" stroke="#312E81" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="85" cy="61" r="3.4" fill="#FDE68A" stroke="#78350F" strokeWidth="1" />
            <line x1="85" y1="61" x2="99" y2="38" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="100" cy="36" r={sparkling ? 5.5 : 3.8} fill={`url(#${orbId})`} />
          </g>

          {/* Crystal Orb / Orbiting Golden Runes when Searching */}
          {isSearch && (
            <g transform="translate(24, 52)">
              <circle cx="0" cy="0" r="11" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" strokeWidth="1.6" />
              <circle cx="-3" cy="-3" r="3" fill="#E0F2FE" opacity="0.85" />
              <g className="xp-rune-spin" style={{ transformOrigin: '0px 0px' }}>
                <circle cx="0" cy="-15" r="2.2" fill="#FACC15" />
                <circle cx="14" cy="6" r="2" fill="#FDE047" />
                <circle cx="-13" cy="8" r="1.8" fill="#38BDF8" />
              </g>
            </g>
          )}

          {/* Multi-Star Sparkles */}
          {sparkling && (
            <g className="xp-sparkle" style={{ transformOrigin: '100px 36px' }}>
              <path d="M100 20 L101.6 24.4 L106 26 L101.6 27.6 L100 32 L98.4 27.6 L94 26 L98.4 24.4 Z" fill="#FDE047" />
              <path d="M111 40 L112 43 L115 44 L112 45 L111 48 L110 45 L107 44 L110 43 Z" fill="#38BDF8" />
              <circle cx="91" cy="24" r="1.7" fill="#F472B6" />
            </g>
          )}
        </g>

        {/* Sleep Zzz */}
        {isSleep && (
          <g className="xp-zzz" style={{ transformOrigin: '84px 28px' }}>
            <text x="82" y="28" fontSize="12" fontWeight="bold" fill="#1E3A8A">
              Zzz
            </text>
          </g>
        )}
      </svg>
    );
  }

  // ROVER (Articulated Windows XP Golden Search Dog)
  const tailClass = fastTail ? 'xp-tail-fast' : isSleep ? 'xp-tail-sleep' : 'xp-tail';
  const bodyAnimClass =
    isTrick && trickKind === 'hop'
      ? 'xp-hop'
      : isTrick && trickKind === 'spin'
        ? 'xp-spin'
        : isFound
          ? 'xp-hop'
          : 'xp-breathe';

  const headTransform = isSearch
    ? 'translate(-3, 9) rotate(-13 46 38)'
    : isScratch
      ? 'translate(4, 2) rotate(14 46 38)'
      : isSleep
        ? 'translate(-2, 16) rotate(-6 46 38)'
        : isFound
          ? 'translate(0, -3) rotate(4 46 38)'
          : hovered
            ? 'translate(0, -2) rotate(3 46 38)'
            : undefined;

  return (
    <svg
      width={size}
      height={Math.round((size * 110) / 120)}
      viewBox="0 0 120 110"
      className={`drop-shadow-md overflow-visible ${className}`}
      aria-hidden="true"
    >
      <style>{COMPANION_ANIM_CSS}</style>
      <defs>
        <linearGradient id={coatId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={earId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={bellyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>

      {/* Soft Ground Shadow */}
      <ellipse cx="60" cy="99" rx={isSleep ? 35 : 31} ry="6" fill="rgba(0,0,0,0.22)" />

      {/* Main Articulated Rover Group */}
      <g className={bodyAnimClass} style={{ transformOrigin: '60px 72px' }}>
        {/* Curled Golden Wagging Tail */}
        <g className={tailClass} style={{ transformOrigin: '80px 74px' }}>
          <path
            d="M80 74 Q99 57 93 39 Q90 34 86 38"
            fill="none"
            stroke="#D97706"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <circle cx="87" cy="38" r="3.4" fill="#FDE047" />
        </g>

        {/* Hind Right Leg (raises & scratches ear in 'scratch' pose) */}
        <g
          className={isScratch ? 'xp-scratch' : undefined}
          style={{ transformOrigin: '73px 78px' }}
          transform={isScratch ? 'translate(-8, -22) rotate(-48 73 78)' : undefined}
        >
          <ellipse cx="75" cy="84" rx="9" ry="12" fill={`url(#${coatId})`} stroke="#78350F" strokeWidth="1.5" />
          <ellipse cx="75" cy="93" rx="7" ry="4" fill="#FBBF24" stroke="#78350F" strokeWidth="1.4" />
        </g>

        {/* Torso / Breathing Chest */}
        <ellipse
          cx="62"
          cy={isSleep ? 82 : 73}
          rx={isSleep ? 27 : 23}
          ry={isSleep ? 13 : 17}
          fill={`url(#${coatId})`}
          stroke="#78350F"
          strokeWidth="1.7"
        />
        {!isSleep && <ellipse cx="47" cy="73" rx="10" ry="12" fill={`url(#${bellyId})`} />}

        {/* Front Paws (alternating dig motion OR playful wave trick!) */}
        <g className={isSearch ? 'xp-dig-l' : isTrick && trickKind === 'wave' ? 'xp-wave' : undefined} style={{ transformOrigin: '43px 88px' }}>
          <ellipse cx="42" cy={isSleep ? 92 : 91} rx="7.5" ry="4.5" fill="#FBBF24" stroke="#78350F" strokeWidth="1.4" />
        </g>
        <g className={isSearch ? 'xp-dig-r' : undefined} style={{ transformOrigin: '60px 89px' }}>
          <ellipse cx="60" cy={isSleep ? 92 : 92} rx="7.5" ry="4.5" fill="#FBBF24" stroke="#78350F" strokeWidth="1.4" />
        </g>

        {/* Red Collar + Gold Name Tag */}
        {!isSleep && (
          <g>
            <path d="M36 57 Q49 64 60 56" fill="none" stroke="#DC2626" strokeWidth="4.8" strokeLinecap="round" />
            <circle cx="48" cy="63" r="3.6" fill="#FACC15" stroke="#854D0E" strokeWidth="1.1" />
          </g>
        )}

        {/* Expressive Articulated Head Group */}
        <g transform={headTransform}>
          {/* Back Floppy Ear */}
          <g className={hovered || isFound ? 'xp-ear-alert' : 'xp-ear'} style={{ transformOrigin: '63px 31px' }}>
            <ellipse
              cx="65"
              cy="43"
              rx="6.8"
              ry="14.5"
              transform="rotate(-14 65 43)"
              fill={`url(#${earId})`}
              stroke="#451A03"
              strokeWidth="1.3"
            />
          </g>

          {/* Cranium */}
          <circle cx="46" cy="40" r="19" fill={`url(#${coatId})`} stroke="#78350F" strokeWidth="1.7" />
          {/* Warm Cheek / Muzzle */}
          <ellipse cx="38" cy="47" rx="11" ry="8" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />

          {/* Front Floppy Ear */}
          <g className={hovered || isFound ? 'xp-ear-alert' : 'xp-ear'} style={{ transformOrigin: '58px 31px' }}>
            <ellipse
              cx="60"
              cy="44"
              rx="7.2"
              ry="15"
              transform="rotate(-18 60 44)"
              fill={`url(#${earId})`}
              stroke="#451A03"
              strokeWidth="1.4"
            />
          </g>

          {/* Glossy Black Nose */}
          <ellipse cx="33" cy="45" rx="4.8" ry="3.3" fill="#0F172A" />
          <ellipse cx="31.8" cy="43.8" rx="1.5" ry="0.9" fill="#FFFFFF" opacity="0.75" />

          {/* Blinking Eyes / Happy Scratch Squint / Sleep */}
          {isSleep ? (
            <>
              <path d="M36 35 Q39 38 42 35" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M46 35 Q49 38 52 35" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : isScratch ? (
            <>
              <path d="M36 36 Q39 32 42 36" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
              <path d="M46 36 Q49 32 52 36" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <g className="xp-blink" style={{ transformOrigin: '44px 35px' }}>
              <circle cx="38.5" cy="34.5" r="3.1" fill="#0F172A" />
              <circle cx="37.6" cy="33.4" r="1.1" fill="#FFFFFF" />
              <circle cx="49" cy="34.5" r="3.1" fill="#0F172A" />
              <circle cx="48.1" cy="33.4" r="1.1" fill="#FFFFFF" />
            </g>
          )}

          {/* Panting Pink Tongue & Smile */}
          {isTalking || isSearch || isTrick || isFound || hovered ? (
            <>
              <path d="M34 51 Q39.5 56 45 51" fill="#991B1B" stroke="#451A03" strokeWidth="1.2" />
              <ellipse
                cx="39.5"
                cy="55"
                rx="2.6"
                ry="2.6"
                fill="#F472B6"
                className="xp-pant"
                style={{ transformOrigin: '39.5px 53px' }}
              />
            </>
          ) : (
            <path d="M35 51 Q39.5 53.5 43.5 51" fill="none" stroke="#451A03" strokeWidth="1.3" strokeLinecap="round" />
          )}
        </g>
      </g>

      {/* Flying Dirt Crumbs & Magnifying Glass while Searching */}
      {isSearch && (
        <g>
          <circle cx="26" cy="86" r="2.8" fill="#78350F" className="xp-dirt-1" />
          <circle cx="31" cy="84" r="2.4" fill="#B45309" className="xp-dirt-2" />
          <circle cx="19" cy="52" r="7.5" fill="rgba(186,230,253,0.72)" stroke="#0284C7" strokeWidth="2.1" />
          <path d="M16 49 L19 46" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="24" y1="57" x2="31" y2="64" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}

      {/* Found / Trick Star Bursts + Woof Bubble */}
      {(isFound || isTrick) && (
        <g>
          <path d="M98 20 L99.5 23.5 L103 25 L99.5 26.5 L98 30 L96.5 26.5 L93 25 L96.5 23.5 Z" fill="#FACC15" className="xp-sparkle" />
          <path d="M18 28 L19 31 L22 32 L19 33 L18 36 L17 33 L14 32 L17 31 Z" fill="#38BDF8" className="xp-sparkle" />
          {isTrick && trickKind === 'hop' && (
            <g transform="translate(8, 10)">
              <rect x="0" y="0" width="32" height="15" rx="5" fill="#FFFFE1" stroke="#0F172A" strokeWidth="1" />
              <text x="16" y="10.5" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#92400E">
                Woof!
              </text>
            </g>
          )}
        </g>
      )}

      {/* Floating Sleep Zzz */}
      {isSleep && (
        <g className="xp-zzz" style={{ transformOrigin: '80px 32px' }}>
          <text x="76" y="34" fontSize="13" fontWeight="bold" fill="#1E3A8A">
            Zzz
          </text>
        </g>
      )}
    </svg>
  );
};

const ROVER_LINES_FA = [
  'سلام! من رووِر (Rover) هستم؛ همون سگ طلایی ویندوز XP! کلیک کن یا جستجو بزن تا برات فایل پیدا کنم.',
  'روی جستجو کلیک کن تا زمین رو بکنم و توی کل فایل‌های سیستم دنبال فایلت بگردم!',
  'می‌تونی راست‌کلیک دسکتاپ XP رو بزنی و تم زیتونی یا نقره‌ای لونا رو انتخاب کنی!',
];

const ROVER_LINES_EN = [
  "Hi! I'm Rover — the golden Windows XP search dog! Pet me for tricks or click Search!",
  'Hit Search Files and watch me dig straight into your Time-Travel VFS!',
  'Tip: Right-click the XP desktop → Properties to try Olive Green or Silver Luna themes!',
];

const MERLIN_LINES_FA = [
  'من مرلین جادوگر هستم! با چوب جادو توی فایل‌های XP برات می‌گردم و جادو می‌کنم.',
  'دکمه جستجو رو بزن تا گوی بلورین و ورد جادویی رو برات بچرخونم!',
];

const MERLIN_LINES_EN = [
  'Greetings! I am Merlin the Wizard — ready to conjure search results across Windows XP!',
  'Cast a Search spell or click me for an arcane wand flourish!',
];

const CompanionMiniSvgIcon: React.FC<{ kind: 'dog' | 'wizard' | 'search' | 'spark' | 'paw' }> = ({ kind }) => {
  const common = {
    width: 12,
    height: 12,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'shrink-0',
  };
  if (kind === 'dog') {
    return (
      <svg {...common}>
        <circle cx="8" cy="8.5" r="4.5" fill="#F59E0B" stroke="#78350F" />
        <path d="M4.2 6.5 3 10.5M11.8 6.5 13 10.5" stroke="#78350F" />
        <circle cx="6.6" cy="8" r="0.7" fill="#0F172A" stroke="none" />
        <circle cx="9.4" cy="8" r="0.7" fill="#0F172A" stroke="none" />
        <ellipse cx="8" cy="9.8" rx="1.1" ry="0.7" fill="#0F172A" stroke="none" />
      </svg>
    );
  }
  if (kind === 'wizard') {
    return (
      <svg {...common}>
        <polygon points="8,1.8 3.5,10 12.5,10" fill="#4338CA" stroke="#1E1B4B" />
        <path d="M2 10.5h12" stroke="#1E1B4B" />
        <circle cx="8" cy="6.5" r="0.9" fill="#FDE047" stroke="none" />
      </svg>
    );
  }
  if (kind === 'search') {
    return (
      <svg {...common}>
        <circle cx="7" cy="7" r="4" />
        <path d="M10.2 10.2 13.8 13.8" />
      </svg>
    );
  }
  if (kind === 'paw') {
    return (
      <svg {...common}>
        <ellipse cx="8" cy="10.2" rx="3" ry="2.2" />
        <circle cx="4.5" cy="6.8" r="1" />
        <circle cx="6.8" cy="5" r="1" />
        <circle cx="9.4" cy="5" r="1" />
        <circle cx="11.5" cy="6.8" r="1" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M8 2 9.4 6.2 13.5 8 9.4 9.8 8 14 6.6 9.8 2.5 8 6.6 6.2Z" />
    </svg>
  );
};

interface XpRoverCompanionProps {
  searchMode: boolean;
  onToggleSearchMode: (open: boolean) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  cardHdrBg: string;
  cardHdrText: string;
  cardBodyBg: string;
}

const TRICKS: RoverTrickKind[] = ['hop', 'spin', 'wave'];

export const XpRoverCompanion: React.FC<XpRoverCompanionProps> = ({
  searchMode,
  onToggleSearchMode,
  searchQuery,
  onSearchQueryChange,
  cardHdrBg,
  cardHdrText,
  cardBodyBg,
}) => {
  const lang = useRealismStore((s) => s.lang);
  const completeMission = useRealismStore((s) => s.completeMission);
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);

  const [collapsed, setCollapsed] = useState(false);
  const [character, setCharacter] = useState<CompanionCharacter>('rover');
  const [lineIdx, setLineIdx] = useState(0);
  const [pose, setPose] = useState<CompanionState>('talking');
  const [trickIdx, setTrickIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [overrideNote, setOverrideNote] = useState<string | null>(null);

  const actionTimerRef = useRef<number | null>(null);

  const isFa = lang === 'fa';
  const lines =
    character === 'merlin'
      ? isFa
        ? MERLIN_LINES_FA
        : MERLIN_LINES_EN
      : isFa
        ? ROVER_LINES_FA
        : ROVER_LINES_EN;

  // Cycle states gently & drop to cozy sleep after ~35s idle
  useEffect(() => {
    if (searchQuery.trim()) {
      setPose('search');
      setOverrideNote(
        character === 'merlin'
          ? isFa
            ? 'در حال چرخاندن گوی بلورین و یافتن فایل‌ها...'
            : 'Scrying the VFS crystal orb...'
          : isFa
            ? 'هاپ هاپ! در حال کندن پوشه‌ها و پیدا کردن فایل...'
            : 'Sniff... sniff! Digging through Time-Travel VFS...',
      );
      return;
    }
    setOverrideNote(null);
    if (searchMode) {
      setPose('talking');
      return;
    }
    setPose('talking');
    const talkTimer = window.setTimeout(() => setPose('idle'), 4500);
    const sleepTimer = window.setTimeout(() => setPose('sleep'), 35000);
    return () => {
      window.clearTimeout(talkTimer);
      window.clearTimeout(sleepTimer);
    };
  }, [searchQuery, searchMode, lineIdx, character, isFa]);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    };
  }, []);

  const triggerTemporaryPose = (nextPose: CompanionState, durationMs: number, note?: string) => {
    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    setPose(nextPose);
    if (note) setOverrideNote(note);
    actionTimerRef.current = window.setTimeout(() => {
      setOverrideNote(null);
      setPose(searchQuery.trim() ? 'search' : 'idle');
    }, durationMs);
  };

  const doTrick = () => {
    try {
      soundEngine.unlock();
      soundEngine.playRoverBark();
    } catch {
      /* ignore */
    }
    setTrickIdx((t) => (t + 1) % TRICKS.length);
    setLineIdx((i) => (i + 1) % lines.length);
    completeMission('xp-rover');
    triggerTemporaryPose('trick', 1650);
  };

  const doScratchOrRest = () => {
    if (pose === 'sleep') {
      triggerTemporaryPose(
        'found',
        1400,
        isFa ? 'بیدار شدم! آماده‌ام!' : "Awake and wagging! What's next?",
      );
      return;
    }
    if (character === 'rover' && pose !== 'scratch') {
      triggerTemporaryPose(
        'scratch',
        2200,
        isFa ? 'آخیش... پشت گوشم می‌خارید!' : 'Oh yeah... right behind the ear!',
      );
    } else {
      setOverrideNote(isFa ? 'یه چرت کوتاه... Zzz' : 'Taking a quick power nap... Zzz');
      setPose('sleep');
    }
  };

  const wakeFromHover = () => {
    setHovered(true);
    if (pose === 'sleep') {
      setOverrideNote(null);
      setPose('idle');
    }
  };

  const moodLabel = (() => {
    if (pose === 'search') return isFa ? 'در حال جستجو' : 'Digging';
    if (pose === 'scratch') return isFa ? 'خاراندن گوش' : 'Scratching';
    if (pose === 'trick') return isFa ? 'نمایش بامزه' : 'Trick!';
    if (pose === 'found') return isFa ? 'پیدا شد!' : 'Found!';
    if (pose === 'sleep') return 'Zzz';
    return isFa ? 'آماده' : 'Ready';
  })();

  return (
    <div
      data-testid="xp-rover-companion"
      className="shrink-0 rounded-t-md shadow mt-auto overflow-visible flex flex-col"
    >
      {/* Compact XP Header Bar */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full px-2.5 py-1.5 rounded-t-md flex items-center justify-between font-bold text-[11px] cursor-pointer"
        style={{ background: cardHdrBg, color: cardHdrText }}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <CompanionMiniSvgIcon kind={character === 'rover' ? 'dog' : 'wizard'} />
          <span className="truncate">{character === 'rover' ? 'Rover Companion' : 'Merlin Wizard'}</span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <span className="px-1.5 py-0.2 rounded-full bg-white/75 text-[8.5px] font-semibold">
            {moodLabel}
          </span>
          <span className="w-4 h-4 rounded-full bg-white/85 border border-current/25 flex items-center justify-center text-[9px]">
            {collapsed ? '⌄' : '⌃'}
          </span>
        </span>
      </button>

      {!collapsed && (
        <div
          className="p-2 flex flex-col gap-1.5 overflow-visible"
          style={{ background: cardBodyBg }}
        >
          {searchMode && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-[#003399]">
                {isFa ? 'جستجو در فایل‌های سیستم:' : 'Search Time-Travel VFS:'}
              </div>
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  onSearchQueryChange(e.target.value);
                  if (e.target.value.trim()) {
                    unlockAchievement('file-historian');
                    completeMission('xp-rover');
                  }
                }}
                placeholder={isFa ? 'نام فایل را بنویسید...' : 'Type filename...'}
                className="w-full px-2 py-1 bg-white text-black border border-[#7F9DB9] text-[10.5px] outline-none select-text"
              />
            </div>
          )}

          {/* Concise Classic Pale-Yellow XP Speech Bubble */}
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            className="relative bg-[#FFFFE1] text-black border border-black rounded-md px-2 py-1.5 text-[10px] leading-snug shadow-sm"
          >
            <div className="line-clamp-3">{overrideNote ?? lines[lineIdx % lines.length]}</div>

            <div className="flex flex-wrap items-center gap-1 mt-1.5 pt-1 border-t border-amber-300/70">
              <button
                type="button"
                onClick={() => {
                  const next = !searchMode;
                  onToggleSearchMode(next);
                  if (next) completeMission('xp-rover');
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0054E3] text-white text-[9px] font-semibold cursor-pointer hover:brightness-110"
              >
                <CompanionMiniSvgIcon kind="search" />
                <span>{isFa ? (searchMode ? 'بستن' : 'جستجو') : searchMode ? 'Close' : 'Search'}</span>
              </button>

              <button
                type="button"
                onClick={doTrick}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-200 hover:bg-amber-300 border border-amber-600/40 text-amber-950 text-[9px] font-semibold cursor-pointer"
              >
                <CompanionMiniSvgIcon kind="paw" />
                <span>{isFa ? 'ترفند!' : 'Do a Trick!'}</span>
              </button>

              <button
                type="button"
                onClick={doScratchOrRest}
                className="px-1.5 py-0.5 rounded bg-white hover:bg-amber-100 border border-amber-500/40 text-neutral-800 text-[9px] font-medium cursor-pointer"
                title={isFa ? 'خاراندن گوش یا استراحت' : 'Scratch ear or rest'}
              >
                {character === 'rover'
                  ? isFa
                    ? pose === 'sleep'
                      ? 'بیدارشو'
                      : 'خارش/چرت'
                    : pose === 'sleep'
                      ? 'Wake'
                      : 'Scratch'
                  : pose === 'sleep'
                    ? 'Wake'
                    : 'Nap'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCharacter((c) => (c === 'rover' ? 'merlin' : 'rover'));
                  setLineIdx(0);
                  setOverrideNote(null);
                  setPose('talking');
                  completeMission('xp-rover');
                }}
                className="text-[9px] text-[#003399] underline cursor-pointer font-semibold ms-auto"
              >
                {character === 'rover'
                  ? isFa
                    ? 'مرلین جادوگر'
                    : 'Switch to Merlin'
                  : isFa
                    ? 'بازگشت به رووِر'
                    : 'Switch to Rover'}
              </button>
            </div>

            {/* Downward Speech Bubble Tail */}
            <div className="w-2.5 h-2.5 bg-[#FFFFE1] border-r border-b border-black rotate-45 absolute -bottom-1.5 left-1/2 -translate-x-1/2" />
          </div>

          {/* Dedicated Spacious Unclipped Character Stage Directly Below Tail */}
          <div
            data-testid="xp-companion-stage"
            className="min-h-[124px] w-full flex items-end justify-center overflow-visible pt-1.5 pb-2"
            onMouseEnter={wakeFromHover}
            onMouseLeave={() => setHovered(false)}
          >
            <button
              type="button"
              onClick={doTrick}
              className="cursor-pointer bg-transparent border-none p-0 overflow-visible transition-transform active:scale-95"
              title={
                isFa
                  ? 'کلیک کن تا حرکت نمایشی اجرا کند!'
                  : 'Click companion for an interactive trick!'
              }
            >
              <XpRoverArt
                pose={pose}
                character={character}
                size={112}
                hovered={hovered}
                trickKind={TRICKS[trickIdx]}
              />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
