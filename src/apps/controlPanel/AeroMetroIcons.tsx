/**
 * Phase 5A-3: Bespoke Zero-Emoji Vector Iconography for Windows Vista, Windows 7 & Windows 8/8.1.
 * Includes exact historical security emblems:
 * - DefenderBrickShieldSvg (Vista & Win 7: Metallic Silver Shield over Blue Brick Wall)
 * - ActionCenterFlagSvg (Win 7 & Win 8: Crisp White Flag with fold shadow & optional badge)
 * - DefenderFortressShieldSvg (Win 8 / 8.1: Flat Metro Blue Castle-Battlement Shield)
 * - VistaSecurityShieldSvg (Vista 4-quadrant glossy shield)
 */
import React from 'react';

export const DefenderBrickShieldSvg: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className,
}) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`BrWall-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#0C2D6B" />
        </linearGradient>
        <linearGradient id={`SilSh-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <clipPath id={`BrClip-${uid}`}>
          <rect x="4" y="6" width="36" height="30" rx="3" />
        </clipPath>
      </defs>
      {/* Blue Brick Wall Behind Shield */}
      <g clipPath={`url(#BrClip-${uid})`}>
        <rect x="4" y="6" width="36" height="30" fill={`url(#BrWall-${uid})`} />
        {[12, 18, 24, 30].map((y) => (
          <line key={`h-${y}`} x1="4" y1={y} x2="40" y2={y} stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
        ))}
        {[14, 26].map((x) => (
          <React.Fragment key={`v1-${x}`}>
            <line x1={x} y1="6" x2={x} y2="12" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
            <line x1={x} y1="18" x2={x} y2="24" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
            <line x1={x} y1="30" x2={x} y2="36" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
          </React.Fragment>
        ))}
        {[9, 21, 33].map((x) => (
          <React.Fragment key={`v2-${x}`}>
            <line x1={x} y1="12" x2={x} y2="18" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
            <line x1={x} y1="24" x2={x} y2="30" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
          </React.Fragment>
        ))}
      </g>
      <rect x="4" y="6" width="36" height="30" rx="3" fill="none" stroke="#1E3A8A" strokeWidth="1.2" />
      {/* Silver/White Metallic Shield in Front */}
      <path
        d="M22 10 L33 14 V24 C33 31 27.5 36.2 22 39 C16.5 36.2 11 31 11 24 V14 Z"
        fill={`url(#SilSh-${uid})`}
        stroke="#1E293B"
        strokeWidth="1.2"
      />
      <path d="M22 13 L30 16 V23.5 C30 29 26 33.4 22 35.8 C18 33.4 14 29 14 23.5 V16 Z" fill="#F8FAFC" fillOpacity="0.88" />
      <path d="M22 13 L14 16 V23.5 C14 29 18 33.4 22 35.8 Z" fill="#CBD5E1" fillOpacity="0.65" />
    </svg>
  );
};

