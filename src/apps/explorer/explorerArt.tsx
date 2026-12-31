import React from 'react';

/** Tilted 3D-extruded SVG Pie Chart for Windows 98 My Computer Web-View */
export const Win98PieChartSVG: React.FC<{ usedPct: number }> = ({ usedPct }) => {
  const clamped = Math.max(5, Math.min(95, usedPct));
  const angle = (clamped / 100) * Math.PI * 2;
  const rx = 46;
  const ry = 26;
  const cx = 56;
  const cy = 34;
  const ex = cx + rx * Math.cos(angle - Math.PI / 2);
  const ey = cy + ry * Math.sin(angle - Math.PI / 2);
  const large = clamped > 50 ? 1 : 0;

  return (
    <svg width="112" height="76" viewBox="0 0 112 76" aria-label="Drive usage pie chart">
      {/* 3D Cylinder Rim underneath */}
      <ellipse cx={cx} cy={cy + 9} rx={rx} ry={ry} fill="#800080" stroke="#000000" strokeWidth="1" />
      <rect x={cx - rx} y={cy} width={rx * 2} height="9" fill="#800080" />
      <path
        d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L ${cx + rx} ${cy + 9} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy + 9} Z`}
        fill="#0000A0"
        stroke="#000000"
        strokeWidth="1"
      />
      {/* Free space base (magenta) */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FF00FF" stroke="#000000" strokeWidth="1" />
      {/* Used space wedge (royal blue) */}
      <path
        d={`M ${cx} ${cy} L ${cx} ${cy - ry} A ${rx} ${ry} 0 ${large} 1 ${ex} ${ey} Z`}
        fill="#0000FF"
        stroke="#000000"
        strokeWidth="1"
      />
    </svg>
  );
};

export const Win98ItemSVG: React.FC<{
  kind: 'floppy' | 'hdd' | 'cd' | 'control' | 'printers' | 'dialup' | 'folder' | 'file' | 'computer';
  size?: number;
}> = ({ kind, size = 32 }) => {
  switch (kind) {
    case 'floppy':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <rect x="4" y="5" width="22" height="22" fill="#808080" stroke="#000" strokeWidth="1.2" />
          <rect x="8" y="5" width="12" height="8" fill="#E5E5E5" stroke="#000" strokeWidth="1" />
          <rect x="14" y="6.5" width="4" height="5" fill="#404040" />
          <rect x="7" y="16" width="16" height="10" fill="#FFFFFF" stroke="#000" strokeWidth="1" />
          <rect x="9" y="18" width="12" height="2" fill="#000080" />
        </svg>
      );
    case 'hdd':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <polygon points="4,15 14,9 28,15 18,21" fill="#E5E5E5" stroke="#000" strokeWidth="1.2" />
          <polygon points="4,15 18,21 18,26 4,20" fill="#A0A0A0" stroke="#000" strokeWidth="1.2" />
          <polygon points="18,21 28,15 28,20 18,26" fill="#606060" stroke="#000" strokeWidth="1.2" />
          <rect x="20" y="21" width="3" height="2" fill="#00FF00" />
        </svg>
      );
    case 'cd':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <polygon points="4,16 14,10 28,16 18,22" fill="#D4D4D4" stroke="#000" strokeWidth="1.2" />
          <circle cx="19" cy="12" r="8" fill="#A5F3FC" stroke="#000" strokeWidth="1.2" />
          <path d="M19 4 A8 8 0 0 1 27 12 L19 12 Z" fill="#FDE047" opacity="0.65" />
          <circle cx="19" cy="12" r="2.2" fill="#FFFFFF" stroke="#000" strokeWidth="1" />
        </svg>
      );
    case 'control':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <path d="M3 7 H13 L15 10 H28 V25 H3 Z" fill="#FFD966" stroke="#000" strokeWidth="1.2" />
          <circle cx="18" cy="18" r="5" fill="#C0C0C0" stroke="#000" strokeWidth="1.2" />
          <circle cx="18" cy="18" r="2" fill="#000080" />
        </svg>
      );
    case 'printers':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <rect x="8" y="4" width="16" height="8" fill="#FFFFFF" stroke="#000" strokeWidth="1.2" />
          <rect x="4" y="12" width="24" height="11" fill="#C0C0C0" stroke="#000" strokeWidth="1.2" />
          <rect x="8" y="20" width="16" height="7" fill="#FFFFFF" stroke="#000" strokeWidth="1.2" />
          <rect x="22" y="14" width="3" height="2" fill="#00FF00" />
        </svg>
      );
    case 'dialup':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <rect x="4" y="18" width="24" height="7" fill="#C0C0C0" stroke="#000" strokeWidth="1.2" />
          <circle cx="8" cy="21.5" r="1.3" fill="#00FF00" />
          <circle cx="12" cy="21.5" r="1.3" fill="#FF0000" />
          <path d="M9 12 Q16 5 23 12" fill="none" stroke="#000080" strokeWidth="2.4" />
          <rect x="14" y="12" width="4" height="6" fill="#000080" />
        </svg>
      );
    case 'computer':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <rect x="5" y="4" width="22" height="16" fill="#E5E5E5" stroke="#000" strokeWidth="1.3" />
          <rect x="8" y="7" width="16" height="10" fill="#008080" stroke="#000" strokeWidth="1" />
          <rect x="11" y="20" width="10" height="3" fill="#808080" stroke="#000" strokeWidth="1" />
          <rect x="4" y="23" width="24" height="5" fill="#C0C0C0" stroke="#000" strokeWidth="1.3" />
          <rect x="19" y="25" width="5" height="1.5" fill="#008000" />
        </svg>
      );
    case 'folder':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <path d="M3 8 H13 L15 11 H28 V26 H3 Z" fill="#FBBF24" stroke="#000" strokeWidth="1.2" />
          <rect x="4" y="12" width="23" height="13" fill="#FDE047" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <polygon points="6,4 20,4 26,10 26,28 6,28" fill="#FFFFFF" stroke="#000" strokeWidth="1.2" />
          <line x1="9" y1="13" x2="22" y2="13" stroke="#808080" strokeWidth="1.5" />
          <line x1="9" y1="18" x2="22" y2="18" stroke="#808080" strokeWidth="1.5" />
          <line x1="9" y1="23" x2="17" y2="23" stroke="#808080" strokeWidth="1.5" />
        </svg>
      );
  }
};

export const WinXPItemSVG: React.FC<{
  kind: 'hdd' | 'floppy' | 'cd' | 'docs' | 'shared' | 'folder' | 'file';
  size?: number;
}> = ({ kind, size = 44 }) => {
  switch (kind) {
    case 'hdd':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id="xp-hdd-top" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <polygon points="6,23 22,12 42,22 26,33" fill="url(#xp-hdd-top)" stroke="#475569" strokeWidth="1.3" />
          <polygon points="6,23 26,33 26,39 6,29" fill="#CBD5E1" stroke="#475569" strokeWidth="1.3" />
          <polygon points="26,33 42,22 42,28 26,39" fill="#64748B" stroke="#334155" strokeWidth="1.3" />
          <circle cx="31" cy="31" r="2.2" fill="#22C55E" />
        </svg>
      );
    case 'floppy':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="8" y="8" width="32" height="32" rx="3" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.5" />
          <rect x="14" y="8" width="18" height="11" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
          <rect x="12" y="24" width="24" height="14" rx="1" fill="#FFFFFF" />
        </svg>
      );
    case 'cd':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <polygon points="6,25 22,15 42,25 26,35" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
          <circle cx="28" cy="18" r="12" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
          <path d="M28 6 A12 12 0 0 1 40 18 L28 18 Z" fill="#FDE047" opacity="0.6" />
          <circle cx="28" cy="18" r="3.2" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1" />
        </svg>
      );
    case 'docs':
    case 'shared':
    case 'folder':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <path
            d="M5 12 H18 L21 16 H42 V38 H5 Z"
            fill={kind === 'shared' ? '#FBBF24' : '#FCD34D'}
            stroke="#B45309"
            strokeWidth="1.4"
          />
          <rect x="6" y="18" width="35" height="19" rx="1.5" fill="#FDE68A" />
          {kind === 'docs' && <rect x="12" y="22" width="12" height="11" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1" />}
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <polygon points="10,6 30,6 38,14 38,42 10,42" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
          <line x1="15" y1="20" x2="33" y2="20" stroke="#94A3B8" strokeWidth="2" />
          <line x1="15" y1="27" x2="33" y2="27" stroke="#94A3B8" strokeWidth="2" />
          <line x1="15" y1="34" x2="26" y2="34" stroke="#94A3B8" strokeWidth="2" />
        </svg>
      );
  }
};

export const AeroDriveSVG: React.FC<{ hasWinBadge?: boolean; isOptical?: boolean; size?: number }> = ({
  hasWinBadge,
  isOptical,
  size = 46,
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="aero-hdd" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
    </defs>
    <polygon points="5,23 21,12 43,23 27,34" fill="url(#aero-hdd)" stroke="#475569" strokeWidth="1.2" />
    <polygon points="5,23 27,34 27,39 5,28" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
    <polygon points="27,34 43,23 43,28 27,39" fill="#475569" stroke="#334155" strokeWidth="1.2" />
    <rect x="29" y="30" width="4" height="2.2" fill="#38BDF8" />
    {isOptical && (
      <>
        <circle cx="29" cy="17" r="10" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.2" />
        <circle cx="29" cy="17" r="2.5" fill="#FFFFFF" />
      </>
    )}
    {hasWinBadge && (
      <g transform="translate(8, 7)">
        <circle cx="8" cy="8" r="8" fill="#0F172A" opacity="0.25" />
        <rect x="2" y="2" width="5.5" height="5.5" rx="1" fill="#F25022" />
        <rect x="8.5" y="2" width="5.5" height="5.5" rx="1" fill="#7FBA00" />
        <rect x="2" y="8.5" width="5.5" height="5.5" rx="1" fill="#00A4EF" />
        <rect x="8.5" y="8.5" width="5.5" height="5.5" rx="1" fill="#FFB900" />
      </g>
    )}
  </svg>
);

export const AeroCapacityBar: React.FC<{ pct: number; flat?: boolean; rounded?: boolean }> = ({
  pct,
  flat,
  rounded,
}) => {
  const isDanger = pct > 90;
  const fill = isDanger
    ? '#DA2626'
    : flat
      ? rounded
        ? '#0067C0'
        : '#26A0DA'
      : 'linear-gradient(180deg, #6CE3FF 0%, #1993C6 48%, #0E6D9C 52%, #26A0DA 100%)';

  return (
    <div
      className={`w-full overflow-hidden border ${
        rounded
          ? 'h-[5px] rounded-full bg-slate-300/60 border-transparent'
          : flat
            ? 'h-[12px] bg-[#E6E6E6] border-[#BCBCBC]'
            : 'h-[13px] rounded-[2px] bg-[#E6E6E6] border-[#A9A9A9] shadow-inner'
      }`}
    >
      <div
        className="h-full relative"
        style={{
          width: `${Math.max(4, Math.min(100, pct))}%`,
          background: fill,
        }}
      >
        {!flat && <div className="absolute inset-x-0 top-0 h-[3px] bg-white/45" />}
      </div>
    </div>
  );
};

export const Win10FolderSVG: React.FC<{
  variant: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
  size?: number;
}> = ({ variant, size = 34 }) => {
  const colors: Record<typeof variant, { main: string; tab: string }> = {
    desktop: { main: '#2BBBAD', tab: '#00897B' },
    documents: { main: '#E2E8F0', tab: '#94A3B8' },
    downloads: { main: '#38BDF8', tab: '#0284C7' },
    music: { main: '#EC4899', tab: '#BE185D' },
    pictures: { main: '#0EA5E9', tab: '#0369A1' },
    videos: { main: '#8B5CF6', tab: '#6D28D9' },
  };
  const c = colors[variant];
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <path d="M3 8 H14 L17 11 H33 V29 H3 Z" fill={c.tab} />
      <rect x="3" y="12" width="30" height="17" fill={c.main} />
      <rect x="19" y="16" width="11" height="10" rx="1.5" fill="rgba(255,255,255,0.88)" />
      {variant === 'downloads' && <path d="M24.5 18 V23 M22.5 21 L24.5 23.5 L26.5 21" stroke="#0284C7" strokeWidth="1.6" fill="none" />}
      {variant === 'desktop' && <rect x="21" y="18" width="7" height="5" fill="#00897B" />}
      {variant === 'documents' && <path d="M21 19 H28 M21 22 H26" stroke="#475569" strokeWidth="1.4" />}
      {variant === 'music' && <circle cx="24.5" cy="22.5" r="2" fill="#BE185D" />}
      {variant === 'pictures' && <polygon points="20,24 23,20 26,23 28,21 29,24" fill="#0284C7" />}
      {variant === 'videos' && <polygon points="22.5,18.5 27.5,21 22.5,23.5" fill="#6D28D9" />}
    </svg>
  );
};

export const Win10DriveSVG: React.FC<{ hasWinBadge?: boolean; size?: number }> = ({ hasWinBadge, size = 42 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="6" y="18" width="36" height="14" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
    <rect x="6" y="27" width="36" height="5" fill="#64748B" />
    <rect x="10" y="29" width="6" height="1.8" fill="#38BDF8" />
    {hasWinBadge && (
      <g transform="translate(8, 7)">
        <polygon points="0,3 6,2 6,7.5 0,7.5" fill="#00A4EF" />
        <polygon points="7,1.8 14,0.8 14,7.5 7,7.5" fill="#00A4EF" />
        <polygon points="0,8.5 6,8.5 6,14 0,13" fill="#00A4EF" />
        <polygon points="7,8.5 14,8.5 14,15 7,14" fill="#00A4EF" />
      </g>
    )}
  </svg>
);

export const Win11DriveSVG: React.FC<{ hasWinBadge?: boolean; size?: number }> = ({ hasWinBadge, size = 44 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="5" y="17" width="38" height="15" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
    <rect x="5" y="26" width="38" height="6" rx="2" fill="#475569" />
    <circle cx="37" cy="29" r="1.5" fill="#38BDF8" />
    {hasWinBadge && (
      <g transform="translate(8, 5)">
        <rect x="0" y="0" width="6.5" height="6.5" rx="1" fill="#38BDF8" />
        <rect x="7.5" y="0" width="6.5" height="6.5" rx="1" fill="#38BDF8" opacity="0.9" />
        <rect x="0" y="7.5" width="6.5" height="6.5" rx="1" fill="#38BDF8" opacity="0.9" />
        <rect x="7.5" y="7.5" width="6.5" height="6.5" rx="1" fill="#38BDF8" opacity="0.8" />
      </g>
    )}
  </svg>
);

export const OpticalDriveSVG: React.FC<{ size?: number; modern?: boolean }> = ({ size = 40, modern = false }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="6" y="21" width="36" height="16" rx={modern ? 3 : 1} fill={modern ? '#CBD5E1' : '#C0C0C0'} stroke="#475569" strokeWidth="1.4" />
    <rect x="9" y="29" width="30" height="5" rx="1" fill="#475569" />
    <circle cx="35" cy="31.5" r="1.4" fill="#22C55E" />
    <circle cx="24" cy="18" r="13.5" fill="#E0F2FE" stroke="#64748B" strokeWidth="1.3" />
    <path d="M24 4.5 A13.5 13.5 0 0 1 36 12 L24 18 Z" fill="#38BDF8" opacity="0.55" />
    <path d="M24 31.5 A13.5 13.5 0 0 1 12 24 L24 18 Z" fill="#C084FC" opacity="0.45" />
    <circle cx="24" cy="18" r="4.2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
  </svg>
);

export const UsbDriveSVG: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="16" y="6" width="16" height="11" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
    <rect x="19" y="9" width="3.5" height="4" fill="#475569" />
    <rect x="25.5" y="9" width="3.5" height="4" fill="#475569" />
    <rect x="12" y="17" width="24" height="24" rx="4" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="1.4" />
    <rect x="18" y="22" width="12" height="10" rx="1.5" fill="#38BDF8" opacity="0.65" />
    <circle cx="24" cy="36" r="1.8" fill="#A7F3D0" />
  </svg>
);

export const FloppyDriveSVG: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M8 6 H36 L42 12 V42 H8 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
    <rect x="14" y="6" width="18" height="13" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
    <rect x="23" y="8" width="5" height="9" fill="#1E293B" />
    <rect x="12" y="24" width="24" height="15" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
    <line x1="15" y1="29" x2="33" y2="29" stroke="#94A3B8" strokeWidth="1.3" />
    <line x1="15" y1="34" x2="29" y2="34" stroke="#94A3B8" strokeWidth="1.3" />
  </svg>
);
