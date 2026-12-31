/**
 * Phase 5B-4: 9-Era Lock, Logon & Sleep Experience
 * - Triggered by `Alt + L`, Start Menu `Lock` / `Log Off` / `Sleep`, or Mobile Lab preview.
 * - Preserves 100% of open windows and simulator state seamlessly underneath!
 * - Authentic era designs:
 *   1.0/3.1: 16-bit workstation locked banner
 *   95/98 SE: Beveled Enter Network Password dialog with gold-key SVG
 *   XP: Royal-blue Welcome screen with avatar card & live running program count
 *   Vista/7: Aurora/Harmony glass logon with avatar & glossy arrow button
 *   8/8.1: Interactive pull-up / click-to-lift Lock Screen Curtain
 *   10: Acrylic Lock Screen with live Jalali/Gregorian clock
 *   11: Fluent 2 Lock Screen with animated Windows Hello eye-scan SVG & instant Sign in
 *   Sleep mode: Obsidian standby screen with gently pulsing power LED
 * - Zero Unicode emojis — crisp inline SVGs only.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import { EraAvatarSvg, useUserProfile } from '../data/eraAvatars';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { Z_LAYERS } from '../kernel/zLayers';
import { triggerMediaSessionAction, useMediaSession } from './mediaDspEngine';
import { completeQuest } from './questsStore';
import {
  GREG_MONTHS_EN,
  GREG_MONTHS_FA,
  gregorianToJalali,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
} from './TaskbarInteractiveFlyouts';
import { useSystemSettings } from './systemSettingsStore';

export const OPEN_LOCK_SCREEN_EVENT = 'wes:open-lock-screen';

export const EraLockScreen: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const lockOpen = useRealismStore((s) => s.lockOpen);
  const setLockOpen = useRealismStore((s) => s.setLockOpen);
  const profile = useUserProfile();
  const { settings } = useSystemSettings();
  const media = useMediaSession();
  const windowCount = useWindowManager((s) => s.windows.length);

  const [mode, setMode] = useState<'lock' | 'sleep'>('lock');
  const [password, setPassword] = useState('');
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [helloState, setHelloState] = useState<'idle' | 'scanning' | 'verified'>('idle');
  const [now, setNow] = useState(() => new Date());
  const dragStartYRef = useRef<number | null>(null);

  useEffect(() => {
    const onCustomOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<{ mode?: 'lock' | 'sleep' }>).detail;
      setMode(detail?.mode === 'sleep' ? 'sleep' : 'lock');
      setLockOpen(true);
    };
    window.addEventListener(OPEN_LOCK_SCREEN_EVENT, onCustomOpen);
    return () => window.removeEventListener(OPEN_LOCK_SCREEN_EVENT, onCustomOpen);
  }, [setLockOpen]);

  useEffect(() => {
    if (!lockOpen) {
      setMode('lock');
      setPassword('');
      setCurtainOpen(false);
      setDragOffsetY(0);
      setHelloState('idle');
      return;
    }
    setNow(new Date());
    completeQuest('q-lock-screen');
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [lockOpen]);

  const unlockDesktop = useCallback(() => {
    try {
      soundEngine.unlock();
      soundEngine.playStartupChime(era);
    } catch {
      /* ignore */
    }
    setLockOpen(false);
  }, [era, setLockOpen]);

  const startWindowsHello = useCallback(() => {
    setCurtainOpen(true);
    setHelloState('scanning');
    window.setTimeout(() => {
      setHelloState('verified');
      try {
        soundEngine.playMissionComplete();
      } catch {
        /* ignore */
      }
    }, 950);
  }, []);

  useEffect(() => {
    if (!lockOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (mode === 'sleep') {
        e.preventDefault();
        setMode('lock');
        return;
      }
      if (era === '1.0' || era === '3.1') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unlockDesktop();
        }
        return;
      }
      if (era === '8' || era === '10' || era === '11') {
        if (!curtainOpen && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp')) {
          e.preventDefault();
          if (era === '11') startWindowsHello();
          else setCurtainOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [lockOpen, mode, era, curtainOpen, unlockDesktop, startWindowsHello]);

  if (!lockOpen) return null;

  // SLEEP STANDBY MODE
  if (mode === 'sleep') {
    return (
      <div
        data-testid="era-sleep-screen"
        onClick={() => setMode('lock')}
        className="fixed inset-0 bg-[#020408] flex flex-col items-center justify-center gap-6 cursor-pointer select-none"
        style={{ zIndex: Z_LAYERS.boot - 8 }}
      >
        <div className="relative w-12 h-12 rounded-full border border-white/15 flex items-center justify-center">
          <span className="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.9)] animate-pulse" />
        </div>
        <div className="text-center space-y-1.5 text-slate-400 text-xs">
          <div className="font-semibold tracking-widest uppercase text-slate-300">
            {isFa ? 'حالت خواب (Sleep)' : 'Sleeping'}
          </div>
          <div className="opacity-70">
            {isFa ? 'برای بیدار کردن کلیک کنید یا کلیدی بزنید' : 'Click or press any key to wake'}
          </div>
        </div>
      </div>
    );
  }

  const timeStr = (() => {
    try {
      return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: !settings.clock24h,
      }).format(now);
    } catch {
      return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  })();

  const dateLabel = (() => {
    if (settings.calendarType === 'jalali') {
      const j = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
      return `${j.jd} ${isFa ? JALALI_MONTHS_FA[j.jm - 1] : JALALI_MONTHS_EN[j.jm - 1]} ${j.jy}`;
    }
    return `${isFa ? GREG_MONTHS_FA[now.getMonth()] : GREG_MONTHS_EN[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  })();

  const avatarId = profile.eraAvatars[era];

  // 1. WIN 1.0 & 3.1: 16-bit Workstation Locked Banner
  if (era === '1.0' || era === '3.1') {
    return (
      <div
        data-testid="era-lock-screen"
        onClick={unlockDesktop}
        className="fixed inset-0 bg-[#008080] flex items-center justify-center p-4 select-none cursor-pointer"
        style={{ zIndex: Z_LAYERS.boot - 8, fontFamily: '"Courier New", monospace' }}
      >
        <div className="w-[460px] max-w-[94vw] bg-[#C0C0C0] text-black border-2 border-black shadow-[6px_6px_0_#000000]">
          <div className="bg-[#000080] text-white px-3 py-1 font-bold text-xs flex justify-between">
            <span>{era === '1.0' ? 'WINDOWS 1.01' : 'WINDOWS 3.1'}</span>
            <span>LOCK</span>
          </div>
          <div className="p-6 text-center space-y-4">
            <div className="text-sm font-bold tracking-wide">
              WORKSTATION LOCKED
            </div>
            <div className="text-xs">
              Press ENTER or Click to Resume
            </div>
            <div className="text-[11px] opacity-75">
              User: {profile.displayName} ({windowCount} task(s) suspended)
            </div>
            <button
              type="button"
              onClick={unlockDesktop}
              className="px-5 py-1.5 bg-white border-2 border-black font-bold text-xs hover:bg-[#000080] hover:text-white cursor-pointer"
            >
              OK / Resume
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. WIN 95 / 98 SE: Beveled Enter Network Password
  if (era === '95') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 bg-[#008080] flex items-center justify-center p-4 select-none"
        style={{ zIndex: Z_LAYERS.boot - 8, fontFamily: 'Tahoma, "MS Sans Serif", sans-serif' }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockDesktop();
          }}
          className="w-[385px] max-w-[94vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-xs"
        >
          <div className="bg-gradient-to-r from-[#000080] to-[#1084D0] text-white px-2.5 py-1 font-bold flex items-center justify-between">
            <span>Enter Network Password</span>
          </div>
          <div className="p-4 flex gap-3.5 items-start">
            {/* Gold Key SVG */}
            <svg width="38" height="38" viewBox="0 0 36 36" className="shrink-0" aria-hidden="true">
              <circle cx="12" cy="14" r="6.5" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
              <circle cx="12" cy="14" r="2.2" fill="#C0C0C0" stroke="#854D0E" strokeWidth="1" />
              <path d="M17 17.5L30 28l-2.5 2.5-3-2.5-2.5 2.5-2.5-2.5 1.5-1.5-5.5-5" fill="#FACC15" stroke="#854D0E" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            <div className="flex-1 space-y-2.5">
              <p className="leading-snug">
                {isFa
                  ? 'رمز شبکه را برای ورود به ویندوز وارد کنید:'
                  : 'Enter your network password for Microsoft Networking.'}
              </p>
              <label className="flex items-center gap-2">
                <span className="w-20 shrink-0">{isFa ? 'کاربر:' : 'User name:'}</span>
                <input
                  type="text"
                  readOnly
                  value={profile.displayName}
                  className="flex-1 px-1.5 py-0.5 bg-white border border-[#808080] text-black outline-none"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="w-20 shrink-0">{isFa ? 'رمز عبور:' : 'Password:'}</span>
                <input
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="flex-1 px-1.5 py-0.5 bg-white border border-[#808080] text-black outline-none select-text"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  className="min-w-[74px] py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer active:translate-y-px"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // 3. WIN XP: Iconic Blue Welcome Screen
  if (era === 'xp') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 flex flex-col select-none text-white"
        style={{ zIndex: Z_LAYERS.boot - 8, fontFamily: 'Tahoma, Arial, sans-serif' }}
      >
        <div className="h-[72px] bg-[#00309C] border-b-2 border-[#4B79DC] shrink-0" />
        <div
          className="flex-1 flex flex-col md:flex-row items-center justify-center gap-8 px-8"
          style={{ background: 'radial-gradient(circle at 30% 25%, #84A6F0 0%, #5A7EDC 48%, #3B5EC4 100%)' }}
        >
          <div className="text-center md:text-right space-y-2 md:pe-8 md:border-e border-white/30">
            <div className="text-4xl font-bold tracking-tight drop-shadow">Windows XP</div>
            <div className="text-sm opacity-90">
              {isFa ? 'برای شروع روی نام کاربری کلیک کنید' : 'To begin, click your user name'}
            </div>
          </div>

          <button
            type="button"
            onClick={unlockDesktop}
            className="group flex items-center gap-4 p-3 pe-6 rounded-xl bg-white/15 hover:bg-[#1941A5]/80 border border-white/35 shadow-xl cursor-pointer transition-colors text-start"
          >
            <div className="rounded-lg border-2 border-[#FACC15] overflow-hidden shadow">
              <EraAvatarSvg era="xp" avatarId={avatarId} displayName={profile.displayName} size={56} />
            </div>
            <div>
              <div className="text-lg font-semibold leading-tight">{profile.displayName}</div>
              <div className="text-xs text-sky-100 mt-0.5">
                {windowCount > 0
                  ? isFa
                    ? `${windowCount} برنامه در حال اجرا`
                    : `${windowCount} program${windowCount === 1 ? '' : 's'} running`
                  : isFa
                    ? 'آماده ورود'
                    : 'Logged on'}
              </div>
            </div>
          </button>
        </div>
        <div className="h-[62px] bg-[#00309C] border-t-2 border-[#F97316] px-6 flex items-center justify-between text-xs shrink-0">
          <span className="opacity-85">Windows Museum · Collector's Edition</span>
          <button
            type="button"
            onClick={unlockDesktop}
            className="px-3 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            {isFa ? 'ورود' : 'Log on'}
          </button>
        </div>
      </div>
    );
  }

  // 4. WIN VISTA & 7: Aurora / Harmony Glass Logon
  if (era === 'vista' || era === '7') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 flex flex-col items-center justify-center p-4 text-white select-none"
        style={{
          zIndex: Z_LAYERS.boot - 8,
          background:
            era === 'vista'
              ? 'radial-gradient(circle at 25% 20%, #14B8A6 0%, #0F4C5C 40%, #04131E 100%)'
              : 'radial-gradient(circle at 50% 30%, #38BDF8 0%, #0284C7 38%, #0B2D5C 100%)',
          fontFamily: '"Segoe UI", Tahoma, sans-serif',
        }}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="p-2 rounded-2xl bg-white/20 backdrop-blur-xl border border-white/60 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
            <EraAvatarSvg era={era} avatarId={avatarId} displayName={profile.displayName} size={96} />
          </div>
          <div className="text-2xl font-light tracking-wide drop-shadow">{profile.displayName}</div>
          <div className="text-xs opacity-80">{isFa ? 'قفل‌شده' : 'Locked'} · {dateLabel}</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              unlockDesktop();
            }}
            className="flex items-center gap-2 mt-1"
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isFa ? 'رمز عبور (اختیاری)' : 'Password (optional)'}
              className="px-3 py-1.5 rounded bg-white/95 text-slate-900 text-xs outline-none w-48 shadow-inner select-text"
            />
            <button
              type="submit"
              aria-label="Sign in"
              className="w-8 h-8 rounded bg-gradient-to-b from-sky-300 to-sky-600 border border-white/80 flex items-center justify-center shadow hover:brightness-110 cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#FFFFFF" strokeWidth="2.2" aria-hidden="true">
                <path d="M3 8h9M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </div>
        <div className="fixed bottom-5 right-6 flex items-center gap-2 text-xs opacity-85">
          <span>{timeStr}</span>
        </div>
      </div>
    );
  }

  // 5. WIN 8 / 8.1: Interactive Pull-Up / Click-to-Lift Lock Curtain
  if (era === '8') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 text-white select-none overflow-hidden"
        style={{ zIndex: Z_LAYERS.boot - 8, fontFamily: '"Segoe UI Light", "Segoe UI", sans-serif' }}
      >
        {/* Underlying Metro Sign-In Screen */}
        <div className="absolute inset-0 bg-[#180052] flex items-center justify-center p-6">
          <button
            type="button"
            onClick={unlockDesktop}
            className="flex items-center gap-5 p-4 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <EraAvatarSvg era="8" avatarId={avatarId} displayName={profile.displayName} size={86} />
            <div className="text-start">
              <div className="text-3xl font-light">{profile.displayName}</div>
              <div className="text-sm text-cyan-300 mt-1">
                {isFa ? 'برای ورود کلیک کنید' : 'Click to sign in'}
              </div>
            </div>
          </button>
        </div>

        {/* Pull-Up Curtain */}
        <div
          onClick={() => setCurtainOpen(true)}
          onPointerDown={(e) => {
            dragStartYRef.current = e.clientY;
          }}
          onPointerMove={(e) => {
            if (dragStartYRef.current === null) return;
            const dy = Math.min(0, e.clientY - dragStartYRef.current);
            setDragOffsetY(dy);
            if (dy < -110) {
              dragStartYRef.current = null;
              setCurtainOpen(true);
            }
          }}
          onPointerUp={() => {
            dragStartYRef.current = null;
            setDragOffsetY(0);
          }}
          className="absolute inset-0 flex flex-col justify-end p-8 sm:p-12 cursor-grab active:cursor-grabbing transition-transform duration-500 ease-out"
          style={{
            background: 'linear-gradient(135deg, #001B44 0%, #00729B 55%, #00ADEF 100%)',
            transform: curtainOpen ? 'translateY(-100%)' : `translateY(${dragOffsetY}px)`,
          }}
        >
          <div className="space-y-1">
            <div className="text-6xl sm:text-7xl font-light leading-none tabular-nums">{timeStr}</div>
            <div className="text-xl sm:text-2xl font-light opacity-90">{dateLabel}</div>
            <div className="pt-3 text-xs uppercase tracking-widest opacity-75">
              {isFa ? 'به بالا بکشید یا کلیک کنید' : 'Drag up or click to unlock'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. WIN 10 & WIN 11: Modern Acrylic / Fluent 2 Lock + Animated Windows Hello
  const isWin11 = era === '11';
  return (
    <div
      data-testid="era-lock-screen"
      dir={isFa ? 'rtl' : 'ltr'}
      onClick={() => {
        if (!curtainOpen) {
          if (isWin11) startWindowsHello();
          else setCurtainOpen(true);
        }
      }}
      className="fixed inset-0 text-white select-none flex flex-col items-center justify-center overflow-hidden"
      style={{
        zIndex: Z_LAYERS.boot - 8,
        background: isWin11
          ? 'radial-gradient(circle at 50% 42%, #2563EB 0%, #0F2E6B 44%, #091326 100%)'
          : 'radial-gradient(circle at 68% 46%, #0EA5E9 0%, #0369A1 38%, #04101F 100%)',
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif'
          : '"Segoe UI", Inter, sans-serif',
      }}
    >
      {!curtainOpen ? (
        <div className="flex flex-col items-center gap-3 text-center px-6 cursor-pointer">
          <div className={`${isWin11 ? 'text-7xl sm:text-8xl font-semibold' : 'text-7xl font-light'} tracking-tight tabular-nums leading-none drop-shadow-lg`}>
            {timeStr}
          </div>
          <div className="text-lg sm:text-xl font-medium opacity-90">{dateLabel}</div>
          {isWin11 && (
            <div className="mt-4 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-300" />
              <span>{settings.privacyLocation ? '22°C · Sunny' : isFa ? 'موقعیت خاموش' : 'Location off'}</span>
            </div>
          )}
          {media.activePlayer && (
            <div
              data-testid="lock-screen-smtc"
              onClick={(e) => e.stopPropagation()}
              className="mt-4 px-4 py-2.5 rounded-2xl bg-black/45 backdrop-blur-xl border border-white/20 flex items-center gap-3 max-w-[320px] shadow-2xl"
            >
              <div className="min-w-0 text-start">
                <div className="text-xs font-bold truncate">{media.title}</div>
                <div className="text-[10px] opacity-75 truncate">{media.activePlayer === 'winamp' ? 'Winamp' : 'Media Player'} · {media.artist}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0 text-[10px]">
                <button type="button" onClick={() => triggerMediaSessionAction('prev')} className="px-1.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer">|&lt;</button>
                <button type="button" onClick={() => triggerMediaSessionAction('toggle')} className="px-2.5 py-1 rounded-lg bg-sky-500 text-white font-bold cursor-pointer">{media.isPlaying ? '||' : '>'}</button>
                <button type="button" onClick={() => triggerMediaSessionAction('next')} className="px-1.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer">&gt;|</button>
              </div>
            </div>
          )}
          <div className="mt-10 text-xs opacity-70 tracking-wide">
            {isFa ? 'برای باز کردن قفل کلیک کنید یا Space بزنید' : 'Click or press Space to sign in'}
          </div>
        </div>
      ) : (
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex flex-col items-center gap-4 px-8 py-9 rounded-3xl bg-black/28 backdrop-blur-2xl border border-white/15 shadow-2xl"
        >
          {/* Animated Windows Hello Eye-Scan SVG for Win 11 */}
          {isWin11 && (
            <div className="flex flex-col items-center gap-2">
              <svg
                width="54"
                height="54"
                viewBox="0 0 64 64"
                className={helloState === 'scanning' ? 'animate-pulse' : ''}
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke={helloState === 'verified' ? '#4ADE80' : '#60CDFF'}
                  strokeWidth="2.8"
                  strokeDasharray={helloState === 'scanning' ? '12 8' : undefined}
                />
                {helloState === 'verified' ? (
                  <path
                    d="M21 33l8 8 15-16"
                    fill="none"
                    stroke="#4ADE80"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <>
                    <circle cx="23" cy="27" r="3" fill="#FFFFFF" />
                    <circle cx="41" cy="27" r="3" fill="#FFFFFF" />
                    <path
                      d="M21 39c3 5 19 5 22 0"
                      fill="none"
                      stroke="#60CDFF"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>
              <span className="text-xs font-medium text-sky-200">
                {helloState === 'verified'
                  ? isFa
                    ? 'خوش آمدید!'
                    : 'Welcome back!'
                  : isFa
                    ? 'Windows Hello در حال شناسایی...'
                    : 'Looking for you...'}
              </span>
            </div>
          )}

          <div className="rounded-full overflow-hidden ring-2 ring-white/40 shadow-xl">
            <EraAvatarSvg era={era} avatarId={avatarId} displayName={profile.displayName} size={88} />
          </div>
          <div className="text-2xl font-semibold tracking-tight">{profile.displayName}</div>
          <button
            type="button"
            data-testid="lock-signin-btn"
            onClick={unlockDesktop}
            className={`px-7 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              isWin11
                ? 'rounded-lg bg-[#0078D4] hover:bg-[#198CE3] text-white shadow'
                : 'rounded-none bg-white/20 hover:bg-white/30 border border-white/45 text-white'
            }`}
          >
            {isFa ? 'ورود (Sign in)' : 'Sign in'}
          </button>
        </div>
      )}
    </div>
  );
};
