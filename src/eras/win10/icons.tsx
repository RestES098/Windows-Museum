import React from 'react';
import { EraIconProps } from '../iconTypes';

/** Windows 10 (2015) — Crisp Flat MDL2 / Fluent Hybrid Vector Icons */
export const Win10Icon: React.FC<EraIconProps> = ({ kind, size = 32, className }) => {
  const s = size;
  const common = { width: s, height: s, viewBox: '0 0 32 32', className, 'aria-hidden': true as const };

  switch (kind) {
    case 'computer':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="26" height="17" fill="#0078D7" stroke="#004E8C" strokeWidth="1.3" />
          <rect x="5" y="7" width="22" height="13" fill="#3AA0F3" />
          <rect x="13" y="22" width="6" height="3" fill="#6B7280" />
          <rect x="9" y="25" width="14" height="2" fill="#4B5563" />
        </svg>
      );
    case 'drive-c':
    case 'drive-d':
      return (
        <svg {...common}>
          <rect x="3" y="11" width="26" height="11" fill="#E5E7EB" stroke="#4B5563" strokeWidth="1.3" />
          <rect x="6" y="15" width="15" height="3" fill={kind === 'drive-d' ? '#00B294' : '#0078D7'} />
          <circle cx="24.5" cy="16.5" r="1.5" fill="#10B981" />
        </svg>
      );
    case 'folder':
    case 'documents':
    case 'pictures':
    case 'filedialog':
      return (
        <svg {...common}>
          <path d="M3 6.5 H12.5 L15 9 H29 V26 H3 Z" fill="#E8B328" />
          <rect x="3" y="10.5" width="26" height="15.5" fill="#FFE680" stroke="#D19B1B" strokeWidth="1" />
          {kind === 'documents' && <rect x="10" y="13" width="12" height="10" fill="#FFFFFF" stroke="#0078D7" strokeWidth="1.2" />}
          {kind === 'pictures' && <rect x="10" y="13" width="12" height="10" fill="#0078D7" />}
        </svg>
      );
    case 'recycle-empty':
    case 'recycle-full':
      return (
        <svg {...common}>
          {kind === 'recycle-full' && <rect x="11" y="5" width="10" height="4" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="1" />}
          <path d="M7.5 9 H24.5 L22.8 27.5 H9.2 Z" fill="#F3F4F6" stroke="#374151" strokeWidth="1.4" />
          <rect x="6" y="7" width="20" height="2.2" fill="#D1D5DB" stroke="#374151" strokeWidth="1" />
          <line x1="12.5" y1="13" x2="13" y2="24" stroke="#6B7280" strokeWidth="1.3" />
          <line x1="16" y1="13" x2="16" y2="24" stroke="#6B7280" strokeWidth="1.3" />
          <line x1="19.5" y1="13" x2="19" y2="24" stroke="#6B7280" strokeWidth="1.3" />
        </svg>
      );
    case 'notepad':
    case 'text':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="20" height="24" fill="#FFFFFF" stroke="#4B5563" strokeWidth="1.3" />
          {kind === 'notepad' && <rect x="6" y="4" width="20" height="4.5" fill="#0078D7" />}
          <line x1="9.5" y1="13" x2="22.5" y2="13" stroke="#6B7280" strokeWidth="1.3" />
          <line x1="9.5" y1="17" x2="22.5" y2="17" stroke="#6B7280" strokeWidth="1.3" />
          <line x1="9.5" y1="21" x2="18" y2="21" stroke="#6B7280" strokeWidth="1.3" />
        </svg>
      );
    case 'winver':
      return (
        <svg {...common}>
          <polygon points="4,7 15,5.5 15,15 4,15" fill="#7DD3FC" stroke="#FFFFFF" strokeWidth="0.9" />
          <polygon points="17,5.2 28,3.5 28,15 17,15" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
          <polygon points="4,17 15,17 15,26.5 4,25" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
          <polygon points="17,17 28,17 28,28.5 17,26.8" fill="#7DD3FC" stroke="#FFFFFF" strokeWidth="0.9" />
        </svg>
      );
    case 'msg-error':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#E81123" />
          <line x1="11" y1="11" x2="21" y2="21" stroke="#FFFFFF" strokeWidth="2.6" />
          <line x1="21" y1="11" x2="11" y2="21" stroke="#FFFFFF" strokeWidth="2.6" />
        </svg>
      );
    case 'msg-warning':
      return (
        <svg {...common}>
          <polygon points="16,4 29,27 3,27" fill="#FFB900" />
          <line x1="16" y1="12" x2="16" y2="20" stroke="#111827" strokeWidth="2.5" />
          <circle cx="16" cy="23.5" r="1.4" fill="#111827" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" fill="#FFFFFF" stroke="#0078D7" strokeWidth="1.5" />
          <rect x="4" y="5" width="24" height="5" fill="#0078D7" />
          <circle cx="16" cy="18" r="4.5" fill="none" stroke="#0078D7" strokeWidth="1.8" />
        </svg>
      );
  }
};
