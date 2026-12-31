/**
 * Phase 5A-2: Bespoke Zero-Emoji Inline SVG Icon Library for Early Windows Control Panels.
 * - Win31Icon: 16-color pixel-art SVGs with crispEdges
 * - Win9xIcon: 256-color beveled pixel-art SVGs for Win 95 / 98 SE
 * - WinXpIcon: Glossy 32-bit XP Luna SVGs including the exact 4-color XP Security Center Shield
 */
import React from 'react';

export type Win31IconKind =
  | 'color'
  | 'fonts'
  | 'ports'
  | 'mouse'
  | 'desktop'
  | 'keyboard'
  | 'printers'
  | 'international'
  | 'datetime'
  | 'enhanced386'
  | 'sound';

export type Win9xIconKind =
  | 'addremove'
  | 'datetime'
  | 'display'
  | 'fonts'
  | 'internet'
  | 'keyboard'
  | 'modems'
  | 'mouse'
  | 'power'
  | 'regional'
  | 'sounds'
  | 'system';

export type WinXpIconKind =
  | 'appearance'
  | 'network'
  | 'addremove'
  | 'sounds'
  | 'performance'
  | 'printers'
  | 'users'
  | 'datetime'
  | 'accessibility'
  | 'security'
  | 'mouse'
  | 'system'
  | 'fonts'
  | 'keyboard';

