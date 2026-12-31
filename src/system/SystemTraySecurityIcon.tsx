/**
 * Phase 5A-R3: Historically Exact System Tray Security Icons & Mini Status Badges
 * Zero Unicode emojis — crisp bespoke inline SVGs only!
 * - 1.0 / 3.1 / 95 / 98 SE: null (100% historically accurate!)
 * - xp (SP2): Red Shield w/ white x (or Yellow ! or optional Green check) + yellow alert popover
 * - vista: Vista 4-color Shield + brick-wall Defender status flyout
 * - 7 & 8/8.1: Iconic Action Center White Flag w/ dynamic badge + Aero/Metro flyout
 * - 10: Persistent Flat Modern Shield w/ green check / amber ! / red x
 * - 11: Persistent Fluent 2 3D-Gradient Shield w/ green check / amber ! / red x
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Vista4PillarShieldSvg,
  Vista7DefenderBrickShieldSvg,
  Win7ActionCenterFlagSvg,
  XpSecurityShieldSvg,
} from '../apps/controlPanel/AuthenticEraIcons';
import {
  Win10SecurityShieldSvg,
  Win11SecurityShieldSvg,
} from '../apps/controlPanel/ModernSettingsIcons';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import type { EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSecurityHealth, useSystemSettings } from './systemSettingsStore';

export const SystemTrayStatusBadges: React.FC = () => {
  const era = useSystem((s) => s.era);
  const {
    settings,
    update,
    focusRunning,
    focusRemainingSec,
    toggleGameBar,
  } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');

  // 100% Historically Pure System Tray: no modern pills in 1.0 / 3.1 / 95 / 98 SE
  const isLegacyEra = era === '1.0' || era === '3.1' || era === '95';
  const isModern1011 = era === '10' || era === '11';

  const mm = String(Math.floor(focusRemainingSec / 60)).padStart(2, '0');
  const ss = String(focusRemainingSec % 60).padStart(2, '0');

  if (isLegacyEra && !settings.mouseSwapButtons) return null;

  return (
    <div className="flex items-center gap-1 shrink-0">
      {isModern1011 && focusRunning && (
        <button
          type="button"
          data-testid="tray-focus-pill"
          title={isFa ? 'جلسه تمرکز فعال — کلیک برای باز کردن' : 'Focus session running — click to open'}
          onClick={() =>
            useWindowManager.getState().open('controlpanel', { initialSection: 'system' }, { w: 860, h: 580 })
          }
          className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/50 text-sky-100 hover:bg-sky-500/40 cursor-pointer flex items-center gap-1 text-[10px] font-mono tabular-nums"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>{mm}:{ss}</span>
        </button>
      )}
      {settings.mouseSwapButtons && (
        <button
          type="button"
          data-testid="tray-mouse-swap-pill"
          title={isFa ? 'دکمه‌های ماوس جابه‌جا شده‌اند — کلیک برای بازگردانی' : 'Mouse buttons swapped (L↔R) — click to restore'}
          onClick={() => update({ mouseSwapButtons: false })}
          className="px-1.5 py-0.5 rounded bg-amber-500/30 border border-amber-400/60 text-amber-100 hover:bg-amber-500/45 cursor-pointer flex items-center gap-1 text-[10px] font-semibold"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M7 16l-4-4 4-4M17 8l4 4-4 4M3 12h18" />
          </svg>
          <span>L↔R</span>
        </button>
      )}
      {isModern1011 && settings.gameMode && (
        <button
          type="button"
          data-testid="tray-gamemode-pill"
          title={isFa ? 'حالت بازی فعال — کلیک برای نوار عملکرد FPS (Alt+G)' : 'Game Mode ON — click for FPS Game Bar (Alt+G)'}
          onClick={toggleGameBar}
          className="p-0.5 rounded hover:bg-white/20 cursor-pointer flex items-center text-violet-300"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="2" y="6" width="20" height="12" rx="4" />
            <path d="M7 12h4M9 10v4M15.5 11h.01M18 13h.01" />
          </svg>
        </button>
      )}
      {!isLegacyEra && settings.airplaneMode && (
        <button
          type="button"
          data-testid="tray-airplane-badge"
          title={isFa ? 'حالت پرواز فعال است — کلیک برای خاموش کردن' : 'Airplane Mode ON — Click to turn off'}
          onClick={() => update({ airplaneMode: false, wifiEnabled: true })}
          className="p-0.5 rounded hover:bg-white/20 cursor-pointer flex items-center"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
          </svg>
        </button>
      )}
      {!isLegacyEra && settings.doNotDisturb && (
        <button
          type="button"
          data-testid="tray-dnd-badge"
          title={isFa ? 'مزاحم نشوید (DND) فعال است — کلیک برای خاموش کردن' : 'Do Not Disturb ON — Click to turn off'}
          onClick={() => update({ doNotDisturb: false })}
          className="p-0.5 rounded hover:bg-white/20 cursor-pointer flex items-center"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 8a6 6 0 0 0-9.3-5M6.3 6.3A6 6 0 0 0 6 8v5l-2 2h11M13.7 21a2 2 0 0 1-3.4 0M3 3l18 18" />
          </svg>
        </button>
      )}
      {!isLegacyEra && settings.energySaver && (
        <button
          type="button"
          data-testid="tray-saver-badge"
          title={isFa ? 'ذخیره انرژی فعال است' : 'Energy Saver ON'}
          onClick={() => update({ energySaver: false })}
          className="p-0.5 rounded hover:bg-white/20 cursor-pointer flex items-center text-emerald-400"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="7" width="16" height="10" rx="2" />
            <path d="M22 11v2M10 10c-2 0-3.5 1.8-3.5 4 2.2 0 4-1.5 4-3.5 0-.2 0-.4-.5-.5z" />
          </svg>
        </button>
      )}
    </div>
  );
};

export const SystemTraySecurityIcon: React.FC<{ era: EraId }> = ({ era }) => {
  const health = useSecurityHealth(era);
  const { settings, update } = useSystemSettings();
  const isFa = useRealismStore((s) => s.lang === 'fa');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [era]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element)) return;
      if (rootRef.current?.contains(e.target) || e.target.closest('[data-tray-flyout="true"]')) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  if (!health.visibleInTray) return null;

  const shieldStatus: 'ok' | 'warning' | 'alert' =
    health.status === 'critical' ? 'alert' : health.status === 'warning' ? 'warning' : 'ok';

  const openSecurityApp = (section: 'security-center' | 'defender' | 'action-center') => {
    setOpen(false);
    useWindowManager.getState().open('controlpanel', { initialSection: section }, { w: 860, h: 580 });
  };

  const renderTrayGlyph = () => {
    if (era === 'xp') {
      return <XpSecurityShieldSvg size={17} status={shieldStatus} />;
    }
    if (era === 'vista') {
      return <Vista4PillarShieldSvg size={17} status={shieldStatus} />;
    }
    if (era === '7' || era === '8') {
      return (
        <Win7ActionCenterFlagSvg
          size={17}
          badge={health.status === 'critical' ? 'error' : health.status === 'warning' ? 'warning' : 'none'}
        />
      );
    }
    if (era === '10') {
      return <Win10SecurityShieldSvg size={17} status={shieldStatus} />;
    }
    return <Win11SecurityShieldSvg size={18} status={shieldStatus} />;
  };

  const flyoutBg =
    era === 'xp'
      ? 'bg-[#FFFFE1] text-black border-[#7F7F7F] rounded-md shadow-xl'
      : era === 'vista'
        ? 'bg-[#12262E]/95 text-white border-teal-400/50 rounded-lg backdrop-blur-md shadow-2xl'
        : era === '7'
          ? 'bg-[#F0F7FD]/95 text-slate-900 border-[#7DA2CE] rounded-lg backdrop-blur-md shadow-2xl'
          : era === '8'
            ? 'bg-white text-slate-900 border-[#0072C6] rounded-none shadow-2xl'
            : era === '10'
              ? 'bg-[#1F1F1F] text-white border-white/20 rounded-[2px] shadow-2xl'
              : 'bg-[#202020]/95 text-white border-white/15 rounded-xl backdrop-blur-xl shadow-2xl';

  return (
    <div ref={rootRef} data-tray-root="true" className="relative flex items-center shrink-0">
      <button
        type="button"
        data-tray-button="true"
        data-testid={`tray-security-icon-${era}`}
        title={isFa ? health.summaryFa : health.summaryEn}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="p-0.5 rounded hover:bg-white/20 cursor-pointer flex items-center justify-center"
      >
        {renderTrayGlyph()}
      </button>

      {open && typeof document !== 'undefined' && createPortal(
        <div
          dir={isFa ? 'rtl' : 'ltr'}
          data-tray-flyout="true"
          data-testid={`tray-security-flyout-${era}`}
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed bottom-12 w-72 max-w-[calc(100vw-20px)] border p-3 space-y-2.5 text-xs ${
            isFa ? 'left-3' : 'right-3'
          } ${flyoutBg}`}
          style={{ zIndex: Z_LAYERS.flyout + 24 }}
        >
          <div className="flex items-start gap-2.5">
            {era === 'xp' && <XpSecurityShieldSvg size={32} status={shieldStatus} className="shrink-0" />}
            {era === 'vista' && <Vista7DefenderBrickShieldSvg size={34} status={health.status === 'critical' ? 'risk' : health.status === 'warning' ? 'warning' : 'protected'} className="shrink-0" />}
            {(era === '7' || era === '8') && (
              <Win7ActionCenterFlagSvg
                size={32}
                badge={health.status === 'critical' ? 'error' : health.status === 'warning' ? 'warning' : 'none'}
                className="shrink-0"
              />
            )}
            {era === '10' && <Win10SecurityShieldSvg size={32} status={shieldStatus} className="shrink-0" />}
            {era === '11' && <Win11SecurityShieldSvg size={34} status={shieldStatus} className="shrink-0" />}
            <div className="min-w-0">
              <div className="font-bold text-[12px] leading-tight">
                {era === 'xp'
                  ? 'Windows Security Alerts'
                  : era === 'vista'
                    ? 'Vista Security & Defender'
                    : era === '7' || era === '8'
                      ? 'Action Center'
                      : 'Windows Security'}
              </div>
              <div className="text-[11px] opacity-85 mt-0.5">
                {isFa ? health.summaryFa : health.summaryEn}
              </div>
            </div>
          </div>

          {(isFa ? health.alertsFa : health.alertsEn).length > 0 && (
            <ul className="space-y-1 text-[10.5px] border-t border-current/15 pt-2">
              {(isFa ? health.alertsFa : health.alertsEn).map((msg, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                  <span>{msg}</span>
                </li>
              ))}
            </ul>
          )}

          {era === 'xp' && (
            <label className="flex items-center gap-2 text-[10px] border-t border-black/15 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.xpAlwaysShowTrayShield}
                onChange={(e) => update({ xpAlwaysShowTrayShield: e.target.checked })}
              />
              <span>{isFa ? 'نمایش همیشگی سپر سالم در سینی' : 'Always show healthy shield in tray'}</span>
            </label>
          )}

          <div className="flex flex-wrap gap-1.5 pt-1">
            {era === 'xp' && (
              <button
                type="button"
                onClick={() => openSecurityApp('security-center')}
                className="flex-1 px-2.5 py-1.5 bg-[#0058EE] text-white font-semibold rounded text-[11px] cursor-pointer"
              >
                {isFa ? 'باز کردن Security Center' : 'Open Security Center'}
              </button>
            )}
            {(era === 'vista' || era === '7' || era === '8') && (
              <>
                <button
                  type="button"
                  onClick={() => openSecurityApp(era === 'vista' ? 'security-center' : 'action-center')}
                  className="flex-1 px-2 py-1.5 bg-[#0066CC] text-white font-semibold text-[11px] cursor-pointer rounded"
                >
                  {era === 'vista' ? 'Security Center' : 'Action Center'}
                </button>
                <button
                  type="button"
                  onClick={() => openSecurityApp('defender')}
                  className="flex-1 px-2 py-1.5 bg-emerald-700 text-white font-semibold text-[11px] cursor-pointer rounded"
                >
                  Defender
                </button>
              </>
            )}
            {(era === '10' || era === '11') && (
              <button
                type="button"
                onClick={() => openSecurityApp('defender')}
                className={`flex-1 px-3 py-1.5 bg-[#0078D4] text-white font-semibold text-[11px] cursor-pointer ${
                  era === '11' ? 'rounded-md' : 'rounded-[2px]'
                }`}
              >
                {isFa ? 'باز کردن Windows Security' : 'Open Windows Security'}
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
