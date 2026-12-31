/**
 * Phase 5A-R2: Zero-Emoji Bespoke Inline SVG Library for Windows 10 & Windows 11 Settings + Security
 * - Windows 10: Crisp thin-stroke Segoe MDL2 monochrome accent glyphs + Flat Modern Blue Security Shield
 * - Windows 11: Vibrant multi-layer Fluent 2 3D icons + Glossy 3D Gradient Blue Security Shield
 *   + 6 miniature Win 11 Theme preview SVGs + 7 Security Area glyphs
 */
import React, { useId } from 'react';

/* ============================================================================
 * 1. WINDOWS 10 — SEGOE MDL2 THIN-STROKE GLYPHS & FLAT MODERN SECURITY SHIELD
 * ============================================================================ */

export type Win10Mdl2IconKind =
  | 'system'
  | 'devices'
  | 'phone'
  | 'network'
  | 'personalization'
  | 'apps'
  | 'accounts'
  | 'timeLanguage'
  | 'gaming'
  | 'easeOfAccess'
  | 'search'
  | 'privacy'
  | 'updateSecurity'
  | 'classicCP'
  | 'storage'
  | 'sound'
  | 'display'
  | 'multitasking'
  | 'about';

export const Win10Mdl2Icon: React.FC<{
  kind: Win10Mdl2IconKind;
  size?: number;
  className?: string;
  color?: string;
}> = ({ kind, size = 28, className, color = 'currentColor' }) => {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.4,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true,
    className,
  };

  switch (kind) {
    case 'system':
    case 'display':
      return (
        <svg {...p}>
          <rect x="2.5" y="4" width="19" height="12.5" />
          <path d="M8.5 20h7M12 16.5V20" />
        </svg>
      );
    case 'devices':
      return (
        <svg {...p}>
          <rect x="2" y="6" width="13.5" height="9" />
          <path d="M5.5 18h6.5M8.75 15v3" />
          <rect x="17" y="9" width="5" height="10" />
          <path d="M18.5 16.5h2" />
        </svg>
      );
    case 'phone':
      return (
        <svg {...p}>
          <rect x="6.5" y="2.5" width="11" height="19" />
          <path d="M10 18.5h4" />
        </svg>
      );
    case 'network':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
        </svg>
      );
    case 'personalization':
      return (
        <svg {...p}>
          <rect x="2.5" y="4" width="19" height="13" />
          <path d="M2.5 13l5-4 4 3 4-5 6 6" />
          <path d="M9 20h6M12 17v3" />
        </svg>
      );
    case 'apps':
      return (
        <svg {...p}>
          <path d="M4 6h16M4 12h16M4 18h10" />
          <rect x="16.5" y="15.5" width="4" height="4" />
        </svg>
      );
    case 'accounts':
      return (
        <svg {...p}>
          <circle cx="12" cy="8" r="3.6" />
          <path d="M4.5 20c0-4.1 3.4-6.8 7.5-6.8s7.5 2.7 7.5 6.8" />
        </svg>
      );
    case 'timeLanguage':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6.5V12l4 2.5" />
        </svg>
      );
    case 'gaming':
      return (
        <svg {...p}>
          <path d="M6 9h12l2.5 7.5a2 2 0 0 1-3.3 2L15 16H9l-2.2 2.5a2 2 0 0 1-3.3-2L6 9z" />
          <path d="M7.5 12.5h3M9 11v3M15.5 11.8h.1M17.2 13.4h.1" />
        </svg>
      );
    case 'easeOfAccess':
      return (
        <svg {...p}>
          <circle cx="12" cy="5.5" r="2" />
          <path d="M4.5 10h15M12 10v5.5m0 0L8 21m4-5.5L16 21" />
        </svg>
      );
    case 'search':
      return (
        <svg {...p}>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5L21 21" />
        </svg>
      );
    case 'privacy':
      return (
        <svg {...p}>
          <rect x="5" y="10.5" width="14" height="10" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
          <path d="M12 14.5v2.5" />
        </svg>
      );
    case 'updateSecurity':
      return (
        <svg {...p}>
          <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9" />
          <path d="M19.5 4.5V9H15" />
        </svg>
      );
    case 'storage':
      return (
        <svg {...p}>
          <rect x="3" y="6" width="18" height="12" />
          <path d="M3 13h18M17 15.5h.2" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...p}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          <path d="M16 9a4 4 0 0 1 0 6M18.8 6.5a7.5 7.5 0 0 1 0 11" />
        </svg>
      );
    case 'multitasking':
      return (
        <svg {...p}>
          <rect x="2.5" y="5" width="9" height="14" />
          <rect x="12.5" y="5" width="9" height="6.5" />
          <rect x="12.5" y="12.5" width="9" height="6.5" />
        </svg>
      );
    case 'about':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.2" />
        </svg>
      );
    case 'classicCP':
    default:
      return (
        <svg {...p}>
          <rect x="3" y="3.5" width="18" height="17" />
          <path d="M3 8.5h18M8 8.5v12" />
        </svg>
      );
  }
};

