/**
 * Phase 5F-2B: Authentic Windows Power & Shut Down Dialogs
 * - Era 95/98 SE yields completely to Win9xShutDownExperience.
 * - Era 1.0/3.1 keeps classic dithered Shut Down & orange power-off screen.
 * - Era XP renders authentic cobalt-blue Luna "Turn off computer" dialog with
 *   real-time grayscale desktop desaturation, inline-SVG Stand By/Turn Off/Restart,
 *   and iconic blue "Windows is shutting down..." screen.
 * - Era Vista & 7 render authentic Aero Glass "Shut Down Windows" dropdown dialog
 *   (replacing generic dark web modal!), optional nostalgic "Configuring Windows
 *   updates" step, spinning teal Aero ring, and clean Power On button.
 * - Zero Unicode emojis or dingbats — crisp inline SVGs only.
 */
import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { EraIcon } from '../eras/icons';
import { ERA_CONFIG } from '../kernel/eraConfig';
import { useEraSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSystemSettings } from '../system/systemSettingsStore';
import { useRealismStore } from './realismStore';

const POWER_CSS = `
@keyframes epd-xp-desat {
  from { backdrop-filter: grayscale(0) brightness(1); -webkit-backdrop-filter: grayscale(0) brightness(1); background-color: rgba(0,0,0,0.04); }
  to { backdrop-filter: grayscale(1) brightness(0.76); -webkit-backdrop-filter: grayscale(1) brightness(0.76); background-color: rgba(0,0,0,0.38); }
}
@keyframes epd-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes epd-win8-dot {
  0% { transform: rotate(225deg); opacity: 1; animation-timing-function: ease-out; }
  7% { transform: rotate(345deg); animation-timing-function: linear; }
  30% { transform: rotate(455deg); animation-timing-function: ease-in-out; }
  39% { transform: rotate(690deg); animation-timing-function: linear; }
  70% { transform: rotate(815deg); opacity: 1; animation-timing-function: ease-out; }
  75% { transform: rotate(945deg); animation-timing-function: ease-out; }
  76% { transform: rotate(945deg); opacity: 0; }
  100% { transform: rotate(945deg); opacity: 0; }
}
@keyframes epd-winui-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes epd-winui-ring {
  0% { stroke-dasharray: 6, 94; stroke-dashoffset: 0; }
  50% { stroke-dasharray: 52, 48; stroke-dashoffset: -18; }
  100% { stroke-dasharray: 6, 94; stroke-dashoffset: -88; }
}
.epd-xp-desat { animation: epd-xp-desat 0.9s ease-out forwards; }
.epd-spin { animation: epd-spin 1s linear infinite; }
.epd-win8-dot { animation: epd-win8-dot 3.8s infinite; opacity: 0; }
.epd-winui-spin { animation: epd-winui-spin 1.8s linear infinite; transform-origin: 50% 50%; }
.epd-winui-ring { animation: epd-winui-ring 1.5s ease-in-out infinite; }
.epd-dither {
  background-color: rgba(0, 0, 0, 0.35);
  background-image:
    linear-gradient(45deg, rgba(0,0,0,0.55) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(0,0,0,0.55) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(0,0,0,0.55) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(0,0,0,0.55) 75%);
  background-size: 4px 4px;
  background-position: 0 0, 0 2px, 2px -2px, -2px 0;
}
@media (prefers-reduced-motion: reduce) {
  .epd-xp-desat, .epd-spin, .epd-win8-dot, .epd-winui-spin, .epd-winui-ring { animation: none !important; }
}
`;

const PowerGlyphSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M12 3v9" />
    <path d="M6.4 6.8a8 8 0 1 0 11.2 0" />
  </svg>
);

const RestartGlyphSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5" />
    <path d="M20 3.5v5h-5" />
  </svg>
);

const CrescentSvg: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" fill="currentColor" fillOpacity="0.22" />
  </svg>
);

const WhiteFlagSvg: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M4 8 Q10 5 15.5 7.5 L14.5 15 Q9 12.5 3 15 Z" fill="#FFFFFF" />
    <path d="M17.5 7.5 Q23 10 29 7 L28 14.5 Q22 17.5 16.5 15 Z" fill="#FFFFFF" fillOpacity="0.92" />
    <path d="M3 17 Q9 14.5 14.5 17 L13.5 24.5 Q8 22 2 24.5 Z" fill="#FFFFFF" fillOpacity="0.9" />
    <path d="M16.5 17 Q22 19.5 28 16.5 L27 24 Q21 27 15.5 24.5 Z" fill="#FFFFFF" fillOpacity="0.82" />
  </svg>
);

type AeroAction = 'shutdown' | 'restart' | 'sleep' | 'logoff' | 'switch';

export const XP_LOGOFF_DIALOG_EVENT = 'wes:open-xp-logoff';

export function openXpLogOffDialog(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(XP_LOGOFF_DIALOG_EVENT));
}

const UsersSwitchSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19c0-3 2.7-5.2 6-5.2s6 2.2 6 5.2" />
    <circle cx="17" cy="9" r="2.4" />
    <path d="M16.5 14c2.4.3 4.5 2 4.5 4.5" />
  </svg>
);

const KeyLogOffSvg: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="12" r="4" />
    <path d="M12 12h9M18 12v3.5M21 12v2.5" />
  </svg>
);

