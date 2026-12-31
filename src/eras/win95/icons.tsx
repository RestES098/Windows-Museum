import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 95 / 98 — Classic 256-Color Chiseled Pixel-Bevel Icons */
export const Win95Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="22" height="17" fill="#D4D0C8" stroke="#000000" strokeWidth="1.2" />
          <rect x="7" y="5" width="18" height="12" fill="#008080" stroke="#404040" strokeWidth="1.2" />
          <path d="M8 6 H17 L13 11 H8 Z" fill="#40B0B0" opacity="0.55" />
          <rect x="12" y="20" width="8" height="3" fill="#808080" stroke="#000000" strokeWidth="1" />
          <rect x="4" y="23" width="24" height="5" fill="#D4D0C8" stroke="#000000" strokeWidth="1.2" />
          <rect x="18" y="25" width="7" height="1.5" fill="#404040" />
          <rect x="7" y="25" width="2.5" height="1.5" fill="#00AA00" />
        </svg>
      );
    case 'drive-c':
      return (
        <svg {...common}>
          <polygon points="6,10 26,10 29,15 3,15" fill="#E4E0D8" stroke="#404040" strokeWidth="1" />
          <rect x="3" y="15" width="26" height="8" fill="#C0C0C0" stroke="#000000" strokeWidth="1.2" />
          <rect x="6" y="18" width="12" height="2" fill="#404040" />
          <rect x="23" y="18" width="3" height="2" fill="#00CC00" />
        </svg>
      );
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="3" y="17" width="26" height="8" fill="#C0C0C0" stroke="#000000" strokeWidth="1.2" />
          <circle cx="16" cy="13" r="9" fill="#D8F0F8" stroke="#404040" strokeWidth="1.2" />
          <path d="M16 4 A9 9 0 0 1 25 13 L16 13 Z" fill="#FFE082" opacity="0.7" />
          <path d="M16 22 A9 9 0 0 1 7 13 L16 13 Z" fill="#80DEEA" opacity="0.7" />
          <circle cx="16" cy="13" r="2.6" fill="#FFFFFF" stroke="#404040" strokeWidth="1" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 7 H12 L14 9.5 H28 V26 H3 Z" fill="#E6B800" stroke="#000000" strokeWidth="1.2" />
          <rect x="4" y="11" width="24" height="14" fill="#FFE066" stroke="#806000" strokeWidth="1" />
          <line x1="4.5" y1="11.5" x2="27.5" y2="11.5" stroke="#FFF5CC" strokeWidth="1.2" />
          {kind === 'documents' && (
            <path d="M11 8 H23 V22 H11 Z" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
          )}
          {kind === 'pictures' && (
            <>
              <rect x="10" y="13" width="13" height="9" fill="#87CEEB" stroke="#000000" strokeWidth="1" />
              <polygon points="11,21 15,16 18,19 20,17 22,21" fill="#008000" />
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
              <polygon points="9,9 14,4 18,9" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
              <polygon points="15,9 21,5 24,10" fill="#FFFFCC" stroke="#000000" strokeWidth="1" />
            </>
          )}
          <polygon points="7,9 25,9 23,28 9,28" fill="#D4D0C8" stroke="#000000" strokeWidth="1.2" />
          <rect x="6" y="7" width="20" height="2.5" fill="#E4E0D8" stroke="#000000" strokeWidth="1" />
          <path d="M13 15 L16 12 L19 15 M19 19 L16 22 L13 19" fill="none" stroke="#008000" strokeWidth="1.8" />
        </svg>
      );
    case 'notepad':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="20" height="24" fill="#008080" stroke="#000000" strokeWidth="1.2" />
          <rect x="8" y="6" width="16" height="20" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
          <line x1="9" y1="4" x2="9" y2="7" stroke="#000000" strokeWidth="1.5" />
          <line x1="13" y1="4" x2="13" y2="7" stroke="#000000" strokeWidth="1.5" />
          <line x1="17" y1="4" x2="17" y2="7" stroke="#000000" strokeWidth="1.5" />
          <line x1="21" y1="4" x2="21" y2="7" stroke="#000000" strokeWidth="1.5" />
          <line x1="10" y1="12" x2="22" y2="12" stroke="#808080" strokeWidth="1.2" />
          <line x1="10" y1="16" x2="22" y2="16" stroke="#808080" strokeWidth="1.2" />
          <line x1="10" y1="20" x2="18" y2="20" stroke="#808080" strokeWidth="1.2" />
        </svg>
      );
    case 'text':
      return (
        <svg {...common}>
          <path d="M6 3 H20 L26 9 V28 H6 Z" fill="#FFFFFF" stroke="#000000" strokeWidth="1.2" />
          <path d="M20 3 V9 H26" fill="#C0C0C0" stroke="#000000" strokeWidth="1" />
          <line x1="9" y1="13" x2="23" y2="13" stroke="#808080" strokeWidth="1.2" />
          <line x1="9" y1="17" x2="23" y2="17" stroke="#808080" strokeWidth="1.2" />
          <line x1="9" y1="21" x2="18" y2="21" stroke="#808080" strokeWidth="1.2" />
        </svg>
      );
    case 'settings':
    case 'properties':
    case 'system':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#C0C0C0" stroke="#000000" strokeWidth="1.2" />
          <rect x="4" y="5" width="24" height="4" fill="#000080" />
          <circle cx="13" cy="17" r="4.5" fill="#808080" stroke="#000000" strokeWidth="1.2" />
          <rect x="19" y="13" width="5" height="9" fill="#FFE066" stroke="#000000" strokeWidth="1" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <rect x="5" y="5" width="10" height="10" fill="#FF3B21" stroke="#000000" strokeWidth="1" />
          <rect x="17" y="5" width="10" height="10" fill="#00A800" stroke="#000000" strokeWidth="1" />
          <rect x="5" y="17" width="10" height="10" fill="#0055E5" stroke="#000000" strokeWidth="1" />
          <rect x="17" y="17" width="10" height="10" fill="#FFD800" stroke="#000000" strokeWidth="1" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" fill="#CC0000" stroke="#000000" strokeWidth="1.2" />
          <line x1="11" y1="11" x2="21" y2="21" stroke="#FFFFFF" strokeWidth="2.6" />
          <line x1="21" y1="11" x2="11" y2="21" stroke="#FFFFFF" strokeWidth="2.6" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,4 29,27 3,27" fill="#FFFF00" stroke="#000000" strokeWidth="1.3" />
          <line x1="16" y1="11" x2="16" y2="20" stroke="#000000" strokeWidth="2.5" />
          <circle cx="16" cy="23.5" r="1.4" fill="#000000" />
        </svg>
      );
    case 'msg-question':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" fill="#FFFFFF" stroke="#000000" strokeWidth="1.3" />
          <text x="16" y="22" textAnchor="middle" fontSize="17" fontWeight="bold" fill="#000080">?</text>
        </svg>
      );
    case 'msg-info':
    case 'msgbox':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" fill="#FFFFFF" stroke="#000000" strokeWidth="1.3" />
          <text x="16" y="22" textAnchor="middle" fontSize="17" fontWeight="bold" fill="#0000AA">i</text>
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#C0C0C0" stroke="#000000" strokeWidth="1.2" />
          <rect x="4" y="5" width="24" height="5" fill="#000080" />
          <rect x="7" y="12" width="18" height="12" fill="#FFFFFF" stroke="#808080" strokeWidth="1" />
        </svg>
      );
  }
};