/**
 * Historically exact Windows 10 Flat Modern Blue Security Shield SVG
 */
export const Win10SecurityShieldSvg: React.FC<{
  size?: number;
  status?: 'ok' | 'warning' | 'alert';
  className?: string;
}> = ({ size = 40, status = 'ok', className }) => {
  const badgeColor = status === 'alert' ? '#D13438' : status === 'warning' ? '#CA5010' : '#107C10';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      {/* Crisp Flat Modern Windows 10 Two-Tone Shield */}
      <path
        d="M24 4L40 9.5v13.8C40 34.4 33 41.2 24 44.8 15 41.2 8 34.4 8 23.3V9.5L24 4z"
        fill="#0078D7"
      />
      <path
        d="M24 4L40 9.5v13.8C40 34.4 33 41.2 24 44.8V4z"
        fill="#005A9E"
      />
      {/* Flat Inner Border */}
      <path
        d="M24 7.5L36.8 12v11.1c0 9-5.3 14.5-12.8 17.8-7.5-3.3-12.8-8.8-12.8-17.8V12L24 7.5z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />
      <rect x="27" y="27" width="16" height="16" fill={badgeColor} stroke="#FFFFFF" strokeWidth="1.8" />
      {status === 'ok' && (
        <path d="M30.5 35.2l3 3 6-6.2" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="square" />
      )}
      {status === 'warning' && (
        <path d="M35 30.8v5M35 38.4v.4" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="square" />
      )}
      {status === 'alert' && (
        <path d="M31.8 31.8l6.4 6.4M38.2 31.8l-6.4 6.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="square" />
      )}
    </svg>
  );
};

/* ============================================================================
 * 2. WINDOWS 11 — COLORFUL LAYERED FLUENT 2 3D ICONS & GRADIENT SHIELD
 * ============================================================================ */

export type Win11FluentIconKind =
  | 'home'
  | 'system'
  | 'bluetoothDevices'
  | 'network'
  | 'personalization'
  | 'apps'
  | 'accounts'
  | 'timeLanguage'
  | 'gaming'
  | 'accessibility'
  | 'privacySecurity'
  | 'windowsUpdate'
  | 'classicCP'
  | 'storage'
  | 'sound'
  | 'display'
  | 'multitasking'
  | 'about';

