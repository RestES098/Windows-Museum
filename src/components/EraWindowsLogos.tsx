import React, { useId } from 'react';
import type { EraId } from '../kernel/types';

export interface EraWindowsLogoProps {
  era: EraId;
  size?: number;
  active?: boolean;
  className?: string;
}

export const EraWindowsLogo: React.FC<EraWindowsLogoProps> = ({
  era,
  size = 20,
  active = false,
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  switch (era) {
    case '1.0': {
      // 1985: Asymmetric 4-pane cyan/teal geometric window frame
      const gradId = `w1-grad-${uid}`;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect
            x="2"
            y="4"
            width="28"
            height="24"
            fill="#041526"
            stroke="#00A4EF"
            strokeWidth="2"
          />
          <rect x="4" y="6" width="8.5" height="7" fill={`url(#${gradId})`} />
          <rect x="14.5" y="6" width="13.5" height="7" fill="#00A4EF" />
          <rect x="4" y="15" width="8.5" height="11" fill="#00A4EF" />
          <rect x="14.5" y="15" width="13.5" height="11" fill={`url(#${gradId})`} opacity="0.92" />
          <rect x="12.5" y="6" width="2" height="20" fill="#020617" />
          <rect x="4" y="13" width="24" height="2" fill="#020617" />
        </svg>
      );
    }

    case '3.1': {
      // 1992: Classic waving 4-color Windows 3.1 flag with crisp black trailing pixel squares
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          {/* Left trailing pixel mosaic */}
          <rect x="2" y="8" width="2.4" height="2.4" fill="#111827" />
          <rect x="5.2" y="7" width="2.6" height="2.6" fill="#EF4444" stroke="#111827" strokeWidth="0.6" />
          <rect x="1.5" y="13.5" width="2.3" height="2.3" fill="#111827" />
          <rect x="4.8" y="13" width="2.6" height="2.6" fill="#3B82F6" stroke="#111827" strokeWidth="0.6" />
          <rect x="2.2" y="19.5" width="2.4" height="2.4" fill="#111827" />
          <rect x="5.3" y="19" width="2.6" height="2.6" fill="#FACC15" stroke="#111827" strokeWidth="0.6" />
          <rect x="3" y="24" width="2.1" height="2.1" fill="#111827" />
          {/* 4-color waving flag with crisp dark frame */}
          <path
            d="M9 7.2 C13 5.2, 16 6.8, 19 8.2 L17.4 15.6 C14.5 14.2, 11.5 13, 7.6 14.8 Z"
            fill="#EF4444"
            stroke="#111827"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M19.8 8.4 C23.2 9.8, 26.5 9.2, 29.6 7.4 L28 14.8 C25 16.6, 21.8 17, 18.2 15.8 Z"
            fill="#22C55E"
            stroke="#111827"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M7.3 16.2 C11.2 14.4, 14.2 15.6, 17.1 17 L15.5 24.4 C12.6 23, 9.6 21.8, 5.8 23.6 Z"
            fill="#3B82F6"
            stroke="#111827"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M17.9 17.2 C21.4 18.6, 24.8 18, 27.8 16.2 L26.2 23.6 C23.2 25.4, 20 25.8, 16.3 24.6 Z"
            fill="#FACC15"
            stroke="#111827"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case '95': {
      // 1995/98: Richly shaded waving 4-color retro flag with bevel border & 90s flying pixel trail
      const rId = `w95r-${uid}`;
      const gId = `w95g-${uid}`;
      const bId = `w95b-${uid}`;
      const yId = `w95y-${uid}`;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={rId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF6B4A" />
              <stop offset="100%" stopColor="#C81E1E" />
            </linearGradient>
            <linearGradient id={gId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6EE755" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
            <linearGradient id={bId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={yId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* 90s flying pixel trail */}
          <rect x="2" y="9" width="2.2" height="2.2" fill="#DC2626" opacity="0.85" />
          <rect x="5" y="8" width="2.5" height="2.5" fill="#EF4444" stroke="#0F172A" strokeWidth="0.6" />
          <rect x="1.5" y="15" width="2.2" height="2.2" fill="#2563EB" opacity="0.85" />
          <rect x="4.5" y="14.5" width="2.5" height="2.5" fill="#3B82F6" stroke="#0F172A" strokeWidth="0.6" />
          <rect x="2.2" y="21" width="2.2" height="2.2" fill="#CA8A04" opacity="0.85" />
          <rect x="5" y="20.5" width="2.5" height="2.5" fill="#FACC15" stroke="#0F172A" strokeWidth="0.6" />
          {/* Dark bevel silhouette backing */}
          <path
            d="M8.5 6.2 C12.8 4.2, 16.5 6.2, 19.6 7.5 C23.2 9, 26.8 8.2, 30.2 6.2 L26.5 24.4 C23 26.4, 19.5 26.6, 15.8 25.2 C12.5 23.8, 9.2 22.8, 5.4 24.6 Z"
            fill="#0F172A"
          />
          <path
            d="M9.6 7.2 C13.2 5.4, 16.1 6.8, 18.8 8.1 L17.3 15.1 C14.5 13.8, 11.7 12.8, 8.2 14.4 Z"
            fill={`url(#${rId})`}
          />
          <path
            d="M20 8.5 C23.1 9.7, 26.1 9.1, 29 7.5 L27.5 14.5 C24.6 16.1, 21.6 16.5, 18.5 15.4 Z"
            fill={`url(#${gId})`}
          />
          <path
            d="M7.9 15.8 C11.4 14.1, 14.2 15.2, 17 16.5 L15.5 23.6 C12.7 22.3, 9.9 21.3, 6.4 22.9 Z"
            fill={`url(#${bId})`}
          />
          <path
            d="M18.2 16.9 C21.3 18.1, 24.4 17.6, 27.2 16 L25.7 23.1 C22.8 24.7, 19.8 25.1, 16.7 23.9 Z"
            fill={`url(#${yId})`}
          />
        </svg>
      );
    }

    case 'xp': {
      // 2001: Frameless glossy 3D waving 4-color XP flag with specular sheen
      const rId = `xpr-${uid}`;
      const gId = `xpg-${uid}`;
      const bId = `xpb-${uid}`;
      const yId = `xpy-${uid}`;
      const sheenId = `xpsh-${uid}`;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={rId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF7247" />
              <stop offset="100%" stopColor="#DC3E15" />
            </linearGradient>
            <linearGradient id={gId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A6E22E" />
              <stop offset="100%" stopColor="#5C9D00" />
            </linearGradient>
            <linearGradient id={bId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#56C5FF" />
              <stop offset="100%" stopColor="#0078D7" />
            </linearGradient>
            <linearGradient id={yId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE14D" />
              <stop offset="100%" stopColor="#E59400" />
            </linearGradient>
            <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M5.4 6.5 C9.8 3.6, 13.6 4.8, 17 6.8 L14.8 15.2 C11.4 13.3, 7.6 12.2, 3.2 14.9 Z"
            fill={`url(#${rId})`}
          />
          <path
            d="M18.6 7.5 C22 9.4, 25.5 9.8, 29.4 7.3 L27.2 15.7 C23.3 18.2, 19.8 17.8, 16.4 16 Z"
            fill={`url(#${gId})`}
          />
          <path
            d="M2.8 16.8 C7.2 14, 11 15.2, 14.4 17.1 L12.2 25.6 C8.8 23.6, 5 22.5, 0.8 25.2 Z"
            fill={`url(#${bId})`}
            transform="translate(1.5, 0)"
          />
          <path
            d="M16 17.8 C19.4 19.7, 22.9 20.1, 26.8 17.6 L24.6 26.1 C20.7 28.6, 17.2 28.1, 13.8 26.3 Z"
            fill={`url(#${yId})`}
          />
          {/* Glossy highlight strip across top panes */}
          <path
            d="M6.2 7 C10.2 4.7, 13.5 5.6, 16.4 7.2 L15.6 10 C12.5 8.5, 9.2 7.8, 5.4 9.8 Z"
            fill={`url(#${sheenId})`}
          />
        </svg>
      );
    }

    case 'vista': {
      // 2007: Translucent Aqua/Emerald Vista Glass Orb sphere containing glowing curved 4-color flag
      const orbBg = `vbg-${uid}`;
      const orbGloss = `vgl-${uid}`;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={orbBg} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="48%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#06283D" />
            </radialGradient>
            <linearGradient id={orbGloss} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <circle
            cx="16"
            cy="16"
            r="14"
            fill={`url(#${orbBg})`}
            stroke={active ? '#A5F3FC' : '#5EEAD4'}
            strokeWidth="1.4"
          />
          {/* Inner 4-color flag */}
          <path d="M8.5 10.5 C11.5 9, 13.8 9.6, 15.8 10.8 L14.7 15.4 C12.7 14.3, 10.5 13.8, 7.5 15.1 Z" fill="#F97316" />
          <path d="M16.8 11.2 C19 12.2, 21.4 12.4, 23.8 11 L22.7 15.6 C20.3 17, 17.9 16.8, 15.7 15.8 Z" fill="#84CC16" />
          <path d="M7.3 16.4 C10.3 15, 12.5 15.6, 14.5 16.7 L13.4 21.3 C11.4 20.2, 9.2 19.7, 6.2 21 Z" fill="#38BDF8" />
          <path d="M15.5 17.1 C17.7 18.1, 20.1 18.3, 22.5 16.9 L21.4 21.5 C19 22.9, 16.6 22.7, 14.4 21.7 Z" fill="#FACC15" />
          {/* Top glass sphere reflection crescent */}
          <ellipse cx="16" cy="8.2" rx="9.2" ry="4.6" fill={`url(#${orbGloss})`} />
        </svg>
      );
    }

    case '7': {
      // 2009: Luminous radiant Windows 7 Aero Glass 4-color flag with outer aura & glass sheen
      const auraId = `w7au-${uid}`;
      const sheenId = `w7sh-${uid}`;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={auraId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#BAE6FD" stopOpacity={active ? '0.68' : '0.4'} />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="15" fill={`url(#${auraId})`} />
          <path
            d="M6.2 7.2 C10.4 4.5, 13.8 5.6, 16.8 7.3 L14.9 15.1 C11.9 13.4, 8.5 12.4, 4.3 15 Z"
            fill="#F25022"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="0.6"
          />
          <path
            d="M18.2 8 C21.4 9.7, 24.8 10.1, 28.4 7.8 L26.5 15.6 C22.9 17.9, 19.5 17.5, 16.3 15.8 Z"
            fill="#7FBA00"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="0.6"
          />
          <path
            d="M4.1 16.8 C8.3 14.1, 11.7 15.2, 14.7 16.9 L12.8 24.7 C9.8 23, 6.4 22, 2.2 24.6 Z"
            fill="#00A4EF"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="0.6"
          />
          <path
            d="M16.1 17.6 C19.3 19.3, 22.7 19.7, 26.3 17.4 L24.4 25.2 C20.8 27.5, 17.4 27.1, 14.2 25.4 Z"
            fill="#FFB900"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="0.6"
          />
          {/* Aero glass diagonal shine */}
          <path
            d="M5.5 7.5 C12 4, 21 9.5, 28 7.8 L25.5 14.5 C18 17, 11 11.5, 4 14.8 Z"
            fill={`url(#${sheenId})`}
          />
        </svg>
      );
    }

    case '8': {
      // 2012: Sharp flat Metro cyan perspective trapezoid (#00ADEF)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <polygon points="3,7.8 14,6.2 14,15.2 3,15.2" fill="#00ADEF" />
          <polygon points="15.8,5.9 29,4 29,15.2 15.8,15.2" fill="#00ADEF" />
          <polygon points="3,16.8 14,16.8 14,25.8 3,24.2" fill="#00ADEF" />
          <polygon points="15.8,16.8 29,16.8 29,28 15.8,26.1" fill="#00ADEF" />
        </svg>
      );
    }

    case '10': {
      // 2015: Clean flat Windows 10 blue perspective trapezoid (#0078D6)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <polygon points="3,7.8 14.2,6.2 14.2,15.2 3,15.2" fill="#0078D6" />
          <polygon points="15.8,6 29,4.1 29,15.2 15.8,15.2" fill="#38A3FF" />
          <polygon points="3,16.8 14.2,16.8 14.2,25.8 3,24.2" fill="#0078D6" />
          <polygon points="15.8,16.8 29,16.8 29,27.9 15.8,26" fill="#0078D6" />
        </svg>
      );
    }

    case '11':
    default: {
      // 2021: Symmetrical Fluent 4-square gradient grid (#35C1F1 -> #0078D4)
      const flId = `w11fl-${uid}`;
      const glId = `w11gl-${uid}`;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 32 32"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={flId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5CE1FF" />
              <stop offset="50%" stopColor="#1D9BF0" />
              <stop offset="100%" stopColor="#0067C0" />
            </linearGradient>
            <radialGradient id={glId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#60CDFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0078D4" stopOpacity="0" />
            </radialGradient>
          </defs>
          {active && <circle cx="16" cy="16" r="15.5" fill={`url(#${glId})`} />}
          <rect x="4" y="4" width="11" height="11" rx="0.8" fill={`url(#${flId})`} />
          <rect x="17" y="4" width="11" height="11" rx="0.8" fill={`url(#${flId})`} />
          <rect x="4" y="17" width="11" height="11" rx="0.8" fill={`url(#${flId})`} />
          <rect x="17" y="17" width="11" height="11" rx="0.8" fill={`url(#${flId})`} />
        </svg>
      );
    }
  }
};
