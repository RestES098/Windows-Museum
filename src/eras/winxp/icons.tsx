import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows XP (2001) — Rich 32-Bit Luna Glossy Alpha-Blended Icons */
export const WinXPIcon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="24" height="18" rx="2.5" fill="#9BB5D6" stroke="#1E3F7A" strokeWidth="1.3" />
          <rect x="6.5" y="5.5" width="19" height="13" rx="1" fill="#3A89E9" />
          <path d="M6.5 14 Q15 11 25.5 14 L25.5 18.5 L6.5 18.5 Z" fill="#52AD3A" />
          <rect x="12" y="21" width="8" height="3.5" fill="#8CA4C4" stroke="#1E3F7A" strokeWidth="1" />
          <ellipse cx="16" cy="26.5" rx="9" ry="2.2" fill="#B8CCE4" stroke="#1E3F7A" strokeWidth="1.2" />
        </svg>
      );
    case 'drive-c':
      return (
        <svg {...common}>
          <rect x="3" y="10" width="26" height="13" rx="3" fill="#D6E2F0" stroke="#365985" strokeWidth="1.3" />
          <rect x="5" y="12" width="22" height="4" rx="1.5" fill="#F4F8FC" />
          <circle cx="24" cy="18.5" r="1.8" fill="#44D62C" stroke="#1D6B11" strokeWidth="0.8" />
          <rect x="6" y="18" width="12" height="2" rx="1" fill="#6D88AD" />
        </svg>
      );
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="4" y="17" width="24" height="9" rx="2" fill="#D6E2F0" stroke="#365985" strokeWidth="1.2" />
          <circle cx="16" cy="13" r="9.5" fill="#9CE5FF" stroke="#1D6CA8" strokeWidth="1.2" />
          <path d="M16 3.5 A9.5 9.5 0 0 1 25.5 13 L16 13 Z" fill="#FFFFFF" opacity="0.6" />
          <circle cx="16" cy="13" r="2.8" fill="#F0F7FF" stroke="#1D6CA8" strokeWidth="1" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 7.5 C3 6.4 3.9 5.5 5 5.5 H12.5 L15 8 H27 C28.1 8 29 8.9 29 10 V25.5 C29 26.6 28.1 27.5 27 27.5 H5 C3.9 27.5 3 26.6 3 25.5 Z" fill="#F5A623" stroke="#9C5B00" strokeWidth="1.2" />
          <rect x="4" y="10.5" width="24" height="16" rx="2" fill="#FFD966" stroke="#C67D08" strokeWidth="1" />
          <rect x="5" y="11.5" width="22" height="3" rx="1" fill="#FFF3C4" opacity="0.8" />
          {kind === 'documents' && (
            <rect x="10" y="13.5" width="12" height="10" rx="1" fill="#FFFFFF" stroke="#2D66B3" strokeWidth="1.1" />
          )}
          {kind === 'pictures' && (
            <>
              <rect x="9.5" y="13" width="13" height="10" rx="1" fill="#70B8FF" stroke="#1F5CA8" strokeWidth="1.1" />
              <circle cx="13" cy="16" r="1.5" fill="#FFE66D" />
              <path d="M10 22.5 L14.5 18 L18 20.5 L20 18.5 L22 22.5 Z" fill="#46A829" />
            </>
          )}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          {kind === 'recycle-full' && (
            <>
              <circle cx="13" cy="8" r="3.5" fill="#FFFFFF" stroke="#7A9CC6" strokeWidth="1" />
              <circle cx="19" cy="8" r="3.5" fill="#FFF7CC" stroke="#7A9CC6" strokeWidth="1" />
            </>
          )}
          <path d="M7.5 9.5 H24.5 L22.5 27.5 C22.3 28.5 21.4 29 20.2 29 H11.8 C10.6 29 9.7 28.5 9.5 27.5 Z" fill="#B5D8F7" fillOpacity="0.85" stroke="#2C66A3" strokeWidth="1.3" />
          <ellipse cx="16" cy="9.5" rx="9" ry="2.3" fill="#E3F2FD" stroke="#2C66A3" strokeWidth="1.2" />
          <path d="M13 17 L16 14 L19 17 M19 21 L16 24 L13 21" fill="none" stroke="#1E824C" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="20" height="24.5" rx="2" fill="#FFFFFF" stroke="#2A629A" strokeWidth="1.3" />
          <rect x="6" y="4" width="20" height="5" rx="1.5" fill="#3D94E8" />
          <line x1="9.5" y1="13" x2="22.5" y2="13" stroke="#608AB8" strokeWidth="1.4" />
          <line x1="9.5" y1="17" x2="22.5" y2="17" stroke="#608AB8" strokeWidth="1.4" />
          <line x1="9.5" y1="21" x2="18.5" y2="21" stroke="#608AB8" strokeWidth="1.4" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <path d="M5 7 Q10 5 15 7 V15 Q10 13 5 15 Z" fill="#E84824" />
          <path d="M17 7 Q22 9 27 7 V15 Q22 17 17 15 Z" fill="#6CC022" />
          <path d="M5 17 Q10 15 15 17 V25 Q10 23 5 25 Z" fill="#1C8CE8" />
          <path d="M17 17 Q22 19 27 17 V25 Q22 27 17 25 Z" fill="#FFBF00" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#E03B24" stroke="#8C1B0B" strokeWidth="1.4" />
          <line x1="11" y1="11" x2="21" y2="21" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="21" y1="11" x2="11" y2="21" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,3.5 29,27.5 3,27.5" fill="#FFCC00" stroke="#A66A00" strokeWidth="1.4" />
          <line x1="16" y1="11.5" x2="16" y2="19.5" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="16" cy="23.5" r="1.5" fill="#111827" />
        </svg>
      );
    case 'msg-question':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#2A75E8" stroke="#144494" strokeWidth="1.4" />
          <text x="16" y="22" textAnchor="middle" fontSize="17" fontWeight="bold" fill="#FFFFFF">?</text>
        </svg>
      );
    case 'msg-info':
    case 'msgbox':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#2A75E8" stroke="#144494" strokeWidth="1.4" />
          <circle cx="16" cy="10" r="1.6" fill="#FFFFFF" />
          <line x1="16" y1="14" x2="16" y2="23" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" rx="3" fill="#EBF3FC" stroke="#1A58B8" strokeWidth="1.4" />
          <rect x="4" y="5" width="24" height="5.5" rx="2" fill="#0054E3" />
          <circle cx="16" cy="18" r="5" fill="#46A829" stroke="#1D6B11" strokeWidth="1.1" />
        </svg>
      );
  }
};
