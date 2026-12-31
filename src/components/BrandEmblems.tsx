/**
 * Phase 6A-3B: Reusable Official Inline-SVG Brand & Technical Stack Emblems
 * - 100% pure inline SVG (zero external URLs, zero images, zero Unicode emojis).
 * - Unique `useId()` gradient/filter IDs per instance so `<defs>` never collide.
 * - Includes:
 *   * `<MicrosoftOfficialLogo />` (exact sharp 2x2 #F25022/#7FBA00/#00A4EF/#FFB900 mark)
 *   * `<MicrosoftCopyrightBadge />` (compact clickable attribution lockup)
 *   * `<ClaudeOfficialLogo />` (Anthropic 12-ray organic starburst in Warm Terracotta #D97757)
 *   * `<GeminiOfficialLogo variant="neon" | "carbon" />` (Google Gemini 4-point curved spark)
 *   * `<AntigravityOfficialLogo />` (Google Antigravity ascending curved Arch logomark)
 *   * `<TechStackIcon />` (8 bespoke inline-SVG tech glyphs for the 4x2 telemetry grid)
 */
import React, { useId } from 'react';

export interface LogoProps {
  size?: number;
  className?: string;
}

/** Exact sharp-cornered (`rx=0`) 2x2 Microsoft corporate mark. */
export const MicrosoftOfficialLogo: React.FC<LogoProps> = ({ size = 16, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect x="1" y="1" width="10" height="10" rx="0" fill="#F25022" />
    <rect x="13" y="1" width="10" height="10" rx="0" fill="#7FBA00" />
    <rect x="1" y="13" width="10" height="10" rx="0" fill="#00A4EF" />
    <rect x="13" y="13" width="10" height="10" rx="0" fill="#FFB900" />
  </svg>
);

export interface MicrosoftCopyrightBadgeProps {
  isFa: boolean;
  compact?: boolean;
  sharp?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Compact Microsoft copyright & non-commercial simulation attribution pill. */
export const MicrosoftCopyrightBadge: React.FC<MicrosoftCopyrightBadgeProps> = ({
  isFa,
  compact = false,
  sharp = false,
  onClick,
  className = '',
}) => {
  const radius = sharp ? 'rounded-none' : 'rounded-full';
  const baseCls = `inline-flex items-center gap-1.5 border border-white/18 bg-white/[0.06] text-slate-200 font-semibold whitespace-nowrap ${
    compact ? 'px-2 py-0.5 text-[9.5px]' : 'px-2.5 py-1 text-[10px]'
  } ${radius} ${className}`;

  const content = (
    <>
      <MicrosoftOfficialLogo size={compact ? 11 : 13} className="shrink-0" />
      <span>{isFa ? '© مایکروسافت · شبیه‌سازی' : '© Microsoft · Fan Sim'}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        data-testid="ms-copyright-badge"
        onClick={onClick}
        title={isFa ? 'مشاهده اطلاعیه حق نشر و درباره موزه' : 'View Microsoft Copyright Notice & About'}
        className={`${baseCls} hover:bg-white/[0.14] hover:border-white/35 cursor-pointer transition-colors`}
      >
        {content}
      </button>
    );
  }

  return (
    <span data-testid="ms-copyright-badge" className={baseCls}>
      {content}
    </span>
  );
};

/** Authentic Anthropic Claude 12-ray organic starburst/sunburst in Warm Terracotta (#D97757). */
export const ClaudeOfficialLogo: React.FC<LogoProps> = ({ size = 24, className = '' }) => {
  // 12 slightly varied radial lengths/angles for organic sunburst feel
  const rays: Array<{ ang: number; len: number; width: number }> = [
    { ang: -90, len: 10.6, width: 2.1 },
    { ang: -58, len: 9.7, width: 1.85 },
    { ang: -28, len: 10.3, width: 2.0 },
    { ang: 2, len: 9.6, width: 1.85 },
    { ang: 31, len: 10.5, width: 2.05 },
    { ang: 61, len: 9.8, width: 1.9 },
    { ang: 91, len: 10.4, width: 2.05 },
    { ang: 120, len: 9.5, width: 1.85 },
    { ang: 151, len: 10.5, width: 2.0 },
    { ang: 181, len: 9.8, width: 1.9 },
    { ang: 211, len: 10.4, width: 2.0 },
    { ang: 241, len: 9.6, width: 1.85 },
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g stroke="#D97757" strokeLinecap="round">
        {rays.map((ray, idx) => {
          const rad = (ray.ang * Math.PI) / 180;
          const x2 = 12 + Math.cos(rad) * ray.len;
          const y2 = 12 + Math.sin(rad) * ray.len;
          return (
            <line
              key={idx}
              x1="12"
              y1="12"
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              strokeWidth={ray.width}
            />
          );
        })}
      </g>
      <circle cx="12" cy="12" r="3.45" fill="#D97757" />
      <circle cx="12" cy="12" r="1.5" fill="#F29E82" opacity="0.55" />
    </svg>
  );
};

/** Authentic Google Gemini curved four-pointed spark star (`neon` or metallic `carbon`). */
export const GeminiOfficialLogo: React.FC<LogoProps & { variant: 'neon' | 'carbon' }> = ({
  variant,
  size = 24,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `gemini-grad-${variant}-${uid}`;
  const sheenId = `gemini-sheen-${variant}-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {variant === 'neon' ? (
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4285F4" />
            <stop offset="48%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        ) : (
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="46%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
        )}
        <radialGradient id={sheenId} cx="38%" cy="32%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={variant === 'neon' ? '0.68' : '0.82'} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M12 1C12.35 7.2 16.8 11.65 23 12C16.8 12.35 12.35 16.8 12 23C11.65 16.8 7.2 12.35 1 12C7.2 11.65 11.65 7.2 12 1Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M12 1C12.35 7.2 16.8 11.65 23 12C16.8 12.35 12.35 16.8 12 23C11.65 16.8 7.2 12.35 1 12C7.2 11.65 11.65 7.2 12 1Z"
        fill={`url(#${sheenId})`}
      />
      {variant === 'carbon' && (
        <path
          d="M12 1.6C12.35 7.4 16.6 11.65 22.4 12C16.6 12.35 12.35 16.6 12 22.4C11.65 16.6 7.4 12.35 1.6 12C7.4 11.65 11.65 7.4 12 1.6Z"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.6"
        />
      )}
    </svg>
  );
};

/** Authentic Google Antigravity ascending curved Arch (`A`-arch) logomark. */
export const AntigravityOfficialLogo: React.FC<LogoProps> = ({ size = 24, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `ag-arch-${uid}`;
  const coreId = `ag-core-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="21" x2="20" y2="3" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="52%" stopColor="#60CDFF" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <radialGradient id={coreId} cx="50%" cy="30%" r="48%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ascending curved vaulted A-arch ribbon */}
      <path
        d="M3.2 20.5C6.2 13.8 8.7 4 12 4C15.3 4 17.8 13.8 20.8 20.5H17.1C15.1 15.1 13.7 8.4 12 8.4C10.3 8.4 8.9 15.1 6.9 20.5H3.2Z"
        fill={`url(#${gradId})`}
      />
      {/* Floating inner antigravity horizon curve */}
      <path
        d="M8.6 15.6C9.7 14.3 10.8 13.6 12 13.6C13.2 13.6 14.3 14.3 15.4 15.6"
        stroke="#FFFFFF"
        strokeWidth="1.65"
        strokeLinecap="round"
        opacity="0.92"
      />
      <circle cx="12" cy="5.8" r="2.6" fill={`url(#${coreId})`} />
    </svg>
  );
};

/** Bespoke inline-SVG icons for the 8 Tech Stack glass cards in AboutModal v4.5. */
export const TechStackIcon: React.FC<{ name: string; color?: string; size?: number }> = ({
  name,
  color = '#38BDF8',
  size = 16,
}) => {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  const key = name.toLowerCase();

  if (key.includes('react')) {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="2.1" fill={color} stroke="none" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
      </svg>
    );
  }
  if (key.includes('typescript')) {
    return (
      <svg {...base}>
        <rect x="3" y="3" width="18" height="18" rx="3" fill={`${color}20`} />
        <path d="M7.5 10h5M10 10v6.5" strokeWidth="1.9" />
        <path d="M16.8 11.4c-.6-.6-1.5-.8-2.3-.5-.8.3-1 1.4-.2 2l1.6.9c.8.5.7 1.8-.2 2.2-.9.4-2 .1-2.5-.5" strokeWidth="1.65" />
      </svg>
    );
  }
  if (key.includes('tailwind')) {
    return (
      <svg {...base}>
        <path d="M6.5 10.5c1.1-2.4 2.7-3.5 4.8-3.5 2.7 0 3.2 2 4.7 2.4 1.2.3 2.3-.1 3.3-1.3-1.1 2.4-2.7 3.5-4.8 3.5-2.7 0-3.2-2-4.7-2.4-1.2-.3-2.3.1-3.3 1.3Z" fill={`${color}28`} />
        <path d="M4.5 16.5c1.1-2.4 2.7-3.5 4.8-3.5 2.7 0 3.2 2 4.7 2.4 1.2.3 2.3-.1 3.3-1.3-1.1 2.4-2.7 3.5-4.8 3.5-2.7 0-3.2-2-4.7-2.4-1.2-.3-2.3.1-3.3 1.3Z" fill={`${color}18`} />
      </svg>
    );
  }
  if (key.includes('vite')) {
    return (
      <svg {...base}>
        <polygon points="13,2 4.5,13 11,13 10.5,22 19.5,10.5 13,10.5" fill={`${color}28`} />
      </svg>
    );
  }
  if (key.includes('canvas')) {
    return (
      <svg {...base}>
        <rect x="3" y="4" width="18" height="14" rx="2" fill={`${color}18`} />
        <path d="M6.5 13.5c2-3.5 4-4.5 5.8-1.8 1.5 2.2 3.2 1.2 5.2-2.7" />
        <path d="M8 20.5h8" />
      </svg>
    );
  }
  if (key.includes('audio') || key.includes('dsp')) {
    return (
      <svg {...base}>
        <line x1="4" y1="10" x2="4" y2="14" strokeWidth="2.1" />
        <line x1="8" y1="6.5" x2="8" y2="17.5" strokeWidth="2.1" />
        <line x1="12" y1="4" x2="12" y2="20" strokeWidth="2.1" />
        <line x1="16" y1="7.5" x2="16" y2="16.5" strokeWidth="2.1" />
        <line x1="20" y1="10.5" x2="20" y2="13.5" strokeWidth="2.1" />
      </svg>
    );
  }
  if (key.includes('indexeddb')) {
    return (
      <svg {...base}>
        <ellipse cx="12" cy="6" rx="7.5" ry="2.8" fill={`${color}22`} />
        <path d="M4.5 6v6c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8V6" />
        <path d="M4.5 12v6c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-6" />
      </svg>
    );
  }
  // Shared VFS Drive / Partition
  return (
    <svg {...base}>
      <rect x="3" y="5" width="18" height="14" rx="2" fill={`${color}18`} />
      <path d="M3 13h18" />
      <circle cx="7.5" cy="16" r="1.2" fill={color} stroke="none" />
      <path d="M11 16h6" />
      <path d="M7.5 9h5" />
    </svg>
  );
};
