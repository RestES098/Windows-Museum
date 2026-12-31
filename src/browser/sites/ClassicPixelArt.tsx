import React from 'react';

export const NeXTcubeServerSvg: React.FC<{ size?: number }> = ({ size = 96 }) => (
  <svg
    width={size}
    height={Math.round(size * 0.92)}
    viewBox="0 0 96 88"
    aria-label="CERN NeXTcube Server"
    shapeRendering="crispEdges"
  >
    {/* Subtle desk shadow */}
    <rect x="10" y="79" width="76" height="5" fill="#999999" opacity="0.45" />
    {/* Iconic matte-black magnesium NeXTcube chassis */}
    <rect x="16" y="8" width="64" height="68" fill="#18181B" stroke="#000000" strokeWidth="2" />
    <rect x="18" y="10" width="60" height="2" fill="#3F3F46" />
    <rect x="18" y="10" width="2" height="64" fill="#2E2E33" />
    {/* Optical drive slot */}
    <rect x="26" y="22" width="44" height="5" fill="#09090B" stroke="#3F3F46" strokeWidth="1" />
    <rect x="64" y="28" width="6" height="2" fill="#52525B" />
    {/* Power LED */}
    <rect x="26" y="34" width="3" height="3" fill="#22C55E" />
    {/* Famous handwritten red-pen server warning label */}
    <g transform="rotate(-3 48 56)">
      <rect x="25" y="43" width="46" height="24" fill="#FEFCE8" stroke="#71717A" strokeWidth="1" />
      <text x="48" y="52" textAnchor="middle" fontSize="5.2" fontWeight="700" fill="#B91C1C" fontFamily="Georgia, serif">
        This machine is a server.
      </text>
      <text x="48" y="61" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#991B1B" fontFamily="Georgia, serif" textDecoration="underline">
        DO NOT POWER DOWN!!
      </text>
    </g>
    {/* Rubber feet */}
    <rect x="20" y="76" width="10" height="3" fill="#09090B" />
    <rect x="66" y="76" width="10" height="3" fill="#09090B" />
  </svg>
);

export const PixelMailSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="3" width="14" height="10" fill="#FFFFCC" stroke="#333366" strokeWidth="1" />
    <path d="M1 3l7 5 7-5" fill="none" stroke="#333366" strokeWidth="1.2" />
    <rect x="11" y="4" width="3" height="3" fill="#CC0000" />
  </svg>
);

export const PixelFolderSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M1 3h5l2 2h7v8H1V3Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
    <rect x="2" y="6" width="12" height="6" fill="#FEF08A" />
  </svg>
);

export const PixelGlobeSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" fill="#1D4ED8" stroke="#0F172A" strokeWidth="1" />
    <ellipse cx="8" cy="8" rx="3" ry="6.2" fill="none" stroke="#93C5FD" strokeWidth="0.9" />
    <path d="M2 8h12M3 5h10M3 11h10" stroke="#93C5FD" strokeWidth="0.8" />
    <rect x="5" y="4" width="3" height="3" fill="#22C55E" />
    <rect x="9" y="8" width="3" height="3" fill="#22C55E" />
  </svg>
);

export const PixelUnderConstructionSvg: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="2" y="19" width="20" height="3" fill="#1F2937" />
    <path d="M6 19 10 5h4l4 14H6Z" fill="#F97316" stroke="#111827" strokeWidth="1.2" />
    <rect x="8.2" y="10" width="7.6" height="2.4" fill="#FFFFFF" />
    <rect x="6.8" y="14.5" width="10.4" height="2.4" fill="#FFFFFF" />
    <rect x="10" y="3" width="4" height="2" fill="#FACC15" />
  </svg>
);

export const PixelBlinkingNewSvg: React.FC = () => (
  <svg
    width="26"
    height="12"
    viewBox="0 0 26 12"
    className="inline-block align-middle animate-pulse"
    shapeRendering="crispEdges"
    aria-label="NEW!"
  >
    <rect x="0" y="0" width="26" height="12" fill="#FFEB3B" stroke="#CC0000" strokeWidth="1" />
    <text x="13" y="9" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#CC0000" fontFamily="Arial, sans-serif">
      NEW!
    </text>
  </svg>
);

export const PixelEnvelopeClosedSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 14" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="2" width="14" height="10" fill="#FEF08A" stroke="#1E3A5F" strokeWidth="1.1" />
    <path d="M1 2l7 5.5L15 2" fill="#FDE047" stroke="#1E3A5F" strokeWidth="1.1" />
  </svg>
);

export const PixelEnvelopeOpenSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M1 6 8 1l7 5v8H1V6Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
    <rect x="3" y="4" width="10" height="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.8" />
    <path d="M1 6l7 4.5L15 6" fill="none" stroke="#475569" strokeWidth="1" />
  </svg>
);

export const PixelPaperclipSvg: React.FC<{ size?: number }> = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#334155" strokeWidth="1.5" aria-hidden="true">
    <path d="M10.5 4.2v6.6a2.5 2.5 0 0 1-5 0V3.5a1.6 1.6 0 0 1 3.2 0v6.2a.8.8 0 0 1-1.6 0V5" strokeLinecap="round" />
  </svg>
);

export const PixelMsnButterflySvg: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 28 24" aria-hidden="true">
    <path d="M14 11C10 3 2 2 2 8c0 4 5 5 12 4Z" fill="#7FBA00" />
    <path d="M14 11C18 3 26 2 26 8c0 4-5 5-12 4Z" fill="#00A4EF" />
    <path d="M14 12c-5 1-10 4-9 8 1 3 6 1 9-5Z" fill="#FFB900" />
    <path d="M14 12c5 1 10 4 9 8-1 3-6 1-9-5Z" fill="#F25022" />
    <ellipse cx="14" cy="11.5" rx="1.6" ry="5" fill="#1E293B" />
  </svg>
);

export const PixelDownloadArrowSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" shapeRendering="crispEdges" aria-hidden="true">
    <circle cx="9" cy="9" r="8" fill="#15803D" stroke="#052E16" strokeWidth="1" />
    <path d="M9 4v6.5M6 8l3 3.5L12 8M5 13h8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="square" fill="none" />
  </svg>
);

export const PixelStarSvg: React.FC<{ filled?: boolean; size?: number }> = ({
  filled = true,
  size = 11,
}) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
    <polygon
      points="7,1 8.9,4.9 13,5.5 10,8.4 10.7,12.5 7,10.5 3.3,12.5 4,8.4 1,5.5 5.1,4.9"
      fill={filled ? '#F59E0B' : '#E2E8F0'}
      stroke={filled ? '#92400E' : '#94A3B8'}
      strokeWidth="0.9"
    />
  </svg>
);

export const PixelCatSvg: React.FC<{ size?: number }> = ({ size = 84 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" shapeRendering="crispEdges" aria-label="cute_cat_dancing.bmp">
    <rect x="0" y="0" width="40" height="40" fill="#DBEAFE" />
    <rect x="0" y="31" width="40" height="9" fill="#86EFAC" />
    {/* Ears */}
    <rect x="12" y="8" width="4" height="5" fill="#F97316" />
    <rect x="24" y="8" width="4" height="5" fill="#F97316" />
    {/* Head */}
    <rect x="11" y="12" width="18" height="11" fill="#FB923C" />
    {/* Eyes */}
    <rect x="15" y="15" width="2" height="3" fill="#0F172A" />
    <rect x="23" y="15" width="2" height="3" fill="#0F172A" />
    {/* Nose & blush */}
    <rect x="19" y="18" width="2" height="2" fill="#EC4899" />
    <rect x="13" y="19" width="2" height="1.5" fill="#FDA4AF" />
    <rect x="25" y="19" width="2" height="1.5" fill="#FDA4AF" />
    {/* Body & paws */}
    <rect x="13" y="23" width="14" height="9" fill="#F97316" />
    <rect x="15" y="25" width="10" height="6" fill="#FFEDD5" />
    <rect x="9" y="22" width="4" height="3" fill="#FB923C" />
    <rect x="27" y="20" width="4" height="3" fill="#FB923C" />
    {/* Tail */}
    <rect x="27" y="27" width="6" height="2" fill="#EA580C" />
    <rect x="31" y="23" width="2" height="5" fill="#EA580C" />
  </svg>
);

export const RetroMoodAvatarSvg: React.FC<{ mood: string }> = ({ mood }) => {
  const color =
    mood === 'Rad'
      ? '#FF00AA'
      : mood === 'Webmaster'
        ? '#38BDF8'
        : mood === 'Nostalgic'
          ? '#FACC15'
          : '#34D399';
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" shapeRendering="crispEdges" className="shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" fill="#0F172A" stroke={color} strokeWidth="1.2" />
      <rect x="4" y="5" width="2" height="2" fill={color} />
      <rect x="10" y="5" width="2" height="2" fill={color} />
      <rect x="4" y="10" width="8" height="2" fill={color} />
      <rect x="5" y="12" width="6" height="1" fill="#0F172A" />
    </svg>
  );
};