export const Win11FluentIcon: React.FC<{
  kind: Win11FluentIconKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 20, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  switch (kind) {
    case 'home':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-h`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60CDFF" />
              <stop offset="100%" stopColor="#0078D4" />
            </linearGradient>
          </defs>
          <path d="M3.5 11.2L12 3.8l8.5 7.4V20a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3.5 20v-8.8z" fill={`url(#${uid}-h)`} />
          <rect x="9.5" y="13.5" width="5" height="8" rx="1" fill="#E0F2FE" />
        </svg>
      );
    case 'system':
    case 'display':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-sy`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <rect x="2" y="3.5" width="20" height="13.5" rx="2.5" fill={`url(#${uid}-sy)`} />
          <rect x="4" y="5.5" width="16" height="9.5" rx="1.2" fill="#BAE6FD" fillOpacity="0.32" />
          <path d="M8 20.5h8" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <rect x="10.5" y="17" width="3" height="3.2" fill="#94A3B8" />
        </svg>
      );
    case 'bluetoothDevices':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" fill="#2563EB" />
          <path d="M8 8.5l8 7-4 4V4.5l4 4-8 7" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'network':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#0284C7" />
          <path d="M2.8 12h18.4M12 2.5a11 11 0 0 1 0 19M12 2.5a11 11 0 0 0 0 19" fill="none" stroke="#BAE6FD" strokeWidth="1.4" />
        </svg>
      );
    case 'personalization':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-p`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EC4899" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="3.5" width="19" height="15" rx="3" fill={`url(#${uid}-p)`} />
          <path d="M13 15l5.5-5.5 2 2L15 17l-2.5.5.5-2.5z" fill="#FEF08A" />
        </svg>
      );
    case 'apps':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3" width="8" height="8" rx="2" fill="#0EA5E9" />
          <rect x="13" y="3" width="8" height="8" rx="2" fill="#6366F1" />
          <rect x="3" y="13" width="8" height="8" rx="2" fill="#10B981" />
          <rect x="13" y="13" width="8" height="8" rx="2" fill="#F59E0B" />
        </svg>
      );
    case 'accounts':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#0EA5E9" />
          <circle cx="12" cy="9.2" r="3.2" fill="#FFFFFF" />
          <path d="M6.5 18.2a6.2 6.2 0 0 1 11 0" fill="#E0F2FE" />
        </svg>
      );
    case 'timeLanguage':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#14B8A6" />
          <circle cx="12" cy="12" r="6.8" fill="#F0FDFA" />
          <path d="M12 7.5V12l3.2 2" stroke="#0F766E" strokeWidth="1.9" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'gaming':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="6" width="19" height="12" rx="5" fill="#10B981" />
          <path d="M6.5 12h4M8.5 10v4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="15.5" cy="11" r="1.2" fill="#FFFFFF" />
          <circle cx="17.5" cy="13.2" r="1.2" fill="#FEF08A" />
        </svg>
      );
    case 'accessibility':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#0078D4" />
          <circle cx="12" cy="7.2" r="1.8" fill="#FFFFFF" />
          <path d="M7.2 11h9.6M12 11v4.2m0 0l-2.8 4m2.8-4l2.8 4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'privacySecurity':
      return <Win11SecurityShieldSvg size={size} status="ok" className={className} />;
    case 'windowsUpdate':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#0284C7" />
          <path d="M7.2 12a4.8 4.8 0 0 1 8.2-3.4M16.8 12a4.8 4.8 0 0 1-8.2 3.4" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M14.5 6l2.4 3-3.5.4zM9.5 18l-2.4-3 3.5-.4z" fill="#FFFFFF" />
        </svg>
      );
    case 'storage':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="6" width="19" height="12" rx="3" fill="#475569" />
          <rect x="4.5" y="8" width="15" height="4" rx="1" fill="#38BDF8" />
          <circle cx="17.5" cy="15" r="1.3" fill="#4ADE80" />
        </svg>
      );
    case 'sound':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="#0284C7" />
          <path d="M15.8 9a4 4 0 0 1 0 6M18.6 6.2a8 8 0 0 1 0 11.6" fill="none" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'multitasking':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="4" width="9" height="16" rx="2" fill="#0284C7" />
          <rect x="13" y="4" width="8.5" height="7.2" rx="2" fill="#38BDF8" />
          <rect x="13" y="12.8" width="8.5" height="7.2" rx="2" fill="#818CF8" />
        </svg>
      );
    case 'about':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#0EA5E9" />
          <path d="M12 10.5v6M12 7.2v.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'classicCP':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="#64748B" />
          <rect x="4.5" y="5.5" width="15" height="4" rx="1" fill="#38BDF8" />
          <rect x="4.5" y="11" width="6.5" height="7.5" rx="1" fill="#CBD5E1" />
          <rect x="12.5" y="11" width="7" height="7.5" rx="1" fill="#E2E8F0" />
        </svg>
      );
  }
};

/**
 * Historically exact Windows 11 Glossy 3D Gradient Blue Security Shield SVG
 */
