/**
 * Phase 6A-1B: Floating Exhibition Era Hover Peek Card
 * - Bespoke 44px Era Signature Artwork Strip SVG per generation.
 * - Accurate 95/98 SE & 8.0/8.1 historical year/codename overrides.
 * - Strict 0px sharp Metro corners when active era is `8` (`Win 8 / 8.1`).
 * - Zero Unicode emojis or dingbats.
 */
import React from 'react';
import { ERA_MUSEUM_META } from '../../data/featureRegistry';
import type { EraId } from '../../kernel/types';
import { Z_LAYERS } from '../../kernel/zLayers';
import type { ChronoDockTheme } from '../chronoDockThemes';
import { EraWindowsLogo } from '../EraWindowsLogos';

export interface DockEraPeekCardProps {
  eraId: EraId;
  activeEra: EraId;
  win9xEdition?: '95' | '98';
  win8Edition?: '8' | '8.1';
  anchorCenterX: number;
  anchorBottom: number;
  isFa: boolean;
  theme: ChronoDockTheme;
  onSelect: (id: EraId) => void;
}

const EraSignatureArtwork: React.FC<{
  eraId: EraId;
  win9xEdition: '95' | '98';
  win8Edition: '8' | '8.1';
}> = ({ eraId, win9xEdition, win8Edition }) => {
  switch (eraId) {
    case '1.0':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="296" height="44" fill="#03111A" />
          <g stroke="#00E5FF" strokeOpacity="0.22" strokeWidth="0.7">
            <path d="M0 11h296M0 22h296M0 33h296" />
            <path d="M36 0v44M72 0v44M108 0v44M144 0v44M180 0v44M216 0v44M252 0v44" />
          </g>
          <rect x="172" y="7" width="52" height="30" fill="#052636" stroke="#00E5FF" strokeOpacity="0.75" />
          <rect x="172" y="7" width="52" height="6" fill="#00E5FF" fillOpacity="0.45" />
          <rect x="228" y="7" width="56" height="14" fill="#063042" stroke="#22D3EE" strokeOpacity="0.6" />
          <rect x="228" y="23" width="56" height="14" fill="#041E2B" stroke="#00E5FF" strokeOpacity="0.45" />
          <path d="M16 32h90M16 25h64" stroke="#00E5FF" strokeOpacity="0.35" strokeWidth="1.5" />
        </svg>
      );
    case '3.1':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pk31" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="50%" stopColor="#0F4C5C" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pk31)" />
          <polygon points="150,44 210,0 296,0 296,44" fill="#14B8A6" fillOpacity="0.22" />
          <rect x="184" y="8" width="44" height="28" fill="#C0C0C0" fillOpacity="0.2" stroke="#E2E8F0" strokeOpacity="0.55" />
          <rect x="185" y="9" width="42" height="6" fill="#000080" fillOpacity="0.7" />
          <rect x="235" y="12" width="48" height="24" fill="#C0C0C0" fillOpacity="0.16" stroke="#94A3B8" strokeOpacity="0.55" />
          <rect x="236" y="13" width="46" height="6" fill="#0F766E" fillOpacity="0.8" />
        </svg>
      );
    case '95':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pk9x" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={win9xEdition === '95' ? '#004D4D' : '#001E5F'} />
              <stop offset="55%" stopColor={win9xEdition === '95' ? '#008080' : '#0B4B9A'} />
              <stop offset="100%" stopColor={win9xEdition === '95' ? '#0F2A30' : '#04122B'} />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pk9x)" />
          <rect x="0" y="34" width="296" height="10" fill="#1E293B" fillOpacity="0.72" />
          <rect x="4" y="36" width="32" height="6" fill={win9xEdition === '95' ? '#2DD4BF' : '#38BDF8'} fillOpacity="0.8" />
          <g fill="#FFFFFF" fillOpacity="0.2">
            <rect x="195" y="6" width="12" height="10" />
            <rect x="210" y="11" width="18" height="14" />
            <rect x="234" y="6" width="26" height="20" fill="#38BDF8" fillOpacity="0.28" />
          </g>
          <circle cx="268" cy="18" r="14" fill={win9xEdition === '95' ? '#2DD4BF' : '#60A5FA'} fillOpacity="0.22" />
        </svg>
      );
    case 'xp':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pkxp-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
            <linearGradient id="pkxp-hill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#65A30D" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pkxp-sky)" />
          <ellipse cx="90" cy="12" rx="34" ry="7" fill="#FFFFFF" fillOpacity="0.52" />
          <ellipse cx="220" cy="9" rx="46" ry="8" fill="#FFFFFF" fillOpacity="0.45" />
          <path d="M0 30 Q80 14 175 29 T296 22 L296 44 L0 44Z" fill="#4ADE80" fillOpacity="0.65" />
          <path d="M0 35 Q120 20 210 34 T296 28 L296 44 L0 44Z" fill="url(#pkxp-hill)" />
        </svg>
      );
    case 'vista':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pkvi" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#031018" />
              <stop offset="50%" stopColor="#064E3B" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pkvi)" />
          <path d="M0 38 C70 2, 160 44, 296 8 L296 26 C180 50, 80 14, 0 44Z" fill="#2DD4BF" fillOpacity="0.34" />
          <path d="M0 24 C95 44, 195 0, 296 24" fill="none" stroke="#5EEAD4" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="242" cy="18" r="22" fill="#34D399" fillOpacity="0.22" />
        </svg>
      );
    case '7':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pk7" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#072146" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pk7)" />
          <circle cx="212" cy="22" r="32" fill="#BAE6FD" fillOpacity="0.26" />
          <path d="M0 34 Q100 6 196 30 T296 10" fill="none" stroke="#E0F2FE" strokeOpacity="0.6" strokeWidth="1.8" />
          <path d="M30 44 Q130 14 235 38 T296 26" fill="none" stroke="#7DD3FC" strokeOpacity="0.45" strokeWidth="1.2" />
        </svg>
      );
    case '8':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="296" height="44" fill={win8Edition === '8.1' ? '#1E1B4B' : '#063B59'} />
          <polygon points="120,0 205,0 165,44 80,44" fill="#00ADEF" fillOpacity="0.34" />
          <polygon points="195,0 270,0 235,44 160,44" fill={win8Edition === '8.1' ? '#7C3AED' : '#0284C7'} fillOpacity="0.4" />
          <rect x="236" y="10" width="22" height="12" fill="#00ADEF" fillOpacity="0.85" />
          <rect x="261" y="10" width="22" height="12" fill="#FFFFFF" fillOpacity="0.3" />
          <rect x="236" y="25" width="47" height="10" fill="#22D3EE" fillOpacity="0.45" />
          <rect x="0" y="0" width="296" height="3" fill="#00ADEF" />
        </svg>
      );
    case '10':
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pk10" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#050D1E" />
              <stop offset="62%" stopColor="#0B2E66" />
              <stop offset="100%" stopColor="#0078D6" />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pk10)" />
          <polygon points="168,8 214,2 214,20 168,20" fill="#60A5FA" fillOpacity="0.36" />
          <polygon points="218,1 268,-4 268,20 218,20" fill="#93C5FD" fillOpacity="0.52" />
          <polygon points="168,23 214,23 214,41 168,36" fill="#3B82F6" fillOpacity="0.3" />
          <polygon points="218,23 268,23 268,46 218,41" fill="#38BDF8" fillOpacity="0.46" />
          <path d="M120 22L296 4" stroke="#7DD3FC" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      );
    case '11':
    default:
      return (
        <svg viewBox="0 0 296 44" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="pk11" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0B122A" />
              <stop offset="50%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0E7490" />
            </linearGradient>
          </defs>
          <rect width="296" height="44" fill="url(#pk11)" />
          <ellipse cx="220" cy="34" rx="54" ry="26" fill="#60CDFF" fillOpacity="0.36" />
          <ellipse cx="204" cy="24" rx="34" ry="18" fill="#3B82F6" fillOpacity="0.55" />
          <ellipse cx="238" cy="20" rx="28" ry="15" fill="#93C5FD" fillOpacity="0.48" />
          <ellipse cx="220" cy="28" rx="18" ry="12" fill="#E0F2FE" fillOpacity="0.36" />
        </svg>
      );
  }
};