export const ActionCenterFlagSvg: React.FC<{
  size?: number;
  badge?: 'none' | 'warn' | 'alert';
  className?: string;
}> = ({ size = 38, badge = 'none', className }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`Flag-${uid}`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>
      <line x1="9" y1="5" x2="9" y2="35" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M10.5 7 C17 4.5 23 11 32 7.5 V23.5 C23 27 17 20.5 10.5 23 Z"
        fill={`url(#Flag-${uid})`}
        stroke="#475569"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M10.5 12 C17 9.5 23 16 32 12.5" fill="none" stroke="#94A3B8" strokeWidth="0.9" opacity="0.6" />
      {badge !== 'none' && (
        <g>
          <circle cx="30" cy="29" r="7" fill={badge === 'alert' ? '#DC2626' : '#F59E0B'} stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M30 25.5 V29.6 M30 32.1 V32.4" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

export const DefenderFortressShieldSvg: React.FC<{
  size?: number;
  status?: 'ok' | 'warn' | 'alert';
  className?: string;
}> = ({ size = 38, status = 'ok', className }) => {
  const fill = status === 'ok' ? '#0072C6' : status === 'warn' ? '#D83B01' : '#C50F1F';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className={className}>
      {/* Flat Metro Castle-Battlement Shield */}
      <path d="M7 6 H33 V22 C33 30 26.5 34.8 20 37.5 C13.5 34.8 7 30 7 22 Z" fill={fill} />
      <rect x="7" y="4" width="5" height="5" fill={fill} />
      <rect x="17.5" y="4" width="5" height="5" fill={fill} />
      <rect x="28" y="4" width="5" height="5" fill={fill} />
      {/* Inner crisp white cross battlement */}
      <rect x="19" y="10" width="2" height="22" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="10" y="19" width="20" height="2" fill="#FFFFFF" fillOpacity="0.9" />
      <path d="M12 14 H16 V16 H12 Z M24 14 H28 V16 H24 Z" fill="#FFFFFF" fillOpacity="0.65" />
    </svg>
  );
};

export const VistaSecurityShieldSvg: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className,
}) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <defs>
        <clipPath id={`VsClip-${uid}`}>
          <path d="M20 4 L34 9 V20 C34 29 27 34.5 20 37 C13 34.5 6 29 6 20 V9 Z" />
        </clipPath>
      </defs>
      <path d="M20 2.5 L35.5 8.2 V20 C35.5 30 28 35.8 20 38.5 C12 35.8 4.5 30 4.5 20 V8.2 Z" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.2" />
      <g clipPath={`url(#VsClip-${uid})`}>
        <rect x="4" y="4" width="16" height="16" fill="#0F766E" />
        <rect x="20" y="4" width="16" height="16" fill="#16A34A" />
        <rect x="4" y="20" width="16" height="19" fill="#0284C7" />
        <rect x="20" y="20" width="16" height="19" fill="#D97706" />
        <rect x="19" y="4" width="2" height="34" fill="#FFFFFF" fillOpacity="0.7" />
        <rect x="4" y="19" width="32" height="2" fill="#FFFFFF" fillOpacity="0.7" />
        <ellipse cx="15" cy="9" rx="14" ry="7" fill="#FFFFFF" fillOpacity="0.32" />
      </g>
    </svg>
  );
};

export type AeroIconKind =
  | 'systemSecurity'
  | 'networkInternet'
  | 'hardwareSound'
  | 'programs'
  | 'userAccounts'
  | 'appearance'
  | 'clockRegion'
  | 'easeOfAccess'
  | 'deviceManager'
  | 'powerOptions'
  | 'windowsUpdate'
  | 'backupRestore'
  | 'sound'
  | 'display'
  | 'mouse'
  | 'keyboard'
  | 'troubleshooter';