const ModernOrbitDots: React.FC<{ size?: number }> = ({ size = 34 }) => {
  const dotSize = Math.max(4, Math.round(size * 0.125));
  return (
    <div className="relative" style={{ width: size, height: size }} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="epd-win8-dot absolute inset-0" style={{ animationDelay: `${i * 0.14}s` }}>
          <span
            className="block rounded-full bg-white absolute left-1/2 -translate-x-1/2"
            style={{ width: dotSize, height: dotSize, bottom: 0 }}
          />
        </div>
      ))}
    </div>
  );
};

const ModernWinUiRing: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    className="epd-winui-spin"
    style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.45))' }}
    aria-hidden="true"
  >
    <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2.8" />
    <circle
      cx="18"
      cy="18"
      r="14"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeLinecap="round"
      pathLength={100}
      className="epd-winui-ring"
    />
  </svg>
);

export const EraPowerDialog: React.FC = () => {
  const era = useSystem((s) => s.era);
  const shutDownOpen = useSystem((s) => s.shutDownOpen);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const authenticBoot = useSystem((s) => s.authenticBoot);

  const lang = useRealismStore((s) => s.lang);
  const { settings: sysSettings } = useSystemSettings();
  const [win10Variant] = useEraSetting('10', 'ThemeVariant', 'Dark');
  const [win11Variant] = useEraSetting('11', 'ThemeVariant', 'Light');
  const isFa = lang === 'fa';
  const [phase, setPhase] = useState<'dialog' | 'updating' | 'shuttingDown' | 'restarting' | 'loggingOff' | 'poweredOff'>('dialog');
  const [xpLogOffOpen, setXpLogOffOpen] = useState(false);
  const [classicChoice, setClassicChoice] = useState<'shutdown' | 'restart'>('shutdown');
  const [aeroAction, setAeroAction] = useState<AeroAction>('shutdown');
  const [installUpdate, setInstallUpdate] = useState(false);
  const [modernWithUpdate, setModernWithUpdate] = useState(false);
  const [modernUpdatePct, setModernUpdatePct] = useState(0);

  const timerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (shutDownOpen) {
      clearTimer();
      setPhase('dialog');
    }
  }, [shutDownOpen]);

  useEffect(() => {
    const onOpenLogOff = () => {
      clearTimer();
      setXpLogOffOpen(true);
    };
    window.addEventListener(XP_LOGOFF_DIALOG_EVENT, onOpenLogOff);
    return () => window.removeEventListener(XP_LOGOFF_DIALOG_EVENT, onOpenLogOff);
  }, []);

  // Reset cleanly on era switch or unmount
  useEffect(() => {
    setXpLogOffOpen(false);
    return () => {
      clearTimer();
      window.dispatchEvent(new CustomEvent('wes:xp-power-grayscale', { detail: false }));
    };
  }, [era]);

  // Broadcast live grayscale signal for XP Turn Off / Log Off dialog backdrop reinforcement
  useEffect(() => {
    const active = era === 'xp' && (shutDownOpen || xpLogOffOpen) && phase === 'dialog';
    window.dispatchEvent(new CustomEvent('wes:xp-power-grayscale', { detail: active }));
  }, [era, shutDownOpen, xpLogOffOpen, phase]);

  useEffect(() => {
    if ((!shutDownOpen && !xpLogOffOpen) || phase !== 'dialog') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShutDownOpen(false);
        setXpLogOffOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [shutDownOpen, xpLogOffOpen, phase, setShutDownOpen]);

  useEffect(() => {
    if (phase !== 'updating' && phase !== 'shuttingDown' && phase !== 'restarting' && phase !== 'loggingOff') return;
    clearTimer();

    if (phase === 'loggingOff') {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        useWindowManager.setState({ windows: [], activeId: null });
        setPhase('dialog');
        useRealismStore.getState().setLockOpen(true);
      }, 1050);
      return () => clearTimer();
    }

    if (phase === 'updating') {
      if (era === '10' || era === '11') {
        const steps = [0, 27, 64, 100];
        let stepIdx = 0;
        setModernUpdatePct(0);
        progressTimerRef.current = window.setInterval(() => {
          stepIdx = Math.min(steps.length - 1, stepIdx + 1);
          setModernUpdatePct(steps[stepIdx]);
          if (stepIdx >= steps.length - 1 && progressTimerRef.current !== null) {
            window.clearInterval(progressTimerRef.current);
            progressTimerRef.current = null;
          }
        }, 560);
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setPhase(aeroAction === 'restart' ? 'restarting' : 'shuttingDown');
        }, 2300);
        return () => clearTimer();
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setPhase(aeroAction === 'restart' ? 'restarting' : 'shuttingDown');
      }, 2000);
      return () => clearTimer();
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (phase === 'restarting') {
        setPhase('dialog');
        if (authenticBoot) {
          useSystem.setState({ booting: era });
        } else {
          useWindowManager.setState({ windows: [], activeId: null });
          try {
            soundEngine.playStartupChime(era);
          } catch {
            /* audio unavailable */
          }
        }
      } else {
        setPhase('poweredOff');
      }
    }, 1200);
    return () => clearTimer();
  }, [phase, aeroAction, authenticBoot, era]);

  if (era === '95') return null;
  if (!shutDownOpen && !xpLogOffOpen && phase === 'dialog') return null;

  const cfg = ERA_CONFIG[era];
  const isClassic = era === '1.0' || era === '3.1';
  const isAero = era === 'vista' || era === '7';

  const playShutChime = () => {
    try {
      soundEngine.unlock();
      soundEngine.playShutdownChime(era);
    } catch {
      /* audio unavailable */
    }
  };

  const triggerRestart = (withUpdate = false) => {
    setShutDownOpen(false);
    playShutChime();
    setPhase(withUpdate ? 'updating' : 'restarting');
  };

  const triggerPowerOff = (withUpdate = false) => {
    setShutDownOpen(false);
    useWindowManager.setState({ windows: [], activeId: null });
    playShutChime();
    if (isClassic) {
      useRealismStore.getState().unlockAchievement('safe-turn-off');
    }
    setPhase(withUpdate ? 'updating' : 'shuttingDown');
  };

  const triggerPowerOn = () => {
    clearTimer();
    setPhase('dialog');
    if (authenticBoot) {
      useSystem.setState({ booting: era });
    } else {
      try {
        soundEngine.unlock();
        soundEngine.playStartupChime(era);
      } catch {
        /* audio unavailable */
      }
    }
  };

  // Full-screen transition states (Updating / Shutting down / Restarting / Logging off)
  if (phase === 'updating' || phase === 'shuttingDown' || phase === 'restarting' || phase === 'loggingOff') {
    const isModernEra = era === '8' || era === '10' || era === '11';
    const bg =
      isClassic
        ? 'linear-gradient(180deg, #1E63B5 0%, #589EE6 60%, #9BD0FA 100%)'
        : era === 'xp'
          ? 'linear-gradient(180deg, #0A246A 0%, #4E78DA 18%, #5A7EDC 82%, #0A246A 100%)'
          : era === 'vista'
            ? 'radial-gradient(circle at 50% 45%, #165B63 0%, #092B3A 58%, #041320 100%)'
            : era === '7'
              ? 'radial-gradient(circle at 50% 45%, #38BDF8 0%, #1565C0 50%, #08234C 100%)'
              : era === '8'
                ? sysSettings.win8Accent || '#0072C6'
                : era === '10'
                  ? sysSettings.win10Accent || '#0078D7'
                  : 'radial-gradient(circle at 50% 42%, #182032 0%, #0B0F1A 58%, #04060B 100%)';

    return (
      <div
        data-testid={
          isAero
            ? 'aero-power-screen'
            : era === 'xp'
              ? 'xp-power-screen'
              : isModernEra
                ? `modern-power-screen-${era}`
                : 'power-transition-screen'
        }
        className="fixed inset-0 flex flex-col items-center justify-center gap-5 text-white select-none"
        style={{
          zIndex: Z_LAYERS.boot,
          background: bg,
          fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Variable", "Segoe UI", sans-serif',
        }}
      >
        <style>{POWER_CSS}</style>
        {era === 'xp' ? (
          <div className="flex flex-col items-center gap-3">
            <WhiteFlagSvg size={44} />
            <div className="text-2xl italic font-semibold tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
              {phase === 'loggingOff'
                ? isFa ? 'در حال خروج کاربر از ویندوز...' : 'Logging off...'
                : phase === 'restarting'
                  ? isFa ? 'ویندوز در حال راه‌اندازی مجدد است...' : 'Windows is restarting...'
                  : isFa ? 'ویندوز در حال خاموش شدن است...' : 'Windows is shutting down...'}
            </div>
          </div>
        ) : era === '11' ? (
          <div className="flex flex-col items-center gap-5 text-center px-6">
            <ModernWinUiRing size={38} />
            {phase === 'updating' ? (
              <div className="space-y-1.5">
                <div className="text-xl sm:text-2xl font-light tracking-wide">
                  {isFa
                    ? `به‌روزرسانی‌ها در حال انجام هستند · ${modernUpdatePct}%`
                    : `Updates are underway · ${modernUpdatePct}%`}
                </div>
                <div className="text-sm text-white/75">
                  {isFa ? 'لطفاً رایانه خود را روشن نگه دارید' : 'Please keep your computer on'}
                </div>
              </div>
            ) : (
              <div className="text-xl sm:text-2xl font-light tracking-wide">
                {phase === 'restarting'
                  ? isFa ? 'در حال راه‌اندازی مجدد' : 'Restarting'
                  : phase === 'loggingOff'
                    ? isFa ? 'در حال خروج' : 'Signing out'
                    : isFa ? 'در حال خاموش شدن' : 'Shutting down'}
              </div>
            )}
          </div>
        ) : era === '8' || era === '10' ? (
          <div className="flex flex-col items-center gap-5 text-center px-6">
            <ModernOrbitDots size={36} />
            {phase === 'updating' ? (
              <div className="space-y-1.5">
                <div className="text-xl sm:text-2xl font-light tracking-wide">
                  {isFa
                    ? `در حال اعمال به‌روزرسانی‌ها · ${modernUpdatePct}% کامل شد`
                    : `Working on updates · ${modernUpdatePct}% complete`}
                </div>
                <div className="text-sm text-white/85">
                  {isFa ? 'رایانه خود را خاموش نکنید' : "Don't turn off your PC"}
                </div>
              </div>
            ) : (
              <div className="text-xl sm:text-2xl font-light tracking-wide">
                {phase === 'restarting'
                  ? isFa ? 'در حال راه‌اندازی مجدد' : 'Restarting'
                  : phase === 'loggingOff'
                    ? isFa ? 'در حال خروج' : 'Signing out'
                    : isFa ? 'در حال خاموش شدن' : 'Shutting down'}
              </div>
            )}
          </div>
        ) : (
          <>
            <svg width="32" height="32" viewBox="0 0 32 32" className="epd-spin" aria-hidden="true">
              <circle cx="16" cy="16" r="12" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.8" />
              <path
                d="M16 4 A12 12 0 0 1 28 16"
                fill="none"
                stroke={isAero ? '#99F6E4' : '#FFFFFF'}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-lg sm:text-xl font-light tracking-wide text-center px-6">
              {phase === 'updating'
                ? isFa
                  ? 'در حال پیکربندی به‌روزرسانی‌های ویندوز: ۱ از ۱ — رایانه را خاموش نکنید'
                  : 'Configuring Windows updates: 1 of 1 — Do not turn off your computer'
                : phase === 'restarting'
                  ? isFa
                    ? 'در حال راه‌اندازی مجدد...'
                    : 'Restarting...'
                  : isFa
                    ? 'در حال خاموش شدن...'
                    : 'Shutting down...'}
            </div>
          </>
        )}
      </div>
    );
  }

  // Powered-off screen
  if (phase === 'poweredOff') {
    return (
      <div
        data-testid="powered-off-screen"
        className="fixed inset-0 bg-black flex flex-col items-center justify-center gap-7 select-none"
        style={{ zIndex: Z_LAYERS.boot }}
      >
        <div
          className="text-xl sm:text-2xl font-bold tracking-wide text-center px-6"
          style={{
            color: isClassic ? '#FF8C00' : '#94A3B8',
            fontFamily: isClassic ? 'Consolas, "Courier New", monospace' : 'system-ui, sans-serif',
          }}
        >
          {isClassic
            ? 'It is now safe to turn off your computer.'
            : `${cfg.label} is powered off.`}
        </div>
        <button
          type="button"
          data-testid={isAero ? 'aero-power-on-btn' : 'power-on-btn'}
          onClick={triggerPowerOn}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-[0_0_24px_rgba(16,185,129,0.45)] border border-emerald-300/40 cursor-pointer transition-all inline-flex items-center gap-2"
        >
          <PowerGlyphSvg size={15} />
          <span>{isFa ? 'روشن کردن (Power On)' : 'Power On'}</span>
        </button>
      </div>
    );
  }

  // Authentic Cobalt Windows XP "Log Off Windows" dialog
  if (era === 'xp' && xpLogOffOpen && phase === 'dialog') {
    return (
      <div
        data-testid="xp-logoff-dialog"
        className="fixed inset-0 flex items-center justify-center p-4 epd-xp-desat select-none"
        style={{ zIndex: Z_LAYERS.shutDown, fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, sans-serif' }}
        onPointerDown={() => setXpLogOffOpen(false)}
      >
        <style>{POWER_CSS}</style>
        <div
          dir={isFa ? 'rtl' : 'ltr'}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[332px] max-w-[94vw] rounded-[3px] overflow-hidden border-2 border-[#001E6C] shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
        >
          <div className="h-11 px-4 flex items-center justify-between bg-[#00309C] text-white">
            <span className="text-[17px] font-medium tracking-tight">
              {isFa ? 'خروج از حساب ویندوز' : 'Log Off Windows'}
            </span>
            <WhiteFlagSvg size={22} />
          </div>
          <div className="h-[2px]" style={{ background: 'linear-gradient(90deg, #5A7EDC 0%, #F59E0B 48%, #5A7EDC 100%)' }} />
          <div
            className="px-6 py-7 flex items-center justify-center gap-10"
            style={{ background: 'linear-gradient(90deg, #79A0EC 0%, #5A7EDC 50%, #4C70D1 100%)' }}
          >
            <button
              type="button"
              data-testid="xp-switch-user-btn"
              onClick={() => {
                setXpLogOffOpen(false);
                useRealismStore.getState().setLockOpen(true);
              }}
              className="flex flex-col items-center gap-2 text-white cursor-pointer group"
            >
              <span className="w-10 h-10 rounded bg-gradient-to-b from-[#FDE047] to-[#D97706] border-2 border-white shadow flex items-center justify-center text-white group-hover:brightness-110">
                <UsersSwitchSvg size={20} />
              </span>
              <span className="text-[11px] font-bold drop-shadow">{isFa ? 'تغییر کاربر' : 'Switch User'}</span>
            </button>
            <button
              type="button"
              data-testid="xp-logoff-confirm-btn"
              onClick={() => {
                setXpLogOffOpen(false);
                playShutChime();
                setPhase('loggingOff');
              }}
              className="flex flex-col items-center gap-2 text-white cursor-pointer group"
            >
              <span className="w-10 h-10 rounded bg-gradient-to-b from-[#FACC15] to-[#B45309] border-2 border-white shadow flex items-center justify-center text-white group-hover:brightness-110">
                <KeyLogOffSvg size={20} />
              </span>
              <span className="text-[11px] font-bold drop-shadow">{isFa ? 'خروج کاربر' : 'Log Off'}</span>
            </button>
          </div>
          <div className="px-4 py-2.5 bg-[#00309C] flex justify-end">
            <button
              type="button"
              onClick={() => setXpLogOffOpen(false)}
              className="px-4 py-0.5 rounded-[2px] border border-[#001E6C] bg-gradient-to-b from-white to-[#ECE9D8] text-black text-[11px] cursor-pointer hover:brightness-95"
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Era 1.0 / 3.1: Dithered checkerboard darkening + beveled gray Shut Down dialog
  if (isClassic) {
    return (
      <div
        data-testid="shutdown-modal"
        className="fixed inset-0 epd-dither flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.shutDown }}
        onPointerDown={() => setShutDownOpen(false)}
      >
        <style>{POWER_CSS}</style>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="w-[360px] max-w-[92vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] p-0.5"
          style={{ fontFamily: '"MS Sans Serif", Tahoma, sans-serif' }}
        >
          <div className="flex items-center justify-between px-2 py-1 bg-[#000080] text-white text-xs font-bold">
            <span>Shut Down Windows</span>
            <button
              type="button"
              onClick={() => setShutDownOpen(false)}
              className="w-4 h-4 bg-[#C0C0C0] text-black border-t border-l border-white border-r border-b border-r-[#404040] border-b-[#404040] text-[11px] leading-none flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="p-4 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <EraIcon kind="computer" size={32} className="shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="font-semibold">What do you want the computer to do?</div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="shutdown-mode"
                    checked={classicChoice === 'shutdown'}
                    onChange={() => setClassicChoice('shutdown')}
                  />
                  <span>Shut down</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="shutdown-mode"
                    checked={classicChoice === 'restart'}
                    onChange={() => setClassicChoice('restart')}
                  />
                  <span>Restart</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#808080]">
              <button
                type="button"
                onClick={() => {
                  if (classicChoice === 'restart') triggerRestart();
                  else triggerPowerOff();
                }}
                className="min-w-[74px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer active:border-t-[#404040] active:border-l-[#404040]"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setShutDownOpen(false)}
                className="min-w-[74px] px-3 py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Windows XP: Authentic Cobalt-Blue Luna "Turn off computer" + Real-Time Grayscale Desktop Fade
  if (era === 'xp') {
    return (
      <div
        data-testid="shutdown-modal"
        className="fixed inset-0 epd-xp-desat flex items-center justify-center"
        style={{ zIndex: Z_LAYERS.shutDown }}
        onPointerDown={() => setShutDownOpen(false)}
      >
        <style>{POWER_CSS}</style>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          dir={isFa ? 'rtl' : 'ltr'}
          className="w-[376px] max-w-[92vw] rounded-sm overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.65)] border border-[#002875] text-white"
          style={{ fontFamily: isFa ? 'Vazirmatn, Tahoma, sans-serif' : 'Tahoma, sans-serif' }}
        >
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#003399]">
            <span className="text-[17px] font-normal tracking-tight">
              {isFa ? 'خاموش کردن رایانه' : 'Turn off computer'}
            </span>
            <WhiteFlagSvg size={24} />
          </div>
          <div
            className="h-[2px]"
            style={{ background: 'linear-gradient(90deg, #003399 0%, #B8D4FF 50%, #003399 100%)' }}
          />
          <div
            className="flex items-center justify-around py-7 px-6"
            style={{ background: 'linear-gradient(90deg, #4B78DC 0%, #6F99ED 50%, #4B78DC 100%)' }}
          >
            <button
              type="button"
              data-testid="xp-standby-btn"
              onClick={() => {
                setShutDownOpen(false);
                useRealismStore.getState().setLockOpen(true);
              }}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-10 h-10 rounded-[4px] bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#B45309] group-hover:brightness-110 border border-white/85 shadow-md flex items-center justify-center text-white">
                <CrescentSvg size={19} />
              </span>
              <span className="text-xs font-medium">{isFa ? 'آماده‌به‌کار' : 'Stand By'}</span>
            </button>
            <button
              type="button"
              data-testid="xp-turnoff-btn"
              onClick={() => triggerPowerOff(false)}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-10 h-10 rounded-[4px] bg-gradient-to-b from-[#F87171] via-[#DC2626] to-[#991B1B] group-hover:brightness-110 border border-white/85 shadow-md flex items-center justify-center text-white">
                <PowerGlyphSvg size={19} />
              </span>
              <span className="text-xs font-medium">{isFa ? 'خاموش کردن' : 'Turn Off'}</span>
            </button>
            <button
              type="button"
              data-testid="xp-restart-btn"
              onClick={() => triggerRestart(false)}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-10 h-10 rounded-[4px] bg-gradient-to-b from-[#86EFAC] via-[#16A34A] to-[#14532D] group-hover:brightness-110 border border-white/85 shadow-md flex items-center justify-center text-white">
                <RestartGlyphSvg size={19} />
              </span>
              <span className="text-xs font-medium">{isFa ? 'راه‌اندازی مجدد' : 'Restart'}</span>
            </button>
          </div>
          <div className="flex justify-end px-4 py-2.5 bg-[#003399]">
            <button
              type="button"
              onClick={() => setShutDownOpen(false)}
              className="px-4 py-1 text-xs bg-[#ECE9D8] hover:bg-white text-black rounded-[3px] border border-[#003C74] shadow-inner cursor-pointer"
            >
              {isFa ? 'انصراف' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Windows Vista & Windows 7: Authentic Aero Glass "Shut Down Windows" Dropdown Dialog
  if (isAero) {
    const isVista = era === 'vista';
    const descriptions: Record<AeroAction, { en: string; fa: string }> = {
      shutdown: {
        en: 'Closes all open programs, shuts down Windows, and turns off your computer.',
        fa: 'همه برنامه‌های باز را می‌بندد و رایانه را خاموش می‌کند.',
      },
      restart: {
        en: 'Closes all open programs, shuts down Windows, and then starts Windows again.',
        fa: 'همه برنامه‌ها را می‌بندد و ویندوز را دوباره راه‌اندازی می‌کند.',
      },
      sleep: {
        en: 'Keeps your session in memory and locks the desktop.',
        fa: 'وضعیت فعلی را نگه می‌دارد و صفحه را قفل می‌کند.',
      },
      logoff: {
        en: 'Closes your session and displays the Windows logon screen.',
        fa: 'از حساب کاربری خارج می‌شود و صفحه ورود را نشان می‌دهد.',
      },
      switch: {
        en: 'Switches users without closing your open programs.',
        fa: 'بدون بستن برنامه‌ها کاربر را تغییر می‌دهد.',
      },
    };

    const handleAeroOk = () => {
      if (aeroAction === 'sleep' || aeroAction === 'logoff') {
        setShutDownOpen(false);
        useRealismStore.getState().setLockOpen(true);
        return;
      }
      if (aeroAction === 'switch') {
        setShutDownOpen(false);
        useRealismStore.getState().setProfileOpen(true);
        return;
      }
      if (aeroAction === 'restart') {
        triggerRestart(installUpdate);
        return;
      }
      triggerPowerOff(installUpdate);
    };

    return (
      <div
        data-testid="aero-shutdown-dialog"
        className="fixed inset-0 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-3"
        style={{ zIndex: Z_LAYERS.shutDown }}
        onPointerDown={() => setShutDownOpen(false)}
      >
        <style>{POWER_CSS}</style>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          dir={isFa ? 'rtl' : 'ltr'}
          className="w-[432px] max-w-[94vw] rounded-lg p-[6px] shadow-[0_22px_56px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.7)] border border-white/75 backdrop-blur-xl"
          style={{
            background: isVista
              ? 'linear-gradient(180deg, rgba(16,42,50,0.78) 0%, rgba(7,22,28,0.88) 100%)'
              : 'linear-gradient(180deg, rgba(155,205,248,0.78) 0%, rgba(84,154,218,0.82) 100%)',
            fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif',
          }}
        >
          {/* Aero Titlebar */}
          <div className="flex items-center justify-between px-2.5 pb-1.5 text-xs font-medium">
            <span className={isVista ? 'text-white drop-shadow' : 'text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]'}>
              {isFa ? 'خاموش کردن ویندوز' : 'Shut Down Windows'}
            </span>
            <button
              type="button"
              onClick={() => setShutDownOpen(false)}
              aria-label="Close"
              className="w-7 h-5 rounded-sm bg-gradient-to-b from-[#E57373] to-[#C62828] hover:brightness-110 text-white border border-white/50 flex items-center justify-center text-xs cursor-pointer"
            >
              ×
            </button>
          </div>

          {/* Crisp Classic Inner Surface */}
          <div className="bg-[#F0F0F0] text-slate-900 rounded-[3px] border border-black/35 overflow-hidden">
            {/* Banner Header */}
            <div
              className="px-5 py-3.5 flex items-center justify-center gap-3 text-white border-b border-black/15"
              style={{
                background: isVista
                  ? 'linear-gradient(135deg, #092B3A 0%, #0F5C52 58%, #041320 100%)'
                  : 'linear-gradient(135deg, #0A3875 0%, #1B7ED6 52%, #60C4FF 100%)',
              }}
            >
              <EraIcon kind="winver" size={32} era={era} />
              <div className="text-2xl font-light tracking-tight drop-shadow">
                {isVista ? 'Windows Vista' : 'Windows 7'}{' '}
                <span className="text-sm font-normal opacity-90">Ultimate</span>
              </div>
            </div>

            {/* Body */}
            <div className="px-5 py-4 space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#7CC5FF] to-[#1565C0] border border-white shadow flex items-center justify-center text-white shrink-0 mt-0.5">
                  <PowerGlyphSvg size={18} />
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <label htmlFor="aero-power-select" className="block text-[12px] font-semibold text-[#003399]">
                    {isFa ? 'می‌خواهید رایانه چه کاری انجام دهد؟' : 'What do you want the computer to do?'}
                  </label>
                  <select
                    id="aero-power-select"
                    data-testid="aero-power-select"
                    value={aeroAction}
                    onChange={(e) => setAeroAction(e.target.value as AeroAction)}
                    className="w-full px-2 py-1.5 bg-white border border-[#7F9DB9] rounded-[2px] text-xs outline-none focus:border-[#0066CC]"
                  >
                    <option value="shutdown">{isFa ? 'خاموش کردن (Shut down)' : 'Shut down'}</option>
                    <option value="restart">{isFa ? 'راه‌اندازی مجدد (Restart)' : 'Restart'}</option>
                    <option value="sleep">{isFa ? 'حالت خواب (Sleep)' : 'Sleep'}</option>
                    <option value="logoff">{isFa ? 'خروج کاربر (Log off)' : 'Log off'}</option>
                    <option value="switch">{isFa ? 'تغییر کاربر (Switch user)' : 'Switch user'}</option>
                  </select>
                  <div className="text-[11px] text-slate-600 leading-snug">
                    {isFa ? descriptions[aeroAction].fa : descriptions[aeroAction].en}
                  </div>
                </div>
              </div>

              {(aeroAction === 'shutdown' || aeroAction === 'restart') && (
                <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    data-testid="aero-install-update-checkbox"
                    checked={installUpdate}
                    onChange={(e) => setInstallUpdate(e.target.checked)}
                  />
                  <span>
                    {isFa
                      ? 'نصب ۱ به‌روزرسانی نوستالژیک پیش از خاموش شدن'
                      : 'Install 1 nostalgic update before shutting down'}
                  </span>
                </label>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-2.5 bg-[#E6E6E6] border-t border-slate-300 flex justify-end gap-2">
              <button
                type="button"
                data-testid="aero-shutdown-ok"
                onClick={handleAeroOk}
                className="min-w-[78px] px-4 py-1 text-xs font-medium bg-gradient-to-b from-[#F2F8FE] to-[#CFE4FA] hover:brightness-95 border border-[#3C7FB1] rounded-[3px] shadow-xs cursor-pointer"
              >
                {isFa ? 'تأیید' : 'OK'}
              </button>
              <button
                type="button"
                onClick={() => setShutDownOpen(false)}
                className="min-w-[78px] px-4 py-1 text-xs bg-gradient-to-b from-[#F7F7F7] to-[#DCDCDC] hover:brightness-95 border border-[#707070] rounded-[3px] shadow-xs cursor-pointer"
              >
                {isFa ? 'انصراف' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Windows 8 / 8.1, Windows 10 & Windows 11 Authentic Modern Power Dialogs
  const isWin8 = era === '8';
  const isWin10 = era === '10';
  const isWin11 = era === '11';
  const isModernDark = isWin10 ? win10Variant !== 'Light' : isWin11 ? win11Variant === 'Dark' : true;
  const modernAccent = isWin8
    ? sysSettings.win8Accent || '#0072C6'
    : isWin10
      ? sysSettings.win10Accent || '#0078D7'
      : sysSettings.win11Accent || '#0067C0';

  const handleModernSleep = () => {
    setShutDownOpen(false);
    useRealismStore.getState().setLockOpen(true);
  };

  const handleModernSignOut = () => {
    setShutDownOpen(false);
    playShutChime();
    setPhase('loggingOff');
  };

  const dialogBg = isWin8
    ? '#181818'
    : isWin10
      ? isModernDark
        ? 'rgba(30,30,30,0.96)'
        : 'rgba(246,246,246,0.97)'
      : isModernDark
        ? 'rgba(32,34,42,0.90)'
        : 'rgba(248,250,253,0.92)';

  const dialogFg = isWin8 || isModernDark ? '#FFFFFF' : '#0F172A';

  return (
    <div
      data-testid="shutdown-modal"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/50 backdrop-blur-[3px] flex items-center justify-center p-4 select-none"
      style={{ zIndex: Z_LAYERS.shutDown }}
      onPointerDown={() => setShutDownOpen(false)}
    >
      <style>{POWER_CSS}</style>
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[408px] max-w-[94vw] shadow-2xl overflow-hidden border ${
          isWin11
            ? 'rounded-2xl backdrop-blur-2xl'
            : 'rounded-none'
        }`}
        style={{
          background: dialogBg,
          color: dialogFg,
          borderColor: isWin8
            ? modernAccent
            : isModernDark
              ? 'rgba(255,255,255,0.16)'
              : 'rgba(0,0,0,0.14)',
          fontFamily: isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Variable", "Segoe UI", sans-serif',
        }}
      >
        {(isWin8 || isWin10) && (
          <div className="h-1 w-full" style={{ background: modernAccent }} />
        )}
        <div className="px-5 py-3.5 border-b border-current/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <EraIcon kind="winver" size={20} era={era} />
            <span className="text-sm font-semibold">
              {isFa
                ? `گزینه‌های انرژی ${cfg.label}`
                : `${cfg.label} Power`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShutDownOpen(false)}
            className={`w-7 h-7 hover:bg-current/12 opacity-75 hover:opacity-100 cursor-pointer flex items-center justify-center ${
              isWin11 ? 'rounded-lg' : 'rounded-none'
            }`}
            aria-label="Close"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2 2l8 8M10 2L2 10" />
            </svg>
          </button>
        </div>

        <div className="p-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid={`modern-shutdown-btn-${era}`}
            onClick={() => {
              setAeroAction('shutdown');
              triggerPowerOff((isWin10 || isWin11) && modernWithUpdate);
            }}
            className={`flex items-center gap-3 p-3 border border-current/12 hover:border-rose-400/60 hover:bg-rose-500/15 cursor-pointer transition-colors text-start ${
              isWin11 ? 'rounded-xl bg-current/[0.04]' : 'rounded-none bg-current/[0.05]'
            }`}
          >
            <span className={`w-9 h-9 flex items-center justify-center bg-rose-500/20 text-rose-400 shrink-0 ${isWin11 ? 'rounded-full' : ''}`}>
              <PowerGlyphSvg size={18} />
            </span>
            <div>
              <div className="text-xs font-semibold">
                {modernWithUpdate && (isWin10 || isWin11)
                  ? isFa ? 'به‌روزرسانی و خاموش' : 'Update & shut down'
                  : isFa ? 'خاموش کردن' : 'Shut down'}
              </div>
              <div className="text-[10px] opacity-65">
                {isFa ? 'بستن برنامه‌ها و خاموشی' : 'Close apps & power off'}
              </div>
            </div>
          </button>

          <button
            type="button"
            data-testid={`modern-restart-btn-${era}`}
            onClick={() => {
              setAeroAction('restart');
              triggerRestart((isWin10 || isWin11) && modernWithUpdate);
            }}
            className={`flex items-center gap-3 p-3 border border-current/12 hover:border-sky-400/60 hover:bg-sky-500/15 cursor-pointer transition-colors text-start ${
              isWin11 ? 'rounded-xl bg-current/[0.04]' : 'rounded-none bg-current/[0.05]'
            }`}
          >
            <span className={`w-9 h-9 flex items-center justify-center bg-sky-500/20 text-sky-400 shrink-0 ${isWin11 ? 'rounded-full' : ''}`}>
              <RestartGlyphSvg size={18} />
            </span>
            <div>
              <div className="text-xs font-semibold">
                {modernWithUpdate && (isWin10 || isWin11)
                  ? isFa ? 'به‌روزرسانی و ری‌استارت' : 'Update & restart'
                  : isFa ? 'راه‌اندازی مجدد' : 'Restart'}
              </div>
              <div className="text-[10px] opacity-65">
                {isFa ? 'شروع دوباره ویندوز' : 'Reboot session cleanly'}
              </div>
            </div>
          </button>

          <button
            type="button"
            data-testid={`modern-sleep-btn-${era}`}
            onClick={handleModernSleep}
            className={`flex items-center gap-3 p-3 border border-current/12 hover:border-amber-400/60 hover:bg-amber-500/15 cursor-pointer transition-colors text-start ${
              isWin11 ? 'rounded-xl bg-current/[0.04]' : 'rounded-none bg-current/[0.05]'
            }`}
          >
            <span className={`w-9 h-9 flex items-center justify-center bg-amber-500/20 text-amber-400 shrink-0 ${isWin11 ? 'rounded-full' : ''}`}>
              <CrescentSvg size={18} />
            </span>
            <div>
              <div className="text-xs font-semibold">{isFa ? 'حالت خواب' : 'Sleep'}</div>
              <div className="text-[10px] opacity-65">{isFa ? 'قفل با مصرف کم' : 'Lock & keep apps open'}</div>
            </div>
          </button>

          <button
            type="button"
            data-testid={`modern-signout-btn-${era}`}
            onClick={handleModernSignOut}
            className={`flex items-center gap-3 p-3 border border-current/12 hover:border-emerald-400/60 hover:bg-emerald-500/15 cursor-pointer transition-colors text-start ${
              isWin11 ? 'rounded-xl bg-current/[0.04]' : 'rounded-none bg-current/[0.05]'
            }`}
          >
            <span className={`w-9 h-9 flex items-center justify-center bg-emerald-500/20 text-emerald-400 shrink-0 ${isWin11 ? 'rounded-full' : ''}`}>
              <KeyLogOffSvg size={18} />
            </span>
            <div>
              <div className="text-xs font-semibold">{isFa ? 'خروج از حساب' : 'Sign out'}</div>
              <div className="text-[10px] opacity-65">{isFa ? 'بازگشت به صفحه ورود' : 'End user session'}</div>
            </div>
          </button>
        </div>

        {(isWin10 || isWin11) && (
          <div className="px-4 pb-3">
            <label className={`flex items-center gap-2.5 px-3 py-2 text-[11px] border border-current/12 cursor-pointer ${
              isWin11 ? 'rounded-xl bg-current/[0.03]' : 'rounded-none bg-current/[0.04]'
            }`}>
              <input
                type="checkbox"
                data-testid={`modern-update-checkbox-${era}`}
                checked={modernWithUpdate}
                onChange={(e) => setModernWithUpdate(e.target.checked)}
                className="accent-[#0078D4]"
              />
              <span>
                {isFa
                  ? 'نصب به‌روزرسانی‌های ویندوز هنگام خاموش / راه‌اندازی مجدد'
                  : isWin10
                    ? 'Update and shut down / restart ("Working on updates")'
                    : 'Install pending updates ("Updates are underway")'}
              </span>
            </label>
          </div>
        )}

        <div className="px-4 py-3 border-t border-current/10 flex justify-end">
          <button
            type="button"
            onClick={() => setShutDownOpen(false)}
            className={`px-4 py-1.5 bg-current/10 hover:bg-current/18 text-xs font-medium cursor-pointer transition-colors ${
              isWin11 ? 'rounded-lg' : 'rounded-none'
            }`}
          >
            {isFa ? 'انصراف' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};