export const Ie6FlyingPaperSvg: React.FC<{ active: boolean }> = ({ active }) => (
  <svg width="260" height="44" viewBox="0 0 260 44" aria-hidden="true" className="w-full max-w-[260px]">
    {/* Classic globe on left */}
    <circle cx="28" cy="22" r="15" fill="#1D4ED8" stroke="#0F172A" strokeWidth="1.2" />
    <ellipse cx="28" cy="22" rx="6.5" ry="14" fill="none" stroke="#93C5FD" strokeWidth="1" />
    <path d="M14 22h28M16 15h24M16 29h24" stroke="#93C5FD" strokeWidth="0.9" />
    <rect x="20" y="13" width="6" height="6" fill="#22C55E" opacity="0.85" />
    <rect x="30" y="23" width="7" height="5" fill="#22C55E" opacity="0.85" />

    {/* Dotted transfer arc */}
    <path d="M52 20 C 100 4, 160 4, 208 20" fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 3" />

    {/* Animated flying document */}
    <g>
      {active && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values="58,14; 105,4; 155,4; 198,16"
          dur="1.05s"
          repeatCount="indefinite"
        />
      )}
      {!active && <animateTransform attributeName="transform" type="translate" values="196,16;196,16" dur="1s" />}
      <rect x="0" y="0" width="13" height="16" fill="#FFFFFF" stroke="#334155" strokeWidth="1" />
      <rect x="2" y="4" width="9" height="1.5" fill="#3B82F6" />
      <rect x="2" y="7" width="9" height="1.2" fill="#94A3B8" />
      <rect x="2" y="10" width="6" height="1.2" fill="#94A3B8" />
    </g>

    {/* Windows yellow folder on right */}
    <path d="M214 14h11l3 3h18v18h-32V14Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
    <rect x="216" y="19" width="28" height="14" fill="#FEF08A" />
  </svg>
);

export interface GoogleThumbDef {
  id: string;
  title: string;
  filename: string;
  dims: string;
  size: string;
  renderSvg: () => React.ReactNode;
}

