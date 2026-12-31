import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 3.1 (1992) — Classic 16-Color VGA Pixel-Outlined MDI Icons */
export const Win31Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const, shapeRendering: 'crispEdges' as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="5" y="4" width="22" height="16" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <rect x="7" y="6" width="18" height="12" fill="#000080" stroke="#000000" strokeWidth="1" />
          <rect x="9" y="8" width="6" height="4" fill="#00FFFF" />
          <rect x="3" y="21" width="26" height="6" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <rect x="19" y="23" width="6" height="2" fill="#000000" />
          <rect x="7" y="23" width="2" height="2" fill="#00FF00" />
        </svg>
      );
    case 'drive-c':
      return (
        <svg {...common}>
          <rect x="3" y="10" width="26" height="12" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <line x1="4" y1="12" x2="28" y2="12" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="7" y="15" width="11" height="2" fill="#000000" />
          <rect x="23" y="15" width="3" height="2" fill="#00FF00" />
        </svg>
      );
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="4" y="16" width="24" height="10" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <circle cx="16" cy="13" r="8" fill="#00FFFF" stroke="#000000" strokeWidth="1.5" />
          <circle cx="16" cy="13" r="2.5" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
          <rect x="8" y="20" width="16" height="2" fill="#000000" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 7 H12 L14 9.5 H29 V26 H3 Z" fill="#FFFF00" stroke="#000000" strokeWidth="1.5" />
          <rect x="4" y="11" width="24" height="14" fill="#FFFF80" stroke="#808000" strokeWidth="1" />
          {kind === 'documents' && <rect x="10" y="14" width="12" height="8" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />}
          {kind === 'pictures' && <rect x="10" y="14" width="12" height="8" fill="#00FFFF" stroke="#000080" strokeWidth="1" />}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          {kind === 'recycle-full' && <rect x="10" y="4" width="12" height="4" fill="#FFFF00" stroke="#000000" strokeWidth="1" />}
          <rect x="6" y="8" width="20" height="3" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <path d="M8 11 H24 L22 27 H10 Z" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <line x1="13" y1="14" x2="13" y2="24" stroke="#808080" strokeWidth="1.5" />
          <line x1="19" y1="14" x2="19" y2="24" stroke="#808080" strokeWidth="1.5" />
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="20" height="24" fill="#FFFFFF" stroke="#000000" strokeWidth="1.5" />
          {kind === 'notepad' && <rect x="6" y="4" width="20" height="4" fill="#008080" stroke="#000000" strokeWidth="1" />}
          <line x1="9" y1="12" x2="23" y2="12" stroke="#000080" strokeWidth="1.5" />
          <line x1="9" y1="16" x2="23" y2="16" stroke="#000080" strokeWidth="1.5" />
          <line x1="9" y1="20" x2="18" y2="20" stroke="#000080" strokeWidth="1.5" />
        </svg>
      );
    case 'settings':
    case 'properties':
    case 'system':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#C0C0C0" stroke="#000000" strokeWidth="1.5" />
          <rect x="4" y="5" width="24" height="4" fill="#000080" />
          <rect x="8" y="12" width="6" height="6" fill="#FF0000" stroke="#000000" strokeWidth="1" />
          <rect x="18" y="12" width="6" height="6" fill="#FFFF00" stroke="#000000" strokeWidth="1" />
          <rect x="8" y="20" width="16" height="3" fill="#008080" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="11" height="11" fill="#FF0000" stroke="#000000" strokeWidth="1.2" />
          <rect x="17" y="4" width="11" height="11" fill="#00FF00" stroke="#000000" strokeWidth="1.2" />
          <rect x="4" y="17" width="11" height="11" fill="#0000FF" stroke="#000000" strokeWidth="1.2" />
          <rect x="17" y="17" width="11" height="11" fill="#FFFF00" stroke="#000000" strokeWidth="1.2" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" fill="#FF0000" stroke="#000000" strokeWidth="1.5" />
          <rect x="9" y="14.5" width="14" height="3" fill="#FFFFFF" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,4 29,27 3,27" fill="#FFFF00" stroke="#000000" strokeWidth="1.5" />
          <rect x="14.5" y="11" width="3" height="9" fill="#000000" />
          <rect x="14.5" y="22" width="3" height="3" fill="#000000" />
        </svg>
      );
    case 'msg-question':
    case 'msg-info':
    case 'msgbox':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" fill="#0000FF" stroke="#000000" strokeWidth="1.5" />
          <rect x="14.5" y="9" width="3" height="3" fill="#FFFFFF" />
          <rect x="14.5" y="14" width="3" height="9" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#FFFFFF" stroke="#000000" strokeWidth="1.5" />
          <rect x="4" y="5" width="24" height="5" fill="#000080" />
          <rect x="9" y="13" width="14" height="9" fill="#C0C0C0" stroke="#000000" strokeWidth="1" />
        </svg>
      );
  }
};