export const DockEraPeekCard: React.FC<DockEraPeekCardProps> = ({
  eraId,
  activeEra,
  win9xEdition = '98',
  win8Edition = '8.1',
  anchorCenterX,
  anchorBottom,
  isFa,
  theme,
  onSelect,
}) => {
  const meta = ERA_MUSEUM_META[eraId];
  if (!meta) return null;

  const isSharpMetro = activeEra === '8';
  const cardW = 296;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const left = Math.max(10, Math.min(Math.round(anchorCenterX - cardW / 2), vw - cardW - 10));
  const top = Math.max(8, Math.round(anchorBottom + 10));

  // Accurate 95/98 SE & 8.0/8.1 historical overrides
  const displayName =
    eraId === '95'
      ? win9xEdition === '95'
        ? isFa ? 'ویندوز ۹۵' : 'Windows 95'
        : isFa ? 'ویندوز ۹۸ SE' : 'Windows 98 SE'
      : eraId === '8'
        ? win8Edition === '8'
          ? isFa ? 'ویندوز ۸.۰' : 'Windows 8.0'
          : isFa ? 'ویندوز ۸.۱' : 'Windows 8.1'
        : isFa ? meta.nameFa : meta.name;

  const displayYear =
    eraId === '95'
      ? win9xEdition === '95'
        ? isFa ? '۱۹۹۵' : '1995'
        : isFa ? '۱۹۹۸' : '1998'
      : eraId === '8'
        ? win8Edition === '8'
          ? isFa ? '۲۰۱۲' : '2012'
          : isFa ? '۲۰۱۳' : '2013'
        : isFa ? meta.yearFa : meta.year;

  const displayCodename =
    eraId === '95'
      ? win9xEdition === '95'
        ? 'Chicago'
        : 'Memphis'
      : eraId === '8'
        ? win8Edition === '8'
          ? 'Windows 8'
          : 'Blue'
        : meta.codename;

  const chipAccent = ['#38BDF8', '#2DD4BF', '#F59E0B'];

  return (
    <div
      data-testid="dock-era-peek-card"
      dir={isFa ? 'rtl' : 'ltr'}
      onClick={() => onSelect(eraId)}
      className={`fixed pointer-events-auto cursor-pointer border backdrop-blur-2xl text-slate-100 overflow-hidden transition-opacity ${
        isSharpMetro ? 'rounded-none' : 'rounded-xl'
      }`}
      style={{
        left,
        top,
        width: cardW,
        zIndex: Z_LAYERS.dock + 25,
        background: 'linear-gradient(180deg, rgba(9, 17, 32, 0.96), rgba(5, 10, 20, 0.96))',
        borderColor: `${meta.accentHex}CC`,
        boxShadow: `0 22px 54px rgba(0,0,0,0.82), 0 0 0 1px rgba(255,255,255,0.08), 0 0 26px ${meta.accentHex}2A`,
      }}
    >
      {/* 44px Era Signature Artwork Strip */}
      <div className="relative h-[44px] w-full overflow-hidden border-b border-white/15">
        <EraSignatureArtwork eraId={eraId} win9xEdition={win9xEdition} win8Edition={win8Edition} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, transparent 45%, rgba(5,10,20,0.68) 100%)' }}
        />
        <span
          className={`absolute top-2 ${isFa ? 'left-2' : 'right-2'} px-1.5 py-0.5 text-[9.5px] font-mono font-bold border backdrop-blur-md ${
            isSharpMetro ? 'rounded-none' : 'rounded-md'
          }`}
          style={{
            color: '#FFFFFF',
            borderColor: `${meta.accentHex}AA`,
            background: 'rgba(4,10,20,0.72)',
          }}
        >
          {displayYear}
        </span>
      </div>

      {/* Card Body */}
      <div className="px-3 pb-3 pt-2 space-y-2.5">
        <div className="flex items-start gap-2.5 -mt-6 relative z-10">
          <span
            className={`w-[38px] h-[38px] flex items-center justify-center border shrink-0 shadow-lg ${
              isSharpMetro ? 'rounded-none' : 'rounded-lg'
            }`}
            style={{
              background: meta.gradientCss,
              borderColor: 'rgba(255,255,255,0.55)',
              boxShadow: `0 6px 16px rgba(0,0,0,0.55), 0 0 14px ${meta.accentHex}44, inset 0 1px 0 rgba(255,255,255,0.45)`,
            }}
          >
            <EraWindowsLogo era={eraId} size={21} />
          </span>
          <div className="min-w-0 pt-4">
            <div className="text-[12.5px] font-bold text-white leading-tight">{displayName}</div>
            <div className="text-[10px] font-mono text-slate-300 mt-0.5">
              {displayCodename} · {displayYear}
            </div>
          </div>
        </div>

        <p className="text-[11px] leading-snug text-slate-200/90">
          {isFa ? meta.eraTagline.fa : meta.eraTagline.en}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {meta.mustTryHighlights.slice(0, 3).map((hl, idx) => {
            const dotColor = chipAccent[idx % chipAccent.length];
            return (
              <span
                key={hl.id}
                className={`px-1.5 py-0.5 text-[9.5px] bg-white/[0.08] border border-white/15 text-slate-100 inline-flex items-center gap-1 ${
                  isSharpMetro ? 'rounded-none' : 'rounded-md'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: dotColor }} />
                <span>{isFa ? hl.labelFa : hl.labelEn}</span>
              </span>
            );
          })}
        </div>

        <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[9.5px] font-mono text-slate-400">
          <span className="truncate">{meta.historicalSpecs.cpu}</span>
          <span className="font-semibold shrink-0 inline-flex items-center gap-1" style={{ color: theme.accentHex }}>
            <span>{isFa ? 'برای سفر کلیک کنید' : 'Click to travel'}</span>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d={isFa ? 'M7.5 2.5L4 6l3.5 3.5' : 'M4.5 2.5L8 6l-3.5 3.5'} />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
};
