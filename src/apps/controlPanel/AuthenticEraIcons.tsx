/**
 * Phase 5A-R1: Museum-Grade, Zero-Emoji Bespoke Inline SVG Icon & Security Logo Library
 * - Win XP 32-bit Glossy Luna Set + Exact 4-Color Glossy XP SP2 Windows Security Center Shield
 * - Win Vista & Win 7 Aero 3D Set + Exact Silver Shield over Blue Brick Wall (Windows Defender)
 *   + Exact Crisp White Flag (Action Center) + Glossy 4-Pillar Vista Security Shield
 * - Win 8 / 8.1 Razor-Sharp Flat Metro Glyph Set + Exact Flat Blue Fortress/Castle Shield (Defender)
 */
import React, { useId } from 'react';

/* ============================================================================
 * 1. WINDOWS XP — 32-BIT GLOSSY LUNA ICONOGRAPHY
 * ============================================================================ */

export type XpAuthenticIconKind =
  | 'appearance'
  | 'network'
  | 'programs'
  | 'sounds'
  | 'performance'
  | 'printers'
  | 'users'
  | 'datetime'
  | 'accessibility'
  | 'regional'
  | 'power'
  | 'taskbar'
  | 'mouse'
  | 'system'
  | 'display'
  | 'security'
  | 'folder'
  | 'back'
  | 'forward'
  | 'up'
  | 'search'
  | 'folders'
  | 'go';

