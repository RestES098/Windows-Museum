import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows Vista (2007) — Obsidian Aero Photorealistic Isometric Glossy Icons */
export const VistaIcon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="26" height="17" rx="2" fill="#1F2937" stroke="#64748B" strokeWidth="1.2" />
          <rect x="5" y="6" width="22" height="13" fill="#0D4F48" />
          <path d="M5 6 H20 L12 19 H5 Z" fill="#2DD4BF" opacity="0.35" />
          <rect x="13" y="21" width="6" height="3.5" fill="#475569" />
          <ellipse cx="16" cy="26" rx="8.5" ry="2" fill="#334155" stroke="#94A3B8" strokeWidth="1" />
        </svg>
      );
    case 'drive-c':
      return (
        <svg {...common}>
          <rect x="3" y="10" width="26" height="13" rx="2.5" fill="#475569" stroke="#1E293B" strokeWidth="1.2" />
          <rect x="4.5" y="11.5" width="23" height="4" rx="1" fill="#94A3B8" />
          <rect x="6" y="18" width="13" height="2.2" rx="1" fill="#38BDF8" />
          <circle cx="24" cy="19" r="1.6" fill="#34D399" />
        </svg>
      );
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="4" y="17" width="24" height="8" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="16" cy="13" r="9.5" fill="#5EEAD4" stroke="#0F766E" strokeWidth="1.2" />
          <path d="M16 3.5 A9.5 9.5 0 0 1 25.5 13 L16 13 Z" fill="#E0F2FE" opacity="0.65" />
          <circle cx="16" cy="13" r="2.6" fill="#0F172A" stroke="#99F6E4" strokeWidth="1" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          {/* Upright Aero standing folder binder */}
          <path d="M6 4 H19 L23 7 V27 H6 Z" fill="#D97706" stroke="#78350F" strokeWidth="1.1" />
          <rect x="9" y="6" width="13" height="19" rx="1" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.9" />
          <path d="M8 8 L25 6 V28 L8 27 Z" fill="#FBBF24" fillOpacity="0.9" stroke="#B45309" strokeWidth="1.1" />
          {kind === 'pictures' && <circle cx="17" cy="16" r="3.2" fill="#0EA5E9" opacity="0.85" />}
          {kind === 'documents' && <line x1="12" y1="14" x2="21" y2="13.5" stroke="#92400E" strokeWidth="1.3" />}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          {kind === 'recycle-full' && (
            <>
              <polygon points="10,9 14,4 18,9" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.9" />
              <polygon points="15,9 21,5 23,10" fill="#CCFBF1" stroke="#64748B" strokeWidth="0.9" />
            </>
          )}
          <path d="M8 9 H24 L22 28 H10 Z" fill="#94A3B8" fillOpacity="0.6" stroke="#334155" strokeWidth="1.3" />
          <ellipse cx="16" cy="9" rx="8.5" ry="2.2" fill="#CBD5E1" stroke="#334155" strokeWidth="1.1" />
          <circle cx="16" cy="18.5" r="4" fill="none" stroke="#10B981" strokeWidth="1.6" strokeDasharray="4 2" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#0F3A5D" stroke="#38BDF8" strokeWidth="1.4" />
          <rect x="9" y="9" width="6" height="6" rx="1" fill="#F25022" />
          <rect x="17" y="9" width="6" height="6" rx="1" fill="#7FBA00" />
          <rect x="9" y="17" width="6" height="6" rx="1" fill="#00A4EF" />
          <rect x="17" y="17" width="6" height="6" rx="1" fill="#FFB900" />
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="3.5" width="20" height="25" rx="2" fill="#F8FAFC" stroke="#334155" strokeWidth="1.2" />
          <rect x="6" y="3.5" width="20" height="5" rx="1.5" fill="#0D9488" />
          <line x1="9.5" y1="13" x2="22.5" y2="13" stroke="#64748B" strokeWidth="1.3" />
          <line x1="9.5" y1="17" x2="22.5" y2="17" stroke="#64748B" strokeWidth="1.3" />
          <line x1="9.5" y1="21" x2="18.5" y2="21" stroke="#64748B" strokeWidth="1.3" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.3" />
          <line x1="11" y1="11" x2="21" y2="21" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="21" y1="11" x2="11" y2="21" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,3.5 29,27.5 3,27.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.3" />
          <line x1="16" y1="11.5" x2="16" y2="19.5" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="23.5" r="1.4" fill="#111827" />
        </svg>
      );
    case 'msg-question':
    case 'msg-info':
    case 'msgbox':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.3" />
          <circle cx="16" cy="10" r="1.6" fill="#FFFFFF" />
          <line x1="16" y1="14" x2="16" y2="23" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" rx="3" fill="#1E293B" stroke="#5EEAD4" strokeWidth="1.2" />
          <rect x="7" y="10" width="18" height="13" rx="1.5" fill="#E2E8F0" />
        </svg>
      );
  }
};