/** 16-color crisp pixel-art SVGs matching Windows 3.1 (1992) CONTROL.EXE. */
export const Win31Icon: React.FC<{ kind: Win31IconKind; size?: number; className?: string }> = ({
  kind,
  size = 32,
  className,
}) => {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    shapeRendering: 'crispEdges' as const,
    'aria-hidden': true,
    className,
  };

  switch (kind) {
    case 'color':
      return (
        <svg {...base}>
          <rect x="2" y="2" width="28" height="28" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
          <rect x="5" y="5" width="7" height="7" fill="#FF0000" stroke="#000000" strokeWidth="1" />
          <rect x="12" y="5" width="8" height="7" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
          <rect x="20" y="5" width="7" height="7" fill="#00FF00" stroke="#000000" strokeWidth="1" />
          <rect x="5" y="12" width="7" height="8" fill="#00FFFF" stroke="#000000" strokeWidth="1" />
          <rect x="12" y="12" width="8" height="8" fill="#0000FF" stroke="#000000" strokeWidth="1" />
          <rect x="20" y="12" width="7" height="8" fill="#FF00FF" stroke="#000000" strokeWidth="1" />
          <rect x="5" y="20" width="7" height="7" fill="#008080" stroke="#000000" strokeWidth="1" />
          <rect x="12" y="20" width="8" height="7" fill="#000080" stroke="#000000" strokeWidth="1" />
          <rect x="20" y="20" width="7" height="7" fill="#800000" stroke="#000000" strokeWidth="1" />
        </svg>
      );

    case 'fonts':
      return (
        <svg {...base}>
          <rect x="4" y="3" width="24" height="26" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="4" y="3" width="24" height="5" fill="#008080" />
          <text
            x="9"
            y="24"
            fontFamily="Times New Roman, serif"
            fontWeight="bold"
            fontSize="18"
            fill="#000080"
          >
            A
          </text>
          <text
            x="18"
            y="24"
            fontFamily="Courier New, monospace"
            fontWeight="bold"
            fontSize="12"
            fill="#000000"
          >
            a
          </text>
        </svg>
      );

    case 'ports':
      return (
        <svg {...base}>
          <rect x="3" y="8" width="26" height="16" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
          <rect x="6" y="11" width="20" height="10" fill="#000080" stroke="#000000" strokeWidth="1" />
          <rect x="8" y="13" width="2" height="2" fill="#FFFF00" />
          <rect x="12" y="13" width="2" height="2" fill="#FFFF00" />
          <rect x="16" y="13" width="2" height="2" fill="#FFFF00" />
          <rect x="20" y="13" width="2" height="2" fill="#FFFF00" />
          <rect x="24" y="13" width="2" height="2" fill="#FFFF00" />
          <rect x="10" y="17" width="2" height="2" fill="#FFFF00" />
          <rect x="14" y="17" width="2" height="2" fill="#FFFF00" />
          <rect x="18" y="17" width="2" height="2" fill="#FFFF00" />
          <rect x="22" y="17" width="2" height="2" fill="#FFFF00" />
          <rect x="1" y="14" width="2" height="4" fill="#808080" stroke="#000000" strokeWidth="1" />
          <rect x="29" y="14" width="2" height="4" fill="#808080" stroke="#000000" strokeWidth="1" />
        </svg>
      );

    case 'mouse':
      return (
        <svg {...base}>
          <path d="M16 2 L16 6 L12 6 L12 8 L16 8 L16 10" fill="none" stroke="#000000" strokeWidth="2" />
          <rect x="8" y="10" width="16" height="19" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="9" y="11" width="14" height="7" fill="#C0C0C0" />
          <rect x="15" y="10" width="2" height="8" fill="#000000" />
          <rect x="8" y="18" width="16" height="2" fill="#000000" />
          <rect x="10" y="12" width="4" height="5" fill="#008080" />
          <rect x="18" y="12" width="4" height="5" fill="#008080" />
        </svg>
      );

    case 'desktop':
      return (
        <svg {...base}>
          <rect x="2" y="4" width="28" height="20" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
          <rect x="5" y="7" width="22" height="14" fill="#008080" stroke="#000000" strokeWidth="1" />
          <rect x="7" y="9" width="8" height="6" fill="#FFFFFF" stroke="#000080" strokeWidth="1" />
          <rect x="12" y="12" width="12" height="7" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
          <rect x="12" y="24" width="8" height="3" fill="#808080" stroke="#000000" strokeWidth="1" />
          <rect x="8" y="27" width="16" height="3" fill="#C0C0C0" stroke="#000000" strokeWidth="1" />
        </svg>
      );

    case 'keyboard':
      return (
        <svg {...base}>
          <path d="M16 4 L16 9 L12 9 L12 11" fill="none" stroke="#000000" strokeWidth="2" />
          <rect x="2" y="11" width="28" height="15" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
          {[5, 9, 13, 17, 21, 25].map((x) => (
            <rect key={`r1-${x}`} x={x} y="14" width="3" height="3" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
          ))}
          {[6, 10, 14, 18, 22].map((x) => (
            <rect key={`r2-${x}`} x={x} y="18" width="3" height="3" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
          ))}
          <rect x="9" y="22" width="14" height="2" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
        </svg>
      );

    case 'printers':
      return (
        <svg {...base}>
          <rect x="9" y="3" width="14" height="9" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="12" y="6" width="8" height="1" fill="#000080" />
          <rect x="12" y="8" width="6" height="1" fill="#000000" />
          <rect x="3" y="12" width="26" height="12" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
          <rect x="6" y="15" width="4" height="2" fill="#00FF00" stroke="#000000" strokeWidth="1" />
          <rect x="7" y="22" width="18" height="7" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="10" y="25" width="12" height="1" fill="#000000" />
        </svg>
      );

    case 'international':
      return (
        <svg {...base}>
          <rect x="3" y="3" width="26" height="26" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="5" y="5" width="22" height="22" fill="#008080" />
          <rect x="8" y="8" width="7" height="7" fill="#00FF00" />
          <rect x="17" y="11" width="7" height="9" fill="#00FF00" />
          <rect x="10" y="17" width="6" height="6" fill="#FFFF00" />
          <rect x="3" y="15" width="26" height="2" fill="#000000" />
          <rect x="15" y="3" width="2" height="26" fill="#000000" />
        </svg>
      );

    case 'datetime':
      return (
        <svg {...base}>
          <rect x="2" y="5" width="18" height="20" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="2" y="5" width="18" height="6" fill="#FF0000" stroke="#000000" strokeWidth="1" />
          <text x="6" y="21" fontFamily="Courier New, monospace" fontWeight="bold" fontSize="10" fill="#000000">
            15
          </text>
          <rect x="14" y="12" width="16" height="16" fill="#FFFF00" stroke="#000000" strokeWidth="2" />
          <rect x="21" y="15" width="2" height="6" fill="#000080" />
          <rect x="21" y="19" width="5" height="2" fill="#000080" />
        </svg>
      );

    case 'enhanced386':
      return (
        <svg {...base}>
          <rect x="5" y="5" width="22" height="22" fill="#000080" stroke="#000000" strokeWidth="2" />
          <rect x="8" y="8" width="16" height="16" fill="#C0C0C0" stroke="#000000" strokeWidth="1" />
          {[9, 14, 19].map((p) => (
            <React.Fragment key={p}>
              <rect x={p} y="2" width="3" height="3" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
              <rect x={p} y="27" width="3" height="3" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
              <rect x="2" y={p} width="3" height="3" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
              <rect x="27" y={p} width="3" height="3" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
            </React.Fragment>
          ))}
          <text x="9" y="19" fontFamily="Courier New, monospace" fontWeight="bold" fontSize="8" fill="#000080">
            386
          </text>
        </svg>
      );

    case 'sound':
    default:
      return (
        <svg {...base}>
          <rect x="4" y="11" width="7" height="10" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
          <polygon points="11,11 19,5 19,27 11,21" fill="#FFFF00" stroke="#000000" strokeWidth="2" />
          <rect x="22" y="11" width="2" height="10" fill="#000080" />
          <rect x="26" y="8" width="2" height="16" fill="#008080" />
        </svg>
      );
  }
};

