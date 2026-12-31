import React from 'react';

export const YouTube2009LogoSvg: React.FC = () => (
  <svg width="112" height="36" viewBox="0 0 112 36" aria-label="YouTube Broadcast Yourself">
    <text x="2" y="21" fontSize="18" fontWeight="900" fill="#111111" fontFamily="Arial, sans-serif" letterSpacing="-0.5">
      You
    </text>
    <rect x="37" y="4" width="52" height="22" rx="6" fill="url(#yt09Red)" stroke="#990000" strokeWidth="1" />
    <text x="63" y="21" textAnchor="middle" fontSize="17" fontWeight="900" fill="#FFFFFF" fontFamily="Arial, sans-serif" letterSpacing="-0.4">
      Tube
    </text>
    <text x="3" y="34" fontSize="7.2" fill="#555555" fontFamily="Arial, sans-serif" fontWeight="700">
      Broadcast Yourself™
    </text>
    <defs>
      <linearGradient id="yt09Red" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F03838" />
        <stop offset="55%" stopColor="#CC0000" />
        <stop offset="100%" stopColor="#990000" />
      </linearGradient>
    </defs>
  </svg>
);

export const YtStarSvg: React.FC<{ filled: boolean; size?: number }> = ({ filled, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
    <polygon
      points="9,1.2 11.4,6.1 16.8,6.8 12.9,10.6 13.9,16 9,13.4 4.1,16 5.1,10.6 1.2,6.8 6.6,6.1"
      fill={filled ? '#F5C518' : '#E2E8F0'}
      stroke={filled ? '#B45309' : '#94A3B8'}
      strokeWidth="1.1"
    />
  </svg>
);

export const WikipediaPuzzleGlobeSvg: React.FC<{ size?: number }> = ({ size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 60 60" aria-label="Wikipedia">
    <circle cx="30" cy="30" r="24" fill="#E5E7EB" stroke="#6B7280" strokeWidth="1.6" />
    <path d="M12 22c8-5 28-5 36 0M10 34c10 4 30 4 40 0M24 7c-4 14-4 32 0 46M36 7c4 14 4 32 0 46" fill="none" stroke="#9CA3AF" strokeWidth="1.2" />
    <text x="19" y="21" fontSize="9" fontFamily="Georgia, serif" fill="#374151" fontWeight="700">W</text>
    <text x="34" y="22" fontSize="8" fontFamily="Georgia, serif" fill="#374151">Ω</text>
    <text x="15" y="34" fontSize="8" fontFamily="Georgia, serif" fill="#374151">و</text>
    <text x="27" y="35" fontSize="9" fontFamily="Georgia, serif" fill="#111827" fontWeight="700">維</text>
    <text x="41" y="34" fontSize="8" fontFamily="Georgia, serif" fill="#374151">Д</text>
    <text x="25" y="47" fontSize="8" fontFamily="Georgia, serif" fill="#374151">A</text>
  </svg>
);

export const Twitter2011BirdSvg: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 28 24" aria-hidden="true">
    <path
      d="M26 5.2a9.8 9.8 0 0 1-2.8.8 4.9 4.9 0 0 0 2.1-2.7 9.6 9.6 0 0 1-3.1 1.2 4.8 4.8 0 0 0-8.2 4.4A13.7 13.7 0 0 1 4 3.8a4.8 4.8 0 0 0 1.5 6.4 4.7 4.7 0 0 1-2.2-.6v.1a4.8 4.8 0 0 0 3.9 4.7 4.9 4.9 0 0 1-2.2.1 4.8 4.8 0 0 0 4.5 3.3A9.7 9.7 0 0 1 2 19.9a13.7 13.7 0 0 0 7.4 2.2c8.9 0 13.8-7.4 13.8-13.8v-.6A9.8 9.8 0 0 0 26 5.2Z"
      fill="#33CCFF"
      stroke="#0284C7"
      strokeWidth="0.7"
    />
  </svg>
);

export const FailWhaleSvg: React.FC = () => (
  <svg width="260" height="160" viewBox="0 0 260 160" aria-label="2011 Fail Whale" className="mx-auto">
    {/* Little orange birds lifting the whale */}
    {[35, 70, 105, 145, 180, 215].map((bx, i) => (
      <g key={bx}>
        <line x1={bx} y1={24 + (i % 2) * 8} x2={125 + (i - 2.5) * 20} y2={82} stroke="#475569" strokeWidth="1" strokeDasharray="2 2" />
        <ellipse cx={bx} cy={22 + (i % 2) * 8} rx="9" ry="5.5" fill="#FB923C" stroke="#9A3412" strokeWidth="1" />
        <polygon points={`${bx + 8},${22 + (i % 2) * 8} ${bx + 13},${20 + (i % 2) * 8} ${bx + 12},${24 + (i % 2) * 8}`} fill="#FACC15" />
      </g>
    ))}
    {/* Big friendly blue whale */}
    <path
      d="M52 104 C 52 70, 118 58, 178 72 C 202 78, 216 90, 224 72 C 232 82, 230 98, 212 108 C 228 118, 218 130, 198 114 C 170 132, 92 134, 52 104 Z"
      fill="#38BDF8"
      stroke="#0369A1"
      strokeWidth="2"
    />
    {/* Whale belly stripes */}
    <path d="M62 110 C 98 126, 152 126, 186 112" fill="none" stroke="#E0F2FE" strokeWidth="6" strokeLinecap="round" />
    {/* Cheerful eye & water spout */}
    <circle cx="88" cy="96" r="3" fill="#0F172A" />
    <path d="M84 68 C 78 52, 68 56, 72 60 M84 68 C 90 52, 100 56, 96 60" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    {/* Soft sky waves */}
    <path d="M18 144 Q 44 134 70 144 T 122 144 T 174 144 T 226 144" fill="none" stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
  </svg>
);

export const RetroCharacterAvatar: React.FC<{
  kind: 'rover' | 'clippy' | 'bill' | 'tom' | 'user';
  size?: number;
}> = ({ kind, size = 34 }) => {
  const palette: Record<string, { bg: string; fg: string; glyph: string }> = {
    rover: { bg: '#FBBF24', fg: '#78350F', glyph: 'R' },
    clippy: { bg: '#CBD5E1', fg: '#1E293B', glyph: 'C' },
    bill: { bg: '#1D4ED8', fg: '#FFFFFF', glyph: 'B' },
    tom: { bg: '#334155', fg: '#FFFFFF', glyph: 'T' },
    user: { bg: '#3B5998', fg: '#FFFFFF', glyph: 'U' },
  };
  const p = palette[kind] ?? palette.user;
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0 border border-black/25" aria-hidden="true">
      <rect width="36" height="36" fill={p.bg} />
      {kind === 'rover' ? (
        <>
          <ellipse cx="18" cy="20" rx="10" ry="9" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" />
          <circle cx="14" cy="18" r="1.5" fill="#1E293B" />
          <circle cx="22" cy="18" r="1.5" fill="#1E293B" />
          <ellipse cx="18" cy="23" rx="2.5" ry="1.8" fill="#1E293B" />
        </>
      ) : kind === 'clippy' ? (
        <>
          <path d="M13 24V12a5 5 0 0 1 10 0v13a3 3 0 0 1-6 0V14" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.2" fill="#FFFFFF" stroke="#000" strokeWidth="0.8" />
          <circle cx="22" cy="14" r="2.2" fill="#FFFFFF" stroke="#000" strokeWidth="0.8" />
        </>
      ) : (
        <text x="18" y="24" textAnchor="middle" fontSize="18" fontWeight="900" fill={p.fg} fontFamily="Arial, sans-serif">
          {p.glyph}
        </text>
      )}
    </svg>
  );
};
