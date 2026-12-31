/**
 * Phase 6A-1B: Exhibition ChronoDock v4.5 `Display & Hardware` Popover
 * - Sculpted era material + 3px `#00ADEF` Metro bar & 0px corners when `era === '8'`.
 * - 3 bespoke miniature monitor SVG diagrams inside the `Off | Scanlines | Full Bezel` CRT control.
 * - 28x28 color-coded inline-SVG icon medallions on every hardware switch row.
 * - Zero Unicode emojis or dingbats.
 */
import React from 'react';
import type { EraId } from '../../kernel/types';
import { Z_LAYERS } from '../../kernel/zLayers';
import type { Win31ColorSchemeOption } from '../../system/systemSettingsStore';
import type { ChronoDockTheme } from '../chronoDockThemes';

export type CrtTriState = 'off' | 'scanlines' | 'bezel';

export interface DockDisplayPanelProps {
  era: EraId;
  isFa: boolean;
  theme: ChronoDockTheme;
  anchorRight: number;
  anchorBottom: number;
  crtMode: CrtTriState;
  onSetCrtMode: (mode: CrtTriState) => void;
  onDegauss: () => void;
  authenticBoot: boolean;
  onToggleAuthenticBoot: () => void;
  hwAcoustics: boolean;
  onToggleHwAcoustics: () => void;
  xray: boolean;
  onToggleXray: () => void;
  dockAutoHide: boolean;
  onToggleDockAutoHide: () => void;
  aeroGlass: boolean;
  onToggleAeroGlass: () => void;
  aeroGlassTint: string;
  onSetAeroGlassTint: (hex: string) => void;
  fontSmoothing: boolean;
  onToggleFontSmoothing: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  nightLight: boolean;
  onToggleNightLight: () => void;
  win31Scheme: Win31ColorSchemeOption;
  onSetWin31Scheme: (scheme: Win31ColorSchemeOption) => void;
  reducedMotion?: boolean;
  panelRef: React.RefObject<HTMLDivElement>;
}

