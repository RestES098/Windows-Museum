/**
 * Phase 5E-1.5: Bespoke Era-Aware Inline-SVG App Icon Library
 * - 19 unmistakable, high-craft vector icons eliminating recycled bomb/notepad glyphs.
 * - Subtle era polish: crisp monochrome/16-bit outlines (1.0/3.1), classic beveled 32-bit
 *   shading (95/xp), glass specular sheen (vista/7), and modern clean geometry (8/10/11).
 * - Zero external assets, zero Unicode emojis.
 */
import React from 'react';
import type { EraId } from '../kernel/types';

export type AppSpecificIconId =
  | 'minesweeper'
  | 'solitaire'
  | 'skifree'
  | 'reversi'
  | 'pinball'
  | 'cardfile'
  | 'clock'
  | 'wordpad'
  | 'charmap'
  | 'stickynotes'
  | 'soundrecorder'
  | 'moviemaker'
  | 'archive'
  | 'messenger'
  | 'welcome95'
  | 'tourxp'
  | 'defrag'
  | 'winamp'
  | 'quests'
  | 'snippingtool'
  | 'purbleplace'
  | 'mediacenter'
  | 'dreamscene'
  | 'clipboard'
  | 'personalization'
  | 'chesstitans'
  | 'findfiles'
  | 'scandisk'
  | 'gamesexplorer'
  | 'welcomecenter'
  | 'gettingstarted'
  | 'msconfig'
  | 'eventvwr'
  | 'drwatson'
  | 'winsecurity'
  | 'calendar'
  | 'clipbrd'
  | 'sysedit'
  | 'spooler'
  | 'recorder'
  | 'palette'
  | 'hover'
  | 'inkball'
  | 'dxdiag'
  | 'msinfo32'
  | 'mahjong'
  | 'spider'
  | 'freecell'
  | 'osk'
  | 'tinker'
  | 'hearts'
  | 'outlookexpress'
  | 'photogallery'
  | 'mobilitycenter'
  | 'magnifier'
  | 'mediaplayer';

export interface AppSpecificIconProps {
  id: AppSpecificIconId;
  size?: number;
  era?: EraId;
  className?: string;
}

export function resolveDesktopAppIconId(desktopItemId: string): AppSpecificIconId | null {
  switch (desktopItemId) {
    case 'v:minesweeper':
      return 'minesweeper';
    case 'v:winamp':
      return 'winamp';
    case 'v:archive':
      return 'archive';
    case 'v:messenger':
    case 'v:yahoo':
      return 'messenger';
    default:
      return null;
  }
}

