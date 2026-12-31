import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { XpAvatarSvg } from '../data/xpAvatars';
import { EraIcon } from '../eras/icons';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useRealismStore } from './realismStore';

export const EraLockScreen: React.FC = () => {
  const era = useSystem((s) => s.era);
  const setShutDownOpen = useSystem((s) => s.setShutDownOpen);
  const open = useRealismStore((s) => s.lockOpen);
  const setOpen = useRealismStore((s) => s.setLockOpen);
  const userName = useRealismStore((s) => s.userName);
  const userAvatarId = useRealismStore((s) => s.userAvatarId);
  const setProfileOpen = useRealismStore((s) => s.setProfileOpen);

  const [password, setPassword] = useState('');
  const [curtainUp, setCurtainUp] = useState(false);
  const [xpClassicLogon, setXpClassicLogon] = useState(false);
  const [spotlightHover, setSpotlightHover] = useState(false);
  const [helloPhase, setHelloPhase] = useState<'scanning' | 'verified'>('scanning');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) {
      setPassword('');
      setCurtainUp(false);
      setXpClassicLogon(false);
      setHelloPhase('scanning');
      return;
    }
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  const unlockDesktop = React.useCallback(() => {
    try {
      soundEngine.unlock();
      soundEngine.playStartupChime(era);
    } catch {
      /* ignore */
    }
    setOpen(false);
  }, [era, setOpen]);

  // Windows 11 Windows Hello Face Scan auto-unlock sequence
  useEffect(() => {
    if (!open || era !== '11') return;
    setHelloPhase('scanning');
    const t1 = window.setTimeout(() => {
      setHelloPhase('verified');
      try {
        soundEngine.playMissionComplete();
      } catch {
        /* ignore */
      }
    }, 1600);
    const t2 = window.setTimeout(() => {
      unlockDesktop();
    }, 2400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, era, unlockDesktop]);

  useEffect(() => {
    if (!open) return;
    if (era !== '8' && era !== '10' && era !== '11') return;
    const onKey = (e: KeyboardEvent) => {
      if (!curtainUp && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setCurtainUp(true);
      } else if (curtainUp && e.key === 'Enter') {
        e.preventDefault();
        unlockDesktop();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, era, curtainUp, unlockDesktop]);

  if (!open) return null;

  // 1. Windows 1.0 & 3.1: Classic DOS / Monochrome Terminal Password Prompt
  if (era === '1.0' || era === '3.1') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 bg-black text-[#00FF66] font-mono flex items-center justify-center p-4 select-none"
        style={{ zIndex: Z_LAYERS.boot - 10 }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockDesktop();
          }}
          className="w-[420px] max-w-[94vw] border-2 border-[#00FF66] bg-[#040B06] p-5 space-y-3 text-xs shadow-[0_0_24px_rgba(0,255,102,0.2)]"
        >
          <div className="font-bold text-sm">
            {era === '1.0' ? 'MS-DOS EXECUTIVE TERMINAL LOCK' : 'WINDOWS 3.1 WORKGROUP LOGON'}
          </div>
          <div>C:\WINDOWS&gt; LOGIN /USER:{userName.toUpperCase().replace(/\s+/g, '_')}</div>
          <div className="flex items-center gap-2">
            <span>PASSWORD:</span>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="(press ENTER)"
              className="flex-1 px-2 py-1 bg-black border border-[#00FF66] text-[#00FF66] outline-none select-text"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-3 py-1 bg-[#00FF66] text-black font-bold cursor-pointer"
            >
              ENTER SYSTEM
            </button>
          </div>
        </form>
      </div>
    );
  }

  // 2. Windows 95 / 98: Classic Beveled Gray Dialog with Yellow Dual-Key Icon
  if (era === '95') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 bg-[#008080]/92 flex items-center justify-center select-none"
        style={{ zIndex: Z_LAYERS.boot - 10 }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockDesktop();
          }}
          className="w-[390px] max-w-[92vw] bg-[#C0C0C0] text-black border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] shadow-[4px_4px_0_rgba(0,0,0,0.45)] text-xs"
        >
          <div className="px-2.5 py-1 bg-[#000080] text-white font-bold">Enter Network Password</div>
          <div className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              {/* Classic Yellow Dual-Key SVG */}
              <svg width="38" height="38" viewBox="0 0 36 36" className="shrink-0">
                <circle cx="11" cy="14" r="6" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
                <circle cx="11" cy="14" r="2" fill="#C0C0C0" />
                <path d="M16 14 L30 14 L30 19 L26 19 L26 16 L22 16 L22 19 L18 19 L18 16 L16 16 Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
                <circle cx="15" cy="24" r="5" fill="#FDE047" stroke="#854D0E" strokeWidth="1.5" />
                <path d="M19 24 L32 24 L32 28 L27 28 L27 26 L19 26 Z" fill="#FDE047" stroke="#854D0E" strokeWidth="1.2" />
              </svg>
              <div className="space-y-2 flex-1">
                <p>Enter your network password for Microsoft Networking.</p>
                <div className="flex items-center justify-between gap-2">
                  <span>User name:</span>
                  <input
                    readOnly
                    value={userName}
                    className="w-40 px-1.5 py-0.5 bg-white border border-neutral-500"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Password:</span>
                  <input
                    type="password"
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="(optional)"
                    className="w-40 px-1.5 py-0.5 bg-white border border-neutral-500 select-text"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="submit"
                className="min-w-[74px] py-1 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040] font-semibold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // 3. Windows XP: Authentic Blue Welcome Screen + Classic Logon (Ctrl+Alt+Del) Toggle
  if (era === 'xp') {
    if (xpClassicLogon) {
      return (
        <div
          data-testid="era-lock-screen"
          className="fixed inset-0 bg-[#004E98] flex items-center justify-center p-4 select-none"
          style={{ zIndex: Z_LAYERS.boot - 10, fontFamily: 'Tahoma, sans-serif' }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              try {
                soundEngine.playStartupChime('xp');
              } catch {
                /* ignore */
              }
              setOpen(false);
            }}
            className="w-[380px] max-w-[94vw] bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl text-xs"
          >
            <div className="px-2.5 py-1 bg-gradient-to-b from-[#0058EE] to-[#0046C7] text-white font-bold flex items-center justify-between">
              <span>Log On to Windows</span>
              <button type="button" onClick={() => setXpClassicLogon(false)} className="text-[10px] underline cursor-pointer">
                Welcome UI
              </button>
            </div>
            <div className="p-3 bg-gradient-to-r from-[#0046C7] to-[#4E8AE6] text-white font-bold text-base">
              Microsoft Windows XP Professional
            </div>
            <div className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span>User name:</span>
                <input readOnly value={userName} className="w-48 px-2 py-0.5 bg-white border border-neutral-400" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Password:</span>
                <input
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-48 px-2 py-0.5 bg-white border border-neutral-400 select-text"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="submit" className="px-4 py-1 bg-[#D4D0C8] border border-neutral-500 font-semibold cursor-pointer">
                  OK
                </button>
                <button type="button" onClick={() => setXpClassicLogon(false)} className="px-3 py-1 bg-[#D4D0C8] border border-neutral-500 cursor-pointer">
                  Welcome Screen
                </button>
              </div>
            </div>
          </form>
        </div>
      );
    }

    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 flex flex-col justify-between text-white select-none"
        style={{
          zIndex: Z_LAYERS.boot - 10,
          background: 'linear-gradient(180deg, #082B78 0%, #5A7EDC 16%, #5A7EDC 84%, #082B78 100%)',
          fontFamily: 'Tahoma, sans-serif',
        }}
      >
        <div className="h-16 border-b-2 border-orange-400/80 bg-[#082B78] px-8 flex items-center justify-between text-sm font-medium">
          <span>Microsoft Windows XP</span>
          <button
            type="button"
            onClick={() => setXpClassicLogon(true)}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] cursor-pointer"
          >
            Classic Login (Ctrl+Alt+Del)
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 px-6">
          <div className="flex flex-col items-center sm:items-end gap-2">
            <EraIcon kind="winver" size={64} era="xp" />
            <div className="text-2xl font-bold tracking-tight">Windows XP</div>
            <div className="text-xs text-white/85">To begin, click your user name</div>
          </div>

          <div className="hidden sm:block w-px h-44 bg-gradient-to-b from-transparent via-white/50 to-transparent" />

          <button
            type="button"
            onClick={() => {
              try {
                soundEngine.playStartupChime('xp');
              } catch {
                /* ignore */
              }
              setOpen(false);
            }}
            className="flex items-center gap-3.5 p-3 pr-6 rounded-xl bg-white/10 hover:bg-white/25 border border-white/35 shadow-lg cursor-pointer transition-all text-left"
          >
            <XpAvatarSvg id={userAvatarId} size={56} />
            <div>
              <div className="text-base font-bold">{userName}</div>
              <div className="text-xs text-sky-200">Click to unlock desktop</div>
            </div>
          </button>
        </div>

        <div className="h-16 border-t-2 border-orange-400/80 bg-[#082B78] px-8 flex items-center justify-between text-xs">
          <span>Logged on • Temporal Hypervisor</span>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="px-3 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            Change Avatar
          </button>
        </div>
      </div>
    );
  }

  // 4. Windows Vista & 7: Frosted Glass Frame, Ease of Access, Switch User & Shut Down
  if (era === 'vista' || era === '7') {
    return (
      <div
        data-testid="era-lock-screen"
        className="fixed inset-0 flex flex-col items-center justify-center gap-5 text-white select-none"
        style={{
          zIndex: Z_LAYERS.boot - 10,
          background:
            era === 'vista'
              ? 'radial-gradient(circle at 50% 45%, #165B63 0%, #092B3A 60%, #041320 100%)'
              : 'radial-gradient(circle at 50% 45%, #38BDF8 0%, #1565C0 55%, #0A2E63 100%)',
        }}
      >
        <div className="w-28 h-28 rounded-xl p-1.5 bg-white/25 border border-white/75 shadow-2xl backdrop-blur-md flex items-center justify-center">
          <XpAvatarSvg id={userAvatarId} size={96} />
        </div>
        <div className="text-xl font-light tracking-wide">{userName}</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockDesktop();
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (press Enter)"
            className="w-52 px-3 py-1.5 rounded bg-white/95 text-slate-900 text-xs outline-none shadow-inner select-text"
          />
          <button
            type="submit"
            className="w-8 h-7 rounded bg-sky-500 hover:bg-sky-400 border border-white/70 text-white font-bold cursor-pointer shadow"
            aria-label="Unlock"
          >
            →
          </button>
        </form>

        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className="px-4 py-1.5 rounded bg-white/15 hover:bg-white/25 border border-white/40 text-xs cursor-pointer"
        >
          Switch User / Edit Avatar
        </button>

        {/* Bottom-left Ease of Access & Bottom-right Red Shut Down Split */}
        <div className="fixed bottom-6 left-6">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-9 h-9 rounded-lg bg-sky-600/80 hover:bg-sky-500 border border-white/50 flex items-center justify-center text-lg cursor-pointer shadow"
            title="Ease of Access"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="4.5" r="2" /><path d="M6 9h12M12 9v5M9 21l3-7 3 7" /></svg>
          </button>
        </div>
        <div className="fixed bottom-6 right-6 flex items-center">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setShutDownOpen(true);
            }}
            className="px-3 py-1.5 rounded bg-red-600/85 hover:bg-red-500 border border-white/50 text-xs font-semibold cursor-pointer shadow"
          >
            ⏻ Shut down ▾
          </button>
        </div>
      </div>
    );
  }

  // 5. Windows 8 (Metro Slide-Up), 10 (Spotlight Lock), 11 (Windows Hello Face Scan!)
  return (
    <div
      data-testid="era-lock-screen"
      className="fixed inset-0 overflow-hidden select-none text-white"
      style={{
        zIndex: Z_LAYERS.boot - 10,
        background:
          era === '8'
            ? 'linear-gradient(135deg, #004E64 0%, #008299 60%, #002C3E 100%)'
            : era === '10'
              ? 'radial-gradient(circle at 60% 35%, #0284C7 0%, #0F172A 65%, #020617 100%)'
              : 'radial-gradient(circle at 50% 35%, #3B82F6 0%, #1E1B4B 60%, #020617 100%)',
      }}
    >
      {/* Sign-In Screen underneath */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 backdrop-blur-2xl bg-black/35">
        {era === '11' ? (
          <>
            {/* Windows Hello Face Recognition Animation */}
            <div className="text-center space-y-2">
              <div className="text-5xl font-light tabular-nums mb-4">
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="mx-auto w-24 h-24 rounded-full bg-white/10 border-2 border-sky-400/70 flex items-center justify-center shadow-[0_0_30px_rgba(56,189,248,0.45)] relative">
                {helloPhase === 'scanning' ? (
                  <svg width="52" height="52" viewBox="0 0 48 48" className="animate-pulse">
                    <circle cx="24" cy="24" r="18" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="8 4" />
                    <circle cx="18" cy="21" r="2.5" fill="#E0F2FE" />
                    <circle cx="30" cy="21" r="2.5" fill="#E0F2FE" />
                    <path d="M17 29 Q24 34 31 29" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="52" height="52" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="18" fill="#10B981" />
                    <path d="M15 24 L21 30 L34 17" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <div className="text-lg font-medium">{userName}</div>
              <div className="text-xs text-sky-200">
                {helloPhase === 'scanning' ? 'Windows Hello: Looking for you...' : 'Recognized! Signing in...'}
              </div>
              <button
                type="button"
                onClick={unlockDesktop}
                className="mt-2 px-5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-xs cursor-pointer"
              >
                Sign in now
              </button>
            </div>
          </>
        ) : (
          <>
            <XpAvatarSvg id={userAvatarId} size={88} />
            <div className="text-2xl font-light">{userName}</div>
            <button
              type="button"
              onClick={unlockDesktop}
              className="px-7 py-2 rounded-lg bg-white/20 hover:bg-white/30 border border-white/40 text-sm font-medium cursor-pointer transition-all shadow-lg"
            >
              Sign in
            </button>
          </>
        )}
      </div>

      {/* Slide-Up Lock Curtain for Windows 8 & 10 */}
      {era !== '11' && (
        <div
          onClick={() => setCurtainUp(true)}
          className={`absolute inset-0 flex flex-col justify-between p-8 sm:p-14 cursor-pointer transition-transform duration-500 ease-out ${
            curtainUp ? '-translate-y-full pointer-events-none' : 'translate-y-0'
          }`}
          style={{
            background:
              era === '8'
                ? 'linear-gradient(135deg, #008299 0%, #004E64 100%)'
                : 'radial-gradient(circle at 65% 30%, #0284C7 0%, #0B1938 60%, #030712 100%)',
          }}
        >
          <div className="flex justify-end">
            {era === '10' && (
              <div
                onMouseEnter={() => setSpotlightHover(true)}
                onMouseLeave={() => setSpotlightHover(false)}
                onClick={(e) => e.stopPropagation()}
                className="px-3 py-1.5 rounded bg-black/45 border border-white/25 text-xs backdrop-blur-md"
              >
                Like what you see?{' '}
                {spotlightHover && (
                  <span className="text-sky-300 font-semibold ml-1">
                    Windows Spotlight — Temporal Horizon
                  </span>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="text-6xl sm:text-8xl font-extralight tracking-tight tabular-nums">
              {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div className="text-xl sm:text-3xl font-light text-white/90 mt-1">
              {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
            <div className="text-xs text-white/60 mt-5">Click or press Space to unlock</div>
          </div>
        </div>
      )}
    </div>
  );
};