const CrtDiagram: React.FC<{ mode: CrtTriState; active: boolean; accentHex: string }> = ({
  mode,
  active,
  accentHex,
}) => {
  const stroke = active ? '#04101C' : '#CBD5E1';
  const screenFill = active
    ? mode === 'off'
      ? 'rgba(4,16,28,0.2)'
      : 'rgba(4,16,28,0.68)'
    : 'rgba(15,23,42,0.85)';

  if (mode === 'off') {
    return (
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true">
        <rect x="5" y="2.5" width="26" height="15" rx="1.5" fill={screenFill} stroke={stroke} strokeWidth="1.5" />
        <path d="M14 21h8M18 17.5V21" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === 'scanlines') {
    return (
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true">
        <rect x="5" y="2.5" width="26" height="15" rx="1.5" fill={screenFill} stroke={stroke} strokeWidth="1.5" />
        <g stroke={active ? '#E0F2FE' : accentHex} strokeWidth="0.9" strokeOpacity="0.9">
          <path d="M7.5 6h21M7.5 9h21M7.5 12h21M7.5 15h21" />
        </g>
        <path d="M14 21h8M18 17.5V21" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true">
      <rect x="4" y="1.5" width="28" height="19" rx="2.5" fill={active ? 'rgba(4,16,28,0.34)' : 'rgba(203,213,225,0.2)'} stroke={stroke} strokeWidth="1.5" />
      <rect x="7.5" y="4.5" width="21" height="12.5" rx="3" fill={screenFill} stroke={stroke} strokeWidth="1.1" />
      <path d="M10 8h16M10 11h16M10 14h16" stroke={active ? '#BAE6FD' : accentHex} strokeWidth="0.7" strokeOpacity="0.7" />
      <circle cx="26.5" cy="18.7" r="1" fill="#22C55E" />
      <path d="M11 22.5h14" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

const SwitchRow: React.FC<{
  label: string;
  subLabel: string;
  checked: boolean;
  accentHex: string;
  iconAccent: string;
  icon: React.ReactNode;
  sharp: boolean;
  reducedMotion?: boolean;
  testId?: string;
  onToggle: () => void;
}> = ({
  label,
  subLabel,
  checked,
  accentHex,
  iconAccent,
  icon,
  sharp,
  reducedMotion,
  testId,
  onToggle,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    data-testid={testId}
    onClick={onToggle}
    className={`w-full flex items-center justify-between gap-2.5 px-2 py-2 hover:bg-white/[0.09] transition-colors cursor-pointer text-start ${
      sharp ? 'rounded-none' : 'rounded-lg'
    }`}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <span
        className={`w-7 h-7 flex items-center justify-center border shrink-0 ${
          sharp ? 'rounded-none' : 'rounded-lg'
        }`}
        style={{
          color: iconAccent,
          borderColor: `${iconAccent}66`,
          background: `linear-gradient(145deg, ${iconAccent}2B, rgba(6,12,24,0.75))`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2)`,
        }}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-[11.5px] font-semibold text-white leading-tight">{label}</div>
        <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{subLabel}</div>
      </div>
    </div>
    <span
      dir="ltr"
      className={`relative inline-flex items-center w-9 border border-white/25 shrink-0 transition-colors ${
        sharp ? 'rounded-none' : 'rounded-full'
      }`}
      style={{
        height: 18,
        background: checked ? accentHex : 'rgba(255,255,255,0.16)',
        boxShadow: checked ? `0 0 10px ${accentHex}55` : undefined,
      }}
    >
      <span
        className={`w-3.5 h-3.5 bg-white shadow ${reducedMotion ? '' : 'transition-transform duration-150'} ${
          sharp ? 'rounded-none' : 'rounded-full'
        }`}
        style={{ transform: checked ? 'translateX(19px)' : 'translateX(2px)' }}
      />
    </span>
  </button>
);

const AERO_TINTS = ['#1E88E5', '#0D9488', '#7C3AED', '#DB2777', '#D97706', '#475569'];

export const DockDisplayPanel: React.FC<DockDisplayPanelProps> = ({
  era,
  isFa,
  theme,
  anchorRight,
  anchorBottom,
  crtMode,
  onSetCrtMode,
  onDegauss,
  authenticBoot,
  onToggleAuthenticBoot,
  hwAcoustics,
  onToggleHwAcoustics,
  xray,
  onToggleXray,
  dockAutoHide,
  onToggleDockAutoHide,
  aeroGlass,
  onToggleAeroGlass,
  aeroGlassTint,
  onSetAeroGlassTint,
  fontSmoothing,
  onToggleFontSmoothing,
  darkMode,
  onToggleDarkMode,
  nightLight,
  onToggleNightLight,
  win31Scheme,
  onSetWin31Scheme,
  reducedMotion,
  panelRef,
}) => {
  const isSharp = era === '8';
  const rShell = isSharp ? 'rounded-none' : 'rounded-xl';
  const rBtn = isSharp ? 'rounded-none' : 'rounded-lg';

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const panelW = Math.min(352, vw - 16);
  const left = Math.max(8, Math.min(vw - panelW - 8, Math.round(anchorRight - panelW)));
  const top = Math.max(8, Math.round(anchorBottom + 8));

  return (
    <div
      ref={panelRef}
      data-testid="dock-display-panel"
      dir={isFa ? 'rtl' : 'ltr'}
      className={`fixed border backdrop-blur-2xl text-slate-100 p-3 space-y-3 overflow-hidden ${rShell}`}
      style={{
        left,
        top,
        width: panelW,
        zIndex: Z_LAYERS.dock + 24,
        background: `${theme.topSheenCss !== 'none' ? `${theme.topSheenCss}, ` : ''}linear-gradient(180deg, rgba(12,21,38,0.95), rgba(6,11,22,0.95))`,
        borderColor: theme.shellBorder,
        boxShadow: `0 24px 62px rgba(0,0,0,0.82), inset 0 1px 0 rgba(255,255,255,0.22), 0 0 28px ${theme.accentHex}1F`,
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
            : `linear-gradient(90deg, transparent, ${theme.accentHex}, rgba(255,255,255,0.85), ${theme.accentHex}, transparent)`,
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/12 pb-2 pt-0.5">
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 flex items-center justify-center border shrink-0 ${rBtn}`}
            style={{
              color: theme.accentHex,
              borderColor: `${theme.accentHex}66`,
              background: `${theme.accentHex}22`,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="2" y="2.5" width="12" height="8.5" rx="1" />
              <path d="M5.5 13.5h5M8 11v2.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-xs font-bold text-white">
            {isFa ? 'نمایشگر و سخت‌افزار' : 'Display & Hardware'}
          </span>
        </div>
        <span
          className={`px-1.5 py-0.5 text-[9.5px] font-mono border ${rBtn}`}
          style={{
            color: theme.accentHex,
            borderColor: `${theme.accentHex}44`,
            background: `${theme.accentHex}16`,
          }}
        >
          {theme.materialLabel}
        </span>
      </div>

      {/* Era-Exclusive Quick Display Strip */}
      {(era === 'vista' || era === '7') && (
        <div className={`p-2 bg-white/[0.05] border border-white/12 space-y-2 ${rBtn}`}>
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-teal-200">
              {isFa ? 'شیشه Aero Glass' : 'Aero Glass Transparency'}
            </span>
            <button
              type="button"
              onClick={onToggleAeroGlass}
              className={`px-2 py-0.5 border text-[10px] font-bold cursor-pointer ${rBtn}`}
              style={{
                background: aeroGlass ? theme.accentHex : 'rgba(255,255,255,0.1)',
                color: aeroGlass ? '#04101C' : '#E2E8F0',
                borderColor: aeroGlass ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
              }}
            >
              {aeroGlass ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="flex items-center gap-1.5" dir="ltr">
            {AERO_TINTS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Aero Tint ${hex}`}
                onClick={() => onSetAeroGlassTint(hex)}
                className={`flex-1 h-5 border cursor-pointer transition-transform ${
                  reducedMotion ? '' : 'hover:scale-105'
                } ${rBtn} ${
                  aeroGlassTint.toLowerCase() === hex.toLowerCase()
                    ? 'border-white ring-1 ring-white'
                    : 'border-white/25 opacity-80 hover:opacity-100'
                }`}
                style={{
                  background: `linear-gradient(180deg, rgba(255,255,255,0.34), transparent 50%), ${hex}`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {era === '3.1' && (
        <div className={`p-2 bg-white/[0.05] border border-white/12 space-y-1.5 ${rBtn}`}>
          <div className="text-[11px] font-semibold text-amber-200">
            {isFa ? 'طرح رنگ ویندوز ۳.۱' : 'Win 3.1 Color Scheme'}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {([
              ['default', 'Standard', '#008080'],
              ['hotdog', 'Hot Dog Stand', '#EF4444'],
              ['plasma', 'Plasma Power', '#A855F7'],
              ['fluorescent', 'Fluorescent', '#84CC16'],
            ] as const).map(([id, label, dot]) => (
              <button
                key={id}
                type="button"
                onClick={() => onSetWin31Scheme(id)}
                className={`px-2 py-1 text-[10.5px] border cursor-pointer flex items-center gap-1.5 ${rBtn} ${
                  win31Scheme === id
                    ? 'bg-amber-400 text-black font-bold border-white'
                    : 'bg-white/10 border-white/15 hover:bg-white/20'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full border border-black/40 shrink-0" style={{ background: dot }} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {era === 'xp' && (
        <SwitchRow
          label={isFa ? 'نرم‌سازی فونت ClearType' : 'ClearType Font Smoothing'}
          subLabel={isFa ? 'خوانایی بیشتر متن‌ها در XP' : 'Crisp LCD subpixel font smoothing'}
          checked={fontSmoothing}
          accentHex={theme.accentHex}
          iconAccent="#38BDF8"
          reducedMotion={reducedMotion}
          icon={<span className="text-[11px] font-bold font-sans leading-none">Aa</span>}
          sharp={isSharp}
          onToggle={onToggleFontSmoothing}
        />
      )}

      {(era === '10' || era === '11') && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className={`px-2.5 py-1.5 text-[11px] font-semibold border cursor-pointer inline-flex items-center justify-center gap-1.5 ${rBtn}`}
            style={{
              background: darkMode ? theme.accentHex : 'rgba(255,255,255,0.08)',
              color: darkMode ? '#04101C' : '#F8FAFC',
              borderColor: darkMode ? '#FFFFFF' : 'rgba(255,255,255,0.16)',
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {darkMode ? (
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
                </>
              )}
            </svg>
            <span>{darkMode ? (isFa ? 'حالت تیره: روشن' : 'Dark Mode: ON') : isFa ? 'حالت روشن' : 'Light Mode'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleNightLight}
            className={`px-2.5 py-1.5 text-[11px] font-semibold border cursor-pointer inline-flex items-center justify-center gap-1.5 ${rBtn}`}
            style={{
              background: nightLight ? '#F59E0B' : 'rgba(255,255,255,0.08)',
              color: nightLight ? '#0B1220' : '#F8FAFC',
              borderColor: nightLight ? '#FEF08A' : 'rgba(255,255,255,0.16)',
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill={nightLight ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
            </svg>
            <span>{nightLight ? (isFa ? 'نور شب: روشن' : 'Night Light: ON') : isFa ? 'نور شب: خاموش' : 'Night Light: OFF'}</span>
          </button>
        </div>
      )}

      {/* Unified 3-State CRT Monitor Mode with Miniature Monitor SVG Diagrams */}
      <div className={`p-2.5 bg-white/[0.05] border border-white/12 space-y-2 ${rBtn}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-white">
            {isFa ? 'حالت نمایشگر CRT' : 'CRT Monitor Mode'}
          </span>
          <button
            type="button"
            data-testid="dock-display-degauss-btn"
            onClick={onDegauss}
            className={`px-2 py-0.5 text-[10px] font-mono font-bold border border-amber-400/55 text-amber-200 bg-amber-500/15 hover:bg-amber-500/30 cursor-pointer inline-flex items-center gap-1 ${rBtn}`}
          >
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M8.5 1.5L3.5 9h4l-1 5.5 6-7.5h-4l0-5.5Z" />
            </svg>
            <span>DEGAUSS</span>
          </button>
        </div>
        <div className={`grid grid-cols-3 gap-1.5 p-1 bg-black/45 border border-white/12 ${rBtn}`} dir="ltr">
          {([
            ['off', isFa ? 'خاموش' : 'Off'],
            ['scanlines', isFa ? 'خطوط CRT' : 'Scanlines'],
            ['bezel', isFa ? 'قاب کامل' : 'Full Bezel'],
          ] as const).map(([mode, label]) => {
            const active = crtMode === mode;
            return (
              <button
                key={mode}
                type="button"
                data-testid={`dock-crt-mode-${mode}`}
                onClick={() => onSetCrtMode(mode)}
                className={`py-1.5 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-semibold cursor-pointer border transition-all ${rBtn}`}
                style={{
                  background: active
                    ? `linear-gradient(135deg, ${theme.accentHex}, ${theme.accentHex}CC)`
                    : 'rgba(255,255,255,0.03)',
                  borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.08)',
                  color: active ? '#04101C' : '#CBD5E1',
                  boxShadow: active ? `0 0 12px ${theme.accentHex}44` : undefined,
                }}
              >
                <CrtDiagram mode={mode} active={active} accentHex={theme.accentHex} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hardware & Shell Switches with 28x28 Color-Coded Medallions */}
      <div className="space-y-0.5 border-t border-white/10 pt-2">
        <SwitchRow
          label={isFa ? 'بوت واقعی سیستم‌عامل' : 'Authentic Boot Sequence'}
          subLabel={isFa ? 'نمایش بایوس POST و لودینگ هنگام تغییر نسل' : 'Show BIOS POST & boot screen when switching eras'}
          checked={authenticBoot}
          accentHex={theme.accentHex}
          iconAccent="#38BDF8"
          reducedMotion={reducedMotion}
          sharp={isSharp}
          testId="dock-opt-authentic-boot"
          onToggle={onToggleAuthenticBoot}
          icon={
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M8 2v5" strokeLinecap="round" />
              <path d="M4.6 4.2a5.2 5.2 0 1 0 6.8 0" strokeLinecap="round" />
            </svg>
          }
        />
        <SwitchRow
          label={isFa ? 'صدای سخت‌افزار کلاسیک' : 'Hardware Acoustics'}
          subLabel={isFa ? 'صدای فن ملایم و کلید مکانیکی در ویندوز ۹۵' : 'Subtle fan hum & mechanical key sound'}
          checked={hwAcoustics}
          accentHex={theme.accentHex}
          iconAccent="#10B981"
          reducedMotion={reducedMotion}
          sharp={isSharp}
          onToggle={onToggleHwAcoustics}
          icon={
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M2.5 6h2.5L8.5 3v10L5 10H2.5V6Z" strokeLinejoin="round" />
              <path d="M11 5.4a3.6 3.6 0 0 1 0 5.2M13 3.6a6 6 0 0 1 0 8.8" strokeLinecap="round" />
            </svg>
          }
        />
        <SwitchRow
          label={isFa ? 'بازرس طراحی (X-Ray)' : 'Design X-Ray Inspector'}
          subLabel={isFa ? 'نمایش شبکه‌ها و ساختار بصری لایه‌ها' : 'Reveal layout tokens & structural outlines'}
          checked={xray}
          accentHex={theme.accentHex}
          iconAccent="#A855F7"
          reducedMotion={reducedMotion}
          sharp={isSharp}
          onToggle={onToggleXray}
          icon={
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="2" y="2" width="12" height="12" rx="1.5" />
              <path d="M2 6h12M2 10h12M6 2v12M10 2v12" />
            </svg>
          }
        />
        <SwitchRow
          label={isFa ? 'مخفی‌سازی خودکار داک' : 'Auto-Hide ChronoDock'}
          subLabel={isFa ? 'تبدیل به کپسول زمان هنگام عدم استفاده' : 'Collapse smoothly to Smart Time Pill on idle'}
          checked={dockAutoHide}
          accentHex={theme.accentHex}
          iconAccent="#F59E0B"
          reducedMotion={reducedMotion}
          sharp={isSharp}
          onToggle={onToggleDockAutoHide}
          icon={
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <rect x="2" y="2.5" width="12" height="3" rx="0.8" />
              <path d="M8 13V8M5.5 10.5L8 8l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
      </div>
    </div>
  );
};
