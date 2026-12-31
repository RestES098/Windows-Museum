/**
 * Phase 6A-1B: Exhibition `Museum Command Hub` Popover (`Hub v`)
 * - Sculpted era material + 3px `#00ADEF` Metro bar & 0px corners when `era === '8'`.
 * - Jewel-box 36x36 tinted glass `<AppSpecificIcon />` / `<HubGlyph />` medallions on every card.
 * - Full-width Featured Era Hero Card at top of `This Era` followed by an even 2x2 grid (zero orphan rows!).
 * - Hover micro-lift & cursor-tracking reveal sheen (respecting `reducedMotion`).
 * - Zero truncation, zero Unicode emojis or dingbats.
 */
import React, { useState } from 'react';
import type { EraId } from '../../kernel/types';
import { Z_LAYERS } from '../../kernel/zLayers';
import { AppSpecificIcon, type AppSpecificIconId } from '../AppSpecificIcons';
import type { ChronoDockTheme } from '../chronoDockThemes';

export type CommandHubTab = 'era' | 'system' | 'games' | 'museum';

export type HubGlyphKey =
  | 'setup'
  | 'usb'
  | 'bios'
  | 'explorer'
  | 'floppy'
  | 'games'
  | 'cp'
  | 'taskmgr'
  | 'terminal'
  | 'run'
  | 'sound'
  | 'security'
  | 'dxdiag'
  | 'screensaver'
  | 'snip'
  | 'clipboard'
  | 'osk'
  | 'spotlight'
  | 'web'
  | 'quests'
  | 'card'
  | 'profile'
  | 'mouse'
  | 'link'
  | 'tour'
  | 'reset';

export interface HubActionCard {
  id: string;
  titleEn: string;
  titleFa: string;
  subEn: string;
  subFa: string;
  badge?: string;
  accent?: string;
  appIcon?: AppSpecificIconId;
  glyph?: HubGlyphKey;
  onRun: () => void;
}

export interface DockCommandHubProps {
  era: EraId;
  eraLabel: string;
  isFa: boolean;
  theme: ChronoDockTheme;
  anchorRight: number;
  anchorBottom: number;
  eraHero?: HubActionCard;
  eraActions: HubActionCard[];
  systemActions: HubActionCard[];
  gamesActions: HubActionCard[];
  museumActions: HubActionCard[];
  reducedMotion?: boolean;
  onResetDesktop?: () => void;
  onClose: () => void;
  panelRef: React.RefObject<HTMLDivElement>;
}

