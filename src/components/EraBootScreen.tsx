import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  playFloppySeek,
  playHddTick,
  playPostBeep,
} from '../audio/retroBootAudio';
import { soundEngine } from '../audio/soundEngine';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { getSystemSettings } from '../system/systemSettingsStore';
import { useRealismStore } from './realismStore';

const LOGON_RATIO = 0.795;

const BOOT_CSS = `
@keyframes ebs-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes ebs-sweep { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
@keyframes ebs-xp-blocks { 0% { transform: translateX(-48px); } 100% { transform: translateX(188px); } }
@keyframes ebs-vista-bar { 0% { transform: translateX(-60px); } 100% { transform: translateX(260px); } }
@keyframes ebs-orb-r { 0% { transform: translate(-72px, -54px) scale(0.5); opacity: 0.2; } 70% { transform: translate(-15px, -15px) scale(1.1); opacity: 1; } 100% { transform: translate(-14px, -14px) scale(1); opacity: 1; } }
@keyframes ebs-orb-g { 0% { transform: translate(72px, -54px) scale(0.5); opacity: 0.2; } 70% { transform: translate(15px, -15px) scale(1.1); opacity: 1; } 100% { transform: translate(14px, -14px) scale(1); opacity: 1; } }
@keyframes ebs-orb-b { 0% { transform: translate(-72px, 54px) scale(0.5); opacity: 0.2; } 70% { transform: translate(-15px, 15px) scale(1.1); opacity: 1; } 100% { transform: translate(-14px, 14px) scale(1); opacity: 1; } }
@keyframes ebs-orb-y { 0% { transform: translate(72px, 54px) scale(0.5); opacity: 0.2; } 70% { transform: translate(15px, 15px) scale(1.1); opacity: 1; } 100% { transform: translate(14px, 14px) scale(1); opacity: 1; } }
@keyframes ebs-vista-wave { 0% { transform: translateX(-96px); } 100% { transform: translateX(264px); } }
@keyframes ebs-vista-halo { 0% { transform: scale(0.84); opacity: 0.75; } 100% { transform: scale(1.42); opacity: 0; } }
@keyframes ebs-vista-aurora { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes ebs-orbit { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
@keyframes ebs-win8-dot {
  0% { transform: rotate(225deg); opacity: 1; animation-timing-function: ease-out; }
  7% { transform: rotate(345deg); animation-timing-function: linear; }
  30% { transform: rotate(455deg); animation-timing-function: ease-in-out; }
  39% { transform: rotate(690deg); animation-timing-function: linear; }
  70% { transform: rotate(815deg); opacity: 1; animation-timing-function: ease-out; }
  75% { transform: rotate(945deg); animation-timing-function: ease-out; }
  76% { transform: rotate(945deg); opacity: 0; }
  100% { transform: rotate(945deg); opacity: 0; }
}
@keyframes ebs-winui-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
@keyframes ebs-winui-ring {
  0% { stroke-dasharray: 6, 94; stroke-dashoffset: 0; }
  50% { stroke-dasharray: 52, 48; stroke-dashoffset: -18; }
  100% { stroke-dasharray: 6, 94; stroke-dashoffset: -88; }
}
@keyframes ebs-pulse { 0%, 100% { transform: scale(0.96); opacity: 0.85; } 50% { transform: scale(1.06); opacity: 1; } }
@keyframes ebs-fade-in { from { opacity: 0; } to { opacity: 1; } }
.ebs-blink { animation: ebs-blink 0.8s steps(1) infinite; }
.ebs-sweep { background-size: 200% 100%; animation: ebs-sweep 1.2s linear infinite; }
.ebs-xp-blocks { animation: ebs-xp-blocks 1.15s linear infinite; }
.ebs-vista-bar { animation: ebs-vista-bar 1.25s linear infinite; }
.ebs-vista-wave { animation: ebs-vista-wave 1.18s linear infinite; }
.ebs-vista-halo { animation: ebs-vista-halo 1.4s ease-out infinite; }
.ebs-vista-aurora { background-size: 180% 180%; animation: ebs-vista-aurora 4s ease-in-out infinite; }
.ebs-orb-r { animation: ebs-orb-r 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.ebs-orb-g { animation: ebs-orb-g 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.ebs-orb-b { animation: ebs-orb-b 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.ebs-orb-y { animation: ebs-orb-y 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.ebs-orbit { animation: ebs-orbit 1.1s linear infinite; }
.ebs-win8-dot { animation: ebs-win8-dot 3.8s infinite; opacity: 0; }
.ebs-winui-spin { animation: ebs-winui-spin 1.8s linear infinite; transform-origin: 50% 50%; }
.ebs-winui-ring { animation: ebs-winui-ring 1.5s ease-in-out infinite; }
.ebs-pulse { animation: ebs-pulse 1.2s ease-in-out infinite; }
.ebs-fade-in { animation: ebs-fade-in 0.25s ease-out both; }
@media (prefers-reduced-motion: reduce) {
  .ebs-blink, .ebs-sweep, .ebs-xp-blocks, .ebs-vista-bar,
  .ebs-vista-wave, .ebs-vista-halo, .ebs-vista-aurora,
  .ebs-orb-r, .ebs-orb-g, .ebs-orb-b, .ebs-orb-y,
  .ebs-orbit, .ebs-win8-dot, .ebs-winui-spin, .ebs-winui-ring,
  .ebs-pulse, .ebs-fade-in { animation: none !important; }
}
`;

const OrbitDotsSpinner: React.FC<{ size?: number; dotCount?: number }> = ({ size = 34, dotCount = 5 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" className="ebs-orbit" aria-hidden="true">
    {Array.from({ length: dotCount }, (_, i) => {
      const deg = i * 32;
      const rad = (deg * Math.PI) / 180;
      return (
        <circle
          key={deg}
          cx={18 + Math.cos(rad) * 13}
          cy={18 + Math.sin(rad) * 13}
          r="2.1"
          fill="#FFFFFF"
          opacity={0.35 + (i / dotCount) * 0.65}
        />
      );
    })}
  </svg>
);

const Win810OrbitRing: React.FC<{ size?: number }> = ({ size = 40 }) => {
  const dotSize = Math.max(4, Math.round(size * 0.125));
  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="ebs-win8-dot absolute inset-0"
          style={{ animationDelay: `${i * 0.14}s` }}
        >
          <span
            className="block rounded-full bg-white absolute left-1/2 -translate-x-1/2"
            style={{ width: dotSize, height: dotSize, bottom: 0 }}
          />
        </div>
      ))}
    </div>
  );
};

const Win11ProgressRing: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    className="ebs-winui-spin"
    style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.45))' }}
    aria-hidden="true"
  >
    <circle
      cx="18"
      cy="18"
      r="14"
      fill="none"
      stroke="rgba(255,255,255,0.14)"
      strokeWidth="2.8"
    />
    <circle
      cx="18"
      cy="18"
      r="14"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeLinecap="round"
      pathLength={100}
      className="ebs-winui-ring"
    />
  </svg>
);