export const GOOGLE_2003_THUMBS: GoogleThumbDef[] = [
  {
    id: 'bliss',
    title: 'Bliss Hill XP (2001)',
    filename: 'bliss_xp.jpg',
    dims: '800 x 600',
    size: '42k',
    renderSvg: () => (
      <svg viewBox="0 0 120 76" className="w-full h-full">
        <rect width="120" height="76" fill="#3B82F6" />
        <ellipse cx="32" cy="18" rx="18" ry="6" fill="#FFFFFF" opacity="0.88" />
        <ellipse cx="86" cy="22" rx="22" ry="7" fill="#FFFFFF" opacity="0.82" />
        <path d="M0 44 Q42 28 84 48 T120 42 V76 H0 Z" fill="#65A30D" />
        <path d="M0 54 Q52 40 120 60 V76 H0 Z" fill="#4D7C0F" />
      </svg>
    ),
  },
  {
    id: 'rover',
    title: 'Rover Search Companion',
    filename: 'rover_xp.gif',
    dims: '320 x 240',
    size: '18k',
    renderSvg: () => (
      <svg viewBox="0 0 120 76" className="w-full h-full">
        <rect width="120" height="76" fill="#7BA2E7" />
        <ellipse cx="60" cy="42" rx="24" ry="20" fill="#FBBF24" stroke="#78350F" strokeWidth="2" />
        <ellipse cx="38" cy="36" rx="7" ry="14" fill="#D97706" />
        <ellipse cx="82" cy="36" rx="7" ry="14" fill="#D97706" />
        <circle cx="51" cy="38" r="3" fill="#1E293B" />
        <circle cx="69" cy="38" r="3" fill="#1E293B" />
        <ellipse cx="60" cy="48" rx="5" ry="3.5" fill="#1E293B" />
      </svg>
    ),
  },
  {
    id: 'crt',
    title: 'Beige CRT Monitor 15"',
    filename: 'crt_1998.jpg',
    dims: '640 x 480',
    size: '31k',
    renderSvg: () => (
      <svg viewBox="0 0 120 76" className="w-full h-full">
        <rect width="120" height="76" fill="#CBD5E1" />
        <rect x="24" y="8" width="72" height="50" rx="3" fill="#E5E0C8" stroke="#64748B" strokeWidth="2" />
        <rect x="32" y="15" width="56" height="35" fill="#008080" stroke="#334155" strokeWidth="1.5" />
        <rect x="36" y="42" width="48" height="6" fill="#C0C0C0" />
        <rect x="46" y="58" width="28" height="6" fill="#D6D3C4" stroke="#64748B" strokeWidth="1" />
        <rect x="34" y="64" width="52" height="6" fill="#E5E0C8" stroke="#64748B" strokeWidth="1" />
      </svg>
    ),
  },
  {
    id: 'cd98',
    title: 'Windows 98 SE CD-ROM',
    filename: 'win98se_cd.jpg',
    dims: '512 x 512',
    size: '29k',
    renderSvg: () => (
      <svg viewBox="0 0 120 76" className="w-full h-full">
        <rect width="120" height="76" fill="#0F172A" />
        <circle cx="60" cy="38" r="30" fill="#CBD5E1" stroke="#38BDF8" strokeWidth="2" />
        <path d="M60 38 L85 20 A30 30 0 0 1 88 46 Z" fill="#F472B6" opacity="0.55" />
        <path d="M60 38 L32 30 A30 30 0 0 0 38 60 Z" fill="#38BDF8" opacity="0.55" />
        <circle cx="60" cy="38" r="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'pipes',
    title: '3D Pipes Screensaver',
    filename: '3d_pipes.bmp',
    dims: '1024 x 768',
    size: '64k',
    renderSvg: () => (
      <svg viewBox="0 0 120 76" className="w-full h-full">
        <rect width="120" height="76" fill="#000000" />
        <path d="M20 62 V28 H58 V48 H96 V16" fill="none" stroke="#3B82F6" strokeWidth="9" strokeLinejoin="round" />
        <path d="M20 62 V28 H58 V48 H96 V16" fill="none" stroke="#93C5FD" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="20" cy="28" r="6" fill="#EF4444" />
        <circle cx="58" cy="48" r="6" fill="#22C55E" />
      </svg>
    ),
  },
  {
    id: 'floppy',
    title: '3.5" Floppy Disk 1.44MB',
    filename: 'floppy_a.jpg',
    dims: '400 x 400',
    size: '16k',
    renderSvg: () => (
      <svg viewBox="0 0 120 76" className="w-full h-full">
        <rect width="120" height="76" fill="#1E293B" />
        <rect x="33" y="8" width="54" height="60" rx="2" fill="#1D4ED8" stroke="#0F172A" strokeWidth="2" />
        <rect x="44" y="8" width="32" height="20" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <rect x="64" y="12" width="7" height="12" fill="#1D4ED8" />
        <rect x="40" y="38" width="40" height="28" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
        <rect x="44" y="44" width="32" height="2" fill="#3B82F6" />
        <rect x="44" y="50" width="26" height="2" fill="#94A3B8" />
      </svg>
    ),
  },
];
