import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 1.0 (1985) — Crisp 1-bit / CGA Orthogonal Bitmap Pixel Icons */
export const Win1Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const, shapeRendering: 'crispEdges' as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="24" height="17" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="7" y="6" width="18" height="11" fill="#0000AA" stroke="#000000" strokeWidth="1.5" />
          <rect x="9" y="8" width="6" height="2" fill="#00AAAA" />
          <rect x="3" y="22" width="26" height="6" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="19" y="24" width="7" height="2" fill="#000000" />
        </svg>
      );
    case 'drive-c':
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="3" y="10" width="26" height="12" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="6" y="15" width="12" height="2" fill="#000000" />
          <rect x="22" y="14" width="4" height="4" fill={kind === 'drive-d' ? '#00AAAA' : '#0000AA'} />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 7 H13 L15 10 H29 V26 H3 Z" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <line x1="3" y1="12" x2="29" y2="12" stroke="#000000" strokeWidth="2" />
          {kind !== 'folder' && <rect x="9" y="15" width="14" height="7" fill="#00AAAA" stroke="#000000" strokeWidth="1.5" />}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          <rect x="6" y="7" width="20" height="3" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="8" y="10" width="16" height="18" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <line x1="12" y1="13" x2="12" y2="25" stroke="#000000" strokeWidth="2" />
          <line x1="16" y1="13" x2="16" y2="25" stroke="#000000" strokeWidth="2" />
          <line x1="20" y1="13" x2="20" y2="25" stroke="#000000" strokeWidth="2" />
          {kind === 'recycle-full' && <rect x="10" y="4" width="12" height="3" fill="#00AAAA" stroke="#000000" strokeWidth="1.5" />}
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="3" width="20" height="26" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="6" y="3" width="20" height="4" fill="#0000AA" />
          <line x1="9" y1="11" x2="23" y2="11" stroke="#000000" strokeWidth="2" />
          <line x1="9" y1="16" x2="23" y2="16" stroke="#000000" strokeWidth="2" />
          <line x1="9" y1="21" x2="18" y2="21" stroke="#000000" strokeWidth="2" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="26" height="22" fill="#000000" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M7 12 L11 15 L7 18" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="13" y="17" width="6" height="2" fill="#00AAAA" />
        </svg>
      );
    case 'calculator':
      return (
        <svg {...common}>
          <rect x="6" y="3" width="20" height="26" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="9" y="6" width="14" height="5" fill="#00AAAA" stroke="#000000" strokeWidth="1.5" />
          <rect x="9" y="14" width="3" height="3" fill="#000000" />
          <rect x="14.5" y="14" width="3" height="3" fill="#000000" />
          <rect x="20" y="14" width="3" height="3" fill="#000000" />
          <rect x="9" y="20" width="3" height="3" fill="#000000" />
          <rect x="14.5" y="20" width="3" height="3" fill="#000000" />
          <rect x="20" y="20" width="3" height="3" fill="#0000AA" />
        </svg>
      );
    case 'paint':
    case 'image':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="8" y="9" width="7" height="7" fill="#0000AA" />
          <rect x="16" y="14" width="8" height="8" fill="#00AAAA" stroke="#000000" strokeWidth="1.5" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="24" height="24" fill="#000000" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="9" y1="9" x2="23" y2="23" stroke="#FFFFFF" strokeWidth="3" />
          <line x1="23" y1="9" x2="9" y2="23" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,4 29,27 3,27" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="14.5" y="11" width="3" height="9" fill="#000000" />
          <rect x="14.5" y="22" width="3" height="3" fill="#000000" />
        </svg>
      );
    case 'msg-question':
    case 'msg-info':
    case 'msgbox':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="24" height="24" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="14.5" y="9" width="3" height="3" fill="#0000AA" />
          <rect x="14.5" y="14" width="3" height="10" fill="#0000AA" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="24" height="24" fill="#0000AA" stroke="#000000" strokeWidth="2" />
          <line x1="16" y1="4" x2="16" y2="28" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="4" y1="16" x2="28" y2="16" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
          <rect x="4" y="5" width="24" height="5" fill="#0000AA" />
          <rect x="9" y="14" width="14" height="8" fill="#00AAAA" stroke="#000000" strokeWidth="1.5" />
        </svg>
      );
  }
};