export const XpSecurityShieldSvg: React.FC<{
  size?: number;
  status?: 'ok' | 'warning' | 'alert';
  className?: string;
}> = ({ size = 40, status = 'ok', className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const q1 = status === 'alert' ? '#E52E2A' : status === 'warning' ? '#F5A623' : '#DC3522';
  const q2 = status === 'alert' ? '#C41E1A' : status === 'warning' ? '#F2B705' : '#4E9A06';
  const q3 = status === 'alert' ? '#A81714' : status === 'warning' ? '#D9820B' : '#2C72D8';
  const q4 = status === 'alert' ? '#DC2626' : status === 'warning' ? '#E09900' : '#F3C11A';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#C8D3E4" />
          <stop offset="100%" stopColor="#5D6F8A" />
        </linearGradient>
        <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <path d="M24 5.5L39 10.5v13.2c0 9.6-6.3 15.8-15 19.3-8.7-3.5-15-9.7-15-19.3V10.5L24 5.5z" />
        </clipPath>
      </defs>
      <path
        d="M24 2.5L42 8.4v15.4c0 11.4-7.5 18.7-18 22.7C13.5 42.5 6 35.2 6 23.8V8.4L24 2.5z"
        fill={`url(#${uid}-rim)`}
        stroke="#273A54"
        strokeWidth="1.5"
      />
      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="7" y="5" width="17" height="19" fill={q1} />
        <rect x="24" y="5" width="17" height="19" fill={q2} />
        <rect x="7" y="24" width="17" height="20" fill={q3} />
        <rect x="24" y="24" width="17" height="20" fill={q4} />
        <path d="M24 5v39M8 24h32" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
        <ellipse cx="24" cy="11" rx="16" ry="9" fill={`url(#${uid}-gloss)`} />
      </g>
      {status === 'ok' && (
        <path
          d="M17.5 24.5l4.2 4.3 9-9.2"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {status === 'warning' && (
        <g fill="#FFFFFF">
          <rect x="22.4" y="15.5" width="3.2" height="11" rx="1.4" />
          <circle cx="24" cy="31" r="2" />
        </g>
      )}
      {status === 'alert' && (
        <path
          d="M18.5 18.5l11 11M29.5 18.5l-11 11"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

export const XpIcon: React.FC<{
  kind: XpAuthenticIconKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 32, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  if (kind === 'security') return <XpSecurityShieldSvg size={size} className={className} />;

  switch (kind) {
    case 'appearance':
    case 'display':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-scr`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6EC5FF" />
              <stop offset="55%" stopColor="#1B6FD6" />
              <stop offset="100%" stopColor="#64B92E" />
            </linearGradient>
            <linearGradient id={`${uid}-frm`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5F7FA" />
              <stop offset="100%" stopColor="#B8C0CC" />
            </linearGradient>
          </defs>
          <rect x="6" y="7" width="36" height="27" rx="3" fill={`url(#${uid}-frm)`} stroke="#475569" strokeWidth="1.5" />
          <rect x="9" y="10" width="30" height="20" rx="1.5" fill={`url(#${uid}-scr)`} stroke="#1E3A5F" strokeWidth="1" />
          <path d="M9 24c8-5 19-3 30-6v12H9z" fill="#63B82B" opacity="0.88" />
          <path d="M18 34h12l2 5H16l2-5z" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
          <rect x="13" y="39" width="22" height="3" rx="1" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          {kind === 'appearance' && (
            <g>
              <path d="M35 13l5 5-14 14-6 1 1-6 14-14z" fill="#FDE047" stroke="#854D0E" strokeWidth="1.2" />
              <circle cx="38" cy="14" r="2.2" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.9" />
            </g>
          )}
        </svg>
      );
    case 'network':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-g`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#9CE4FF" />
              <stop offset="50%" stopColor="#2687E8" />
              <stop offset="100%" stopColor="#0D438E" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="21" r="14" fill={`url(#${uid}-g)`} stroke="#163E72" strokeWidth="1.4" />
          <path d="M14 17c3-2 7-1 9 2s-1 5-4 6c-2 1-4 3-3 6M28 11c3 2 5 6 4 10s-4 5-3 9M10 21h28" fill="none" stroke="#99F6A5" strokeWidth="2.5" strokeLinecap="round" opacity="0.82" />
          <rect x="19" y="35" width="10" height="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <path d="M9 39h30" stroke="#1E40AF" strokeWidth="3" strokeLinecap="round" />
          <rect x="19" y="36.5" width="10" height="5" rx="1" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
        </svg>
      );
    case 'programs':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="7" y="9" width="22" height="19" rx="2" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="7" y="9" width="22" height="5" rx="1" fill="#2B72E5" />
          <circle cx="31" cy="28" r="11" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.4" />
          <circle cx="31" cy="28" r="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
          <path d="M25 22l5 5M37 34l-5-5" stroke="#38BDF8" strokeWidth="2" opacity="0.8" />
          <rect x="11" y="18" width="10" height="2" fill="#94A3B8" />
          <rect x="11" y="22" width="7" height="2" fill="#CBD5E1" />
        </svg>
      );
    case 'sounds':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-sp`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <path d="M8 18h8l11-9v30l-11-9H8z" fill={`url(#${uid}-sp)`} stroke="#1E293B" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M31 18c3 3.3 3 8.7 0 12" fill="none" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M36 13c5.5 6 5.5 16 0 22" fill="none" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15" cy="24" r="2.2" fill="#FDE047" />
        </svg>
      );
    case 'performance':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="10" width="36" height="28" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="1.6" />
          <path d="M10 15h28v18H10z" fill="#0B2E1A" />
          <path d="M10 21h28M10 27h28M17 15v18M24 15v18M31 15v18" stroke="#14532D" strokeWidth="0.8" />
          <polyline points="11,30 17,26 21,28 26,18 31,24 37,19" fill="none" stroke="#4ADE80" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="12" y="34" width="6" height="2" fill="#22C55E" />
        </svg>
      );
    case 'printers':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="14" y="7" width="20" height="12" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
          <rect x="6" y="17" width="36" height="15" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.4" />
          <rect x="12" y="26" width="24" height="14" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
          <path d="M16 30h16M16 34h12" stroke="#94A3B8" strokeWidth="1.6" />
          <circle cx="36" cy="22" r="2.2" fill="#22C55E" />
        </svg>
      );
    case 'users':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="19" cy="17" r="7" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" />
          <path d="M8 38c0-7 5-12 11-12s11 5 11 12z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.3" />
          <circle cx="31" cy="19" r="6" fill="#FED7AA" stroke="#9A3412" strokeWidth="1.2" />
          <path d="M22 39c0-6 4-10.5 9.5-10.5S41 33 41 39z" fill="#22C55E" stroke="#14532D" strokeWidth="1.3" />
        </svg>
      );
    case 'datetime':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="13.5" fill="#F8FAFC" stroke="#93C5FD" strokeWidth="1" />
          <path d="M24 13v2M24 33v2M13 24h2M33 24h2" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M24 24v-7.5M24 24l6 3.5" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="24" r="2" fill="#DC2626" />
        </svg>
      );
    case 'accessibility':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="7" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.5" />
          <circle cx="24" cy="14" r="3.5" fill="#FFFFFF" />
          <path d="M13 21h22M24 21v9m0 0l-6 9m6-9l6 9" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'regional':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-globe`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
          </defs>
          <circle cx="20" cy="22" r="14" fill={`url(#${uid}-globe)`} stroke="#1E3A8A" strokeWidth="1.3" />
          <path d="M11 19c3-4 6-2 7 1s4 2 5 5-2 6-5 7M19 10c4 2 5 6 8 6" fill="#22C55E" opacity="0.88" />
          <ellipse cx="20" cy="22" rx="14" ry="6" fill="none" stroke="#DBEAFE" strokeOpacity="0.55" strokeWidth="1" />
          <rect x="24" y="22" width="19" height="19" rx="2.5" fill="#FFFFFF" stroke="#334155" strokeWidth="1.3" />
          <rect x="24" y="22" width="19" height="6" rx="2" fill="#DC2626" />
          <rect x="27" y="31" width="3.5" height="3" fill="#2563EB" />
          <rect x="32" y="31" width="3.5" height="3" fill="#94A3B8" />
          <rect x="37" y="31" width="3.5" height="3" fill="#94A3B8" />
          <rect x="27" y="36" width="3.5" height="3" fill="#94A3B8" />
          <rect x="32" y="36" width="3.5" height="3" fill="#94A3B8" />
        </svg>
      );
    case 'power':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-xpbat`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <rect x="13" y="12" width="22" height="30" rx="3" fill={`url(#${uid}-xpbat)`} stroke="#334155" strokeWidth="1.5" />
          <rect x="19" y="7" width="10" height="5" rx="1.2" fill="#64748B" stroke="#334155" strokeWidth="1.2" />
          <rect x="16" y="19" width="16" height="19" rx="1.5" fill="#22C55E" />
          <path d="M26 15l-8 12h6l-2 11 9-13h-6z" fill="#FDE047" stroke="#854D0E" strokeWidth="1.1" strokeLinejoin="round" />
        </svg>
      );
    case 'taskbar':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="5" y="11" width="38" height="26" rx="2.5" fill="#93C5FD" stroke="#1E40AF" strokeWidth="1.4" />
          <rect x="5" y="29" width="38" height="8" rx="1" fill="#245EDC" />
          <path d="M5 29h12c2 0 3 1.8 3 4s-1 4-3 4H5z" fill="#3FA33C" stroke="#1E5D1A" strokeWidth="0.9" />
          <circle cx="9.5" cy="33" r="1.8" fill="#FFFFFF" opacity="0.9" />
          <rect x="22" y="31" width="10" height="4" rx="1" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="0.7" />
          <rect x="34" y="29" width="9" height="8" fill="#0F8FF2" />
          <circle cx="38.5" cy="33" r="2.2" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
    case 'mouse':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="13" y="8" width="22" height="32" rx="11" fill="#F8FAFC" stroke="#475569" strokeWidth="1.6" />
          <path d="M13 21h22M24 8v13" stroke="#64748B" strokeWidth="1.5" />
          <rect x="22" y="12.5" width="4" height="6" rx="2" fill="#3B82F6" />
        </svg>
      );
    case 'system':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="7" width="36" height="25" rx="2.5" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
          <rect x="9.5" y="10.5" width="29" height="18" fill="#1D4ED8" />
          <rect x="14" y="14" width="9" height="6" fill="#EF4444" />
          <rect x="25" y="14" width="9" height="6" fill="#22C55E" />
          <rect x="14" y="21.5" width="9" height="4.5" fill="#3B82F6" />
          <rect x="25" y="21.5" width="9" height="4.5" fill="#FACC15" />
          <rect x="17" y="32" width="14" height="5" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
          <rect x="11" y="37" width="26" height="4" rx="1" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        </svg>
      );
    case 'folder':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M6 12h13l3 4h20v22H6z" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M6 18h36v20H6z" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'back':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#46A13C" stroke="#1E5D1A" strokeWidth="1.2" />
          <path d="M14.5 7.5L8.5 12l6 4.5V13.5H17v-3h-2.5z" fill="#FFFFFF" />
        </svg>
      );
    case 'forward':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#46A13C" stroke="#1E5D1A" strokeWidth="1.2" />
          <path d="M9.5 7.5l6 4.5-6 4.5V13.5H7v-3h2.5z" fill="#FFFFFF" />
        </svg>
      );
    case 'up':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 7h7l2 2h9v10H3z" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
          <path d="M12 10l4 4h-2.5v4h-3v-4H8z" fill="#16A34A" />
        </svg>
      );
    case 'search':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
          <path d="M15 15l5.5 5.5" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'folders':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M2 6h6l2 2h9v9H2z" fill="#FDE047" stroke="#A16207" strokeWidth="1" />
          <path d="M6 10h6l1.5 1.5H22V20H6z" fill="#FACC15" stroke="#A16207" strokeWidth="1" />
        </svg>
      );
    case 'go':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="#46A13C" stroke="#1E5D1A" strokeWidth="1.2" />
          <path d="M6 10h7m0 0l-3-3.5m3 3.5l-3 3.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