const ClassicFlagSVG: React.FC<{ size?: number }> = ({ size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <path d="M10 16 Q22 10 34 15 L32 31 Q20 26 8 31 Z" fill="#F25022" />
    <path d="M36 15 Q48 20 58 14 L56 30 Q46 36 34 31 Z" fill="#7FBA00" />
    <path d="M8 33 Q20 28 32 33 L30 49 Q18 44 6 49 Z" fill="#00A4EF" />
    <path d="M34 33 Q46 38 56 32 L54 48 Q44 54 32 49 Z" fill="#FFB900" />
  </svg>
);

const PerspectiveFlagSVG: React.FC<{ color: string; size?: number }> = ({ color, size = 68 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="8,16 29,13 29,30 8,30" fill={color} />
    <polygon points="32,12 56,9 56,30 32,30" fill={color} />
    <polygon points="8,33 29,33 29,50 8,47" fill={color} />
    <polygon points="32,33 56,33 56,54 32,51" fill={color} />
  </svg>
);

const Win11LogoSVG: React.FC<{ size?: number }> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect x="8" y="8" width="22" height="22" rx="1.5" fill="#38BDF8" />
    <rect x="34" y="8" width="22" height="22" rx="1.5" fill="#38BDF8" opacity="0.92" />
    <rect x="8" y="34" width="22" height="22" rx="1.5" fill="#38BDF8" opacity="0.92" />
    <rect x="34" y="34" width="22" height="22" rx="1.5" fill="#38BDF8" opacity="0.85" />
  </svg>
);

const Win1Logo1985SVG: React.FC<{ size?: number }> = ({ size = 92 }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
    <rect x="6" y="6" width="84" height="84" fill="#FFFFFF" stroke="#55FFFF" strokeWidth="5" />
    <rect x="14" y="14" width="30" height="24" fill="#00AAAA" />
    <rect x="48" y="14" width="34" height="24" fill="#00AAAA" />
    <rect x="14" y="42" width="30" height="40" fill="#0000AA" />
    <rect x="48" y="42" width="34" height="40" fill="#0000AA" />
    <rect x="14" y="14" width="68" height="4" fill="#55FFFF" />
  </svg>
);

const WavingPixelTrailFlagSVG: React.FC<{ size?: number; edition?: '3.1' | '95' | '98' }> = ({
  size = 128,
  edition = '98',
}) => (
  <svg width={size} height={Math.round(size * 0.72)} viewBox="0 0 180 128" aria-hidden="true">
    {/* Iconic trailing black pixel squares */}
    <g fill="#000000">
      <rect x="8" y="28" width="9" height="9" />
      <rect x="20" y="24" width="11" height="11" />
      <rect x="12" y="44" width="10" height="10" />
      <rect x="26" y="40" width="12" height="12" />
      <rect x="6" y="62" width="9" height="9" />
      <rect x="19" y="58" width="11" height="11" />
      <rect x="14" y="78" width="10" height="10" />
      <rect x="28" y="76" width="11" height="11" />
      <rect x="34" y="22" width="11" height="11" />
      <rect x="38" y="40" width="11" height="11" />
      <rect x="34" y="58" width="11" height="11" />
      <rect x="40" y="78" width="11" height="11" />
      {edition !== '3.1' && (
        <>
          <rect x="10" y="92" width="7" height="7" />
          <rect x="24" y="94" width="8" height="8" />
        </>
      )}
    </g>
    {/* Dark mast outline shadow */}
    <path
      d="M52 24 Q86 8 118 22 Q144 33 166 18 L156 96 Q134 111 108 98 Q78 84 44 102 Z"
      fill="#000000"
      transform="translate(2,3)"
      opacity={edition === '3.1' ? 0.9 : 0.4}
    />
    {/* 4-Color Waving Microsoft Flag */}
    <path d="M52 24 Q80 12 108 21 L103 58 Q75 49 47 61 Z" fill="#F25022" stroke="#000000" strokeWidth="2.5" />
    <path d="M112 22 Q140 31 166 18 L161 55 Q135 68 107 59 Z" fill="#7FBA00" stroke="#000000" strokeWidth="2.5" />
    <path d="M46 65 Q74 53 102 62 L97 99 Q69 90 42 102 Z" fill="#00A4EF" stroke="#000000" strokeWidth="2.5" />
    <path d="M106 63 Q134 72 160 59 L155 96 Q129 109 101 100 Z" fill="#FFB900" stroke="#000000" strokeWidth="2.5" />
    {/* Subtle glossy specular crest */}
    <path d="M56 30 Q80 20 103 27" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.38" fill="none" />
    <path d="M114 29 Q138 36 160 25" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.35" fill="none" />
  </svg>
);

const AwardMedallionSVG: React.FC = () => (
  <svg width="42" height="36" viewBox="0 0 42 36" aria-hidden="true" className="shrink-0">
    <polygon points="4,30 16,5 28,30" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.5" />
    <polygon points="14,30 22,12 30,30" fill="#3B82F6" opacity="0.7" />
    <circle cx="30" cy="12" r="6" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
    <text x="16" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="bold" fontFamily="monospace">AW</text>
  </svg>
);

const EnergyStarLogoSVG: React.FC = () => (
  <svg width="168" height="92" viewBox="0 0 168 92" aria-hidden="true" className="shrink-0">
    {/* Iconic Yellow & Green EPA Pollution Preventer / Energy Star Award BIOS Emblem */}
    <rect x="2" y="2" width="164" height="88" rx="4" fill="#000000" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.45" />
    {/* Radiant Yellow Energy Starburst */}
    <polygon
      points="84,8 91,28 114,22 98,38 116,52 93,48 84,68 75,48 52,52 70,38 54,22 77,28"
      fill="#FACC15"
    />
    <polygon
      points="84,15 89,30 104,26 93,38 104,48 89,45 84,60 79,45 64,48 75,38 64,26 79,30"
      fill="#FEF08A"
    />
    {/* Iconic Curved Green Horizon Arc */}
    <path
      d="M16 58 Q84 22 152 58 L152 68 Q84 36 16 68 Z"
      fill="#22C55E"
    />
    <path
      d="M24 62 Q84 30 144 62"
      fill="none"
      stroke="#86EFAC"
      strokeWidth="2"
    />
    <text
      x="84"
      y="49"
      textAnchor="middle"
      fill="#000000"
      fontSize="11.5"
      fontWeight="900"
      fontFamily="Arial, sans-serif"
      letterSpacing="0.8"
    >
      energy
    </text>
    <text
      x="84"
      y="77"
      textAnchor="middle"
      fill="#FACC15"
      fontSize="8.5"
      fontWeight="700"
      fontFamily="Arial, sans-serif"
      letterSpacing="0.9"
    >
      EPA POLLUTION PREVENTER
    </text>
    <text
      x="84"
      y="86"
      textAnchor="middle"
      fill="#22C55E"
      fontSize="6.5"
      fontWeight="700"
      fontFamily="monospace"
      letterSpacing="1.2"
    >
      ENERGY STAR
    </text>
  </svg>
);

const Win9xCloudsBackdropSVG: React.FC<{ is98: boolean }> = ({ is98 }) => (
  <svg
    viewBox="0 0 1200 760"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={is98 ? 'boot-sky-98' : 'boot-sky-95'} x1="0" y1="0" x2="0" y2="1">
        {is98 ? (
          <>
            <stop offset="0%" stopColor="#1458A8" />
            <stop offset="46%" stopColor="#4F9CE3" />
            <stop offset="76%" stopColor="#B6DCF8" />
            <stop offset="100%" stopColor="#FFE8B5" />
          </>
        ) : (
          <>
            <stop offset="0%" stopColor="#1D66BA" />
            <stop offset="52%" stopColor="#5CA6E8" />
            <stop offset="86%" stopColor="#B8E0FA" />
            <stop offset="100%" stopColor="#E6F4FE" />
          </>
        )}
      </linearGradient>
      <radialGradient id={is98 ? 'boot-sun-98' : 'boot-sun-95'} cx="72%" cy="68%" r="48%">
        <stop offset="0%" stopColor={is98 ? '#FFF3C4' : '#FFFFFF'} stopOpacity={is98 ? '0.78' : '0.52'} />
        <stop offset="55%" stopColor={is98 ? '#FDE68A' : '#BAE6FD'} stopOpacity="0.22" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="boot-cloud-lit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="72%" stopColor={is98 ? '#FEF3C7' : '#E0F2FE'} stopOpacity="0.82" />
        <stop offset="100%" stopColor={is98 ? '#CBD5E1' : '#93C5FD'} stopOpacity="0.46" />
      </linearGradient>
    </defs>
    <rect width="1200" height="760" fill={`url(#${is98 ? 'boot-sky-98' : 'boot-sky-95'})`} />
    <rect width="1200" height="760" fill={`url(#${is98 ? 'boot-sun-98' : 'boot-sun-95'})`} />
    {/* Back distant volumetric cloud bank */}
    <path d="M-40 420 Q80 300 220 345 Q330 250 510 315 Q680 230 860 315 Q1020 265 1240 350 L1240 760 L-40 760 Z" fill="url(#boot-cloud-lit)" opacity="0.48" />
    {/* Upper billowing cumulus left */}
    <g fill="url(#boot-cloud-lit)" opacity="0.9">
      <ellipse cx="185" cy="180" rx="135" ry="52" />
      <ellipse cx="265" cy="148" rx="95" ry="48" />
      <ellipse cx="120" cy="198" rx="88" ry="38" />
      <ellipse cx="320" cy="190" rx="98" ry="38" />
    </g>
    {/* Upper billowing cumulus right */}
    <g fill="url(#boot-cloud-lit)" opacity="0.88">
      <ellipse cx="980" cy="160" rx="150" ry="54" />
      <ellipse cx="890" cy="138" rx="90" ry="42" />
      <ellipse cx="1065" cy="182" rx="115" ry="44" />
      <ellipse cx="825" cy="175" rx="75" ry="32" />
    </g>
    {/* Rich lower sunlit horizon cloud shelf */}
    <path d="M-60 560 Q110 430 280 485 Q420 390 610 460 Q790 385 960 465 Q1110 410 1260 500 L1260 760 L-60 760 Z" fill="url(#boot-cloud-lit)" opacity="0.85" />
    <path d="M-40 645 Q170 555 390 600 Q620 515 860 590 Q1050 535 1240 615 L1240 760 L-40 760 Z" fill="#FFFFFF" opacity="0.62" />
  </svg>
);

function renderLogonBeat(era: EraId): React.ReactNode {
  if (era === 'xp') {
    return (
      <div
        className="ebs-fade-in w-full h-full flex flex-col justify-between text-white"
        style={{ background: 'linear-gradient(180deg, #0A246A 0%, #5A7EDC 18%, #5A7EDC 82%, #0A246A 100%)' }}
      >
        <div className="h-14 border-b border-white/25 bg-[#082B78]/70" />
        <div className="flex items-center justify-center gap-4">
          <ClassicFlagSVG size={48} />
          <div className="text-4xl italic font-bold tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
            welcome
          </div>
        </div>
        <div className="h-14 border-t border-white/25 bg-[#082B78]/70" />
      </div>
    );
  }

  if (era === 'vista' || era === '7') {
    return (
      <div
        className="ebs-fade-in w-full h-full flex flex-col items-center justify-center gap-4 text-white"
        style={{
          background:
            era === 'vista'
              ? 'radial-gradient(circle at 50% 45%, #165B63 0%, #092B3A 60%, #041320 100%)'
              : 'radial-gradient(circle at 50% 45%, #38BDF8 0%, #1565C0 52%, #0A2E63 100%)',
        }}
      >
        <div className="px-8 py-4 rounded-2xl bg-white/10 border border-white/25 backdrop-blur-md shadow-2xl flex items-center gap-3">
          <OrbitDotsSpinner size={24} dotCount={6} />
          <span className="text-2xl font-light tracking-wide">Welcome</span>
        </div>
      </div>
    );
  }

  if (era === '8' || era === '10' || era === '11') {
    const sys = getSystemSettings();
    const bg =
      era === '8'
        ? sys.win8Accent || '#0072C6'
        : era === '10'
          ? sys.win10Accent || '#0078D7'
          : 'radial-gradient(circle at 50% 45%, #162447 0%, #070B16 70%, #02040A 100%)';
    return (
      <div
        className="ebs-fade-in w-full h-full flex flex-col items-center justify-center gap-5 text-white"
        style={{ background: bg, fontFamily: '"Segoe UI Variable", "Segoe UI", sans-serif' }}
      >
        {era === '11' ? <Win11ProgressRing size={34} /> : <Win810OrbitRing size={34} />}
        <div className="text-2xl font-light tracking-wide text-white/95">Welcome</div>
      </div>
    );
  }

  return null;
}

const WinVistaGlassOrbSVG: React.FC<{ size?: number }> = ({ size = 116 }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <radialGradient id="vista-orb-shell" cx="50%" cy="46%" r="50%">
        <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.45" />
        <stop offset="48%" stopColor="#0D9488" stopOpacity="0.58" />
        <stop offset="82%" stopColor="#0E4A5C" stopOpacity="0.92" />
        <stop offset="100%" stopColor="#021821" stopOpacity="0.98" />
      </radialGradient>
      <radialGradient id="vista-orb-inner-glow" cx="50%" cy="54%" r="40%">
        <stop offset="0%" stopColor="#99F6E4" stopOpacity="0.65" />
        <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="vista-orb-gloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
        <stop offset="55%" stopColor="#E0F2FE" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="vista-flag-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    {/* Outer glass rim & ambient body */}
    <circle cx="60" cy="60" r="54" fill="url(#vista-orb-shell)" stroke="#A7F3D0" strokeWidth="1.6" strokeOpacity="0.7" />
    <circle cx="60" cy="60" r="49" fill="url(#vista-orb-inner-glow)" />
    {/* Bottom turquoise refraction pool */}
    <ellipse cx="60" cy="91" rx="30" ry="12" fill="#2DD4BF" opacity="0.34" />
    {/* Radiant 4-color waving Windows flag */}
    <g filter="url(#vista-flag-glow)" transform="translate(28 30) scale(1.0)">
      <path d="M10 15 Q21 9 32 14 L30 29 Q19 24 8 29 Z" fill="#F25022" />
      <path d="M35 14 Q46 19 56 13 L54 28 Q44 34 33 29 Z" fill="#7FBA00" />
      <path d="M8 32 Q19 27 30 32 L28 47 Q17 42 6 47 Z" fill="#00A4EF" />
      <path d="M33 32 Q44 37 54 31 L52 46 Q42 52 31 47 Z" fill="#FFB900" />
    </g>
    {/* Crisp top crescent specular highlight */}
    <ellipse cx="60" cy="31" rx="34" ry="18" fill="url(#vista-orb-gloss)" />
    <circle cx="60" cy="60" r="54" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.45" />
  </svg>
);

const Win7BootCanvas: React.FC<{ fast?: boolean }> = ({ fast = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const logicalW = 300;
    const logicalH = 240;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    ctx.scale(dpr, dpr);

    const cx = logicalW / 2;
    const cy = logicalH / 2;
    const scaleT = fast ? 0.42 : 1;
    const phaseAEnd = 1150 * scaleT;
    const phaseBEnd = 1550 * scaleT;

    const orbs = [
      { color: '#F25022', glow: 'rgba(242,80,34,', angle0: -Math.PI * 0.85, dx: -16, dy: -16 },
      { color: '#7FBA00', glow: 'rgba(127,186,0,', angle0: -Math.PI * 0.15, dx: 16, dy: -16 },
      { color: '#FFB900', glow: 'rgba(255,185,0,', angle0: Math.PI * 0.15, dx: 16, dy: 16 },
      { color: '#00A4EF', glow: 'rgba(0,164,239,', angle0: Math.PI * 0.85, dx: -16, dy: 16 },
    ];

    const start = performance.now();
    let raf = 0;

    const drawFlagPane = (
      x0: number,
      y0: number,
      w: number,
      h: number,
      wave: number,
      color: string,
      alpha: number,
      flip: boolean,
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.28, color);
      g.addColorStop(1, color);
      ctx.fillStyle = g;
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      const s = flip ? -wave : wave;
      ctx.moveTo(x0, y0 + s * 0.4);
      ctx.quadraticCurveTo(x0 + w * 0.5, y0 - s, x0 + w, y0 + s * 0.35);
      ctx.lineTo(x0 + w - 2, y0 + h + s * 0.35);
      ctx.quadraticCurveTo(x0 + w * 0.5, y0 + h - s, x0 - 2, y0 + h + s * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, logicalW, logicalH);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, logicalW, logicalH);

      if (t < phaseAEnd) {
        const p = Math.min(1, t / phaseAEnd);
        const eased = 1 - Math.pow(1 - p, 2.2);
        const radius = (1 - eased) * 84 + 14;
        const spin = eased * Math.PI * 2.15;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const orb of orbs) {
          // Luminous spiral light trail
          for (let k = 8; k >= 1; k--) {
            const trailP = Math.max(0, p - k * 0.045);
            const te = 1 - Math.pow(1 - trailP, 2.2);
            const tr = (1 - te) * 84 + 14;
            const ta = orb.angle0 + te * Math.PI * 2.15;
            const tx = cx + Math.cos(ta) * tr;
            const ty = cy + Math.sin(ta) * tr * 0.86;
            const rad = 11 - k * 0.85;
            const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, rad * 2.2);
            tg.addColorStop(0, `${orb.glow}${(0.42 * (1 - k / 9) * p).toFixed(3)})`);
            tg.addColorStop(1, `${orb.glow}0)`);
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.arc(tx, ty, rad * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          const angle = orb.angle0 + spin;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius * 0.86;
          const og = ctx.createRadialGradient(x, y, 0, x, y, 26);
          og.addColorStop(0, 'rgba(255,255,255,0.95)');
          og.addColorStop(0.28, `${orb.glow}0.92)`);
          og.addColorStop(1, `${orb.glow}0)`);
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(x, y, 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        const bProg = Math.min(1, (t - phaseAEnd) / Math.max(1, phaseBEnd - phaseAEnd));
        const flagAlpha = t < phaseBEnd ? bProg * 0.92 : 1;
        const breathe = 0.96 + 0.04 * Math.sin((t - phaseBEnd) * 0.0055);
        const wave = 5.5 + Math.sin(t * 0.004) * 1.4;

        // Soft ambient radial backlight behind flag
        const bgGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 92 * breathe);
        bgGlow.addColorStop(0, `rgba(224,242,254,${(0.32 * flagAlpha).toFixed(3)})`);
        bgGlow.addColorStop(0.45, `rgba(56,189,248,${(0.18 * flagAlpha).toFixed(3)})`);
        bgGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bgGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, 92 * breathe, 0, Math.PI * 2);
        ctx.fill();

        // Draw 4 glossy breathing Windows 7 flag panes
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(breathe, breathe);
        ctx.translate(-cx, -cy);
        const pw = 34;
        const ph = 30;
        const gap = 5;
        drawFlagPane(cx - pw - gap * 0.5, cy - ph - gap * 0.5, pw, ph, wave, '#F25022', flagAlpha, false);
        drawFlagPane(cx + gap * 0.5, cy - ph - gap * 0.5 + 1.5, pw, ph, wave, '#7FBA00', flagAlpha, true);
        drawFlagPane(cx - pw - gap * 0.5 - 2, cy + gap * 0.5, pw, ph, wave, '#00A4EF', flagAlpha, false);
        drawFlagPane(cx + gap * 0.5 - 2, cy + gap * 0.5 + 1.5, pw, ph, wave, '#FFB900', flagAlpha, true);
        ctx.restore();

        // Converging white-cyan starburst flare during Phase B
        if (t < phaseBEnd) {
          const flareAlpha = Math.sin(bProg * Math.PI) * 0.92;
          const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 68 * (0.65 + bProg * 0.5));
          fg.addColorStop(0, `rgba(255,255,255,${flareAlpha.toFixed(3)})`);
          fg.addColorStop(0.35, `rgba(186,230,253,${(flareAlpha * 0.65).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(cx, cy, 68 * (0.65 + bProg * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [fast]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="win7-boot-canvas"
      style={{ width: 300, height: 240 }}
      className="block"
    />
  );
};

const XP_F8_OPTIONS = [
  { id: 'safe', label: 'Safe Mode' },
  { id: 'safe-net', label: 'Safe Mode with Networking' },
  { id: 'last-good', label: 'Last Known Good Configuration (your most recent settings that worked)' },
  { id: 'normal', label: 'Start Windows Normally' },
] as const;

export const EraBootScreen: React.FC<{
  win9xEdition?: '95' | '98';
  win8Edition?: '8' | '8.1';
}> = ({ win9xEdition = '98', win8Edition = '8.1' }) => {
  const booting = useSystem((s) => s.booting);
  const finishBoot = useSystem((s) => s.finishBoot);
  const biosBootSpeed = useRealismStore((s) => s.biosBootSpeed);
  const setBiosOpen = useRealismStore((s) => s.setBiosOpen);
  const recordVisitedEra = useRealismStore((s) => s.recordVisitedEra);

  const [elapsed, setElapsed] = useState(0);
  const [xpF8MenuOpen, setXpF8MenuOpen] = useState(false);
  const [xpF8Index, setXpF8Index] = useState(0);
  const [winReOpen, setWinReOpen] = useState(false);
  const [winReSub, setWinReSub] = useState<'root' | 'troubleshoot'>('root');
  const [standaloneWinRe, setStandaloneWinRe] = useState<EraId | null>(null);
  const completedRef = useRef(false);
  const audioFiredRef = useRef<{ beep: boolean; io: boolean }>({ beep: false, io: false });
  const resumeStartRef = useRef<number | null>(null);

  useEffect(() => {
    const onOpenWinRe = () => {
      const curEra = useSystem.getState().era;
      setWinReSub('root');
      if (useSystem.getState().booting) {
        setWinReOpen(true);
      } else {
        setStandaloneWinRe(curEra === '8' || curEra === '10' || curEra === '11' ? curEra : '11');
      }
    };
    window.addEventListener('wes:open-winre', onOpenWinRe);
    return () => window.removeEventListener('wes:open-winre', onOpenWinRe);
  }, []);

  const isFast = biosBootSpeed === 'Fast';
  const isEarlyTwoStage = booting === '1.0' || booting === '3.1' || booting === '95';
  const totalMs = isEarlyTwoStage
    ? isFast ? 1200 : 3200
    : booting === 'xp'
      ? isFast ? 1250 : 3000
      : booting === 'vista'
        ? isFast ? 1250 : 2950
        : booting === '7'
          ? isFast ? 1400 : 3200
          : isFast ? 950 : 2200;
  const stage1EndMs = Math.round(totalMs * 0.48);
  const xpPostEndMs = Math.round(totalMs * 0.24);
  const xpLogonStartMs = Math.round(totalMs * 0.816);
  const vistaStage1EndMs = Math.round(totalMs * 0.457);
  const vistaLogonStartMs = Math.round(totalMs * 0.83);
  const win7LogonStartMs = Math.round(totalMs * 0.828);
  const logonStartMs =
    booting === 'xp'
      ? xpLogonStartMs
      : booting === 'vista'
        ? vistaLogonStartMs
        : booting === '7'
          ? win7LogonStartMs
          : Math.round(totalMs * LOGON_RATIO);

  const completeBoot = useCallback(
    (targetEra: EraId) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setXpF8MenuOpen(false);
      setWinReOpen(false);
      setWinReSub('root');
      setStandaloneWinRe(null);
      finishBoot();
      recordVisitedEra(targetEra);
      try {
        soundEngine.syncVolume();
        soundEngine.playStartupChime(targetEra === '95' ? win9xEdition : targetEra);
      } catch {
        /* audio unavailable */
      }
    },
    [finishBoot, recordVisitedEra, win9xEdition],
  );

  const applyXpF8Choice = useCallback(
    (idx: number) => {
      const opt = XP_F8_OPTIONS[idx] ?? XP_F8_OPTIONS[3];
      if (opt.id === 'safe' || opt.id === 'safe-net') {
        window.dispatchEvent(new CustomEvent('wes:xp-safe-mode', { detail: true }));
        completeBoot('xp');
      } else {
        window.dispatchEvent(new CustomEvent('wes:xp-safe-mode', { detail: false }));
        resumeStartRef.current = xpPostEndMs + 20;
        setElapsed(xpPostEndMs + 20);
        setXpF8MenuOpen(false);
      }
    },
    [completeBoot, xpPostEndMs],
  );

  useEffect(() => {
    if (!booting) {
      completedRef.current = false;
      audioFiredRef.current = { beep: false, io: false };
      resumeStartRef.current = null;
      setXpF8MenuOpen(false);
      setXpF8Index(0);
      setWinReOpen(false);
      setWinReSub('root');
      setElapsed(0);
      return;
    }

    if (winReOpen) {
      const onWinReKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (winReSub === 'troubleshoot') setWinReSub('root');
          else completeBoot(booting);
        }
      };
      window.addEventListener('keydown', onWinReKey, true);
      return () => window.removeEventListener('keydown', onWinReKey, true);
    }

    if (xpF8MenuOpen) {
      const onMenuKey = (e: KeyboardEvent) => {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setXpF8Index((i) => (i - 1 + XP_F8_OPTIONS.length) % XP_F8_OPTIONS.length);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setXpF8Index((i) => (i + 1) % XP_F8_OPTIONS.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          applyXpF8Choice(xpF8Index);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          applyXpF8Choice(3);
        }
      };
      window.addEventListener('keydown', onMenuKey, true);
      return () => window.removeEventListener('keydown', onMenuKey, true);
    }

    const baseOffset = resumeStartRef.current ?? 0;
    resumeStartRef.current = null;
    completedRef.current = false;
    if (baseOffset === 0) {
      audioFiredRef.current = { beep: false, io: false };
      setElapsed(0);
      if (booting === '1.0' || booting === '3.1' || booting === '95') {
        audioFiredRef.current.beep = true;
        playPostBeep();
      } else if (booting === 'xp') {
        audioFiredRef.current.beep = true;
        playPostBeep();
      }
    }

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const ms = baseOffset + (now - start);
      setElapsed(ms);
      if (
        !audioFiredRef.current.io &&
        ms >= Math.min(480, stage1EndMs * 0.4)
      ) {
        if (booting === '1.0') {
          audioFiredRef.current.io = true;
          playFloppySeek();
        } else if (booting === '3.1' || booting === '95') {
          audioFiredRef.current.io = true;
          playHddTick();
        }
      }
      if (ms >= totalMs) {
        completeBoot(booting);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);

    const onKey = (e: KeyboardEvent) => {
      if (booting === 'xp' && e.key === 'F8') {
        e.preventDefault();
        e.stopPropagation();
        setXpF8Index(0);
        setXpF8MenuOpen(true);
        return;
      }
      if ((booting === '8' || booting === '10' || booting === '11') && e.key === 'F11') {
        e.preventDefault();
        e.stopPropagation();
        setWinReSub('root');
        setWinReOpen(true);
        return;
      }
      if (e.key === 'Delete' || e.key === 'F2') {
        e.preventDefault();
        e.stopPropagation();
        completedRef.current = true;
        finishBoot();
        setBiosOpen(true);
        return;
      }
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        completeBoot(booting);
      }
    };
    window.addEventListener('keydown', onKey, true);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [booting, xpF8MenuOpen, xpF8Index, winReOpen, winReSub, applyXpF8Choice, completeBoot, totalMs, stage1EndMs, finishBoot, setBiosOpen]);

  const activeWinReEra: EraId | null =
    winReOpen && booting ? booting : standaloneWinRe;

  if (activeWinReEra) {
    const closeWinRe = () => {
      setWinReOpen(false);
      setWinReSub('root');
      setStandaloneWinRe(null);
      if (booting) {
        completedRef.current = true;
        finishBoot();
      }
    };
    return (
      <div
        data-testid="winre-screen"
        className="fixed inset-0 text-white flex flex-col justify-center items-start px-8 sm:px-20 select-none overflow-y-auto"
        style={{
          zIndex: Z_LAYERS.boot + 2,
          background: '#0078D7',
          fontFamily: '"Segoe UI Light", "Segoe UI", sans-serif',
        }}
      >
        <style>{BOOT_CSS}</style>
        <div className="w-full max-w-2xl space-y-8 py-10">
          {winReSub === 'troubleshoot' && (
            <button
              type="button"
              data-testid="winre-back-btn"
              onClick={() => setWinReSub('root')}
              className="inline-flex items-center gap-2 text-sm text-white/90 hover:text-white border border-white/40 hover:bg-white/15 px-3 py-1 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 3L5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Back</span>
            </button>
          )}
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-light tracking-tight">
              {winReSub === 'root' ? 'Choose an option' : 'Troubleshoot · Advanced options'}
            </h1>
            <div className="text-xs text-white/75">
              Windows Recovery Environment (WinRE) · {activeWinReEra === '8' ? `Windows ${win8Edition}` : `Windows ${activeWinReEra}`}
            </div>
          </div>

          {winReSub === 'root' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                data-testid="winre-continue-btn"
                onClick={() => {
                  if (booting) {
                    completeBoot(booting);
                  } else {
                    closeWinRe();
                  }
                }}
                className="p-5 bg-white/10 hover:bg-white/20 border border-white/25 text-left flex flex-col gap-3 cursor-pointer transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div>
                  <div className="text-base font-normal">Continue</div>
                  <div className="text-[11px] text-white/80 mt-0.5">Exit and continue to Windows</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="winre-troubleshoot-btn"
                onClick={() => setWinReSub('troubleshoot')}
                className="p-5 bg-white/10 hover:bg-white/20 border border-white/25 text-left flex flex-col gap-3 cursor-pointer transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z" strokeLinejoin="round" />
                </svg>
                <div>
                  <div className="text-base font-normal">Troubleshoot</div>
                  <div className="text-[11px] text-white/80 mt-0.5">Reset your PC or see advanced options</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="winre-poweroff-btn"
                onClick={() => {
                  closeWinRe();
                  useSystem.setState({ shutDownOpen: true });
                }}
                className="p-5 bg-white/10 hover:bg-white/20 border border-white/25 text-left flex flex-col gap-3 cursor-pointer transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 3v9M6.4 6.8a8 8 0 1 0 11.2 0" strokeLinecap="round" />
                </svg>
                <div>
                  <div className="text-base font-normal">Turn off your PC</div>
                  <div className="text-[11px] text-white/80 mt-0.5">Shut down safely</div>
                </div>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                data-testid="winre-cmd-btn"
                onClick={() => {
                  closeWinRe();
                  useWindowManager.getState().open('terminal');
                }}
                className="p-5 bg-white/10 hover:bg-white/20 border border-white/25 text-left flex flex-col gap-3 cursor-pointer transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="1.5" />
                  <path d="M7 9l3 3-3 3M12 15h5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div>
                  <div className="text-base font-normal">Command Prompt</div>
                  <div className="text-[11px] text-white/80 mt-0.5">Use Command Prompt for advanced troubleshooting</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="winre-uefi-btn"
                onClick={() => {
                  closeWinRe();
                  setBiosOpen(true);
                }}
                className="p-5 bg-white/10 hover:bg-white/20 border border-white/25 text-left flex flex-col gap-3 cursor-pointer transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="5" y="5" width="14" height="14" rx="1.5" />
                  <rect x="9" y="9" width="6" height="6" />
                  <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" strokeLinecap="round" />
                </svg>
                <div>
                  <div className="text-base font-normal">UEFI Firmware Settings</div>
                  <div className="text-[11px] text-white/80 mt-0.5">Change settings in your PC&apos;s BIOS/UEFI</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="winre-restore-btn"
                onClick={() => {
                  closeWinRe();
                  useWindowManager.getState().open('controlpanel', { initialSection: 'system' }, { w: 860, h: 580 });
                }}
                className="p-5 bg-white/10 hover:bg-white/20 border border-white/25 text-left flex flex-col gap-3 cursor-pointer transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3 3v5h5M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div>
                  <div className="text-base font-normal">System Restore</div>
                  <div className="text-[11px] text-white/80 mt-0.5">Use a restore point recorded on your PC</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!booting) return null;

  const isLogonBeat =
    elapsed >= logonStartMs &&
    (booting === 'xp' || booting === 'vista' || booting === '7' || booting === '8' || booting === '10' || booting === '11');

  return (
    <div
      data-testid="boot-transition"
      onClick={() => {
        if (!xpF8MenuOpen) completeBoot(booting);
      }}
      className="fixed inset-0 select-none cursor-pointer overflow-hidden"
      style={{ zIndex: Z_LAYERS.boot }}
    >
      <style>{BOOT_CSS}</style>

      {isLogonBeat ? (
        renderLogonBeat(booting)
      ) : booting === '1.0' ? (
        elapsed < stage1EndMs ? (
          <div
            data-testid="boot-stage-win1-post"
            className="w-full h-full bg-black text-neutral-200 font-mono text-xs sm:text-sm p-6 sm:p-10 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="text-white font-bold">Phoenix 8088 ROM BIOS Version 2.52</div>
              <div className="text-neutral-400">Copyright (C) 1984-1985 Phoenix Software Associates Ltd.</div>
              <div className="pt-2 tabular-nums">
                {(() => {
                  const pct = Math.min(1, elapsed / (stage1EndMs * 0.45));
                  const kb = Math.min(640, Math.round(64 + pct * 576));
                  const pad = String(kb).padStart(3, '0');
                  return `${pad}K Base Memory ${pct >= 1 ? 'OK' : '...'}`;
                })()}
              </div>
              {elapsed > stage1EndMs * 0.35 && <div>Floppy Drive A: 360KB 5.25&quot; — Seek OK</div>}
              {elapsed > stage1EndMs * 0.5 && <div className="pt-2 text-emerald-300">Starting MS-DOS...</div>}
              {elapsed > stage1EndMs * 0.65 && (
                <div className="text-neutral-300 text-xs">
                  <div>CONFIG.SYS: FILES=40 / BUFFERS=20</div>
                  <div>AUTOEXEC.BAT: PROMPT $P$G / PATH C:\DOS</div>
                </div>
              )}
              {elapsed > stage1EndMs * 0.8 && (
                <div className="pt-2 text-white">
                  C:\&gt;WIN <span className="inline-block w-2.5 h-4 bg-neutral-200 align-middle ebs-blink" />
                </div>
              )}
            </div>
            <div className="text-xs text-neutral-500">MS-DOS Version 3.10 — IBM PC/XT Compatible</div>
          </div>
        ) : (
          <div
            data-testid="boot-stage-win1-splash"
            className="ebs-fade-in w-full h-full flex flex-col items-center justify-center font-mono text-white"
            style={{
              backgroundColor: '#0000AA',
              backgroundImage:
                'linear-gradient(rgba(85,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(85,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          >
            <div className="flex flex-col items-center gap-4 px-8 py-7 border-4 border-[#55FFFF] bg-[#0000AA] shadow-[10px_10px_0_#000000]">
              <Win1Logo1985SVG size={84} />
              <div className="text-center space-y-1">
                <div className="text-sm tracking-[0.28em] uppercase text-[#55FFFF] font-bold">Microsoft</div>
                <div className="text-4xl font-bold tracking-tight text-white">Windows</div>
                <div className="text-base font-bold text-[#FFFF55]">Version 1.01</div>
                <div className="pt-2 text-[11px] text-white/80">(C) Copyright Microsoft Corp. 1985</div>
              </div>
            </div>
          </div>
        )
      ) : booting === '3.1' ? (
        elapsed < stage1EndMs ? (
          <div
            data-testid="boot-stage-win31-post"
            className="w-full h-full bg-black text-neutral-200 font-mono text-xs sm:text-sm p-6 sm:p-10 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="text-white font-bold">AMI / Phoenix 80486DX-33MHz ROM BIOS (1992)</div>
              <div className="tabular-nums">
                {(() => {
                  const pct = Math.min(1, elapsed / (stage1EndMs * 0.45));
                  const kb = Math.min(4096, Math.round(640 + pct * 3456));
                  return `${String(kb).padStart(4, '0')}KB Extended Memory ${pct >= 1 ? 'OK' : '...'}`;
                })()}
              </div>
              {elapsed > stage1EndMs * 0.4 && (
                <div className="pt-2 text-neutral-300">HIMEM.SYS is testing extended memory... done.</div>
              )}
              {elapsed > stage1EndMs * 0.56 && <div className="text-neutral-300">EMM386.EXE Active — Upper Memory Ready</div>}
              {elapsed > stage1EndMs * 0.7 && <div className="text-neutral-300">SMARTDRV.EXE Disk Cache Installed (1024KB)</div>}
              {elapsed > stage1EndMs * 0.82 && (
                <div className="pt-2 text-emerald-300">
                  C:\&gt;WIN <span className="inline-block w-2.5 h-4 bg-neutral-200 align-middle ebs-blink" />
                </div>
              )}
            </div>
            <div className="text-xs text-neutral-500">MS-DOS Version 5.00 — 386 Enhanced Mode</div>
          </div>
        ) : (
          <div
            data-testid="boot-stage-win31-splash"
            className="ebs-fade-in w-full h-full flex flex-col items-center justify-center"
            style={{ background: 'linear-gradient(180deg, #008080 0%, #006666 100%)' }}
          >
            <div className="bg-[#C0C0C0] text-black border-t-4 border-l-4 border-white border-r-4 border-b-4 border-r-[#404040] border-b-[#404040] px-10 py-8 shadow-[10px_10px_0_rgba(0,0,0,0.45)] flex flex-col items-center gap-4">
              <WavingPixelTrailFlagSVG size={136} edition="3.1" />
              <div className="text-center" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
                <div className="text-sm font-bold tracking-wider text-neutral-700">Microsoft</div>
                <div className="text-4xl font-bold tracking-tight text-black leading-none mt-0.5">
                  Windows <span className="text-2xl text-[#000080]">3.1</span>
                </div>
                <div className="text-[11px] font-sans text-neutral-700 mt-2">
                  Version 3.10 — Copyright (C) 1985-1992 Microsoft Corp.
                </div>
              </div>
            </div>
          </div>
        )
      ) : booting === '95' ? (
        elapsed < stage1EndMs ? (
          <div
            data-testid="boot-stage-win9x-post"
            className="w-full h-full bg-black text-[#D4D4D4] font-mono text-[11px] sm:text-[13px] p-5 sm:p-8 flex flex-col justify-between overflow-hidden"
          >
            <div className="space-y-2">
              {/* Award Modular BIOS Header with Top-Left Medallion + Iconic Top-Right EPA Energy Star */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AwardMedallionSVG />
                  <div className="leading-snug">
                    <div className="text-white font-bold">Award Modular BIOS v4.51PG, An Energy Star Ally</div>
                    <div className="text-neutral-400">
                      Copyright (C) {win9xEdition === '98' ? '1984-1999' : '1984-1995'}, Award Software, Inc.
                    </div>
                  </div>
                </div>
                <EnergyStarLogoSVG />
              </div>

              <div className="pt-2 space-y-1">
                <div className="text-white">
                  {win9xEdition === '98'
                    ? 'Intel Pentium II-S Processor 400MHz'
                    : 'Intel Pentium-S Processor 133MHz'}
                </div>
                <div className="tabular-nums text-white font-bold">
                  {(() => {
                    const target = win9xEdition === '98' ? 65536 : 16384;
                    const pct = Math.min(1, elapsed / (stage1EndMs * 0.48));
                    const cur = Math.min(target, Math.round(pct * target));
                    return `Memory Test : ${String(cur).padStart(5, '0')}K ${pct >= 1 ? 'OK' : ''}`;
                  })()}
                </div>
              </div>

              {elapsed > stage1EndMs * 0.35 && (
                <div className="pt-2 space-y-0.5 text-neutral-300">
                  <div>
                    Detecting IDE Primary Master   ...{' '}
                    <span className="text-white">
                      {win9xEdition === '98' ? 'MAXTOR 90640D4 6.4GB' : 'QUANTUM FIREBALL 1.2GB'}
                    </span>
                  </div>
                  <div>Detecting IDE Primary Slave    ... None</div>
                  <div>
                    Detecting IDE Secondary Master ...{' '}
                    <span className="text-white">ATAPI CD-ROM 24X</span>
                  </div>
                </div>
              )}

              {elapsed > stage1EndMs * 0.62 && (
                <div className="pt-2 border-t border-white/20 text-[10.5px] sm:text-[11.5px] text-neutral-300 grid grid-cols-[120px_1fr_80px] gap-x-3 max-w-xl">
                  <span className="text-white font-bold">Bus/Device</span>
                  <span className="text-white font-bold">Device Class</span>
                  <span className="text-white font-bold">IRQ</span>
                  <span>00/07/01</span>
                  <span>IDE Controller (Bus Master)</span>
                  <span>14/15</span>
                  <span>00/11/00</span>
                  <span>{win9xEdition === '98' ? '3dfx Voodoo3 3000 AGP' : 'S3 Trio64V+ PCI'}</span>
                  <span>11</span>
                </div>
              )}

              {elapsed > stage1EndMs * 0.8 && (
                <div className="pt-3 text-emerald-300 font-bold">
                  Starting Windows {win9xEdition === '98' ? '98' : '95'}...
                </div>
              )}
            </div>
            <div className="text-[11px] text-neutral-500 pb-8">
              08/14/{win9xEdition === '98' ? '1999' : '1995'}-i440BX-W977-2A69K-00
            </div>
          </div>
        ) : (
          <div
            data-testid="boot-stage-win9x-splash"
            className="ebs-fade-in w-full h-full relative flex flex-col items-center justify-center overflow-hidden pb-8"
            style={{ fontFamily: '"MS Sans Serif", Tahoma, sans-serif' }}
          >
            <Win9xCloudsBackdropSVG is98={win9xEdition === '98'} />
            <div className="relative z-10 flex flex-col items-center gap-3 text-slate-900">
              <WavingPixelTrailFlagSVG size={148} edition={win9xEdition} />
              <div className="text-center drop-shadow-[0_2px_0_rgba(255,255,255,0.85)]">
                <div className="text-sm font-bold tracking-[0.22em] uppercase text-[#0F2C59]">Microsoft</div>
                <div className="flex items-baseline justify-center gap-1.5">
                  <span className="text-5xl font-black tracking-tight text-black">Windows</span>
                  <span className="text-4xl font-bold text-[#0F2C59]">{win9xEdition}</span>
                </div>
                {win9xEdition === '98' && (
                  <div className="inline-block mt-1 px-3 py-0.5 rounded-sm bg-[#0F2C59] text-white text-xs font-bold tracking-widest uppercase shadow">
                    Second Edition
                  </div>
                )}
                <div className="mt-2.5 text-xs font-bold tracking-wide text-[#0F2C59]">
                  {`Starting Windows ${win9xEdition === '98' ? '98 SE' : '95'}...`}
                </div>
              </div>
            </div>
            {/* Authentic scrolling horizontal cyan-blue-indigo ribbon along very bottom edge */}
            <div
              className="ebs-sweep absolute bottom-0 inset-x-0 h-4 border-t border-white/60"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, #003399 0%, #0284C7 18%, #67E8F9 42%, #E0F2FE 50%, #67E8F9 58%, #1D4ED8 82%, #003399 100%)',
              }}
            />
          </div>
        )
      ) : booting === 'xp' ? (
        xpF8MenuOpen ? (
          <div
            data-testid="xp-f8-menu"
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full bg-black text-[#D4D4D4] font-mono text-xs sm:text-sm p-6 sm:p-12 flex flex-col justify-between cursor-default"
          >
            <div className="max-w-2xl space-y-4">
              <div className="text-white font-bold text-base">Windows Advanced Options Menu</div>
              <div>Please select an option:</div>
              <div className="space-y-1 pt-2">
                {XP_F8_OPTIONS.map((opt, idx) => {
                  const active = xpF8Index === idx;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`xp-f8-option-${opt.id}`}
                      onMouseEnter={() => setXpF8Index(idx)}
                      onClick={() => applyXpF8Choice(idx)}
                      className={`w-full text-left px-3 py-1.5 cursor-pointer block ${
                        active ? 'bg-[#D4D4D4] text-black font-bold' : 'text-[#D4D4D4] hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="pt-4 text-xs text-neutral-400">
                Use the up and down arrow keys (or click) to move the highlight to your choice.
              </div>
            </div>
            <div className="text-xs text-neutral-500">
              For troubleshooting and advanced startup options for Windows XP Professional.
            </div>
          </div>
        ) : elapsed < xpPostEndMs ? (
          <div
            data-testid="boot-stage-xp-post"
            className="w-full h-full bg-black text-[#D4D4D4] font-mono text-xs sm:text-sm p-6 sm:p-10 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="text-white font-bold">Phoenix - AwardBIOS v6.00PG (2001)</div>
              <div>Intel Pentium 4 CPU 2.40GHz</div>
              <div>Memory Test : 524288K OK (DDR333)</div>
              <div className="pt-2 text-neutral-300">
                Primary Master : WDC WD400BB-00CAA1 40.0GB
              </div>
              <div className="text-neutral-300">Secondary Master : LITE-ON LTR-48246S CD-RW</div>
              <div className="pt-3 text-white">ACPI Controller Initialized...</div>
            </div>
            <div className="text-xs text-neutral-400 pb-10">
              Press F8 for Windows Advanced Options Menu (Safe Mode)
            </div>
          </div>
        ) : (
          <div
            data-testid="boot-stage-xp-splash"
            className="ebs-fade-in w-full h-full bg-black text-white flex flex-col justify-between p-6 sm:p-10"
            style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}
          >
            <div className="h-6" />
            <div className="flex flex-col items-center gap-10">
              <div className="flex flex-col items-start gap-2">
                <div className="self-center mb-1">
                  <ClassicFlagSVG size={78} />
                </div>
                <div className="leading-none">
                  <div className="text-sm sm:text-base tracking-wide text-neutral-200 font-normal">
                    Microsoft
                  </div>
                  <div className="flex items-start gap-1.5 mt-0.5">
                    <span className="text-5xl sm:text-6xl font-bold tracking-tight">Windows</span>
                    <span className="text-2xl sm:text-3xl font-bold text-[#FF6A00] mt-1">xp</span>
                  </div>
                  <div className="text-lg sm:text-xl font-normal tracking-wide text-neutral-100 mt-1 text-right">
                    Professional
                  </div>
                </div>
              </div>

              <div className="w-52 h-4 rounded-[3px] border border-neutral-500 p-[2px] overflow-hidden bg-black relative shadow-[inset_0_1px_4px_rgba(255,255,255,0.18)]">
                <div className="ebs-xp-blocks flex gap-1 absolute top-[2px] bottom-[2px] left-0">
                  <span className="w-3.5 h-full rounded-[1px] bg-gradient-to-b from-[#93C5FD] via-[#2563EB] to-[#1E3A8A] shadow-[0_0_6px_#3B82F6]" />
                  <span className="w-3.5 h-full rounded-[1px] bg-gradient-to-b from-[#93C5FD] via-[#2563EB] to-[#1E3A8A] shadow-[0_0_6px_#3B82F6]" />
                  <span className="w-3.5 h-full rounded-[1px] bg-gradient-to-b from-[#93C5FD] via-[#2563EB] to-[#1E3A8A] shadow-[0_0_6px_#3B82F6]" />
                </div>
              </div>
            </div>

            <div className="flex items-end justify-between text-[11px] text-neutral-300 pb-8">
              <span>Copyright © 1985-2001 Microsoft Corporation</span>
              <span className="text-base font-bold italic tracking-tight text-white">Microsoft</span>
            </div>
          </div>
        )
      ) : booting === 'vista' ? (
        elapsed < vistaStage1EndMs ? (
          <div
            data-testid="boot-stage-vista-bar"
            className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-7"
            style={{ fontFamily: '"Segoe UI", Tahoma, sans-serif' }}
          >
            <div className="w-60 h-4 rounded-full border border-neutral-500/80 bg-gradient-to-b from-[#1A1A1A] via-[#050505] to-[#1F2937] p-[2px] overflow-hidden relative shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_16px_rgba(16,185,129,0.18)]">
              <div className="ebs-vista-wave flex gap-1 h-full w-24 items-center">
                <span className="w-3 h-full rounded-full bg-gradient-to-b from-[#BBF7D0] via-[#22C55E] to-[#14532D] opacity-40" />
                <span className="w-4 h-full rounded-full bg-gradient-to-b from-[#ECFDF5] via-[#4ADE80] to-[#15803D] opacity-75 shadow-[0_0_10px_#4ADE80]" />
                <span className="w-6 h-full rounded-full bg-gradient-to-b from-[#FFFFFF] via-[#86EFAC] to-[#16A34A] shadow-[0_0_14px_#4ADE80]" />
                <span className="w-4 h-full rounded-full bg-gradient-to-b from-[#ECFDF5] via-[#4ADE80] to-[#15803D] opacity-75 shadow-[0_0_10px_#4ADE80]" />
                <span className="w-3 h-full rounded-full bg-gradient-to-b from-[#BBF7D0] via-[#22C55E] to-[#14532D] opacity-40" />
              </div>
              <div className="pointer-events-none absolute inset-x-1 top-0 h-[42%] rounded-t-full bg-gradient-to-b from-white/35 to-transparent" />
            </div>
            <div className="text-xs text-neutral-300 tracking-wide">© Microsoft Corporation</div>
          </div>
        ) : (
          <div
            data-testid="boot-stage-vista-orb"
            className="ebs-fade-in ebs-vista-aurora w-full h-full text-white flex flex-col items-center justify-center gap-5"
            style={{
              background: 'radial-gradient(ellipse at 50% 48%, #0F5C52 0%, #09323D 38%, #041320 75%, #02080E 100%)',
              fontFamily: '"Segoe UI", Tahoma, sans-serif',
            }}
          >
            <div className="relative flex items-center justify-center w-36 h-36">
              <div className="ebs-vista-halo absolute inset-0 rounded-full border-2 border-emerald-300/65 shadow-[0_0_32px_rgba(45,212,191,0.55)]" />
              <div className="ebs-pulse relative">
                <WinVistaGlassOrbSVG size={118} />
              </div>
            </div>
            <div className="text-2xl font-light tracking-wide text-teal-50 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
              Windows Vista
            </div>
          </div>
        )
      ) : booting === '7' ? (
        <div
          data-testid="boot-stage-win7-canvas"
          className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-5 relative"
          style={{ fontFamily: '"Segoe UI", Tahoma, sans-serif' }}
        >
          <Win7BootCanvas fast={isFast} />
          <div className="text-2xl font-light tracking-wide text-slate-100 -mt-3">Starting Windows</div>
          <div className="absolute bottom-14 text-xs text-neutral-400 tracking-wide">
            © Microsoft Corporation
          </div>
        </div>
      ) : booting === '8' ? (
        <div
          data-testid="boot-stage-win8-uefi"
          className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-14 relative"
          style={{ fontFamily: '"Segoe UI Light", "Segoe UI", sans-serif' }}
        >
          <PerspectiveFlagSVG color="#00ADEF" size={108} />
          <Win810OrbitRing size={40} />
          <div className="absolute bottom-16 text-[11px] font-mono text-neutral-400 tracking-wide">
            UEFI Secure Boot · Press DEL/F2 for UEFI · Press F11 for WinRE
          </div>
        </div>
      ) : booting === '10' ? (
        <div
          data-testid="boot-stage-win10-uefi"
          className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-14 relative"
          style={{ fontFamily: '"Segoe UI", sans-serif' }}
        >
          <PerspectiveFlagSVG color="#00A4EF" size={104} />
          <Win810OrbitRing size={40} />
          <div className="absolute bottom-16 text-[11px] font-mono text-neutral-400 tracking-wide">
            UEFI · Press DEL/F2 for UEFI · Press F11 for WinRE
          </div>
        </div>
      ) : (
        <div
          data-testid="boot-stage-win11-uefi"
          className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-14 relative"
          style={{ fontFamily: '"Segoe UI Variable", "Segoe UI", sans-serif' }}
        >
          <Win11LogoSVG size={96} />
          <Win11ProgressRing size={38} />
          <div className="absolute bottom-16 text-[11px] font-mono text-neutral-400 tracking-wide">
            TPM 2.0 Verified · Press F11 for WinRE
          </div>
        </div>
      )}

      {(booting === '8' || booting === '10' || booting === '11') && !isLogonBeat && (
        <button
          type="button"
          data-testid="modern-winre-trigger-btn"
          onClick={(e) => {
            e.stopPropagation();
            setWinReSub('root');
            setWinReOpen(true);
          }}
          className="fixed bottom-7 left-1/2 -translate-x-1/2 text-[11px] font-mono text-sky-200 hover:text-white bg-black/75 px-3 py-1 rounded-md border border-sky-400/50 cursor-pointer"
        >
          Press F11 for WinRE Recovery
        </button>
      )}

      {booting === 'xp' && !isLogonBeat && !xpF8MenuOpen && (
        <button
          type="button"
          data-testid="xp-f8-trigger-btn"
          onClick={(e) => {
            e.stopPropagation();
            setXpF8Index(0);
            setXpF8MenuOpen(true);
          }}
          className="fixed bottom-7 left-1/2 -translate-x-1/2 text-[11px] font-mono text-amber-200 hover:text-white bg-black/70 px-3 py-1 rounded-md border border-amber-400/50 cursor-pointer"
        >
          Press F8 for Advanced Boot Options (Safe Mode)
        </button>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          completedRef.current = true;
          finishBoot();
          setBiosOpen(true);
        }}
        className="fixed bottom-7 left-4 text-[11px] font-mono text-white/85 hover:text-[#FFFF55] bg-black/55 px-2.5 py-1 rounded-md border border-white/20 cursor-pointer"
      >
        Press DEL to enter BIOS Setup
      </button>

      <div className="fixed bottom-7 right-4 text-[11px] text-white/75 bg-black/45 px-2.5 py-1 rounded-md backdrop-blur-xs pointer-events-none">
        Click or press Esc to skip
      </div>
    </div>
  );
};
