import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 11 (2021–Present) — Fluent Design 2 Soft Rounded Layered Icons */
export const Win11Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="26" height="17" rx="3" fill="#0067C0" />
          <rect x="4.5" y="6.5" width="23" height="14" rx="2" fill="#38BDF8" />
          <circle cx="16" cy="13.5" r="4.5" fill="#E0F2FE" opacity="0.65" />
          <rect x="13" y="22" width="6" height="3" fill="#94A3B8" />
          <rect x="9" y="25" width="14" height="2.2" rx="1.1" fill="#64748B" />
        </svg>
      );
    case 'drive-c':
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="3" y="10" width="26" height="12" rx="3.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <rect x="6" y="14.8" width="14" height="2.6" rx="1.3" fill={kind === 'drive-d' ? '#14B8A6' : '#0078D4'} />
          <circle cx="24" cy="16" r="1.6" fill="#22C55E" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 8.5 C3 6.8 4.3 5.5 6 5.5 H12.2 L14.8 8 H26 C27.7 8 29 9.3 29 11 V24.5 C29 26.2 27.7 27.5 26 27.5 H6 C4.3 27.5 3 26.2 3 24.5 Z" fill="#F59E0B" />
          <rect x="3" y="10.5" width="26" height="17" rx="3" fill="#FCD34D" />
          {kind === 'documents' && <rect x="9.5" y="13.5" width="13" height="10" rx="2" fill="#FFFFFF" opacity="0.92" />}
          {kind === 'pictures' && (
            <>
              <rect x="9.5" y="13.5" width="13" height="10" rx="2" fill="#38BDF8" />
              <circle cx="13" cy="16.5" r="1.4" fill="#FEF08A" />
            </>
          )}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          {kind === 'recycle-full' && <rect x="10" y="5" width="12" height="5" rx="1.5" fill="#BAE6FD" />}
          <rect x="7" y="9" width="18" height="19" rx="3" fill="#E2E8F0" fillOpacity="0.9" stroke="#64748B" strokeWidth="1.1" />
          <rect x="5.5" y="7" width="21" height="2.8" rx="1.4" fill="#CBD5E1" />
          <line x1="12.5" y1="13" x2="12.5" y2="24" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="16" y1="13" x2="16" y2="24" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="19.5" y1="13" x2="19.5" y2="24" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="20" height="24.5" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
          <rect x="6" y="4" width="20" height="5.5" rx="2.5" fill="#0EA5E9" />
          <line x1="9.5" y1="13.5" x2="22.5" y2="13.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="9.5" y1="17.5" x2="22.5" y2="17.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="9.5" y1="21.5" x2="18" y2="21.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="11" height="11" rx="2" fill="#38BDF8" />
          <rect x="17" y="4" width="11" height="11" rx="2" fill="#0284C7" />
          <rect x="4" y="17" width="11" height="11" rx="2" fill="#0284C7" />
          <rect x="17" y="17" width="11" height="11" rx="2" fill="#0369A1" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#EF4444" />
          <line x1="11.5" y1="11.5" x2="20.5" y2="20.5" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="20.5" y1="11.5" x2="11.5" y2="20.5" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,4 29,27 3,27" fill="#FBBF24" />
          <line x1="16" y1="12" x2="16" y2="19.5" stroke="#1F2937" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="23.5" r="1.4" fill="#1F2937" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" rx="4" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="5" fill="#0284C7" />
        </svg>
      );
  }
};