/* ============================================================================
 * 2. WINDOWS VISTA & WINDOWS 7 — AERO 3D ICONOGRAPHY + EXACT SECURITY LOGOS
 * ============================================================================ */

/**
 * Historically exact Vista & Windows 7 Windows Defender Logo:
 * Silver/white metallic shield standing in front of an authentic blue brick wall.
 */
export const Vista7DefenderBrickShieldSvg: React.FC<{
  size?: number;
  status?: 'protected' | 'warning' | 'risk';
  className?: string;
}> = ({ size = 44, status = 'protected', className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const shieldFill =
    status === 'risk'
      ? '#FEE2E2'
      : status === 'warning'
        ? '#FEF3C7'
        : '#F1F5F9';
  const badgeColor =
    status === 'risk' ? '#DC2626' : status === 'warning' ? '#D97706' : '#16A34A';

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82D8" />
          <stop offset="100%" stopColor="#0C356E" />
        </linearGradient>
        <linearGradient id={`${uid}-sh`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor={shieldFill} />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      {/* Blue Brick Wall Behind the Shield */}
      <rect x="4" y="13" width="48" height="30" rx="2.5" fill={`url(#${uid}-wall)`} stroke="#08244D" strokeWidth="1.4" />
      <g stroke="#BBD7FA" strokeOpacity="0.55" strokeWidth="1.15">
        <line x1="4" y1="20.5" x2="52" y2="20.5" />
        <line x1="4" y1="28" x2="52" y2="28" />
        <line x1="4" y1="35.5" x2="52" y2="35.5" />
        <line x1="16" y1="13" x2="16" y2="20.5" />
        <line x1="30" y1="13" x2="30" y2="20.5" />
        <line x1="42" y1="13" x2="42" y2="20.5" />
        <line x1="10" y1="20.5" x2="10" y2="28" />
        <line x1="22" y1="20.5" x2="22" y2="28" />
        <line x1="36" y1="20.5" x2="36" y2="28" />
        <line x1="16" y1="28" x2="16" y2="35.5" />
        <line x1="30" y1="28" x2="30" y2="35.5" />
        <line x1="42" y1="28" x2="42" y2="35.5" />
        <line x1="10" y1="35.5" x2="10" y2="43" />
        <line x1="24" y1="35.5" x2="24" y2="43" />
        <line x1="39" y1="35.5" x2="39" y2="43" />
      </g>
      {/* Silver Metallic Shield in Front */}
      <path
        d="M28 5L44 10.5v15.8C44 37.5 36.8 45 28 50.5 19.2 45 12 37.5 12 26.3V10.5L28 5z"
        fill={`url(#${uid}-sh)`}
        stroke="#1E293B"
        strokeWidth="1.6"
      />
      <path
        d="M28 8.2L40.5 12.6v13.3C40.5 35.1 35 41.3 28 46.2V8.2z"
        fill="#CBD5E1"
        opacity="0.45"
      />
      <path
        d="M28 8.2L15.5 12.6v13.3C15.5 35.1 21 41.3 28 46.2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        opacity="0.85"
      />
      <circle cx="28" cy="27" r="7.5" fill={badgeColor} stroke="#FFFFFF" strokeWidth="1.5" />
      {status === 'protected' && (
        <path d="M24.5 27.2l2.3 2.3 4.8-5" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {status === 'warning' && (
        <path d="M28 23.2v4.6M28 30.2v.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {status === 'risk' && (
        <path d="M25.2 24.2l5.6 5.6M30.8 24.2l-5.6 5.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
};

/**
 * Historically exact Windows 7 & 8 Action Center White Flag Logo
 */
export const Win7ActionCenterFlagSvg: React.FC<{
  size?: number;
  badge?: 'none' | 'warning' | 'error';
  className?: string;
}> = ({ size = 40, badge = 'none', className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-flag`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E6EDF7" />
          <stop offset="100%" stopColor="#BAC9DE" />
        </linearGradient>
      </defs>
      <path d="M11 7v35" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="11" cy="6.5" r="2.2" fill="#94A3B8" stroke="#334155" strokeWidth="1" />
      <path
        d="M12.5 9.5c7-3 15 3.5 25-1v19c-10 4.5-18-2-25 1V9.5z"
        fill={`url(#${uid}-flag)`}
        stroke="#475569"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M23 9.7v18.4"
        stroke="#94A3B8"
        strokeOpacity="0.45"
        strokeWidth="1.8"
      />
      {badge !== 'none' && (
        <g>
          <circle
            cx="35"
            cy="32"
            r="8.5"
            fill={badge === 'error' ? '#DC2626' : '#F59E0B'}
            stroke="#FFFFFF"
            strokeWidth="1.8"
          />
          {badge === 'error' ? (
            <path d="M32 29l6 6M38 29l-6 6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M35 27.5v5.2M35 35.5v.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </g>
      )}
    </svg>
  );
};

/**
 * Glossy 4-Pillar Vista Security Center Shield
 */
export const Vista4PillarShieldSvg: React.FC<{
  size?: number;
  status?: 'ok' | 'warning' | 'alert';
  className?: string;
}> = ({ size = 40, status = 'ok', className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cTop = status === 'alert' ? '#DC2626' : status === 'warning' ? '#F59E0B' : '#16A34A';
  const cSide = status === 'alert' ? '#B91C1C' : status === 'warning' ? '#D97706' : '#15803D';

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5L41 9v14.2c0 10.6-7.1 17.6-17 21.3C14.1 40.8 7 33.8 7 23.2V9L24 3.5z"
        fill="#E2E8F0"
        stroke="#0F172A"
        strokeWidth="1.5"
      />
      <path
        d="M24 6.5L38 11v12.1c0 8.8-5.7 14.5-14 17.9-8.3-3.4-14-9.1-14-17.9V11L24 6.5z"
        fill={cTop}
      />
      <path d="M24 6.5v34.5c8.3-3.4 14-9.1 14-17.9V11L24 6.5z" fill={cSide} opacity="0.6" />
      <ellipse cx="24" cy="12" rx="13" ry="6.5" fill={`url(#${uid}-g)`} />
      {status === 'ok' ? (
        <path d="M17.5 23.5l4.5 4.5 9-9.5" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      ) : status === 'warning' ? (
        <path d="M24 15.5v10M24 30v.6" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
      ) : (
        <path d="M18.5 18l11 11M29.5 18l-11 11" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  );
};

export type AeroControlIconKind =
  | 'systemSecurity'
  | 'networkSharing'
  | 'hardwareSound'
  | 'programs'
  | 'userAccounts'
  | 'appearance'
  | 'clockRegion'
  | 'easeOfAccess'
  | 'deviceManager'
  | 'powerOptions'
  | 'windowsUpdate'
  | 'personalizeBrush'
  | 'soundSpeaker'
  | 'mouse'
  | 'display'
  | 'pcNode'
  | 'routerNode'
  | 'globeNode'
  | 'backOrb'
  | 'forwardOrb';

export const AeroControlIcon: React.FC<{
  kind: AeroControlIconKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 32, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  switch (kind) {
    case 'systemSecurity':
      return <Vista4PillarShieldSvg size={size} className={className} />;
    case 'networkSharing':
    case 'globeNode':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-o`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#A5F3FC" />
              <stop offset="48%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="17" fill={`url(#${uid}-o)`} stroke="#075985" strokeWidth="1.4" />
          <path d="M12 19c4-3 9-1 10 3s-4 5-2 10M30 10c4 3 6 8 4 13s-6 5-5 11" fill="none" stroke="#86EFAC" strokeWidth="3.2" strokeLinecap="round" opacity="0.88" />
          <ellipse cx="19" cy="14" rx="7" ry="4" fill="#FFFFFF" opacity="0.35" />
        </svg>
      );
    case 'hardwareSound':
    case 'soundSpeaker':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-s`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
          <path d="M7 18h9l12-10v32L16 30H7z" fill={`url(#${uid}-s)`} stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M32 17c4 4 4 10 0 14M37.5 12c6.5 6.5 6.5 17.5 0 24" fill="none" stroke="#0284C7" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'programs':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="10" width="24" height="20" rx="2.5" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.5" />
          <rect x="6" y="10" width="24" height="5.5" rx="1.5" fill="#38BDF8" />
          <circle cx="32" cy="29" r="10.5" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.4" />
          <circle cx="32" cy="29" r="3.5" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
        </svg>
      );
    case 'userAccounts':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="20" cy="17" r="7.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.3" />
          <path d="M8 39c0-7.5 5.4-13 12-13s12 5.5 12 13z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.3" />
          <circle cx="32" cy="20" r="6" fill="#FED7AA" stroke="#C2410C" strokeWidth="1.2" />
          <path d="M23 40c0-6 4.2-10.5 9.5-10.5S42 34 42 40z" fill="#14B8A6" stroke="#0F766E" strokeWidth="1.3" />
        </svg>
      );
    case 'appearance':
    case 'personalizeBrush':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="9" width="36" height="26" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
          <rect x="9" y="12" width="30" height="20" rx="1.5" fill="#0EA5E9" />
          <path d="M9 22c9-8 19 8 30-4v14H9z" fill="#14B8A6" opacity="0.88" />
          <path d="M27 32l11-11 3.5 3.5-11 11-5 1.5 1.5-5z" fill="#FDE047" stroke="#854D0E" strokeWidth="1.2" />
          <rect x="17" y="36" width="14" height="3.5" rx="1" fill="#94A3B8" />
        </svg>
      );
    case 'clockRegion':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <circle cx="24" cy="24" r="13.5" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1" />
          <path d="M24 24v-8M24 24l6.5 4" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="24" r="2.2" fill="#0EA5E9" />
        </svg>
      );
    case 'easeOfAccess':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-eoa`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="55%" stopColor="#1A73E8" />
              <stop offset="100%" stopColor="#0B4EA2" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="19" fill={`url(#${uid}-eoa)`} stroke="#073B7A" strokeWidth="1.6" />
          <ellipse cx="24" cy="12" rx="12" ry="5.5" fill="#FFFFFF" fillOpacity="0.26" />
          <circle cx="24" cy="13.5" r="3.3" fill="#FFFFFF" />
          <path
            d="M14.5 20.5h19M24 20.5v9m0 0l-5.5 8.5m5.5-8.5l5.5 8.5"
            stroke="#FFFFFF"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="16" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      );
    case 'deviceManager':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="12" y="12" width="24" height="24" rx="3" fill="#1E293B" stroke="#0EA5E9" strokeWidth="1.8" />
          <rect x="18" y="18" width="12" height="12" rx="1.5" fill="#38BDF8" />
          <path d="M17 6v6M24 6v6M31 6v6M17 36v6M24 36v6M31 36v6M6 17h6M6 24h6M6 31h6M36 17h6M36 24h6M36 31h6" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'powerOptions':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="14" width="26" height="28" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
          <rect x="18" y="9" width="12" height="5" rx="1" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
          <rect x="15" y="21" width="18" height="17" rx="1.5" fill="#22C55E" />
          <path d="M25 18l-6 10h5l-2 9 7-11h-5z" fill="#FDE047" stroke="#854D0E" strokeWidth="1" />
        </svg>
      );
    case 'windowsUpdate':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
          <path d="M15 24a9 9 0 0 1 15.5-6.2M33 24a9 9 0 0 1-15.5 6.2" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M28 13l4 5-6 1zM20 35l-4-5 6-1z" fill="#FFFFFF" />
        </svg>
      );
    case 'mouse':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="13" y="8" width="22" height="32" rx="11" fill="#F8FAFC" stroke="#475569" strokeWidth="1.5" />
          <path d="M13 21h22M24 8v13" stroke="#64748B" strokeWidth="1.4" />
          <rect x="22" y="13" width="4" height="5.5" rx="2" fill="#0EA5E9" />
        </svg>
      );
    case 'display':
    case 'pcNode':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="8" width="36" height="25" rx="2.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
          <rect x="9" y="11" width="30" height="19" rx="1.2" fill="#0284C7" />
          <path d="M9 22c9-6 20 5 30-3v11H9z" fill="#38BDF8" opacity="0.65" />
          <rect x="18" y="33" width="12" height="5" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
          <rect x="12" y="38" width="24" height="3.5" rx="1.2" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        </svg>
      );
    case 'routerNode':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="21" width="36" height="15" rx="3" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
          <path d="M14 21V11M34 21V11" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="14" cy="28.5" r="2.2" fill="#22C55E" />
          <circle cx="21" cy="28.5" r="2.2" fill="#22C55E" />
          <circle cx="28" cy="28.5" r="2.2" fill="#0EA5E9" />
          <rect x="33" y="26.5" width="5" height="4" rx="0.8" fill="#64748B" />
        </svg>
      );
    case 'backOrb':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-b`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="45%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#0F4C5C" />
            </radialGradient>
          </defs>
          <circle cx="14" cy="14" r="12.5" fill={`url(#${uid}-b)`} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M16 8.5L9.5 14 16 19.5V16h3.5v-4H16z" fill="#FFFFFF" />
        </svg>
      );
    case 'forwardOrb':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}-f`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="45%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#0F4C5C" />
            </radialGradient>
          </defs>
          <circle cx="14" cy="14" r="12.5" fill={`url(#${uid}-f)`} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M12 8.5L18.5 14 12 19.5V16H8.5v-4H12z" fill="#FFFFFF" />
        </svg>
      );
  }
};

/* ============================================================================
 * 3. WINDOWS 8 / 8.1 — FLAT METRO GLYPHS & EXACT FORTRESS DEFENDER SHIELD
 * ============================================================================ */

/**
 * Historically exact Windows 8 / 8.1 Windows Defender Logo:
 * Flat Metro blue fortress/castle battlement shield.
 */
export const Win8DefenderFortressShieldSvg: React.FC<{
  size?: number;
  status?: 'protected' | 'warning' | 'risk';
  className?: string;
}> = ({ size = 44, status = 'protected', className }) => {
  const fill = status === 'risk' ? '#B91C1C' : status === 'warning' ? '#D97706' : '#0072C6';
  const dark = status === 'risk' ? '#991B1B' : status === 'warning' ? '#B45309' : '#005A9E';

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" className={className} aria-hidden="true">
      {/* Flat Fortress Battlements */}
      <path
        d="M8 10h8v6h5v-6h14v6h5v-6h8v20c0 11.5-8.2 19-20 22.5C16.2 49 8 41.5 8 30V10z"
        fill={fill}
      />
      <path
        d="M28 16h7v-6h5v6h8v14c0 11.5-8.2 19-20 22.5V16z"
        fill={dark}
      />
      {/* Flat Gatehouse Emblem */}
      <path d="M21 25h14v11c0 3.5-3.2 6.8-7 8-3.8-1.2-7-4.5-7-8V25z" fill="#FFFFFF" />
      <rect x="26" y="29" width="4" height="8" fill={fill} />
    </svg>
  );
};

export type MetroTileGlyphKind =
  | 'personalize'
  | 'users'
  | 'notifications'
  | 'search'
  | 'general'
  | 'privacy'
  | 'devices'
  | 'wireless'
  | 'easeOfAccess'
  | 'timeLanguage'
  | 'onedrive'
  | 'updateRecovery'
  | 'desktopCP'
  | 'power'
  | 'programs'
  | 'network'
  | 'sound'
  | 'system';

export const MetroTileGlyph: React.FC<{
  kind: MetroTileGlyphKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 18, className }) => {
  const s = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true,
    className,
  };

  switch (kind) {
    case 'personalize':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="8" height="8" />
          <rect x="13" y="3" width="8" height="8" />
          <rect x="3" y="13" width="8" height="8" />
          <rect x="13" y="13" width="8" height="8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'users':
      return (
        <svg {...s}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c0-3.8 3.2-6.5 7-6.5s7 2.7 7 6.5" />
        </svg>
      );
    case 'notifications':
      return (
        <svg {...s}>
          <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2z" />
          <path d="M10 20h4" />
        </svg>
      );
    case 'search':
      return (
        <svg {...s}>
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15l5.5 5.5" />
        </svg>
      );
    case 'general':
    case 'system':
      return (
        <svg {...s}>
          <rect x="3" y="4" width="18" height="12" />
          <path d="M9 20h6M12 16v4" />
        </svg>
      );
    case 'privacy':
      return (
        <svg {...s}>
          <rect x="5" y="11" width="14" height="10" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case 'devices':
      return (
        <svg {...s}>
          <rect x="2" y="5" width="14" height="10" />
          <rect x="17" y="9" width="5" height="11" />
          <path d="M6 19h6" />
        </svg>
      );
    case 'wireless':
    case 'network':
      return (
        <svg {...s}>
          <path d="M2.5 9a13 13 0 0 1 19 0M6 13a8 8 0 0 1 12 0M9.5 16.5a3.5 3.5 0 0 1 5 0" />
          <circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'easeOfAccess':
      return (
        <svg {...s}>
          <circle cx="12" cy="6" r="2.2" />
          <path d="M4 11h16M12 11v5m0 0l-4 5m4-5l4 5" />
        </svg>
      );
    case 'timeLanguage':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7v5l3.5 2.5" />
        </svg>
      );
    case 'onedrive':
      return (
        <svg {...s}>
          <path d="M6 18h12a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 8 9a4 4 0 0 0-2 9z" />
        </svg>
      );
    case 'updateRecovery':
      return (
        <svg {...s}>
          <path d="M20 12a8 8 0 1 1-2.5-5.8L20 9M20 4v5h-5" />
        </svg>
      );
    case 'power':
      return (
        <svg {...s}>
          <rect x="4" y="8" width="14" height="8" />
          <path d="M18 10h2v4h-2" />
          <rect x="6.5" y="10.5" width="7" height="3" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'programs':
      return (
        <svg {...s}>
          <rect x="3" y="4" width="18" height="16" />
          <path d="M3 9h18M8 14h8" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...s}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          <path d="M16 9c2 1.8 2 4.2 0 6M19 6.5c3.5 3 3.5 8 0 11" />
        </svg>
      );
    case 'desktopCP':
    default:
      return (
        <svg {...s}>
          <rect x="3" y="3" width="18" height="18" />
          <path d="M3 10h18M9 10v11" />
        </svg>
      );
  }
};