export const AppSpecificIcon: React.FC<AppSpecificIconProps> = ({
  id,
  size = 20,
  era = 'xp',
  className = '',
}) => {
  const isRetro = era === '1.0' || era === '3.1';
  const isGlass = era === 'vista' || era === '7';
  const isModern = era === '8' || era === '10' || era === '11';
  const uid = `asi-${id}-${era.replace('.', '')}`;

  const renderGlyph = () => {
    switch (id) {
      case 'minesweeper':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx={isModern ? 4 : isRetro ? 0 : 2.5} fill={isGlass ? '#D9ECFF' : isRetro ? '#E5E7EB' : '#D4D0C8'} stroke={isRetro ? '#000000' : '#475569'} strokeWidth="1.2" />
            <path d="M12 4.5v15M4.5 12h15M6.7 6.7l10.6 10.6M17.3 6.7L6.7 17.3" stroke="#111827" strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="12" cy="12" r="5.1" fill="#111827" stroke="#334155" strokeWidth="0.7" />
            <circle cx="10.2" cy="10.1" r="1.45" fill="#FFFFFF" />
            <circle cx="14" cy="14" r="1.15" fill="#EF4444" />
            {isGlass && <path d="M2.5 3.5h19v7.2c-6 1.5-13 1.5-19 0Z" fill="#FFFFFF" opacity="0.28" />}
          </>
        );

      case 'solitaire':
        return (
          <>
            <g transform="rotate(-11 9.5 13)">
              <rect x="3.5" y="4.5" width="11.5" height="15.5" rx="1.6" fill="#FFFFFF" stroke={isRetro ? '#000000' : '#334155'} strokeWidth="1.2" />
              <polygon points="9.2,8.5 12,12 9.2,15.5 6.4,12" fill="#DC2626" />
              <rect x="5" y="6" width="2" height="1.2" fill="#DC2626" />
            </g>
            <g transform="rotate(9 15 12)">
              <rect x="9" y="3.5" width="11.5" height="15.5" rx="1.6" fill="#FFFFFF" stroke={isRetro ? '#000000' : '#1E293B'} strokeWidth="1.25" />
              <path d="M14.8 7.5c-1.2 1.7-3.4 3.4-3.4 5a2 2 0 0 0 2.7 1.9l-.6 2.1h2.6l-.6-2.1a2 2 0 0 0 2.7-1.9c0-1.6-2.2-3.3-3.4-5Z" fill="#111827" />
              <circle cx="11.3" cy="6.1" r="0.85" fill="#111827" />
            </g>
            {isGlass && <rect x="9.5" y="4" width="10.5" height="6" rx="1" fill="#FFFFFF" opacity="0.22" transform="rotate(9 15 12)" />}
          </>
        );

      case 'skifree':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx={isModern ? 4 : isRetro ? 0 : 2.5} fill="#E0F2FE" stroke={isRetro ? '#000000' : '#0284C7'} strokeWidth="1.2" />
            <path d="M2 16L22 9v13H2Z" fill="#FFFFFF" />
            <path d="M2 17L22 10" stroke="#93C5FD" strokeWidth="0.9" />
            <polygon points="18,6 15,12.5 21,12.5" fill="#15803D" />
            <polygon points="18,9.5 14.2,16 21.8,16" fill="#166534" />
            <rect x="17.2" y="16" width="1.6" height="2.4" fill="#78350F" />
            <line x1="5" y1="15.5" x2="12.5" y2="17.8" stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="5.6" y1="13.8" x2="13.1" y2="16.1" stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M8 9.2L10.2 13.8" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="8.2" cy="6.8" r="2" fill="#FDBA74" stroke="#7C2D12" strokeWidth="0.8" />
            <path d="M6.3 6.3a2 2 0 0 1 3.8 0Z" fill="#1D4ED8" />
          </>
        );

      case 'reversi':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx={isModern ? 3 : isRetro ? 0 : 2} fill="#15803D" stroke={isRetro ? '#000000' : '#064E3B'} strokeWidth="1.4" />
            <line x1="12" y1="2" x2="12" y2="22" stroke="#052E16" strokeWidth="1.3" />
            <line x1="2" y1="12" x2="22" y2="12" stroke="#052E16" strokeWidth="1.3" />
            <circle cx="7" cy="7" r="3.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.9" />
            <circle cx="17" cy="7" r="3.2" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
            <circle cx="7" cy="17" r="3.2" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
            <circle cx="17" cy="17" r="3.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.9" />
            <circle cx="6" cy="6" r="0.9" fill="#E2E8F0" />
            <circle cx="16" cy="16" r="0.9" fill="#E2E8F0" />
            <circle cx="15.8" cy="5.8" r="0.9" fill="#64748B" />
            <circle cx="5.8" cy="15.8" r="0.9" fill="#64748B" />
          </>
        );

      case 'pinball':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="100%" stopColor="#312E81" />
              </linearGradient>
              <radialGradient id={`${uid}-ball`} cx="35%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="55%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#334155" />
              </radialGradient>
            </defs>
            <rect x="2" y="2" width="20" height="20" rx={isModern ? 4 : 3} fill={`url(#${uid}-bg)`} stroke="#38BDF8" strokeWidth="1.3" />
            <circle cx="9.2" cy="9.4" r="4.6" fill="#0EA5E9" stroke="#E879F9" strokeWidth="1.4" />
            <circle cx="9.2" cy="9.4" r="2.1" fill="#FDE047" />
            <path d="M16.5 4.2l2.6 5.2-1.8.8 1.5 3.6-2.4.9-1.5-3.6-1.8.8Z" fill="#F97316" stroke="#FEF08A" strokeWidth="0.6" />
            <circle cx="16.2" cy="16.8" r="3.4" fill={`url(#${uid}-ball)`} stroke="#0F172A" strokeWidth="0.6" />
            <path d="M5 19.2L11 16" stroke="#22D3EE" strokeWidth="2.1" strokeLinecap="round" />
          </>
        );

      case 'cardfile':
        return (
          <>
            <rect x="3" y="4" width="17" height="10" rx="1" fill="#FDE68A" stroke="#78350F" strokeWidth="1.1" />
            <rect x="3" y="3" width="6" height="2.6" rx="0.6" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.8" />
            <rect x="4" y="7" width="17" height="10.5" rx="1" fill="#BFDBFE" stroke="#1E3A8A" strokeWidth="1.1" />
            <rect x="9.5" y="5.7" width="6.5" height="2.6" rx="0.6" fill="#22C55E" stroke="#14532D" strokeWidth="0.8" />
            <rect x="2.5" y="10" width="18.5" height="11" rx="1.2" fill="#FFFFFF" stroke={isRetro ? '#000000' : '#1E293B'} strokeWidth="1.25" />
            <line x1="2.5" y1="13.2" x2="21" y2="13.2" stroke="#EF4444" strokeWidth="1.1" />
            <line x1="5" y1="15.8" x2="17" y2="15.8" stroke="#64748B" strokeWidth="1.1" />
            <line x1="5" y1="18.2" x2="14" y2="18.2" stroke="#94A3B8" strokeWidth="1.1" />
          </>
        );

      case 'clock':
        return (
          <>
            <circle cx="12" cy="12" r="9.4" fill={isModern ? '#0EA5E9' : '#008080'} stroke={isRetro ? '#000000' : '#0F172A'} strokeWidth="1.3" />
            <circle cx="12" cy="12" r="7.4" fill="#FFFFFF" stroke="#475569" strokeWidth="0.9" />
            <line x1="12" y1="5.6" x2="12" y2="7.1" stroke="#0F172A" strokeWidth="1.3" />
            <line x1="12" y1="16.9" x2="12" y2="18.4" stroke="#0F172A" strokeWidth="1.3" />
            <line x1="5.6" y1="12" x2="7.1" y2="12" stroke="#0F172A" strokeWidth="1.3" />
            <line x1="16.9" y1="12" x2="18.4" y2="12" stroke="#0F172A" strokeWidth="1.3" />
            <line x1="12" y1="12" x2="12" y2="7.8" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="12" y1="12" x2="15.8" y2="13.6" stroke="#DC2626" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="12" cy="12" r="1.2" fill="#0F172A" />
          </>
        );

      case 'wordpad':
        return (
          <>
            <path d="M4 2.8h10.5L18.5 7v14.2H4Z" fill="#FFFFFF" stroke={isRetro ? '#000000' : '#334155'} strokeWidth="1.2" />
            <path d="M14.5 2.8V7h4" fill="#DBEAFE" stroke={isRetro ? '#000000' : '#334155'} strokeWidth="1" />
            <rect x="6" y="6.2" width="5.5" height="2" rx="0.4" fill="#2563EB" />
            <line x1="6" y1="10.4" x2="15.5" y2="10.4" stroke="#1E40AF" strokeWidth="1.2" />
            <line x1="6" y1="13" x2="13.5" y2="13" stroke="#64748B" strokeWidth="1.1" />
            <line x1="6" y1="15.6" x2="12.5" y2="15.6" stroke="#94A3B8" strokeWidth="1.1" />
            <path d="M12.5 18.8l6.8-6.8 2.2 2.2-6.8 6.8-3.2 1Z" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.9" />
            <path d="M18.3 13l1.7-1.7 2.1 2.1-1.7 1.7Z" fill="#FACC15" />
          </>
        );

      case 'charmap':
        return (
          <>
            <rect x="2.2" y="2.2" width="19.6" height="19.6" rx={isModern ? 3 : 1.8} fill="#CBD5E1" stroke={isRetro ? '#000000' : '#334155'} strokeWidth="1.2" />
            <rect x="3.8" y="3.8" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="9.6" y="3.8" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="15.4" y="3.8" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="3.8" y="9.6" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="9.6" y="9.6" width="4.8" height="4.8" rx="0.6" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="0.9" />
            <rect x="15.4" y="9.6" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="3.8" y="15.4" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="9.6" y="15.4" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <rect x="15.4" y="15.4" width="4.8" height="4.8" rx="0.6" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.7" />
            <text x="12" y="14" textAnchor="middle" fontSize="6.4" fontFamily="Georgia, serif" fontWeight="bold" fill="#0F172A">A</text>
          </>
        );

      case 'stickynotes':
        return (
          <>
            <path d="M3 3h18v13.5L16.5 21H3Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
            <rect x="3" y="3" width="18" height="4" fill="#FACC15" />
            <path d="M16.5 16.5H21L16.5 21Z" fill="#EAB308" stroke="#A16207" strokeWidth="0.8" />
            <line x1="6" y1="10.2" x2="17.5" y2="10.2" stroke="#713F12" strokeWidth="1.15" strokeLinecap="round" />
            <line x1="6" y1="13.2" x2="15.5" y2="13.2" stroke="#713F12" strokeWidth="1.15" strokeLinecap="round" />
            <line x1="6" y1="16.2" x2="13" y2="16.2" stroke="#A16207" strokeWidth="1.15" strokeLinecap="round" />
          </>
        );

      case 'soundrecorder':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx={isModern ? 4 : isRetro ? 0 : 2.5} fill="#0F172A" stroke={isRetro ? '#000000' : '#475569'} strokeWidth="1.2" />
            <polyline points="3.5,14 6.2,14 7.7,9.5 9.5,17.2 11.4,11.2 13,14 20.5,14" fill="none" stroke="#22C55E" strokeWidth="1.6" strokeLinejoin="round" />
            <rect x="13.8" y="4.2" width="4.4" height="7" rx="2.2" fill="#CBD5E1" stroke="#334155" strokeWidth="0.8" />
            <path d="M12.5 8.5a3.5 3.5 0 0 0 7 0" fill="none" stroke="#94A3B8" strokeWidth="1.1" />
            <line x1="16" y1="12" x2="16" y2="15.2" stroke="#94A3B8" strokeWidth="1.1" />
            <circle cx="6.2" cy="6.5" r="2" fill="#EF4444" />
          </>
        );

      case 'moviemaker':
        return (
          <>
            <rect x="2.5" y="4" width="19" height="16.5" rx="2.2" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="1.2" />
            <rect x="2.5" y="4" width="19" height="4.8" rx="1.2" fill="#0EA5E9" />
            <path d="M5 4l2.2 4.8M9.5 4l2.2 4.8M14 4l2.2 4.8M18.5 4l1.5 3.3" stroke="#E0F2FE" strokeWidth="1.6" />
            <rect x="5" y="10.8" width="14" height="7.4" rx="1" fill="#0F172A" stroke="#93C5FD" strokeWidth="0.9" />
            <polygon points="10.2,12.2 15.2,14.5 10.2,16.8" fill="#38BDF8" />
            <rect x="3.5" y="11" width="1.2" height="1.2" fill="#E2E8F0" />
            <rect x="3.5" y="13.8" width="1.2" height="1.2" fill="#E2E8F0" />
            <rect x="3.5" y="16.6" width="1.2" height="1.2" fill="#E2E8F0" />
          </>
        );

      case 'archive':
        return (
          <>
            <rect x="3.5" y="3.5" width="17" height="5" rx="1" fill="#7C3AED" stroke="#2E1065" strokeWidth="1" />
            <rect x="3.5" y="9.5" width="17" height="5" rx="1" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
            <rect x="3.5" y="15.5" width="17" height="5" rx="1" fill="#16A34A" stroke="#14532D" strokeWidth="1" />
            <rect x="10.2" y="2.8" width="3.6" height="18.4" rx="0.6" fill="#FACC15" stroke="#854D0E" strokeWidth="0.9" />
            <rect x="9.6" y="10.3" width="4.8" height="3.4" rx="0.5" fill="#FDE047" stroke="#78350F" strokeWidth="0.9" />
            <line x1="12" y1="11.2" x2="12" y2="12.8" stroke="#78350F" strokeWidth="0.9" />
          </>
        );

      case 'messenger':
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-orb`} cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#E9D5FF" />
                <stop offset="45%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#4C1D95" />
              </radialGradient>
            </defs>
            <path d="M5 17.5L3.8 21l4.6-1.8a9 9 0 1 0-3.4-1.7Z" fill={`url(#${uid}-orb)`} stroke="#FACC15" strokeWidth="1.2" />
            <circle cx="9.6" cy="10.5" r="1.15" fill="#FFFFFF" />
            <circle cx="14.4" cy="10.5" r="1.15" fill="#FFFFFF" />
            <path d="M8.5 13.5c1 1.7 6 1.7 7 0" fill="none" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M18.4 4.2c1.8-.3 2.8.8 2 2.4" fill="none" stroke="#FACC15" strokeWidth="1.2" strokeLinecap="round" />
          </>
        );

      case 'welcome95':
        return (
          <>
            <line x1="12" y1="1.6" x2="12" y2="3.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="4.4" y1="4.6" x2="5.8" y2="6" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="19.6" y1="4.6" x2="18.2" y2="6" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="2.4" y1="10.5" x2="4.4" y2="10.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="21.6" y1="10.5" x2="19.6" y2="10.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M12 4.6a5.9 5.9 0 0 0-3.6 10.6c.6.5 1 1.2 1 2h5.2c0-.8.4-1.5 1-2A5.9 5.9 0 0 0 12 4.6Z" fill="#FDE047" stroke="#A16207" strokeWidth="1.2" />
            <path d="M10.4 13.6c.3-2.5 3-2.5 3.2 0" fill="none" stroke="#B45309" strokeWidth="1.1" />
            <rect x="9.2" y="17.2" width="5.6" height="3.6" rx="1" fill="#94A3B8" stroke="#334155" strokeWidth="1" />
            <line x1="9.4" y1="19" x2="14.6" y2="19" stroke="#334155" strokeWidth="0.9" />
          </>
        );

      case 'tourxp':
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-xp`} cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </radialGradient>
            </defs>
            <circle cx="12" cy="12" r="9.6" fill={`url(#${uid}-xp)`} stroke="#FFFFFF" strokeWidth="1.2" />
            <path d="M6.4 8.2q2.6-1.4 5.2-.1v4.1q-2.6-1.3-5.2.1Z" fill="#EF4444" />
            <path d="M12.4 8.4q2.6 1.3 5.2-.1v4.1q-2.6 1.4-5.2.1Z" fill="#22C55E" />
            <path d="M6.4 13.1q2.6-1.4 5.2-.1v4.1q-2.6-1.3-5.2.1Z" fill="#3B82F6" />
            <path d="M12.4 13.3q2.6 1.3 5.2-.1v4.1q-2.6 1.4-5.2.1Z" fill="#FACC15" />
            <ellipse cx="10" cy="6.2" rx="4.5" ry="1.8" fill="#FFFFFF" opacity="0.32" />
          </>
        );

      case 'defrag':
        return (
          <>
            <rect x="2" y="2.8" width="20" height="18.4" rx={isModern ? 3 : 1.5} fill="#0F172A" stroke={isRetro ? '#000000' : '#475569'} strokeWidth="1.2" />
            <rect x="4" y="5" width="3.5" height="3.2" fill="#2563EB" />
            <rect x="8.2" y="5" width="3.5" height="3.2" fill="#38BDF8" />
            <rect x="12.4" y="5" width="3.5" height="3.2" fill="#2563EB" />
            <rect x="16.6" y="5" width="3.4" height="3.2" fill="#EF4444" />
            <rect x="4" y="9.2" width="3.5" height="3.2" fill="#38BDF8" />
            <rect x="8.2" y="9.2" width="3.5" height="3.2" fill="#EF4444" />
            <rect x="12.4" y="9.2" width="3.5" height="3.2" fill="#22C55E" />
            <rect x="16.6" y="9.2" width="3.4" height="3.2" fill="#CBD5E1" />
            <rect x="4" y="14.6" width="16" height="4" rx="0.8" fill="#1E293B" stroke="#64748B" strokeWidth="0.7" />
            <rect x="4.6" y="15.2" width="10.4" height="2.8" rx="0.4" fill="#22C55E" />
          </>
        );

      case 'calendar':
        return (
          <>
            <rect x="2.5" y="4" width="19" height="17" rx={isRetro ? 0 : 2} fill="#FFFFFF" stroke={isRetro ? '#000000' : '#334155'} strokeWidth="1.3" />
            <rect x="2.5" y="4" width="19" height="5" fill="#DC2626" stroke={isRetro ? '#000000' : '#991B1B'} strokeWidth="1" />
            <line x1="7" y1="2.2" x2="7" y2="5.5" stroke="#1E293B" strokeWidth="1.8" />
            <line x1="17" y1="2.2" x2="17" y2="5.5" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="5.2" y="11.5" width="3" height="2.6" fill="#000080" />
            <rect x="10.5" y="11.5" width="3" height="2.6" fill="#334155" />
            <rect x="15.8" y="11.5" width="3" height="2.6" fill="#334155" />
            <rect x="5.2" y="16" width="3" height="2.6" fill="#334155" />
            <rect x="10.5" y="16" width="3" height="2.6" fill="#DC2626" />
          </>
        );

      case 'clipbrd':
        return (
          <>
            <rect x="4" y="4" width="16" height="17.5" rx={isRetro ? 0 : 1.5} fill="#A16207" stroke={isRetro ? '#000000' : '#451A03'} strokeWidth="1.3" />
            <rect x="6" y="6.2" width="12" height="13.2" fill="#FFFFFF" stroke="#475569" strokeWidth="0.9" />
            <rect x="8.2" y="2" width="7.6" height="3.8" fill="#CBD5E1" stroke="#000000" strokeWidth="1" />
            <line x1="8" y1="10" x2="16" y2="10" stroke="#000080" strokeWidth="1.4" />
            <line x1="8" y1="13" x2="15" y2="13" stroke="#334155" strokeWidth="1.2" />
            <line x1="8" y1="16" x2="13.5" y2="16" stroke="#334155" strokeWidth="1.2" />
          </>
        );

      case 'sysedit':
        return (
          <>
            <rect x="2" y="2.5" width="12.5" height="11.5" fill="#CBD5E1" stroke="#000000" strokeWidth="1.1" />
            <rect x="2" y="2.5" width="12.5" height="3" fill="#475569" />
            <rect x="5.5" y="6" width="12.5" height="11.5" fill="#E2E8F0" stroke="#000000" strokeWidth="1.1" />
            <rect x="5.5" y="6" width="12.5" height="3" fill="#1D4ED8" />
            <rect x="9" y="9.5" width="13" height="12" fill="#FFFFFF" stroke="#000080" strokeWidth="1.2" />
            <rect x="9" y="9.5" width="13" height="3.2" fill="#000080" />
            <line x1="11" y1="15" x2="19.5" y2="15" stroke="#0F172A" strokeWidth="1.1" />
            <line x1="11" y1="18" x2="18" y2="18" stroke="#0F172A" strokeWidth="1.1" />
          </>
        );

      case 'spooler':
        return (
          <>
            <rect x="6" y="2.5" width="12" height="6" fill="#FFFFFF" stroke="#000000" strokeWidth="1.1" />
            <rect x="2.5" y="8" width="19" height="8.5" rx={isRetro ? 0 : 1.5} fill="#D4D0C8" stroke="#000000" strokeWidth="1.2" />
            <rect x="6" y="14" width="12" height="7.5" fill="#FFFFFF" stroke="#000000" strokeWidth="1.1" />
            <line x1="8" y1="16.5" x2="16" y2="16.5" stroke="#334155" strokeWidth="1.1" />
            <line x1="8" y1="19" x2="14.5" y2="19" stroke="#334155" strokeWidth="1.1" />
            <circle cx="18" cy="11.2" r="1.3" fill="#16A34A" />
          </>
        );

      case 'recorder':
        return (
          <>
            <rect x="2" y="4.5" width="20" height="15" rx={isRetro ? 0 : 2} fill="#334155" stroke="#000000" strokeWidth="1.2" />
            <rect x="4" y="6.8" width="16" height="8" fill="#0F172A" stroke="#64748B" strokeWidth="0.9" />
            <circle cx="8" cy="10.8" r="2.7" fill="#E5E7EB" stroke="#000000" strokeWidth="0.9" />
            <circle cx="16" cy="10.8" r="2.7" fill="#E5E7EB" stroke="#000000" strokeWidth="0.9" />
            <circle cx="8" cy="10.8" r="0.9" fill="#000000" />
            <circle cx="16" cy="10.8" r="0.9" fill="#000000" />
            <circle cx="5.5" cy="17.2" r="1.3" fill="#EF4444" />
            <rect x="9" y="16.4" width="9" height="1.6" fill="#CBD5E1" />
          </>
        );

      case 'hover':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx={isRetro ? 0 : 3} fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
            <ellipse cx="12" cy="14.5" rx="7.8" ry="4.2" fill="#0284C7" stroke="#E0F2FE" strokeWidth="1" />
            <ellipse cx="12" cy="11.6" rx="4.2" ry="2.6" fill="#FACC15" stroke="#B45309" strokeWidth="0.8" />
            <line x1="16.5" y1="6" x2="16.5" y2="12.5" stroke="#FFFFFF" strokeWidth="1.3" />
            <polygon points="16.5,6 20.5,7.8 16.5,9.6" fill="#38BDF8" />
          </>
        );

      case 'mediaplayer':
        if (era === '1.0' || era === '3.1') {
          return (
            <>
              <rect x="3" y="4" width="18" height="16" fill="#D4D0C8" stroke="#000000" strokeWidth="1.3" />
              <rect x="5" y="6" width="14" height="9" fill="#000080" />
              <polygon points="10,8 15,10.5 10,13" fill="#FFFFFF" />
              <rect x="5" y="16.5" width="14" height="2" fill="#000000" />
            </>
          );
        }
        if (era === '95') {
          return (
            <>
              <circle cx="12" cy="12" r="9.4" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
              <circle cx="12" cy="12" r="5" fill="#000080" />
              <polygon points="10.5,9.4 15.2,12 10.5,14.6" fill="#38BDF8" />
            </>
          );
        }
        if (era === 'xp') {
          return (
            <>
              <circle cx="12" cy="12" r="9.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" />
              <path d="M5 10a8 8 0 0 1 12-4" stroke="#FB923C" strokeWidth="2.4" fill="none" />
              <polygon points="10,8.2 16,12 10,15.8" fill="#FFFFFF" />
            </>
          );
        }
        if (era === 'vista') {
          return (
            <>
              <circle cx="12" cy="12" r="9.5" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="6.4" fill="#0891B2" />
              <polygon points="10.2,8.5 16,12 10.2,15.5" fill="#FFFFFF" />
            </>
          );
        }
        if (era === '7') {
          return (
            <>
              <circle cx="12" cy="12" r="9.5" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.4" />
              <polygon points="9.8,8 16.5,12 9.8,16" fill="#FFFFFF" />
            </>
          );
        }
        if (era === '8' || era === '10') {
          return (
            <>
              <rect x="2.5" y="2.5" width="19" height="19" rx="2" fill={era === '8' ? '#107C10' : '#0078D7'} />
              <polygon points="9.5,7.2 17,12 9.5,16.8" fill="#FFFFFF" />
            </>
          );
        }
        return (
          <>
            <circle cx="12" cy="12" r="9.5" fill="#F97316" stroke="#FDE68A" strokeWidth="1" />
            <circle cx="12" cy="12" r="5.5" fill="#EC4899" />
            <polygon points="10.2,8.8 15.6,12 10.2,15.2" fill="#FFFFFF" />
          </>
        );

      case 'palette':
        return (
          <>
            <path d="M12 2.8C6.6 2.8 2.4 6.6 2.4 11.4c0 4.6 3.5 8.1 8 8.1h1.5c1.1 0 1.8-.8 1.8-1.8 0-.6-.3-1-.5-1.4-.3-.5-.1-1.3.7-1.3h2.1c3.2 0 5.6-2.3 5.6-5.2C21.6 5.8 17.3 2.8 12 2.8Z" fill="#FEF08A" stroke="#000000" strokeWidth="1.2" />
            <circle cx="7.4" cy="10" r="1.8" fill="#DC2626" />
            <circle cx="11.2" cy="7" r="1.8" fill="#FACC15" stroke="#000000" strokeWidth="0.6" />
            <circle cx="15.8" cy="8.4" r="1.8" fill="#0000AA" />
            <circle cx="8.8" cy="14.5" r="1.7" fill="#16A34A" />
          </>
        );

      case 'winamp':
        return (
          <>
            <polygon points="12,1.8 21.5,12 12,22.2 2.5,12" fill="#1F2937" stroke="#F59E0B" strokeWidth="1.3" />
            <polygon points="13.4,4.2 7.2,13 11.7,13 10.4,19.8 16.8,10.6 12.2,10.6" fill="#FACC15" stroke="#B45309" strokeWidth="0.9" strokeLinejoin="round" />
          </>
        );

      case 'quests':
        return (
          <>
            <circle cx="12" cy="12" r="9.4" fill="#0F172A" stroke="#FACC15" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="7.2" fill="#1E293B" stroke="#38BDF8" strokeWidth="0.8" />
            <polygon points="12,5 14.3,12 12,10.8 9.7,12" fill="#EF4444" />
            <polygon points="12,19 14.3,12 12,13.2 9.7,12" fill="#F8FAFC" />
            <circle cx="12" cy="12" r="1.5" fill="#FACC15" />
          </>
        );

      case 'snippingtool':
        return (
          <>
            <rect x="3" y="3.5" width="14.5" height="13" rx="1.2" fill={isGlass ? '#E0F2FE' : '#FFFFFF'} stroke="#DC2626" strokeWidth="1.5" strokeDasharray="2.8 2" />
            <circle cx="8" cy="18.2" r="2.6" fill="none" stroke="#334155" strokeWidth="1.6" />
            <circle cx="16.2" cy="18.2" r="2.6" fill="none" stroke="#334155" strokeWidth="1.6" />
            <path d="M9.8 16.4L19 7.8M14.4 16.4L7.2 9.2" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12.1" cy="13.8" r="1.1" fill="#0F172A" />
          </>
        );

      case 'purbleplace':
        return (
          <>
            <path d="M5.5 13h13l-1.8 7.5H7.3Z" fill="#B45309" stroke="#78350F" strokeWidth="1.1" strokeLinejoin="round" />
            <line x1="8.8" y1="13" x2="9.4" y2="20.5" stroke="#92400E" strokeWidth="1" />
            <line x1="12" y1="13" x2="12" y2="20.5" stroke="#92400E" strokeWidth="1" />
            <line x1="15.2" y1="13" x2="14.6" y2="20.5" stroke="#92400E" strokeWidth="1" />
            <path d="M4.5 13c0-3 2.4-4.2 3.8-4.2 1-2.2 6.4-2.2 7.4 0 1.4 0 3.8 1.2 3.8 4.2Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.1" />
            <circle cx="9.2" cy="10.4" r="0.85" fill="#FDE047" />
            <circle cx="14.8" cy="10.6" r="0.85" fill="#38BDF8" />
            <circle cx="12" cy="11.4" r="0.8" fill="#4ADE80" />
            <circle cx="12" cy="5.6" r="2.2" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.9" />
            <path d="M12.2 3.6c1-1.3 2.2-1.8 3.2-1.5" fill="none" stroke="#15803D" strokeWidth="1.2" strokeLinecap="round" />
          </>
        );

      case 'mediacenter':
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-mce`} cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="50%" stopColor="#16A34A" />
                <stop offset="100%" stopColor="#064E3B" />
              </radialGradient>
            </defs>
            <circle cx="12" cy="12" r="9.6" fill={`url(#${uid}-mce)`} stroke="#DCFCE7" strokeWidth="1.2" />
            <path d="M6.8 8.6q2.5-1.2 4.8-.1v3.7q-2.3-1.1-4.8.1Z" fill="#FFFFFF" />
            <path d="M12.4 8.7q2.5 1.1 4.8-.1v3.7q-2.3 1.2-4.8.1Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M6.8 13q2.5-1.2 4.8-.1v3.7q-2.3-1.1-4.8.1Z" fill="#FFFFFF" opacity="0.86" />
            <path d="M12.4 13.1q2.5 1.1 4.8-.1v3.7q-2.3 1.2-4.8.1Z" fill="#FFFFFF" opacity="0.95" />
            <ellipse cx="10.2" cy="5.8" rx="4.4" ry="1.6" fill="#FFFFFF" opacity="0.34" />
          </>
        );

      case 'dreamscene':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-ds`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="55%" stopColor="#0E7490" />
                <stop offset="100%" stopColor="#16A34A" />
              </linearGradient>
            </defs>
            <rect x="2" y="4" width="20" height="16" rx="2.4" fill={`url(#${uid}-ds)`} stroke="#A5F3FC" strokeWidth="1.2" />
            <path d="M2.5 14c3.5-5 7.5 3 11-2s6 1 8-3v10H2.5Z" fill="#2DD4BF" opacity="0.48" />
            <path d="M2.5 11.5c4.5-3.5 8 2.5 12-1s4.5 1 7-2" fill="none" stroke="#67E8F9" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="17.5" cy="7.5" r="1.4" fill="#FEF08A" />
          </>
        );

      case 'clipboard':
        return (
          <>
            <rect x="4.5" y="4.5" width="15" height="17" rx="2" fill={isModern ? '#E0F2FE' : '#F8FAFC'} stroke="#0284C7" strokeWidth="1.3" />
            <rect x="8.2" y="2.4" width="7.6" height="4" rx="1.2" fill="#0369A1" stroke="#E0F2FE" strokeWidth="0.7" />
            <line x1="7.5" y1="10" x2="16.5" y2="10" stroke="#0284C7" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="7.5" y1="13.6" x2="15.2" y2="13.6" stroke="#475569" strokeWidth="1.3" strokeLinecap="round" />
            <line x1="7.5" y1="17" x2="13.4" y2="17" stroke="#64748B" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );

      case 'personalization':
        return (
          <>
            <path d="M12 2.8a9.2 9.2 0 0 0-1.2 18.3c1.6.2 2.5-.9 2.5-2.1 0-.9-.5-1.6-.5-2.3 0-1 .8-1.8 1.9-1.8h2.6a4.1 4.1 0 0 0 4.1-4.1C21.4 6.2 17.2 2.8 12 2.8Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />
            <circle cx="7.4" cy="10.2" r="1.8" fill="#EF4444" />
            <circle cx="10.6" cy="6.8" r="1.8" fill="#3B82F6" />
            <circle cx="15.4" cy="7.2" r="1.8" fill="#22C55E" />
            <circle cx="17.8" cy="11.2" r="1.6" fill="#A855F7" />
            <path d="M15.6 19.6l4.6-6.2 1.8 1.4-4.6 6.2-2.2.8Z" fill="#0284C7" stroke="#0F172A" strokeWidth="0.7" />
          </>
        );

      case 'chesstitans':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-ct-base`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0C4A6E" />
              </linearGradient>
              <linearGradient id={`${uid}-ct-k`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#BAE6FD" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
              <linearGradient id={`${uid}-ct-q`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="55%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>
            {/* Perspective checkered Aero crystal base */}
            <polygon points="3,18 12,14 21,18 12,22" fill={`url(#${uid}-ct-base)`} stroke="#E0F2FE" strokeWidth="0.9" />
            <polygon points="7.5,16 12,14 16.5,16 12,18" fill="#FFFFFF" fillOpacity="0.48" />
            <polygon points="3,18 12,22 12,23.2 3,19.4" fill="#075985" />
            <polygon points="21,18 12,22 12,23.2 21,19.4" fill="#0C4A6E" />
            {/* Rear Cobalt Glass Queen */}
            <path d="M13 16.5l1-5.8-1.4-1.6 1.5-1.4 1.2 1.8 1.2-2.2 1.2 2.2 1.3-1.6 1.2 1.5-1.4 1.4 1 5.7Z" fill={`url(#${uid}-ct-q)`} stroke="#BAE6FD" strokeWidth="0.8" />
            {/* Front Crystal Glass King */}
            <path d="M6.2 18.2c.2-1.8 1.3-2.5 1.3-4.6 0-1.4-.9-2.2-.9-3.1h5.8c0 .9-.9 1.7-.9 3.1 0 2.1 1.1 2.8 1.3 4.6Z" fill={`url(#${uid}-ct-k)`} stroke="#0369A1" strokeWidth="0.9" />
            <rect x="8.6" y="3.2" width="1.8" height="7" rx="0.4" fill={`url(#${uid}-ct-k)`} stroke="#0369A1" strokeWidth="0.7" />
            <rect x="6.5" y="4.9" width="6" height="1.7" rx="0.4" fill={`url(#${uid}-ct-k)`} stroke="#0369A1" strokeWidth="0.7" />
            <ellipse cx="9.5" cy="18.2" rx="3.9" ry="1" fill="#E0F2FE" fillOpacity="0.75" />
          </>
        );

      case 'findfiles':
        return (
          <>
            <path d="M2 6.5h7l1.8 2H21v10.5H2Z" fill="#FACC15" stroke={isRetro ? '#000' : '#92400E'} strokeWidth="1.2" />
            <rect x="4" y="4.5" width="9" height="6" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
            <circle cx="14.5" cy="13.5" r="4.6" fill="#BAE6FD" fillOpacity="0.88" stroke="#000080" strokeWidth="1.7" />
            <line x1="17.9" y1="16.9" x2="21.5" y2="20.5" stroke="#5C3A21" strokeWidth="2.8" strokeLinecap="round" />
          </>
        );

      case 'scandisk':
        return (
          <>
            <rect x="2" y="6.5" width="16" height="12" rx="1.4" fill="#D4D0C8" stroke={isRetro ? '#000' : '#475569'} strokeWidth="1.2" />
            <rect x="4.5" y="9" width="11" height="4.5" fill="#64748B" />
            <circle cx="5.5" cy="16" r="1.1" fill="#22C55E" />
            <circle cx="15.5" cy="13.5" r="5" fill="#BFDBFE" fillOpacity="0.9" stroke="#000080" strokeWidth="1.7" />
            <path d="M13.2 13.6l1.7 1.7 3-3.4" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'gamesexplorer':
        return (
          <>
            <rect x="3" y="2.5" width="18" height="19" rx="2.5" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.2" />
            <rect x="3" y="2.5" width="18" height="4.5" rx="1.2" fill="#0F172A" />
            <rect x="6" y="10" width="12" height="8" rx="3" fill="#E0F2FE" />
            <path d="M9 12.6v2.8M7.6 14h2.8" stroke="#0C4A6E" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="14.2" cy="13.2" r="1" fill="#DC2626" />
            <circle cx="16" cy="14.8" r="1" fill="#16A34A" />
          </>
        );

      case 'welcomecenter':
        return (
          <>
            <circle cx="12" cy="12" r="9.5" fill="#0F766E" stroke="#99F6E4" strokeWidth="1.3" />
            <circle cx="12" cy="12" r="6" fill="#14B8A6" />
            <path d="M8 9.2c2.2-1.4 5.8-1.4 8 0" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <rect x="8.5" y="10.2" width="3.1" height="3.1" rx="0.4" fill="#EF4444" />
            <rect x="12.4" y="10.2" width="3.1" height="3.1" rx="0.4" fill="#22C55E" />
            <rect x="8.5" y="14" width="3.1" height="3.1" rx="0.4" fill="#3B82F6" />
            <rect x="12.4" y="14" width="3.1" height="3.1" rx="0.4" fill="#FACC15" />
          </>
        );

      case 'gettingstarted':
        return (
          <>
            <rect x="2.5" y="3" width="19" height="18" rx="3" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.2" />
            <path d="M4 13c3.5-4.5 12.5-4.5 16 0v6.5H4Z" fill="#38BDF8" opacity="0.5" />
            <path d="M12 6.2l1.6 3.5 3.8.5-2.8 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.8-2.6 3.8-.5Z" fill="#FFFFFF" />
          </>
        );

      case 'msconfig':
        return (
          <>
            <rect x="2.5" y="4" width="19" height="16" rx="2" fill="#E2E8F0" stroke="#334155" strokeWidth="1.3" />
            <rect x="2.5" y="4" width="19" height="4" rx="1" fill="#0054E3" />
            <line x1="6" y1="12" x2="18" y2="12" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="6" y1="16" x2="18" y2="16" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="9.5" cy="12" r="2" fill="#0284C7" />
            <circle cx="14.5" cy="16" r="2" fill="#16A34A" />
          </>
        );

      case 'eventvwr':
        return (
          <>
            <rect x="3" y="3" width="18" height="18" rx="2" fill="#FFFFFF" stroke="#334155" strokeWidth="1.3" />
            <rect x="3" y="3" width="18" height="4.2" fill="#0F766E" />
            <circle cx="7" cy="11" r="1.6" fill="#2563EB" />
            <line x1="10.2" y1="11" x2="18" y2="11" stroke="#64748B" strokeWidth="1.4" />
            <polygon points="7,14.5 8.8,17.5 5.2,17.5" fill="#F59E0B" />
            <line x1="10.2" y1="16.2" x2="18" y2="16.2" stroke="#64748B" strokeWidth="1.4" />
          </>
        );

      case 'drwatson':
        return (
          <>
            <rect x="2.5" y="3.5" width="19" height="17" rx="2" fill="#ECE9D8" stroke="#0054E3" strokeWidth="1.3" />
            <rect x="2.5" y="3.5" width="19" height="4" fill="#0054E3" />
            <circle cx="12" cy="13.5" r="4.6" fill="#DC2626" />
            <path d="M10.1 11.6l3.8 3.8M13.9 11.6l-3.8 3.8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );

      case 'winsecurity':
        if (era === '8') {
          return (
            <>
              <path
                d="M12 2.4L20.4 5.8V12.2C20.4 17.2 16.9 20.4 12 22C7.1 20.4 3.6 17.2 3.6 12.2V5.8Z"
                fill="#008299"
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
              <rect x="7.8" y="6.8" width="2.2" height="3.2" fill="#FFFFFF" />
              <rect x="10.9" y="6.8" width="2.2" height="3.2" fill="#FFFFFF" />
              <rect x="14" y="6.8" width="2.2" height="3.2" fill="#FFFFFF" />
              <rect x="7.8" y="10" width="8.4" height="5.6" fill="#FFFFFF" />
              <path d="M9.6 13l1.7 1.7 3.3-3.4" fill="none" stroke="#008299" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </>
          );
        }
        if (era === '10') {
          return (
            <>
              <path
                d="M12 2.2L20.5 5.4V12C20.5 17.2 17 20.6 12 22.2C7 20.6 3.5 17.2 3.5 12V5.4Z"
                fill="#0078D7"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <path d="M12 3.8L18.9 6.4V12C18.9 16.3 16 19.2 12 20.6Z" fill="#2B88D8" />
              <path d="M8.5 12.3l2.4 2.4 4.8-5" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </>
          );
        }
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-sec-a`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="55%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <linearGradient id={`${uid}-sec-b`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M12 2L20.8 5.2V12C20.8 17.4 17.2 20.8 12 22.4C6.8 20.8 3.2 17.4 3.2 12V5.2Z"
              fill={`url(#${uid}-sec-a)`}
              stroke="#E0F2FE"
              strokeWidth="1"
            />
            <path d="M12 3.2L19.4 6V12C19.4 16.4 16.4 19.4 12 20.9Z" fill={`url(#${uid}-sec-b)`} />
            <circle cx="15.8" cy="15.8" r="4.6" fill="#10B981" stroke="#FFFFFF" strokeWidth="1" />
            <path d="M13.8 15.8l1.3 1.4 2.7-2.8" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'inkball':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx={isModern ? 4 : 3} fill="#0C4A6E" stroke="#BAE6FD" strokeWidth="1.2" />
            <circle cx="8" cy="8.2" r="3.8" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
            <circle cx="15.8" cy="14" r="3.8" fill="#FACC15" stroke="#FFFFFF" strokeWidth="0.9" />
            <path d="M3.5 17 Q11 20 20.5 7.5" fill="none" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M3.5 16.5 Q11 19.5 20.5 7" fill="none" stroke="#E2E8F0" strokeWidth="0.7" strokeLinecap="round" opacity="0.65" />
          </>
        );
      case 'dxdiag':
        return (
          <>
            <circle cx="12" cy="12" r="9.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
            <path d="M6 6l12 12M18 6L6 18" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="12" cy="12" r="3" fill="#22C55E" stroke="#FFFFFF" strokeWidth="1" />
          </>
        );
      case 'msinfo32':
        return (
          <>
            <rect x="2" y="3" width="20" height="15" rx="2" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.4" />
            <circle cx="12" cy="10.5" r="4.5" fill="#0284C7" />
            <rect x="11" y="9.8" width="2" height="3.8" fill="#FFFFFF" />
            <circle cx="12" cy="7.9" r="1" fill="#FFFFFF" />
            <path d="M7 21h10" stroke="#0369A1" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'mahjong':
        return (
          <>
            <rect x="4" y="2.5" width="16" height="19" rx="2.5" fill="#FFFDF7" stroke="#047857" strokeWidth="1.6" />
            <rect x="8.5" y="6.5" width="3" height="11" rx="1" fill="#15803D" />
            <rect x="12.5" y="6.5" width="3" height="11" rx="1" fill="#DC2626" />
          </>
        );
      case 'spider':
        return (
          <>
            <rect x="3" y="3" width="18" height="18" rx="3" fill="#065F46" stroke="#A7F3D0" strokeWidth="1.2" />
            <path d="M12 6C9.5 9.5 7 11.5 7 13.8A2.5 2.5 0 0 0 11.2 15.5L10.5 18.5h3l-.7-3A2.5 2.5 0 0 0 17 13.8C17 11.5 14.5 9.5 12 6Z" fill="#111827" stroke="#FFFFFF" strokeWidth="0.9" />
          </>
        );
      case 'freecell':
        return (
          <>
            <rect x="2.5" y="3.5" width="9" height="12" rx="1.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="12.5" y="8.5" width="9" height="12" rx="1.5" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.2" />
            <polygon points="7,7 9,9.5 7,12 5,9.5" fill="#DC2626" />
            <circle cx="17" cy="14.5" r="2.2" fill="#1E293B" />
          </>
        );
      case 'osk':
        return (
          <>
            <rect x="2" y="6" width="20" height="12" rx="2" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
            <rect x="4.5" y="8.5" width="3" height="2.5" rx="0.5" fill="#F8FAFC" />
            <rect x="8.5" y="8.5" width="3" height="2.5" rx="0.5" fill="#F8FAFC" />
            <rect x="12.5" y="8.5" width="3" height="2.5" rx="0.5" fill="#F8FAFC" />
            <rect x="16.5" y="8.5" width="3" height="2.5" rx="0.5" fill="#38BDF8" />
            <rect x="6" y="12.5" width="12" height="2.5" rx="0.5" fill="#E2E8F0" />
          </>
        );
      case 'tinker':
        return (
          <>
            <rect x="2" y="2" width="20" height="20" rx="4" fill="#134E4A" stroke="#5EEAD4" strokeWidth="1.2" />
            <circle cx="12" cy="12" r="5.5" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.2" />
            <circle cx="12" cy="12" r="2.2" fill="#0F2429" />
            <rect x="10.8" y="4" width="2.4" height="3" fill="#F59E0B" />
            <rect x="10.8" y="17" width="2.4" height="3" fill="#F59E0B" />
            <rect x="4" y="10.8" width="3" height="2.4" fill="#F59E0B" />
            <rect x="17" y="10.8" width="3" height="2.4" fill="#F59E0B" />
          </>
        );
      case 'hearts':
        return (
          <>
            <rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="#065F46" stroke="#A7F3D0" strokeWidth="1.2" />
            <path d="M12 17.5S6 13.5 6 9a3.2 3.2 0 0 1 6-1.5A3.2 3.2 0 0 1 18 9c0 4.5-6 8.5-6 8.5Z" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1" />
          </>
        );
      case 'outlookexpress':
        return (
          <>
            <rect x="2" y="5" width="20" height="14" rx="2" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
            <path d="M2.5 6.5L12 13.5l9.5-7" fill="none" stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M16 4l4 2.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'photogallery':
        return (
          <>
            <rect x="2" y="3" width="20" height="18" rx="3" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1.3" />
            <circle cx="8" cy="8.5" r="2.2" fill="#FDE047" />
            <path d="M3.5 18l5-6 4 4 3-3 5 5H3.5Z" fill="#15803D" />
          </>
        );
      case 'mobilitycenter':
        return (
          <>
            <rect x="3" y="4" width="18" height="12" rx="2" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.3" />
            <path d="M1 19h22" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="10" r="2.4" fill="#FACC15" />
          </>
        );
      case 'magnifier':
        return (
          <>
            <circle cx="10.5" cy="10.5" r="6.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
            <path d="M15.5 15.5L21 21" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M8.5 8.5a3 3 0 0 1 3 0" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0 }}
    >
      {renderGlyph()}
    </svg>
  );
};