/** 256-color beveled pixel-art SVGs matching Windows 95 & 98 SE Control Panel. */
export const Win9xIcon: React.FC<{ kind: Win9xIconKind; size?: number; className?: string }> = ({
  kind,
  size = 32,
  className,
}) => {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    shapeRendering: 'crispEdges' as const,
    'aria-hidden': true,
    className,
  };

  switch (kind) {
    case 'addremove':
      return (
        <svg {...base}>
          <polygon points="5,11 16,5 27,11 27,24 16,29 5,24" fill="#D9A86C" stroke="#000000" strokeWidth="1.5" />
          <polygon points="5,11 16,16 27,11 16,5" fill="#F2D09B" stroke="#000000" strokeWidth="1" />
          <rect x="15" y="16" width="2" height="12" fill="#8C5A2B" />
          <rect x="16" y="4" width="12" height="13" fill="#000080" stroke="#000000" strokeWidth="1" />
          <rect x="18" y="4" width="8" height="5" fill="#C0C0C0" />
          <rect x="18" y="11" width="8" height="5" fill="#FFFFFF" />
        </svg>
      );

    case 'datetime':
      return (
        <svg {...base}>
          <circle cx="12" cy="14" r="9" fill="#008080" stroke="#000000" strokeWidth="1.5" />
          <path d="M8 9 L14 9 L15 15 L10 17 L7 13 Z" fill="#00C000" />
          <path d="M15 12 L19 14 L18 20 L14 19 Z" fill="#00C000" />
          <circle cx="21" cy="20" r="8.5" fill="#FFFFFF" stroke="#000000" strokeWidth="1.5" />
          <circle cx="21" cy="20" r="6.5" fill="#FFFFE0" stroke="#808080" strokeWidth="1" />
          <line x1="21" y1="20" x2="21" y2="15" stroke="#000080" strokeWidth="1.8" />
          <line x1="21" y1="20" x2="25" y2="21" stroke="#FF0000" strokeWidth="1.5" />
        </svg>
      );

    case 'display':
      return (
        <svg {...base}>
          <rect x="2" y="3" width="28" height="20" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <rect x="3" y="4" width="26" height="1" fill="#FFFFFF" />
          <rect x="5" y="6" width="22" height="14" fill="#008080" stroke="#404040" strokeWidth="1" />
          <rect x="6" y="7" width="12" height="8" fill="#3A6EA5" />
          <rect x="14" y="11" width="11" height="7" fill="#FFFF00" />
          <rect x="8" y="13" width="8" height="5" fill="#FF0000" />
          <rect x="12" y="23" width="8" height="3" fill="#808080" stroke="#000000" strokeWidth="1" />
          <rect x="7" y="26" width="18" height="3" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
        </svg>
      );

    case 'fonts':
      return (
        <svg {...base}>
          <polygon points="6,26 6,6 22,3 26,7 26,27 10,29" fill="#FFF8DC" stroke="#000000" strokeWidth="1.5" />
          <rect x="8" y="7" width="15" height="20" fill="#FFFFFF" stroke="#808080" strokeWidth="1" />
          <text x="10" y="22" fontFamily="Times New Roman, serif" fontSize="15" fontWeight="bold" fill="#000080">
            TT
          </text>
        </svg>
      );

    case 'internet':
      return (
        <svg {...base}>
          <circle cx="16" cy="15" r="11" fill="#1E90FF" stroke="#000080" strokeWidth="1.5" />
          <path d="M9 9 L16 8 L19 14 L14 19 L9 15 Z" fill="#32CD32" />
          <path d="M18 16 L24 17 L22 23 L17 22 Z" fill="#32CD32" />
          <ellipse cx="16" cy="15" rx="13" ry="5" fill="none" stroke="#FFD700" strokeWidth="2" transform="rotate(-22 16 15)" />
        </svg>
      );

    case 'keyboard':
      return (
        <svg {...base}>
          <rect x="2" y="10" width="28" height="15" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <rect x="3" y="11" width="26" height="2" fill="#FFFFFF" />
          {[4, 8, 12, 16, 20, 24].map((x) => (
            <rect key={`k1-${x}`} x={x} y="13" width="3" height="3" fill="#F5F5F5" stroke="#808080" strokeWidth="1" />
          ))}
          {[5, 9, 13, 17, 21].map((x) => (
            <rect key={`k2-${x}`} x={x} y="17" width="3" height="3" fill="#F5F5F5" stroke="#808080" strokeWidth="1" />
          ))}
          <rect x="8" y="21" width="15" height="2" fill="#F5F5F5" stroke="#808080" strokeWidth="1" />
        </svg>
      );

    case 'modems':
      return (
        <svg {...base}>
          <rect x="2" y="16" width="28" height="11" fill="#808080" stroke="#000000" strokeWidth="1.5" />
          <rect x="3" y="17" width="26" height="4" fill="#C0C0C0" />
          <rect x="5" y="22" width="3" height="2" fill="#00FF00" />
          <rect x="10" y="22" width="3" height="2" fill="#FF0000" />
          <rect x="15" y="22" width="3" height="2" fill="#FFFF00" />
          <rect x="20" y="22" width="3" height="2" fill="#00FF00" />
          <path d="M8 15 L12 8 L20 8 L24 15 Z" fill="#2F4F4F" stroke="#000000" strokeWidth="1.5" />
          <rect x="10" y="5" width="12" height="3" fill="#000000" />
        </svg>
      );

    case 'mouse':
      return (
        <svg {...base}>
          <path d="M16 2 L16 6 L12 6 L12 9 L16 9" fill="none" stroke="#000000" strokeWidth="1.5" />
          <rect x="8" y="9" width="16" height="20" fill="#E6E6E6" stroke="#000000" strokeWidth="1.5" />
          <rect x="9" y="10" width="6" height="7" fill="#008080" stroke="#404040" strokeWidth="1" />
          <rect x="17" y="10" width="6" height="7" fill="#C0C0C0" stroke="#404040" strokeWidth="1" />
          <rect x="15" y="10" width="2" height="7" fill="#000000" />
          <rect x="8" y="17" width="16" height="2" fill="#808080" />
          <rect x="10" y="22" width="12" height="4" fill="#FFFFFF" />
        </svg>
      );

    case 'power':
      return (
        <svg {...base}>
          <rect x="4" y="9" width="18" height="19" fill="#FFD700" stroke="#000000" strokeWidth="1.5" />
          <rect x="9" y="6" width="8" height="3" fill="#808080" stroke="#000000" strokeWidth="1" />
          <rect x="6" y="14" width="14" height="12" fill="#C0C0C0" />
          <polygon points="22,6 15,17 20,17 17,27 28,14 22,14" fill="#FFFF00" stroke="#000000" strokeWidth="1.2" />
        </svg>
      );

    case 'regional':
      return (
        <svg {...base}>
          <circle cx="16" cy="16" r="12" fill="#0066CC" stroke="#000000" strokeWidth="1.5" />
          <path d="M9 11 L15 9 L19 15 L14 22 L10 18 Z" fill="#22AA44" />
          <path d="M19 10 L25 13 L23 21 L18 19 Z" fill="#22AA44" />
          <line x1="4" y1="16" x2="28" y2="16" stroke="#FFFFFF" strokeWidth="1" opacity="0.6" />
          <ellipse cx="16" cy="16" rx="5" ry="12" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.6" />
        </svg>
      );

    case 'sounds':
      return (
        <svg {...base}>
          <rect x="3" y="11" width="7" height="10" fill="#808080" stroke="#000000" strokeWidth="1.5" />
          <polygon points="10,11 19,4 19,28 10,21" fill="#FFD700" stroke="#000000" strokeWidth="1.5" />
          <polygon points="11,12 18,6 18,14 11,15" fill="#FFFFA0" />
          <rect x="22" y="10" width="2" height="12" fill="#000080" />
          <rect x="26" y="7" width="2" height="18" fill="#008080" />
        </svg>
      );

    case 'system':
    default:
      return (
        <svg {...base}>
          <rect x="2" y="4" width="22" height="16" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <rect x="5" y="7" width="16" height="10" fill="#008080" stroke="#404040" strokeWidth="1" />
          <rect x="19" y="14" width="11" height="14" fill="#E0E0E0" stroke="#000000" strokeWidth="1.5" />
          <rect x="21" y="16" width="7" height="2" fill="#008000" />
          <rect x="21" y="20" width="7" height="1" fill="#404040" />
          <rect x="21" y="23" width="4" height="2" fill="#FF0000" />
          <rect x="4" y="22" width="14" height="5" fill="#808080" stroke="#000000" strokeWidth="1.5" />
        </svg>
      );
  }
};