const HubGlyph: React.FC<{ glyph?: HubGlyphKey; size?: number }> = ({ glyph = 'setup', size = 18 }) => {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 18 18',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (glyph) {
    case 'usb':
      return (
        <svg {...base}>
          <path d="M9 14.5V3.5M6.5 6L9 3.5 11.5 6" />
          <path d="M9 11l3-2v-1.5M9 9.5l-3-1.5V6.5" />
          <circle cx="9" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'bios':
      return (
        <svg {...base}>
          <rect x="4.5" y="4.5" width="9" height="9" rx="1" />
          <path d="M7 2v2.5M11 2v2.5M7 13.5V16M11 13.5V16M2 7h2.5M2 11h2.5M13.5 7H16M13.5 11H16" />
        </svg>
      );
    case 'explorer':
      return (
        <svg {...base}>
          <path d="M2.5 5.2a1.2 1.2 0 0 1 1.2-1.2h3.4l1.5 1.8h5.7a1.2 1.2 0 0 1 1.2 1.2v6.3a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2V5.2Z" />
        </svg>
      );
    case 'floppy':
      return (
        <svg {...base}>
          <path d="M3 3h10l2 2v10H3V3Z" />
          <rect x="6" y="3" width="5" height="4" />
          <rect x="5.5" y="10" width="7" height="5" />
        </svg>
      );
    case 'taskmgr':
      return (
        <svg {...base}>
          <rect x="2.5" y="3" width="13" height="12" rx="1.2" />
          <path d="M4.5 10.5h2.2l1.6-4 2 6 1.6-2h1.6" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...base}>
          <rect x="2" y="3" width="14" height="12" rx="1.2" />
          <path d="M5 7l2.5 2L5 11M9.2 11h3.3" />
        </svg>
      );
    case 'run':
      return (
        <svg {...base}>
          <polygon points="5,3.5 14,9 5,14.5" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...base}>
          <path d="M3 7h2.8L10 3.5v11L5.8 11H3V7Z" />
          <path d="M12.6 6.2a4 4 0 0 1 0 5.6M14.6 4.2a6.8 6.8 0 0 1 0 9.6" />
        </svg>
      );
    case 'security':
      return (
        <svg {...base}>
          <path d="M9 2.2l5.8 2.2v4.3c0 3.5-2.4 5.9-5.8 6.9-3.4-1-5.8-3.4-5.8-6.9V4.4L9 2.2Z" />
          <path d="M6.6 9l1.7 1.8 3.3-3.5" />
        </svg>
      );
    case 'screensaver':
      return (
        <svg {...base}>
          <rect x="2" y="3" width="14" height="9.5" rx="1.2" />
          <path d="M6.5 15h5M9 12.5V15" />
          <circle cx="7" cy="7.5" r="1.3" />
          <circle cx="11.5" cy="6.8" r="0.9" />
          <circle cx="10.8" cy="9.8" r="0.7" />
        </svg>
      );
    case 'spotlight':
      return (
        <svg {...base}>
          <circle cx="8" cy="8" r="4.8" />
          <path d="M11.6 11.6L15 15" />
        </svg>
      );
    case 'web':
      return (
        <svg {...base}>
          <circle cx="9" cy="9" r="6.2" />
          <path d="M2.8 9h12.4M9 2.8a8.5 8.5 0 0 1 0 12.4M9 2.8a8.5 8.5 0 0 0 0 12.4" />
        </svg>
      );
    case 'profile':
      return (
        <svg {...base}>
          <circle cx="9" cy="6.2" r="2.8" />
          <path d="M3.6 14.8c0-2.6 2.4-4.3 5.4-4.3s5.4 1.7 5.4 4.3" />
        </svg>
      );
    case 'mouse':
      return (
        <svg {...base}>
          <path d="M5 2.5L13.5 9l-3.8.9-1.7 3.6L5 2.5Z" />
        </svg>
      );
    case 'link':
      return (
        <svg {...base}>
          <path d="M7.5 10.5l3-3M6.2 12.5l-1.4 1.4a2.4 2.4 0 0 1-3.4-3.4l2.2-2.2a2.4 2.4 0 0 1 3.4 0M11.8 5.5l1.4-1.4a2.4 2.4 0 0 1 3.4 3.4l-2.2 2.2a2.4 2.4 0 0 1-3.4 0" />
        </svg>
      );
    case 'tour':
      return (
        <svg {...base}>
          <circle cx="9" cy="9" r="6.2" />
          <polygon points="7.5,6 12,9 7.5,12" />
        </svg>
      );
    case 'reset':
      return (
        <svg {...base}>
          <path d="M3.5 8.5a5.5 5.5 0 1 1 1.6 4.4M3.5 4.8v3.7h3.7" />
        </svg>
      );
    default:
      return (
        <svg {...base}>
          <circle cx="9" cy="9" r="6" />
          <path d="M9 5.5v4l2.5 1.5" />
        </svg>
      );
  }
};

