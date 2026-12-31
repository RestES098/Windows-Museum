import React from 'react';

export interface IgArtPostDef {
  id: string;
  eraLabel: string;
  titleEn: string;
  titleFa: string;
  captionEn: string;
  captionFa: string;
  likes: number;
  renderSvg: () => React.ReactNode;
}

export const IG_ERA_ARTWORKS: IgArtPostDef[] = [
  {
    id: 'crt98',
    eraLabel: 'Win 95/98',
    titleEn: 'Win95/98 CRT Midnight Glow',
    titleFa: 'درخشش شبانه مانیتور CRT ویندوز ۹۸',
    captionEn: 'Beige CRT glow, 56k dial-up hum, and pure late-90s magic. #Windows98 #RetroTech',
    captionFa: 'نور مانیتور بژ CRT، صدای مودم ۵۶K و حس ناب اواخر دهه ۷۰ شمسی.',
    likes: 1842,
    renderSvg: () => (
      <svg viewBox="0 0 320 240" className="w-full h-full block" aria-label="Win95/98 CRT Midnight Glow">
        <defs>
          <radialGradient id="crtGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect width="320" height="240" fill="url(#crtGlow)" />
        <rect x="0" y="182" width="320" height="58" fill="#1E293B" />
        <rect x="78" y="34" width="164" height="122" rx="8" fill="#E5E0C8" stroke="#64748B" strokeWidth="3" />
        <rect x="94" y="48" width="132" height="90" rx="3" fill="#008080" />
        <rect x="108" y="64" width="54" height="36" fill="#C0C0C0" stroke="#000" strokeWidth="1" />
        <rect x="108" y="64" width="54" height="8" fill="#000080" />
        <rect x="94" y="126" width="132" height="12" fill="#C0C0C0" />
        <rect x="96" y="128" width="24" height="8" fill="#9CA3AF" stroke="#000" strokeWidth="0.6" />
        <rect x="132" y="156" width="56" height="14" fill="#D6D3C4" />
        <rect x="104" y="170" width="112" height="14" fill="#E5E0C8" stroke="#64748B" strokeWidth="1.5" />
        <rect x="120" y="196" width="120" height="16" rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <circle cx="228" cy="147" r="2.2" fill="#22C55E" />
      </svg>
    ),
  },
  {
    id: 'xpbliss',
    eraLabel: 'Win XP',
    titleEn: 'XP Bliss Golden Hour',
    titleFa: 'ساعت طلایی تپه Bliss در ویندوز XP',
    captionEn: 'Still the most viewed photograph in computing history — Luna Blue forever. #WindowsXP',
    captionFa: 'ماندگارترین تصویر پس‌زمینه تاریخ رایانه با تم Luna Blue.',
    likes: 4120,
    renderSvg: () => (
      <svg viewBox="0 0 320 240" className="w-full h-full block" aria-label="XP Bliss Golden Hour">
        <defs>
          <linearGradient id="xpSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="65%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
          <linearGradient id="xpHill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#84CC16" />
            <stop offset="100%" stopColor="#3F6212" />
          </linearGradient>
        </defs>
        <rect width="320" height="240" fill="url(#xpSky)" />
        <ellipse cx="80" cy="52" rx="48" ry="14" fill="#FFFFFF" opacity="0.88" />
        <ellipse cx="224" cy="64" rx="64" ry="16" fill="#FFFFFF" opacity="0.78" />
        <path d="M0 132 Q105 90 218 148 T320 124 V240 H0 Z" fill="url(#xpHill)" />
        <path d="M0 162 Q150 120 320 176 V240 H0 Z" fill="#4D7C0F" opacity="0.75" />
        <rect x="0" y="216" width="320" height="24" fill="#245EDC" />
        <rect x="0" y="216" width="76" height="24" rx="0" fill="#3B9B3A" />
        <text x="18" y="232" fontSize="11" fontWeight="700" fontStyle="italic" fill="#FFFFFF" fontFamily="Tahoma, sans-serif">start</text>
      </svg>
    ),
  },
  {
    id: 'vistaaurora',
    eraLabel: 'Vista',
    titleEn: 'Vista Obsidian Aurora',
    titleFa: 'شفق آبسیدین ویندوز ویستا',
    captionEn: 'Obsidian Aero Glass and the bold leap into GPU-composited desktops. #WindowsVista',
    captionFa: 'شیشه تیره Aero و پرش جسورانه به دسکتاپ‌های شتاب‌یافته گرافیکی.',
    likes: 1290,
    renderSvg: () => (
      <svg viewBox="0 0 320 240" className="w-full h-full block" aria-label="Vista Obsidian Aurora">
        <rect width="320" height="240" fill="#04101A" />
        <path d="M0 180 Q90 60 190 120 T320 40 V150 Q210 195 100 135 T0 210 Z" fill="#0D9488" opacity="0.45" />
        <path d="M0 200 Q110 110 220 160 T320 80 V240 H0 Z" fill="#0284C7" opacity="0.32" />
        <rect x="64" y="54" width="192" height="122" rx="8" fill="#FFFFFF" fillOpacity="0.12" stroke="#5EEAD4" strokeOpacity="0.6" strokeWidth="1.5" />
        <circle cx="160" cy="214" r="14" fill="#0EA5E9" stroke="#99F6E4" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'win7aero',
    eraLabel: 'Win 7',
    titleEn: 'Windows 7 Crystal Aero',
    titleFa: 'بلور شفاف Aero در ویندوز ۷',
    captionEn: 'Peak 2009 serenity: Harmony glass panes, Snap, and Color-Coded IE8 tabs. #Windows7',
    captionFa: 'اوج آرامش ۲۰۰۹: پنجره‌های شفاف، Aero Snap و تب‌های رنگی IE8.',
    likes: 3650,
    renderSvg: () => (
      <svg viewBox="0 0 320 240" className="w-full h-full block" aria-label="Windows 7 Crystal Aero">
        <defs>
          <linearGradient id="w7Bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
        </defs>
        <rect width="320" height="240" fill="url(#w7Bg)" />
        <circle cx="88" cy="90" r="46" fill="#FFFFFF" opacity="0.22" />
        <circle cx="242" cy="146" r="56" fill="#BAE6FD" opacity="0.24" />
        <rect x="52" y="48" width="216" height="136" rx="10" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.5" />
        <line x1="60" y1="54" x2="210" y2="178" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="26" />
        <rect x="0" y="212" width="320" height="28" fill="#0F172A" fillOpacity="0.5" />
      </svg>
    ),
  },
  {
    id: 'win8metro',
    eraLabel: 'Win 8',
    titleEn: 'Windows 8 Swiss Metro',
    titleFa: 'کاشی‌های تیز و هندسی ویندوز ۸',
    captionEn: 'Zero radius, bold flat color blocks, and unapologetic Swiss typography. #Windows8',
    captionFa: 'بدون گوشه گرد، رنگ‌های تخت و تایپوگرافی مدرن سوئیسی.',
    likes: 1520,
    renderSvg: () => (
      <svg viewBox="0 0 320 240" className="w-full h-full block" aria-label="Windows 8 Swiss Metro">
        <rect width="320" height="240" fill="#180052" />
        <rect x="28" y="34" width="118" height="72" fill="#00ABA9" />
        <rect x="156" y="34" width="64" height="72" fill="#D80073" />
        <rect x="230" y="34" width="62" height="72" fill="#F09609" />
        <rect x="28" y="116" width="64" height="72" fill="#1BA1E2" />
        <rect x="102" y="116" width="118" height="72" fill="#60A917" />
        <rect x="230" y="116" width="62" height="72" fill="#E51400" />
        <text x="32" y="218" fontSize="14" fontWeight="300" fill="#FFFFFF" fontFamily="Segoe UI, sans-serif">Start</text>
      </svg>
    ),
  },
  {
    id: 'win11bloom',
    eraLabel: 'Win 11',
    titleEn: 'Windows 11 Fluent Bloom',
    titleFa: 'شکوفه ابریشمی Fluent در ویندوز ۱۱',
    captionEn: 'Silky sapphire petals, Mica translucency, and centered Fluent 2 harmony. #Windows11',
    captionFa: 'گلبرگ‌های ابریشمی، ماده Mica و طراحی متوازن Fluent 2.',
    likes: 2890,
    renderSvg: () => (
      <svg viewBox="0 0 320 240" className="w-full h-full block" aria-label="Windows 11 Fluent Bloom">
        <defs>
          <radialGradient id="w11Bg" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#070B14" />
          </radialGradient>
        </defs>
        <rect width="320" height="240" fill="url(#w11Bg)" />
        <ellipse cx="160" cy="118" rx="74" ry="52" fill="#38BDF8" opacity="0.5" transform="rotate(-18 160 118)" />
        <ellipse cx="160" cy="118" rx="64" ry="42" fill="#6366F1" opacity="0.65" transform="rotate(22 160 118)" />
        <ellipse cx="160" cy="118" rx="44" ry="26" fill="#BAE6FD" opacity="0.7" transform="rotate(-8 160 118)" />
        <rect x="76" y="212" width="168" height="20" rx="10" fill="#FFFFFF" fillOpacity="0.16" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1" />
      </svg>
    ),
  },
];

export const VerifiedBadgeSvg: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-label="Verified">
    <circle cx="8" cy="8" r="7" fill="#0095F6" />
    <path d="M5 8.1 7.1 10.2 11.2 5.9" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GitHubOctocatSvg: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
  </svg>
);

export const AiModelBadgeSvg: React.FC<{ color: string; size?: number }> = ({ color, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 1.5 9.8 6.2 14.5 8 9.8 9.8 8 14.5 6.2 9.8 1.5 8 6.2 6.2Z" fill={color} />
  </svg>
);