/** Glossy 32-bit Windows XP Luna SVG icons including exact 4-color Security Center Shield. */
export const WinXpIcon: React.FC<{
  kind: WinXpIconKind;
  size?: number;
  securityStatus?: 'ok' | 'warn' | 'alert';
  className?: string;
}> = ({ kind, size = 36, securityStatus, className }) => {
  const uid = React.useId().replace(/:/g, '');
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 40 40',
    'aria-hidden': true,
    className,
  };

  if (kind === 'security') {
    const badgeColor =
      securityStatus === 'ok' ? '#22C55E' : securityStatus === 'warn' ? '#EAB308' : '#EF4444';
    return (
      <svg {...base}>
        <defs>
          <linearGradient id={`Rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={`Gloss-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`ShClip-${uid}`}>
            <path d="M20 4 L34 9 V20 C34 29 27 34.5 20 37 C13 34.5 6 29 6 20 V9 Z" />
          </clipPath>
        </defs>
        {/* Outer metallic XP shield border */}
        <path
          d="M20 2.5 L35.5 8.2 V20 C35.5 30 28 35.8 20 38.5 C12 35.8 4.5 30 4.5 20 V8.2 Z"
          fill={`url(#Rim-${uid})`}
          stroke="#1E293B"
          strokeWidth="1.2"
        />
        {/* Exact 4-color Windows XP Security Center quadrants */}
        <g clipPath={`url(#ShClip-${uid})`}>
          {/* Red top-left */}
          <rect x="4" y="4" width="16" height="16" fill="#E13F26" />
          {/* Green top-right */}
          <rect x="20" y="4" width="16" height="16" fill="#73B829" />
          {/* Blue bottom-left */}
          <rect x="4" y="20" width="16" height="19" fill="#0D7BD6" />
          {/* Yellow bottom-right */}
          <rect x="20" y="20" width="16" height="19" fill="#F2BA14" />
          {/* White XP dividing cross */}
          <rect x="19" y="4" width="2" height="34" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="4" y="19" width="32" height="2" fill="#FFFFFF" fillOpacity="0.85" />
          {/* Specular diagonal gloss highlight */}
          <ellipse cx="14" cy="10" rx="14" ry="8" fill={`url(#Gloss-${uid})`} />
        </g>
        {securityStatus && (
          <g>
            <circle cx="31" cy="30" r="7" fill={badgeColor} stroke="#FFFFFF" strokeWidth="1.5" />
            {securityStatus === 'ok' && (
              <path d="M27.8 30.2 L30 32.5 L34.4 27.8" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            )}
            {securityStatus === 'warn' && (
              <path d="M31 26.8 V30.8 M31 33.2 V33.4" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            )}
            {securityStatus === 'alert' && (
              <path d="M28.5 27.5 L33.5 32.5 M33.5 27.5 L28.5 32.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
            )}
          </g>
        )}
      </svg>
    );
  }

  switch (kind) {
    case 'appearance':
      return (
        <svg {...base}>
          <defs>
            <linearGradient id={`Ap-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="62%" stopColor="#65A30D" />
              <stop offset="100%" stopColor="#3F6212" />
            </linearGradient>
          </defs>
          <rect x="4" y="6" width="32" height="23" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
          <rect x="7" y="9" width="26" height="17" rx="1.5" fill={`url(#Ap-${uid})`} />
          <path d="M15 29 H25 L27 34 H13 Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.2" />
          <path d="M26 20 L35 11 L37 13 L28 22 Z" fill="#FDE047" stroke="#854D0E" strokeWidth="1" />
        </svg>
      );

    case 'network':
      return (
        <svg {...base}>
          <defs>
            <linearGradient id={`Net-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="18" r="13" fill={`url(#Net-${uid})`} stroke="#0C4A6E" strokeWidth="1.4" />
          <ellipse cx="20" cy="18" rx="6" ry="13" fill="none" stroke="#E0F2FE" strokeWidth="1.2" />
          <line x1="7" y1="18" x2="33" y2="18" stroke="#E0F2FE" strokeWidth="1.2" />
          <rect x="21" y="24" width="14" height="10" rx="1.5" fill="#E2E8F0" stroke="#334155" strokeWidth="1.2" />
          <rect x="23" y="26" width="10" height="6" fill="#0EA5E9" />
        </svg>
      );

    case 'addremove':
      return (
        <svg {...base}>
          <defs>
            <linearGradient id={`Arp-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FCD34D" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <polygon points="6,14 20,7 34,14 34,29 20,35 6,29" fill={`url(#Arp-${uid})`} stroke="#78350F" strokeWidth="1.3" />
          <polygon points="6,14 20,20 34,14 20,7" fill="#FEF3C7" stroke="#92400E" strokeWidth="1" />
          <circle cx="27" cy="11" r="7" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
          <circle cx="27" cy="11" r="2.2" fill="#FFFFFF" />
        </svg>
      );

    case 'sounds':
      return (
        <svg {...base}>
          <defs>
            <linearGradient id={`Snd-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <path d="M5 15 H12 L22 7 V33 L12 25 H5 Z" fill={`url(#Snd-${uid})`} stroke="#1E3A8A" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M26 14 C29 17 29 23 26 26" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M30 10 C35 15 35 25 30 30" fill="none" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'performance':
      return (
        <svg {...base}>
          <circle cx="20" cy="20" r="14" fill="#F8FAFC" stroke="#2563EB" strokeWidth="2.2" />
          <path d="M10 24 A11 11 0 1 1 30 24" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 10 A11 11 0 0 1 30 24" fill="none" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
          <line x1="20" y1="22" x2="27" y2="13" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20" cy="22" r="2.6" fill="#2563EB" />
        </svg>
      );

    case 'printers':
      return (
        <svg {...base}>
          <rect x="11" y="5" width="18" height="12" fill="#FFFFFF" stroke="#475569" strokeWidth="1.3" />
          <rect x="5" y="16" width="30" height="13" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="1.4" />
          <circle cx="30" cy="21" r="2" fill="#22C55E" />
          <rect x="11" y="25" width="18" height="9" fill="#FFFFFF" stroke="#475569" strokeWidth="1.3" />
          <line x1="14" y1="28" x2="26" y2="28" stroke="#64748B" strokeWidth="1.3" />
        </svg>
      );

    case 'users':
      return (
        <svg {...base}>
          <circle cx="15" cy="14" r="6" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.2" />
          <path d="M5 33 C5 25 25 25 25 33 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.2" />
          <circle cx="27" cy="16" r="5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.1" />
          <path d="M19 33 C19 26.5 35 26.5 35 33 Z" fill="#65A30D" stroke="#365314" strokeWidth="1.2" />
        </svg>
      );

    case 'datetime':
      return (
        <svg {...base}>
          <circle cx="20" cy="20" r="14" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.2" />
          <line x1="20" y1="20" x2="20" y2="11" stroke="#1E3A8A" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="20" y1="20" x2="27" y2="21" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="20" r="2.2" fill="#1E293B" />
        </svg>
      );

    case 'accessibility':
      return (
        <svg {...base}>
          <circle cx="20" cy="20" r="14" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.5" />
          <circle cx="20" cy="11" r="3" fill="#FFFFFF" />
          <path d="M12 17 H28 M20 17 V24 L15 31 M20 24 L25 31" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'mouse':
      return (
        <svg {...base}>
          <rect x="11" y="7" width="18" height="27" rx="9" fill="#F1F5F9" stroke="#334155" strokeWidth="1.5" />
          <line x1="20" y1="7" x2="20" y2="19" stroke="#475569" strokeWidth="1.4" />
          <line x1="11" y1="19" x2="29" y2="19" stroke="#475569" strokeWidth="1.4" />
          <rect x="18.2" y="10.5" width="3.6" height="6" rx="1.6" fill="#2563EB" />
        </svg>
      );

    case 'fonts':
      return (
        <svg {...base}>
          <rect x="6" y="5" width="28" height="30" rx="2" fill="#FEFCE8" stroke="#64748B" strokeWidth="1.4" />
          <text x="11" y="27" fontFamily="Times New Roman, serif" fontSize="20" fontWeight="bold" fill="#1D4ED8">
            A
          </text>
          <text x="23" y="28" fontFamily="Arial, sans-serif" fontSize="14" fontWeight="bold" fill="#0F172A">
            a
          </text>
        </svg>
      );

    case 'keyboard':
      return (
        <svg {...base}>
          <rect x="3" y="12" width="34" height="19" rx="2.5" fill="#E2E8F0" stroke="#334155" strokeWidth="1.4" />
          {[6, 12, 18, 24, 30].map((x) => (
            <rect key={`xk-${x}`} x={x} y="15" width="4" height="4" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
          ))}
          {[7, 13, 19, 25].map((x) => (
            <rect key={`xk2-${x}`} x={x} y="20.5" width="4" height="4" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
          ))}
          <rect x="10" y="26" width="20" height="3" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
        </svg>
      );

    case 'system':
    default:
      return (
        <svg {...base}>
          <rect x="3" y="6" width="26" height="19" rx="2.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.4" />
          <rect x="6" y="9" width="20" height="13" fill="#0EA5E9" />
          <rect x="24" y="15" width="13" height="18" rx="2" fill="#E2E8F0" stroke="#334155" strokeWidth="1.4" />
          <circle cx="30.5" cy="21" r="2.2" fill="#22C55E" />
          <rect x="26.5" y="26" width="8" height="2" fill="#475569" />
        </svg>
      );
  }
};
