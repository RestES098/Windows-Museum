import React from 'react';
import { EraId } from '../kernel/types';
import { EraIconKind } from './iconTypes';

/**
 * Era-styled bespoke inline SVG icons for the application suite across all 9 Windows eras.
 * Adapts stroke geometry, border radius, and color depth (1-bit -> 16-color -> 256-color -> Luna/Aero -> Metro -> Fluent 2).
 */
export function renderBespokeAppIcon(
  era: EraId,
  kind: EraIconKind,
  size: number,
  className?: string,
): React.ReactElement | null {
  const isMono = era === '1.0';
  const isPixel = era === '1.0' || era === '3.1' || era === '95';
  const isMetro = era === '8';
  const isFluent = era === '11';
  const rx = isFluent ? 3.5 : era === 'xp' || era === 'vista' || era === '7' ? 2.2 : 0;
  const stroke = isMono ? '#000000' : isMetro ? '#FFFFFF' : '#1E293B';
  const sw = isMono ? 2 : isPixel ? 1.4 : 1.2;

  const common = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    className,
    'aria-hidden': true as const,
    shapeRendering: isPixel ? ('crispEdges' as const) : undefined,
  };

  switch (kind) {
    case 'settings':
      if (isFluent) {
        // Win 11 Fluent 2 Layered Metallic Blue-Silver Gear
        return (
          <svg {...common}>
            <circle cx="16" cy="16" r="11" fill="#475569" stroke="#1E293B" strokeWidth="1" />
            <circle cx="16" cy="16" r="12.5" fill="none" stroke="#64748B" strokeWidth="3.8" strokeDasharray="4.1 2.45" />
            <circle cx="16" cy="16" r="8.8" fill="#CBD5E1" stroke="#334155" strokeWidth="0.9" />
            <circle cx="16" cy="16" r="4.6" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.2" />
            <circle cx="14.7" cy="14.7" r="1.4" fill="#E0F2FE" />
          </svg>
        );
      }
      if (era === '10') {
        return (
          <svg {...common}>
            <circle cx="16" cy="16" r="11.5" fill="none" stroke="#0078D7" strokeWidth="4" strokeDasharray="4 2.1" />
            <circle cx="16" cy="16" r="7.5" fill="#F8FAFC" stroke="#0078D7" strokeWidth="2.2" />
            <circle cx="16" cy="16" r="3.2" fill="#0078D7" />
          </svg>
        );
      }
      if (isMetro) {
        // Win 8 / 8.1 Flat White Sliders on Metro Cyan Tile
        return (
          <svg {...common}>
            <rect x="2" y="2" width="28" height="28" fill="#0072C6" />
            <line x1="7" y1="10" x2="25" y2="10" stroke="#FFFFFF" strokeWidth="2.2" />
            <circle cx="13" cy="10" r="2.6" fill="#FFFFFF" />
            <line x1="7" y1="16" x2="25" y2="16" stroke="#FFFFFF" strokeWidth="2.2" />
            <circle cx="20" cy="16" r="2.6" fill="#FFFFFF" />
            <line x1="7" y1="22" x2="25" y2="22" stroke="#FFFFFF" strokeWidth="2.2" />
            <circle cx="11" cy="22" r="2.6" fill="#FFFFFF" />
          </svg>
        );
      }
      if (era === 'xp' || era === 'vista' || era === '7') {
        // Glossy Luna / Aero Control Panel Sliders & Gear Window
        return (
          <svg {...common}>
            <rect x="3" y="5" width="26" height="22" rx="3" fill="#F1F5F9" stroke="#0F4C81" strokeWidth="1.5" />
            <rect x="3" y="5" width="26" height="5.5" rx="2" fill="#0284C7" />
            <line x1="7" y1="15" x2="25" y2="15" stroke="#64748B" strokeWidth="2" />
            <circle cx="12" cy="15" r="2.5" fill="#16A34A" stroke="#0F172A" strokeWidth="0.9" />
            <line x1="7" y1="21.5" x2="25" y2="21.5" stroke="#64748B" strokeWidth="2" />
            <circle cx="20" cy="21.5" r="2.5" fill="#F59E0B" stroke="#0F172A" strokeWidth="0.9" />
          </svg>
        );
      }
      // Classic Win 1.0 / 3.1 / 95 / 98 SE Folder-with-Tools Control Panel
      return (
        <svg {...common}>
          <path d="M3 8 H12 L14 11 H29 V26 H3 Z" fill={isMono ? '#FFFFFF' : '#FACC15'} stroke={stroke} strokeWidth={sw} />
          <rect x="9" y="14" width="14" height="8" fill={isMono ? '#00AAAA' : '#0284C7'} stroke={stroke} strokeWidth="1.1" />
          <line x1="11" y1="18" x2="21" y2="18" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="13" y="16" width="3" height="4" fill="#EF4444" />
        </svg>
      );

    case 'system':
      if (isFluent) {
        // Win 11 Fluent 2 Sapphire Globe + Signal Arc (Network)
        return (
          <svg {...common}>
            <circle cx="15" cy="16" r="10.5" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.1" />
            <ellipse cx="15" cy="16" rx="5" ry="10.2" fill="none" stroke="#BAE6FD" strokeWidth="1.5" />
            <line x1="5" y1="13" x2="25" y2="13" stroke="#BAE6FD" strokeWidth="1.3" />
            <line x1="5" y1="19" x2="25" y2="19" stroke="#BAE6FD" strokeWidth="1.3" />
            <path d="M22 7 a7 7 0 0 1 6 6" fill="none" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M22 10.5 a3.5 3.5 0 0 1 3 3" fill="none" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      }
      if (isMetro) {
        // Win 8 / 8.1 Flat Wire Globe (Network)
        return (
          <svg {...common}>
            <rect x="2" y="2" width="28" height="28" fill="#00ABA9" />
            <circle cx="16" cy="16" r="9.5" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <ellipse cx="16" cy="16" rx="4.5" ry="9.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
            <line x1="7" y1="16" x2="25" y2="16" stroke="#FFFFFF" strokeWidth="1.6" />
          </svg>
        );
      }
      // Classic Twin PCs + Blue Globe (Network Neighborhood / My Network Places)
      return (
        <svg {...common}>
          <circle cx="16" cy="10" r="6.8" fill={isMono ? '#FFFFFF' : '#38BDF8'} stroke={stroke} strokeWidth={sw} />
          <path d="M12 10 H20 M16 3.5 V16.5" fill="none" stroke={isMono ? '#000000' : '#FFFFFF'} strokeWidth="1.2" />
          <rect x="3" y="16" width="11" height="9" rx={rx > 0 ? 1 : 0} fill="#E2E8F0" stroke={stroke} strokeWidth={sw} />
          <rect x="5" y="18" width="7" height="5" fill={isMono ? '#0000AA' : '#0284C7'} />
          <rect x="18" y="18" width="11" height="9" rx={rx > 0 ? 1 : 0} fill="#E2E8F0" stroke={stroke} strokeWidth={sw} />
          <rect x="20" y="20" width="7" height="5" fill={isMono ? '#00AAAA' : '#10B981'} />
          <path d="M14 23 H18" stroke={isMono ? '#000000' : '#F59E0B'} strokeWidth="2" />
        </svg>
      );

    case 'properties':
      // Personalization: Vibrant Color Palette & Brush
      return (
        <svg {...common}>
          {isMetro && <rect x="2" y="2" width="28" height="28" fill="#603CBA" />}
          <path
            d="M16 4 C9 4 4 9.5 4 16 C4 22.5 9.5 28 16 28 C18.5 28 20 26.2 20 24 C20 22.5 19.2 21.6 19.2 20.5 C19.2 19.2 20.4 18.2 22 18.2 H24 C26.5 18.2 28 16.5 28 14 C28 8 22.5 4 16 4 Z"
            fill={isMono ? '#FFFFFF' : isFluent ? '#FEF3C7' : '#FDE68A'}
            stroke={isMetro ? '#FFFFFF' : stroke}
            strokeWidth={sw}
          />
          <circle cx="10" cy="14" r="2.2" fill={isMono ? '#000000' : '#EF4444'} />
          <circle cx="14.5" cy="9.5" r="2.2" fill={isMono ? '#0000AA' : '#8B5CF6'} />
          <circle cx="20.5" cy="10.5" r="2.2" fill={isMono ? '#00AAAA' : '#0EA5E9'} />
          <circle cx="10.5" cy="20" r="2.2" fill={isMono ? '#000000' : '#10B981'} />
          <path d="M18.5 21 L27 7 L29 9 L20.5 23 Z" fill={isMono ? '#0000AA' : '#0F172A'} />
        </svg>
      );

    case 'paint':
      return (
        <svg {...common}>
          {isMetro && <rect x="2" y="2" width="28" height="28" fill="#DA532C" />}
          <ellipse
            cx="15"
            cy="17"
            rx="11"
            ry="9.5"
            fill={isMono ? '#FFFFFF' : isMetro ? 'none' : '#FDE68A'}
            stroke={stroke}
            strokeWidth={sw}
          />
          <circle cx="10" cy="15" r="2" fill={isMono ? '#000000' : '#EF4444'} />
          <circle cx="14" cy="11.5" r="2" fill={isMono ? '#0000AA' : '#3B82F6'} />
          <circle cx="19" cy="13" r="2" fill={isMono ? '#00AAAA' : '#22C55E'} />
          <path
            d="M19 22 L27 7 L29.5 9.5 L21.5 24.5 Z"
            fill={isMono ? '#0000AA' : isMetro ? '#FFFFFF' : '#92400E'}
            stroke={isMono ? '#000000' : 'none'}
            strokeWidth="1"
          />
        </svg>
      );

    case 'calculator':
      return (
        <svg {...common}>
          <rect
            x="5"
            y="3"
            width="22"
            height="26"
            rx={rx}
            fill={isMono ? '#FFFFFF' : isMetro ? '#00A300' : isFluent ? '#334155' : '#CBD5E1'}
            stroke={isMetro ? 'none' : stroke}
            strokeWidth={sw}
          />
          <rect
            x="8"
            y="6"
            width="16"
            height="5.5"
            rx={isFluent ? 1.2 : 0}
            fill={isMono ? '#00AAAA' : isMetro ? '#FFFFFF' : '#BAE6FD'}
            stroke={isMetro ? 'none' : '#0F172A'}
            strokeWidth="1"
          />
          {[0, 1, 2].map((col) =>
            [0, 1, 2].map((row) => (
              <rect
                key={`${col}-${row}`}
                x={8.5 + col * 5.5}
                y={14 + row * 4.3}
                width="3.8"
                height="3"
                rx={isFluent ? 0.8 : 0}
                fill={
                  col === 2 && row === 2
                    ? isMono
                      ? '#0000AA'
                      : '#0284C7'
                    : isMetro || isFluent
                      ? '#FFFFFF'
                      : '#1E293B'
                }
              />
            )),
          )}
        </svg>
      );

    case 'terminal':
      return (
        <svg {...common}>
          <rect
            x="3"
            y="5"
            width="26"
            height="22"
            rx={rx}
            fill="#0C0C0C"
            stroke={isMono ? '#000000' : '#94A3B8'}
            strokeWidth={sw}
          />
          <rect
            x="3"
            y="5"
            width="26"
            height="4.5"
            rx={rx > 0 ? 1.5 : 0}
            fill={isMono ? '#0000AA' : isFluent ? '#334155' : '#1D4ED8'}
          />
          <path d="M7 14 L11.5 17.5 L7 21" fill="none" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
          <rect x="13.5" y="19.5" width="7" height="2" fill={isMono ? '#00AAAA' : '#22C55E'} />
        </svg>
      );

    case 'browser':
      if (era === '10' || era === '11') {
        // Microsoft Edge wave swirl
        return (
          <svg {...common}>
            <circle cx="16" cy="16" r="12.5" fill="#0284C7" />
            <path d="M7 18 C7 10 16 6 23 11 C26 13 26 18 21 19 C17 20 14 17 15 14" fill="none" stroke="#34D399" strokeWidth="4" strokeLinecap="round" />
            <path d="M9 22 C13 26 22 26 25 21" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        );
      }
      // Classic Internet Explorer Blue 'e' with Gold Orbit Swoop
      return (
        <svg {...common}>
          {isMetro && <rect x="2" y="2" width="28" height="28" fill="#2D89EF" />}
          <circle
            cx="16"
            cy="16"
            r="10.5"
            fill={isMono ? '#FFFFFF' : '#38BDF8'}
            stroke={isMono ? '#000000' : '#0369A1'}
            strokeWidth={sw}
          />
          <path d="M10 16 H22 C22 11.5 19 9.5 16 9.5 C12.5 9.5 10 12 10 16 C10 20 12.8 22.5 16.5 22.5 C19 22.5 20.8 21.5 21.8 20" fill="none" stroke={isMono ? '#0000AA' : '#FFFFFF'} strokeWidth="2.6" />
          <ellipse
            cx="16"
            cy="16"
            rx="14"
            ry="5"
            transform="rotate(-26 16 16)"
            fill="none"
            stroke={isMono ? '#000000' : '#FACC15'}
            strokeWidth="1.8"
          />
        </svg>
      );

    case 'minesweeper':
      return (
        <svg {...common}>
          {isMetro && <rect x="2" y="2" width="28" height="28" fill="#B91D47" />}
          <line x1="16" y1="3" x2="16" y2="29" stroke={isMetro ? '#FFFFFF' : '#111827'} strokeWidth="2.4" />
          <line x1="3" y1="16" x2="29" y2="16" stroke={isMetro ? '#FFFFFF' : '#111827'} strokeWidth="2.4" />
          <line x1="6.5" y1="6.5" x2="25.5" y2="25.5" stroke={isMetro ? '#FFFFFF' : '#111827'} strokeWidth="2.2" />
          <line x1="25.5" y1="6.5" x2="6.5" y2="25.5" stroke={isMetro ? '#FFFFFF' : '#111827'} strokeWidth="2.2" />
          <circle
            cx="16"
            cy="16"
            r="8.5"
            fill={isMono ? '#000000' : isMetro ? '#FFFFFF' : '#1E293B'}
            stroke="#000000"
            strokeWidth="1.2"
          />
          <circle cx="13" cy="13" r="2.2" fill={isMetro ? '#B91D47' : '#FFFFFF'} />
        </svg>
      );

    case 'mediaplayer':
      if (isFluent) {
        return (
          <svg {...common}>
            <circle cx="16" cy="16" r="13" fill="#EC4899" />
            <circle cx="16" cy="16" r="9.5" fill="#1E1B4B" />
            <circle cx="16" cy="16" r="11" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeDasharray="36 32" />
            <polygon points="13.5,10.8 22.5,16 13.5,21.2" fill="#FFFFFF" />
          </svg>
        );
      }
      return (
        <svg {...common}>
          <circle
            cx="16"
            cy="16"
            r="12.5"
            fill={isMono ? '#FFFFFF' : '#1E3A8A'}
            stroke={isMono ? '#000000' : '#F97316'}
            strokeWidth="2.2"
          />
          <polygon
            points="13,10.5 23,16 13,21.5"
            fill={isMono ? '#0000AA' : '#38BDF8'}
            stroke={isMono ? '#000000' : '#FFFFFF'}
            strokeWidth="0.9"
          />
        </svg>
      );

    case 'regedit':
      return (
        <svg {...common}>
          <rect x="4" y="13" width="11" height="11" rx={rx > 0 ? 1.5 : 0} fill={isMono ? '#FFFFFF' : '#0EA5E9'} stroke={stroke} strokeWidth={sw} />
          <rect x="13" y="16" width="11" height="11" rx={rx > 0 ? 1.5 : 0} fill={isMono ? '#00AAAA' : '#0284C7'} stroke={stroke} strokeWidth={sw} />
          <rect x="11" y="4" width="10" height="10" rx={rx > 0 ? 1.5 : 0} transform="rotate(14 16 9)" fill={isMono ? '#0000AA' : '#38BDF8'} stroke={stroke} strokeWidth={sw} />
          <rect x="21" y="6" width="5" height="5" fill={isMono ? '#000000' : '#2DD4BF'} stroke={stroke} strokeWidth="0.9" />
        </svg>
      );

    case 'taskmgr':
      return (
        <svg {...common}>
          <rect
            x="4"
            y="5"
            width="24"
            height="22"
            rx={rx}
            fill={era === '8' || era === '10' || era === '11' ? '#F8FAFC' : '#09150B'}
            stroke={stroke}
            strokeWidth={sw}
          />
          <polyline
            fill="none"
            stroke={era === '8' || era === '10' || era === '11' ? '#0284C7' : '#22C55E'}
            strokeWidth="2.2"
            points="6,19 11,19 13.5,10 16.5,23 19.5,14 22,17 26,17"
          />
        </svg>
      );

    case 'upgrade':
      return (
        <svg {...common}>
          <circle cx="15" cy="17" r="10.5" fill={isMono ? '#FFFFFF' : '#7DD3FC'} stroke={stroke} strokeWidth={sw} />
          <circle cx="15" cy="17" r="3" fill="#FFFFFF" stroke={stroke} strokeWidth="1" />
          <path d="M22 15 V7 H18.5 L24 2 L29.5 7 H26 V15 Z" fill={isMono ? '#0000AA' : '#16A34A'} stroke="#000000" strokeWidth="0.9" />
        </svg>
      );

    case 'yahoo':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="13" fill="#FACC15" stroke="#7E22CE" strokeWidth="2.2" />
          <circle cx="11.5" cy="13" r="1.8" fill="#581C87" />
          <circle cx="20.5" cy="13" r="1.8" fill="#581C87" />
          <path d="M10 18 Q16 25 22 18" fill="none" stroke="#581C87" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'defrag':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="24" height="22" rx={rx} fill="#E2E8F0" stroke={stroke} strokeWidth={sw} />
          <rect x="7" y="8" width="4" height="4" fill="#2563EB" />
          <rect x="12" y="8" width="4" height="4" fill="#2563EB" />
          <rect x="17" y="8" width="4" height="4" fill="#EF4444" />
          <rect x="22" y="8" width="3" height="4" fill="#16A34A" />
          <rect x="7" y="14" width="4" height="4" fill="#2563EB" />
          <rect x="12" y="14" width="4" height="4" fill="#EF4444" />
          <rect x="17" y="14" width="8" height="4" fill="#94A3B8" />
          <rect x="7" y="20" width="18" height="3" fill="#0284C7" />
        </svg>
      );

    case 'winamp':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="24" height="24" rx={rx} fill="#1F2937" stroke="#FACC15" strokeWidth={sw} />
          <polygon points="17,7 10,17 16,17 14,25 22,14 16,14" fill="#FACC15" />
        </svg>
      );

    case 'cdburner':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="11" fill="#BAE6FD" stroke={stroke} strokeWidth={sw} />
          <circle cx="16" cy="16" r="3" fill="#FFFFFF" stroke={stroke} strokeWidth="1" />
          <path d="M21 24 C23 19 26 19 25 14 C28 17 29 22 25 26 Z" fill="#F97316" />
        </svg>
      );

    case 'archive':
      return (
        <svg {...common}>
          <rect x="7" y="4" width="18" height="8" rx="1" fill="#9333EA" stroke="#000" strokeWidth="1" />
          <rect x="7" y="12" width="18" height="8" rx="1" fill="#2563EB" stroke="#000" strokeWidth="1" />
          <rect x="7" y="20" width="18" height="8" rx="1" fill="#16A34A" stroke="#000" strokeWidth="1" />
          <rect x="13" y="4" width="6" height="24" fill="#FACC15" stroke="#000" strokeWidth="0.9" />
        </svg>
      );

    default:
      return null;
  }
}