export const AeroIcon: React.FC<{ kind: AeroIconKind; size?: number; className?: string }> = ({
  kind,
  size = 34,
  className,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const base = { width: size, height: size, viewBox: '0 0 40 40', 'aria-hidden': true, className };

  switch (kind) {
    case 'systemSecurity':
      return <DefenderBrickShieldSvg size={size} className={className} />;
    case 'networkInternet':
      return (
        <svg {...base}>
          <defs>
            <linearGradient id={`An-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <circle cx="21" cy="18" r="13" fill={`url(#An-${uid})`} stroke="#0C4A6E" strokeWidth="1.3" />
          <path d="M12 14 C16 11 22 12 24 17 C20 22 15 22 12 18 Z" fill="#4ADE80" fillOpacity="0.9" />
          <ellipse cx="21" cy="18" rx="6" ry="13" fill="none" stroke="#E0F2FE" strokeWidth="1.1" />
          <rect x="6" y="23" width="15" height="11" rx="1.8" fill="#E2E8F0" stroke="#334155" strokeWidth="1.2" />
          <rect x="8" y="25" width="11" height="7" fill="#0EA5E9" />
        </svg>
      );
    case 'hardwareSound':
    case 'sound':
      return (
        <svg {...base}>
          <path d="M6 15 H13 L23 7 V33 L13 25 H6 Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M27 14 C30 17 30 23 27 26" fill="none" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M31 10 C36 15 36 25 31 30" fill="none" stroke="#059669" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'programs':
      return (
        <svg {...base}>
          <rect x="6" y="9" width="22" height="22" rx="3" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.3" />
          <rect x="6" y="9" width="22" height="6" rx="2" fill="#E0F2FE" />
          <circle cx="28" cy="24" r="9" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
          <circle cx="28" cy="24" r="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
        </svg>
      );
    case 'userAccounts':
      return (
        <svg {...base}>
          <circle cx="15" cy="14" r="6" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.2" />
          <path d="M5 33 C5 24 25 24 25 33 Z" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.2" />
          <circle cx="27" cy="16" r="5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.1" />
          <path d="M19 33 C19 26 35 26 35 33 Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.1" />
        </svg>
      );
    case 'appearance':
    case 'display':
      return (
        <svg {...base}>
          <defs>
            <linearGradient id={`Ad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect x="4" y="6" width="32" height="22" rx="3" fill="#E2E8F0" stroke="#334155" strokeWidth="1.3" />
          <rect x="7" y="9" width="26" height="16" rx="1.5" fill={`url(#Ad-${uid})`} />
          <path d="M16 28 H24 L27 34 H13 Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.1" />
        </svg>
      );
    case 'clockRegion':
      return (
        <svg {...base}>
          <circle cx="24" cy="17" r="11" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.2" />
          <path d="M19 14 L25 13 L26 20 L20 22 Z" fill="#4ADE80" />
          <circle cx="15" cy="24" r="10" fill="#F8FAFC" stroke="#334155" strokeWidth="1.6" />
          <line x1="15" y1="24" x2="15" y2="18" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          <line x1="15" y1="24" x2="20" y2="25" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'easeOfAccess':
      return (
        <svg {...base}>
          <circle cx="20" cy="20" r="14" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.3" />
          <circle cx="20" cy="11" r="2.8" fill="#FFFFFF" />
          <path d="M12 17 H28 M20 17 V24 L15 31 M20 24 L25 31" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'deviceManager':
      return (
        <svg {...base}>
          <rect x="9" y="9" width="22" height="22" rx="3" fill="#0F766E" stroke="#134E4A" strokeWidth="1.3" />
          <rect x="13" y="13" width="14" height="14" rx="1.5" fill="#CCFBF1" />
          {[14, 20, 26].map((p) => (
            <React.Fragment key={p}>
              <line x1={p} y1="4" x2={p} y2="9" stroke="#64748B" strokeWidth="2" />
              <line x1={p} y1="31" x2={p} y2="36" stroke="#64748B" strokeWidth="2" />
              <line x1="4" y1={p} x2="9" y2={p} stroke="#64748B" strokeWidth="2" />
              <line x1="31" y1={p} x2="36" y2={p} stroke="#64748B" strokeWidth="2" />
            </React.Fragment>
          ))}
        </svg>
      );
    case 'powerOptions':
      return (
        <svg {...base}>
          <rect x="7" y="11" width="18" height="22" rx="2.5" fill="#10B981" stroke="#065F46" strokeWidth="1.3" />
          <rect x="12" y="7" width="8" height="4" rx="1" fill="#94A3B8" stroke="#334155" strokeWidth="1" />
          <polygon points="29,9 21,21 26,21 23,33 34,18 28,18" fill="#FACC15" stroke="#854D0E" strokeWidth="1.1" />
        </svg>
      );
    case 'windowsUpdate':
      return (
        <svg {...base}>
          <circle cx="20" cy="20" r="14" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
          <path d="M27 16 A8 8 0 0 0 13 15 M13 24 A8 8 0 0 0 27 25" fill="none" stroke="#0284C7" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="10,16 16,12 15,19" fill="#0284C7" />
          <polygon points="30,24 24,28 25,21" fill="#0284C7" />
        </svg>
      );
    case 'backupRestore':
      return (
        <svg {...base}>
          <rect x="6" y="12" width="28" height="19" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="1.3" />
          <rect x="9" y="15" width="22" height="10" fill="#0F172A" />
          <circle cx="27" cy="28" r="2" fill="#22C55E" />
          <path d="M16 19 A4 4 0 1 1 24 21" fill="none" stroke="#38BDF8" strokeWidth="2" />
        </svg>
      );
    case 'mouse':
      return (
        <svg {...base}>
          <rect x="11" y="6" width="18" height="28" rx="9" fill="#F1F5F9" stroke="#334155" strokeWidth="1.4" />
          <line x1="20" y1="6" x2="20" y2="18" stroke="#64748B" strokeWidth="1.3" />
          <line x1="11" y1="18" x2="29" y2="18" stroke="#64748B" strokeWidth="1.3" />
          <rect x="18.2" y="10" width="3.6" height="5.5" rx="1.6" fill="#0EA5E9" />
        </svg>
      );
    case 'keyboard':
      return (
        <svg {...base}>
          <rect x="3" y="12" width="34" height="18" rx="2.5" fill="#E2E8F0" stroke="#334155" strokeWidth="1.3" />
          {[6, 12, 18, 24, 30].map((x) => (
            <rect key={x} x={x} y="15" width="4" height="4" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
          ))}
          <rect x="10" y="22" width="20" height="4" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
        </svg>
      );
    case 'troubleshooter':
    default:
      return (
        <svg {...base}>
          <circle cx="20" cy="20" r="14" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.4" />
          <path d="M24 12 a5 5 0 0 0-6 6 L11 25 a2.2 2.2 0 0 0 3 3 l7-7 a5 5 0 0 0 6-6 l-3 3-2.5-2.5 3-3z" fill="#0284C7" />
        </svg>
      );
  }
};

export type MetroGlyphKind =
  | 'personalize'
  | 'users'
  | 'notifications'
  | 'search'
  | 'general'
  | 'privacy'
  | 'devices'
  | 'wireless'
  | 'easeOfAccess'
  | 'updateRecovery'
  | 'classicControlPanel'
  | 'onedrive'
  | 'timeLanguage';

export const MetroGlyph: React.FC<{ kind: MetroGlyphKind; size?: number; className?: string }> = ({
  kind,
  size = 18,
  className,
}) => {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true,
    className,
  };
  switch (kind) {
    case 'personalize':
      return <svg {...p}><rect x="2.5" y="3" width="15" height="10" /><path d="M7 17h6M10 13v4M5 10l3-3 3 3 3-4" /></svg>;
    case 'users':
      return <svg {...p}><circle cx="10" cy="6.5" r="3" /><path d="M4 17c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /></svg>;
    case 'notifications':
      return <svg {...p}><path d="M5 13h10l-1.5-2.5V8a3.5 3.5 0 0 0-7 0v2.5L5 13ZM8.5 16h3" /></svg>;
    case 'search':
      return <svg {...p}><circle cx="8.8" cy="8.8" r="5" /><path d="M12.6 12.6L17 17" /></svg>;
    case 'privacy':
      return <svg {...p}><rect x="4.5" y="9" width="11" height="8" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>;
    case 'devices':
      return <svg {...p}><rect x="2.5" y="4" width="10" height="8" /><rect x="13.5" y="7" width="4" height="9" /><path d="M5.5 15h4" /></svg>;
    case 'wireless':
      return <svg {...p}><path d="M2.5 8a11 11 0 0 1 15 0M5.5 11.2a7 7 0 0 1 9 0M8.5 14.3a3 3 0 0 1 3 0" /></svg>;
    case 'easeOfAccess':
      return <svg {...p}><circle cx="10" cy="4.5" r="1.7" /><path d="M4 8.5h12M10 8.5V13l-3 4.5M10 13l3 4.5" /></svg>;
    case 'updateRecovery':
      return <svg {...p}><path d="M16 10a6 6 0 1 1-2-4.5M16 4v3.5h-3.5" /></svg>;
    case 'onedrive':
      return <svg {...p}><path d="M5.5 14.5h9.5a3 3 0 0 0 .5-6A4.5 4.5 0 0 0 7 7a3.5 3.5 0 0 0-1.5 7.5Z" /></svg>;
    case 'timeLanguage':
      return <svg {...p}><circle cx="10" cy="10" r="7" /><path d="M10 6v4.2l2.8 1.6" /></svg>;
    case 'classicControlPanel':
      return <svg {...p}><rect x="3" y="3" width="6" height="6" /><rect x="11" y="3" width="6" height="6" /><rect x="3" y="11" width="6" height="6" /><rect x="11" y="11" width="6" height="6" /></svg>;
    case 'general':
    default:
      return <svg {...p}><circle cx="10" cy="10" r="2.6" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" /></svg>;
  }
};