export const DockCommandHub: React.FC<DockCommandHubProps> = ({
  era,
  eraLabel,
  isFa,
  theme,
  anchorRight,
  anchorBottom,
  eraHero,
  eraActions,
  systemActions,
  gamesActions,
  museumActions,
  reducedMotion,
  onResetDesktop,
  onClose,
  panelRef,
}) => {
  const [tab, setTab] = useState<CommandHubTab>('era');
  const isSharp = era === '8';
  const rShell = isSharp ? 'rounded-none' : 'rounded-xl';
  const rCard = isSharp ? 'rounded-none' : 'rounded-lg';

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const panelW = Math.min(620, vw - 16);
  const left = Math.max(8, Math.min(vw - panelW - 8, Math.round(anchorRight - panelW)));
  const top = Math.max(8, Math.round(anchorBottom + 8));

  const tabs: Array<{ id: CommandHubTab; labelEn: string; labelFa: string; items: HubActionCard[] }> = [
    { id: 'era', labelEn: 'This Era', labelFa: 'این نسل', items: eraActions },
    { id: 'system', labelEn: 'System & OS', labelFa: 'سیستم و ابزار', items: systemActions },
    { id: 'games', labelEn: 'Games & Media', labelFa: 'بازی و رسانه', items: gamesActions },
    { id: 'museum', labelEn: 'Museum', labelFa: 'موزه', items: museumActions },
  ];

  const activeItems = tabs.find((t) => t.id === tab)?.items ?? eraActions;

  const handleCardMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ch-mx', `${Math.round(e.clientX - r.left)}px`);
    e.currentTarget.style.setProperty('--ch-my', `${Math.round(e.clientY - r.top)}px`);
  };

  const renderMedallion = (card: HubActionCard, large = false) => {
    const accent = card.accent ?? theme.accentHex;
    const boxSize = large ? 44 : 36;
    const iconSize = large ? 26 : 22;
    return (
      <span
        className={`flex items-center justify-center border shrink-0 ${rCard}`}
        style={{
          width: boxSize,
          height: boxSize,
          color: accent,
          borderColor: `${accent}70`,
          background: `linear-gradient(145deg, ${accent}33, rgba(6,12,24,0.82))`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 14px rgba(0,0,0,0.4), 0 0 12px ${accent}22`,
        }}
      >
        {card.appIcon ? (
          <AppSpecificIcon id={card.appIcon} size={iconSize} era={era} />
        ) : (
          <HubGlyph glyph={card.glyph} size={large ? 22 : 18} />
        )}
      </span>
    );
  };

  return (
    <div
      ref={panelRef}
      data-testid="dock-command-hub"
      dir={isFa ? 'rtl' : 'ltr'}
      className={`fixed border backdrop-blur-2xl text-slate-100 p-3 flex flex-col gap-3 max-h-[74dvh] overflow-hidden ${rShell}`}
      style={{
        left,
        top,
        width: panelW,
        zIndex: Z_LAYERS.dock + 24,
        background: `${theme.topSheenCss !== 'none' ? `${theme.topSheenCss}, ` : ''}linear-gradient(180deg, rgba(11,19,36,0.96), rgba(5,10,20,0.96))`,
        borderColor: theme.shellBorder,
        boxShadow: `0 26px 72px rgba(0,0,0,0.84), inset 0 1px 0 rgba(255,255,255,0.22), 0 0 34px ${theme.accentHex}22`,
      }}
    >
      {/* Top Era Specular Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0"
        style={{
          height: isSharp ? 3 : 2,
          background: isSharp
            ? '#00ADEF'
            : `linear-gradient(90deg, transparent, ${theme.accentHex}, rgba(255,255,255,0.88), ${theme.accentHex}, transparent)`,
        }}
      />

      {/* Header & 4-Tab Bar */}
      <div className="space-y-2 border-b border-white/12 pb-2.5 pt-0.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: theme.accentHex, boxShadow: `0 0 8px ${theme.accentHex}` }} />
            <span>{isFa ? `مرکز فرمان موزه — ${eraLabel}` : `Museum Command Hub — ${eraLabel}`}</span>
          </div>
          <span className={`px-1.5 py-0.5 text-[9.5px] font-mono border border-white/15 bg-black/30 text-slate-300 ${rCard}`}>
            {isFa ? '۴ بخش' : '4 Sections'}
          </span>
        </div>

        <div className={`grid grid-cols-4 gap-1 p-1 bg-black/40 border border-white/12 ${rCard}`}>
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`dock-hub-tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`py-1.5 px-2 text-[11px] font-semibold cursor-pointer transition-all ${rCard}`}
                style={{
                  background: active
                    ? `linear-gradient(135deg, ${theme.accentHex}, ${theme.accentHex}CC)`
                    : 'transparent',
                  color: active ? '#04101C' : '#CBD5E1',
                  boxShadow: active ? `0 0 12px ${theme.accentHex}44, inset 0 1px 0 rgba(255,255,255,0.45)` : undefined,
                }}
              >
                {isFa ? t.labelFa : t.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body: Optional Full-Width Featured Era Hero + Even 2-Column Jewel Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pe-0.5">
        {tab === 'era' && eraHero && (
          <button
            type="button"
            data-testid={`dock-hub-card-${eraHero.id}`}
            onMouseMove={handleCardMove}
            onClick={() => {
              onClose();
              eraHero.onRun();
            }}
            className={`group relative w-full p-3 border text-start flex items-center justify-between gap-3 overflow-hidden cursor-pointer transition-all ${
              reducedMotion ? '' : 'hover:-translate-y-[1px]'
            } ${rCard}`}
            style={{
              background: `linear-gradient(${isFa ? '270deg' : '90deg'}, ${(eraHero.accent ?? theme.accentHex)}2E 0%, rgba(255,255,255,0.06) 55%, rgba(6,12,24,0.85) 100%)`,
              borderColor: `${eraHero.accent ?? theme.accentHex}88`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.24), 0 8px 22px rgba(0,0,0,0.35)`,
            }}
          >
            {!reducedMotion && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                style={{
                  background: `radial-gradient(160px circle at var(--ch-mx, 50%) var(--ch-my, 50%), ${(eraHero.accent ?? theme.accentHex)}28, transparent 70%)`,
                }}
              />
            )}
            <div className="relative z-10 flex items-center gap-3 min-w-0">
              {renderMedallion(eraHero, true)}
              <div className="min-w-0 space-y-0.5">
                <div className="text-[12.5px] font-bold text-white leading-snug break-words">
                  {isFa ? eraHero.titleFa : eraHero.titleEn}
                </div>
                <div className="text-[10.5px] text-slate-200/85 leading-snug break-words">
                  {isFa ? eraHero.subFa : eraHero.subEn}
                </div>
              </div>
            </div>
            <div className="relative z-10 flex items-center gap-2 shrink-0">
              {eraHero.badge && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-mono font-bold border ${rCard}`}
                  style={{
                    color: '#FFFFFF',
                    borderColor: `${eraHero.accent ?? theme.accentHex}AA`,
                    background: `${eraHero.accent ?? theme.accentHex}33`,
                  }}
                >
                  {eraHero.badge}
                </span>
              )}
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-70 group-hover:opacity-100" aria-hidden="true">
                <path d={isFa ? 'M10 3.5L5.5 8 10 12.5' : 'M6 3.5L10.5 8 6 12.5'} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {activeItems.map((card) => {
            const accent = card.accent ?? theme.accentHex;
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`dock-hub-card-${card.id}`}
                onMouseMove={handleCardMove}
                onClick={() => {
                  onClose();
                  card.onRun();
                }}
                className={`group relative p-2.5 border bg-white/[0.045] hover:bg-white/[0.11] border-white/12 hover:border-white/35 transition-all text-start flex items-start justify-between gap-2.5 overflow-hidden cursor-pointer ${
                  reducedMotion ? '' : 'hover:-translate-y-[1px]'
                } ${rCard}`}
                style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1)' }}
              >
                {!reducedMotion && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    style={{
                      background: `radial-gradient(120px circle at var(--ch-mx, 50%) var(--ch-my, 50%), ${accent}24, transparent 72%)`,
                    }}
                  />
                )}
                <div className="relative z-10 flex items-start gap-2.5 min-w-0">
                  {renderMedallion(card, false)}
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11.5px] font-semibold text-white leading-snug break-words">
                      {isFa ? card.titleFa : card.titleEn}
                    </div>
                    <div className="text-[10px] text-slate-300/80 leading-snug break-words">
                      {isFa ? card.subFa : card.subEn}
                    </div>
                  </div>
                </div>
                {card.badge && (
                  <span
                    className={`relative z-10 px-1.5 py-0.5 text-[9px] font-mono font-bold border shrink-0 ${rCard}`}
                    style={{
                      color: accent,
                      borderColor: `${accent}66`,
                      background: `${accent}1E`,
                    }}
                  >
                    {card.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Separated Bottom Danger Bar on Museum Tab */}
      {tab === 'museum' && onResetDesktop && (
        <div className="pt-2.5 border-t border-rose-400/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[10.5px] text-rose-200/85">
            <span className={`w-6 h-6 flex items-center justify-center border border-rose-400/45 bg-rose-500/15 text-rose-300 shrink-0 ${rCard}`}>
              <HubGlyph glyph="reset" size={13} />
            </span>
            <span>{isFa ? 'بازنشانی چیدمان پنجره‌ها و آیکون‌های دسکتاپ' : 'Restore default desktop windows & icon layout'}</span>
          </div>
          <button
            type="button"
            data-testid="dock-reset-desktop-btn"
            onClick={() => {
              onClose();
              onResetDesktop();
            }}
            className={`px-3 py-1.5 text-[11px] font-bold bg-rose-600/25 hover:bg-rose-600/50 text-rose-100 border border-rose-400/55 cursor-pointer shrink-0 ${rCard}`}
          >
            {isFa ? 'بازنشانی دسکتاپ' : 'Reset Desktop'}
          </button>
        </div>
      )}
    </div>
  );
};
