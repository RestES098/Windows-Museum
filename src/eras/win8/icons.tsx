import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 8 / 8.1 (2012) — Flat Solid Metro / Modern UI Vector Icons */
export const Win8Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="28" height="28" fill="#2D89EF" />
          <rect x="6" y="7" width="20" height="13" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="12" y1="24" x2="20" y2="24" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="16" y1="20" x2="16" y2="24" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    case 'drive-c':
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="2" y="8" width="28" height="16" fill={kind === 'drive-d' ? '#00ABA9' : '#2D89EF'} />
          <rect x="6" y="14" width="13" height="4" fill="#FFFFFF" />
          <circle cx="24" cy="16" r="2" fill="#FFFFFF" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 6 H13 L15.5 9 H29 V26 H3 Z" fill="#F0A30A" />
          <rect x="3" y="11" width="26" height="15" fill="#FFC40D" />
          {kind === 'documents' && <rect x="10" y="14" width="12" height="9" fill="#FFFFFF" />}
          {kind === 'pictures' && <circle cx="16" cy="18.5" r="4" fill="#FFFFFF" />}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="28" height="28" fill="#603CBA" />
          <rect x="9" y="8" width="14" height="2.5" fill="#FFFFFF" />
          <path d="M10 12 H22 L20.5 25 H11.5 Z" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          {kind === 'recycle-full' && <rect x="13" y="15" width="6" height="7" fill="#FFFFFF" />}
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="24" height="26" fill="#00ABA9" />
          <line x1="9" y1="11" x2="23" y2="11" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="9" y1="16" x2="23" y2="16" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="9" y1="21" x2="18" y2="21" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    case 'settings':
    case 'properties':
    case 'system':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="28" height="28" fill="#525252" />
          <circle cx="16" cy="16" r="5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="16" y1="6" x2="16" y2="9" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="16" y1="23" x2="16" y2="26" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="6" y1="16" x2="9" y2="16" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="23" y1="16" x2="26" y2="16" stroke="#FFFFFF" strokeWidth="2.4" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <polygon points="4,7 15,5.5 15,15 4,15" fill="#00BCF2" />
          <polygon points="17,5.2 28,3.5 28,15 17,15" fill="#00BCF2" />
          <polygon points="4,17 15,17 15,26.5 4,25" fill="#00BCF2" />
          <polygon points="17,17 28,17 28,28.5 17,26.8" fill="#00BCF2" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="26" height="26" fill="#E51400" />
          <line x1="10" y1="10" x2="22" y2="22" stroke="#FFFFFF" strokeWidth="2.8" />
          <line x1="22" y1="10" x2="10" y2="22" stroke="#FFFFFF" strokeWidth="2.8" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="26" height="26" fill="#F0A30A" />
          <line x1="16" y1="9" x2="16" y2="19" stroke="#FFFFFF" strokeWidth="3" />
          <rect x="14.5" y="22" width="3" height="3" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="2" y="2" width="28" height="28" fill="#2D89EF" />
          <rect x="8" y="8" width="16" height="16" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
  }
};