export const Win11SecurityShieldSvg: React.FC<{
  size?: number;
  status?: 'ok' | 'warning' | 'alert';
  className?: string;
}> = ({ size = 44, status = 'ok', className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const badgeColor = status === 'alert' ? '#E11D48' : status === 'warning' ? '#F59E0B' : '#10B981';

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}-r`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0F2B6B" />
        </linearGradient>
        <linearGradient id={`${uid}-gl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M28 4.5L46 11v15.4C46 39 38.2 46.8 28 51.5 17.8 46.8 10 39 10 26.4V11L28 4.5z"
        fill={`url(#${uid}-l)`}
        stroke="#E0F2FE"
        strokeWidth="1.2"
      />
      <path
        d="M28 4.5L46 11v15.4C46 39 38.2 46.8 28 51.5V4.5z"
        fill={`url(#${uid}-r)`}
        opacity="0.72"
      />
      {/* Fluent 2 Facet Specular Arc */}
      <path
        d="M28 8L42.5 13.2v9.5c-8-4-21-4-29 0v-9.5L28 8z"
        fill={`url(#${uid}-gl)`}
      />
      {/* Corner Status Orb */}
      <circle cx="40.5" cy="40.5" r="9.5" fill={badgeColor} stroke="#FFFFFF" strokeWidth="2.2" />
      {status === 'ok' && (
        <path d="M36.3 40.7l3 3 5.7-6" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {status === 'warning' && (
        <path d="M40.5 35.8v5.4M40.5 44.3v.4" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {status === 'alert' && (
        <path d="M37.1 37.1l6.8 6.8M43.9 37.1l-6.8 6.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
};

/* ============================================================================
 * 3. WINDOWS 11 — 6 MINIATURE THEME PREVIEW SVGs
 * ============================================================================ */

export type Win11ThemeId = 'light' | 'dark' | 'glow' | 'motion' | 'sunrise' | 'flow';

export const Win11ThemePreviewSvg: React.FC<{
  theme: Win11ThemeId;
  className?: string;
}> = ({ theme, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgMap: Record<Win11ThemeId, [string, string, string]> = {
    light: ['#D8ECFF', '#69B1FF', '#1C64D9'],
    dark: ['#0F172A', '#1E3A8A', '#020617'],
    glow: ['#17153B', '#7E22CE', '#EC4899'],
    motion: ['#1E293B', '#0EA5E9', '#14B8A6'],
    sunrise: ['#7C2D12', '#F97316', '#FDE047'],
    flow: ['#0F172A', '#06B6D4', '#3B82F6'],
  };
  const [c1, c2, c3] = bgMap[theme];
  const isDarkWin = theme === 'dark' || theme === 'glow' || theme === 'flow';

  return (
    <svg viewBox="0 0 120 72" className={className ?? 'w-full h-full'} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="55%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
      </defs>
      <rect width="120" height="72" rx="6" fill={`url(#${uid}-bg)`} />
      {/* Bloom Abstract Ribbons */}
      <path d="M18 68C25 22 92 22 102 68" fill={c2} opacity="0.55" />
      <path d="M36 68C44 36 78 36 88 68" fill={c3} opacity="0.6" />
      {/* Miniature Window */}
      <rect x="28" y="16" width="64" height="36" rx="5" fill={isDarkWin ? 'rgba(30,30,36,0.88)' : 'rgba(255,255,255,0.88)'} />
      <rect x="34" y="23" width="22" height="4" rx="2" fill={c2} />
      <rect x="34" y="31" width="42" height="3" rx="1.5" fill={isDarkWin ? '#64748B' : '#CBD5E1'} />
      <rect x="34" y="38" width="32" height="3" rx="1.5" fill={isDarkWin ? '#475569' : '#CBD5E1'} />
      {/* Mini Taskbar */}
      <rect x="4" y="61" width="112" height="8" rx="3" fill={isDarkWin ? 'rgba(15,23,42,0.82)' : 'rgba(241,245,249,0.85)'} />
      <rect x="46" y="63.2" width="4" height="4" rx="0.8" fill="#0EA5E9" />
      <rect x="53" y="63.2" width="4" height="4" rx="0.8" fill="#F59E0B" />
      <rect x="60" y="63.2" width="4" height="4" rx="0.8" fill="#10B981" />
      <rect x="67" y="63.2" width="4" height="4" rx="0.8" fill="#8B5CF6" />
    </svg>
  );
};

/* ============================================================================
 * 4. 7 SECURITY AREA GLYPHS
 * ============================================================================ */

export type ModernSecAreaKind =
  | 'virus'
  | 'account'
  | 'firewall'
  | 'appBrowser'
  | 'deviceSec'
  | 'health'
  | 'family';

export const ModernSecAreaIcon: React.FC<{
  kind: ModernSecAreaKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 18, className }) => {
  const s = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
  };
  switch (kind) {
    case 'virus':
      return (
        <svg {...s}>
          <path d="M12 3l7.5 2.7v6.1C19.5 16.5 16.2 19.7 12 21.3 7.8 19.7 4.5 16.5 4.5 11.8V5.7L12 3z" />
          <path d="M9 12l2.1 2.1 4.2-4.3" />
        </svg>
      );
    case 'account':
      return (
        <svg {...s}>
          <circle cx="12" cy="8.5" r="3.2" />
          <path d="M5.5 19.5c0-3.5 3-5.8 6.5-5.8s6.5 2.3 6.5 5.8" />
        </svg>
      );
    case 'firewall':
      return (
        <svg {...s}>
          <rect x="3" y="5" width="18" height="14" rx="1.5" />
          <path d="M3 10h18M3 14.5h18M9 5v5M15 10v4.5M10 14.5V19" />
        </svg>
      );
    case 'appBrowser':
      return (
        <svg {...s}>
          <rect x="3" y="4.5" width="18" height="15" rx="2" />
          <path d="M3 9h18M8 14h8" />
        </svg>
      );
    case 'deviceSec':
      return (
        <svg {...s}>
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      );
    case 'health':
      return (
        <svg {...s}>
          <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
        </svg>
      );
    case 'family':
    default:
      return (
        <svg {...s}>
          <circle cx="9" cy="8.5" r="2.6" />
          <circle cx="16.5" cy="10" r="2" />
          <path d="M4 19c0-3.1 2.2-5 5-5s5 1.9 5 5M14 19c0-2.1 1.2-3.5 3-3.5s3 1.4 3 3.5" />
        </svg>
      );
  }
};
