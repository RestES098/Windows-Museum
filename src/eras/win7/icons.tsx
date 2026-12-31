import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 7 (2009) — Perfected Sapphire Aero Glass Icons */
export const Win7Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="26" height="17" rx="2.5" fill="#1E3A5F" stroke="#7DD3FC" strokeWidth="1.2" />
          <rect x="5" y="6" width="22" height="13" rx="1" fill="#1D6FA5" />
          <path d="M5 6 H18 L11 19 H5 Z" fill="#BAE6FD" opacity="0.45" />
          <rect x="13" y="21" width="6" height="3" fill="#64748B" />
          <ellipse cx="16" cy="25.8" rx="8.5" ry="2" fill="#94A3B8" stroke="#334155" strokeWidth="1" />
        </svg>
      );
    case 'drive-c':
      return (
        <svg {...common}>
          <rect x="3" y="10" width="26" height="13" rx="2.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
          <rect x="5" y="12" width="22" height="3.5" rx="1" fill="#F8FAFC" />
          <rect x="6" y="17.5" width="16" height="2.5" rx="1" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.7" />
          <rect x="6" y="17.5" width="10" height="2.5" rx="1" fill="#0284C7" />
        </svg>
      );
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="4" y="17" width="24" height="8" rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
          <circle cx="16" cy="13" r="9.5" fill="#7DD3FC" stroke="#0369A1" strokeWidth="1.2" />
          <path d="M16 3.5 A9.5 9.5 0 0 1 25.5 13 L16 13 Z" fill="#FFFFFF" opacity="0.65" />
          <circle cx="16" cy="13" r="2.6" fill="#F8FAFC" stroke="#0369A1" strokeWidth="1" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M5 5 H18 L21 7.5 V27 H5 Z" fill="#EAB308" stroke="#A16207" strokeWidth="1.1" />
          <rect x="8.5" y="6.5" width="13.5" height="18.5" rx="1" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <path d="M7.5 8.5 L25.5 6.5 V27.5 L7.5 27 Z" fill="#FDE047" fillOpacity="0.92" stroke="#CA8A04" strokeWidth="1.1" />
          <path d="M8 9 L19 8 L14 27 L8 27 Z" fill="#FEF9C3" opacity="0.45" />
          {kind === 'pictures' && <rect x="12" y="13" width="9" height="8" rx="1" fill="#38BDF8" />}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          {kind === 'recycle-full' && (
            <>
              <circle cx="13" cy="7.5" r="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.9" />
              <circle cx="18.5" cy="7.5" r="3" fill="#E0F2FE" stroke="#94A3B8" strokeWidth="0.9" />
            </>
          )}
          <path d="M8 9 H24 L22 28 H10 Z" fill="#E0F2FE" fillOpacity="0.68" stroke="#0369A1" strokeWidth="1.2" />
          <ellipse cx="16" cy="9" rx="8.5" ry="2.2" fill="#F0F9FF" stroke="#0369A1" strokeWidth="1.1" />
          <path d="M13 16.5 L16 13.5 L19 16.5 M19 20.5 L16 23.5 L13 20.5" fill="none" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="3.5" width="20" height="25" rx="2" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.2" />
          <rect x="6" y="3.5" width="20" height="5" rx="1.5" fill="#38BDF8" />
          <line x1="9.5" y1="13" x2="22.5" y2="13" stroke="#64748B" strokeWidth="1.3" />
          <line x1="9.5" y1="17" x2="22.5" y2="17" stroke="#64748B" strokeWidth="1.3" />
          <line x1="9.5" y1="21" x2="18.5" y2="21" stroke="#64748B" strokeWidth="1.3" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <rect x="5" y="5" width="10" height="10" rx="1.5" fill="#F25022" />
          <rect x="17" y="5" width="10" height="10" rx="1.5" fill="#7FBA00" />
          <rect x="5" y="17" width="10" height="10" rx="1.5" fill="#00A4EF" />
          <rect x="17" y="17" width="10" height="10" rx="1.5" fill="#FFB900" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.3" />
          <line x1="11" y1="11" x2="21" y2="21" stroke="#FFFFFF" strokeWidth="2.7" strokeLinecap="round" />
          <line x1="21" y1="11" x2="11" y2="21" stroke="#FFFFFF" strokeWidth="2.7" strokeLinecap="round" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,3.5 29,27.5 3,27.5" fill="#FACC15" stroke="#A16207" strokeWidth="1.3" />
          <line x1="16" y1="11.5" x2="16" y2="19.5" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="23.5" r="1.4" fill="#111827" />
        </svg>
      );
    case 'msg-question':
    case 'msg-info':
    case 'msgbox':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#0284C7" stroke="#075985" strokeWidth="1.3" />
          <circle cx="16" cy="10" r="1.6" fill="#FFFFFF" />
          <line x1="16" y1="14" x2="16" y2="23" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.3" />
          <rect x="4" y="5" width="24" height="5" rx="2" fill="#38BDF8" />
          <circle cx="16" cy="18" r="4.5" fill="#0284C7" />
        </svg>
      );
  }
};
